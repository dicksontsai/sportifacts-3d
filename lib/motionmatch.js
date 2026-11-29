// "Fix my motion" for any sim: line a tracked video up with a sim's model
// motion, decide whether the clip really shows that motion, and measure where
// the two differ. General for every sport: nothing here knows a sport's name.
// The sim supplies its model motion as sampled body landmarks and its named
// moments; everything else is worked out from those.
//
//   const ideal = buildIdeal(frames, moments, duration)   // frames: [{t, P: Vector3[33]}] from figureLandmarks()
//   const m = matchMotion(track, ideal, { mirror })       // track: cleanTrack(fixSwaps(raw)), t in real seconds
//   const gate = checkMotion(m, ideal, track)             // { ok, failed, checks }
//   const cmp = compare(m, ideal, { sides })              // rows per moment, biggest differences
//
// How the match works
// - The pose model's left/right slips are repaired first (fixSwaps).
// - Both motions become bone directions (upper arms, forearms, thighs, shins,
//   trunk, shoulder line, hip line) at 30 frames a second.
// - A time warp (subsequence DTW) finds the stretch of the clip that follows
//   the model's active stretch best, whatever the athlete's tempo.
// - A single camera does not say where it stood or which hand the athlete
//   uses, so both are solved: four starting camera sides and both hands are
//   tried, and the turn about the vertical is refined in closed form from the
//   matched frames. The best fit wins.
// - The clip is accepted only if the fitted motion is close in shape, moves
//   when the model moves, covers a believable tempo, and takes the same limbs
//   through a comparable range.
// All of it is a few hundred thousand multiplications, once per clip.
import { THREE } from './stage.js';
import { LM, LR_PAIRS } from './posevideo.js';
import { toScene } from './retarget.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HZ = 30;
// The clip's bone directions stay in the camera's own frame (x across the picture, y up, z along the lens) and
// the model is turned to face that camera. One camera measures x and y; z is the pose model's guess, so a
// difference along the lens counts for much less. With DEPTH = 1 the cost would be 1 - cosine of the angle between bones.
const DEPTH = 0.3;
const PEN = 0.04; // cost of a step where one motion waits for the other: keeps the time warp from wandering when poses barely change

// ---------- repairing the raw track ----------
const UPPER = LR_PAIRS.filter(([a]) => a < 23), LOWER = LR_PAIRS.filter(([a]) => a >= 23);
const ARM_KEY = [11, 12, 13, 14, 15, 16], LEG_KEY = [23, 24, 25, 26, 27, 28];
const SWAP_PRIOR = 0.04, SWAP_TWIST = 0.3;
/**
 * The pose model sometimes names left and right the wrong way round for a few
 * frames: a side-on body, crossing legs, an athlete turning away. On those
 * frames every left landmark jumps to where the right one was. This finds the
 * naming, frame by frame and for arms and legs separately, that makes the body
 * move the least from each frame to the next (a shortest path over the four
 * namings), leaning towards the pose model's own answer and against shoulders
 * that face the opposite way to the hips. Takes and returns a raw trackVideo()
 * track: run it before cleanTrack(), which would smear a swapped frame into
 * its neighbours.
 */
export function fixSwaps(track) {
  const F = track.frames.map(f => ({ ...f })), ix = []; F.forEach((f, i) => { if (f.world && f.img) ix.push(i); });
  if (ix.length < 2) return { ...track, frames: F, swapsFixed: 0 };
  const other = k => (k % 2 ? k + 1 : k - 1); // every left/right pair is (odd, odd + 1)
  const move = (A, B, key, cross) => { let s = 0; for (const k of key) { const a = A[cross ? other(k) : k], b = B[k]; s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); } return s; };
  // shoulders against hips, seen from above: -1 when the two lines point opposite ways
  const twist = W => { const sx = W[11][0] - W[12][0], sz = W[11][2] - W[12][2], hx = W[23][0] - W[24][0], hz = W[23][2] - W[24][2]; return (sx * hx + sz * hz) / (Math.hypot(sx, sz) * Math.hypot(hx, hz) || 1); };
  const own = s => { const W = F[ix[s.k]].world, arm = s.st & 1, leg = s.st >> 1; return SWAP_PRIOR * (arm + leg) + SWAP_TWIST * Math.max(0, -(arm ^ leg ? -1 : 1) * twist(W) - 0.2); };
  let cost = [0, 1, 2, 3].map(st => own({ k: 0, st })); const from = [];
  for (let k = 1; k < ix.length; k++) {
    const A = F[ix[k - 1]].world, B = F[ix[k]].world;
    const arm = [move(A, B, ARM_KEY, false), move(A, B, ARM_KEY, true)], leg = [move(A, B, LEG_KEY, false), move(A, B, LEG_KEY, true)];
    const next = [], back = [];
    for (let st = 0; st < 4; st++) {
      let best = Infinity, arg = 0;
      for (let pr = 0; pr < 4; pr++) { const c = cost[pr] + arm[(st ^ pr) & 1] + leg[((st ^ pr) >> 1) & 1]; if (c < best) { best = c; arg = pr; } }
      next[st] = best + own({ k, st }); back[st] = arg;
    }
    cost = next; from[k] = back;
  }
  let st = cost.indexOf(Math.min(...cost)), fixed = 0;
  for (let k = ix.length - 1; k >= 0; k--) {
    const f = F[ix[k]];
    if (st & 1) { f.world = swapped(f.world, UPPER); f.img = swapped(f.img, UPPER); fixed++; }
    if (st & 2) { f.world = swapped(f.world, LOWER); f.img = swapped(f.img, LOWER); fixed++; }
    if (k) st = from[k][st];
  }
  return { ...track, frames: F, swapsFixed: fixed };
}
function swapped(lm, pairs) { const o = lm.slice(); for (const [a, b] of pairs) { o[a] = lm[b]; o[b] = lm[a]; } return o; }

