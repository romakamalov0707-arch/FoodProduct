const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₸';
const $ = (s) => document.querySelector(s);

let products = [];
const state = { q: '', category: '', sort: 'popular' };

function loadCart() {
  try { return JSON.parse(localStorage.getItem('fp_cart')) || {}; } catch { return {}; }
}
let cart = loadCart();
function saveCart() {
  try { localStorage.setItem('fp_cart', JSON.stringify(cart)); } catch { /* приватный режим */ }
  renderCartCount();
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
  return data;
}

function toast(msg, isErr = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast' + (isErr ? ' err' : '');
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2500);
}

function pic(p, cls = 'pic') {
  const emoji = productEmoji(p.product_name);
  const img = p.image_url
    ? `<img src="${esc(p.image_url)}" alt="" onerror="this.parentNode.textContent='${emoji}'">`
    : emoji;
  return `<div class="${cls}">${img}</div>`;
}

function stepper(id, qty) {
  return `<div class="stepper"><button data-dec="${id}" aria-label="Меньше">−</button><span>${qty}</span><button data-inc="${id}" aria-label="Больше">+</button></div>`;
}

function setQty(id, qty) {
  const p = products.find((x) => x.product_id === +id);
  if (!p) return;
  if (qty > p.stock_quantity) {
    toast(`В наличии только ${p.stock_quantity} ${p.unit}`, true);
    qty = p.stock_quantity;
  }
  if (qty <= 0) delete cart[id];
  else cart[id] = qty;
  saveCart();
  renderGrid();
  if (!$('#drawer').hidden && $('#drawer').dataset.view === 'cart') renderCart();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add],[data-inc],[data-dec]');
  if (!b) return;
  const id = b.dataset.add || b.dataset.inc || b.dataset.dec;
  setQty(id, (cart[id] || 0) + (b.dataset.dec ? -1 : 1));
});

async function init() {
  try {
    const [cats, prods] = await Promise.all([api('/api/shop/categories'), api('/api/shop/products')]);
    products = prods.map((p, i) => ({ ...p, rank: i }));
    for (const id of Object.keys(cart)) if (!products.some((p) => p.product_id === +id)) delete cart[id];
    $('#chips').innerHTML = `<button class="chip active" data-cat="">Все</button>` +
      cats.map((c) => `<button class="chip" data-cat="${c.category_id}">${esc(c.category_name)}<small>${c.count}</small></button>`).join('');
    $('#chips').onclick = (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      state.category = b.dataset.cat;
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === b));
      renderGrid();
    };
    saveCart();
    renderGrid();
  } catch (e) {
    $('#grid').innerHTML = `<p class="empty">Магазин временно недоступен: ${esc(e.message)}</p>`;
  }
}

function renderGrid() {
  const q = state.q.toLowerCase();
  let list = products.filter((p) =>
    (!state.category || String(p.category_id) === state.category) &&
    (!q || p.product_name.toLowerCase().includes(q)));
  const sorters = {
    popular: (a, b) => a.rank - b.rank,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    name: (a, b) => a.product_name.localeCompare(b.product_name, 'ru'),
  };
  list = list.sort((a, b) => (b.stock_quantity > 0) - (a.stock_quantity > 0) || sorters[state.sort](a, b));

  $('#grid').innerHTML = list.map((p) => {
    const out = p.stock_quantity < 1;
    const qty = cart[p.product_id];
    const action = out ? '<span class="muted">Нет в наличии</span>'
      : qty ? stepper(p.product_id, qty)
        : `<button class="add" data-add="${p.product_id}">В корзину</button>`;
    return `<div class="card ${out ? 'out' : ''}">
      ${pic(p)}
      <div class="cat">${esc(p.category_name || '')}</div>
      <div class="name">${esc(p.product_name)}</div>
      <div class="price-row"><div class="price">${money(p.price)} <small>/ ${esc(p.unit)}</small></div>${action}</div>
      ${!out && p.stock_quantity < 20 ? `<div class="stock low">Осталось ${p.stock_quantity} ${esc(p.unit)}</div>` : ''}
    </div>`;
  }).join('') || '<p class="empty">Ничего не найдено 🙁</p>';
}

function renderCartCount() {
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  $('#cartCount').textContent = n;
  $('#cartCount').hidden = !n;
}

function cartLines() {
  return Object.entries(cart)
    .map(([id, qty]) => ({ p: products.find((x) => x.product_id === +id), qty }))
    .filter((l) => l.p);
}
const cartTotal = () => cartLines().reduce((s, l) => s + l.p.price * l.qty, 0);

