// Guards the whole golf swing in motion, the way a viewer sees it at 60 frames a second: nothing may jump between
// two frames, the club may not speed up after it has hit the ball or drift to the finish in slow motion, the head
// stays steady going back and down, the hips stay over the feet and the club stays out of the ground.
// Still positions can all look right while the motion between them does not, so this follows every frame.
// Run: npm test
import { THREE } from '../lib/stage.js';
import { Figure } from '../lib/figure.js';
import { buildSwing, poseAt } from '../sims/golf/swing.js';
import { TERRAINS, SLOPES, SEVERITY, SWINGS, swingFor } from '../sims/golf/data.js';

const fig = new Figure({ glove: 'L' }), rig = new THREE.Group(); rig.add(fig.root); rig.updateMatrixWorld(true);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wp = n => fig.j[n].getWorldPosition(V());
const JOINTS = ['head', 'neck', 'chest', 'pelvis', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];

const setups = [];
for (const ter of TERRAINS) for (const club of ter.clubs) for (const sl of SLOPES) {
  if (ter.slopes === false && sl.id !== 'flat') continue;
  for (const sev of sl.id === 'flat' ? [1] : SEVERITY.map(s => s.id)) for (const sw of SWINGS) {
    const s = { club, terrain: ter.id, slope: sl.id, sev, player: 'tour', shape: 'straight', traj: 'normal', swing: sw.id };
    if (swingFor(s).id === sw.id) setups.push(s);
  }
}

const worst = {}, note = (key, v, s, t) => { if (!worst[key] || v > worst[key].v) worst[key] = { v, at: `${s.club} ${s.terrain} ${s.slope}${s.slope === 'flat' ? '' : ' ' + s.sev} ${s.swing} t=${t.toFixed(2)}` }; };
const dt = 1 / 60; let n = 0;
for (let si = 0; si < setups.length; si += 3) { // every third setup keeps the run short and still covers each club, lie, slope and swing length
  const s = setups[si], sw = buildSwing(s, fig), full = swingFor(s).id === 'full', frames = []; n++;
  for (let t = 0; t <= sw.swingEnd + 1e-6; t += dt) {
    const o = poseAt(sw, fig, t, null); rig.updateMatrixWorld(true);
    const f = { t, club: o.headR.clone() }; for (const j of JOINTS) f[j] = wp(j); frames.push(f);
  }
  // the exact time of every marked position, where the position pages and a click on the bar land (frames step past them)
  for (const t of [...sw.marks.map(m => m.t), sw.swingEnd, sw.swingEnd + 0.5]) {
    const o = poseAt(sw, fig, t, null); rig.updateMatrixWorld(true);
    const bad = [o.headR, ...JOINTS.map(wp)].some(v => !Number.isFinite(v.x + v.y + v.z)) || !Number.isFinite(t);
    note('a marked position where the golfer cannot be drawn, 1 if any', bad ? 1 : 0, s, Number.isFinite(t) ? t : -1);
  }
  const f0 = frames[0], step = (j, k) => frames[k + 1][j].distanceTo(frames[k][j]);
  // a pop: one frame's move far above the moves on both sides of it
  for (const j of JOINTS) for (let i = 1; i < frames.length - 2; i++) note('a joint jumps in one frame, cm', (step(j, i) - 1.5 * Math.max(step(j, i - 1), step(j, i + 1))) * 100, s, frames[i].t);
  const iI = Math.floor(sw.impactT / dt), vI = Math.max(step('club', iI - 1), step('club', iI - 2)) / dt; // clubhead speed coming into the ball
  for (let i = iI + 2; i < frames.length - 1; i++) note('clubhead speeds up after impact, % of its speed into the ball', 100 * step('club', i) / dt / vI, s, frames[i].t);
  if (full) note('impact to the finish, s', sw.swingEnd - sw.impactT, s, sw.swingEnd);
  for (const f of frames) {
    note('clubhead under the ground, cm', -f.club.y * 100, s, f.t);
    note('hips outside the feet, cm', Math.max(f.pelvis.x - f.ankleL.x, f.ankleR.x - f.pelvis.x) * 100, s, f.t);
    if (f.t <= sw.impactT) note('head moves sideways before impact, cm', Math.hypot(f.head.x - f0.head.x, f.head.z - f0.head.z) * 100, s, f.t);
  }
}

let fails = 0;
const check = (key, max) => { const w = worst[key], ok = w.v <= max; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}: ${w.v.toFixed(1)} (want at most ${max}; worst on ${w.at})`); };
console.log(`motion: ${n} setups, every frame at 60 a second`);
check('a joint jumps in one frame, cm', 3);
check('clubhead speeds up after impact, % of its speed into the ball', 100);
check('impact to the finish, s', 0.75);
check('clubhead under the ground, cm', 5);
check('hips outside the feet, cm', 2);
check('head moves sideways before impact, cm', 9);
check('a marked position where the golfer cannot be drawn, 1 if any', 0);
if (fails) { console.log(`${fails} motion check(s) failed`); process.exit(1); }
