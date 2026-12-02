const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const COOKIE = 'fp_session';
const SESSION_DAYS = 7;

function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const secret = crypto.randomBytes(32).toString('hex');
  try {
    fs.appendFileSync(path.join(__dirname, '.env'), `\n# Секрет для входа (создан автоматически)\nSESSION_SECRET=${secret}\n`);
  } catch { /* без записи сессии просто сбросятся при перезапуске */ }
  return secret;
}
const SECRET = loadSecret();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(password, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

function makeToken(userId) {
  const data = `${userId}.${Date.now() + SESSION_DAYS * 864e5}`;
  return `${data}.${sign(data)}`;
}

function readToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const data = `${parts[0]}.${parts[1]}`;
  const expected = sign(data);
  if (expected.length !== parts[2].length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
  if (Date.now() > +parts[1]) return null;
  return +parts[0];
}

function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}

function setSession(res, userId) {
  res.setHeader('Set-Cookie', `${COOKIE}=${makeToken(userId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`);
}
function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// Не больше 10 неудачных попыток входа за 15 минут с одного адреса
const failures = new Map();
function tooManyAttempts(ip) {
  const f = failures.get(ip);
  return f && f.count >= 10 && Date.now() - f.first < 15 * 60e3;
}
function registerFailure(ip) {
  const f = failures.get(ip);
  if (!f || Date.now() - f.first > 15 * 60e3) failures.set(ip, { count: 1, first: Date.now() });
  else f.count++;
}

function setupAuth(app, pool, wrap, httpError) {
  async function currentUser(req) {
    const id = readToken(getCookie(req, COOKIE));
    if (!id) return null;
    const r = await pool.query('SELECT user_id, username, full_name FROM app_users WHERE user_id = $1', [id]);
    return r.rows[0] || null;
  }

  app.get('/api/auth/status', wrap(async (req, res) => {
    const n = await pool.query('SELECT COUNT(*) AS n FROM app_users');
    res.json({ hasUsers: n.rows[0].n > 0, user: await currentUser(req) });
  }));

  // Первый администратор — только пока нет ни одного пользователя
  app.post('/api/auth/setup', wrap(async (req, res) => {
    const { username, password, full_name } = req.body;
    validateCredentials(username, password);
    const r = await pool.query(
      `INSERT INTO app_users (username, password_hash, full_name)
       SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM app_users) RETURNING user_id`,
      [username.trim(), hashPassword(password), full_name || null]);
    if (!r.rows.length) throw httpError(403, 'Администратор уже создан — войдите под своим логином');
    setSession(res, r.rows[0].user_id);
    res.json({ ok: true });
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const ip = req.ip;
    if (tooManyAttempts(ip)) throw httpError(429, 'Слишком много попыток. Подождите 15 минут');
    const { username, password } = req.body;
    const r = await pool.query('SELECT user_id, password_hash FROM app_users WHERE username = $1', [String(username || '').trim()]);
    if (!r.rows.length || !checkPassword(String(password || ''), r.rows[0].password_hash)) {
      registerFailure(ip);
      throw httpError(401, 'Неверный логин или пароль');
    }
    failures.delete(ip);
    setSession(res, r.rows[0].user_id);
    res.json({ ok: true });
  }));

  app.post('/api/auth/logout', (req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });

  // Всё API админки — только после входа (витрина /api/shop и вход /api/auth открыты)
  app.use('/api', wrap(async (req, res, next) => {
    if (req.path.startsWith('/shop/') || req.path.startsWith('/auth/')) return next();
    const user = await currentUser(req);
    if (!user) throw httpError(401, 'Нужно войти в систему');
    req.user = user;
    next();
  }));

  app.get('/api/users', wrap(async (req, res) => {
    const r = await pool.query('SELECT user_id, username, full_name, created_at FROM app_users ORDER BY user_id');
    res.json(r.rows);
  }));

  app.post('/api/users', wrap(async (req, res) => {
    const { username, password, full_name } = req.body;
    validateCredentials(username, password);
    await pool.query('INSERT INTO app_users (username, password_hash, full_name) VALUES ($1, $2, $3)',
      [username.trim(), hashPassword(password), full_name || null]);
    res.status(201).json({ ok: true });
  }));

  app.put('/api/users/:id/password', wrap(async (req, res) => {
    const { password } = req.body;
    validateCredentials('x', password);
    const r = await pool.query('UPDATE app_users SET password_hash = $1 WHERE user_id = $2', [hashPassword(password), req.params.id]);
    if (!r.rowCount) throw httpError(404, 'Пользователь не найден');
    res.json({ ok: true });
  }));

  app.delete('/api/users/:id', wrap(async (req, res) => {
    if (+req.params.id === req.user.user_id) throw httpError(400, 'Нельзя удалить самого себя');
    const r = await pool.query('DELETE FROM app_users WHERE user_id = $1', [req.params.id]);
    if (!r.rowCount) throw httpError(404, 'Пользователь не найден');
    res.json({ ok: true });
  }));

  function validateCredentials(username, password) {
    if (!username || !String(username).trim()) throw httpError(400, 'Введите логин');
    if (!password || String(password).length < 6) throw httpError(400, 'Пароль должен быть не короче 6 символов');
  }
}

module.exports = { setupAuth };
