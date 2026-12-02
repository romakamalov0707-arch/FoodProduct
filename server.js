require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { Pool, types } = require('pg');
const { setupAuth } = require('./auth');
const { setupShop } = require('./shop');

// DATE/TIMESTAMP строками (без сдвига часового пояса), NUMERIC и COUNT — числами
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1114, (v) => v);
types.setTypeParser(1700, (v) => parseFloat(v));
types.setTypeParser(20, (v) => parseInt(v, 10));

// В облаке (Vercel + Neon) подключение задаётся одной строкой DATABASE_URL, локально — переменными PG* из .env
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  : new Pool();
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const TABLES = {
  categories: {
    title: 'Категории',
    pk: 'category_id',
    columns: [
      { name: 'category_name', label: 'Название', type: 'text', required: true },
      { name: 'description', label: 'Описание', type: 'text' },
    ],
    search: ['category_name', 'description'],
    extraSelect: '(SELECT COUNT(*) FROM products p WHERE p.category_id = t.category_id) AS products_count',
    extraColumns: [{ name: 'products_count', label: 'Товаров' }],
  },
  suppliers: {
    title: 'Поставщики',
    pk: 'supplier_id',
    columns: [
      { name: 'supplier_name', label: 'Название', type: 'text', required: true },
      { name: 'city', label: 'Город', type: 'text' },
      { name: 'phone', label: 'Телефон', type: 'text' },
      { name: 'email', label: 'Email', type: 'email' },
    ],
    search: ['supplier_name', 'city', 'phone', 'email'],
  },
  employees: {
    title: 'Сотрудники',
    pk: 'employee_id',
    columns: [
      { name: 'first_name', label: 'Имя', type: 'text', required: true },
      { name: 'last_name', label: 'Фамилия', type: 'text', required: true },
      { name: 'position', label: 'Должность', type: 'text', required: true },
      { name: 'phone', label: 'Телефон', type: 'text' },
      { name: 'hire_date', label: 'Дата найма', type: 'date' },
      { name: 'salary', label: 'Зарплата, ₸', type: 'money' },
    ],
    search: ['first_name', 'last_name', 'position', 'phone'],
  },
  customers: {
    title: 'Клиенты',
    pk: 'customer_id',
    columns: [
      { name: 'first_name', label: 'Имя', type: 'text', required: true },
      { name: 'last_name', label: 'Фамилия', type: 'text', required: true },
      { name: 'phone', label: 'Телефон', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'city', label: 'Город', type: 'text' },
      { name: 'registration_date', label: 'Регистрация', type: 'date' },
    ],
    search: ['first_name', 'last_name', 'phone', 'email', 'city'],
    extraSelect: '(SELECT COUNT(*) FROM orders o WHERE o.customer_id = t.customer_id) AS orders_count',
    extraColumns: [{ name: 'orders_count', label: 'Заказов' }],
  },
  products: {
    title: 'Продукты',
    pk: 'product_id',
    columns: [
      { name: 'image_url', label: 'Фото', type: 'image' },
      { name: 'product_name', label: 'Название', type: 'text', required: true },
      { name: 'category_id', label: 'Категория', type: 'ref', ref: 'categories', display: 'category_name' },
      { name: 'supplier_id', label: 'Поставщик', type: 'ref', ref: 'suppliers', display: 'supplier_name' },
      { name: 'unit', label: 'Ед.', type: 'select', options: ['шт', 'кг', 'л', 'уп'], required: true },
      { name: 'price', label: 'Цена, ₸', type: 'money', required: true },
      { name: 'stock_quantity', label: 'Остаток', type: 'int' },
      { name: 'production_date', label: 'Изготовлен', type: 'date' },
      { name: 'expiry_date', label: 'Годен до', type: 'date' },
    ],
    search: ['product_name'],
    joins: 'LEFT JOIN categories c ON c.category_id = t.category_id LEFT JOIN suppliers s ON s.supplier_id = t.supplier_id',
    extraSelect: 'c.category_name, s.supplier_name',
    filters: ['category_id', 'supplier_id'],
  },
  payments: {
    title: 'Платежи',
    pk: 'payment_id',
    columns: [
      { name: 'order_id', label: 'Заказ №', type: 'int', required: true },
      { name: 'amount', label: 'Сумма, ₸', type: 'money', required: true },
      { name: 'payment_method', label: 'Способ оплаты', type: 'select', options: ['наличные', 'карта', 'Kaspi QR'] },
      { name: 'payment_date', label: 'Дата оплаты', type: 'datetime' },
    ],
    search: ['payment_method', 'order_id'],
    filters: ['payment_method'],
    defaultSort: 'payment_date',
  },
};

