// Golf swing from a video: find the key positions, measure the classic faults,
// compare with the ideal swing, and build the compact brief Claude explains.
//
// Input is the scene-frame track from lib/retarget.js toScene() (golf rig
// frame: +X toward the target, +Z toward the ball, +Y up; right-handed, a
// left-hander is mirrored first). A single camera only measures motion in its
// own image plane, so every metric says which axis it needs: face-on sees
// target-ward (X) and up (Y); down-the-line sees toward-the-ball (Z) and up.
// Metrics that need the unseen axis are still estimated from the 3D pose model
// but are labelled rough and never reported as faults.
import { THREE } from '../../lib/stage.js';
import { LM } from '../../lib/posevideo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R2D = 180 / Math.PI;
const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);

export const VIEWS = {
  face: { id: 'face', name: 'Face-on', camAz: 0, sees: 'side-to-side and up-down movement', blurb: 'Camera faces your chest, level with your hands.' },
  dtl: { id: 'dtl', name: 'Down the line', camAz: -90, sees: 'movement toward the ball and the swing plane', blurb: 'Camera behind your hands, pointing at the target.' },
};
export const VIDEO_SPEEDS = [[1, 'Real speed'], [4, 'Slow-mo ¼'], [8, 'Slow-mo ⅛']];
export const COMPARE_CLUBS = [['D', 'Driver'], ['7i', '7-iron'], ['PW', 'Wedge']];

// ---------- helpers on one frame of 33 points ----------
const hipC = P => mid(P[LM.hipL], P[LM.hipR]);
const shC = P => mid(P[LM.shoulderL], P[LM.shoulderR]);
const hands = P => mid(P[LM.wristL], P[LM.wristR]);
const head = P => mid(P[LM.earL], P[LM.earR]).lerp(P[LM.nose], 0.35);
function angleAt(a, b, c) { const u = V().subVectors(a, b).normalize(), w = V().subVectors(c, b).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(w)))) * R2D; }
/** forward bend of the spine from vertical, in the Y-Z plane (deg) */
function spineTilt(P) { const s = V().subVectors(shC(P), hipC(P)); return Math.atan2(s.z, s.y) * R2D; }
/** yaw of a left-right line, deg, 0 = square to the target line, + = turned toward the target (open) */
function lineYaw(a, b) { const d = V().subVectors(a, b); return Math.atan2(d.z, d.x) * R2D; }

// ---------- key positions ----------
/** frames: [{t, P}]. Returns times and frame indices of the key positions, or throws if no swing is found. */
export function detectPhases(frames) {
  const n = frames.length, T = frames.map(f => f.t);
  const H = frames.map(f => hands(f.P)), h = frames.map((f, i) => H[i].y - hipC(f.P).y);
  const dt = (T[n - 1] - T[0]) / (n - 1 || 1);
  const sp = H.map((p, i) => i === 0 || i === n - 1 ? 0 : H[i + 1].distanceTo(H[i - 1]) / (T[i + 1] - T[i - 1]));
  const idx = s => Math.max(1, Math.round(s / dt));
  const argmax = (a, lo, hi) => { let b = Math.max(0, lo); for (let i = Math.max(0, lo); i <= Math.min(n - 1, hi); i++) if (a[i] > a[b]) b = i; return b; };
  const argmin = (a, lo, hi) => { let b = Math.max(0, lo); for (let i = Math.max(0, lo); i <= Math.min(n - 1, hi); i++) if (a[i] < a[b]) b = i; return b; };
  const iv = argmax(sp, 1, n - 2); // fastest hands: the downswing
  if (sp[iv] < 2) throw new Error('No swing found: the hands never moved fast. Make sure the clip includes a full swing at real speed (or pick the right slow-motion setting).');
  // top: hands stop and reverse. They peak in height a little before that, so
  // take the slowest moment between the height peak and the downswing.
  const hTop = argmax(h, iv - idx(2.2), iv);
  const top = argmin(sp, hTop - idx(0.08), Math.max(hTop, iv - idx(0.12)));
  let impact = argmin(h, top + 1, Math.min(n - 1, iv + idx(0.25)));
  if (impact <= top) impact = Math.min(n - 1, top + idx(0.25));
  // takeaway: walk back from the top until the hands are low and still
  // takeaway: back from the top until the hands are low, then to the last frame
  // the hands were within about 1 cm of where they rested at address
  const hLow = h[impact] + 0.12;
  let rough = top;
  while (rough > 0 && (h[rough] > hLow || sp[rough] > 0.35)) rough--;
  const rest = H[Math.max(0, rough - idx(0.35))];
  let take = rough;
  while (take > 0 && H[take].distanceTo(rest) > 0.012) take--;
  const address = Math.max(0, take - idx(0.15));
  const finish = argmax(h, impact + idx(0.15), Math.min(n - 1, impact + idx(1.3)));
  // lead arm parallel (lead wrist level with lead shoulder): back and down
  const lw = i => frames[i].P[LM.wristL].y - frames[i].P[LM.shoulderL].y;
  let p3 = take; while (p3 < top && lw(p3) < 0) p3++;
  if (p3 >= top) p3 = Math.round((take + top) / 2);
  let p6 = top; while (p6 < impact && lw(p6) > 0) p6++;
  if (p6 >= impact) p6 = Math.round((top + impact) / 2);
  const I = { address, takeaway: take, p3, top, p6, impact, finish };
  const t = {}; for (const k in I) t[k] = T[I[k]];
  return { i: I, t, maxHandSpeed: sp[iv] };
}