// ---------- the model motion as the same 33 landmarks the pose tracker gives ----------
/** Landmarks of a posed Figure in world space (only the points the matcher and the retargeter read are real). */
export function figureLandmarks(fig) {
  const W = n => fig.worldPos(n);
  const P = new Array(33);
  const hq = fig.j.head.getWorldQuaternion(new THREE.Quaternion()), hd = fig.j.head.getWorldPosition(V());
  const at = off => hd.clone().add(off.applyQuaternion(hq));
  P[LM.nose] = at(V(0, 0.085, 0.1)); P[LM.earL] = at(V(0.093, 0.095, 0)); P[LM.earR] = at(V(-0.093, 0.095, 0));
  for (const s of ['L', 'R']) {
    P[LM['shoulder' + s]] = W('shoulder' + s); P[LM['elbow' + s]] = W('elbow' + s); P[LM['wrist' + s]] = W('wrist' + s);
    P[LM['hip' + s]] = W('hip' + s); P[LM['knee' + s]] = W('knee' + s); P[LM['ankle' + s]] = W('ankle' + s);
    const wq = fig.j['wrist' + s].getWorldQuaternion(new THREE.Quaternion());
    const hand = W('wrist' + s).add(V(0, -0.09, 0).applyQuaternion(wq));
    P[LM['index' + s]] = hand; P[LM['pinky' + s]] = hand.clone();
    const aq = fig.j['ankle' + s].getWorldQuaternion(new THREE.Quaternion()), an = W('ankle' + s);
    P[LM['heel' + s]] = an.clone().add(V(0, -0.07, -0.06).applyQuaternion(aq));
    P[LM['toe' + s]] = an.clone().add(V(0, -0.07, 0.19).applyQuaternion(aq));
  }
  for (let i = 0; i < 33; i++) if (!P[i]) P[i] = P[LM.nose].clone();
  return P;
}

// ---------- bone directions ----------
const hipC = P => mid(P[LM.hipL], P[LM.hipR]), shC = P => mid(P[LM.shoulderL], P[LM.shoulderR]);
const BONES = [
  ['upperL', P => [P[LM.shoulderL], P[LM.elbowL]]], ['foreL', P => [P[LM.elbowL], P[LM.wristL]]],
  ['upperR', P => [P[LM.shoulderR], P[LM.elbowR]]], ['foreR', P => [P[LM.elbowR], P[LM.wristR]]],
  ['thighL', P => [P[LM.hipL], P[LM.kneeL]]], ['shinL', P => [P[LM.kneeL], P[LM.ankleL]]],
  ['thighR', P => [P[LM.hipR], P[LM.kneeR]]], ['shinR', P => [P[LM.kneeR], P[LM.ankleR]]],
  ['trunk', P => [hipC(P), shC(P)]], ['shoulders', P => [P[LM.shoulderR], P[LM.shoulderL]]], ['hips', P => [P[LM.hipR], P[LM.hipL]]],
];
const NB = BONES.length;
// the landmarks behind each bone: a bone is only as well seen as its worst-seen end
const BONE_LM = [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [11, 12, 23, 24], [11, 12], [23, 24]];
/** The pose tracker's own confidence (0 to 1) that each landmark is in view, per frame, after any mirroring. */
function visOf(track, mirror) {
  return track.frames.map(f => { const v = f.world.map(p => p[3] == null ? 1 : p[3]); if (mirror) for (const [a, b] of LR_PAIRS) { const t = v[a]; v[a] = v[b]; v[b] = t; } return v; });
}
// the hip and shoulder lines point along the lens when the camera is side-on, where one camera sees least: they count for less
const BASE_W = [1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 0.4];
function dirs(P) {
  const out = new Float32Array(NB * 3);
  BONES.forEach(([, f], b) => { const [a, c] = f(P), d = V().subVectors(c, a); const l = d.length() || 1; out[b * 3] = d.x / l; out[b * 3 + 1] = d.y / l; out[b * 3 + 2] = d.z / l; });
  return out;
}
function rotY(d, th) {
  const c = Math.cos(th), s = Math.sin(th), o = new Float32Array(d.length);
  for (let k = 0; k < d.length; k += 3) { o[k] = d[k] * c + d[k + 2] * s; o[k + 1] = d[k + 1]; o[k + 2] = -d[k] * s + d[k + 2] * c; }
  return o;
}
const dot3 = (a, b, k) => a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2];
const ang = c => Math.acos(clamp(c, -1, 1)) * R2D;

