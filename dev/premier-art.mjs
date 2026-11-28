// Render the carousel card images from the real sims: node dev/premier-art.mjs
// Needs local.html (node dev/build-local.mjs). Writes sims/premier/art/<id>.jpg (1200x600).
// Each shot: [id, route, time, camera position, camera target].
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const SHOTS = [
  ['golf', 'golf-swing', 0.8, [3.4, 1.25, 2.2], [0.25, 0.95, 0]],
  ['tennis-serve', 'premier-tennis-serve', 1.565, [-4.7, 1.1, -3.3], [-0.35, 1.62, 0.5]],
  ['baseball-fastball', 'premier-baseball-fastball', 1.765, [-3.5, 0.95, 2.9], [-0.25, 1.05, 1.05]],
  ['basketball-jump-shot', 'premier-basketball-jump-shot', 1.0, [-4.3, 1.5, -2.6], [-0.1, 1.95, 1.3]],
];
const only = process.argv[2];
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [id, route, t, pos, target] of SHOTS) {
  if (only && only !== id) continue;
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/local.html#${route}`); await pg.waitForTimeout(1800);
  // a 2:1 stage with no overlays
  await pg.addStyleTag({ content: '.camrow,.ovrow,.hud,.drag-hint,.pip{display:none!important}.stageslot{aspect-ratio:2/1!important;height:auto!important;min-height:0!important;width:600px!important;border:0!important;border-radius:0!important}' });
  await pg.evaluate(([t, pos, target]) => { const sf = window.__sf; window.dispatchEvent(new Event('resize')); sf.stage.resize(); sf.seek(t); sf.stage.place(new sf.THREE.Vector3(...pos), new sf.THREE.Vector3(...target)); }, [t, pos, target]);
  await pg.waitForTimeout(500);
  await pg.evaluate(([pos, target]) => { const sf = window.__sf; sf.stage.place(new sf.THREE.Vector3(...pos), new sf.THREE.Vector3(...target)); }, [pos, target]);
  await pg.waitForTimeout(300);
  const slot = pg.locator('.stageslot:visible').first();
  await slot.screenshot({ path: path.join(root, `sims/premier/art/${id}.jpg`), type: 'jpeg', quality: 80 });
  console.log(id, fs.statSync(path.join(root, `sims/premier/art/${id}.jpg`)).size);
  await pg.close();
}
await b.close(); srv.close();