/**
 * Is this clip a golf swing? Checked after detectPhases on the same frames, so
 * anything else (a person walking, dancing, waving, a clip with no full body)
 * is turned away before a 3D figure is built from it. Every test is about the
 * motion: a still, balanced address with the hands together and low, the hands
 * rising to about shoulder height or higher, then coming back down through
 * impact quickly, with the feet staying put. Thresholds are loose on purpose:
 * a poor golf swing must still pass, only a non-swing should fail.
 * view decides which axes are trusted for the grip test (the one the camera
 * looks along is the pose model's guess). Returns {ok, failed: [check ids],
 * checks: [{id, pass, value}]}.
 */
export function checkGolfSwing(frames, ph, { view = 'face' } = {}) {
  const I = ph.i, F = i => frames[i].P, T = ph.t;
  const A = F(I.address), Tp = F(I.top), Im = F(I.impact);
  const ank = P => mid(P[LM.ankleL], P[LM.ankleR]), knee = P => mid(P[LM.kneeL], P[LM.kneeR]);
  const seenX = view !== 'dtl', seenZ = view !== 'face';
  const grip = P => { const d = V().subVectors(P[LM.wristL], P[LM.wristR]); return Math.hypot(seenX ? d.x : 0, d.y, seenZ ? d.z : 0); };
  const flat = v => Math.hypot(v.x, v.z);
  const checks = [];
  const add = (id, value, pass) => checks.push({ id, value: Math.round(value * 100) / 100, pass: !!pass });
  // standing at address: ankles, knees, hips, shoulders stacked upward and the head above the hips
  // (the head sits close to shoulder height when bent over the ball, so it is not held to the shoulders)
  const up = [ank(A).y, knee(A).y, hipC(A).y, shC(A).y];
  const gap = Math.min(...up.slice(1).map((y, k) => y - up[k]), head(A).y - hipC(A).y);
  add('standing', gap, gap > 0.04);
  const lean = Math.acos(Math.min(1, V().subVectors(shC(A), hipC(A)).normalize().y)) * R2D;
  add('upright', lean, lean < 65);
  // the hands hold one club: wrists close together through the swing (median, so a few noisy frames do not count)
  const gs = []; for (let i = I.address; i <= I.impact; i++) gs.push(grip(F(i)));
  gs.sort((a, b) => a - b); const g = gs[gs.length >> 1] || 0;
  add('grip', g, g < 0.26);
  // address: hands hang low in front of the body, below the chest
  add('handsLow', shC(A).y - hands(A).y, shC(A).y - hands(A).y > 0.18);
  // top: hands up near or above the shoulders
  add('handsUp', hands(Tp).y - shC(Tp).y, hands(Tp).y - shC(Tp).y > -0.08);
  // impact: hands back down near where they started
  add('handsReturn', Math.abs(hands(Im).y - hands(A).y), Math.abs(hands(Im).y - hands(A).y) < 0.28 && shC(Im).y - hands(Im).y > 0.15);
  // feet stay planted from address to impact (not walking or jumping around)
  const drift = Math.max(flat(V().subVectors(F(I.impact)[LM.ankleL], A[LM.ankleL])), flat(V().subVectors(F(I.impact)[LM.ankleR], A[LM.ankleR])));
  add('feetPlanted', drift, drift < 0.3);
  // swing-like timing: backswing well under a few seconds, downswing quicker than the backswing
  const back = T.top - T.takeaway, down = T.impact - T.top;
  add('backswingTime', back, back > 0.35 && back < 2.5);
  add('downswingTime', down, down > 0.08 && down < 0.75 && down < back);
  const failed = checks.filter(c => !c.pass).map(c => c.id);
  return { ok: failed.length === 0, failed, checks };
}

