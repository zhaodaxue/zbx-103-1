const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'canteen.db');
let db = null;

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function queryAll(sql, params) {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(sql, params) {
  db.run(sql, params);
  saveDb();
}

function getToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isInTimeSlot() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const t = h * 60 + m;
  const slot1Start = 11 * 60 + 30;
  const slot1End = 13 * 60;
  const slot2Start = 17 * 60;
  const slot2End = 18 * 60 + 30;
  return (t >= slot1Start && t <= slot1End) || (t >= slot2Start && t <= slot2End);
}

function isDayEnded() {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const t = h * 60 + m;
  const dayEnd = 18 * 60 + 30;
  return t > dayEnd;
}

async function initDb() {
  const SQL = await initSqlJs();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      menu_name TEXT NOT NULL,
      total_portions INTEGER NOT NULL,
      remaining_portions INTEGER NOT NULL,
      UNIQUE(date)
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      name TEXT NOT NULL,
      phone_last4 TEXT NOT NULL,
      portions INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'registered',
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE(date, phone_last4)
    );
  `);
  saveDb();
}

app.get('/api/today', (req, res) => {
  const date = getToday();
  const menu = queryOne('SELECT * FROM menus WHERE date = ?', [date]);
  const registrations = queryAll('SELECT * FROM registrations WHERE date = ?', [date]);
  const timeSlots = [
    { label: '午间 11:30-13:00', start: '11:30', end: '13:00' },
    { label: '晚间 17:00-18:30', start: '17:00', end: '18:30' }
  ];

  let menuData = null;
  if (menu) {
    const regStats = queryOne('SELECT COALESCE(SUM(portions), 0) as registered_total FROM registrations WHERE date = ?', [date]);
    menuData = {
      ...menu,
      available_portions: menu.total_portions - regStats.registered_total
    };
  }

  res.json({ date, menu: menuData, registrations, timeSlots, inTimeSlot: isInTimeSlot(), isDayEnded: isDayEnded(), isToday: true });
});

app.post('/api/register', (req, res) => {
  const date = getToday();

  if (isDayEnded()) {
    return res.status(400).json({ error: '当日运营已结束，数据只读' });
  }

  if (!isInTimeSlot()) {
    return res.status(400).json({ error: '当前不在可领取时段内（11:30-13:00 / 17:00-18:30）' });
  }

  const { name, phone_last4, portions } = req.body;

  if (!name || !phone_last4 || !portions) {
    return res.status(400).json({ error: '请填写完整信息' });
  }

  if (!/^\d{4}$/.test(phone_last4)) {
    return res.status(400).json({ error: '手机号后四位必须为4位数字' });
  }

  const portionsNum = Number(portions);
  if (!Number.isInteger(portionsNum) || portionsNum < 1 || portionsNum > 2) {
    return res.status(400).json({ error: '领取份数仅可为1或2' });
  }

  const menu = queryOne('SELECT * FROM menus WHERE date = ?', [date]);
  if (!menu) {
    return res.status(400).json({ error: '当日尚未开放登记' });
  }

  const existing = queryOne('SELECT * FROM registrations WHERE date = ? AND phone_last4 = ?', [date, phone_last4]);
  if (existing) {
    return res.status(400).json({ error: '同一手机号后四位当日仅可登记一次' });
  }

  const regStats = queryOne('SELECT COALESCE(SUM(portions), 0) as registered_total FROM registrations WHERE date = ?', [date]);
  const available = menu.total_portions - regStats.registered_total;
  if (portionsNum > available) {
    return res.status(400).json({ error: `剩余份数不足，当前剩余 ${available} 份` });
  }

  db.run('INSERT INTO registrations (date, name, phone_last4, portions) VALUES (?, ?, ?, ?)', [date, name, phone_last4, portionsNum]);
  saveDb();

  const row = queryOne('SELECT last_insert_rowid() as id');
  res.json({ id: row.id, message: '登记成功' });
});

app.post('/api/confirm/:id', (req, res) => {
  if (isDayEnded()) {
    return res.status(400).json({ error: '当日运营已结束，数据只读' });
  }

  const date = getToday();
  const reg = queryOne('SELECT * FROM registrations WHERE id = ? AND date = ?', [req.params.id, date]);

  if (!reg) {
    return res.status(404).json({ error: '登记记录不存在' });
  }

  if (reg.status === 'confirmed') {
    return res.status(400).json({ error: '已确认领取，请勿重复操作' });
  }

  const menu = queryOne('SELECT * FROM menus WHERE date = ?', [date]);
  if (!menu || menu.remaining_portions < reg.portions) {
    return res.status(400).json({ error: '库存不足，无法确认领取' });
  }

  db.run('UPDATE registrations SET status = ? WHERE id = ?', ['confirmed', req.params.id]);
  db.run('UPDATE menus SET remaining_portions = remaining_portions - ? WHERE date = ?', [reg.portions, date]);
  saveDb();
  res.json({ message: '确认领取成功' });
});

app.put('/api/menu', (req, res) => {
  if (isDayEnded()) {
    return res.status(400).json({ error: '当日运营已结束，数据只读' });
  }

  const date = getToday();
  const { menu_name, total_portions } = req.body;

  if (!menu_name || !total_portions || total_portions <= 0) {
    return res.status(400).json({ error: '请填写有效菜单名称和份数' });
  }

  const existing = queryOne('SELECT * FROM menus WHERE date = ?', [date]);
  if (existing) {
    const regRow = queryOne(`
      SELECT
        COALESCE(SUM(portions), 0) as registered_total,
        COALESCE(SUM(CASE WHEN status = 'confirmed' THEN portions ELSE 0 END), 0) as confirmed_total
      FROM registrations WHERE date = ?
    `, [date]);
    if (total_portions < regRow.registered_total) {
      return res.status(400).json({ error: '已登记份数超过新设总份数，无法修改' });
    }
    const newRemaining = total_portions - regRow.confirmed_total;
    runSql('UPDATE menus SET menu_name = ?, total_portions = ?, remaining_portions = ? WHERE date = ?', [menu_name, total_portions, newRemaining, date]);
  } else {
    runSql('INSERT INTO menus (date, menu_name, total_portions, remaining_portions) VALUES (?, ?, ?, ?)', [date, menu_name, total_portions, total_portions]);
  }

  res.json({ message: '菜单更新成功' });
});

app.get('/api/summary', (req, res) => {
  const date = getToday();
  const menu = queryOne('SELECT * FROM menus WHERE date = ?', [date]);
  const stats = queryOne(`
    SELECT
      COALESCE(SUM(portions), 0) as registered_portions,
      COALESCE(SUM(CASE WHEN status = 'confirmed' THEN portions ELSE 0 END), 0) as confirmed_portions,
      COUNT(*) as registered_count,
      COALESCE(SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END), 0) as confirmed_count
    FROM registrations WHERE date = ?
  `, [date]);

  const total = menu?.total_portions || 0;
  res.json({
    date,
    menu_name: menu?.menu_name || null,
    total_portions: total,
    available_portions: total - stats.registered_portions,
    remaining_portions: menu?.remaining_portions || 0,
    registered_portions: stats.registered_portions,
    confirmed_portions: stats.confirmed_portions,
    registered_count: stats.registered_count,
    confirmed_count: stats.confirmed_count
  });
});

app.get('/api/registrations', (req, res) => {
  const date = getToday();
  const list = queryAll('SELECT * FROM registrations WHERE date = ? ORDER BY created_at', [date]);
  res.json(list);
});

const PORT = process.env.PORT || 3000;

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Canteen backend running on port ${PORT}`);
  });
});
