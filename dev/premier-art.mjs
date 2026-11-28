// Render the carousel pictures from the real sims: node dev/premier-art.mjs [id]
// Needs local.html (node dev/build-local.mjs). Writes sims/premier/art/<id>.jpg (1920x960),
// one key moment of each sim, sized for the carousel's centre slide on a sharp screen.
// Each shot: [id, route, time, camera position, camera target].
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const SHOTS = [
  ['golf', 'golf-swing', 2.02, [1.3, 1.3, 4.1], [0.05, 1.08, -0.56]],
  ['tennis-serve', 'premier-tennis-serve', 1.565, [-4.7, 1.1, -3.3], [-0.35, 1.62, 0.5]],
  ['baseball-fastball', 'premier-baseball-fastball', 1.765, [-3.5, 0.95, 2.9], [-0.25, 1.05, 1.05]],
  ['basketball-jump-shot', 'premier-basketball-jump-shot', 1.0, [-4.3, 1.5, -2.6], [-0.1, 1.95, 1.3]],
];
const only = process.argv[2];
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// a 2:1 stage of the given CSS width with no overlays, camera placed
async function open(route, width, scale) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: scale });
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/local.html#${route}`); await pg.waitForTimeout(1800);
  // the golf lab opens on its Auto camera, which follows the swing: pick a fixed one so place() holds
  const auto = pg.locator('.camrow:visible button:has-text("Auto")'); if (await auto.count()) { await pg.locator('.camrow:visible button:not(:has-text("Auto"))').first().click(); await pg.waitForTimeout(1100); }
  await pg.addStyleTag({ content: `.camrow,.ovrow,.hud,.drag-hint,.pip{display:none!important}.stageslot{aspect-ratio:2/1!important;height:auto!important;min-height:0!important;width:${width}px!important;border:0!important;border-radius:0!important}` });
  await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.__sf.stage.resize(); });
  return pg;
}
// seek first, then place the camera: a sim may move its own camera when the time changes
const frame = async (pg, t, pos, target, wait) => {
  const place = () => pg.evaluate(([pos, target]) => { const sf = window.__sf; sf.stage.place(new sf.THREE.Vector3(...pos), new sf.THREE.Vector3(...target)); }, [pos, target]);
  await pg.evaluate(t => window.__sf.seek(t), t); await pg.waitForTimeout(wait); await place(); await pg.waitForTimeout(wait);
};
for (const [id, route, t, pos, target] of SHOTS) {
  if (only && only !== id) continue;
  const pg = await open(route, 960, 2), f = path.join(root, `sims/premier/art/${id}.jpg`);
  await frame(pg, t, pos, target, 500);
  await pg.locator('.stageslot:visible').first().screenshot({ path: f, type: 'jpeg', quality: 78 });
  console.log(id, fs.statSync(f).size);
  await pg.close();
}
await b.close(); srv.close();