export const KEY_POSITIONS = [
  { id: 'address', name: 'Address', short: 'Address' },
  { id: 'p3', name: 'Lead arm parallel', short: 'P3' },
  { id: 'top', name: 'Top', short: 'Top' },
  { id: 'p6', name: 'Lead arm parallel down', short: 'P6' },
  { id: 'impact', name: 'Impact', short: 'Impact' },
  { id: 'finish', name: 'Finish', short: 'Finish' },
];

// ---------- metrics ----------
// ideal: typical range for skilled players. Shoulder and hip turn ranges bracket
// the professional benchmarks in SOURCES [15] in data.js (peak upper-torso
// rotation 99 +/- 6 degrees, peak pelvis rotation 46 +/- 6); the 3:1 tempo is
// SOURCES [4]; the other ranges are our own estimates from common coaching checkpoints. needs: x (target line), z (toward the ball), y, 3d (any view, rough), time.
// fault: {low|high: {title, sev}}: what it means when the value is outside the range.
const DEFS = [
  { id: 'sway', name: 'Hip sway at the top', unit: 'cm', needs: 'x', at: 'top', ideal: [-6, 2], dir: '+ toward the target',
    fault: { low: { title: 'Sway off the ball', sev: 'major', margin: 3 }, high: { title: 'Hips drift toward the target in the backswing', sev: 'minor', margin: 3 } } },
  { id: 'headLat', name: 'Head move at the top', unit: 'cm', needs: 'x', at: 'top', ideal: [-18, 2], dir: '+ toward the target',
    fault: { high: { title: 'Reverse pivot: head moves toward the target', sev: 'major', margin: 2 } } },
  { id: 'tiltTop', name: 'Upper body vs hips at the top', unit: 'cm', needs: 'x', at: 'top', ideal: [-16, -1], dir: '+ shoulders ahead of the hips toward the target',
    fault: { high: { title: 'Reverse pivot: upper body leans toward the target at the top', sev: 'major', margin: 2 } } },
  { id: 'slide', name: 'Hip shift at impact', unit: 'cm', needs: 'x', at: 'impact', ideal: [2, 16], dir: '+ toward the target',
    fault: { low: { title: 'Hanging back at impact', sev: 'major', margin: 2 }, high: { title: 'Hips slide past the ball', sev: 'minor', margin: 4 } } },
  { id: 'earlyExt', name: 'Hips toward the ball at impact', unit: 'cm', needs: 'z', at: 'impact', ideal: [-6, 3], dir: '+ toward the ball',
    fault: { high: { title: 'Early extension: hips move toward the ball', sev: 'major', margin: 2 } } },
  { id: 'spineLoss', name: 'Forward bend lost by impact', unit: '°', needs: 'z', at: 'impact', ideal: [-5, 6], dir: '+ standing up',
    fault: { high: { title: 'Loses posture: stands up through impact', sev: 'major', margin: 3 } } },
  { id: 'ott', name: 'Hand path in transition', unit: 'cm', needs: 'z', at: 'p6', ideal: [-20, 2], dir: '+ outside the backswing path (toward the ball)',
    fault: { high: { title: 'Over the top: hands move out toward the ball from the top', sev: 'major', margin: 2 } } },
  { id: 'headY', name: 'Head height at impact', unit: 'cm', needs: 'y', at: 'impact', ideal: [-6, 8], dir: '+ higher than at address',
    fault: { low: { title: 'Head dips into the ball', sev: 'minor', margin: 2 }, high: { title: 'Head lifts before impact', sev: 'minor', margin: 2 } } },
  { id: 'leadArmTop', name: 'Lead elbow at the top', unit: '°', needs: '3d', at: 'top', ideal: [148, 180], dir: '180 = straight',
    fault: { low: { title: 'Lead arm collapses at the top', sev: 'minor', margin: 8 } } },
  { id: 'chicken', name: 'Lead elbow just after impact', unit: '°', needs: '3d', at: 'impact', ideal: [145, 180], dir: '180 = straight',
    fault: { low: { title: 'Chicken wing: lead elbow bends through the ball', sev: 'minor', margin: 10 } } },
  { id: 'trailKnee', name: 'Trail knee straightening by the top', unit: '°', needs: '3d', at: 'top', ideal: [-6, 14], dir: '+ straighter than at address',
    fault: { high: { title: 'Trail leg straightens in the backswing', sev: 'minor', margin: 6 } } },
  { id: 'shoulderTurn', name: 'Shoulder turn at the top', unit: '°', needs: 'turn', at: 'top', ideal: [80, 105], dir: 'from square at address' },
  { id: 'hipTurn', name: 'Hip turn at the top', unit: '°', needs: 'turn', at: 'top', ideal: [30, 55], dir: 'from square at address' },
  { id: 'tempo', name: 'Tempo (backswing : downswing)', unit: ': 1', needs: 'time', at: 'top', ideal: [2.3, 3.6], dir: "Tour average about 3 : 1",
    fault: { low: { title: 'Quick from the top: rushed transition', sev: 'minor', margin: 0.2 } } },
  { id: 'backswing', name: 'Backswing time', unit: 's', needs: 'time', at: 'top', ideal: [0.65, 1.0], dir: 'takeaway to top' },
];

