// Authoring source for the premier basketball jump shot.
//   node dev/premier/jump-shot.mjs            prints a check table
//   node dev/premier/jump-shot.mjs --write    also writes sims/premier/basketball-jump-shot.js and its side panel,
//                                             sims/premier/basketball-jump-shot-panel.js (content: jump-shot-panel.mjs)
//
// The shot is described in task space: where the pelvis is (a real jump: push,
// ballistic flight, landing), where the feet stand, the path the ball takes
// from the dip to the release, and how each hand sits on the ball. dev/bake.mjs
// turns that into the joint-angle keyframes the spec player interpolates.
//
// Frame: the hoop is toward +Z. The shooter is right-handed, 15 ft out, feet
// turned a little to the left so the shooting shoulder, elbow and ball line up
// with the rim. Form: a one-motion shot, released on the way up.
import fs from 'fs'; import path from 'path'; import url from 'url';
import { bakePose, handOnBall, trunkPoints, playback, finishBake, angle, resetBake, V, LEG_FIX, HAND, FOOT_PIVOT } from '../bake.mjs';
import { pchip } from '../../lib/timeline.js';
import { jumpShotPanel, ref } from './jump-shot-panel.mjs';

const D2R = Math.PI / 180, R2D = 180 / Math.PI, G = 9.81;
const R = 0.119;                               // size 7 ball: 29.5 in around
const HOOP = [0, 3.048, 4.191];                // rim centre: 10 ft high, 13 ft 9 in from the free-throw line (z = 0)
const T = { dip0: 0.30, ballLow: 0.47, low: 0.60, to: 0.84, set: 0.89, off: 0.92, rel: 0.97 };
const END = 3.0, YAW = 15, RX = 0.10, ZA = -0.55, STANCE = 0.15;

const tr = pts => pchip(pts.map(p => p[0]), pts.map(p => p[1]));
const tr3 = pts => { const f = [1, 2, 3].map(i => pchip(pts.map(p => p[0]), pts.map(p => p[i]))); return t => f.map(g => g(t)); };
const smooth = s => s * s * (3 - 2 * s), clamp01 = s => Math.min(1, Math.max(0, s));
const herm = (s, p0, p1, m0, m1) => (2 * s ** 3 - 3 * s ** 2 + 1) * p0 + (s ** 3 - 2 * s ** 2 + s) * m0 + (-2 * s ** 3 + 3 * s ** 2) * p1 + (s ** 3 - s ** 2) * m1;

// ---------- pelvis: a real jump ----------
// Take-off speed 2.25 m/s (Okazaki & Rodacki 2012, 4.6 m shots) gives a 0.26 m rise and 0.46 s in the air.
const V_TO = 2.25, VZ = 0.25, Y_READY = 0.92, Y_LOW = 0.79, Y_TO = 1.0, Y_LAND = 0.985, Y_ABS = 0.855, Y_END = 0.93, ABS = 0.18;
const TAU = (V_TO + Math.sqrt(V_TO ** 2 + 2 * G * (Y_TO - Y_LAND))) / G, LAND = T.to + TAU, V_LAND = V_TO - G * TAU;
// "Sweep and sway": in the air the feet swing forward under the hips while the shoulders ease back
const sweep = tr([[0, 0], [0.28, 0.16], [0.55, 0.26], [1, 0.20]]), STEP = VZ * TAU + sweep(1);
function pelvisY(t) {
  if (t <= T.dip0) return Y_READY;
  if (t <= T.low) return Y_READY + (Y_LOW - Y_READY) * smooth((t - T.dip0) / (T.low - T.dip0));
  if (t <= T.to) { const d = T.to - T.low; return herm((t - T.low) / d, Y_LOW, Y_TO, 0, V_TO * d); }
  if (t <= LAND) { const u = t - T.to; return Y_TO + V_TO * u - 0.5 * G * u * u; }
  if (t <= LAND + ABS) return herm((t - LAND) / ABS, Y_LAND, Y_ABS, V_LAND * ABS, 0);
  return Y_ABS + (Y_END - Y_ABS) * smooth(clamp01((t - LAND - ABS) / 0.6));
}
function pelvisZ(t) {
  const zR = ZA + 0.05, zL = ZA + 0.03, zT = ZA + 0.12, zD = zT + VZ * TAU;
  if (t <= T.dip0) return zR;
  if (t <= T.low) return zR + (zL - zR) * smooth((t - T.dip0) / (T.low - T.dip0));
  if (t <= T.to) { const d = T.to - T.low; return herm((t - T.low) / d, zL, zT, 0, VZ * d); }
  if (t <= LAND) return zT + VZ * (t - T.to);
  return herm(clamp01((t - LAND) / 0.35), zD, zD + 0.04, VZ * 0.35, 0);
}
const root = t => [RX, pelvisY(t), pelvisZ(t)];
const rigY = t => pelvisY(t) + LEG_FIX;

