// Follows every premier sim through its whole motion, frame by frame, the way the page plays it, and guards what a
// viewer would notice in motion but no still picture shows: a shoe under the ground, a planted foot that slides, a
// foot or knee that jumps between two frames, hips that hitch, a ball away from the hand that holds it or the strings
// that hit it, and an opening camera that loses the athlete or the ball.
// Feet here are placed by plants and keyed paths and joints by keyframes, so one edit to a key can move them at
// times nobody looked at. The golf lab has its own engine and its own guard (golf-legs.test.js).
// Run: npm test
if (!globalThis.document) globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() { }, getImageData: () => ({ data: [] }), putImageData() { } }) }) }; // the grass texture draws on a canvas
const { THREE } = await import('../lib/stage.js');
const { DIMS } = await import('../lib/figure.js');
const { moundHeight } = await import('../lib/specplayer.js');
const { playback } = await import('../dev/bake.mjs');
const { PREMIER } = await import('../sims/premier/index.js');

const FPS = 60, dt = 1 / FPS, LEG = DIMS.thigh + DIMS.shin;
const LIMIT = { // worst allowed over all sims, with what it measures
  under: [1.5, 'shoe below the ground, cm'],
  slide: [1.5, 'flat foot slides along the ground, cm'],
  skate: [4, 'foot touching the ground moves along it, m/s'],
  pop: [1.5, 'body point jumps in one frame, cm'], // one frame\'s move minus 1.5 times the larger neighbouring move
  knee: [8, 'knee speed, m/s'],
  foot: [10, 'ankle or toe speed, m/s'],
  hitch: [0.6, 'hips change speed in one frame, m/s'],
  reach: [1.03, 'hip to ankle over leg length'],
  held: [8, 'held ball away from the palm beyond its radius, cm'],
  strike: [10, 'ball away from the middle of the strings at contact, cm'],
  ballUnder: [1, 'ball below the ground, cm'],
  ballPop: [3, 'ball jumps in one frame, cm'],
  frame: [0.97, 'athlete or ball off the opening picture (1 is the edge)'],
};
const worst = {}, note = (key, v, id, t) => { if (!worst[key] || v > worst[key].v) worst[key] = { v, at: `${id} t=${t.toFixed(2)}` }; };

