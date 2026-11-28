// Numeric realism audit over every setup permutation. usage: node dev/audit.mjs <out.jsonl> [filter k=v&k=v]
// Geometry (pose) depends on club, terrain, slope, severity and trajectory; shot shape only turns the stance.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
import { CLUBS, TERRAINS, SLOPES, SEVERITY, PUTT_FT, trajFor, shapingAllowed } from '../sims/golf/data.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, filt = ''] = process.argv; const F = Object.fromEntries(new URLSearchParams(filt));
const perms = [];
for (const ter of TERRAINS) for (const cid of ter.clubs) for (const sl of SLOPES) {
  if (ter.slopes === false && sl.id !== 'flat') continue;
  for (const sev of sl.id === 'flat' ? [2] : SEVERITY.map(s => s.id)) {
    const club = CLUBS.find(c => c.id === cid), base = { club: cid, terrain: ter.id, slope: sl.id, sev };
    if (club.type === 'putter') { for (const ft of ter.id === 'green' ? PUTT_FT : [10]) perms.push({ ...base, puttFt: ft }); continue; }
    const tf = shapingAllowed(base) && trajFor(club);
    for (const tr of tf ? tf.opts.map(o => o.id) : ['normal']) perms.push({ ...base, traj: tr });
  }
}
const use = perms.filter(p => Object.entries(F).every(([k, v]) => String(p[k]) === v));
console.log(use.length, 'of', perms.length, 'setups');
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 200, height: 200 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/dev/golf-dev.html`);
await pg.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
const w = fs.createWriteStream(out);
for (const [i, p] of use.entries()) {
  let r; try { r = await pg.evaluate(p => { window.load(p); return window.audit(); }, p); } catch (e) { r = { error: e.message.split('\n')[0] }; }
  w.write(JSON.stringify({ setup: p, ...r }) + '\n'); if (i % 200 === 0) console.log(i);
}
w.end(); await b.close(); srv.close();
