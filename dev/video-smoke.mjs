// Fix-my-swing screens: run the face-on sample through the real pipeline (slow in headless: ~2 min),
// then screenshot every screen. usage: node dev/video-smoke.mjs outdir [cache.json] [w h]
// With cache.json present, the saved analysis is restored instead of re-tracking.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, cache, w = 1280, h = 860] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', wasm: 'application/wasm', webm: 'video/webm', txt: 'text/plain' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const port = srv.address().port;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.type(), m.text().slice(0, 300)); });
pg.on('pageerror', e => console.log('pageerror:', e.message, e.stack?.split('\n')[1]));
const cached = cache && fs.existsSync(cache) ? fs.readFileSync(cache, 'utf8') : null;
if (cached) await pg.addInitScript(v => { try { localStorage.setItem('sf.video.v1', v); } catch { } }, cached);
fs.mkdirSync(out, { recursive: true });
const shot = async (name, wait = 600) => { await pg.waitForTimeout(wait); await pg.screenshot({ path: `${out}/${name}.png` }); };
await pg.goto(`http://localhost:${port}/local.html#hub`); await shot('v01-hub', 1200);
await pg.click('#goVideo'); await shot('v02-upload', 800);
if (cached) { await pg.click('#vidLast'); }
else {
  await pg.click(process.env.SAMPLE === 'dtl' ? '#vidSampleDtl' : '#vidSampleFace'); await pg.waitForTimeout(800); await shot('v03-sample-loaded', 200);
  await pg.click('#vidGo'); await shot('v04-tracking', 15000);
  await pg.waitForFunction(() => location.hash === '#golf-video-play', null, { timeout: 400000 });
  if (cache) fs.writeFileSync(cache, await pg.evaluate(() => localStorage.getItem('sf.video.v1')));
}
await shot('v05-play-start', 900);
await shot('v06-play-mid', 1500);
await pg.evaluate(() => { location.hash = 'golf-video-pos-top'; }); await shot('v07-pos-top', 1500);
await pg.evaluate(() => { location.hash = 'golf-video-pos-impact'; }); await shot('v08-pos-impact', 1500);
await pg.click('#vidOv button:has-text("Overlay")'); await shot('v09-overlay', 900);
await pg.click('#vidCams button:has-text("Down the line")'); await shot('v10-overlay-dtl', 1500);
await pg.click('#backBtn'); await pg.waitForTimeout(500);
await pg.click('.tabs button:has-text("Numbers")'); await shot('v11-numbers', 600);
await pg.click('.tabs button:has-text("Positions")'); await shot('v12-positions', 600);
await pg.click('.tabs button:has-text("Faults")'); await pg.click('text=Ask Claude why'); await shot('v13-ask', 800);
const sizes = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, crumbs: document.getElementById('crumbs').textContent }));
console.log('overflow check', JSON.stringify(sizes));
await pg.click('#backBtn'); await pg.waitForTimeout(300); console.log('after back:', await pg.evaluate(() => location.hash));
await pg.click('#backBtn'); await pg.waitForTimeout(300); console.log('after back:', await pg.evaluate(() => location.hash));
await pg.click('#watchBtn'); await shot('v14-swinglab-after', 1500);
await b.close(); srv.close();