const LOOKUPS = {
  categories: 'SELECT category_id AS id, category_name AS label FROM categories ORDER BY category_name',
  suppliers: 'SELECT supplier_id AS id, supplier_name AS label FROM suppliers ORDER BY supplier_name',
  customers: "SELECT customer_id AS id, first_name || ' ' || last_name || ' (' || phone || ')' AS label FROM customers ORDER BY last_name, first_name",
  employees: "SELECT employee_id AS id, first_name || ' ' || last_name || ' — ' || position AS label FROM employees ORDER BY last_name",
  products: 'SELECT product_id AS id, product_name AS label, price, unit, stock_quantity FROM products ORDER BY product_name',
};

const ORDER_STATUSES = ['новый', 'оплачен', 'доставлен', 'отменён'];
const PAYMENT_METHODS = ['наличные', 'карта', 'Kaspi QR'];

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function paging(query) {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 25, 1), 200);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
}

function cleanValue(col, v) {
  if (v === undefined) return undefined;
  if (v === '' || v === null) return null;
  if (col.type === 'datetime' && typeof v === 'string') return v.replace('T', ' ');
  return v;
}

function getTable(name) {
  const t = TABLES[name];
  if (!t) throw httpError(404, 'Таблица не найдена');
  return t;
}

async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

// Заказ, позиции, списание со склада и (если указан способ) оплата — всё в одной транзакции
async function createOrder(client, { customer_id, employee_id, items, payment_method }) {
  if (!customer_id) throw httpError(400, 'Выберите клиента');
  if (!Array.isArray(items) || !items.length) throw httpError(400, 'Добавьте хотя бы один товар');
  if (payment_method && !PAYMENT_METHODS.includes(payment_method)) throw httpError(400, 'Неизвестный способ оплаты');

  const o = await client.query(
    'INSERT INTO orders (customer_id, employee_id, status) VALUES ($1, $2, $3) RETURNING order_id',
    [customer_id, employee_id || null, payment_method ? 'оплачен' : 'новый']);
  const orderId = o.rows[0].order_id;
  let total = 0;
  for (const it of items) {
    const qty = parseInt(it.quantity, 10);
    if (!qty || qty < 1) throw httpError(400, 'Количество должно быть больше 0');
    const p = await client.query(
      'SELECT product_name, price, stock_quantity FROM products WHERE product_id = $1 FOR UPDATE', [it.product_id]);
    if (!p.rows.length) throw httpError(400, `Товар #${it.product_id} не найден`);
    const prod = p.rows[0];
    if (prod.stock_quantity < qty) throw httpError(400, `Недостаточно на складе: «${prod.product_name}» (есть ${prod.stock_quantity})`);
    await client.query('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)',
      [orderId, it.product_id, qty, prod.price]);
    await client.query('UPDATE products SET stock_quantity = stock_quantity - $1 WHERE product_id = $2', [qty, it.product_id]);
    total += qty * prod.price;
  }
  if (payment_method) {
    await client.query('INSERT INTO payments (order_id, amount, payment_method) VALUES ($1, $2, $3)', [orderId, total, payment_method]);
  }
  return { order_id: orderId, total };
}

