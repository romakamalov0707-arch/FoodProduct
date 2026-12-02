const $app = document.getElementById('app');
let META = null;
const lookupCache = {};

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v) => (v == null ? '—' : Number(v).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₸');
const fmtDate = (v) => (v ? v.slice(0, 10).split('-').reverse().join('.') : '—');
const fmtDateTime = (v) => (v ? `${fmtDate(v)} ${v.slice(11, 16)}` : '—');
const today = () => new Date().toISOString().slice(0, 10);
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    showLogin(true);
    throw new Error(data.error || 'Нужно войти');
  }
  if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
  return data;
}

async function lookup(name, fresh = false) {
  if (!lookupCache[name] || fresh) lookupCache[name] = await api(`/api/lookup/${name}`);
  return lookupCache[name];
}
const clearLookups = () => Object.keys(lookupCache).forEach((k) => delete lookupCache[k]);

function toast(msg, isErr = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast' + (isErr ? ' err' : '');
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3500);
}

const modalBack = document.getElementById('modalBack');
const modal = document.getElementById('modal');
function openModal(html, wide = false) {
  modal.className = 'modal' + (wide ? ' wide' : '');
  modal.innerHTML = html;
  modalBack.hidden = false;
  const first = modal.querySelector('input, select');
  if (first) first.focus();
}
function closeModal() { modalBack.hidden = true; modal.innerHTML = ''; }
modalBack.addEventListener('mousedown', (e) => { if (e.target === modalBack) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBack.hidden) closeModal(); });

function confirmBox(text, okText = 'Удалить') {
  return new Promise((resolve) => {
    openModal(`<h2>Подтверждение</h2><p>${esc(text)}</p>
      <div class="modal-actions"><button id="cNo">Отмена</button><button class="primary danger-fill" id="cYes">${esc(okText)}</button></div>`);
    modal.querySelector('#cNo').onclick = () => { closeModal(); resolve(false); };
    modal.querySelector('#cYes').onclick = () => { closeModal(); resolve(true); };
  });
}

function showFormError(e) {
  const box = modal.querySelector('#formErr');
  if (box) box.innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
}

function pager(total, page, limit, onPage) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const el = document.createElement('div');
  el.className = 'pager';
  el.innerHTML = `<span>Всего: ${total}</span>
    <button class="small" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''}>←</button>
    <span>стр. ${page} из ${pages}</span>
    <button class="small" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''}>→</button>`;
  el.querySelectorAll('button').forEach((b) => (b.onclick = () => onPage(+b.dataset.p)));
  return el;
}

function debounce(fn, ms = 300) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

function download(url, params) {
  location.href = `${url}?${params}`;
}

function thumb(url, name) {
  return url
    ? `<img class="thumb" src="${esc(url)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'thumb emoji',textContent:'${productEmoji(name)}'}))">`
    : `<span class="thumb emoji">${productEmoji(name)}</span>`;
}

// Уменьшаем фото до 1000px в браузере, чтобы не хранить многомегабайтные снимки с телефона
function shrinkImage(file, max = 1000) {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/gif') return resolve(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * k);
      canvas.height = Math.round(img.height * k);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Не удалось обработать фото'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => reject(new Error('Это не картинка или файл повреждён'));
    img.src = URL.createObjectURL(file);
  });
}

async function uploadImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Выберите файл с картинкой');
  const blob = await shrinkImage(file);
  const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
  return data.url;
}

function pickImage() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => resolve(input.files[0] || null);
    input.click();
  });
}

// ---------- Вход ----------
async function showLogin(expired = false) {
  document.getElementById('sidebar').hidden = true;
  closeModal();
  META = null;
  let hasUsers = true;
  try { hasUsers = (await api('/api/auth/status')).hasUsers; } catch (e) { return showError(e); }

  $app.innerHTML = `<div class="login-wrap"><form class="card login" id="loginForm">
    <div class="brand dark"><span class="logo">🥕</span> Food Product</div>
    <h1>${hasUsers ? 'Вход в админ-панель' : 'Создайте администратора'}</h1>
    ${!hasUsers ? '<p class="muted">Это первый запуск. Придумайте логин и пароль — ими вы будете входить в админ-панель.</p>' : ''}
    ${expired && hasUsers ? '<p class="muted">Войдите, чтобы продолжить.</p>' : ''}
    ${!hasUsers ? '<label>Ваше имя<input name="full_name" autocomplete="name"></label>' : ''}
    <label>Логин<input name="username" required autocomplete="username"></label>
    <label>Пароль<span class="pass-wrap"><input name="password" type="password" required minlength="${hasUsers ? 1 : 6}" autocomplete="${hasUsers ? 'current-password' : 'new-password'}">
      <button type="button" class="eye" id="togglePass" title="Показать пароль" aria-label="Показать пароль">👁</button></span></label>
    <div id="loginErr"></div>
    <button class="primary" type="submit">${hasUsers ? 'Войти' : 'Создать и войти'}</button>
    <a class="muted back-link" href="/">← В магазин</a>
  </form></div>`;

  const form = $app.querySelector('#loginForm');
  form.querySelector('input').focus();
  form.querySelector('#togglePass').onclick = (e) => {
    const input = form.querySelector('[name=password]');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    e.currentTarget.style.opacity = show ? 1 : 0.5;
    e.currentTarget.title = show ? 'Скрыть пароль' : 'Показать пароль';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(hasUsers ? '/api/auth/login' : '/api/auth/setup', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      start();
    } catch (err) {
      form.querySelector('#loginErr').innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
    }
  };
}

