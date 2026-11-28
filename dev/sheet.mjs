// Contact sheets of the golf swing for eyeballing realism.
// usage: node dev/sheet.mjs <out.png> <cams> <marks> "<label>|k=v&k=v" ...
//   cams: face,dtl,target,overhead,impact   marks: P1,P4,P7,P10 (or "all")
// One row per setup x camera, one column per swing position.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, camsArg, marksArg, ...rows] = process.argv;
const size = +(process.env.TILE || 360);
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: size, height: size } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/dev/golf-dev.html?${process.env.PLAIN ? 'plain=1' : ''}`);
await pg.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.sheet-')); const files = []; let ncol = 0;
for (const row of rows) {
  const [label, qs = ''] = row.split('|'); const o = Object.fromEntries(new URLSearchParams(qs)); if (o.ter) { o.terrain = o.ter; delete o.ter; } for (const k of ['sev', 'puttFt']) if (o[k]) o[k] = +o[k];
  let marks; try { marks = await pg.evaluate(o => window.load(o), o); } catch (e) { console.log('LOAD FAIL', label, e.message.split('\n')[0]); continue; }
  const want = marksArg === 'all' ? marks : marksArg.split(',').map(id => /^[-+.\d]+$/.test(id) ? ['t' + id, marks.find(m => m[0] === 'P7')[1] + +id] : marks.find(m => m[0] === id) || marks.find(m => m[0] === ({ P4: 'top' })[id])).filter(Boolean);
  ncol = want.length;
  for (const cam of camsArg.split(',')) for (const [id, t] of want) {
    await pg.evaluate(([t, cam]) => window.show(t, cam), [t, cam]); await pg.waitForTimeout(60);
    const f = path.join(tmp, `${files.length}.png`); await pg.screenshot({ path: f });
    execFileSync('convert', [f, '-gravity', 'NorthWest', '-fill', 'white', '-undercolor', '#000a', '-pointsize', '15', '-annotate', '+4+4', ` ${label} ${cam} ${id} `, f]); files.push(f);
  }
}
execFileSync('montage', [...files, '-tile', `${ncol}x`, '-geometry', '+2+2', '-background', '#111', out]);
fs.rmSync(tmp, { recursive: true }); await b.close(); srv.close(); console.log('wrote', out, files.length, 'tiles');