// ---------- trunk ----------
const pelvisFlex = tr([[0, 10], [0.30, 10], [0.60, 20], [0.84, 5], [0.97, -8], [1.06, -11], [LAND, -4], [LAND + 0.18, 10], [2.0, 5], [END, 4]]);
const chestFlex = tr([[0, 4], [0.60, 8], [0.84, 0], [0.97, -4], [LAND, -2], [LAND + 0.2, 4], [END, 2]]);
const chestTwist = tr([[0, 0], [0.60, 0], [0.84, 4], [0.97, 8], [1.2, 6], [1.7, 0], [END, 0]]);
const chestSide = tr([[0, 0], [0.70, 0], [0.84, -2], [0.97, -5], [LAND, -3], [1.7, 0], [END, 0]]);
const trunk = t => ({ pelvis: [pelvisFlex(t), 0, 0], spine: [0, 0, 0], chest: [chestFlex(t), chestTwist(t), chestSide(t)] });

// ---------- feet ----------
const cy = Math.cos(YAW * D2R), sy = Math.sin(YAW * D2R);
const SPOT = { L: [RX + STANCE * cy, ZA - STANCE * sy], R: [RX - STANCE * cy, ZA + STANCE * sy] };
const HEEL_TO = 0.11, HEEL_LAND = 0.10, RISE0 = 0.64, SETTLE = 0.12, RAMP = 0.06; // RAMP: the player blends a plant in and out over 0.06 s   // heel lift in metres, as in the player's `plants`
const airPitch = tr([[0, Math.asin(HEEL_TO / 0.2) * R2D], [0.12, 50], [TAU - 0.12, 46], [TAU, Math.asin(HEEL_LAND / 0.2) * R2D]]);
const legV = tr([[0, 0.868], [0.4, 0.874], [0.8, 0.870], [1, 0.86]]);
function foot(sd, t) {
  const p = SPOT[sd];
  if (t <= T.to) { const u = clamp01((t - RISE0) / (T.to - RISE0)); return { pos: p, y: 0, yaw: YAW, pitch: Math.asin(HEEL_TO * u * u / 0.2) * R2D }; }
  if (t < LAND) { // in the air: legs hang under the hips, toes down, feet sweeping forward
    const u = t - T.to, s = u / TAU;
    const pitch = airPitch(u), pr = pitch * D2R, lift = 0.075 * Math.cos(pr) + FOOT_PIVOT * Math.sin(pr), fwd = FOOT_PIVOT * (1 - Math.cos(pr)) + 0.075 * Math.sin(pr), pos = [p[0], p[1] + pelvisZ(t) - pelvisZ(T.to) + sweep(s)];
    let y = rigY(t) - 0.04 - legV(s) - lift; // hip-to-ankle drop: legs stay long in the air
    // never ask the leg for more than its length: with the feet swept forward the ankle has to ride a little higher
    const hip = trunkPoints(poseBase(t))['hip' + sd], h = Math.hypot(pos[0] + Math.sin(YAW * D2R) * fwd - hip[0], pos[1] + Math.cos(YAW * D2R) * fwd - hip[2]);
    y = Math.max(0, y, hip[1] - Math.sqrt(0.878 ** 2 - h * h) - lift); // and never below the floor: just after takeoff and just before landing the hips are still too low for a long leg
    return { pos, y, yaw: YAW, pitch };
  }
  const u = clamp01((t - LAND - RAMP) / SETTLE); // toes first, then the heels come down
  return { pos: [p[0], p[1] + STEP], y: 0, yaw: YAW, pitch: Math.asin(HEEL_LAND * (1 - u * u) / 0.2) * R2D };
}
const plants = ['L', 'R'].flatMap(sd => [
  { foot: sd, pos: SPOT[sd], from: 0, to: RISE0, yaw: YAW, heel: 0 },
  // the plant lets go just before the toes leave and takes hold just after they land, so it never tugs on a foot in the air
  { foot: sd, pos: SPOT[sd], from: RISE0, to: T.to - RAMP, yaw: YAW, heel: 0, heelTo: HEEL_TO * ((T.to - RAMP - RISE0) / (T.to - RISE0)) ** 2 },
  { foot: sd, pos: [SPOT[sd][0], SPOT[sd][1] + STEP], from: LAND + RAMP, to: LAND + RAMP + SETTLE, yaw: YAW, heel: HEEL_LAND, heelTo: 0 },
  { foot: sd, pos: [SPOT[sd][0], SPOT[sd][1] + STEP], from: LAND + RAMP + SETTLE, to: END, yaw: YAW, heel: 0 }
].map(p => ({ ...p, pos: p.pos.map(v => +v.toFixed(3)), from: +p.from.toFixed(3), to: +p.to.toFixed(3), ...(p.heelTo != null ? { heelTo: +p.heelTo.toFixed(4) } : {}) })));