document.getElementById('logout').onclick = async () => {
  await api('/api/auth/logout', { method: 'POST' });
  showLogin();
};

// ---------- Роутинг ----------
let reloadCurrent = () => {};
const routes = { '': renderDashboard, orders: renderOrders, users: renderUsers, reports: renderReports };

function periodLabel(p, step) {
  if (step === 'month') return `${MONTHS[+p.slice(5, 7) - 1]} ${p.slice(0, 4)}`;
  if (step === 'week') return `неделя с ${fmtDate(p)}`;
  return fmtDate(p);
}

const shortNum = (v) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)} млн` : v >= 1e3 ? `${Math.round(v / 1e3)} тыс` : String(Math.round(v)));

// Столбцы — доход (левая ось), линия — число заказов (правая ось)
function salesChart(series, step) {
  if (!series.length) return '<p class="muted">Нет продаж за период</p>';
  const W = 900, H = 280, L = 62, R = 40, T = 14, B = 34;
  const w = W - L - R, h = H - T - B;
  const maxRev = Math.max(...series.map((d) => d.revenue), 1) * 1.1;
  const maxOrd = Math.max(...series.map((d) => d.orders), 1) * 1.1;
  const cw = w / series.length;
  const bw = Math.max(Math.min(cw * 0.62, 46), 2);
  const x = (i) => L + cw * i + cw / 2;
  const yRev = (v) => T + h - (v / maxRev) * h;
  const yOrd = (v) => T + h - (v / maxOrd) * h;
  const labelEvery = Math.ceil(series.length / 12);

  const grid = [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const y = T + h - k * h;
    return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="gl"/>
      <text x="${L - 8}" y="${y + 4}" class="ax" text-anchor="end">${shortNum(maxRev * k)}</text>
      <text x="${W - R + 8}" y="${y + 4}" class="ax ax-r">${Math.round(maxOrd * k)}</text>`;
  }).join('');

  const cols = series.map((d, i) => `<g class="col" data-i="${i}">
      <rect x="${L + cw * i}" y="${T}" width="${cw}" height="${h}" class="hit"/>
      <rect x="${x(i) - bw / 2}" y="${yRev(d.revenue)}" width="${bw}" height="${T + h - yRev(d.revenue)}" rx="3" class="bar-rev"/>
      ${i % labelEvery === 0 ? `<text x="${x(i)}" y="${H - 12}" class="ax" text-anchor="middle">${step === 'month' ? MONTHS[+d.period.slice(5, 7) - 1] + (d.period.slice(5, 7) === '01' ? ' ' + d.period.slice(2, 4) : '') : d.period.slice(8, 10) + '.' + d.period.slice(5, 7)}</text>` : ''}
    </g>`).join('');

  const pts = series.map((d, i) => `${x(i)},${yOrd(d.orders)}`).join(' ');
  const dots = series.length <= 60 ? series.map((d, i) => `<circle cx="${x(i)}" cy="${yOrd(d.orders)}" r="3.5" class="dot"/>`).join('') : '';

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="График продаж и дохода">
    ${grid}${cols}
    <polyline points="${pts}" class="line-ord"/>${dots}
  </svg>`;
}

async function renderReports() {
  const q = hashParams();
  const r = await api(`/api/reports?${new URLSearchParams({ from: q.get('from') || '', to: q.get('to') || '' })}`);
  reloadCurrent = renderReports;
  const s = r.summary;
  const avg = s.orders ? s.revenue / s.orders : 0;
  const maxCat = Math.max(...r.byCategory.map((c) => c.revenue), 1);
  const shift = (days) => {
    const d = new Date(r.max);
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  };
  const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('') || `<tr><td colspan="${head.length}" class="empty">Нет данных за период</td></tr>`}</tbody></table></div>`;

  $app.innerHTML = `<h1>Отчёты</h1>
    <div class="toolbar">
      <label class="muted">с <input type="date" id="from" value="${r.from}" min="${r.min}" max="${r.max}"></label>
      <label class="muted">по <input type="date" id="to" value="${r.to}" min="${r.min}" max="${r.max}"></label>
      <button class="primary" id="apply">Показать</button>
      <button data-range="30">30 дней</button>
      <button data-range="90">3 месяца</button>
      <button data-range="all">Весь период</button>
      <span class="spacer"></span>
      <span class="muted">Отменённые заказы не учитываются</span>
    </div>

    <div class="stats">
      <div class="card stat"><div class="label">Выручка</div><div class="value">${money(s.revenue)}</div></div>
      <div class="card stat"><div class="label">Заказов</div><div class="value">${s.orders}</div></div>
      <div class="card stat"><div class="label">Средний чек</div><div class="value">${money(Math.round(avg))}</div></div>
      <div class="card stat"><div class="label">Покупателей</div><div class="value">${s.customers}</div></div>
      <div class="card stat"><div class="label">Продано единиц</div><div class="value">${s.items}</div></div>
    </div>

    <div class="card chart-card">
      <div class="chart-head">
        <h2>Продажи и доход ${{ day: 'по дням', week: 'по неделям', month: 'по месяцам' }[r.step]}</h2>
        <div class="legend"><span class="lg-bar"></span>Доход, ₸ <span class="lg-line"></span>Продажи (заказы)</div>
      </div>
      <div class="chart" id="salesChart">${salesChart(r.series, r.step)}</div>
      <div class="chart-tip" id="chartTip" hidden></div>
    </div>

    <div class="grid2">
      <div class="card">
        <h2>Продажи по категориям</h2>
        ${r.byCategory.map((c) => `<div class="hbar">
          <div class="row"><span>${esc(c.category_name)} <span class="muted">· ${c.qty} шт</span></span><span class="num">${money(c.revenue)}</span></div>
          <div class="track"><div style="width:${(c.revenue / maxCat) * 100}%"></div></div></div>`).join('') || '<p class="muted">Нет продаж</p>'}
      </div>
    </div>

    <div class="grid2">
      <div><h2>Лучшие клиенты</h2>${table(['Клиент', 'Заказов', 'Сумма'],
        r.topCustomers.map((c) => `<tr><td>${esc(c.name)}<div class="muted">${esc(c.phone)}</div></td><td class="num">${c.orders}</td><td class="num">${money(c.revenue)}</td></tr>`))}</div>
      <div><h2>Лучшие товары</h2>${table(['Товар', 'Продано', 'Сумма'],
        r.topProducts.map((p) => `<tr><td>${productEmoji(p.product_name)} ${esc(p.product_name)}</td><td class="num">${p.qty} ${esc(p.unit)}</td><td class="num">${money(p.revenue)}</td></tr>`))}</div>
    </div>

    <h2>Продажи сотрудников</h2>
    ${table(['Сотрудник', 'Заказов', 'Сумма'],
      r.byEmployee.map((e) => `<tr><td>${esc(e.name)} <span class="muted">· ${esc(e.position)}</span></td><td class="num">${e.orders}</td><td class="num">${money(e.revenue)}</td></tr>`))}`;

  const chart = $app.querySelector('#salesChart');
  const tip = $app.querySelector('#chartTip');
  chart.querySelectorAll('[data-i]').forEach((el) => {
    el.onmouseenter = () => {
      const d = r.series[+el.dataset.i];
      tip.innerHTML = `<b>${periodLabel(d.period, r.step)}</b><br>Доход: ${money(d.revenue)}<br>Заказов: ${d.orders} · единиц: ${d.items}`;
      tip.hidden = false;
      chart.querySelectorAll('.col.on').forEach((c) => c.classList.remove('on'));
      el.classList.add('on');
    };
    el.onmousemove = (e) => {
      const box = chart.parentNode.getBoundingClientRect();
      const x = e.clientX - box.left;
      tip.style.left = `${Math.min(x + 14, box.width - tip.offsetWidth - 8)}px`;
      tip.style.top = `${e.clientY - box.top - tip.offsetHeight - 10}px`;
    };
    el.onmouseleave = () => { tip.hidden = true; el.classList.remove('on'); };
  });

  const go = (from, to) => { location.hash = `#/reports?${new URLSearchParams({ from, to })}`; };
  $app.querySelector('#apply').onclick = () => go($app.querySelector('#from').value, $app.querySelector('#to').value);
  $app.querySelectorAll('[data-range]').forEach((b) => (b.onclick = () => {
    const v = b.dataset.range;
    go(v === 'all' ? r.min : shift(+v), r.max);
  }));
}

