// Watch a premier sim the way a viewer does: on the real page, opened from the hub carousel, in the camera the
// page picks, played once at real speed from the first frame to the last. Saves what was on screen as contact
// sheets to look through. The golf lab has its own (dev/watch.mjs); this one covers every other premier sim.
// usage: node dev/watch-premier.mjs <outdir> [premier id ...]     (needs local.html: node dev/build-local.mjs)
//   no ids: every premier sim that plays a spec. PHONE=1 watches on a phone-sized screen.
//   CAM="Left side" (a camera button's text) switches camera before the playthrough. STEP=0.05 sets the frame gap.
// Per sim: <id>-start.png (the whole screen 0.3 s in, where a hint or overlay would still be up), <id>-play.png
// (every STEP seconds, and every 1/30 s for 0.15 s either side of each key moment that the playback bar stretches),
// <id>-end.png (the whole screen after the motion ends), <id>-pos.png (the first position page) and <id>-back.txt
// (where Back and Esc lead). Time is stepped by the page clock, so frames repeat exactly and match 60 fps playback.
// What to look for is in WATCH below; print it with: node dev/watch-premier.mjs --list
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
export const WATCH = [
  'Start to finish, does this look like an athlete doing this motion? Anything that would make a player or coach wince counts.',
  'Feet: on the ground when they should be, never through it, no sliding while planted, steps and landings arrive rather than appear.',
  'Knees and elbows: bend the way they do, no snap between two frames, no limb passing through the body.',
  'Ball and implement: the ball stays in the hand until it leaves, the racket or hand meets it, and it flies and lands where the copy says.',
  'Camera: the athlete and then the ball stay in frame; the payoff (bounce, catch, basket) is big enough to see.',
  'Screen: the label on the bar matches the picture, nothing overlaps the athlete, nothing is cut off, the bar and its marks are usable.',
  'Navigation: Back and Esc go up one level (position, then the sim, then the hub), and the breadcrumb says where you are.',
];
if (process.argv[2] === '--list' || !process.argv[2]) { console.log(WATCH.map((w, i) => `${i + 1}. ${w}`).join('\n')); process.exit(0); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, ...ids] = process.argv;
const phone = !!process.env.PHONE, cols = phone ? 8 : 5, tileW = phone ? 250 : 400, step = +process.env.STEP || 0.1;
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
const { PREMIER } = await import(path.join(root, 'sims/premier/index.js'));
const list = PREMIER.filter(p => p.spec && !p.draft && (!ids.length || ids.includes(p.id)));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(out, { recursive: true });
for (const p of list) {
  const ctx = await b.newContext(phone ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 860 } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.clock.install();
  await pg.goto(`http://localhost:${srv.address().port}/local.html#hub`); await pg.waitForTimeout(1200);
  // the way in a viewer takes: the hub, this sim's dot in the carousel, then the button under the slide
  await pg.click(`#premDots button[aria-label="Show ${p.title}"]`); await pg.clock.runFor(900); await pg.waitForTimeout(300);
  await pg.clock.pauseAt(await pg.evaluate(() => Date.now() + 1000));
  await pg.click('#premCap .pcap.on .btn'); await pg.clock.runFor(50);
  if (process.env.CAM) { await pg.click(`#simCams button:text-is("${process.env.CAM}")`); await pg.clock.runFor(1200); await pg.evaluate(() => { window.__sf.clock.seek(0); window.__sf.clock.play(); }); }
  const info = await pg.evaluate(() => ({ dur: window.__sf.spec.spec.duration, moments: window.__sf.spec.spec.moments.map(m => m.t) }));
  const times = new Set();
  for (let t = step; t < info.dur - 1e-6; t += step) times.add(+t.toFixed(3));
  const sorted = [...info.moments].sort((a, c) => a - c); // moments closer than a quarter second are where the motion is fastest: look at every other frame there
  sorted.forEach((m, i) => { if ((i && m - sorted[i - 1] < 0.25) || (i < sorted.length - 1 && sorted[i + 1] - m < 0.25)) for (let t = m - 0.15; t <= m + 0.15; t += 1 / 30) if (t > 0 && t < info.dur) times.add(+t.toFixed(3)); });
  const clip = await pg.evaluate(() => { const r = [document.querySelector('.stageslot[data-slot=sim]'), document.querySelector('#barSlot2')].filter(Boolean).map(e => e.getBoundingClientRect()); const x = Math.min(...r.map(q => q.left)), y = Math.min(...r.map(q => q.top)); return { x, y, width: Math.max(...r.map(q => q.right)) - x, height: Math.max(...r.map(q => q.bottom)) - y }; });
  const tmp = fs.mkdtempSync(path.join(out, '.watch-')), files = [];
  const now = () => pg.evaluate(() => window.__sf.clock.t);
  await pg.clock.runFor(250); await pg.waitForTimeout(60); await pg.screenshot({ path: `${out}/${p.id}-start.png` });
  for (const t of [...times].sort((a, c) => a - c)) {
    const at = await now(); if (t <= at) continue;
    await pg.clock.runFor(Math.round((t - at) * 1000)); await pg.waitForTimeout(40); // let the drawn frame reach the screen
    const f = path.join(tmp, `${String(files.length).padStart(3, '0')}.png`); await pg.screenshot({ path: f, clip }); files.push(f);
  }
  execFileSync('montage', [...files, '-tile', `${cols}x`, '-geometry', `${tileW}x+3+3`, '-background', '#111', `${out}/${p.id}-play.png`]);
  await pg.clock.runFor(1500); await pg.waitForTimeout(100); // past the last frame: what is left on screen when it is over
  const endT = await now(); await pg.screenshot({ path: `${out}/${p.id}-end.png` });
  const sizes = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  // no name on the bar may be cut short: on the timeline a name either shows whole or is left off, and the readout wraps
  const cut = await pg.evaluate(() => [...document.querySelectorAll('#barSlot2 .marks b, #barSlot2 .tl .nm')].filter(x => x.offsetWidth && (/…|\.\.\.$/.test(x.textContent) || x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1)).map(x => x.textContent));
  // one level down and back up again
  const trail = []; const where = async tag => trail.push(`${tag}: ${await pg.evaluate(() => location.hash)}`);
  await where('sim');
  await pg.click('#simPanel .tabs button:has-text("Positions")'); await pg.clock.runFor(200);
  await pg.click('#ptabBody li button >> nth=0').catch(e => trail.push('no position rows: ' + e.message.split('\n')[0])); await pg.clock.runFor(1500); await pg.waitForTimeout(100);
  await where('first position'); await pg.screenshot({ path: `${out}/${p.id}-pos.png` });
  await pg.keyboard.press('Escape'); await pg.clock.runFor(600); await where('after Esc');
  await pg.keyboard.press('Escape'); await pg.clock.runFor(600); await where('after Esc again');
  fs.writeFileSync(`${out}/${p.id}-back.txt`, trail.join('\n') + '\n');
  console.log(p.id, `${info.dur} s, ${files.length} frames, clock after the end ${endT.toFixed(2)} s`, sizes.sw > sizes.cw ? 'PAGE WIDER THAN SCREEN' : '', cut.length ? 'NAMES CUT ON THE BAR: ' + cut.join(', ') : '', trail.join(' | '), errs.length ? 'ERRORS: ' + errs.join(' | ') : '');
  fs.rmSync(tmp, { recursive: true }); await ctx.close();
}
await b.close(); srv.close();
console.log(`\nLook through each sheet for:\n${WATCH.map((w, i) => `${i + 1}. ${w}`).join('\n')}`);