/** Landmark frames at a steady rate, by linear interpolation. frames: [{t, P}] sorted by t. */
export function resample(frames, hz = HZ, t0 = frames[0].t, t1 = frames[frames.length - 1].t) {
  const out = []; let k = 0;
  const n = Math.max(1, Math.round((t1 - t0) * hz));
  for (let i = 0; i <= n; i++) {
    const t = t0 + i / hz;
    while (k < frames.length - 2 && frames[k + 1].t < t) k++;
    const a = frames[k], b = frames[Math.min(frames.length - 1, k + 1)], f = clamp((t - a.t) / ((b.t - a.t) || 1), 0, 1);
    out.push({ t, P: a.P.map((p, j) => p.clone().lerp(b.P[j], f)) });
  }
  return out;
}

// ---------- the model motion, prepared once per sim ----------
/**
 * frames: the model motion sampled over its whole duration, [{t, P}] in world
 * space. moments: [{t, name, note}]. Finds the active stretch (where the body
 * actually moves), keeps the moments inside it and weighs each bone by how much
 * the motion uses it. `core: [t0, t1]` overrides the active stretch.
 */
export function buildIdeal(frames, moments, duration, { core } = {}) {
  const all = resample(frames, HZ, 0, duration), D = all.map(f => dirs(f.P));
  // body speed: bone directions turning, degrees per second, summed
  const sp = D.map((d, i) => { if (!i) return 0; let s = 0; for (let b = 0; b < NB; b++) s += ang(dot3(d, D[i - 1], b * 3)) * BASE_W[b]; return s * HZ; });
  const sm = sp.map((_, i) => { let s = 0, n = 0; for (let k = -2; k <= 2; k++) if (sp[i + k] != null) { s += sp[i + k]; n++; } return s / n; });
  const peak = Math.max(...sm, 1e-6);
  let i0 = sm.findIndex(v => v > 0.1 * peak), i1 = sm.length - 1 - [...sm].reverse().findIndex(v => v > 0.1 * peak);
  if (i0 < 0) { i0 = 0; i1 = sm.length - 1; }
  let t0 = Math.max(0, all[i0].t - 0.3), t1 = Math.min(duration, all[i1].t + 0.25);
  if (core) { t0 = clamp(core[0], 0, duration); t1 = clamp(core[1], t0 + 0.2, duration); }
  if (t1 - t0 < 0.4) { t0 = 0; t1 = duration; }
  const seq = all.filter(f => f.t >= t0 - 1e-6 && f.t <= t1 + 1e-6), F = seq.map(f => dirs(f.P));
  // weights: every bone counts, the ones the motion swings through a big arc count up to three times as much
  const range = new Array(NB).fill(0);
  for (let b = 0; b < NB; b++) for (const d of F) range[b] = Math.max(range[b], ang(dot3(d, F[0], b * 3)));
  const top = Math.max(...range, 1), w = BASE_W.map((x, b) => x * (0.5 + 1.5 * range[b] / top));
  let ms = (moments || []).filter(m => m.t >= t0 - 0.02 && m.t <= t1 + 0.02).map((m, n) => ({ ...m, n }));
  if (ms.length < 2) ms = [{ t: t0, name: 'Start', note: '' }, { t: (t0 + t1) / 2, name: 'Midway', note: '' }, { t: t1, name: 'Finish', note: '' }].map((m, n) => ({ ...m, n }));
  return { frames: seq, F, w, range, t0, t1, duration, moments: ms, all, src: frames };
}

// ---------- time warp ----------
/**
 * Subsequence DTW: the whole model sequence I against the best-fitting stretch
 * of the clip U (in the camera's frame; I already turned to face that camera).
 * Returns the mean cost per step, the path [[i, j]] and the clip stretch [j0, j1].
 */
function warp(U, I, w, Vb, pen = PEN) {
  const n = U.length, m = I.length;
  const C = new Float32Array(n * m), D = new Float32Array(n * m), S = new Uint8Array(n * m);
  for (let j = 0; j < n; j++) {
    const u = U[j], v = Vb[j]; let ws = 0; for (let b = 0; b < NB; b++) ws += w[b] * v[b];
    for (let i = 0; i < m; i++) {
      let c = 0; const a = I[i];
      for (let k = 0, b = 0; b < NB; b++, k += 3) { const dx = a[k] - u[k], dy = a[k + 1] - u[k + 1], dz = a[k + 2] - u[k + 2]; c += w[b] * v[b] * (dx * dx + dy * dy + DEPTH * dz * dz); }
      C[i * n + j] = 0.5 * c / ws;
    }
  }
  for (let j = 0; j < n; j++) D[j] = C[j];
  for (let i = 1; i < m; i++) for (let j = 0; j < n; j++) {
    // model moves on, clip waits: never twice running, so the clip can be at most twice as fast as the model. Without
    // this a clip of some other motion fits by standing still while the model sweeps past it.
    let best = S[(i - 1) * n + j] === 1 ? Infinity : D[(i - 1) * n + j] + pen, s = 1;
    if (j > 0) {
      const d = D[(i - 1) * n + j - 1]; if (d <= best) { best = d; s = 0; } // both move
      const l = D[i * n + j - 1] + pen; if (l < best) { best = l; s = 2; } // clip moves on, model waits
    }
    D[i * n + j] = best + C[i * n + j]; S[i * n + j] = s;
  }
  // the clip may end anywhere: take the cheapest finish
  let j1 = 0, bestEnd = Infinity;
  for (let j = 0; j < n; j++) { const v = D[(m - 1) * n + j]; if (v < bestEnd) { bestEnd = v; j1 = j; } }
  const path = []; let i = m - 1, j = j1, sum = 0;
  while (true) { path.push([i, j]); sum += C[i * n + j]; if (i === 0) break; const s = S[i * n + j]; if (s === 0) { i--; j--; } else if (s === 1) i--; else j--; }
  path.reverse();
  return { cost: sum / path.length, path, j0: path[0][1], j1 };
}
/** The turn about the vertical that best lays the clip's bones on the model's, over a matched path (closed form). */
function bestYaw(Ub, I, w, path) {
  let sn = 0, cs = 0;
  for (const [i, j] of path) for (let b = 0; b < NB; b++) {
    const k = b * 3, ux = Ub[j][k], uz = Ub[j][k + 2], vx = I[i][k], vz = I[i][k + 2];
    sn += w[b] * (uz * vx - ux * vz); cs += w[b] * (ux * vx + uz * vz);
  }
  return Math.atan2(sn, cs);
}