function hashParams() {
  return new URLSearchParams(location.hash.split('?')[1] || '');
}

async function router() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0];
  document.querySelectorAll('#nav a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  closeModal();
  $app.innerHTML = '<p class="muted">Загрузка…</p>';
  try {
    if (!META) META = await api('/api/meta');
    if (routes[route]) await routes[route]();
    else if (META.tables[route]) await renderTable(route);
    else $app.innerHTML = '<h1>Страница не найдена</h1>';
  } catch (e) {
    if (!document.getElementById('sidebar').hidden) showError(e);
  }
}

function showError(e) {
  $app.innerHTML = `<div class="card setup"><h1>Не удалось загрузить данные</h1>
    <p class="error-box">${esc(e.message)}</p>
    <p>Проверьте:</p>
    <ol>
      <li>PostgreSQL запущен (в pgAdmin сервер <b>PostgreSQL 18</b> подключается).</li>
      <li>В файле <code>.env</code> указан пароль: <code>PGPASSWORD=ваш_пароль</code>, порт <code>5433</code>, база <code>food_products</code>.</li>
      <li>После изменения <code>.env</code> перезапустите сервер (<code>npm start</code>).</li>
    </ol></div>`;
}

window.addEventListener('hashchange', () => { if (META) router(); });

async function start() {
  try {
    const s = await api('/api/auth/status');
    if (!s.user) return showLogin();
    document.getElementById('userName').textContent = s.user.full_name || s.user.username;
    document.getElementById('sidebar').hidden = false;
    const h = await api('/api/health');
    const el = document.getElementById('dbStatus');
    el.className = 'db-status ok';
    el.textContent = `БД: ${h.db}`;
    router();
  } catch (e) {
    showError(e);
  }
}

