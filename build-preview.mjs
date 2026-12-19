// Builds a single self-contained preview page (preview.html) where the API runs in the browser.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const extra = process.env.TOOLS_DIR ? [process.env.TOOLS_DIR] : [];
const esbuild = require(require.resolve('esbuild', { paths: [root, ...extra] }));
const P = (f) => path.join(root, 'client', 'preview', f);

const swap = {
  name: 'preview-swaps',
  setup(b) {
    b.onResolve({ filter: /^\.\/db$|server[\\/]db\.js$/ }, () => ({ path: P('db-browser.js') }));
    b.onResolve({ filter: /^\.\/auth$/ }, () => ({ path: P('auth-browser.js') }));
    b.onResolve({ filter: /^crypto$/ }, () => ({ path: P('crypto-shim.js') }));
    b.onResolve({ filter: /^(fs|path)$/ }, () => ({ path: P('crypto-shim.js') }));
  },
};
const out = await esbuild.build({
  entryPoints: [P('main-preview.jsx')], bundle: true, minify: true, format: 'esm', target: ['es2020'], jsx: 'automatic',
  write: false, nodePaths: extra, plugins: [swap],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(root, 'public', 'styles.css'), 'utf8');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Footloop preview</title>
<meta name="claude:search" content="A clickable preview of Footloop, an online store for sneakers and sports shoes. Browse and filter shoes by brand, size and price, add sizes to a bag, apply coupons, check out with a fake card, and manage products and orders as an admin. Clean black and white retail design like a sportswear shop." />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>${css}
#preview-bar{position:fixed;left:12px;bottom:12px;z-index:60;display:flex;gap:8px;align-items:center;background:#111;color:#fff;font:500 12px Inter,system-ui,sans-serif;padding:8px 10px 8px 14px;border-radius:999px;box-shadow:0 8px 24px -8px rgba(0,0,0,.4)}
#preview-bar button{background:#d7ff3a;color:#111;border:0;border-radius:999px;padding:6px 12px;font:600 12px Inter,system-ui,sans-serif;cursor:pointer}
@media (max-width:1023px){#preview-bar{bottom:84px}}
</style>
</head>
<body>
<div id="root"><p style="font:16px Inter,system-ui,sans-serif;padding:40px;text-align:center;color:#666">Loading Footloop…</p></div>
<div id="preview-bar" hidden>Preview mode: data stays in this browser <button type="button" onclick="window.__footloopReset()">Reset demo</button></div>
<script type="module">${js}</script>
</body>
</html>`;
fs.writeFileSync(path.join(root, 'preview.html'), html);
console.log(`preview.html: ${(html.length / 1024).toFixed(0)} KB`);