/** All metrics for a track with known phases. view: 'face'|'dtl'|'ideal'. club: compare club id. */
export function measure(frames, ph, { view = 'face', club = '7i' } = {}) {
  const I = ph.i, F = i => frames[i].P;
  const A = F(I.address), Tp = F(I.top), Im = F(I.impact);
  const v = {};
  v.sway = (hipC(Tp).x - hipC(A).x) * 100;
  v.headLat = (head(Tp).x - head(A).x) * 100;
  v.tiltTop = (shC(Tp).x - hipC(Tp).x) * 100;
  v.slide = (hipC(Im).x - hipC(A).x) * 100;
  v.earlyExt = (hipC(Im).z - hipC(A).z) * 100;
  v.spineLoss = spineTilt(A) - spineTilt(Im);
  v.headY = (head(Im).y - head(A).y) * 100;
  v.leadArmTop = angleAt(Tp[LM.shoulderL], Tp[LM.elbowL], Tp[LM.wristL]);
  const after = F(Math.min(frames.length - 1, I.impact + Math.max(1, Math.round(0.07 / ((frames[1].t - frames[0].t) || 0.033)))));
  v.chicken = angleAt(after[LM.shoulderL], after[LM.elbowL], after[LM.wristL]);
  v.trailKnee = angleAt(Tp[LM.hipR], Tp[LM.kneeR], Tp[LM.ankleR]) - angleAt(A[LM.hipR], A[LM.kneeR], A[LM.ankleR]);
  v.shoulderTurn = Math.abs(lineYaw(Tp[LM.shoulderL], Tp[LM.shoulderR]) - lineYaw(A[LM.shoulderL], A[LM.shoulderR]));
  v.hipTurn = Math.abs(lineYaw(Tp[LM.hipL], Tp[LM.hipR]) - lineYaw(A[LM.hipL], A[LM.hipR]));
  v.backswing = ph.t.top - ph.t.takeaway;
  v.tempo = v.backswing / Math.max(1e-3, ph.t.impact - ph.t.top);
  // over the top: at the same hand height, downswing hands vs backswing hands, toward the ball (+Z)
  {
    const back = [], down = [];
    for (let i = I.takeaway; i <= I.top; i++) back.push(hands(F(i)));
    for (let i = I.top; i <= I.impact; i++) down.push(hands(F(i)));
    const y0 = hands(A).y + 0.2, y1 = hands(Tp).y - 0.12;
    const zAt = (path, y) => { for (let k = 1; k < path.length; k++) { const a = path[k - 1], b = path[k]; if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.z + (b.z - a.z) * (y - a.y) / (b.y - a.y); } return null; };
    const d = [];
    for (let s = 0; s <= 6; s++) { const y = y0 + (y1 - y0) * s / 6; const zb = zAt(back, y), zd = zAt(down, y); if (zb != null && zd != null) d.push(zd - zb); }
    v.ott = d.length ? d.reduce((a, b) => a + b, 0) / d.length * 100 : NaN;
  }
  const seen = view === 'face' ? { x: true, z: false } : view === 'dtl' ? { x: false, z: true } : { x: true, z: true };
  return DEFS.map(d => {
    let ideal = d.ideal;
    const value = v[d.id];
    const reliable = d.needs === 'x' ? seen.x : d.needs === 'z' ? seen.z : d.needs === 'y' || d.needs === 'time';
    const rough = d.needs === '3d' || d.needs === 'turn' || !reliable;
    let fault = null;
    if (isFinite(value) && d.fault && reliable) {
      if (d.fault.low && value < ideal[0] - d.fault.low.margin) fault = { ...d.fault.low, side: 'low' };
      if (d.fault.high && value > ideal[1] + d.fault.high.margin) fault = { ...d.fault.high, side: 'high' };
    }
    return { id: d.id, name: d.name, unit: d.unit, value: isFinite(value) ? value : null, ideal, dir: d.dir, at: d.at, needs: d.needs, reliable, rough, fault };
  });
}

