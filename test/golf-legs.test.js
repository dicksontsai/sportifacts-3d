// Guards the legs of the golf swing against sliding feet and knees that travel too far.
// The legs have no keyframes: they are solved from where the pelvis and the feet are, so a change to the
// hips, the stance or the foot rules can move them without any still position looking wrong. These checks
// follow the feet and knees through the whole motion for every club, lie, slope and swing length.
// Run: npm test
import { THREE } from '../lib/stage.js';
import { Figure } from '../lib/figure.js';
import { buildSwing, poseAt } from '../sims/golf/swing.js';
import { TERRAINS, SLOPES, SEVERITY, SWINGS, swingFor } from '../sims/golf/data.js';

const fig = new Figure({ glove: 'L' }), rig = new THREE.Group(); rig.add(fig.root); rig.updateMatrixWorld(true);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wp = n => fig.j[n].getWorldPosition(V());
// the point under the ball of the foot: 15 cm in front of the ankle joint and 7.5 cm below it, in the foot's own frame
const toe = s => { const a = fig.j['ankle' + s], q = a.getWorldQuaternion(new THREE.Quaternion()); return wp('ankle' + s).add(V(0, 0, 0.15).applyQuaternion(q)).sub(V(0, 0.075, 0).applyQuaternion(q)); };
const flex = s => { const h = wp('hip' + s), k = wp('knee' + s), a = wp('ankle' + s); return k.clone().sub(h).angleTo(a.clone().sub(k)) * 180 / Math.PI; };

const setups = [];
for (const ter of TERRAINS) for (const club of ter.clubs) for (const sl of SLOPES) {
  if (ter.slopes === false && sl.id !== 'flat') continue;
  for (const sev of sl.id === 'flat' ? [1] : SEVERITY.map(s => s.id)) for (const sw of SWINGS) {
    const s = { club, terrain: ter.id, slope: sl.id, sev, player: 'tour', shape: 'straight', traj: 'normal', swing: sw.id };
    if (swingFor(s).id === sw.id) setups.push(s);
  }
}

// worst case of each measure over every setup, with the setup it happened on
const worst = {}, note = (key, v, s, t) => { if (!worst[key] || v > worst[key].v) worst[key] = { v, at: `${s.club} ${s.terrain} ${s.slope}${s.slope === 'flat' ? '' : ' ' + s.sev} ${s.swing} t=${t.toFixed(2)}` }; };
for (const s of setups) {
  const sw = buildSwing(s, fig), full = swingFor(s).id === 'full';
  poseAt(sw, fig, 0, null); rig.updateMatrixWorld(true);
  const r0 = toe('R'), l0 = toe('L'), a0 = wp('ankleL'), k0 = wp('kneeL'), keep = Math.min(8, flex('R')); // a steep ball-above-feet lie stands taller, with less flex to begin with
  for (let t = 0; t <= sw.swingEnd + 1e-6; t += 1 / 30) {
    poseAt(sw, fig, t, null); rig.updateMatrixWorld(true);
    const r = toe('R'), l = toe('L');
    note('trail toe slides along the ground, cm', Math.hypot(r.x - r0.x, r.z - r0.z) * 100, s, t);
    note('trail toe leaves the ground, cm', Math.abs(r.y - r0.y) * 100, s, t);
    note('lead toe moves, cm', l.distanceTo(l0) * 100, s, t);
    note('lead ankle moves, cm', wp('ankleL').distanceTo(a0) * 100, s, t);
    if (t <= sw.impactT) { // going back and coming down
      note('lead knee travels toward the trail leg, cm', (k0.x - wp('kneeL').x) * 100, s, t);
      if (full) note('trail knee straightens going back, degrees of flex lost below 8', keep - flex('R'), s, t);
    }
  }
}

let fails = 0;
const check = (key, max) => { const w = worst[key], ok = w.v <= max; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}: ${w.v.toFixed(1)} (want at most ${max}; worst on ${w.at})`); };
console.log(`legs: ${setups.length} setups`);
check('trail toe slides along the ground, cm', 1.5);
check('trail toe leaves the ground, cm', 1.5);
check('lead toe moves, cm', 1);
check('lead ankle moves, cm', 1);
check('lead knee travels toward the trail leg, cm', 12);
check('trail knee straightens going back, degrees of flex lost below 8', 1.5);
if (fails) { console.log(`${fails} leg check(s) failed`); process.exit(1); }