/**
 * Fit a tracked clip to the model motion.
 * track: cleanTrack() output with t in real seconds. opts.mirror: true / false to
 * fix the hand, anything else to let the fit decide.
 * Returns { cost, angle (mean bone error, deg), mirror, yaw (rad), camAz (deg, where
 * the camera stood around the athlete at the start: 0 in front, 90 on their left),
 * frames: the clip as [{t, P}] turned and placed in the model's world, t0/t1 (clip
 * times of the matched stretch), times: clip time of each model moment, lift(t) }.
 */
export function matchMotion(track, ideal, opts = {}) {
  let best = null;
  const mirrors = opts.mirror === true || opts.mirror === false ? [opts.mirror] : [false, true];
  for (const mirror of mirrors) {
    const scene = toScene(track, { camAz: 0, mirror });
    const R = resample(scene.frames, HZ), Ub = R.map(f => dirs(f.P)), vis = visOf(track, mirror);
    // a limb hidden behind the body is the pose model's guess: it counts for less, frame by frame
    let near = 0; const Vb = R.map(f => { while (near < scene.frames.length - 1 && Math.abs(scene.frames[near + 1].t - f.t) <= Math.abs(scene.frames[near].t - f.t)) near++; const v = vis[near]; return BONE_LM.map(ix => Math.max(0.15, Math.min(...ix.map(i => v[i])))); });
    for (const start of [0, 90, 180, 270]) {
      let th = start * D2R, r = null;
      for (let it = 0; it < 3; it++) { r = warp(Ub, ideal.F.map(d => rotY(d, -th)), ideal.w, Vb); th = bestYaw(Ub, ideal.F, ideal.w, r.path); }
      r = warp(Ub, ideal.F.map(d => rotY(d, -th)), ideal.w, Vb);
      // a mirrored fit has to be clearly better to be believed: most clips are the same hand as the model
      const score = r.cost * (mirror && mirrors.length > 1 ? 1.06 : 1);
      if (!best || score < best.score) best = { score, cost: r.cost, path: r.path, mirror, yaw: th, scene, R, Ub, vis };
    }
  }
  const { path, yaw, scene, R } = best;
  const tOf = j => R[j].t, j0 = path[0][1], j1 = path[path.length - 1][1];
  // clip time of each model moment: the middle of the clip frames matched to that model frame
  const at = t => { const i = clamp(Math.round((t - ideal.t0) * HZ), 0, ideal.F.length - 1); const js = path.filter(p => p[0] === i).map(p => p[1]); return tOf(js[js.length >> 1]); };
  const times = ideal.moments.map(m => at(m.t));
  for (let k = 1; k < times.length; k++) if (times[k] <= times[k - 1]) times[k] = times[k - 1] + 1e-3;
  // the clip in the model's world: turned by the solved yaw, hips over the model's hips at the start of the matched stretch
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);
  const turned = scene.frames.map(f => ({ t: f.t, P: f.P.map(p => p.clone().applyQuaternion(q)) }));
  const u0 = hipC(resample(turned, HZ, tOf(j0), tOf(j0) + 1 / HZ)[0].P), i0 = hipC(ideal.frames[0].P);
  const shift = V(i0.x - u0.x, 0, i0.z - u0.z);
  turned.forEach(f => f.P.forEach(p => p.add(shift)));
  // leaving the ground: the lowest foot point against where it rests when standing
  const low = turned.map(f => Math.min(f.P[LM.toeL].y, f.P[LM.toeR].y, f.P[LM.heelL].y, f.P[LM.heelR].y));
  const sorted = [...low].sort((a, b) => a - b), floor = sorted[Math.floor(sorted.length * 0.25)];
  const air = low.map(y => Math.max(0, y - floor - 0.04));
  const airS = air.map((_, i) => { let s = 0, n = 0; for (let k = -1; k <= 1; k++) if (air[i + k] != null) { s += air[i + k]; n++; } return s / n; });
  const lift = t => { const F = turned; if (t <= F[0].t) return airS[0]; if (t >= F[F.length - 1].t) return airS[F.length - 1]; let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (F[md].t <= t) lo = md; else hi = md; } const f = (t - F[lo].t) / ((F[hi].t - F[lo].t) || 1); return airS[lo] + (airS[hi] - airS[lo]) * f; };
  // range of motion against the model's, bone by bone, over the matched stretch (largest swing away from the starting direction)
  const Ur = best.Ub.slice(j0, j1 + 1).map(d => rotY(d, yaw)); let ru = 0, ri = 0;
  for (let b = 0; b < NB; b++) { let mx = 0; for (const d of Ur) mx = Math.max(mx, ang(dot3(d, Ur[0], b * 3))); ru += ideal.w[b] * Math.min(mx, ideal.range[b] * 1.5); ri += ideal.w[b] * ideal.range[b]; }
  // does the clip move the way the model moves? Each bone's swing about its own average direction, clip against
  // model along the matched frames: 1 when they rise and fall together, near 0 when the clip only holds a similar pose
  let suv = 0, suu = 0, svv = 0; {
    const Im = ideal.F.map(d => rotY(d, -yaw)), mu = new Float64Array(NB * 3), mv = new Float64Array(NB * 3);
    for (const [i, j] of path) for (let k = 0; k < NB * 3; k++) { mu[k] += best.Ub[j][k] / path.length; mv[k] += Im[i][k] / path.length; }
    for (const [i, j] of path) for (let b = 0, k = 0; b < NB; b++, k += 3) for (let c = 0; c < 3; c++) {
      const g = ideal.w[b] * (c === 2 ? DEPTH : 1), u = best.Ub[j][k + c] - mu[k + c], v = Im[i][k + c] - mv[k + c];
      suv += g * u * v; suu += g * u * u; svv += g * v * v;
    }
  }
  const follow = suv / (Math.sqrt(suu * svv) || 1);
  // where the camera stood, as the athlete sees it at the start of the motion
  const lens = V(0, 0, 1).applyQuaternion(q), P0 = ideal.frames[0].P;
  const left = V().subVectors(P0[LM.hipL], P0[LM.hipR]).add(V().subVectors(P0[LM.shoulderL], P0[LM.shoulderR])); left.y = 0; left.normalize();
  const fwd = V().crossVectors(left, V(0, 1, 0)); // faces: left x up
  const camAz = Math.atan2(lens.dot(left), lens.dot(fwd)) * R2D;
  const visAt = t => { let k = 0; for (let i = 1; i < turned.length; i++) if (Math.abs(turned[i].t - t) < Math.abs(turned[k].t - t)) k = i; return best.vis[k]; };
  return {
    cost: best.cost, angle: ang(1 - best.cost), mirror: best.mirror, yaw, camAz, frames: turned, lens, visAt,
    t0: tOf(j0), t1: tOf(j1), times, lift, follow, rangeRatio: ri ? ru / ri : 1, found: track.found, total: track.frames.length,
  };
}

