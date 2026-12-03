const express = require('express');
require('dotenv').config();

const { load, save, nextId } = require('./db');
const { authRequired } = require('./auth');

const router = express.Router();

// Каталог товаров (публичный)
router.get('/products', (req, res) => {
  try {
    const db = load();
    res.json(db.products);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Профиль текущего пользователя
router.get('/me', authRequired, (req, res) => {
  try {
    const db = load();
    const user = db.users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Корзина: получить
router.get('/cart', authRequired, (req, res) => {
  try {
    const db = load();
    const items = db.cart_items
      .filter(c => c.user_id === req.user.id)
      .map(c => {
        const p = db.products.find(pr => pr.id === c.product_id);
        return {
          id: c.id,
          quantity: c.quantity,
          product_id: c.product_id,
          name: p ? p.name : 'Товар удалён',
          price: p ? p.price : 0,
          image_url: p ? p.image_url : null
        };
      })
      .sort((a, b) => a.id - b.id);
    res.json(items);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Корзина: добавить / увеличить
router.post('/cart', authRequired, (req, res) => {
  const productId = Number(req.body.product_id);
  const qty = Number(req.body.quantity) || 1;
  if (!productId || qty < 1) return res.status(400).json({ error: 'Неверные данные' });
  try {
    const db = load();
    const product = db.products.find(p => p.id === productId);
    if (!product) return res.status(404).json({ error: 'Товар не найден' });

    const existing = db.cart_items.find(
      c => c.user_id === req.user.id && c.product_id === productId
    );
    if (existing) {
      existing.quantity += qty;
    } else {
      db.cart_items.push({
        id: nextId(db, 'cart_items'),
        user_id: req.user.id,
        product_id: productId,
        quantity: qty
      });
    }
    save(db);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Корзина: изменить количество
router.put('/cart/:id', authRequired, (req, res) => {
  const qty = Number(req.body.quantity);
  if (!qty || qty < 1) return res.status(400).json({ error: 'Неверное количество' });
  try {
    const db = load();
    const item = db.cart_items.find(
      c => c.id === Number(req.params.id) && c.user_id === req.user.id
    );
    if (!item) return res.status(404).json({ error: 'Позиция не найдена' });
    item.quantity = qty;
    save(db);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Корзина: удалить
router.delete('/cart/:id', authRequired, (req, res) => {
  try {
    const db = load();
    const idx = db.cart_items.findIndex(
      c => c.id === Number(req.params.id) && c.user_id === req.user.id
    );
    if (idx === -1) return res.status(404).json({ error: 'Позиция не найдена' });
    db.cart_items.splice(idx, 1);
    save(db);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Оформить заказ
router.post('/orders', authRequired, (req, res) => {
  try {
    const db = load();
    const myCart = db.cart_items.filter(c => c.user_id === req.user.id);
    if (myCart.length === 0) return res.status(400).json({ error: 'Корзина пуста' });

    let total = 0;
    const orderId = nextId(db, 'orders');
    const created_at = new Date().toISOString();

    for (const c of myCart) {
      const product = db.products.find(p => p.id === c.product_id);
      if (!product) continue;
      total += Number(product.price) * c.quantity;
      db.order_items.push({
        id: nextId(db, 'order_items'),
        order_id: orderId,
        product_id: product.id,
        quantity: c.quantity,
        price: product.price
      });
    }

    const order = { id: orderId, user_id: req.user.id, total, status: 'new', created_at };
    db.orders.push(order);

    // очистить корзину
    db.cart_items = db.cart_items.filter(c => c.user_id !== req.user.id);
    save(db);

    res.json({
      id: order.id,
      total: order.total,
      status: order.status,
      created_at: order.created_at
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Мои заказы
router.get('/orders', authRequired, (req, res) => {
  try {
    const db = load();
    const myOrders = db.orders
      .filter(o => o.user_id === req.user.id)
      .sort((a, b) => b.id - a.id)
      .map(o => {
        const items = db.order_items
          .filter(it => it.order_id === o.id)
          .map(it => {
            const p = db.products.find(pr => pr.id === it.product_id);
            return {
              quantity: it.quantity,
              price: it.price,
              name: p ? p.name : 'Товар удалён'
            };
          });
        return {
          id: o.id,
          total: o.total,
          status: o.status,
          created_at: o.created_at,
          items
        };
      });
    res.json(myOrders);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

module.exports = router;