// ---------- Главная ----------
async function renderDashboard() {
  reloadCurrent = renderDashboard;
  const s = await api('/api/stats');
  const c = s.counts;
  const maxMonth = Math.max(...s.byMonth.map((m) => m.total), 1);
  const maxTop = Math.max(...s.topProducts.map((p) => p.total), 1);
  const totalStatus = s.byStatus.reduce((a, b) => a + b.count, 0) || 1;

  $app.innerHTML = `
    <h1>Главная</h1>
    <div class="stats">
      <div class="card stat"><div class="label">Выручка</div><div class="value">${money(c.revenue)}</div></div>
      <div class="card stat"><div class="label">Заказов</div><div class="value">${c.orders}</div></div>
      <a class="card stat link ${c.new_orders ? 'attention' : ''}" href="#/orders?status=новый"><div class="label">Новых заказов</div><div class="value">${c.new_orders}</div></a>
      <div class="card stat"><div class="label">Средний чек</div><div class="value">${money(Math.round(c.avg_check))}</div></div>
      <div class="card stat"><div class="label">Клиентов</div><div class="value">${c.customers}</div></div>
      <div class="card stat"><div class="label">Товаров</div><div class="value">${c.products}</div></div>
    </div>

    <div class="grid2">
      <div class="card">
        <h2>Выручка по месяцам</h2>
        <div class="bars">
          ${s.byMonth.map((m) => `<div class="bar" title="${m.month}: ${money(m.total)}">
            <div class="fill" style="height:${(m.total / maxMonth) * 100}%"></div>
            <div class="lbl">${MONTHS[+m.month.slice(5) - 1]}</div></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <h2>Топ товаров по продажам</h2>
        ${s.topProducts.map((p) => `<div class="hbar">
          <div class="row"><span>${productEmoji(p.product_name)} ${esc(p.product_name)}</span><span class="num">${money(p.total)}</span></div>
          <div class="track"><div style="width:${(p.total / maxTop) * 100}%"></div></div></div>`).join('')}
      </div>
    </div>

    <div class="grid2">
      <div class="card">
        <h2>Заказы по статусам</h2>
        ${s.byStatus.map((x) => `<div class="hbar">
          <div class="row"><a href="#/orders?status=${encodeURIComponent(x.status)}" class="badge ${esc(x.status)}">${esc(x.status)}</a><span class="num">${x.count}</span></div>
          <div class="track"><div style="width:${(x.count / totalStatus) * 100}%"></div></div></div>`).join('')}
        <h2 style="margin-top:18px">Способы оплаты</h2>
        <ul class="list">${s.byMethod.map((m) => `<li><span>${esc(m.payment_method || '—')} <span class="muted">(${m.count})</span></span><span class="num">${money(m.total)}</span></li>`).join('')}</ul>
      </div>
      <div class="card">
        <h2>Последние заказы</h2>
        <ul class="list">${s.recent.map((o) => `<li><a href="#" data-order="${o.order_id}">№${o.order_id} · ${esc(o.customer || '—')}</a>
          <span><span class="badge ${esc(o.status)}">${esc(o.status)}</span> <span class="num">${money(o.total)}</span></span></li>`).join('')}</ul>
      </div>
    </div>

    <div class="grid2">
      <div class="card">
        <h2>Мало на складе</h2>
        <ul class="list">${s.lowStock.map((p) => `<li><span>${esc(p.product_name)}</span>
          <span class="num ${p.stock_quantity < 20 ? 'low' : ''}">${p.stock_quantity} ${esc(p.unit)}</span></li>`).join('')}</ul>
      </div>
      <div class="card">
        <h2>Срок годности</h2>
        <ul class="list">${s.expiring.map((p) => `<li><span>${esc(p.product_name)}</span>
          <span class="num ${p.expiry_date < today() ? 'expired' : ''}">${fmtDate(p.expiry_date)}${p.expiry_date < today() ? ' · истёк' : ''}</span></li>`).join('')}</ul>
      </div>
    </div>`;

  $app.querySelectorAll('[data-order]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    showOrder(+a.dataset.order);
  }));
}

// ---------- Таблицы ----------
async function renderTable(name) {
  const t = META.tables[name];
  const state = { q: '', page: 1, limit: 25, sort: '', dir: 'asc', filters: {} };

  $app.innerHTML = `<h1>${esc(t.title)}</h1>
    <div class="toolbar">
      <input class="search" type="search" placeholder="Поиск…" id="q">
      <span id="filters"></span>
      <span class="spacer"></span>
      <button id="exportBtn">⬇ Excel</button>
      <button class="primary" id="addBtn">+ Добавить</button>
    </div>
    <div id="tbl"></div>`;

  const fBox = $app.querySelector('#filters');
  for (const f of t.filters) {
    const col = t.columns.find((c) => c.name === f);
    const opts = col.type === 'ref'
      ? (await lookup(col.ref)).map((o) => [o.id, o.label])
      : col.options.map((o) => [o, o]);
    const sel = document.createElement('select');
    sel.innerHTML = `<option value="">${esc(col.label)}: все</option>` + opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
    sel.onchange = () => { state.filters[f] = sel.value; state.page = 1; load(); };
    fBox.append(sel, ' ');
  }

  const params = (extra = {}) => {
    const p = new URLSearchParams({ q: state.q, dir: state.dir, ...extra });
    if (state.sort) p.set('sort', state.sort);
    for (const [k, v] of Object.entries(state.filters)) if (v) p.set(k, v);
    return p;
  };

  $app.querySelector('#q').addEventListener('input', debounce((e) => { state.q = e.target.value; state.page = 1; load(); }));
  $app.querySelector('#addBtn').onclick = () => editRecord(name, null, load);
  $app.querySelector('#exportBtn').onclick = () => download(`/api/t/${name}/export`, params());

  const allCols = [
    { name: t.pk, label: 'ID', type: 'int' },
    ...t.columns,
    ...t.extraColumns.map((c) => ({ ...c, type: 'int' })),
  ];
  const isNum = (c) => ['money', 'int'].includes(c.type);

  async function load() {
    const data = await api(`/api/t/${name}?${params({ page: state.page, limit: state.limit })}`);
    const box = $app.querySelector('#tbl');
    if (!box) return;

    const head = allCols.map((c) => c.type === 'image'
      ? '<th></th>'
      : `<th data-sort="${c.name}" class="${state.sort === c.name ? 'sorted' : ''} ${isNum(c) ? 'num' : ''}">
        ${esc(c.label)}${state.sort === c.name ? (state.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`).join('');
    const body = data.rows.map((r) => `<tr>${allCols.map((c) => `<td class="${isNum(c) ? 'num' : ''}">${cell(c, r)}</td>`).join('')}
      <td class="actions"><button class="small" data-edit="${r[t.pk]}">Изменить</button><button class="small danger" data-del="${r[t.pk]}">✕</button></td></tr>`).join('');

    box.innerHTML = `<div class="table-wrap"><table><thead><tr>${head}<th></th></tr></thead>
      <tbody>${body || `<tr><td colspan="${allCols.length + 1}" class="empty">Ничего не найдено</td></tr>`}</tbody></table></div>`;
    box.appendChild(pager(data.total, state.page, state.limit, (p) => { state.page = p; load(); }));

    box.querySelectorAll('th[data-sort]').forEach((th) => (th.onclick = () => {
      const s = th.dataset.sort;
      state.dir = state.sort === s && state.dir === 'asc' ? 'desc' : 'asc';
      state.sort = s;
      load();
    }));
    box.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
      editRecord(name, data.rows.find((r) => String(r[t.pk]) === b.dataset.edit), load);
    }));
    box.querySelectorAll('[data-photo]').forEach((b) => (b.onclick = async () => {
      const file = await pickImage();
      if (!file) return;
      try {
        const url = await uploadImage(file);
        await api(`/api/t/${name}/${b.dataset.photo}`, { method: 'PUT', body: { image_url: url } });
        toast('Фото сохранено');
        load();
      } catch (e) { toast(e.message, true); }
    }));
    box.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox(`Удалить запись #${b.dataset.del} из «${t.title}»?`))) return;
      try {
        await api(`/api/t/${name}/${b.dataset.del}`, { method: 'DELETE' });
        toast('Запись удалена');
        clearLookups();
        load();
      } catch (e) { toast(e.message, true); }
    }));
  }

  function cell(c, r) {
    const v = r[c.name];
    if (c.type === 'image') return `<button class="thumb-btn" data-photo="${r[t.pk]}" title="Нажмите, чтобы загрузить фото">${thumb(v, r.product_name)}</button>`;
    if (c.type === 'ref') return esc(r[c.display] ?? '—');
    if (c.type === 'money') return money(v);
    if (c.type === 'date') {
      const expired = c.name === 'expiry_date' && v && v < today();
      return `<span class="${expired ? 'expired' : ''}">${fmtDate(v)}</span>`;
    }
    if (c.type === 'datetime') return fmtDateTime(v);
    if (c.name === 'stock_quantity') return `<span class="${v < 20 ? 'low' : ''}">${v}</span>`;
    if (c.name === 'order_id' && name === 'payments') return `<a href="#" onclick="showOrder(${+v});return false">№${esc(v)}</a>`;
    return esc(v ?? '—');
  }

  reloadCurrent = load;
  await load();
}

