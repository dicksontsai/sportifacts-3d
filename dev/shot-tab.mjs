// Screenshot the Shot tab for chosen setups.
// usage: node dev/shot-tab.mjs outdir width height light|dark "name|setupJSON" ...
//   e.g. node dev/shot-tab.mjs /tmp/out 1280 900 light 'rough|{"club":"7i","terrain":"rough"}'
// SEL=.strike captures only the clubface card (any selector works).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, w = 1280, h = 900, mode = 'light', ...cases] = process.argv;
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', jpg: 'image/jpeg' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(out, { recursive: true });
for (const c of cases) {
  const [name, setup] = c.split('|');
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, colorScheme: mode, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await pg.addInitScript(s => { localStorage.setItem('sf.setup', s); }, setup);
  await pg.goto(`http://localhost:${srv.address().port}/local.html#golf-swing`); await pg.waitForTimeout(1500);
  await pg.click('.tabs button:has-text("Shot")'); await pg.waitForTimeout(500);
  console.log(name, '=>', await pg.evaluate(() => [...document.querySelectorAll('.shot .pill, .strike b')].map(e => e.textContent).join(' / ')));
  const hgt = await pg.evaluate(() => { const st = document.querySelector('.stageslot'); if (st) { st.style.height = '300px'; st.style.minHeight = '0'; } /* a tall viewport must not mean a tall software-rendered canvas */ const p = document.querySelector('#swingPanel'); p.style.maxHeight = 'none'; p.style.overflow = 'visible'; return p.scrollHeight; });
  await pg.setViewportSize({ width: +w, height: Math.max(+h, hgt + 900) }); await pg.waitForTimeout(300);
  await pg.locator(process.env.SEL || '#swingPanel').screenshot({ path: `${out}/${name}.png`, timeout: 90000 });
  const sizes = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  if (sizes.sw > sizes.cw) console.log('OVERFLOW', name, JSON.stringify(sizes));
  await ctx.close();
}
await b.close(); srv.close();