// ---------- ball flight: gravity, drag and backspin lift ----------
const BALL_M = 0.62, RHO = 1.2, AREA = Math.PI * R * R, CD = 0.5, CL = 0.15, SPIN_HZ = 2.5;
const KD = 0.5 * RHO * CD * AREA / BALL_M, KL = 0.5 * RHO * CL * AREA / BALL_M;
const ENTRY = 45, DEEP = 0.05;                 // Noah Basketball: 45 degree entry, 11 in past the front of the rim (2 in past centre)
function fly(p0, speed, ang, { until = 'rim' } = {}) {
  const tx = HOOP[0] - p0[0], tz = HOOP[2] + DEEP - p0[2], D = Math.hypot(tx, tz), hx = tx / D, hz = tz / D;
  let s = 0, y = p0[1], vs = speed * Math.cos(ang), vy = speed * Math.sin(ang), t = 0, apex = y; const dt = 0.0005, pts = [{ t: 0, s, y }];
  let rim = null, bounces = 0, next = 0.04;
  while (t < 3) {
    const v = Math.hypot(vs, vy); let as = -KD * v * vs - KL * v * vy, ay = -G - KD * v * vy + KL * v * vs;
    if (rim && y > HOOP[1] - 0.42 && y < HOOP[1]) { as += -324 * (s - D + DEEP - 0.02) - 36 * vs; ay -= 2.5 * vy; } // the net gathers the ball toward its middle and slows it: it drops almost straight down out of the cords
    vs += as * dt; vy += ay * dt; s += vs * dt; y += vy * dt; t += dt; apex = Math.max(apex, y);
    if (!rim && vy < 0 && y <= HOOP[1]) { rim = { t, s, entry: Math.atan2(-vy, vs) * R2D, speed: v }; if (until === 'rim') return { rim, D, apex }; pts.push({ t, s, y }); }
    if (y < R && vy < 0) { y = R; vy = -vy * 0.85; vs *= 0.75; bounces++; pts.push({ t, s, y }); next = t + 0.04; }
    else if (t >= next) { pts.push({ t, s, y }); next += 0.04; }
  }
  return { rim, D, apex, pts: pts.map(k => ({ t: k.t, pos: [p0[0] + hx * k.s, k.y, p0[2] + hz * k.s] })) };
}
function solveShot(p0) {
  const speedFor = ang => { let lo = 4, hi = 12; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, f = fly(p0, m, ang); if (!f.rim || f.rim.s < f.D) lo = m; else hi = m; } return (lo + hi) / 2; };
  let lo = 40 * D2R, hi = 65 * D2R;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fly(p0, speedFor(m), m).rim.entry < ENTRY) lo = m; else hi = m; }
  const ang = (lo + hi) / 2, speed = speedFor(ang); return { ang, speed, ...fly(p0, speed, ang, { until: 'end' }) };
}

// ---------- ball in the hands: one motion from the dip to the release ----------
const REL = [-0.055, rigY(T.rel) + 1.17, pelvisZ(T.rel) + 0.36], BALL_LOW = 0.90;
const shot = solveShot(REL);
const V0 = [(HOOP[0] - REL[0]) / shot.D * shot.speed * Math.cos(shot.ang), shot.speed * Math.sin(shot.ang), (HOOP[2] + DEEP - REL[2]) / shot.D * shot.speed * Math.cos(shot.ang)];
// height: integrate a speed profile that never slows down, ending at the launch speed
const ballY = (() => {
  const prof = a => pchip([T.ballLow, 0.52, 0.57, 0.62, 0.67, 0.72, 0.77, 0.82, 0.87, 0.92, T.rel], [0, 1.2, 2.3, a - 0.4, a - 0.1, a, a, a + 0.05, a + 0.3, (a + 0.3 + V0[1]) / 2 - 0.25, V0[1]]);
  const N = 500, dt = (T.rel - T.ballLow) / N, table = a => { const f = prof(a), ys = [BALL_LOW]; for (let i = 0; i < N; i++) ys.push(ys[i] + 0.5 * (f(T.ballLow + i * dt) + f(T.ballLow + (i + 1) * dt)) * dt); return ys; };
  let lo = 1.5, hi = 6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (table(m)[N] < REL[1]) lo = m; else hi = m; }
  const ys = table((lo + hi) / 2), y0 = rigY(0) + 0.20, down = tr([[0, y0], [T.dip0, y0], [T.dip0 + 0.06, y0 - 0.04], [T.ballLow - 0.04, BALL_LOW + 0.025], [T.ballLow, BALL_LOW]]);
  return t => { if (t <= T.ballLow) return down(t); const x = Math.min(N, (t - T.ballLow) / dt), i = Math.min(N - 1, Math.floor(x)); return ys[i] + (ys[i + 1] - ys[i]) * (x - i); };
})();
// forward of the shooting shoulder: the ball rises a forearm's length in front of the chest and face, then comes in over the forehead
const fwd = tr([[0, 0.26], [0.30, 0.26], [0.47, 0.25], [0.60, 0.30], [0.70, 0.36], [0.78, 0.33], [0.84, 0.25], [T.set, 0.21]]);
const relZ = t => trunkPoints({ root: root(t), yaw: YAW, trunk: trunk(t) }).shoulderR[2] - pelvisZ(t) + fwd(t);
const ballZ = t => { if (t <= T.set) return pelvisZ(t) + relZ(t); const d = T.rel - T.set, e = 1e-3, m0 = (pelvisZ(T.set) + relZ(T.set) - pelvisZ(T.set - e) - relZ(T.set - e)) / e; return herm((t - T.set) / d, pelvisZ(T.set) + relZ(T.set), REL[2], m0 * d, V0[2] * d); };
const ballX = tr([[0, -0.04], [0.47, -0.03], [0.70, -0.06], [0.84, -0.07], [T.rel, REL[0]]]); // beside the face, not in front of it: the shooter sees the rim past the ball
const ballAt = t => [ballX(t), ballY(t), ballZ(t)];