async function editRecord(name, row, onSaved) {
  const t = META.tables[name];
  const isNew = !row;
  const fields = [];
  for (const c of t.columns) {
    let v = row ? row[c.name] : '';
    if (isNew && ['registration_date', 'hire_date'].includes(c.name)) v = today();
    if (c.type === 'datetime' && v) v = v.replace(' ', 'T').slice(0, 16);
    const req = c.required ? ' <span class="req">*</span>' : '';
    const full = ['description', 'product_name', 'image_url'].includes(c.name) ? ' full' : '';
    let input;
    if (c.type === 'ref') {
      const opts = await lookup(c.ref);
      input = `<select name="${c.name}"><option value="">—</option>${opts.map((o) => `<option value="${o.id}" ${String(o.id) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    } else if (c.type === 'select') {
      input = `<select name="${c.name}" ${c.required ? 'required' : ''}><option value="">—</option>${c.options.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    } else if (c.type === 'image') {
      input = `<div class="image-field"><span id="imgPreview">${thumb(v, row?.product_name)}</span>
        <button type="button" id="uploadBtn">📷 Загрузить фото</button>
        <input name="${c.name}" placeholder="или вставьте ссылку https://…" value="${esc(v ?? '')}"></div>`;
    } else {
      const type = { money: 'number', int: 'number', date: 'date', datetime: 'datetime-local', email: 'email' }[c.type] || 'text';
      const step = c.type === 'money' ? ' step="0.01" min="0.01"' : c.type === 'int' ? ' step="1" min="0"' : '';
      input = `<input name="${c.name}" type="${type}"${step} value="${esc(v ?? '')}" ${c.required ? 'required' : ''}>`;
    }
    fields.push(`<label class="${full}">${esc(c.label)}${req}${input}</label>`);
  }

  openModal(`<h2>${isNew ? 'Добавить' : 'Изменить'}: ${esc(t.title.toLowerCase())}${isNew ? '' : ` #${row[t.pk]}`}</h2>
    <form class="form" id="recForm">${fields.join('')}</form>
    <div id="formErr"></div>
    <div class="modal-actions"><button type="button" id="cancel">Отмена</button><button class="primary" id="save">Сохранить</button></div>`);

  const form = modal.querySelector('#recForm');
  const img = form.querySelector('[name=image_url]');
  if (img) {
    const nameInput = form.querySelector('[name=product_name]');
    const preview = () => { modal.querySelector('#imgPreview').innerHTML = thumb(img.value.trim(), nameInput?.value); };
    img.addEventListener('input', debounce(preview, 400));
    const btn = modal.querySelector('#uploadBtn');
    btn.onclick = async () => {
      const file = await pickImage();
      if (!file) return;
      btn.disabled = true;
      btn.textContent = 'Загрузка…';
      try {
        img.value = await uploadImage(file);
        preview();
      } catch (e) { showFormError(e); }
      btn.disabled = false;
      btn.textContent = '📷 Загрузить фото';
    };
  }
  modal.querySelector('#cancel').onclick = closeModal;
  const save = async () => {
    if (!form.reportValidity()) return;
    const body = Object.fromEntries(new FormData(form));
    try {
      if (isNew) await api(`/api/t/${name}`, { method: 'POST', body });
      else await api(`/api/t/${name}/${row[t.pk]}`, { method: 'PUT', body });
      closeModal();
      toast(isNew ? 'Запись добавлена' : 'Изменения сохранены');
      clearLookups();
      onSaved();
    } catch (e) { showFormError(e); }
  };
  modal.querySelector('#save').onclick = save;
  form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
}

// ---------- Заказы ----------
async function renderOrders() {
  const state = { q: '', status: hashParams().get('status') || '', page: 1, limit: 25, sort: 'order_date', dir: 'desc' };
  $app.innerHTML = `<h1>Заказы</h1>
    <div class="toolbar">
      <input class="search" type="search" placeholder="№ заказа, имя или телефон клиента" id="q">
      <select id="status"><option value="">Статус: все</option>${META.orderStatuses.map((s) => `<option ${s === state.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <span class="spacer"></span>
      <button id="exportBtn">⬇ Excel</button>
      <button class="primary" id="newOrder">+ Новый заказ</button>
    </div>
    <div id="tbl"></div>`;

  const params = (extra = {}) => new URLSearchParams({ q: state.q, status: state.status, sort: state.sort, dir: state.dir, ...extra });
  $app.querySelector('#q').addEventListener('input', debounce((e) => { state.q = e.target.value.trim(); state.page = 1; load(); }));
  $app.querySelector('#status').onchange = (e) => { state.status = e.target.value; state.page = 1; load(); };
  $app.querySelector('#newOrder').onclick = newOrder;
  $app.querySelector('#exportBtn').onclick = () => download('/api/orders/export', params());

  const cols = [
    ['order_id', '№'], ['order_date', 'Дата'], ['customer_name', 'Клиент'], [null, 'Сотрудник'],
    [null, 'Позиций'], ['total', 'Сумма'], [null, 'Оплата'], ['status', 'Статус'],
  ];

  async function load() {
    const data = await api(`/api/orders?${params({ page: state.page, limit: state.limit })}`);
    const box = $app.querySelector('#tbl');
    if (!box) return;
    const head = cols.map(([k, l]) => `<th ${k ? `data-sort="${k}"` : ''} class="${state.sort === k ? 'sorted' : ''}">${l}${state.sort === k ? (state.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`).join('');
    const body = data.rows.map((o) => `<tr class="clickable" data-id="${o.order_id}">
      <td>${o.order_id}</td><td>${fmtDateTime(o.order_date)}</td>
      <td>${esc(o.customer_name || '—')}<div class="muted">${esc(o.customer_phone || '')}</div></td>
      <td>${esc(o.employee_name || '—')}</td><td class="num">${o.items_count}</td>
      <td class="num">${money(o.total)}</td><td>${esc(o.payment_method || '—')}</td>
      <td><span class="badge ${esc(o.status)}">${esc(o.status)}</span></td></tr>`).join('');
    box.innerHTML = `<div class="table-wrap"><table><thead><tr>${head}</tr></thead>
      <tbody>${body || '<tr><td colspan="8" class="empty">Заказов не найдено</td></tr>'}</tbody></table></div>`;
    box.appendChild(pager(data.total, state.page, state.limit, (p) => { state.page = p; load(); }));
    box.querySelectorAll('th[data-sort]').forEach((th) => (th.onclick = () => {
      const s = th.dataset.sort;
      state.dir = state.sort === s && state.dir === 'desc' ? 'asc' : 'desc';
      state.sort = s;
      load();
    }));
    box.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = () => showOrder(+tr.dataset.id)));
  }
  reloadCurrent = load;
  await load();
}

async function showOrder(id) {
  let o;
  try { o = await api(`/api/orders/${id}`); } catch (e) { return toast(e.message, true); }
  const canPay = !o.payment && o.status !== 'отменён';
  openModal(`<h2>Заказ №${o.order_id} <span class="badge ${esc(o.status)}">${esc(o.status)}</span></h2>
    <div class="info-grid">
      <div><span>Дата</span>${fmtDateTime(o.order_date)}</div>
      <div><span>Клиент</span>${esc(o.customer_name || '—')}<br><span>${esc(o.customer_phone || '')}</span></div>
      <div><span>Сотрудник</span>${esc(o.employee_name || '—')}</div>
      <div><span>Оплата</span>${o.payment ? `${esc(o.payment.payment_method)} · ${money(o.payment.amount)}<br><span>${fmtDateTime(o.payment.payment_date)}</span>` : 'не оплачен'}</div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Товар</th><th class="num">Кол-во</th><th class="num">Цена</th><th class="num">Сумма</th></tr></thead>
      <tbody>${o.items.map((i) => `<tr><td>${productEmoji(i.product_name)} ${esc(i.product_name)}</td><td class="num">${i.quantity} ${esc(i.unit || '')}</td>
        <td class="num">${money(i.price)}</td><td class="num">${money(i.sum)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Нет позиций</td></tr>'}</tbody>
    </table></div>
    <div class="total-line">Итого: ${money(o.total)}</div>
    <div class="form" style="margin-top:16px">
      <label>Статус<select id="stSel" ${o.status === 'отменён' ? 'disabled' : ''}>${META.orderStatuses.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      ${canPay ? `<label>Оплатить<select id="payMethod"><option value="">— способ оплаты —</option>${META.paymentMethods.map((m) => `<option>${m}</option>`).join('')}</select></label>` : ''}
    </div>
    <div id="formErr"></div>
    <div class="modal-actions">
      <button class="danger" id="delOrder" style="margin-right:auto">Удалить заказ</button>
      <button id="close">Закрыть</button>
      <button class="primary" id="saveOrder">Сохранить</button>
    </div>`, true);

  modal.querySelector('#close').onclick = closeModal;
  modal.querySelector('#saveOrder').onclick = async () => {
    try {
      const method = canPay && modal.querySelector('#payMethod').value;
      if (method) await api(`/api/orders/${id}/pay`, { method: 'POST', body: { payment_method: method } });
      const st = modal.querySelector('#stSel').value;
      // после оплаты сервер сам переводит «новый» в «оплачен»
      const cur = method && o.status === 'новый' ? 'оплачен' : o.status;
      if (st !== cur && !(method && st === 'новый')) await api(`/api/orders/${id}/status`, { method: 'PATCH', body: { status: st } });
      closeModal();
      toast('Заказ обновлён');
      reloadCurrent();
    } catch (e) { showFormError(e); }
  };
  modal.querySelector('#delOrder').onclick = async () => {
    if (!(await confirmBox(`Удалить заказ №${id} вместе с позициями и оплатой?`))) return;
    try {
      await api(`/api/orders/${id}`, { method: 'DELETE' });
      toast('Заказ удалён');
      reloadCurrent();
    } catch (e) { toast(e.message, true); }
  };
}

async function newOrder() {
  const [customers, employees, products] = await Promise.all([lookup('customers', true), lookup('employees'), lookup('products', true)]);
  const prodOpts = products.map((p) => `<option value="${p.id}" ${p.stock_quantity < 1 ? 'disabled' : ''}>${esc(p.label)} — ${money(p.price)} (ост. ${p.stock_quantity})</option>`).join('');

  openModal(`<h2>Новый заказ</h2>
    <div class="form">
      <label>Клиент <span class="req">*</span><select id="cust"><option value="">— выберите —</option>${customers.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}</select></label>
      <label>Сотрудник<select id="emp"><option value="">—</option>${employees.map((e) => `<option value="${e.id}">${esc(e.label)}</option>`).join('')}</select></label>
    </div>
    <h2 style="margin-top:18px;font-size:15px">Товары</h2>
    <div id="items"></div>
    <button class="small" id="addItem">+ Добавить товар</button>
    <div class="total-line" id="total">Итого: 0 ₸</div>
    <div class="form" style="margin-top:10px">
      <label>Оплата сразу<select id="pay"><option value="">Не оплачен (статус «новый»)</option>${META.paymentMethods.map((m) => `<option>${m}</option>`).join('')}</select></label>
    </div>
    <div id="formErr"></div>
    <div class="modal-actions"><button id="cancel">Отмена</button><button class="primary" id="create">Оформить заказ</button></div>`, true);

  const itemsBox = modal.querySelector('#items');
  const recalc = () => {
    let sum = 0;
    itemsBox.querySelectorAll('.item-row').forEach((row) => {
      const p = products.find((x) => String(x.id) === row.querySelector('select').value);
      const s = p ? p.price * (+row.querySelector('input').value || 0) : 0;
      row.querySelector('.price').textContent = money(s);
      sum += s;
    });
    modal.querySelector('#total').textContent = `Итого: ${money(sum)}`;
  };
  const addRow = () => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `<select><option value="">— товар —</option>${prodOpts}</select>
      <input type="number" min="1" step="1" value="1"><span class="num price">0 ₸</span><button class="small danger">✕</button>`;
    row.querySelector('select').onchange = recalc;
    row.querySelector('input').oninput = recalc;
    row.querySelector('button').onclick = () => { row.remove(); recalc(); };
    itemsBox.appendChild(row);
  };
  addRow();
  modal.querySelector('#addItem').onclick = addRow;
  modal.querySelector('#cancel').onclick = closeModal;
  modal.querySelector('#create').onclick = async () => {
    const items = [...itemsBox.querySelectorAll('.item-row')]
      .map((r) => ({ product_id: r.querySelector('select').value, quantity: r.querySelector('input').value }))
      .filter((i) => i.product_id);
    try {
      const r = await api('/api/orders', {
        method: 'POST',
        body: {
          customer_id: modal.querySelector('#cust').value,
          employee_id: modal.querySelector('#emp').value,
          payment_method: modal.querySelector('#pay').value,
          items,
        },
      });
      closeModal();
      toast(`Заказ №${r.order_id} оформлен на ${money(r.total)}`);
      reloadCurrent();
    } catch (e) { showFormError(e); }
  };
}

// ---------- Пользователи ----------
async function renderUsers() {
  const users = await api('/api/users');
  reloadCurrent = renderUsers;
  $app.innerHTML = `<h1>Пользователи админ-панели</h1>
    <div class="toolbar"><span class="muted">Кто может входить в админ-панель</span><span class="spacer"></span>
      <button class="primary" id="addUser">+ Добавить</button></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Логин</th><th>Имя</th><th>Создан</th><th></th></tr></thead>
      <tbody>${users.map((u) => `<tr><td>${esc(u.username)}</td><td>${esc(u.full_name || '—')}</td><td>${fmtDate(u.created_at)}</td>
        <td class="actions"><button class="small" data-pass="${u.user_id}">Сменить пароль</button>
        <button class="small danger" data-del="${u.user_id}" data-name="${esc(u.username)}">✕</button></td></tr>`).join('')}</tbody>
    </table></div>`;

  $app.querySelector('#addUser').onclick = () => {
    openModal(`<h2>Новый пользователь</h2>
      <form class="form" id="uForm">
        <label>Логин <span class="req">*</span><input name="username" required autocomplete="off"></label>
        <label>Имя<input name="full_name"></label>
        <label class="full">Пароль <span class="req">*</span><input name="password" type="password" minlength="6" required autocomplete="new-password"></label>
      </form>
      <div id="formErr"></div>
      <div class="modal-actions"><button id="cancel">Отмена</button><button class="primary" id="save">Создать</button></div>`);
    const form = modal.querySelector('#uForm');
    modal.querySelector('#cancel').onclick = closeModal;
    modal.querySelector('#save').onclick = async () => {
      if (!form.reportValidity()) return;
      try {
        await api('/api/users', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
        closeModal();
        toast('Пользователь создан');
        renderUsers();
      } catch (e) { showFormError(e); }
    };
  };

  $app.querySelectorAll('[data-pass]').forEach((b) => (b.onclick = () => {
    openModal(`<h2>Новый пароль</h2>
      <form class="form" id="pForm"><label class="full">Пароль (не короче 6 символов)<input name="password" type="password" minlength="6" required autocomplete="new-password"></label></form>
      <div id="formErr"></div>
      <div class="modal-actions"><button id="cancel">Отмена</button><button class="primary" id="save">Сохранить</button></div>`);
    const form = modal.querySelector('#pForm');
    modal.querySelector('#cancel').onclick = closeModal;
    modal.querySelector('#save').onclick = async () => {
      if (!form.reportValidity()) return;
      try {
        await api(`/api/users/${b.dataset.pass}/password`, { method: 'PUT', body: Object.fromEntries(new FormData(form)) });
        closeModal();
        toast('Пароль изменён');
      } catch (e) { showFormError(e); }
    };
  }));

  $app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox(`Удалить пользователя «${b.dataset.name}»?`))) return;
    try {
      await api(`/api/users/${b.dataset.del}`, { method: 'DELETE' });
      toast('Пользователь удалён');
      renderUsers();
    } catch (e) { toast(e.message, true); }
  }));
}

start();
