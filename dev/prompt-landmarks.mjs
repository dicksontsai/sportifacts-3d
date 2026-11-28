// Checks that the joint-angle landmarks the build prompt teaches Claude (JOINT ANGLES in
// lib/specplayer.js) are what the 3D figure really does: node dev/prompt-landmarks.mjs
// Needs local.html (node dev/build-local.mjs). If the rig changes, this fails before the prompt lies.
// Directions are in the athlete's frame: x = own left, y = up, z = forward.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const JN = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];
const E = { elbowR: [90, 0, 0], elbowL: [90, 0, 0] };
// [what the prompt says, joints, {segment: expected direction}]
const CASES = [
  ['rest: arms hang', {}, { upperR: [0, -1, 0], thighR: [0, -1, 0], trunk: [0, 1, 0] }],
  ['pelvis flex tips the legs too', { pelvis: [30, 0, 0] }, { trunk: [0, 0.87, 0.5], thighR: [0, -0.87, -0.5] }],
  ['hip hinge keeps the legs vertical', { pelvis: [40, 0, 0], hipL: [40, 0, 0], hipR: [40, 0, 0] }, { trunk: [0, 0.77, 0.64], thighR: [0, -1, 0] }],
  ['spine bends the trunk only', { spine: [30, 0, 0] }, { thighR: [0, -1, 0] }],
  ['side-bend + is toward own right', { spine: [0, 0, 30] }, { trunk: [-0.4, 0.92, 0] }],
  ['[90,0,0] arm straight ahead', { shoulderR: [90, 0, 0] }, { upperR: [0, 0, 1] }],
  ['[0,90,0] arm out to the side', { shoulderR: [0, 90, 0], shoulderL: [0, 90, 0] }, { upperR: [-1, 0, 0], upperL: [1, 0, 0] }],
  ['[30,90,0] out to the side and 30 forward', { shoulderR: [30, 90, 0] }, { upperR: [-0.87, 0, 0.5] }],
  ['[0,170,0] overhead', { shoulderR: [0, 170, 0] }, { upperR: [-0.17, 0.98, 0] }],
  ['[170,0,0] overhead', { shoulderR: [170, 0, 0] }, { upperR: [0, 0.98, 0.17] }],
  ['flex near 90: abduct does not move the arm sideways', { shoulderR: [90, 90, 0] }, { upperR: [0, 0, 1] }],
  ['negative flex is behind the body', { shoulderR: [-40, 0, 0] }, { upperR: [0, -0.77, -0.64] }],
  ['[0,0,0] elbow 90: forearm forward', { ...E }, { foreR: [0, 0, 1], foreL: [0, 0, 1] }],
  ['[0,0,+90]: forearm out to the side', { ...E, shoulderR: [0, 0, 90], shoulderL: [0, 0, 90] }, { foreR: [-1, 0, 0], foreL: [1, 0, 0] }],
  ['[0,0,-60]: forearm across the belly', { ...E, shoulderR: [0, 0, -60] }, { foreR: [0.87, 0, 0.5] }],
  ['[0,90,0] elbow 90: forearm forward', { ...E, shoulderR: [0, 90, 0] }, { foreR: [0, 0, 1] }],
  ['[0,90,+90]: forearm straight up (cocked)', { ...E, shoulderR: [0, 90, 90], shoulderL: [0, 90, 90] }, { foreR: [0, 1, 0], foreL: [0, 1, 0] }],
  ['[0,90,-90]: forearm straight down', { ...E, shoulderR: [0, 90, -90] }, { foreR: [0, -1, 0] }],
  ['[90,0,0] elbow 90: forearm up', { ...E, shoulderR: [90, 0, 0] }, { foreR: [0, 1, 0] }],
  ['[90,0,+90]: forearm out to the side', { ...E, shoulderR: [90, 0, 90] }, { foreR: [-1, 0, 0] }],
  ['[90,0,-90]: forearm across the chest', { ...E, shoulderR: [90, 0, -90] }, { foreR: [1, 0, 0] }],
  ['cocked example: upper arm out, forearm up', { shoulderR: [10, 95, 100], elbowR: [95, 0, 0] }, { upperR: [-0.98, 0.09, 0.17], foreR: [0.14, 0.97, -0.19] }],
  ['contact example: arm up and a little forward', { shoulderR: [15, 165, 10], elbowR: [10, 0, 0] }, { upperR: [-0.25, 0.93, 0.26] }],
  ['wrist a + follows elbow flex (arm hanging: forward)', { wristR: [60, 0, 0] }, { prop: [0, -0.5, 0.87] }],
  ['wrist a + at an overhead contact tips the racket forward', { shoulderR: [15, 165, 10], elbowR: [10, 0, 0], wristR: [30, 0, 0] }, { prop: [-0.04, 0.59, 0.81] }],
  ['wrist b + in the cocked position lays the racket back', { ...E, shoulderR: [0, 90, 90], wristR: [0, 60, 0] }, { prop: [0, 0.5, -0.87] }],
  ['hip twist + turns the knee out (shin swings inward)', { hipR: [0, 0, 40], kneeR: [90, 0, 0] }, { shinR: [0.64, 0, -0.77] }],
  ['hip abduct + is out to the side', { hipR: [0, 30, 0] }, { thighR: [-0.5, -0.87, 0] }],
];
const spec = { title: 'landmarks', duration: CASES.length, environment: { surface: 'wood' }, props: [{ type: 'racket', attach: 'handR', length: 0.68 }],
  keyframes: [...CASES, CASES.at(-1)].map(([, j], i) => ({ t: i, root: [0, 0.95, 0], yaw: 0, joints: Object.fromEntries(JN.map(n => [n, j[n] || [0, 0, 0]])) })) };
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 900, height: 700 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.addInitScript(s => { try { localStorage.setItem('sf.sims', JSON.stringify([s])); } catch { } }, spec);
await pg.goto(`http://localhost:${srv.address().port}/local.html#sim-1`); await pg.waitForTimeout(1500); await pg.keyboard.press('p');
let fail = 0;
for (let i = 0; i < CASES.length; i++) {
  const [name, , want] = CASES[i];
  const got = await pg.evaluate(t => {
    const { spec, THREE } = window.__sf; window.__sf.seek(t); spec.update(t);
    const j = spec.fig.j, P = n => j[n].getWorldPosition(new THREE.Vector3()), dir = (a, b) => b.clone().sub(a).normalize().toArray();
    const o = { prop: dir(P('wristR'), spec.props[0].userData.tipPt.getWorldPosition(new THREE.Vector3())), trunk: dir(P('hipR').add(P('hipL')).multiplyScalar(0.5), P('neck')), thighR: dir(P('hipR'), P('kneeR')), shinR: dir(P('kneeR'), P('ankleR')) };
    for (const s of ['R', 'L']) { o['upper' + s] = dir(P('shoulder' + s), P('elbow' + s)); o['fore' + s] = dir(P('elbow' + s), P('wrist' + s)); }
    return o;
  }, i);
  const bad = Object.entries(want).filter(([k, v]) => Math.hypot(...v.map((x, n) => x - got[k][n])) > 0.06);
  console.log(bad.length ? 'FAIL' : 'ok  ', name, bad.map(([k, v]) => `${k} want ${JSON.stringify(v)} got ${JSON.stringify(got[k].map(x => +x.toFixed(2)))}`).join('; '));
  if (bad.length) fail++;
}
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
