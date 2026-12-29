// Bundles and shrinks both games into dist/, ready for the web. Run: npm run build
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const root = import.meta.dirname, out = path.join(root, 'dist'), hash = b => createHash('sha256').update(b).digest('hex').slice(0, 10);
fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f), { recursive: true, force: true }); // emptied, not deleted, so an open folder never blocks the build
for (const [game, at] of [['vale', ''], ['highmere', 'highmere']]) {
  const src = path.join(root, game), dst = path.join(out, at), three = path.join(src, 'vendor/three'); fs.mkdirSync(path.join(dst, 'assets'), { recursive: true });
  const r = await build({ entryPoints: { game: path.join(src, 'js/main.js') }, bundle: true, minify: true, format: 'esm', target: 'es2022', sourcemap: true, legalComments: 'linked', outdir: path.join(dst, 'assets'), entryNames: '[name]-[hash]', metafile: true, alias: { 'three/addons': path.join(three, 'examples/jsm'), three: path.join(three, 'build/three.module.js') }, logLevel: 'warning' });
  const js = Object.keys(r.metafile.outputs).filter(f => f.endsWith('.js')).map(f => path.basename(f))[0]; let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8'); const put = (from, name) => { const b = fs.readFileSync(path.join(src, from)), e = path.extname(name), f = `assets/${path.basename(name, e)}-${hash(b)}${e}`; fs.writeFileSync(path.join(dst, f), b); return f; };
  const swap = (a, b) => { if (!html.includes(a)) throw new Error(`${game}/index.html no longer contains: ${a}`); html = html.replaceAll(a, b); };
  for (const f of fs.readdirSync(path.join(src, 'fonts'))) f.endsWith('.woff2') ? swap(`fonts/${f}`, put(`fonts/${f}`, f)) : fs.copyFileSync(path.join(src, 'fonts', f), path.join(dst, 'assets', f));
  for (const f of ['wide.webp', 'tall.webp']) swap(`art/${f}`, put(`art/${f}`, f));
  const pak = put('art/shapes.pak', 'shapes.pak'); html = html.replace(/<script type="importmap">.*?<\/script>\n?/s, ''); swap('./js/main.js', `./assets/${js}`); swap('<script type="module">', `<script>PACK_URL='${pak}';AHEAD=['assets/${js}',PACK_URL]</script><script type="module">`);
  html = html.replace(/<style>(.*?)<\/style>/s, (_, c) => `<style>${c.replace(/\n/g, '').replace(/\s*([{};,])\s*/g, '$1')}</style>`); fs.writeFileSync(path.join(dst, 'index.html'), html);
  console.log(game, js, (fs.statSync(path.join(dst, 'assets', js)).size / 1024 | 0) + ' KB', 'shapes', (fs.statSync(path.join(dst, pak)).size / 1024 | 0) + ' KB');
}
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
