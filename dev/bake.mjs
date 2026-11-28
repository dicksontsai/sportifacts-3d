// Authoring helper for premier sims: describe a pose in task space (where the
// pelvis, feet and hands are, and how each hand is turned) and get back the
// joint angles the spec player uses. It runs the same rig and the same two-bone
// IK as the page, once, at authoring time, so the published spec stays plain
// keyframe data and playback stays interpolation only.
//
//   import { bakePose, handOnBall, playback } from '../bake.mjs';
//   const key = bakePose({ t, root, yaw, trunk, look, feet, hands });
//
// Run with node. Nothing here is loaded by the page.
import { Figure, DIMS } from '../lib/figure.js';
import { THREE } from '../lib/stage.js';
import { sanitizeSpec, SpecScene } from '../lib/specplayer.js';

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
export const V = (x = 0, y = 0, z = 0) => Array.isArray(x) ? new THREE.Vector3(x[0], x[1], x[2]) : new THREE.Vector3(x, y, z);
export const LEG_FIX = DIMS.thigh + DIMS.shin + DIMS.ankleH - DIMS.hipY - 0.95; // spec root y 0.95 = standing tall
export const HAND = { mid: 0.045, tip: 0.09, half: 0.0275 };                   // palm centre and fingertip distance from the wrist, half the hand's thickness
export { THREE, DIMS };

const fig = new Figure({ cap: false });
const prev = {}; // last Euler triple per joint, so angles stay continuous from key to key
const RAW = new WeakMap(); // key -> raw Euler triples, turned into spec angles by finishBake
export function resetBake() { for (const k in prev) delete prev[k]; }

const near = (a, ref) => { while (a - ref > Math.PI) a -= 2 * Math.PI; while (a - ref < -Math.PI) a += 2 * Math.PI; return a; };
/** Euler angles of a bone, picking the representation closest to the previous key (mid = index of the order's middle axis). */
function euler(name, order, mid) {
  const e = new THREE.Euler().setFromQuaternion(fig.j[name].quaternion, order), a = [e.x, e.y, e.z], p = prev[name] || [0, 0, 0];
  const alt = a.map((v, i) => i === mid ? Math.PI - v : v + Math.PI);
  const c1 = a.map((v, i) => near(v, p[i])), c2 = alt.map((v, i) => near(v, p[i]));
  const d = c => c.reduce((s, v, i) => s + (v - p[i]) ** 2, 0);
  return prev[name] = d(c1) <= d(c2) ? c1 : c2;
}
const r1 = v => Math.round(v * 10) / 10;
/** Bend of a hinge joint (elbow, knee): its rotation about its own X axis. */
const hinge = name => { const q = fig.j[name].quaternion; return near(2 * Math.atan2(q.x, q.w), 0); };

/**
 * Where the wrist goes, and how the hand is turned, for a hand that touches a ball.
 *   ball: centre, r: radius, fingers: direction the fingers point, palm: direction the palm faces (toward the ball).
 *   roll 0..1: 0 = flat palm on the ball; 0.5 = only the fingertips touch; 1 = the ball has rolled
 *   `pivot` degrees around the fingertips, the way a shot leaves the hand.
 */
export function handOnBall({ ball, r, fingers, palm, roll = 0, pivot = 65 }) {
  const p = V(palm).normalize(), f = V(fingers); f.sub(p.clone().multiplyScalar(f.dot(p))).normalize();
  const slide = Math.min(1, roll * 2), ph = Math.max(0, roll * 2 - 1) * pivot * D2R;
  const along = HAND.mid + (HAND.tip - HAND.mid) * slide, off = r + HAND.half - 0.012 * slide; // fingertips press in a little as the palm peels off
  const a = ph > 0 ? HAND.tip + off * Math.sin(ph) : along, b = off * Math.cos(ph);
  const wrist = V(ball).sub(f.clone().multiplyScalar(a)).sub(p.clone().multiplyScalar(b));
  return { wrist: wrist.toArray(), fingers: f.toArray(), palm: p.toArray() };
}

/**
 * pose: {
 *   t, root: [x, y, z] (spec coordinates, y 0.95 = standing), yaw,
 *   trunk: { pelvis, spine, chest } joint angles as in the spec,
 *   look: [x, y, z] world point the eyes are on (optional),
 *   feet: { L: { pos: [x, z] ankle spot as in spec `plants`, y: ground height or height of the sole when airborne, yaw, pitch: degrees the heel is raised }, R: ... },
 *   hands: { L: { wrist: [x, y, z], fingers: [..], palm: [..], pole: [..] elbow direction }, R: ... }
 * }
 * Returns { key: {t, root, yaw, joints}, warn: [] }.
 */