function sendCsv(res, filename, columns, rows) {
  const cell = (v) => {
    const s = v == null ? '' : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map((c) => cell(c.label)).join(';')];
  for (const r of rows) lines.push(columns.map((c) => cell(c.get ? c.get(r) : r[c.name])).join(';'));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}.csv`);
  // BOM и «;» — чтобы Excel сразу открыл кириллицу и разбил по столбцам
  res.send('﻿' + lines.join('\r\n'));
}

setupShop(app, { pool, wrap, httpError, transaction, createOrder });
setupAuth(app, pool, wrap, httpError);

const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

app.post('/api/upload', express.raw({ type: 'image/*', limit: '8mb' }), wrap(async (req, res) => {
  const ext = IMAGE_TYPES[req.headers['content-type']];
  if (!ext) throw httpError(400, 'Можно загружать только JPG, PNG, WEBP или GIF');
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw httpError(400, 'Файл пустой');
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  try {
    await fs.promises.writeFile(path.join(UPLOAD_DIR, name), req.body);
  } catch (e) {
    if (['EROFS', 'EACCES', 'EPERM'].includes(e.code)) throw httpError(400, 'На этом хостинге нельзя сохранять файлы — вставьте ссылку на фото');
    throw e;
  }
  res.status(201).json({ url: `/uploads/${name}` });
}));

app.get('/api/meta', (req, res) => {
  const meta = {};
  for (const [key, t] of Object.entries(TABLES)) {
    meta[key] = { title: t.title, pk: t.pk, columns: t.columns, extraColumns: t.extraColumns || [], filters: t.filters || [] };
  }
  res.json({ tables: meta, orderStatuses: ORDER_STATUSES, paymentMethods: PAYMENT_METHODS, user: req.user });
});

app.get('/api/health', wrap(async (req, res) => {
  const r = await pool.query('SELECT current_database() AS db');
  res.json({ ok: true, ...r.rows[0] });
}));

app.get('/api/lookup/:name', wrap(async (req, res) => {
  const sql = LOOKUPS[req.params.name];
  if (!sql) throw httpError(404, 'Справочник не найден');
  res.json((await pool.query(sql)).rows);
}));

app.get('/api/stats', wrap(async (req, res) => {
  const [counts, byStatus, byMonth, topProducts, lowStock, expiring, byMethod, recent] = await Promise.all([
    pool.query(`SELECT
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM customers) AS customers,
      (SELECT COUNT(*) FROM orders) AS orders,
      (SELECT COUNT(*) FROM orders WHERE status = 'новый') AS new_orders,
      (SELECT COALESCE(SUM(amount), 0) FROM payments) AS revenue,
      (SELECT COALESCE(AVG(amount), 0) FROM payments) AS avg_check`),
    pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status ORDER BY count DESC'),
    pool.query(`SELECT to_char(date_trunc('month', payment_date), 'YYYY-MM') AS month, SUM(amount) AS total
      FROM payments GROUP BY 1 ORDER BY 1 DESC LIMIT 12`),
    pool.query(`SELECT p.product_name, SUM(oi.quantity) AS qty, SUM(oi.quantity * oi.price) AS total
      FROM order_items oi JOIN products p ON p.product_id = oi.product_id
      GROUP BY p.product_name ORDER BY total DESC LIMIT 7`),
    pool.query('SELECT product_id, product_name, stock_quantity, unit FROM products ORDER BY stock_quantity ASC LIMIT 7'),
    pool.query('SELECT product_id, product_name, expiry_date FROM products WHERE expiry_date IS NOT NULL ORDER BY expiry_date ASC LIMIT 7'),
    pool.query('SELECT payment_method, COUNT(*) AS count, SUM(amount) AS total FROM payments GROUP BY 1 ORDER BY total DESC'),
    pool.query(`SELECT o.order_id, o.order_date, o.status, c.first_name || ' ' || c.last_name AS customer,
      (SELECT COALESCE(SUM(quantity * price), 0) FROM order_items WHERE order_id = o.order_id) AS total
      FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id
      ORDER BY o.order_date DESC LIMIT 6`),
  ]);
  res.json({
    counts: counts.rows[0],
    byStatus: byStatus.rows,
    byMonth: byMonth.rows.reverse(),
    topProducts: topProducts.rows,
    lowStock: lowStock.rows,
    expiring: expiring.rows,
    byMethod: byMethod.rows,
    recent: recent.rows,
  });
}));

// Отменённые заказы в продажи не считаются
app.get('/api/reports', wrap(async (req, res) => {
  const range = await pool.query("SELECT MIN(order_date)::date::text AS min, MAX(order_date)::date::text AS max FROM orders");
  const from = req.query.from || range.rows[0].min;
  const to = req.query.to || range.rows[0].max;
  const p = [from, to];
  const period = "o.status <> 'отменён' AND o.order_date >= $1::date AND o.order_date < $2::date + 1";
  const days = (new Date(to) - new Date(from)) / 864e5;
  const step = days <= 45 ? 'day' : days <= 200 ? 'week' : 'month';

  const [summary, byCategory, topCustomers, topProducts, byEmployee, byDay] = await Promise.all([
    pool.query(`SELECT COUNT(DISTINCT o.order_id) AS orders, COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue,
        COUNT(DISTINCT o.customer_id) AS customers, COALESCE(SUM(oi.quantity), 0) AS items
      FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE ${period}`, p),
    pool.query(`SELECT c.category_name, SUM(oi.quantity * oi.price) AS revenue, SUM(oi.quantity) AS qty
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      JOIN products pr ON pr.product_id = oi.product_id
      JOIN categories c ON c.category_id = pr.category_id
      WHERE ${period} GROUP BY c.category_name ORDER BY revenue DESC`, p),
    pool.query(`SELECT cu.first_name || ' ' || cu.last_name AS name, cu.phone, COUNT(DISTINCT o.order_id) AS orders,
        SUM(oi.quantity * oi.price) AS revenue
      FROM orders o
      JOIN customers cu ON cu.customer_id = o.customer_id
      JOIN order_items oi ON oi.order_id = o.order_id
      WHERE ${period} GROUP BY cu.customer_id ORDER BY revenue DESC LIMIT 10`, p),
    pool.query(`SELECT pr.product_name, pr.unit, SUM(oi.quantity) AS qty, SUM(oi.quantity * oi.price) AS revenue
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      JOIN products pr ON pr.product_id = oi.product_id
      WHERE ${period} GROUP BY pr.product_id ORDER BY revenue DESC LIMIT 10`, p),
    pool.query(`SELECT e.first_name || ' ' || e.last_name AS name, e.position, COUNT(DISTINCT o.order_id) AS orders,
        SUM(oi.quantity * oi.price) AS revenue
      FROM orders o
      JOIN employees e ON e.employee_id = o.employee_id
      JOIN order_items oi ON oi.order_id = o.order_id
      WHERE ${period} GROUP BY e.employee_id ORDER BY revenue DESC`, p),
    // generate_series — чтобы периоды без продаж тоже попали на график (с нулями)
    pool.query(`WITH s AS (
        SELECT to_char(date_trunc('${step}', o.order_date), 'YYYY-MM-DD') AS period,
          COUNT(DISTINCT o.order_id) AS orders, SUM(oi.quantity) AS items, SUM(oi.quantity * oi.price) AS revenue
        FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
        WHERE ${period} GROUP BY 1)
      SELECT to_char(g, 'YYYY-MM-DD') AS period, COALESCE(s.orders, 0) AS orders,
        COALESCE(s.items, 0) AS items, COALESCE(s.revenue, 0) AS revenue
      FROM generate_series(date_trunc('${step}', $1::timestamp), $2::timestamp, interval '1 ${step}') g
      LEFT JOIN s ON s.period = to_char(g, 'YYYY-MM-DD')
      ORDER BY g`, p),
  ]);
  res.json({
    from, to, min: range.rows[0].min, max: range.rows[0].max,
    summary: summary.rows[0], byCategory: byCategory.rows, topCustomers: topCustomers.rows,
    topProducts: topProducts.rows, byEmployee: byEmployee.rows, series: byDay.rows, step,
  });
}));

const ORDER_SELECT = `
  SELECT o.order_id, o.customer_id, o.employee_id, o.order_date, o.status,
    c.first_name || ' ' || c.last_name AS customer_name, c.phone AS customer_phone,
    e.first_name || ' ' || e.last_name AS employee_name,
    (SELECT COALESCE(SUM(quantity * price), 0) FROM order_items WHERE order_id = o.order_id) AS total,
    (SELECT COUNT(*) FROM order_items WHERE order_id = o.order_id) AS items_count,
    pay.payment_method, pay.amount AS paid_amount
  FROM orders o
  LEFT JOIN customers c ON c.customer_id = o.customer_id
  LEFT JOIN employees e ON e.employee_id = o.employee_id
  LEFT JOIN payments pay ON pay.order_id = o.order_id`;

function ordersQuery(query) {
  const where = [];
  const params = [];
  if (query.q) {
    params.push(`%${query.q}%`, String(query.q).trim());
    where.push('(o.order_id::text = $2 OR c.first_name ILIKE $1 OR c.last_name ILIKE $1 OR c.phone ILIKE $1)');
  }
  if (query.status) {
    params.push(query.status);
    where.push(`o.status = $${params.length}`);
  }
  if (query.customer_id) {
    params.push(query.customer_id);
    where.push(`o.customer_id = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sortable = ['order_id', 'order_date', 'total', 'status', 'customer_name'];
  const sort = sortable.includes(query.sort) ? query.sort : 'order_date';
  const dir = query.dir === 'asc' ? 'ASC' : 'DESC';
  return {
    params,
    countSql: `SELECT COUNT(*) AS n FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id ${whereSql}`,
    sql: `SELECT * FROM (${ORDER_SELECT} ${whereSql}) x ORDER BY ${sort} ${dir} NULLS LAST`,
  };
}

