// Tools aimed by "tip" keys: node dev/tip-test.mjs   (needs local.html: node dev/build-local.mjs)
// Checks that a tool's working end sits on its keyed world path, never sinks into the ground, that the
// second hand is on the handle (at the "grip" spacing when the arm reaches that far), and that a prop
// without tip keys is left alone.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'dev/specs/tool-tip-test.json'), 'utf8'));
const plain = JSON.parse(JSON.stringify(spec)); delete plain.props[0].tip; plain.props[0].tilt = -40; plain.title = 'no tip keys';
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 900, height: 700 } });
const errs = []; pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await pg.addInitScript(s => { try { localStorage.setItem('sf.sims', JSON.stringify(s)); } catch { } }, [spec, plain]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, extra); if (!ok) fail++; };
const at = (n, ts) => pg.evaluate(async ([n, ts]) => {
  if (location.hash !== '#sim-' + n) { location.hash = 'sim-' + n; await new Promise(r => setTimeout(r, 900)); }
  const { spec, THREE } = window.__sf, P = o => o.getWorldPosition(new THREE.Vector3());
  return ts.map(t => { window.__sf.seek(t); spec.update(t); const g = spec.props[0], u = g.userData, tip = P(u.tipPt), want = u.tipFn ? u.tipFn(t) : null;
    return { t, tipY: +tip.y.toFixed(3), off: want ? +tip.distanceTo(new THREE.Vector3(want.x, want.y, want.z)).toFixed(3) : null, hand2: +P(spec.fig.j.wristL).distanceTo(P(u.grip2)).toFixed(3), spacing: +P(g).distanceTo(P(u.grip2)).toFixed(3), q: g.quaternion.toArray().map(x => +x.toFixed(3)), tilt: +g.children[0].rotation.x.toFixed(3) }; });
}, [n, ts]);
await pg.goto(`http://localhost:${srv.address().port}/local.html#sim-1`); await pg.waitForTimeout(1500); await pg.keyboard.press('p');
const ts = Array.from({ length: 21 }, (_, i) => i / 10), r = await at(1, ts);
const worst = k => r.reduce((a, x) => Math.max(a, x[k]), 0);
check('the tip stays on its keyed path (within 1 cm)', worst('off') <= 0.01, `worst ${worst('off')} m`);
check('the tip never sinks into the ground', r.every(x => x.tipY >= 0.01), `lowest ${Math.min(...r.map(x => x.tipY))} m`);
check('the second hand is on the handle', worst('hand2') <= 0.11, `worst ${worst('hand2')} m`);
check('the hands are the "grip" spacing apart, or as near to it as the arm reaches', r.some(x => Math.abs(x.spacing - 0.5) < 0.005) && r.every(x => x.spacing >= 0.1 && x.spacing <= 1.25), `${Math.min(...r.map(x => x.spacing))} to ${Math.max(...r.map(x => x.spacing))} m`);
const pl = await at(2, [0, 1]);
check('a prop without tip keys keeps its grip tilt and is not re-aimed', pl.every(x => x.off === null && x.q.join() === '0,0,0,1' && Math.abs(x.tilt + 0.698) < 0.002), JSON.stringify(pl[0]));
check('no page errors', errs.length === 0);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
