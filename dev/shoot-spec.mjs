// Screenshot a sim spec in the real app: node dev/shoot-spec.mjs <out-dir> <spec.json> <times> <views>
// Needs local.html (node dev/build-local.mjs). The spec is injected as a saved Claude-built sim.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, specPath, ts = '0.5,1', views = 'front'] = process.argv;
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.addInitScript(s => { try { localStorage.setItem('sf.sims', JSON.stringify([s])); } catch { } }, spec);
await pg.goto(`http://localhost:${srv.address().port}/local.html#sim-1`); await pg.waitForTimeout(1500);
await pg.keyboard.press('p');
fs.mkdirSync(out, { recursive: true });
for (const v of views.split(',')) {
  await pg.click(`#simCams button:text-is("${{ side: 'Left side', right: 'Right side' }[v] || v[0].toUpperCase() + v.slice(1)}")`); await pg.waitForTimeout(900);
  for (const t of ts.split(',')) {
    await pg.evaluate(t => window.__sf && window.__sf.seek(+t), t);
    await pg.waitForTimeout(250);
    await pg.locator('.stageslot[data-slot=sim]').screenshot({ path: `${out}/${v}-${t}.png` });
  }
}
await b.close(); srv.close();
