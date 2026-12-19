/**
 * Passwords: hashed with scrypt + a random salt (built into Node).
 * Login tokens: JWT signed with HMAC-SHA256 (written by hand, no library).
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./db');

// Use JWT_SECRET from the environment, or create one and keep it in the data folder.
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.join(path.dirname(db.FILE), '.jwt-secret');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    const s = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, s);
    return s;
  }
}
let SECRET = null;
const secret = () => (SECRET ||= getSecret());

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkPassword(plain, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(plain, salt, 64);
  const real = Buffer.from(hash, 'hex');
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

function signToken(user, days = 7) {
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({ id: user._id, role: user.role, exp: Math.floor(Date.now() / 1000) + days * 86400 });
  const sig = crypto.createHmac('sha256', secret()).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret()).update(`${header}.${payload}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (data.exp && data.exp < Date.now() / 1000) return null;
    return data;
  } catch {
    return null;
  }
}

const safeUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role });

module.exports = { hashPassword, checkPassword, signToken, verifyToken, safeUser };
