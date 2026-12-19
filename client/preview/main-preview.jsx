// Entry point for the clickable preview: runs the real API code inside the browser.
import db from '../../server/db.js';
import { handle } from '../../server/api.js';
import { seed } from '../../server/seed.js';

window.__footloopMemoryRouter = true;
window.__footloopNoRemoteImages = true; // the preview frame can't load outside images
window.confirm = () => true; // the preview frame blocks confirm dialogs

window.__footloopApi = async (path, { method = 'GET', body, token }) => {
  const url = new URL('/api' + path, 'http://preview');
  const req = { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: body ? JSON.parse(JSON.stringify(body)) : {} };
  try {
    const r = await handle(req, null, url);
    return { status: r.status, data: JSON.parse(JSON.stringify(r.body)) };
  } catch (err) {
    return { status: err.status || 500, data: { message: err.status ? err.message : 'Server error. Please try again.' } };
  }
};

window.__footloopReset = async () => {
  db.wipe();
  try { localStorage.removeItem('footloop_token'); localStorage.removeItem('footloop_saved'); } catch { /* ignore */ }
  db.load();
  await seed();
  location.reload();
};

(async () => {
  db.load();
  if (db.all('products').length === 0) await seed();
  await import('../src/main.jsx');
  const bar = document.getElementById('preview-bar');
  if (bar) bar.hidden = false;
})();