// ---------- hands ----------
// Shooting hand: which way the palm faces (toward the ball) and where the fingers point. It starts on the back-right
// of the ball, turns under it on the way up until the wrist is laid back at the set point, then snaps through.
const palmR = tr3([[0, 0.7, -0.45, 0.55], [0.30, 0.7, -0.45, 0.55], [0.47, 0.92, -0.35, -0.15], [0.60, 0.5, -0.4, 0.76], [0.70, 0.3, 0.45, 0.84], [0.78, 0.18, 0.62, 0.76], [0.84, 0.1, 0.80, 0.59], [T.set, 0.05, 0.95, 0.3], [T.off, 0.03, 0.92, 0.38], [0.945, 0, 0.42, 0.91], [T.rel, 0, -0.34, 0.94]]);
const fingR = tr3([[0, 0, 0.75, 0.66], [0.30, 0, 0.75, 0.66], [0.47, 0.12, -0.5, 0.86], [0.60, -0.1, 0.72, 0.68], [0.70, 0, 0.88, -0.47], [0.78, 0, 0.77, -0.63], [0.84, 0, 0.59, -0.80], [T.set, 0, 0.3, -0.95], [T.off, 0, 0.38, -0.92], [0.945, 0, 0.91, -0.42], [T.rel, 0, 0.94, 0.34]]);
const roll = tr([[0, 0], [0.90, 0], [0.935, 0.5], [T.rel, 1]]);
const frameR = (g, l) => { const c = Math.cos(g * D2R), s = Math.sin(g * D2R), cl = Math.cos(l * D2R), sl = Math.sin(l * D2R); return { fingers: [-s * sl, c, -s * cl], palm: [c * sl, s, c * cl] }; };
const poleR = tr3([[0, -0.6, -0.5, -0.6], [0.47, -0.7, -0.3, -0.6], [0.62, -0.7, -0.6, -0.2], [0.72, -0.55, -0.7, 0.3], [0.80, -0.4, -0.6, 0.8], [T.set, -0.28, -0.45, 1], [T.rel, -0.15, -0.6, 1], [1.5, -0.2, -0.6, 0.9], [2.4, -0.3, -0.2, -1]]);
// Guide hand: flat on the left side of the ball, fingers up, and it does not push
const palmL = tr3([[0, -1, 0.05, 0.35], [0.47, -1, -0.15, 0.25], [0.70, -1, 0.1, 0.35], [T.set, -1, 0.3, 0.45], [T.off, -1, 0.3, 0.45]]);
const fingL = tr3([[0, 0, 0.8, 0.6], [0.47, 0, -0.3, 1], [0.62, 0, 0.4, 1], [0.72, 0, 1, 0.3], [0.84, 0, 1, -0.25], [T.set, 0, 1, -0.4], [T.off, 0, 1, -0.4]]);
const poleL = tr3([[0, 0.6, -0.6, -0.5], [0.47, 0.7, -0.4, -0.5], [0.70, 0.6, -0.7, -0.1], [T.set, 0.7, -0.6, 0.3], [1.5, 0.7, -0.6, 0.3], [2.4, 0.3, -0.2, -1]]);

