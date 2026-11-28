// Render the hub's pictures from the real sims: node dev/hub-art.mjs [swing-cache.json] [only]
// Needs local.html (node dev/build-local.mjs). Writes art/hub/*.jpg and prints the
// measurements the hero quotes, so the page copy can be checked against the sim.
//
//   hero-p9*.jpg        one instant of the 7-iron swing (P9) from the six cameras the lab offers
//   build-with-claude   the built-in Claude-built example (sim-0)
//   fix-my-swing        a tracked swing (orange) beside the ideal one (blue). This one
//                       needs a saved analysis: run `node dev/video-smoke.mjs out cache.json`
//                       once (it needs lib/vendor/mediapipe and samples/, see .gitignore)
//                       and pass cache.json here. Without it the picture is left as it is.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'art/hub'); fs.mkdirSync(out, { recursive: true });
const [,, cache, only] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', jpg: 'image/jpeg', wasm: 'application/wasm' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const saved = cache && fs.existsSync(cache) ? fs.readFileSync(cache, 'utf8') : null;

// a bare stage of the given CSS size; screenshots are taken at 2x
const bare = (w, ar) => `.camrow,.ovrow,.hud,.drag-hint,.pip{display:none!important}.stageslot{aspect-ratio:${ar}!important;height:auto!important;min-height:0!important;width:${w}px!important;border:0!important;border-radius:0!important}`;
async function open(route, w, ar, { overlays = [], before } = {}) {
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  if (saved) await pg.addInitScript(v => { try { localStorage.setItem('sf.video.v1', v); } catch { } }, saved);
  await pg.goto(`http://localhost:${srv.address().port}/local.html#${route}`); await pg.waitForTimeout(2000);
  if (before) await before(pg);
  for (const o of overlays) { const btn = pg.locator(`.ovrow:visible button:has-text("${o}")`); if (await btn.getAttribute('aria-pressed') !== 'true') await btn.click(); }
  await pg.addStyleTag({ content: bare(w, ar) });
  await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.__sf.stage.resize(); });
  return pg;
}
async function snap(pg, name, cam, quality = 80) {
  await pg.evaluate(cam => { const sf = window.__sf; if (typeof cam === 'string') sf.stage.goTo(cam, { instant: true }); else sf.stage.place(new sf.THREE.Vector3(...cam[0]), new sf.THREE.Vector3(...cam[1])); }, cam);
  await pg.waitForTimeout(700);
  const f = path.join(out, name + '.jpg');
  await pg.locator('.stageslot:visible').first().screenshot({ path: f, type: 'jpeg', quality });
  console.log(name, fs.statSync(f).size);
}
const want = n => !only || only === n;

if (want('hero')) {
  let pg = await open('golf-pos-P9', 600, '4/3', { overlays: ['Swing plane', 'Club path'] });
  console.log('P9 in the sim:', (await pg.locator('#swingPanel').innerText()).split('\n').filter(Boolean).slice(0, 11).join(' | '));
  await snap(pg, 'hero-p9', [[3.4, 1.25, 2.2], [0.25, 0.95, 0]], 80);
  for (const cam of ['face', 'dtl', 'target', 'overhead', 'impact']) await snap(pg, 'hero-p9-' + cam, cam, 76);
  console.log('hud:', await pg.locator('#swingHud').innerText(), '| bar:', await pg.locator('.pb .tl').innerText());
  await pg.goto(`http://localhost:${srv.address().port}/local.html#golf-swing`); await pg.waitForTimeout(1200); await pg.click('.tabs button:has-text("Positions")');
  console.log('positions:', (await pg.locator('#swingPanel .pos').innerText()).replace(/\n/g, ' '));
  await pg.close();
}
if (want('build')) {
  const pg = await open('sim-0', 600, '2/1');
  // the built-in example is a volleyball spike: T and CAM pick the moment and the angle
  const T = +(process.env.T || 1.42), CAM = JSON.parse(process.env.CAM || '[[4.0,1.9,-1.3],[-0.95,1.95,-1.2]]');
  await pg.evaluate(t => window.__sf.seek(t), T);
  await snap(pg, process.env.NAME || 'build-with-claude', CAM, 78);
  await pg.close();
}
if (want('fix')) {
  if (!saved) console.log('fix-my-swing: no saved analysis given, skipped');
  else {
    const pg = await open('golf-video-pos-top', 600, '2/1', { before: async pg => { if (!/golf-video-pos/.test(await pg.evaluate(() => location.hash))) { await pg.evaluate(() => { location.hash = 'golf-video'; }); await pg.waitForTimeout(600); await pg.click('#vidLast'); await pg.waitForTimeout(1200); await pg.evaluate(() => { location.hash = 'golf-video-pos-top'; }); await pg.waitForTimeout(1500); } } });
    await snap(pg, 'fix-my-swing', [[-0.6, 1.25, 3.7], [-0.68, 0.98, -0.56]], 76); // the face-on camera, moved to sit between the two golfers
    await pg.close();
  }
}
await b.close(); srv.close();
