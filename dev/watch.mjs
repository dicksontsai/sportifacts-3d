// Watch a golf swing the way a viewer does: on the real page, entered from the hub, in the camera the page picks,
// played at real speed from address until the ball stops. Saves what was on screen as contact sheets to look through.
// usage: node dev/watch.mjs <outdir> ["label|setupJSON" ...]     (needs local.html: node dev/build-local.mjs)
//   e.g. node dev/watch.mjs /tmp/watch '9i-tee|{"club":"9i","terrain":"tee"}'
//   no setups: the standard round below. PHONE=1 watches on a phone-sized screen. CAM=face|dtl|target|overhead picks a fixed camera.
//   START=-0.2 skips ahead to that many seconds from impact, for a quick look at the ball flight alone.
//   AT=-0.3,0,0.25,1.5 saves only those moments (seconds from impact) into <label>-swing.png, to re-check one fix quickly.
// Per setup: <label>-swing.png (every 0.1 s, and every 1/30 s around impact), <label>-flight.png (impact until the ball
// stops), <label>-setup.png and <label>-end.png (the whole screen before and after, with the Shot tab open).
// Time is stepped by the page clock, so the frames are the same on every run and match 60 frames a second playback.
// What to look for is in WATCH below; print it with: node dev/watch.mjs --list
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
export const ROUND = [
  ['7i-fairway', {}], ['driver-tee', { club: 'D', terrain: 'tee' }], ['9i-tee', { club: '9i', terrain: 'tee' }], ['3w-fairway', { club: '3W' }],
  ['7i-draw', { shape: 'draw' }], ['5i-rough-above', { club: '5i', terrain: 'rough', slope: 'above', sev: 3 }], ['7i-downhill', { slope: 'down', sev: 3 }],
  ['7i-fairway-sand-uphill', { terrain: 'fwbunker', slope: 'up', sev: 2 }], ['sw-bunker', { club: 'SW', terrain: 'gsbunker' }],
  ['pw-half', { club: 'PW', swing: 'half' }], ['sw-pitch', { club: 'SW', swing: 'pitch' }], ['pw-chip', { club: 'PW', swing: 'chip' }],
];
export const WATCH = [
  'Start to finish, does this look like a golfer hitting a golf ball? Anything that would make a golfer wince counts.',
  'Feet: planted on the ground, no sliding, the trail foot rolls up onto its toe in place. Knees bend the way knees do.',
  'Hips, chest and head: balanced over the feet all the way through, no lurch, no pop between two frames.',
  'Arms and club: hands stay on the grip, the club never passes through the body or the ground, the clubhead meets the ball.',
  'Ball: leaves when the club arrives, flies the shape the setup asked for, lands and stops by the flag or marker.',
  'Camera: the golfer and then the ball stay in frame, with no jump that loses the viewer.',
  'Screen: labels, the bar under the view and the panel agree with what the picture shows, and nothing overlaps or is cut off.',
];
if (process.argv[2] === '--list' || !process.argv[2]) { console.log(WATCH.map((w, i) => `${i + 1}. ${w}`).join('\n')); process.exit(0); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, ...args] = process.argv;
const cases = args.length ? args.map(a => { const [label, json] = a.split('|'); return [label, JSON.parse(json || '{}')]; }) : ROUND;
const phone = !!process.env.PHONE, cols = phone ? 8 : 5, tileW = phone ? 250 : 400;
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(out, { recursive: true });
for (const [label, over] of cases) {
  const setup = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full', ...over };
  const ctx = await b.newContext(phone ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 860 } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(s => { localStorage.setItem('sf.setup', s); }, JSON.stringify(setup));
  await pg.clock.install();
  await pg.goto(`http://localhost:${srv.address().port}/local.html#hub`); await pg.waitForTimeout(1200);
  await pg.click('.pcard'); await pg.waitForTimeout(900); // the way in a viewer takes: hub, the golf card, the setup screen, Watch
  await pg.screenshot({ path: `${out}/${label}-setup.png` });
  await pg.clock.pauseAt(await pg.evaluate(() => Date.now() + 1000));
  await pg.click('#watchBtn'); await pg.clock.runFor(50);
  if (process.env.CAM) { await pg.click(`#swingCams button:has-text("${{ face: 'Face-on', dtl: 'Down the line', target: 'From target', overhead: 'Overhead' }[process.env.CAM]}")`); await pg.evaluate(() => { window.__sf.clock.seek(0); window.__sf.clock.play(); }); }
  const info = await pg.evaluate(() => { const g = window.__sf.golf; return { marks: g.marks().map(m => [m.id || m.label, m.t]), impact: g.impactT, end: g.impactT + g.shot.restT }; });
  if (process.env.START) await pg.evaluate(t => window.__sf.clock.seek(t), info.impact + +process.env.START); // skip ahead: START=-0.2 begins just before impact
  const finish = (info.marks.find(m => /P10|finish/i.test(m[0])) || [0, info.impact + 1])[1];
  const times = { swing: [], flight: [] };
  for (let t = 0.1; t < info.impact - 0.3; t += 0.1) times.swing.push(t);
  for (let t = info.impact - 0.3; t < info.impact + 0.15; t += 1 / 30) times.swing.push(t);
  for (let t = info.impact + 0.2; t <= finish + 0.05; t += 0.1) times.swing.push(t);
  for (let i = 0; i <= 12; i++) times.flight.push(info.impact + (info.end - info.impact) * i / 12);
  times.flight.push(info.end + 1.5, info.end + 3); // the camera settling after the ball stops
  if (process.env.AT) { times.swing = process.env.AT.split(',').map(x => info.impact + +x); times.flight = []; process.env.START = process.env.START || String(Math.min(...process.env.AT.split(',').map(Number)) - 0.1); await pg.evaluate(t => window.__sf.clock.seek(t), info.impact + +process.env.START); }
  const clip = await pg.evaluate(() => { const r = [document.querySelector('.stageslot'), document.querySelector('#barSlot')].filter(Boolean).map(e => e.getBoundingClientRect()); const x = Math.min(...r.map(q => q.left)), y = Math.min(...r.map(q => q.top)); return { x, y, width: Math.max(...r.map(q => q.right)) - x, height: Math.max(...r.map(q => q.bottom)) - y }; });
  const tmp = fs.mkdtempSync(path.join(out, '.watch-'));
  // one pass through the swing and the ball flight at real speed; both sheets are cut from the same playthrough
  const from = process.env.START ? info.impact + +process.env.START : 0;
  const all = [...times.swing.map(t => ['swing', t]), ...times.flight.map(t => ['flight', t])].filter(x => x[1] >= from).sort((a, b) => a[1] - b[1]), files = { swing: [], flight: [] };
  for (const [kind, t] of all) {
    const now = await pg.evaluate(() => window.__sf.clock.t);
    if (t > now) await pg.clock.runFor(Math.round((t - now) * 1000));
    await pg.waitForTimeout(40); // let the drawn frame reach the screen
    const f = path.join(tmp, `${kind}-${String(files[kind].length).padStart(3, '0')}.png`); await pg.screenshot({ path: f, clip }); files[kind].push(f);
  }
  for (const kind of ['swing', 'flight']) if (files[kind].length) execFileSync('montage', [...files[kind], '-tile', `${cols}x`, '-geometry', `${tileW}x+3+3`, '-background', '#111', `${out}/${label}-${kind}.png`]);
  await pg.click('.tabs button:has-text("Shot")'); await pg.clock.runFor(300); await pg.waitForTimeout(200);
  await pg.screenshot({ path: `${out}/${label}-end.png` });
  const sizes = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  console.log(label, `impact ${info.impact.toFixed(2)} s, ball stops ${info.end.toFixed(2)} s, ${files.swing.length} + ${files.flight.length} frames`, sizes.sw > sizes.cw ? 'PAGE WIDER THAN SCREEN' : '', errs.length ? 'ERRORS: ' + errs.join(' | ') : '');
  fs.rmSync(tmp, { recursive: true }); await ctx.close();
}
await b.close(); srv.close();
console.log(`\nLook through each sheet for:\n${WATCH.map((w, i) => `${i + 1}. ${w}`).join('\n')}`);
