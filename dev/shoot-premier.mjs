// Screenshot a premier sim in the real app: node dev/shoot-premier.mjs <out-dir> <premier-id> <times> <views> [contact sheet cols]
// Needs local.html (node dev/build-local.mjs).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, id, ts = '0.5,1', views = 'front'] = process.argv;
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/local.html#premier-${id}`); await pg.waitForTimeout(1500);
await pg.keyboard.press('p');
fs.mkdirSync(out, { recursive: true });
const all = [];
for (const v of views.split(',')) {
  await pg.click(`#simCams button:text-is("${{ side: 'Left side', right: 'Right side', best: 'Best angle' }[v] || v[0].toUpperCase() + v.slice(1)}")`); await pg.waitForTimeout(900);
  const shots = [];
  for (const t of ts.split(',')) {
    await pg.evaluate(t => window.__sf && window.__sf.seek(+t), t);
    await pg.waitForTimeout(250);
    shots.push({ t, src: 'data:image/png;base64,' + (await pg.locator('.stageslot[data-slot=sim]').screenshot()).toString('base64') });
  }
  // one contact sheet per view, so a whole motion can be judged at a glance
  all.push(...shots.map(x => ({ ...x, t: v + ' ' + x.t })));
  const sheet = await b.newPage({ viewport: { width: 1600, height: 100 } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;background:#111;font:14px system-ui;color:#fff">${shots.map(s => `<div style="position:relative"><img src="${s.src}" style="width:100%;display:block"><b style="position:absolute;left:6px;bottom:6px;background:#000a;padding:2px 6px">${s.t}s</b></div>`).join('')}</body>`);
  await sheet.screenshot({ path: `${out}/${v}.png`, fullPage: true }); await sheet.close();
}
{ // every view in one sheet: one row per camera, one column per time
  const n = ts.split(',').length, sheet = await b.newPage({ viewport: { width: Math.min(2000, n * 420), height: 100 } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},1fr);gap:2px;background:#111;font:14px system-ui;color:#fff">${all.map(s => `<div style="position:relative"><img src="${s.src}" style="width:100%;display:block"><b style="position:absolute;left:6px;bottom:6px;background:#000a;padding:2px 6px">${s.t}s</b></div>`).join('')}</body>`);
  await sheet.screenshot({ path: `${out}/all.png`, fullPage: true }); await sheet.close();
}
// measurements for authoring: hand and racket sweet-spot positions, and how far each planted leg is stretched
if (process.argv[6]) {
  const rows = await pg.evaluate(ts => ts.map(t => { const { spec, THREE } = window.__sf; window.__sf.seek(t); spec.update(t); const j = spec.fig.j, p = o => o.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(3));
    const leg = sd => +(j['hip' + sd].getWorldPosition(new THREE.Vector3()).distanceTo(j['ankle' + sd].getWorldPosition(new THREE.Vector3())) / 0.89).toFixed(3);
    return { t, handL: p(j.wristL), handR: p(j.wristR), sweet: spec.props[0] && spec.props[0].userData.sweet ? p(spec.props[0].userData.sweet) : null, ball: spec.ball ? p(spec.ball) : null, legL: leg('L'), legR: leg('R') }; }), process.argv[6].split(',').map(Number));
  for (const r of rows) console.log(JSON.stringify(r));
}
await b.close(); srv.close();