export function bakePose(pose) {
  const warn = [], j = fig.j, joints = {}, raw = {};
  for (const sd of ['L', 'R']) { j['knee' + sd].position.y = -DIMS.thigh; j['ankle' + sd].position.y = -DIMS.shin; j['elbow' + sd].position.y = -DIMS.upper; j['wrist' + sd].position.y = -DIMS.fore; }
  for (const n of ['pelvis', 'spine', 'chest']) joints[n] = (pose.trunk && pose.trunk[n]) || [0, 0, 0];
  fig.setFK({ root: [pose.root[0], pose.root[1] + LEG_FIX, pose.root[2]], yaw: pose.yaw || 0, joints });
  const fwd = V(0, 0, 1).applyQuaternion(j.torso.getWorldQuaternion(new THREE.Quaternion())); fwd.y = 0; fwd.normalize();
  for (const sd of ['L', 'R']) {
    const s = sd === 'L' ? 1 : -1;
    const f = pose.feet && pose.feet[sd];
    if (f) { // same foot model as the player's `plants`: the heel lifts about the ball of the foot, 0.13 m ahead of the ankle
      const a = (f.yaw || 0) * D2R, dir = V(Math.sin(a), 0, Math.cos(a)), pitch = (f.pitch || 0) * D2R;
      const tgt = V(f.pos[0], (f.y || 0) + DIMS.ankleH, f.pos[1]).add(dir.clone().multiplyScalar(0.13 * (1 - Math.cos(pitch)))); tgt.y += 0.13 * Math.sin(pitch);
      const ratio = fig.ik('leg', sd, tgt, fwd.clone().multiplyScalar(0.6).add(dir).normalize());
      if (ratio > 0.992) warn.push(`leg ${sd} reach ${ratio.toFixed(3)}`);
      const an = j['ankle' + sd], z = dir.clone().multiplyScalar(Math.cos(pitch)).add(V(0, -Math.sin(pitch), 0)), x = V().crossVectors(V(0, 1, 0), z).normalize(), y = V().crossVectors(z, x);
      fig.setWorldBasis(an, x, y, z);
      raw['hip' + sd] = { e: euler('hip' + sd, 'ZXY', 0), mid: 0, s };
      joints['knee' + sd] = [r1(hinge('knee' + sd) * R2D), 0, 0]; joints['ankle' + sd] = [r1(-new THREE.Euler().setFromQuaternion(an.quaternion, 'XYZ').x * R2D), 0, 0];
    }
    const h = pose.hands && pose.hands[sd];
    if (h) {
      const sh = j['shoulder' + sd], el = j['elbow' + sd], wr = j['wrist' + sd];
      const ratio = fig.ik('arm', sd, V(h.wrist), V(h.pole).normalize());
      if (ratio > 0.997) warn.push(`arm ${sd} reach ${ratio.toFixed(3)}`);
      // the solver bends the elbow the opposite way round to the spec's "flex +": spin the upper arm half a turn about its length and mirror the bend
      const ex = new THREE.Euler().setFromQuaternion(el.quaternion, 'XYZ').x;
      if (ex > 0) { sh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)); el.quaternion.setFromAxisAngle(V(1, 0, 0), -ex); fig.root.updateMatrixWorld(true); }
      const p = V(h.palm).normalize(), f = V(h.fingers); f.sub(p.clone().multiplyScalar(f.dot(p))).normalize();
      const y = f.clone().negate(), x = V().crossVectors(y, p);
      fig.setWorldBasis(wr, x, y, p);
      raw['shoulder' + sd] = { e: euler('shoulder' + sd, 'ZXY', 0), mid: 0, s }; raw['wrist' + sd] = { e: euler('wrist' + sd, 'XYZ', 1), mid: 1, s };
      joints['elbow' + sd] = [r1(-hinge('elbow' + sd) * R2D), 0, 0];
      const reach = sh.getWorldPosition(V()).distanceTo(wr.getWorldPosition(V())); if (reach < 0.215) warn.push(`arm ${sd} folded flat: wrist ${reach.toFixed(2)} m from the shoulder`);
      const fore = wr.getWorldPosition(V()).sub(el.getWorldPosition(V())).normalize();
      const ext = Math.acos(Math.max(-1, Math.min(1, fore.dot(f)))) * R2D; if (ext > 92) warn.push(`wrist ${sd} bent ${ext.toFixed(0)} deg`);
    }
  }
  if (pose.look) {
    fig.lookAt(V(pose.look), 0.4);
    raw.neck = { e: euler('neck', 'XYZ', 1), mid: 1, s: 0 }; raw.head = { e: euler('head', 'XYZ', 1), mid: 1, s: 0 };
  }
  const key = { t: +pose.t.toFixed(3), root: pose.root.map(v => +v.toFixed(3)), yaw: pose.yaw || 0, joints }; RAW.set(key, raw);
  return { key, warn: warn.map(w => `t=${pose.t.toFixed(2)} ${w}`) };
}

