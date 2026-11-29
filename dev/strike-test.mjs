// A tool that strikes a ball lying still: node dev/strike-test.mjs   (needs local.html: node dev/build-local.mjs)
// The pose below leaves the blade far from the puck on purpose. Checks that at the contact key the blade's
// sweet spot is on the puck, that the puck did not jump there (it lies still until it is hit), and that a
// ball already in flight when it is hit (a toss) is left where the keys put it.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const pose = (t, sh) => ({ t, root: [0, 0.88, 0], yaw: -90, joints: { pelvis: [25, 0, 0], shoulderL: [sh, 10, 0], shoulderR: [sh, 10, 0], elbowL: [20, 0, 0], elbowR: [20, 0, 0], kneeL: [25, 0, 0], kneeR: [25, 0, 0], hipL: [30, 0, 0], hipR: [30, 0, 0] } });
const still = { title: 'strike test', sport: 'Test', summary: 'x', duration: 1.6, environment: { surface: 'ice' },
  props: [{ type: 'stick', attach: 'handL', length: 1.5, grip: 0.45 }], contacts: [{ hand: 'handR', on: 'prop', from: 0, to: 1.6 }],
  keyframes: [pose(0, 20), pose(0.7, -40), pose(1, 15), pose(1.6, 80)],
  ball: { radius: 0.038, keys: [{ t: 0, pos: [-0.7, 0.013, 0.3] }, { t: 0.99, pos: [-0.7, 0.013, 0.3] }, { t: 1, contact: true }, { t: 1.2, pos: [-0.6, 0.3, 5] }, { t: 1.5, pos: [-0.5, 0.5, 12] }] },
  moments: [{ t: 1, label: 'Contact', note: 'n' }], camera: { target: [0, 1, 0], distance: 5, view: 'right' } };
const toss = JSON.parse(JSON.stringify(still)); toss.title = 'toss'; toss.ball.keys = [{ t: 0, pos: [-0.5, 1.2, 0.2] }, { t: 0.5, pos: [-0.5, 2.2, 0.2] }, { t: 1, contact: true }, { t: 1.5, pos: [-0.5, 1, 8] }];
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 900, height: 700 } });
const errs = []; pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await pg.addInitScript(s => { try { localStorage.setItem('sf.sims', JSON.stringify(s)); } catch { } }, [still, toss]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, extra); if (!ok) fail++; };
const at = (n, ts) => pg.evaluate(async ([n, ts]) => {
  if (location.hash !== '#sim-' + n) { location.hash = 'sim-' + n; await new Promise(r => setTimeout(r, 900)); }
  const { spec, THREE } = window.__sf, P = o => o.getWorldPosition(new THREE.Vector3());
  return { strikes: spec.strikes.length, rows: ts.map(t => { window.__sf.seek(t); spec.update(t); const sw = P(spec.props[0].userData.sweet), ball = spec.ball.position.clone(); return { t, off: +sw.distanceTo(ball).toFixed(3), ball: ball.toArray().map(v => +v.toFixed(3)) }; }) };
}, [n, ts]);
await pg.goto(`http://localhost:${srv.address().port}/local.html#sim-1`); await pg.waitForTimeout(1500); await pg.keyboard.press('p');
const a = await at(1, [0, 0.5, 0.99, 1]), [r0, r1, r2, hit] = a.rows;
check('the blade is on the puck at contact (within 4 cm)', a.strikes === 1 && hit.off <= 0.04, `${hit.off} m`);
check('the puck lies still until it is hit', Math.hypot(...r0.ball.map((v, i) => v - r2.ball[i])) < 0.005 && Math.hypot(...r2.ball.map((v, i) => v - hit.ball[i])) < 0.06, JSON.stringify([r0.ball, hit.ball]));
check('the puck stays on the ice', hit.ball[1] < 0.08 && hit.ball[1] > -0.01, `y ${hit.ball[1]}`);
const t2 = await at(2, [0.5, 1]);
check('a ball in flight is hit where the tool is, as before', t2.strikes === 0 && t2.rows[1].off < 0.005 && Math.abs(t2.rows[0].ball[1] - 2.2) < 0.01, JSON.stringify(t2.rows.map(x => x.off)));
check('no page errors', !errs.length, errs.join(' | '));
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