/** Which side of the athlete the camera was on, in words. */
export function cameraSide(camAz, mirror) {
  const a = ((camAz % 360) + 540) % 360 - 180; // -180..180, 0 = in front, + = the athlete's left
  const side = s => (mirror ? (s === 'left' ? 'right' : 'left') : s); // a mirrored athlete's own left is the model's right
  if (Math.abs(a) < 35) return 'from the front';
  if (Math.abs(a) > 145) return 'from behind';
  const front = Math.abs(a) < 65 ? 'front-' : Math.abs(a) > 115 ? 'back-' : '';
  return `from your ${front}${side(a > 0 ? 'left' : 'right')}${front ? '' : ' side'}`;
}

/**
 * Is this clip the motion the sim shows? Loose on purpose: a poor attempt must
 * pass, only a different motion (or no motion) should fail. Four things have to
 * hold: the fitted poses are close (shape, mean bone error in degrees), the
 * limbs rise and fall when the model's do (follow, 1 = together), they travel a
 * comparable range, and the tempo is believable. On rendered test clips a
 * genuine attempt reads shape 14-29, follow 0.72-0.94, range 0.73-1.07; other
 * motions read shape 32-57 and follow under 0.68. Kindred motions overlap a
 * little (a slow overhead serve against an overhead spike), so the looser the
 * poses, the more clearly the movement has to keep step.
 */
export function checkMotion(m, ideal, limits = {}) {
  const L = { angle: 38, close: 30, tempo: [0.3, 3.5], range: 0.55, follow: 0.6, followFar: 0.7, person: 0.7, ...limits };
  const checks = [], add = (id, value, pass) => checks.push({ id, value: Math.round(value * 100) / 100, pass: !!pass });
  if (m.found != null) add('person', m.found / m.total, m.found >= L.person * m.total);
  add('shape', m.angle, m.angle <= L.angle);
  const tempo = (m.t1 - m.t0) / (ideal.t1 - ideal.t0);
  add('tempo', tempo, tempo >= L.tempo[0] && tempo <= L.tempo[1]);
  add('range', m.rangeRatio, m.rangeRatio >= L.range);
  add('follow', m.follow, m.follow >= (m.angle <= L.close ? L.follow : L.followFar)); // poses further off have to move more clearly in step
  const failed = checks.filter(c => !c.pass).map(c => c.id);
  return { ok: !failed.length, failed, checks };
}