app.get('/api/orders', wrap(async (req, res) => {
  const { limit, offset } = paging(req.query);
  const q = ordersQuery(req.query);
  const [total, rows] = await Promise.all([
    pool.query(q.countSql, q.params),
    pool.query(`${q.sql} LIMIT ${limit} OFFSET ${offset}`, q.params),
  ]);
  res.json({ rows: rows.rows, total: total.rows[0].n });
}));

app.get('/api/orders/export', wrap(async (req, res) => {
  const q = ordersQuery(req.query);
  const rows = (await pool.query(q.sql, q.params)).rows;
  sendCsv(res, 'Заказы', [
    { name: 'order_id', label: '№' },
    { name: 'order_date', label: 'Дата' },
    { name: 'customer_name', label: 'Клиент' },
    { name: 'customer_phone', label: 'Телефон' },
    { name: 'employee_name', label: 'Сотрудник' },
    { name: 'items_count', label: 'Позиций' },
    { label: 'Сумма', get: (r) => String(r.total).replace('.', ',') },
    { name: 'payment_method', label: 'Оплата' },
    { name: 'status', label: 'Статус' },
  ], rows);
}));

app.get('/api/orders/:id', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const order = await pool.query(`${ORDER_SELECT} WHERE o.order_id = $1`, [id]);
  if (!order.rows.length) throw httpError(404, 'Заказ не найден');
  const [items, payment] = await Promise.all([
    pool.query(`SELECT oi.order_item_id, oi.product_id, p.product_name, p.unit, oi.quantity, oi.price, oi.quantity * oi.price AS sum
      FROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id
      WHERE oi.order_id = $1 ORDER BY oi.order_item_id`, [id]),
    pool.query('SELECT * FROM payments WHERE order_id = $1', [id]),
  ]);
  res.json({ ...order.rows[0], items: items.rows, payment: payment.rows[0] || null });
}));

