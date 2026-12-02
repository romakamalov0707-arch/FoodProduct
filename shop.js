const digits = (s) => String(s || '').replace(/\D/g, '');

function normalizePhone(raw) {
  let d = digits(raw);
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  if (d.length !== 11) return null;
  return `+${d[0]} ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
}

function setupShop(app, { pool, wrap, httpError, transaction, createOrder }) {
  app.get('/api/shop/categories', wrap(async (req, res) => {
    const r = await pool.query(`SELECT c.category_id, c.category_name, COUNT(p.product_id) AS count
      FROM categories c LEFT JOIN products p ON p.category_id = c.category_id
      GROUP BY c.category_id ORDER BY c.category_name`);
    res.json(r.rows);
  }));

  app.get('/api/shop/products', wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      where.push(`p.product_name ILIKE $${params.length}`);
    }
    if (req.query.category_id) {
      params.push(req.query.category_id);
      where.push(`p.category_id = $${params.length}`);
    }
    const sorts = {
      name: 'p.product_name',
      price_asc: 'p.price ASC',
      price_desc: 'p.price DESC',
      popular: '(SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE product_id = p.product_id) DESC',
    };
    const r = await pool.query(`SELECT p.product_id, p.product_name, p.price, p.unit, p.stock_quantity, p.image_url,
        p.category_id, c.category_name
      FROM products p LEFT JOIN categories c ON c.category_id = p.category_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY p.stock_quantity > 0 DESC, ${sorts[req.query.sort] || sorts.popular}, p.product_name`, params);
    res.json(r.rows);
  }));

  // Покупатель находится по телефону; если такого нет — создаётся новый клиент
  app.post('/api/shop/order', wrap(async (req, res) => {
    const { first_name, last_name, email, city, items } = req.body;
    const phone = normalizePhone(req.body.phone);
    if (!first_name || !String(first_name).trim()) throw httpError(400, 'Укажите имя');
    if (!last_name || !String(last_name).trim()) throw httpError(400, 'Укажите фамилию');
    if (!phone) throw httpError(400, 'Укажите телефон в формате +7 XXX XXX XX XX');

    const result = await transaction(async (client) => {
      const found = await client.query(
        "SELECT customer_id FROM customers WHERE regexp_replace(phone, '\\D', '', 'g') = $1", [digits(phone)]);
      let customerId = found.rows[0]?.customer_id;
      if (!customerId) {
        const c = await client.query(
          'INSERT INTO customers (first_name, last_name, phone, email, city) VALUES ($1, $2, $3, $4, $5) RETURNING customer_id',
          [first_name.trim(), last_name.trim(), phone, email?.trim() || null, city?.trim() || null]);
        customerId = c.rows[0].customer_id;
      }
      return createOrder(client, { customer_id: customerId, items });
    });
    res.status(201).json(result);
  }));

  app.get('/api/shop/track', wrap(async (req, res) => {
    const id = parseInt(req.query.order_id, 10);
    const phone = digits(normalizePhone(req.query.phone));
    if (!id || !phone) throw httpError(400, 'Укажите номер заказа и телефон');
    const o = await pool.query(`SELECT o.order_id, o.order_date, o.status,
        (SELECT COALESCE(SUM(quantity * price), 0) FROM order_items WHERE order_id = o.order_id) AS total
      FROM orders o JOIN customers c ON c.customer_id = o.customer_id
      WHERE o.order_id = $1 AND regexp_replace(c.phone, '\\D', '', 'g') = $2`, [id, phone]);
    if (!o.rows.length) throw httpError(404, 'Заказ не найден — проверьте номер и телефон');
    const items = await pool.query(`SELECT p.product_name, p.unit, oi.quantity, oi.price
      FROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id WHERE oi.order_id = $1`, [id]);
    res.json({ ...o.rows[0], items: items.rows });
  }));
}

module.exports = { setupShop };
