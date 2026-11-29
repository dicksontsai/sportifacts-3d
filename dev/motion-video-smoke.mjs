// The shared "fix my motion" screens, end to end in the real app (slow in headless: a minute or two per clip).
// usage: node dev/motion-video-smoke.mjs outdir <sim route, e.g. premier-tennis-serve or sim-0> clip.webm|saved-track.json [track.json] [hand: auto|same|opp]
// Uploads the clip, agrees to the terms in the popup, runs the tracker and the fit, then screenshots every screen. The cleaned
// track is written to track.json (also when the clip is turned away), for dev/motion-match.mjs.
// Needs local.html (node dev/build-local.mjs) and the pose files in lib/vendor/mediapipe/ (see README).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, base, clip, trackOut, hand = 'auto', w = 1280, h = 860] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', wasm: 'application/wasm', webm: 'video/webm', txt: 'text/plain', jpg: 'image/jpeg', md: 'text/plain' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || m.text().startsWith('not this motion')) console.log('console:', m.type(), m.text().slice(0, 400)); });
pg.on('pageerror', e => console.log('pageerror:', e.message, e.stack?.split('\n')[1]));
fs.mkdirSync(out, { recursive: true });
const shot = async (name, wait = 600) => { await pg.waitForTimeout(wait); await pg.screenshot({ path: `${out}/${name}.png` }); };
await pg.goto(`http://localhost:${srv.address().port}/local.html#${base}`); await shot('m01-sim', 1500);
await pg.click(`a[href="#${base}-video"]`); await pg.waitForSelector('#mvGo', { timeout: 20000 }); await shot('m02-upload', 600);
if (clip.endsWith('.json')) { // a saved track (from dev/motion-track.mjs): open it as the last analysis, no tracking
  await pg.evaluate(async ([b, track, hand]) => { if (track.found == null) { const { fixSwaps } = await import('/lib/motionmatch.js'), { cleanTrack } = await import('/lib/posevideo.js'); track = cleanTrack(fixSwaps(track), { win: 1 }); } localStorage.setItem('sf.mvideo.v1', JSON.stringify({ key: window.__sf.mvSubject(b).key, track, speed: 1, hand, videoT0: 0, title: 'saved track' })); }, [base, JSON.parse(fs.readFileSync(clip, 'utf8')), hand]);
  await pg.evaluate(b => { location.hash = b; }, base); await pg.waitForTimeout(300); await pg.evaluate(b => { location.hash = b + '-video'; }, base); await pg.waitForTimeout(500);
  await pg.click('#mvLast');
} else {
  await pg.setInputFiles('#mvFile', clip);
  if (hand !== 'auto') await pg.click(`#mvHandChips button:has-text("${hand === 'opp' ? 'Opposite' : 'Same'}")`);
  await shot('m03-chosen', 400);
  await pg.click('#mvGo'); // the first press brings up the terms; agreeing carries on
  if (await pg.isVisible('#termsAgree')) { await shot('m03-terms', 300); await pg.click('#termsAgree'); }
  await shot('m04-tracking', 8000);
  const t0 = Date.now();
  await pg.waitForFunction(b => location.hash === `#${b}-video-play` || /err/.test(document.getElementById('mvStatus').className), base, { timeout: 600000 });
  console.log('tracked in', Math.round((Date.now() - t0) / 1000) + 8, 's');
  if (trackOut) { const tr = await pg.evaluate(() => JSON.stringify(window.__sf.mv.debug.state.lastTrack || null)); fs.writeFileSync(trackOut, tr); }
}
await pg.waitForTimeout(800);
const ok = await pg.evaluate(b => location.hash === `#${b}-video-play`, base);
if (!ok) { console.log('turned away:', await pg.evaluate(() => document.getElementById('mvStatus').textContent)); await shot('m05-turned-away', 300); await b.close(); srv.close(); process.exit(0); }
console.log('fit:', JSON.stringify(await pg.evaluate(() => { const a = window.__sf.mv.debug.state.a; return { angle: +a.match.angle.toFixed(1), mirror: a.match.mirror, camAz: Math.round(a.match.camAz), range: +a.match.rangeRatio.toFixed(2), t0: a.match.t0, t1: a.match.t1, diffs: a.cmp.diffs.map(d => d.title) }; })));
await shot('m05-play-start', 900); await shot('m06-play-mid', 1200);
await pg.evaluate(b => { location.hash = `${b}-video-pos-3`; }, base); await shot('m07-pos-3', 1500);
await pg.click('#mvOv button:has-text("Overlay")'); await shot('m08-overlay', 1200);
await pg.click('#mvCams button:has-text("Front")'); await shot('m09-overlay-front', 1500);
await pg.click('#mvOv button:has-text("Side by side")'); await shot('m10-side-front', 1500);
await pg.click('#backBtn'); await pg.waitForTimeout(500);
await pg.click('#mvPanel .tabs button:has-text("Numbers")'); await shot('m11-numbers', 600);
await pg.click('#mvPanel .tabs button:has-text("Positions")'); await shot('m12-positions', 600);
await pg.click('#mvPanel .tabs button:has-text("Differences")'); await pg.click('text=Ask Claude why'); await shot('m13-ask', 800);
console.log('overflow check', JSON.stringify(await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, crumbs: document.getElementById('crumbs').textContent }))));
for (let i = 0; i < 3; i++) { await pg.click('#backBtn'); await pg.waitForTimeout(400); console.log('after back:', await pg.evaluate(() => location.hash)); }
await shot('m14-sim-after', 1200);
await b.close(); srv.close();
