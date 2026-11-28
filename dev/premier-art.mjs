// Render the carousel pictures from the real sims: node dev/premier-art.mjs [id] [still|clip]
// Needs local.html (node dev/build-local.mjs). For each sim it writes, in sims/premier/art/:
//   <id>.jpg        the still (1200x600), one key moment
//   <id>-clip.webp  a flipbook of the motion from the same camera: 16 frames of 720x360 in a
//                   4x4 grid, read left to right, top to bottom. The hub plays it twice on the
//                   centre slide of the carousel, then rests on the still. The hub finds it by
//                   name (the still's path with -clip.webp), so there is nothing to register.
// Each shot: [id, route, time of the still, camera position, camera target, [clip start, clip end]].
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const SHOTS = [
  ['golf', 'golf-swing', 2.02, [1.3, 1.3, 4.1], [0.05, 1.08, -0.56], [1.0, 2.5]],
  ['tennis-serve', 'premier-tennis-serve', 1.565, [-4.7, 1.1, -3.3], [-0.35, 1.62, 0.5], [0.5, 2.0]],
  ['baseball-fastball', 'premier-baseball-fastball', 1.765, [-3.5, 0.95, 2.9], [-0.25, 1.05, 1.05], [0.75, 2.35]],
  ['basketball-jump-shot', 'premier-basketball-jump-shot', 1.0, [-4.3, 1.5, -2.6], [-0.1, 1.95, 1.3], [0.35, 2.0]],
];
const [,, only, what] = process.argv;
const N = 16, COLS = 4, FW = 720, FH = 360;
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// a 2:1 stage of the given CSS width with no overlays, camera placed
async function open(route, width, scale, pos, target) {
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
for (const [id, route, t, pos, target, clip] of SHOTS) {
  if (only && only !== 'all' && only !== id) continue;
  if (what !== 'clip') {
    const pg = await open(route, 600, 2, pos, target);
    await frame(pg, t, pos, target, 500);
    const f = path.join(root, `sims/premier/art/${id}.jpg`);
    await pg.locator('.stageslot:visible').first().screenshot({ path: f, type: 'jpeg', quality: 80 });
    console.log(id, fs.statSync(f).size);
    await pg.close();
  }
  if (what !== 'still' && clip) {
    const [t0, t1] = (process.env.CLIP ? JSON.parse(process.env.CLIP) : clip);
    const pg = await open(route, FW, 1, pos, target), slot = pg.locator('.stageslot:visible').first();
    await frame(pg, t0, pos, target, 500);
    const shots = [];
    for (let i = 0; i < N; i++) { await frame(pg, t0 + (t1 - t0) * i / (N - 1), pos, target, 160); shots.push((await slot.screenshot({ type: 'png' })).toString('base64')); }
    // stitch the frames into one grid in the browser, so the tool needs nothing beyond Playwright
    const data = await pg.evaluate(async ([shots, COLS, FW, FH]) => {
      const c = document.createElement('canvas'); c.width = COLS * FW; c.height = Math.ceil(shots.length / COLS) * FH; const g = c.getContext('2d');
      for (let i = 0; i < shots.length; i++) { const im = new Image(); im.src = 'data:image/png;base64,' + shots[i]; await im.decode(); g.drawImage(im, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH); }
      return c.toDataURL('image/webp', 0.7).split(',')[1];
    }, [shots, COLS, FW, FH]);
    const f = path.join(root, `sims/premier/art/${id}-clip.webp`); fs.writeFileSync(f, Buffer.from(data, 'base64'));
    console.log(id + '-clip', fs.statSync(f).size, `${t0}s to ${t1}s`);
    await pg.close();
  }
}
await b.close(); srv.close();
