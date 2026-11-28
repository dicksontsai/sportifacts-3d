// Ground stability check. The flat ground is a stack of sheets a centimetre apart; if their order
// depends on the depth buffer they flicker through each other from far away (seen on real GPUs as the
// fairway flashing dark while the follow camera tracks a landing ball). This renders the follow-camera
// view through landing twice, once normally and once with a 25x coarser depth range, and reports how
// much of the picture differs. A stable ground differs by well under 1%.
// usage: node dev/flicker.mjs "club=7i&ter=fairway" ...   (exit code 1 if any setup differs by more than 1%)
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const setups = process.argv.slice(2);
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 640, height: 480 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
let worst = 0;
for (const qs of setups.length ? setups : ['club=7i&ter=fairway', 'club=D&ter=tee', 'club=SW&ter=gsbunker', 'club=P&ter=green&ft=40']) {
  await pg.goto(`http://localhost:${srv.address().port}/dev/golf-dev.html?plain=1&${qs}`);
  await pg.waitForFunction(() => document.title !== '', null, { timeout: 30000 });
  const r = await pg.evaluate(() => {
    const cv = document.querySelector('canvas'), w = cv.width, h = cv.height;
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g = c2.getContext('2d', { willReadFrequently: true });
    const grab = near => { st.camera.near = near; st.camera.updateProjectionMatrix(); st.renderer.render(st.scene, st.camera); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, w, h).data.slice(); };
    const land = gs.impactT + gs.shot.landT, rest = gs.impactT + gs.shot.restT; let max = 0, at = 0;
    for (let t = gs.impactT + 0.5; t <= rest; t += (rest - gs.impactT) / 24) {
      gs.camMode = 'auto'; gs.snapCam = true; gs.update(t); st.controls.update();
      const a = grab(0.05), c = grab(0.002); let n = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 40) n++;
      const pct = 100 * n / (w * h); if (pct > max) { max = pct; at = t - land; }
    }
    st.camera.near = 0.05; st.camera.updateProjectionMatrix();
    return { differs: +max.toFixed(2), secondsFromLanding: +at.toFixed(2) };
  });
  console.log(qs, JSON.stringify(r)); worst = Math.max(worst, r.differs);
}
await b.close(); srv.close(); console.log('worst %', worst); process.exit(worst > 1 ? 1 : 0);
