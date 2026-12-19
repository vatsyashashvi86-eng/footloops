// Browser version of server/db.js for the preview: same API, data kept in localStorage.
const KEY = 'footloop_preview_db_v1';
const TABLES = ['users', 'products', 'carts', 'orders', 'coupons', 'reviews'];
let data = null;
let timer = null;

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const now = () => new Date().toISOString();

function load() {
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  if (!data) data = {};
  for (const t of TABLES) if (!Array.isArray(data[t])) data[t] = [];
  return data;
}
function saveNow() {
  clearTimeout(timer); timer = null;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked: data lives for this visit */ }
}
function save() { if (!timer) timer = setTimeout(saveNow, 50); }

const db = {
  load, save, saveNow, newId,
  get raw() { return data; },
  all: (t) => data[t],
  find: (t, fn) => data[t].filter(fn),
  findOne: (t, fn) => data[t].find(fn) || null,
  byId: (t, id) => data[t].find((r) => r._id === id) || null,
  insert(t, row) { const rec = { _id: newId(), ...row, createdAt: now(), updatedAt: now() }; data[t].push(rec); save(); return rec; },
  update(t, id, changes) { const rec = db.byId(t, id); if (!rec) return null; Object.assign(rec, changes, { updatedAt: now() }); save(); return rec; },
  remove(t, fn) { const b = data[t].length; data[t] = data[t].filter((r) => !fn(r)); save(); return b - data[t].length; },
  reset() { for (const t of TABLES) data[t] = []; save(); },
  TABLES,
  FILE: 'browser localStorage',
  wipe() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
};
module.exports = db;
