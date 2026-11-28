// Close-up contact sheet of any sim from a camera you place by hand, following the athlete if asked:
//   node dev/shoot-close.mjs <out.png> <route> <times> <camX,camY,camZ> <targetX,targetY,targetZ> [cols] [follow]
// The camera position is an offset from the target. With "follow", the target rides on the pelvis (x and z, and y above standing height).
// Needs local.html (node dev/build-local.mjs).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, route, ts, cam, tgt, cols = '4', follow] = process.argv;
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png', jpg: 'image/jpeg' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1100, height: 900 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/local.html#${route}`); await pg.waitForTimeout(1500);
await pg.addStyleTag({ content: '.camrow,.ovrow,.hud,.drag-hint,.pip{display:none!important}.stageslot{aspect-ratio:3/4!important;height:auto!important;min-height:0!important;width:480px!important;border:0!important;border-radius:0!important}' });
await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.__sf.stage.resize(); });
const off = cam.split(',').map(Number), target = tgt.split(',').map(Number), shots = [];
for (const t of ts.split(',')) {
  for (let pass = 0; pass < 2; pass++) {
    await pg.evaluate(([t, off, target, follow]) => { const sf = window.__sf, V = sf.THREE.Vector3; sf.seek(+t); const c = new V(...target);
      if (follow && sf.spec && sf.spec.fig) { const p = sf.spec.fig.j.torso.getWorldPosition(new V()); c.x += p.x; c.z += p.z; c.y += Math.max(0, p.y - 1.0); }
      sf.stage.place(new V(c.x + off[0], c.y + off[1], c.z + off[2]), c); }, [t, off, target, !!follow]);
    await pg.waitForTimeout(220);
  }
  shots.push({ t, src: 'data:image/png;base64,' + (await pg.locator('.stageslot:visible').first().screenshot()).toString('base64') });
}
const sheet = await b.newPage({ viewport: { width: 400 * +cols, height: 600 } });
await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;background:#111;font:14px system-ui;color:#fff">${shots.map(s => `<div style="position:relative"><img src="${s.src}" style="width:100%;display:block"><b style="position:absolute;left:6px;bottom:6px;background:#000a;padding:2px 6px">${s.t}s</b></div>`).join('')}</body>`);
await sheet.screenshot({ path: out, fullPage: true });
await b.close(); srv.close();