app.post('/api/orders', wrap(async (req, res) => {
  const result = await transaction((client) => createOrder(client, req.body));
  res.status(201).json(result);
}));

app.patch('/api/orders/:id/status', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) throw httpError(400, 'Неизвестный статус');
  await transaction(async (client) => {
    const cur = await client.query('SELECT status FROM orders WHERE order_id = $1 FOR UPDATE', [id]);
    if (!cur.rows.length) throw httpError(404, 'Заказ не найден');
    const prev = cur.rows[0].status;
    if (prev === 'отменён' && status !== 'отменён') throw httpError(400, 'Отменённый заказ нельзя вернуть в работу');
    // При отмене товар возвращается на склад
    if (status === 'отменён' && prev !== 'отменён') {
      await client.query(`UPDATE products p SET stock_quantity = p.stock_quantity + oi.quantity
        FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.product_id`, [id]);
    }
    await client.query('UPDATE orders SET status = $1 WHERE order_id = $2', [status, id]);
  });
  res.json({ ok: true });
}));

app.post('/api/orders/:id/pay', wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { payment_method } = req.body;
  if (!PAYMENT_METHODS.includes(payment_method)) throw httpError(400, 'Выберите способ оплаты');
  await transaction(async (client) => {
    const o = await client.query('SELECT status FROM orders WHERE order_id = $1 FOR UPDATE', [id]);
    if (!o.rows.length) throw httpError(404, 'Заказ не найден');
    if (o.rows[0].status === 'отменён') throw httpError(400, 'Заказ отменён');
    const t = await client.query('SELECT COALESCE(SUM(quantity * price), 0) AS total FROM order_items WHERE order_id = $1', [id]);
    await client.query('INSERT INTO payments (order_id, amount, payment_method) VALUES ($1, $2, $3)', [id, t.rows[0].total, payment_method]);
    if (o.rows[0].status === 'новый') await client.query("UPDATE orders SET status = 'оплачен' WHERE order_id = $1", [id]);
  });
  res.json({ ok: true });
}));

