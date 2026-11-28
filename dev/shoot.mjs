// usage: node dev/shoot.mjs outdir "query" t1,t2,.. cam1,cam2
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, query, ts, cams] = process.argv;
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const port = srv.address().port;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 900, height: 700 } });
pg.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${port}/dev/golf-dev.html?${query}`);
await pg.waitForFunction(() => document.title !== '' && document.title !== 'about:blank', null, { timeout: 30000 });
console.log('title', await pg.title());
fs.mkdirSync(out, { recursive: true });
for (const cam of cams.split(',')) for (const t of ts.split(',')) {
  await pg.evaluate(([t, cam]) => window.show(+t, cam), [t, cam]);
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: `${out}/${cam}-${t}.png` });
}
const info = await pg.evaluate(() => ({ off: gs.shot.offline, aim: gs.sw.P.aim, open: gs.sw.P.stanceOpen, yaw: gs.rig.rotation.y, dz: gs.sw.dz, th: gs.sw.B.th * 57.3, A0: gs.sw.A0.a, phiA0: gs.sw.A0.phiA, phiC0: gs.sw.A0.phiC, I: gs.sw.I && { a: gs.sw.I.a, phiA: gs.sw.I.phiA, phiC: gs.sw.I.phiC }, speed: gs.animSpeed, dur: gs.duration, impact: gs.impactT }));
console.log(JSON.stringify(info));
await b.close(); srv.close();