export function fmtMetric(m, v = m.value) {
  if (v == null) return 'n/a';
  if (m.unit === ': 1') return `${v.toFixed(1)} : 1`;
  if (m.unit === 's') return `${v.toFixed(2)} s`;
  if (m.unit === '°') return `${Math.round(v)}°`;
  return `${v > 0.5 ? '+' : ''}${Math.round(v)} cm`;
}
export const fmtRange = m => m.unit === ': 1' ? `${m.ideal[0]} to ${m.ideal[1]} : 1` : m.unit === 's' ? `${m.ideal[0]} to ${m.ideal[1]} s` : `${m.ideal[0]} to ${m.ideal[1]}${m.unit === '°' ? '°' : ' cm'}`;

/** Numbers to show at one key position (yours vs ideal, both from the same formulas). */
export function poseNumbers(P, A) {
  return [
    ['Spine forward bend', `${Math.round(spineTilt(P))}°`],
    ['Shoulder turn', `${Math.round(Math.abs(lineYaw(P[LM.shoulderL], P[LM.shoulderR]) - lineYaw(A[LM.shoulderL], A[LM.shoulderR])))}°`],
    ['Hip turn', `${Math.round(Math.abs(lineYaw(P[LM.hipL], P[LM.hipR]) - lineYaw(A[LM.hipL], A[LM.hipR])))}°`],
    ['Lead elbow', `${Math.round(angleAt(P[LM.shoulderL], P[LM.elbowL], P[LM.wristL]))}°`],
    ['Trail knee', `${Math.round(angleAt(P[LM.hipR], P[LM.kneeR], P[LM.ankleR]))}°`],
    ['Hips moved', `${fmtCm((hipC(P).x - hipC(A).x) * 100)} to target · ${fmtCm((hipC(P).z - hipC(A).z) * 100)} to ball`],
    ['Head moved', `${fmtCm((head(P).x - head(A).x) * 100)} to target · ${fmtCm((head(P).y - head(A).y) * 100)} up`],
  ];
}
const fmtCm = v => `${v > 0.5 ? '+' : ''}${Math.round(v)} cm`;

