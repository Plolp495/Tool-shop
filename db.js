const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

const SEED_PRODUCTS = [
  { id: 1, name: 'Дрель ударная 750 Вт', description: 'Мощная дрель для бетона и дерева', price: 4590.0, image_url: 'https://picsum.photos/seed/drill/400/300', stock: 15 },
  { id: 2, name: 'Набор отверток 32 шт', description: 'Хром-ванадиевая сталь, магнитные наконечники', price: 1290.0, image_url: 'https://picsum.photos/seed/screw/400/300', stock: 40 },
  { id: 3, name: 'Молоток 500 г', description: 'Фибергласовая рукоятка, антивибрационная', price: 690.0, image_url: 'https://picsum.photos/seed/hammer/400/300', stock: 25 },
  { id: 4, name: 'Шуруповерт аккумуляторный 18V', description: '2 аккумулятора, кейс, LED-подсветка', price: 6890.0, image_url: 'https://picsum.photos/seed/driver/400/300', stock: 10 },
  { id: 5, name: 'Рулетка 5 м', description: 'Автостоп, магнитный зацеп, прорезиненный корпус', price: 390.0, image_url: 'https://picsum.photos/seed/tape/400/300', stock: 60 },
  { id: 6, name: 'Уровень лазерный', description: 'Проецирует горизонтальную и вертикальную линии', price: 3290.0, image_url: 'https://picsum.photos/seed/laser/400/300', stock: 8 },
  { id: 7, name: 'Набор ключей комбинированных 12 шт', description: 'Размеры 6–22 мм, хром-ванадиевая сталь', price: 1590.0, image_url: 'https://picsum.photos/seed/wrench/400/300', stock: 30 },
  { id: 8, name: 'Пила циркулярная 1400 Вт', description: 'Диск 185 мм, регулировка глубины и угла', price: 5790.0, image_url: 'https://picsum.photos/seed/saw/400/300', stock: 6 }
];

function emptyDb() {
  return {
    users: [],
    products: SEED_PRODUCTS.map(p => ({ ...p })),
    cart_items: [],
    orders: [],
    order_items: [],
    counters: { users: 0, cart_items: 0, orders: 0, order_items: 0 }
  };
}

function load() {
  if (!fs.existsSync(DB_PATH)) {
    const db = emptyDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    return db;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const db = JSON.parse(raw);
    // страховка на случай повреждённого/старого файла
    if (!db.users) db.users = [];
    if (!db.products) db.products = SEED_PRODUCTS.map(p => ({ ...p }));
    if (!db.cart_items) db.cart_items = [];
    if (!db.orders) db.orders = [];
    if (!db.order_items) db.order_items = [];
    if (!db.counters) db.counters = { users: 0, cart_items: 0, orders: 0, order_items: 0 };
    return db;
  } catch (e) {
    console.error('db.json повреждён, пересоздаю:', e.message);
    const db = emptyDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    return db;
  }
}

function save(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function nextId(db, table) {
  if (!db.counters[table]) db.counters[table] = 0;
  db.counters[table] += 1;
  // на случай, если файл правили вручную и id уже больше счётчика
  const maxExisting = db[table].reduce((m, r) => Math.max(m, r.id || 0), 0);
  if (db.counters[table] <= maxExisting) db.counters[table] = maxExisting + 1;
  return db.counters[table];
}

module.exports = { load, save, nextId, DB_PATH };