/**
 * Turn the baked keys' raw rotations into spec angles. Every rotation has two Euler readings and whole turns are
 * free, so for each joint this picks the reading (the same one for every key, which keeps the motion continuous)
 * whose angles stay smallest, and warns if any still leaves the spec's -200..200 range.
 */
export function finishBake(keys) {
  const warn = [], names = new Set(); keys.forEach(k => Object.keys(RAW.get(k)).forEach(n => names.add(n)));
  for (const n of names) {
    const ks = keys.filter(k => RAW.get(k)[n]), { mid, s } = RAW.get(ks[0])[n];
    const read = alt => { const rows = ks.map(k => RAW.get(k)[n].e.map((v, i) => (alt ? (i === mid ? Math.PI - v : v + Math.PI) : v) * R2D));
      for (let i = 0; i < 3; i++) { const vs = rows.map(r => r[i]), shift = Math.round((Math.min(...vs) + Math.max(...vs)) / 720) * 360; rows.forEach(r => { r[i] -= shift; }); }
      return { rows, worst: Math.max(...rows.flat().map(Math.abs)) }; };
    const a = read(false), b = read(true), best = a.worst <= b.worst ? a : b;
    if (best.worst > 200) warn.push(`${n} reaches ${best.worst.toFixed(0)} deg: outside the spec range`);
    ks.forEach((k, i) => { const [x, y, z] = best.rows[i]; k.joints[n] = (s ? [-x, s * z, s * y] : [x, y, z]).map(r1); });
  }
  return warn;
}

/** World positions of the shoulders, hips and head for a pose's root and trunk alone (to place hands and feet relative to them). */
export function trunkPoints(pose) {
  const joints = {}; for (const n of ['pelvis', 'spine', 'chest']) joints[n] = (pose.trunk && pose.trunk[n]) || [0, 0, 0];
  fig.setFK({ root: [pose.root[0], pose.root[1] + LEG_FIX, pose.root[2]], yaw: pose.yaw || 0, joints });
  return { shoulderL: fig.worldPos('shoulderL').toArray(), shoulderR: fig.worldPos('shoulderR').toArray(), hipL: fig.worldPos('hipL').toArray(), hipR: fig.worldPos('hipR').toArray(), head: fig.j.head.localToWorld(V(0, 0.1, 0)).toArray() };
}

/** The real spec player on a bare scene, for measuring a finished spec exactly as the page will play it. */
export function playback(rawSpec) {
  const stage = { scene: new THREE.Scene(), setPresets() { }, shadowFocus() { } };
  const sc = new SpecScene(stage); sc.load(sanitizeSpec(rawSpec));
  const j = sc.fig.j, P = (o, l) => l ? o.localToWorld(V(l)) : o.getWorldPosition(V());
  return {
    scene: sc,
    at(t) {
      sc.update(t); sc.fig.root.updateMatrixWorld(true);
      const o = { ball: sc.ball ? sc.ball.position.clone() : null };
      for (const sd of ['L', 'R']) {
        o['wrist' + sd] = P(j['wrist' + sd]); o['palm' + sd] = P(j['wrist' + sd], [0, -HAND.mid, 0]); o['tip' + sd] = P(j['wrist' + sd], [0, -HAND.tip, 0]);
        o['elbow' + sd] = P(j['elbow' + sd]); o['shoulder' + sd] = P(j['shoulder' + sd]); o['hip' + sd] = P(j['hip' + sd]); o['knee' + sd] = P(j['knee' + sd]); o['ankle' + sd] = P(j['ankle' + sd]);
        o['toe' + sd] = P(j['ankle' + sd], [0, -DIMS.ankleH, 0.2]); o['heel' + sd] = P(j['ankle' + sd], [0, -DIMS.ankleH, -0.07]);
      }
      o.head = P(j.head, [0, 0.1, 0]); o.pelvis = P(j.torso);
      return o;
    }
  };
}
/** Interior angle at b (degrees) of the points a-b-c. */
export const angle = (a, b, c) => { const u = a.clone().sub(b).normalize(), v = c.clone().sub(b).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(v)))) * R2D; };