const onBall = {
  R: t => ({ ...handOnBall({ ball: ballAt(t), r: R, fingers: fingR(t), palm: palmR(t), roll: roll(t) }), pole: poleR(t) }),
  L: t => ({ ...handOnBall({ ball: ballAt(t), r: R, fingers: fingL(t), palm: palmL(t) }), pole: poleL(t) })
};
const poseBase = t => ({ t, root: root(t), yaw: YAW, trunk: trunk(t) });
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]);
// After the hand leaves the ball its wrist is placed relative to the shoulder, starting from where it left
function freeHand(sd, tOff, keys) {
  const h0 = onBall[sd](tOff), s0 = trunkPoints(poseBase(tOff))['shoulder' + sd];
  const ks = [{ t: tOff, off: sub(h0.wrist, s0), fingers: h0.fingers, palm: h0.palm }, ...keys(sub(h0.wrist, s0), h0)];
  const off = tr3(ks.map(k => [k.t, ...k.off])), fi = tr3(ks.map(k => [k.t, ...k.fingers])), pa = tr3(ks.map(k => [k.t, ...k.palm]));
  const cap = o => { const l = Math.hypot(...o); return l > 0.588 ? o.map(v => v * 0.588 / l) : o; };
  return t => ({ wrist: add(trunkPoints(poseBase(t))['shoulder' + sd], cap(off(t))), fingers: fi(t), palm: pa(t), pole: (sd === 'R' ? poleR : poleL)(t) });
}
const goose = frameR(-100, 0), reach = (len, elev, x) => [x, len * Math.sin(elev * D2R), len * Math.cos(elev * D2R)];
const freeR = freeHand('R', T.rel, () => [
  { t: T.rel + 0.05, off: reach(0.592, 61, 0.03), ...frameR(-95, 0) }, { t: T.rel + 0.09, off: reach(0.592, 61, 0.03), ...goose }, { t: 1.2, off: reach(0.592, 61, 0.03), ...goose }, // hold the follow-through
  { t: 1.5, off: reach(0.588, 57, 0.03), ...goose }, { t: 1.72, off: reach(0.47, 22, 0.02), fingers: [0, -0.2, 0.98], palm: [0.3, -0.93, -0.2] }, { t: 1.95, off: [0, -0.25, 0.30], fingers: [0, -0.5, 0.85], palm: [0.5, -0.6, -0.4] }, { t: 2.4, off: [-0.03, -0.53, 0.08], fingers: [0, -1, 0.1], palm: [1, 0, 0] }, { t: END, off: [-0.03, -0.53, 0.08], fingers: [0, -1, 0.1], palm: [1, 0, 0] }]);
const freeL = freeHand('L', T.off, (o, h) => [
  { t: T.rel + 0.05, off: add(o, [0.03, 0, 0]), fingers: h.fingers, palm: h.palm }, { t: 1.5, off: add(o, [0.03, -0.03, 0.02]), fingers: h.fingers, palm: h.palm },
  { t: 1.95, off: [0.02, -0.25, 0.30], fingers: [0, -0.5, 0.85], palm: [-0.5, -0.6, -0.4] }, { t: 2.4, off: [0.03, -0.53, 0.08], fingers: [0, -1, 0.1], palm: [-1, 0, 0] }, { t: END, off: [0.03, -0.53, 0.08], fingers: [0, -1, 0.1], palm: [-1, 0, 0] }]);
const hand = { R: t => t <= T.rel ? onBall.R(t) : freeR(t), L: t => t <= T.off ? onBall.L(t) : freeL(t) };

// ---------- bake ----------
const TIMES = [0, 0.15, 0.30, 0.36, 0.42, 0.47, 0.52, 0.56, 0.60, 0.64, 0.68, 0.72, 0.76, 0.80, 0.84, 0.865, 0.89, 0.91, 0.93, 0.95, 0.97, 0.99, 1.01, 1.035, 1.06, 1.10, 1.16, 1.22, 1.27, LAND, LAND + 0.04, LAND + 0.09, LAND + 0.14, LAND + 0.2, 1.6, 1.75, 1.95, 2.15, 2.4, END];
resetBake();
const keyframes = [], warns = [];
for (const t of TIMES) {
  const { key, warn } = bakePose({ ...poseBase(t), look: HOOP, feet: { L: foot('L', t), R: foot('R', t) }, hands: { L: hand.L(t), R: hand.R(t) } });
  keyframes.push(key); warns.push(...warn);
}
warns.push(...finishBake(keyframes));
const r3 = v => +v.toFixed(3);
const ballKeys = [...TIMES.filter(t => t < T.rel).map(t => ({ t: r3(t), pos: ballAt(t).map(r3) })), ...shot.pts.filter(k => T.rel + k.t <= END).map(k => ({ t: r3(T.rel + k.t), pos: k.pos.map(r3) }))];