// ---------- measures: the same formulas for the clip and the model ----------
/** How much of a body segment lies in the picture (1 = square to the lens, 0 = pointing straight at it). */
const seen = (a, b, lens) => { const d = V().subVectors(b, a); const l = d.length(); if (l < 1e-6) return 0; const c = d.dot(lens) / l; return Math.sqrt(Math.max(0, 1 - c * c)); };
const angleAt = (a, b, c) => { const u = V().subVectors(a, b).normalize(), w = V().subVectors(c, b).normalize(); return ang(u.dot(w)); };
const side = (name, part) => ({ name, part });
// tol: how far from the model counts as a difference worth showing. words: [more, less].
const DEFS = [];
for (const s of ['R', 'L']) {
  const o = s === 'L' ? 0 : 1, sh = 11 + o, el = 13 + o, wr = 15 + o, hp = 23 + o, kn = 25 + o, an = 27 + o;
  DEFS.push({ lm: [sh, el, wr], id: 'elbow' + s, ...side('elbow bend', 'arm'), s, unit: '°', tol: 25, words: ['more bent', 'straighter'], f: P => 180 - angleAt(P[LM['shoulder' + s]], P[LM['elbow' + s]], P[LM['wrist' + s]]), segs: P => [[P[LM['shoulder' + s]], P[LM['elbow' + s]]], [P[LM['elbow' + s]], P[LM['wrist' + s]]]] });
  DEFS.push({ lm: [sh, el], id: 'raise' + s, ...side('arm raise', 'arm'), s, unit: '°', tol: 25, words: ['raised higher', 'lower'], dir: '0 = hanging, 180 = straight up', f: P => angleAt(P[LM['elbow' + s]], P[LM['shoulder' + s]], P[LM['shoulder' + s]].clone().add(hipC(P)).sub(shC(P))), segs: P => [[P[LM['shoulder' + s]], P[LM['elbow' + s]]], [hipC(P), shC(P)]] });
  DEFS.push({ lm: [sh, wr], id: 'hand' + s, ...side('hand height', 'arm'), s, unit: 'cm', tol: 15, good: true, words: ['higher', 'lower'], dir: 'above the shoulder +', f: P => (P[LM['wrist' + s]].y - P[LM['shoulder' + s]].y) * 100 });
  DEFS.push({ lm: [hp, kn, an], id: 'knee' + s, ...side('knee bend', 'leg'), s, unit: '°', tol: 22, words: ['more bent', 'straighter'], f: P => 180 - angleAt(P[LM['hip' + s]], P[LM['knee' + s]], P[LM['ankle' + s]]), segs: P => [[P[LM['hip' + s]], P[LM['knee' + s]]], [P[LM['knee' + s]], P[LM['ankle' + s]]]] });
  DEFS.push({ lm: [hp, kn], id: 'hip' + s, ...side('hip bend', 'leg'), s, unit: '°', tol: 25, words: ['more bent at the hip', 'straighter at the hip'], f: P => 180 - angleAt(P[LM['knee' + s]], P[LM['hip' + s]], P[LM['hip' + s]].clone().add(shC(P)).sub(hipC(P))), segs: P => [[P[LM['hip' + s]], P[LM['knee' + s]]], [hipC(P), shC(P)]] });
}
DEFS.push({ id: 'lean', name: 'Trunk lean from upright', unit: '°', tol: 15, words: ['leaning further', 'more upright'], f: P => ang(V().subVectors(shC(P), hipC(P)).normalize().y), segs: P => [[hipC(P), shC(P)], [hipC(P), hipC(P).add(V(0, 1, 0))]] });
DEFS.push({ id: 'hipsY', name: 'Hip height against the start', unit: 'cm', tol: 12, good: true, words: ['higher', 'lower'], dir: 'higher +', f: (P, P0) => (hipC(P).y - hipC(P0).y) * 100 });
DEFS.push({ lm: [27, 28], id: 'stance', name: 'Feet apart', unit: 'cm', tol: 22, words: ['wider', 'narrower'], f: P => P[LM.ankleL].distanceTo(P[LM.ankleR]) * 100, segs: P => [[P[LM.ankleL], P[LM.ankleR]]] });
DEFS.push({ id: 'turn', name: 'Shoulders turned against the hips', unit: '°', tol: 30, rough: true, dir: 'toward the own left +', f: P => {
  const a = V().subVectors(P[LM.shoulderL], P[LM.shoulderR]), b = V().subVectors(P[LM.hipL], P[LM.hipR]);
  let d = (Math.atan2(-a.z, a.x) - Math.atan2(-b.z, b.x)) * R2D; while (d > 180) d -= 360; while (d < -180) d += 360; return d;
} });

/**
 * Names for the two sides. sides: optional { arm: { R: 'Hitting', L: 'Tossing' }, leg: { R: 'Back', L: 'Front' } }
 * (the model's sides). Without it the athlete's own left and right are used, so a mirrored clip swaps them back.
 */
