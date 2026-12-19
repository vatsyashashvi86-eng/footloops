/**
 * A tiny JSON-file database. No setup, no external service.
 * All data lives in memory and is saved to data/db.json after every change.
 *
 * Tables: users, products, carts, orders, coupons, reviews
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'db.json');
const TABLES = ['users', 'products', 'carts', 'orders', 'coupons', 'reviews'];

let data = null;
let saveTimer = null;

const newId = () => crypto.randomBytes(12).toString('hex');
const now = () => new Date().toISOString();

function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    } catch (err) {
      console.error('db.json is unreadable, starting fresh:', err.message);
      data = null;
    }
  }
  if (!data) data = {};
  for (const t of TABLES) if (!Array.isArray(data[t])) data[t] = [];
  return data;
}

// Write to a temp file then rename, so a crash never leaves a half-written file
function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, FILE);
}

function save() {
  if (!saveTimer) saveTimer = setTimeout(saveNow, 50);
}

// Small helpers that look a bit like a real database API
const db = {
  load,
  save,
  saveNow,
  newId,
  get raw() {
    return data;
  },
  all(table) {
    return data[table];
  },
  find(table, fn) {
    return data[table].filter(fn);
  },
  findOne(table, fn) {
    return data[table].find(fn) || null;
  },
  byId(table, id) {
    return data[table].find((r) => r._id === id) || null;
  },
  insert(table, row) {
    const rec = { _id: newId(), ...row, createdAt: now(), updatedAt: now() };
    data[table].push(rec);
    save();
    return rec;
  },
  update(table, id, changes) {
    const rec = db.byId(table, id);
    if (!rec) return null;
    Object.assign(rec, changes, { updatedAt: now() });
    save();
    return rec;
  },
  remove(table, fn) {
    const before = data[table].length;
    data[table] = data[table].filter((r) => !fn(r));
    save();
    return before - data[table].length;
  },
  reset() {
    for (const t of TABLES) data[t] = [];
    save();
  },
  TABLES,
  FILE,
};

module.exports = db;