// ---------- court ----------
const arc = (cx, cz, rad, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * D2R, b = (a0 + (a1 - a0) * (i + 1) / n) * D2R; return { from: [cx + rad * Math.sin(a), cz - rad * Math.cos(a)], to: [cx + rad * Math.sin(b), cz - rad * Math.cos(b)] }; });
const BASE = HOOP[2] + 1.6, FT = 0, LANE = 2.438, SIDE = 7.62, C3 = 6.706, R3 = 7.239;
const a3 = Math.asin(C3 / R3) * R2D; // where the three-point arc meets the corner straights
const lines = [
  { from: [-SIDE, BASE], to: [SIDE, BASE] }, { from: [-SIDE, BASE], to: [-SIDE, BASE - 14.326] }, { from: [SIDE, BASE], to: [SIDE, BASE - 14.326] }, { from: [-SIDE, BASE - 14.326], to: [SIDE, BASE - 14.326] },
  { from: [-LANE, BASE], to: [-LANE, FT] }, { from: [LANE, BASE], to: [LANE, FT] }, { from: [-LANE, FT], to: [LANE, FT] },
  ...arc(0, FT, 1.829, -90, 90, 8),
  { from: [-C3, BASE], to: [-C3, HOOP[2] - R3 * Math.cos(a3 * D2R)] }, { from: [C3, BASE], to: [C3, HOOP[2] - R3 * Math.cos(a3 * D2R)] },
  ...arc(0, HOOP[2], R3, -a3, a3, 14),
  ...arc(0, HOOP[2], 1.219, -90, 90, 6)
].map(l => ({ from: l.from.map(r3), to: l.to.map(r3) }));

// ---------- the spec ----------
const f1 = (v, n = 1) => v.toFixed(n), APEX_T = T.rel + shot.pts.reduce((m, k) => k.pos[1] > m.pos[1] ? k : m).t, RIM_T = T.rel + shot.rim.t;
const spec = {
  title: 'Basketball jump shot: one motion', sport: 'Basketball',
  summary: `A right-hander's catch-and-shoot jumper from 15 feet. The ball never stops between the dip and the release: the legs start it, the arm finishes it, and it leaves the fingertips on the way up. The timing and joint angles follow motion studies of jump shots, and the ball flies on real physics to a 45 degree swish.`,
  duration: END,
  environment: { surface: 'wood', lines, fixtures: [{ type: 'hoop', pos: HOOP }] },
  figure: { shirt: '#1d428a', pants: '#f4f4f0', cap: false, shorts: true, sleeveless: true },
  keyframes, plants,
  ball: { radius: R, color: '#c8641e', seams: true, spin: { rate: SPIN_HZ, from: r3(T.rel - 0.03) }, trailFrom: T.rel, keys: ballKeys },
  moments: [
    { t: 0, label: 'Ready', note: 'Ball in the shot pocket, knees soft, eyes already on the rim. The feet are hip width and turned about 15 degrees to the left, which lines the shooting hip, elbow and ball up with the basket.' },
    { t: T.ballLow, label: 'Dip', note: 'The ball drops to hip height as the knees bend. The dip is what puts the ball and the legs in rhythm: it starts back up just before the legs do, so leg drive flows straight into the shot.' },
    { t: T.low, label: 'Load', note: 'Deepest knee bend, about 110 degrees at the knee, close to the 104 to 110 degrees measured in made jump shots (Cabarkapa et al. 2022 ' + ref('cabarkapa') + '). The ball is already rising: in a one-motion shot it never waits for the legs.' },
    { t: 0.76, label: 'Lift', note: 'The ball rides up a forearm\'s length in front of the chest and face while the legs extend. The shooting hand turns under the ball and the guide hand stays flat on its side.' },
    { t: T.to, label: 'Takeoff', note: `The toes leave the floor at ${f1(V_TO, 2)} m/s, the take-off speed measured for mid-range jump shots (Okazaki & Rodacki 2012 ${ref('okazaki')}). That is a ${Math.round(V_TO * V_TO / (2 * G) * 100)} cm rise and ${f1(TAU, 2)} s in the air: a jump shot is a rhythm jump, not a maximum jump.` },
    { t: T.set, label: 'Set point', note: 'Ball above the shooting eye, wrist laid back, elbow under the ball and pointing at the rim. The feet are just off the floor and the ball is still moving up: there is no pause here.' },
    { t: T.rel, label: 'Release', key: true, note: `Off the fingertips ${f1(T.rel - T.to, 2)} s after takeoff, on the way up, ${f1(REL[1], 2)} m above the floor. The ball leaves at ${f1(shot.speed)} m/s and ${Math.round(shot.ang * R2D)} degrees with about ${SPIN_HZ} turns of backspin a second. The elbow is not locked yet: a study measured about 135 degrees at release ${ref('okazaki')}.` },
    { t: T.rel + 0.09, label: 'Follow-through', note: 'The wrist snaps through to a gooseneck and the arm finishes high. The guide hand came off first and did not push, so it stays up beside the shot. Shoulders sway back a little as the feet sweep forward.' },
    { t: LAND, label: 'Landing', note: `Toes first, then heels, about ${Math.round(STEP * 100)} cm ahead of where the feet left. Landing forward keeps the body's momentum going toward the rim instead of fading away from it.` },
    { t: APEX_T, label: 'Top of the arc', note: `${f1(shot.apex, 2)} m at the peak. A higher arc opens the rim up, but it needs more speed and magnifies distance errors, so good shooters settle on a medium arc.` },
    { t: RIM_T, label: 'Swish', note: `${f1(shot.rim.t, 2)} s of flight. The ball drops in at ${Math.round(shot.rim.entry)} degrees, ${Math.round(DEEP * 100)} cm past the centre of the rim. Shot-tracking data on millions of shots puts the best make rate at a 45 degree entry, 11 inches past the front of the rim ${ref('noah')}.` }
  ].map(m => ({ ...m, t: r3(m.t) })),
  camera: { target: [-0.1, 1.8, 1.6], distance: 10.5, view: 'right', best: [-5.7, 1.9, -4.0] },
  sources: [
    'Okazaki & Rodacki 2012, J Sports Sci Med 11(2): jump shot kinematics at 2.8, 4.6 and 6.4 m',
    'Cabarkapa et al. 2022, Biomechanics 2(3): joint angles and entry angle of made and missed jump shots',
    'Tran & Silverberg 2008, J Sports Sci 26: release conditions and backspin for the free throw',
    'Noah Basketball 45/11: best make rate at a 45 degree entry, 11 in past the front of the rim',
    'Ball flight: gravity, air drag (Cd 0.5) and backspin lift on a 0.62 kg, 29.5 in ball; NBA court and rim sizes'
  ]
};
for (const m of spec.moments) if (m.note.length > 500 || m.label.length > 40) throw new Error('moment too long: ' + m.label);
for (const x of spec.sources) if (x.length > 140) throw new Error('source too long: ' + x);
if (spec.summary.length > 600) throw new Error('summary too long');
if (keyframes.length > 60 || ballKeys.length > 80 || lines.length > 40 || plants.length > 16 || spec.moments.length > 12) throw new Error('over a spec limit');