// ---------- the ideal swing as the same 33 landmarks ----------
/** Sample the ideal Figure (already posed by `poseFn(t)`) into scene-frame landmark arrays. */
export function figureLandmarks(fig, toRig) {
  const W = n => fig.worldPos(n).applyMatrix4(toRig);
  const P = new Array(33);
  const hq = fig.j.head.getWorldQuaternion(new THREE.Quaternion());
  const rot = new THREE.Matrix4().extractRotation(toRig);
  const hd = fig.j.head.getWorldPosition(V());
  const at = off => hd.clone().add(off.applyQuaternion(hq)).applyMatrix4(toRig);
  P[LM.nose] = at(V(0, 0.085, 0.1)); P[LM.earL] = at(V(0.093, 0.095, 0)); P[LM.earR] = at(V(-0.093, 0.095, 0));
  for (const s of ['L', 'R']) {
    P[LM['shoulder' + s]] = W('shoulder' + s); P[LM['elbow' + s]] = W('elbow' + s); P[LM['wrist' + s]] = W('wrist' + s);
    P[LM['hip' + s]] = W('hip' + s); P[LM['knee' + s]] = W('knee' + s); P[LM['ankle' + s]] = W('ankle' + s);
    const wq = fig.j['wrist' + s].getWorldQuaternion(new THREE.Quaternion());
    const hand = fig.j['wrist' + s].getWorldPosition(V()).add(V(0, -0.09, 0).applyQuaternion(wq)).applyMatrix4(toRig);
    P[LM['index' + s]] = hand; P[LM['pinky' + s]] = hand.clone();
    const aq = fig.j['ankle' + s].getWorldQuaternion(new THREE.Quaternion());
    const an = fig.j['ankle' + s].getWorldPosition(V());
    P[LM['heel' + s]] = an.clone().add(V(0, -0.07, -0.06).applyQuaternion(aq)).applyMatrix4(toRig);
    P[LM['toe' + s]] = an.clone().add(V(0, -0.07, 0.19).applyQuaternion(aq)).applyMatrix4(toRig);
  }
  for (let i = 0; i < 33; i++) if (!P[i]) P[i] = P[LM.nose].clone();
  void rot;
  return P;
}