function openDrawer(view) {
  $('#drawer').dataset.view = view;
  $('#drawer').hidden = false;
  $('#drawerBack').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeDrawer() {
  $('#drawer').hidden = true;
  $('#drawerBack').hidden = true;
  document.body.style.overflow = '';
}
$('#drawerBack').onclick = closeDrawer;

function renderCart() {
  openDrawer('cart');
  const lines = cartLines();
  $('#drawer').innerHTML = `
    <div class="drawer-head"><h2>Корзина</h2><button class="x" id="closeD" aria-label="Закрыть">✕</button></div>
    <div class="drawer-body">${lines.length ? lines.map(({ p, qty }) => `<div class="line">
        ${pic(p, 'mini')}
        <div><div class="t">${esc(p.product_name)}</div><div class="s">${money(p.price)} / ${esc(p.unit)}</div>${stepper(p.product_id, qty)}</div>
        <div class="t">${money(p.price * qty)}</div></div>`).join('')
      : '<p class="empty">Корзина пуста.<br>Добавьте что-нибудь вкусное 🥐</p>'}</div>
    ${lines.length ? `<div class="drawer-foot">
      <div class="total"><span>Итого</span><span>${money(cartTotal())}</span></div>
      <button class="big" id="toCheckout">Оформить заказ</button>
      <button class="link" id="clearCart">Очистить корзину</button></div>` : ''}`;
  $('#closeD').onclick = closeDrawer;
  if (lines.length) {
    $('#toCheckout').onclick = renderCheckout;
    $('#clearCart').onclick = () => { cart = {}; saveCart(); renderGrid(); renderCart(); };
  }
}

function renderCheckout() {
  openDrawer('checkout');
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('fp_customer')) || {}; } catch { /* нет сохранённых данных */ }
  $('#drawer').innerHTML = `
    <div class="drawer-head"><h2>Оформление</h2><button class="x" id="closeD" aria-label="Закрыть">✕</button></div>
    <div class="drawer-body">
      <form class="form" id="checkout">
        <div class="two">
          <label>Имя <span class="req">*</span><input name="first_name" required autocomplete="given-name" value="${esc(saved.first_name)}"></label>
          <label>Фамилия <span class="req">*</span><input name="last_name" required autocomplete="family-name" value="${esc(saved.last_name)}"></label>
        </div>
        <label>Телефон <span class="req">*</span><input name="phone" type="tel" required placeholder="+7 7XX XXX XX XX" autocomplete="tel" value="${esc(saved.phone)}"></label>
        <label>Email<input name="email" type="email" autocomplete="email" value="${esc(saved.email)}"></label>
        <label>Город<input name="city" autocomplete="address-level2" value="${esc(saved.city)}"></label>
        <p class="note">Оплата при получении — наличными, картой или Kaspi QR. Менеджер свяжется с вами для подтверждения заказа.</p>
        <div id="err"></div>
      </form>
    </div>
    <div class="drawer-foot">
      <div class="total"><span>К оплате</span><span>${money(cartTotal())}</span></div>
      <button class="big" id="placeOrder">Подтвердить заказ</button>
      <button class="link" id="back">← Назад в корзину</button>
    </div>`;
  $('#closeD').onclick = closeDrawer;
  $('#back').onclick = renderCart;
  const form = $('#checkout');
  const submit = async () => {
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    const btn = $('#placeOrder');
    btn.disabled = true;
    try {
      const r = await api('/api/shop/order', {
        method: 'POST',
        body: { ...data, items: cartLines().map((l) => ({ product_id: l.p.product_id, quantity: l.qty })) },
      });
      try { localStorage.setItem('fp_customer', JSON.stringify(data)); } catch { /* приватный режим */ }
      cart = {};
      saveCart();
      renderDone(r, data.phone);
      refreshProducts();
    } catch (e) {
      $('#err').innerHTML = `<div class="error-box">${esc(e.message)}</div>`;
      btn.disabled = false;
    }
  };
  $('#placeOrder').onclick = submit;
  form.onsubmit = (e) => { e.preventDefault(); submit(); };
}

function renderDone(r, phone) {
  openDrawer('done');
  $('#drawer').innerHTML = `
    <div class="drawer-head"><h2>Готово</h2><button class="x" id="closeD" aria-label="Закрыть">✕</button></div>
    <div class="drawer-body"><div class="done">
      <div class="big-emoji">🎉</div>
      <h3>Заказ №${r.order_id} принят!</h3>
      <p>Сумма: <b>${money(r.total)}</b></p>
      <p class="muted">Мы позвоним на ${esc(phone)} для подтверждения.<br>Статус можно проверить в разделе «Мой заказ».</p>
    </div></div>
    <div class="drawer-foot"><button class="big" id="more">Продолжить покупки</button></div>`;
  $('#closeD').onclick = closeDrawer;
  $('#more').onclick = closeDrawer;
}

async function refreshProducts() {
  try {
    const prods = await api(`/api/shop/products`);
    products = prods.map((p, i) => ({ ...p, rank: i }));
    renderGrid();
  } catch { /* останутся старые данные */ }
}

function openTrack() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('fp_customer')) || {}; } catch { /* нет данных */ }
  $('#modalBack').hidden = false;
  $('#modal').innerHTML = `<h2>Где мой заказ?</h2>
    <form class="form" id="trackForm">
      <label>Номер заказа<input name="order_id" type="number" min="1" required></label>
      <label>Телефон, указанный при заказе<input name="phone" type="tel" required value="${esc(saved.phone)}"></label>
      <div id="trackRes"></div>
      <button class="big" type="submit">Проверить</button>
    </form>`;
  $('#modal input').focus();
  $('#trackForm').onsubmit = async (e) => {
    e.preventDefault();
    const params = new URLSearchParams(new FormData(e.target));
    const box = $('#trackRes');
    try {
      const o = await api(`/api/shop/track?${params}`);
      box.innerHTML = `<div>Заказ №${o.order_id} от ${o.order_date.slice(0, 10).split('-').reverse().join('.')} —
        <span class="status ${esc(o.status)}">${esc(o.status)}</span></div>
        <ul class="track-items">${o.items.map((i) => `<li><span>${esc(i.product_name)} × ${i.quantity}</span><span>${money(i.price * i.quantity)}</span></li>`).join('')}</ul>
        <div class="total"><span>Итого</span><span>${money(o.total)}</span></div>`;
    } catch (err) {
      box.innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
    }
  };
}
$('#modalBack').onmousedown = (e) => { if (e.target.id === 'modalBack') $('#modalBack').hidden = true; };
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  $('#modalBack').hidden = true;
  closeDrawer();
});

let searchTimer;
$('#search').oninput = (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.q = e.target.value.trim(); renderGrid(); }, 200);
};
$('#sort').onchange = (e) => { state.sort = e.target.value; renderGrid(); };
$('#cartBtn').onclick = renderCart;
$('#trackBtn').onclick = openTrack;

init();