// ---------- measure the finished spec in the real player ----------
const pb = playback(spec), rows = [];
let worst = { R: 0, L: 0, foot: 0 }, headGap = 9;
for (let t = 0; t <= LAND + 0.3; t += 0.005) {
  const o = pb.at(t);
  const gapR = t <= 0.90 ? o.palmR.distanceTo(o.ball) - R - HAND.half : null, gapL = t <= T.off - 0.01 ? o.palmL.distanceTo(o.ball) - R - HAND.half : null;
  if (gapR != null) worst.R = Math.max(worst.R, Math.abs(gapR)); if (gapL != null) worst.L = Math.max(worst.L, Math.abs(gapL));
  if (t <= RISE0) for (const sd of ['L', 'R']) worst.foot = Math.max(worst.foot, Math.hypot(o['ankle' + sd].x - SPOT[sd][0], o['ankle' + sd].z - SPOT[sd][1]), Math.abs(o['ankle' + sd].y - 0.075));
  if (t < T.rel + 0.1) headGap = Math.min(headGap, o.head.distanceTo(o.ball) - R - 0.112);
}
const show = [0, T.ballLow, T.low, 0.76, T.to, T.set, T.off, T.rel, T.rel + 0.09, 1.07, LAND, LAND + ABS];
for (const t of show) {
  const o = pb.at(t), f = n => n.toFixed(2);
  rows.push({ t: f(t), pelvis: f(o.pelvis.y), ball: o.ball.toArray().map(f).join(','), ballOverHead: f(o.ball.y - o.head.y), kneeR: angle(o.hipR, o.kneeR, o.ankleR).toFixed(0), hipR: angle(o.shoulderR, o.hipR, o.kneeR).toFixed(0), elbowR: angle(o.shoulderR, o.elbowR, o.wristR).toFixed(0), wristR: angle(o.elbowR, o.wristR, o.tipR).toFixed(0), elbowL: angle(o.shoulderL, o.elbowL, o.wristL).toFixed(0), soleR: f(Math.min(o.toeR.y, o.heelR.y)), tipToBallR: f(o.tipR.distanceTo(o.ball) - R) });
}
if (process.argv.includes('--table') || !process.argv.includes('--quiet')) {
  console.table(rows);
  console.log('release', REL.map(r3), 'speed', shot.speed.toFixed(2), 'm/s, angle', (shot.ang * R2D).toFixed(1), 'deg, entry', shot.rim.entry.toFixed(1), 'deg, apex', shot.apex.toFixed(2), 'm, flight', shot.rim.t.toFixed(2), 's, lands', LAND.toFixed(3), 'air', TAU.toFixed(3));
  console.log('worst gap: shooting palm', (worst.R * 1000).toFixed(1), 'mm, guide palm', (worst.L * 1000).toFixed(1), 'mm, planted ankle drift', (worst.foot * 1000).toFixed(1), 'mm; ball clears the head by', (headGap * 1000).toFixed(0), 'mm');
  console.log(keyframes.length, 'keyframes,', ballKeys.length, 'ball keys,', lines.length, 'lines');
  if (process.argv.includes('--arms')) for (const t of TIMES) { const o = pb.at(t); console.log(t.toFixed(3), 'elbowR', angle(o.shoulderR, o.elbowR, o.wristR).toFixed(0), 'wristR', angle(o.elbowR, o.wristR, o.tipR).toFixed(0), 'elbowL', angle(o.shoulderL, o.elbowL, o.wristL).toFixed(0), 'wristL', angle(o.elbowL, o.wristL, o.tipL).toFixed(0), 'kneeR', angle(o.hipR, o.kneeR, o.ankleR).toFixed(0), JSON.stringify({ sR: keyframes[TIMES.indexOf(t)].joints.shoulderR, eR: keyframes[TIMES.indexOf(t)].joints.elbowR[0], wR: keyframes[TIMES.indexOf(t)].joints.wristR, sL: keyframes[TIMES.indexOf(t)].joints.shoulderL, wL: keyframes[TIMES.indexOf(t)].joints.wristL })); }
  if (warns.length) console.log('WARNINGS\n ' + warns.join('\n '));
}
// ---------- the side panel: numbers measured from the finished motion and flight ----------
// Where a shot at this speed and launch angle crosses the rim's height: how far past the middle of the rim (+) or short of it (-), and how steeply
const flyRim = (speed, ang) => { const f = fly(REL, speed, ang); return f.rim ? { past: f.rim.s - f.D + DEEP, entry: f.rim.entry } : null; };
const panel = jumpShotPanel({ spec, pb, angle, T, LAND, TAU, V_TO, STEP, YAW, STANCE, REL, HOOP, DEEP, R, SPIN_HZ, shot, flyRim });

