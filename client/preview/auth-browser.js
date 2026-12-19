// Browser version of server/auth.js for the preview only.
// (The real server uses scrypt + HMAC from Node's crypto module.)
const enc = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function hash(str) {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2654435761); }
  return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}
const SECRET = 'footloop-preview';
const hashPassword = (p) => { const salt = Math.random().toString(36).slice(2, 10); return `${salt}:${hash(salt + p)}`; };
const checkPassword = (p, stored) => { const [salt, h] = String(stored || '').split(':'); return Boolean(salt) && hash(salt + p) === h; };
function signToken(user) {
  const body = enc(JSON.stringify({ id: user._id, role: user.role, exp: Date.now() / 1000 + 7 * 86400 }));
  return `${body}.${hash(SECRET + body)}`;
}
function verifyToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || hash(SECRET + body) !== sig) return null;
  try { const d = JSON.parse(dec(body)); return d.exp < Date.now() / 1000 ? null : d; } catch { return null; }
}
const safeUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role });
module.exports = { hashPassword, checkPassword, signToken, verifyToken, safeUser };
