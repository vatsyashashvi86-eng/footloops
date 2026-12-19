/**
 * Footloop: one Node.js file starts everything.
 *   - the REST API at /api/...
 *   - the React store (prebuilt into /public)
 *   - a JSON-file database in /data (created and filled with demo data automatically)
 *
 * No npm packages are needed. Just run:  node server.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./server/db');
const { handle } = require('./server/api');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webp': 'image/webp',
};

function sendJSON(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 1_000_000) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON in request.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC, decodeURIComponent(pathname)));
  if (!file.startsWith(PUBLIC)) file = PUBLIC; // block ../ tricks
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(PUBLIC, 'index.html'); // single-page app: let React handle the route
  }
  const ext = path.extname(file);
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ['.html', '.js', '.css'].includes(ext) ? 'no-cache' : 'public, max-age=86400',
  });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        });
        return res.end();
      }
      if (url.pathname === '/api/health') return sendJSON(res, 200, { status: 'ok', time: new Date().toISOString() });
      req.body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};
      const { status, body } = await handle(req, res, url);
      return sendJSON(res, status, body);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJSON(res, 405, { message: 'Method not allowed' });
    return serveStatic(req, res, url.pathname);
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    return sendJSON(res, status, { message: status >= 500 ? 'Server error. Please try again.' : err.message });
  }
});

(async () => {
  db.load();
  if (db.all('products').length === 0) {
    console.log('Empty database, adding demo data...');
    await require('./server/seed').seed();
  }
  server.listen(PORT, () => console.log(`Footloop is running at http://localhost:${PORT}`));
})();

// Save the database before the process stops
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try { db.saveNow(); } catch { /* ignore */ }
    process.exit(0);
  });
}