for (const e of PREMIER) {
  if (!e.spec) continue;
  const s = e.spec, pb = playback(s), sc = pb.scene, rows = [];
  const mound = (s.environment.fixtures || []).find(f => f.type === 'mound'), mp = mound && (mound.pos || [0, 0, 0]);
  const ground = p => mound ? moundHeight(p.x - mp[0], p.z - mp[2], mound.height) : 0;
  const sweet = sc.props.length && sc.props[0].userData.sweet;
  for (let i = 0; i * dt <= s.duration + 1e-9; i++) { const t = i * dt, r = pb.at(t); r.t = t; if (sweet) r.sweet = sweet.getWorldPosition(new THREE.Vector3()); rows.push(r); }
  const move = (n, i) => rows[i][n].distanceTo(rows[i - 1][n]);

  // feet: never under the ground, still while flat, no skating while touching
  for (const sd of ['L', 'R']) {
    let flat = null;
    rows.forEach((r, i) => {
      const toe = r['toe' + sd], heel = r['heel' + sd], ht = toe.y - ground(toe), hh = heel.y - ground(heel);
      note('under', -Math.min(ht, hh) * 100, e.id, r.t);
      note('reach', r['hip' + sd].distanceTo(r['ankle' + sd]) / LEG, e.id, r.t);
      if (ht < 0.015 && hh < 0.015) { flat = flat || { toe, heel }; note('slide', Math.max(Math.hypot(toe.x - flat.toe.x, toe.z - flat.toe.z), Math.hypot(heel.x - flat.heel.x, heel.z - flat.heel.z)) * 100, e.id, r.t); } else flat = null;
      if (i) for (const part of ['toe', 'heel']) { const a = rows[i - 1][part + sd], b = r[part + sd]; if (a.y - ground(a) < 0.015 && b.y - ground(b) < 0.015) note('skate', Math.hypot(b.x - a.x, b.z - a.z) / dt, e.id, r.t); }
    });
  }
  // every tracked point: no jump in a single frame; knees and feet stay at human speeds; hips do not hitch
  const points = ['head', 'pelvis', ...['L', 'R'].flatMap(sd => ['wrist', 'elbow', 'shoulder', 'hip', 'knee', 'ankle', 'toe'].map(n => n + sd))];
  for (let i = 2; i < rows.length - 1; i++) {
    for (const n of points) note('pop', (move(n, i) - 1.5 * Math.max(move(n, i - 1), move(n, i + 1))) * 100, e.id, rows[i].t);
    for (const sd of ['L', 'R']) { note('knee', move('knee' + sd, i) / dt, e.id, rows[i].t); note('foot', Math.max(move('ankle' + sd, i), move('toe' + sd, i)) / dt, e.id, rows[i].t); }
    const v = k => rows[k].pelvis.clone().sub(rows[k - 1].pelvis).divideScalar(dt);
    note('hitch', v(i).sub(v(i - 1)).length(), e.id, rows[i].t);
  }
  // ball: in the hand while held, on the strings at contact, never under the ground, no teleport
  if (s.ball) {
    const keys = s.ball.keys, keyAt = t => { let c = keys[0]; for (const k of keys) if (k.t <= t + 1e-9) c = k; return c; }, R = s.ball.radius;
    rows.forEach((r, i) => {
      if (!r.ball) return; const k = keyAt(r.t);
      if (k.held) { const d = k.held === 'both' ? Math.max(r.ball.distanceTo(r.palmL), r.ball.distanceTo(r.palmR)) : r.ball.distanceTo(r['palm' + (k.held === 'handL' ? 'L' : 'R')]); note('held', (d - R) * 100, e.id, r.t); }
      else note('ballUnder', (R - (r.ball.y - ground(r.ball))) * 100, e.id, r.t);
      if (i > 1 && i < rows.length - 1 && rows[i - 2].ball && rows[i + 1].ball) note('ballPop', (move('ball', i) - 1.5 * Math.max(move('ball', i - 1), move('ball', i + 1))) * 100, e.id, r.t);
    });
    for (const k of keys) if (k.contact && sweet) { const r = pb.at(k.t); note('strike', r.ball.distanceTo(sweet.getWorldPosition(new THREE.Vector3())) * 100, e.id, k.t); }
  }
  // the camera the sim opens on: head, hands, feet, the middle of the strings and the ball stay in the picture from the first
  // frame to the last, on a square view (the narrowest the page gives the stage) with a margin
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 3000), pre = s.camera.best ? { pos: s.camera.best, target: s.camera.bestTarget || s.camera.target } : null;
  if (pre) {
    cam.position.set(...pre.pos); cam.lookAt(...pre.target); cam.updateMatrixWorld(true);
    for (const r of rows) for (const n of ['head', 'tipL', 'tipR', 'toeL', 'toeR', 'heelL', 'heelR', 'sweet', 'ball']) {
      if (!r[n]) continue; const p = r[n].clone().project(cam);
      note('frame', p.z > 1 ? 9 : Math.max(Math.abs(p.x), Math.abs(p.y)), e.id + ' ' + n, r.t);
    }
  } else note('frame', 9, e.id + ' has no opening camera of its own (camera.best)', 0);
}

let fails = 0;
for (const key in LIMIT) {
  const [max, what] = LIMIT[key], w = worst[key]; if (!w) continue;
  const ok = w.v <= max; if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${w.v.toFixed(2)} (want at most ${max}; worst on ${w.at})`);
}
if (fails) { console.log(`${fails} premier motion check(s) failed`); process.exit(1); }
