/**
 * Rebuilds the frontend into /public (app.js + styles.css).
 * You only need this if you change files in client/. The built files are already included.
 *   npm install   (installs esbuild, tailwindcss, react, react-dom as dev tools)
 *   npm run build
 */
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const extra = process.env.TOOLS_DIR ? [process.env.TOOLS_DIR] : [];
const resolve = (name) => require.resolve(name, { paths: [root, ...extra] });

const esbuild = require(resolve('esbuild'));
const twDir = path.dirname(resolve('tailwindcss/package.json'));
const { compile } = await import(pathToFileURL(path.join(twDir, 'dist/lib.mjs')).href);

const SRC = path.join(root, 'client', 'src');
const OUT = path.join(root, 'public');

// 1) JavaScript: bundle React + our components into one minified file
await esbuild.build({
  entryPoints: [path.join(SRC, 'main.jsx')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['es2020'],
  jsx: 'automatic',
  outfile: path.join(OUT, 'app.js'),
  nodePaths: extra,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
});

// 2) CSS: compile Tailwind using every class name found in the source files
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p) : /\.(jsx?|html)$/.test(e.name) && files.push(p);
  }
})(SRC);
files.push(path.join(OUT, 'index.html'));
const candidates = new Set();
for (const f of files) for (const t of fs.readFileSync(f, 'utf8').split(/[\s'"`{}]+/)) if (t && t.length < 120) candidates.add(t);

const loadStylesheet = async (id, base) => {
  const file = id === 'tailwindcss' ? path.join(twDir, 'index.css') : id.startsWith('tailwindcss/') ? path.join(twDir, id.slice(12)) : path.resolve(base, id);
  return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
};
const compiler = await compile(fs.readFileSync(path.join(SRC, 'index.css'), 'utf8'), { base: SRC, loadStylesheet });
let css = compiler.build([...candidates]);
const { code } = await esbuild.transform(css, { loader: 'css', minify: true });
fs.writeFileSync(path.join(OUT, 'styles.css'), code);
console.log(`styles.css: ${(code.length / 1024).toFixed(1)} KB from ${files.length} files`);