function labelFor(d, sides, mirror) {
  if (!d.s) return d.name;
  const role = sides && sides[d.part] && sides[d.part][d.s];
  const own = (d.s === 'R') !== !!mirror ? 'Right' : 'Left';
  return `${role || own} ${d.name}`;
}
const CONFIDENT = 0.7; // below this the pose tracker is guessing a landmark (usually a limb behind the body)
const VISIBLE = 0.55; // a segment more than about 55 degrees out of the picture plane is too foreshortened to trust
const BEND_SEEN = 0.5; // an angle between two segments that opens mostly towards or away from the lens is a guess too
/** How squarely the camera sees the angle between two segments: 1 when it opens across the picture, 0 when it opens along the lens. */
const bendSeen = (segs, lens) => {
  if (segs.length !== 2) return 1;
  const n = V().subVectors(segs[0][1], segs[0][0]).normalize().cross(V().subVectors(segs[1][1], segs[1][0]).normalize()), l = n.length();
  return l < 0.26 ? 1 : Math.abs(n.dot(lens)) / l; // under 15 degrees apart there is no bend to misjudge
};
const landmarksAt = (frames, t) => resample(frames, HZ, t, t + 1 / HZ)[0].P;
/** "at release", and "at the plate" rather than "at at the plate" for a moment whose name already starts that way. */
export const atMoment = name => { const n = String(name).toLowerCase(); return /^(at|in|on) /.test(n) ? n : 'at ' + n; };
export const fmt = (unit, v) => v == null || !isFinite(v) ? 'n/a' : unit === 'cm' ? `${v > 0.5 ? '+' : ''}${Math.round(v)} cm` : unit === 's' ? `${v.toFixed(2)} s` : `${Math.round(v)}°`;

/**
 * Measure the clip and the model at every moment and rank the differences.
 * Returns { measures: [{id, name, unit, tol, rough, good, dir}], moments: [{n, name, note, t (clip), tModel,
 * rows: [{id, you, model, diff, hidden (not measurable from this camera at this moment), over}]}], diffs: [{measure, name, moment, you, model, diff, severity, title, line}],
 * timing: [{name, you, model}] }
 */
export function compare(m, ideal, { sides } = {}) {
  const measures = DEFS.map(d => ({ id: d.id, name: labelFor(d, sides, m.mirror), unit: d.unit, tol: d.tol, rough: !!d.rough, good: !!d.good, dir: d.dir || '' }));
  const U0 = landmarksAt(m.frames, m.t0), I0 = ideal.frames[0].P;
  const moments = ideal.moments.map((mo, k) => {
    const U = landmarksAt(m.frames, m.times[k]), I = landmarksAt(ideal.src, mo.t), uv = m.visAt(m.times[k]);
    const Ia = landmarksAt(ideal.src, Math.max(0, mo.t - 0.04)), Ib = landmarksAt(ideal.src, Math.min(ideal.duration, mo.t + 0.04));
    const rows = DEFS.map(d => {
      const you = d.f(U, U0), model = d.f(I, I0), diff = you - model;
      // a measure is only as good as the camera's view of the body parts behind it, in the clip and in the model's pose
      const vis = d.segs ? Math.min(...d.segs(U).map(s => seen(s[0], s[1], m.lens)), ...d.segs(I).map(s => seen(s[0], s[1], m.lens))) : 1;
      const conf = d.lm ? Math.min(...d.lm.map(i => uv[i])) : 1; // the tracker's own confidence in the landmarks behind this measure
      const bend = d.segs ? Math.min(bendSeen(d.segs(U), m.lens), bendSeen(d.segs(I), m.lens)) : 1;
      const hidden = !!d.rough || vis < VISIBLE || bend < BEND_SEEN || conf < CONFIDENT;
      // where the model itself is changing fast, a frame's difference in timing moves the number a lot: allow for it
      const swing = Math.max(Math.abs(d.f(Ia, I0) - model), Math.abs(d.f(Ib, I0) - model));
      return { id: d.id, you, model, diff, hidden, over: hidden ? 0 : Math.abs(diff) / (d.tol + swing) };
    });
    return { n: k, name: mo.name, note: mo.note || '', t: m.times[k], tModel: mo.t, rows };
  });
  // how much the model itself uses each measure: a joint the motion drives matters more than one it leaves alone
  const use = DEFS.map((d, j) => { const vs = moments.map(x => x.rows[j].model); return clamp((Math.max(...vs) - Math.min(...vs)) / d.tol, 0, 2); });
  const cand = [];
  DEFS.forEach((d, j) => {
    let top = null; for (const mo of moments) { const r = mo.rows[j]; if (!top || r.over > top.r.over) top = { mo, r }; }
    if (!top || top.r.over <= 1) return;
    const name = measures[j].name, more = top.r.diff > 0;
    cand.push({
      measure: d.id, name, moment: top.mo.n, you: top.r.you, model: top.r.model, diff: top.r.diff, score: top.r.over * (0.6 + 0.4 * use[j]),
      severity: top.r.over > 1.8 ? 'major' : 'minor', title: `${name}: ${d.words[more ? 0 : 1]} ${atMoment(top.mo.name)}`,
      line: `${atMoment(top.mo.name).replace(/^./, c => c.toUpperCase())} yours is ${fmt(d.unit, top.r.you)} and the model's is ${fmt(d.unit, top.r.model)}, ${fmt(d.unit, Math.abs(top.r.diff)).replace('+', '')} ${more ? 'more' : 'less'}.`,
    });
  });
  cand.sort((a, b) => b.score - a.score);
  const timing = moments.slice(1).map((mo, k) => ({ name: `${moments[k].name} to ${mo.name.toLowerCase()}`, you: mo.t - moments[k].t, model: mo.tModel - moments[k].tModel }));
  return { measures, moments, diffs: cand.slice(0, 4), timing, total: { you: m.t1 - m.t0, model: ideal.t1 - ideal.t0 } };
}