if (process.argv.includes('--panel')) console.log(JSON.stringify(panel, (k, v) => k === 'svg' ? '(svg)' : v, 1));
if (process.argv.includes('--write')) {
  const J = v => JSON.stringify(v), list = (a, pad = '    ') => '[\n' + a.map(v => pad + J(v)).join(',\n') + '\n  ]';
  const { keyframes: kf, plants: pl, ball, moments, sources, environment, ...head } = spec;
  const out = `// Premier example: a right-hander's one-motion jump shot from 15 feet.
//
// GENERATED by \`node dev/premier/jump-shot.mjs --write\`. Change the motion there, not here: that file holds the
// readable description (the jump, the ball path, how each hand sits on the ball) and bakes it into these keyframes.
// Read-only in the app: chat answers questions about it but never rebuilds or saves it.
export const PREMIER_BASKETBALL_JUMP_SHOT = {
  ${Object.entries(head).map(([k, v]) => `${k}: ${J(v)}`).join(',\n  ')},
  environment: { surface: ${J(environment.surface)}, fixtures: ${J(environment.fixtures)}, lines: ${list(environment.lines)} },
  keyframes: ${list(kf)},
  plants: ${list(pl)},
  ball: { radius: ${ball.radius}, color: ${J(ball.color)}, seams: true, spin: ${J(ball.spin)}, trailFrom: ${ball.trailFrom}, keys: ${list(ball.keys)} },
  moments: ${list(moments)},
  sources: ${list(sources)}
};
`;
  const file = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../sims/premier/basketball-jump-shot.js');
  fs.writeFileSync(file, out); console.log('wrote', path.relative(process.cwd(), file), (out.length / 1024).toFixed(1), 'KB');
  const pfile = file.replace(/\.js$/, '-panel.js');
  const pout = `// Side panel content for the premier jump shot (shape: see lib/panel.js): the setup checklist, the numbers
// for each position and the Hands tab.
//
// GENERATED by \`node dev/premier/jump-shot.mjs --write\` from dev/premier/jump-shot-panel.mjs. Change the wording
// there, not here: the numbers are measured from the finished motion and ball flight, so they cannot drift from the sim.
export const PREMIER_BASKETBALL_PANEL = ${JSON.stringify(panel, null, 1)};
`;
  fs.writeFileSync(pfile, pout); console.log('wrote', path.relative(process.cwd(), pfile), (pout.length / 1024).toFixed(1), 'KB');
}
