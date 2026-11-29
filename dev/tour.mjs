// Walk through the Golf Swing Lab the way a first-time viewer clicks around it, and save every screen on one sheet:
// the setup screen from each camera, each tab of the swing screen, every position page, and each camera at the top
// of the swing and at impact. Whole-screen pictures, so cut-off text, overlaps and odd first views show up.
// usage: node dev/tour.mjs <outdir> ["label|setupJSON" ...]      (needs local.html: node dev/build-local.mjs)
//   PHONE=1 tours on a phone-sized screen. DARK=1 tours with the dark colours. Writes <label>-tour.png and lists page errors and sideways overflow.
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, ...args] = process.argv;
if (!out) { console.log('usage: node dev/tour.mjs <outdir> ["label|setupJSON" ...]'); process.exit(0); }
const cases = args.length ? args.map(a => { const [label, json] = a.split('|'); return [label, JSON.parse(json || '{}')]; }) : [['7i-fairway', {}]];
const phone = !!process.env.PHONE;
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(out, { recursive: true });
for (const [label, over] of cases) {
  const setup = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full', ...over };
  const ctx = await b.newContext({ ...(phone ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 860 } }), colorScheme: process.env.DARK ? 'dark' : 'light' });
  const pg = await ctx.newPage(); const errs = [], wide = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.addInitScript(s => { localStorage.setItem('sf.setup', s); }, JSON.stringify(setup));
  const tmp = fs.mkdtempSync(path.join(out, '.tour-')), files = [];
  const shot = async (name, wait = 500) => {
    await pg.waitForTimeout(wait);
    const f = path.join(tmp, `${String(files.length).padStart(2, '0')}.png`); await pg.screenshot({ path: f });
    execFileSync('convert', [f, '-gravity', 'NorthWest', '-fill', 'white', '-undercolor', '#000c', '-pointsize', phone ? '15' : '22', '-annotate', '+0+0', ` ${name} `, f]); files.push(f);
    const s = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })); if (s.sw > s.cw) wide.push(name);
  };
  const click = async sel => { try { await pg.locator(sel).first().click({ timeout: 10000, force: true }); return true; } catch { errs.push('could not click ' + sel); return false; } }; // force: the 3D view redraws all the time, which a software renderer takes for an element that never settles
  const seek = id => pg.evaluate(id => { const g = window.__sf.golf, m = g.marks().find(m => m.id === id) || g.marks().find(m => m.id === 'top'); window.__sf.seek(m.t); }, id);
  await pg.goto(`http://localhost:${srv.address().port}/local.html#hub`); await shot('hub', 1500);
  await click('.pcard'); await shot('setup: first view', 1200);
  for (const cam of ['Face-on', 'From target', 'Overhead']) { await click(`#setupCams button:has-text("${cam}")`); await shot('setup: ' + cam, 700); }
  await pg.evaluate(() => { const p = document.querySelector('#setupPanel, .panel'); if (p) p.scrollTop = p.scrollHeight; window.scrollTo(0, document.body.scrollHeight); }); await shot('setup: scrolled down', 300);
  await pg.evaluate(() => window.scrollTo(0, 0));
  await click('#watchBtn'); await pg.waitForTimeout(600); await seek('P4');
  for (const tab of ['Setup', 'Positions', 'Shot', 'Ask Claude']) { await click(`#swingPanel .tabs button:has-text("${tab}")`); await shot('swing: ' + tab + ' tab', 500); }
  await click('#swingPanel .tabs button:has-text("Shot")'); await pg.evaluate(() => { const p = document.querySelector('#swingPanel'); p.scrollTop = p.scrollHeight; window.scrollTo(0, document.body.scrollHeight); }); await shot('swing: Shot tab, scrolled down', 300);
  await pg.evaluate(() => { document.querySelector('#swingPanel').scrollTop = 0; window.scrollTo(0, 0); });
  for (const at of ['P4', 'P7']) for (const cam of ['Face-on', 'Down the line', 'From target', 'Overhead', 'Impact cam']) { await seek(at); await click(`#swingCams button:has-text("${cam}")`); await shot(`${at === 'P4' ? 'top' : 'impact'}: ${cam}`, 700); }
  const ids = await pg.evaluate(() => window.__sf.golf.marks().filter(m => m.id !== 'land' && m.id !== 'rest').map(m => m.id));
  for (const id of ids) { await pg.evaluate(id => { location.hash = '#golf-pos-' + id; }, id); await shot('position ' + id, 1500); }
  await pg.evaluate(() => { location.hash = '#golf-swing'; });
  execFileSync('montage', [...files, '-tile', phone ? '10x' : '5x', '-geometry', phone ? '260x+3+3' : '640x+3+3', '-background', '#111', `${out}/${label}-tour${phone ? '-phone' : ''}.png`]);
  console.log(label, files.length, 'screens', wide.length ? 'WIDER THAN SCREEN: ' + wide.join(', ') : '', errs.length ? 'ERRORS: ' + [...new Set(errs)].join(' | ') : '');
  fs.rmSync(tmp, { recursive: true }); await ctx.close();
}
await b.close(); srv.close();