// ---------- Claude brief ----------
const r1 = x => Math.round(x * 10) / 10;
export function claudeBrief({ metrics, ideal, ph, keyFrames, view, club, lefty, speed, found, total }) {
  const v = VIEWS[view];
  return {
    camera: `${v.name} (${v.blurb}) This view measures ${v.sees}; numbers marked rough come from single-camera depth and are unreliable.`,
    golfer: lefty ? 'Left-handed (mirrored so it reads like a right-hander: lead = left)' : 'Right-handed (lead side = left)',
    compared_with: `Ideal ${club} swing`,
    video: `${found} of ${total} frames tracked${speed > 1 ? `, slow-motion corrected by ${speed}x` : ''}`,
    key_positions: KEY_POSITIONS.map(k => ({ id: k.id, t: r1(ph.t[k.id] - ph.t.address), ...keyFrames[k.id] })),
    metrics: metrics.map((m, i) => ({ id: m.id, name: m.name, you: m.value == null ? null : r1(m.value), ideal_swing: ideal[i].value == null ? null : r1(ideal[i].value), typical_range: m.ideal, unit: m.unit, sign: m.dir, reliability: m.reliable && !m.rough ? 'good' : 'rough', flagged: m.fault ? m.fault.title : null })),
  };
}
export function keyFrameNumbers(P, A) {
  return {
    spine_bend_deg: Math.round(spineTilt(P)),
    shoulder_turn_deg: Math.round(Math.abs(lineYaw(P[LM.shoulderL], P[LM.shoulderR]) - lineYaw(A[LM.shoulderL], A[LM.shoulderR]))),
    hip_turn_deg: Math.round(Math.abs(lineYaw(P[LM.hipL], P[LM.hipR]) - lineYaw(A[LM.hipL], A[LM.hipR]))),
    lead_elbow_deg: Math.round(angleAt(P[LM.shoulderL], P[LM.elbowL], P[LM.wristL])),
    trail_knee_deg: Math.round(angleAt(P[LM.hipR], P[LM.kneeR], P[LM.ankleR])),
    hips_from_address_cm: [Math.round((hipC(P).x - hipC(A).x) * 100), Math.round((hipC(P).y - hipC(A).y) * 100), Math.round((hipC(P).z - hipC(A).z) * 100)],
    head_from_address_cm: [Math.round((head(P).x - head(A).x) * 100), Math.round((head(P).y - head(A).y) * 100), Math.round((head(P).z - head(A).z) * 100)],
    hands_rel_hips_cm: [Math.round((hands(P).x - hipC(P).x) * 100), Math.round((hands(P).y - hipC(P).y) * 100), Math.round((hands(P).z - hipC(P).z) * 100)],
  };
}

export function claudePrompt(brief) {
  return `You are an experienced PGA golf instructor reviewing a student's swing. A pose model tracked the swing from a phone video and rebuilt it in 3D. You get the key positions and measurements, not the video. Coordinates are [toward target, up, toward ball] in cm; angles in degrees.

DATA:
${JSON.stringify(brief)}

Rules:
- Base every fault on the numbers. Prefer metrics with reliability "good"; you may mention a "rough" one only as a possibility, never as a main fault.
- Find the root cause: if one fault causes another (e.g. a sway leading to hanging back), lead with the cause.
- At most 3 faults, most important first. If the swing is solid, say so and give fewer.
- Plain words a weekend golfer understands. Say what it does to the ball (e.g. slice, fat, thin, pull).
- Never name or compare the student to a specific real golfer. Describe the motion itself.
- "moment" must be one of: address, p3, top, p6, impact, finish.

Reply with ONLY this JSON:
{"headline": "one sentence verdict", "faults": [{"title": "short name", "moment": "top", "metric": "metric id or null", "severity": "major|minor", "what": "what you can see at that moment, citing the number vs ideal", "why": "why it hurts the shot", "fix": "the feel or change to make", "drill": "one simple drill"}], "good": ["one or two things done well"], "camera_tip": "what filming from the other angle would reveal, one sentence"}`;
}

export function sanitizeReview(raw) {
  const s = (x, n = 400) => typeof x === 'string' ? x.slice(0, n) : '';
  const moments = KEY_POSITIONS.map(k => k.id);
  if (!raw || typeof raw !== 'object') throw Object.assign(new Error('bad review'), { code: 'invalid_json' });
  return {
    headline: s(raw.headline, 300),
    faults: (Array.isArray(raw.faults) ? raw.faults : []).slice(0, 3).map(f => ({ title: s(f.title, 80), moment: moments.includes(f.moment) ? f.moment : 'impact', metric: s(f.metric, 30) || null, severity: f.severity === 'minor' ? 'minor' : 'major', what: s(f.what), why: s(f.why), fix: s(f.fix), drill: s(f.drill) })).filter(f => f.title),
    good: (Array.isArray(raw.good) ? raw.good : []).slice(0, 3).map(g => s(g, 200)).filter(Boolean),
    camera_tip: s(raw.camera_tip, 300),
  };
}