app.delete('/api/orders/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM orders WHERE order_id = $1', [parseInt(req.params.id, 10)]);
  if (!r.rowCount) throw httpError(404, 'Заказ не найден');
  res.json({ ok: true });
}));

function tableQuery(name, query) {
  const t = getTable(name);
  const where = [];
  const params = [];
  if (query.q) {
    params.push(`%${query.q}%`);
    where.push(`(${t.search.map((c) => `t.${c}::text ILIKE $1`).join(' OR ')})`);
  }
  for (const f of t.filters || []) {
    if (query[f]) {
      params.push(query[f]);
      where.push(`t.${f} = $${params.length}`);
    }
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const ownCols = [t.pk, ...t.columns.map((c) => c.name)];
  const sortable = [...ownCols, ...(t.extraColumns || []).map((c) => c.name)];
  const sortCol = sortable.includes(query.sort) ? query.sort : (t.defaultSort || t.pk);
  const sortExpr = ownCols.includes(sortCol) ? `t.${sortCol}` : sortCol;
  const dir = query.dir === 'desc' || (!query.sort && t.defaultSort) ? 'DESC' : 'ASC';
  const joins = t.joins || '';
  const extra = t.extraSelect ? `, ${t.extraSelect}` : '';
  return {
    t,
    params,
    countSql: `SELECT COUNT(*) AS n FROM ${name} t ${joins} ${whereSql}`,
    sql: `SELECT t.*${extra} FROM ${name} t ${joins} ${whereSql} ORDER BY ${sortExpr} ${dir} NULLS LAST`,
  };
}

app.get('/api/t/:table', wrap(async (req, res) => {
  const { limit, offset } = paging(req.query);
  const q = tableQuery(req.params.table, req.query);
  const [total, rows] = await Promise.all([
    pool.query(q.countSql, q.params),
    pool.query(`${q.sql} LIMIT ${limit} OFFSET ${offset}`, q.params),
  ]);
  res.json({ rows: rows.rows, total: total.rows[0].n });
}));

app.get('/api/t/:table/export', wrap(async (req, res) => {
  const q = tableQuery(req.params.table, req.query);
  const rows = (await pool.query(q.sql, q.params)).rows;
  const cols = [
    { name: q.t.pk, label: 'ID' },
    ...q.t.columns.filter((c) => c.type !== 'image').map((c) => ({
      label: c.label,
      get: (r) => {
        const v = c.type === 'ref' ? r[c.display] : r[c.name];
        return c.type === 'money' && v != null ? String(v).replace('.', ',') : v;
      },
    })),
    ...(q.t.extraColumns || []),
  ];
  sendCsv(res, q.t.title, cols, rows);
}));

app.post('/api/t/:table', wrap(async (req, res) => {
  const name = req.params.table;
  const t = getTable(name);
  const cols = [];
  const vals = [];
  for (const c of t.columns) {
    const v = cleanValue(c, req.body[c.name]);
    if (v === undefined || v === null) continue;
    cols.push(c.name);
    vals.push(v);
  }
  if (!cols.length) throw httpError(400, 'Заполните поля');
  const r = await pool.query(
    `INSERT INTO ${name} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`, vals);
  res.status(201).json(r.rows[0]);
}));

app.put('/api/t/:table/:id', wrap(async (req, res) => {
  const name = req.params.table;
  const t = getTable(name);
  const sets = [];
  const vals = [];
  for (const c of t.columns) {
    const v = cleanValue(c, req.body[c.name]);
    if (v === undefined) continue;
    vals.push(v);
    sets.push(`${c.name} = $${vals.length}`);
  }
  if (!sets.length) throw httpError(400, 'Нет данных для сохранения');
  vals.push(req.params.id);
  const r = await pool.query(`UPDATE ${name} SET ${sets.join(', ')} WHERE ${t.pk} = $${vals.length} RETURNING *`, vals);
  if (!r.rows.length) throw httpError(404, 'Запись не найдена');
  res.json(r.rows[0]);
}));

app.delete('/api/t/:table/:id', wrap(async (req, res) => {
  const name = req.params.table;
  const t = getTable(name);
  const r = await pool.query(`DELETE FROM ${name} WHERE ${t.pk} = $1`, [req.params.id]);
  if (!r.rowCount) throw httpError(404, 'Запись не найдена');
  res.json({ ok: true });
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));

const PG_MESSAGES = {
  23503: 'Нельзя выполнить: есть связанные записи (например, товар используется в заказах)',
  23505: 'Такое значение уже существует (должно быть уникальным)',
  23514: 'Значение не прошло проверку (например, цена должна быть больше 0, срок годности — не раньше даты изготовления)',
  23502: 'Не заполнено обязательное поле',
  '22P02': 'Неверный формат числа',
  '22007': 'Неверный формат даты',
  '22008': 'Неверная дата',
  '22001': 'Слишком длинное значение',
};
const PG_CONNECT_MESSAGES = {
  '28P01': 'Неверный пароль PostgreSQL — проверьте PGPASSWORD в файле .env',
  '3D000': 'База данных не найдена — проверьте PGDATABASE в файле .env',
  ECONNREFUSED: 'Нет подключения к PostgreSQL — проверьте, что сервер запущен и порт в .env верный',
};

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Файл слишком большой (максимум 8 МБ)' });
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (PG_MESSAGES[err.code]) return res.status(400).json({ error: PG_MESSAGES[err.code], detail: err.detail });
  if (/password must be a string/.test(err.message)) {
    return res.status(500).json({ error: 'Не указан пароль PostgreSQL — впишите его в файл .env (PGPASSWORD=...) и перезапустите сайт' });
  }
  console.error(err);
  res.status(500).json({ error: PG_CONNECT_MESSAGES[err.code] || err.message });
});

// Таблицы, которых не было в исходной базе: пользователи админки и фото товаров
async function migrate() {
  await pool.query(`CREATE TABLE IF NOT EXISTS app_users (
    user_id       SERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(200) NOT NULL,
    full_name     VARCHAR(100),
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)');
}

const ready = migrate().catch((e) => {
  console.error('Не удалось подключиться к PostgreSQL:', PG_CONNECT_MESSAGES[e.code] || e.message);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Магазин:      http://localhost:${PORT}`);
  console.log(`Админ-панель: http://localhost:${PORT}/admin`);
  await ready;
  try {
    const r = await pool.query('SELECT current_database() AS db');
    console.log(`PostgreSQL подключен: база "${r.rows[0].db}"`);
  } catch { /* ошибка уже выведена выше */ }
});

module.exports = app;