// ---------- what Claude gets, and what comes back ----------
const r1 = x => x == null || !isFinite(x) ? null : Math.round(x * 10) / 10;
export function claudeBrief({ title, sport, summary, cmp, match, builtByClaude }) {
  return {
    motion: title, sport: sport || 'not stated', what_the_model_shows: (summary || '').slice(0, 500),
    model: builtByClaude ? 'a model motion written by Claude from general knowledge, not measured data' : 'a researched model motion',
    video: `one camera, ${cameraSide(match.camAz, match.mirror)}; ${match.found} of ${match.total} frames tracked${match.mirror ? '; the athlete uses the opposite hand to the model and was mirrored to compare' : ''}`,
    fit: `mean bone direction error ${Math.round(match.angle)} degrees after lining the two up in time`,
    measures: cmp.measures.map(x => ({ id: x.id, name: x.name, unit: x.unit === '°' ? 'deg' : x.unit, counts_as_different_beyond: x.tol, reliability: x.rough ? 'rough' : x.good ? 'good' : 'fair', ...(x.dir ? { sign: x.dir } : {}) })),
    moments: cmp.moments.map(mo => ({ index: mo.n, name: mo.name, coach_note: mo.note.slice(0, 260), seconds_from_first_moment: { student: r1(mo.t - cmp.moments[0].t), model: r1(mo.tModel - cmp.moments[0].tModel) }, student_vs_model: Object.fromEntries(mo.rows.filter(r => !r.hidden).map(r => [r.id, [Math.round(r.you), Math.round(r.model)]])), not_visible_from_this_camera: mo.rows.filter(r => r.hidden).map(r => r.id) })),
    largest_differences: cmp.diffs.map(d => ({ measure: d.measure, at_moment: d.moment, student: r1(d.you), model: r1(d.model) })),
    whole_motion_seconds: { student: r1(cmp.total.you), model: r1(cmp.total.model) },
  };
}
export function claudePrompt(brief) {
  return `You are an experienced coach of this motion: ${brief.motion} (${brief.sport}). A pose model tracked a student's attempt from a phone video and rebuilt it in 3D beside a model version of the motion. You get measurements of both at the model's key moments, not the video. Each pair is [student, model].

DATA:
${JSON.stringify(brief)}

Rules:
- Base every point on the numbers. A measure listed under "not_visible_from_this_camera" at a moment could not be measured there: do not guess it. One camera cannot see depth well, so ignore differences smaller than the measure's "counts_as_different_beyond".
- Find the root cause: when one difference causes another later in the motion, lead with the cause.
- At most 3 points, most important first. If the attempt is close to the model, say so and give fewer.
- Plain words a weekend athlete understands. Say what each one costs (power, accuracy, consistency, strain) in this motion.
- A difference from the model is not always a fault: say so when a difference is a matter of style.
- Never name or compare the student to a specific real athlete. Describe the motion itself.
- No medical advice. If something could strain the body, say to ease off and ask a coach.
- "moment" is the index of one of the moments above. "metric" is a measure id or null.

Reply with ONLY this JSON:
{"headline": "one sentence verdict", "faults": [{"title": "short name", "moment": 0, "metric": "measure id or null", "severity": "major|minor", "what": "what the numbers show at that moment, student against model", "why": "what it costs", "fix": "the feel or change to make", "drill": "one simple drill"}], "good": ["one or two things done well"], "camera_tip": "what filming from another side would show better, one sentence"}`;
}
export function sanitizeReview(raw, nMoments) {
  const s = (x, n = 400) => typeof x === 'string' ? x.slice(0, n) : '';
  if (!raw || typeof raw !== 'object') throw Object.assign(new Error('bad review'), { code: 'invalid_json' });
  const ids = DEFS.map(d => d.id);
  return {
    headline: s(raw.headline, 300),
    faults: (Array.isArray(raw.faults) ? raw.faults : []).slice(0, 3).map(f => ({ title: s(f && f.title, 80), moment: Number.isInteger(f && f.moment) && f.moment >= 0 && f.moment < nMoments ? f.moment : 0, metric: ids.includes(f && f.metric) ? f.metric : null, severity: f && f.severity === 'minor' ? 'minor' : 'major', what: s(f && f.what), why: s(f && f.why), fix: s(f && f.fix), drill: s(f && f.drill) })).filter(f => f.title),
    good: (Array.isArray(raw.good) ? raw.good : []).slice(0, 3).map(g => s(g, 200)).filter(Boolean),
    camera_tip: s(raw.camera_tip, 300),
  };
}
