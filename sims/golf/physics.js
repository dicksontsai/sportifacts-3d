// Golf ball physics and the chance model behind every shot.
//
// Sources are listed in SOURCES in data.js; numbers in square brackets are its ids.
// Flight: 3D integration with drag and Magnus lift that both rise with the spin ratio [3].
// The coefficients are our own fit, chosen so the tour launch numbers (ball speed, launch,
// spin) reproduce the tour carry for driver to pitching wedge within about 4 yards [1];
// a per-club carry factor removes the rest.
// Outcomes are calibrated chances, never scripts: each swing draws face, path, speed and
// strike from distributions. Tour-level targets: driver offline sd about 15 yd so about 60%
// of 32-yard fairways are hit, 7-iron about 70% of greens and about 30 ft average
// proximity [8]; putts holed about 77% from 5 ft, 40% from 10 ft, 15% from 20 ft and
// 4% from 40 ft [7][16].
import { CLUBS, clubById, terrainById, PLAYERS, SEVERITY, YD, SHAPES, trajFor, shapingAllowed, swingFor } from './data.js';

const D2R = Math.PI / 180, MPH = 0.44704, R = 0.02134, M = 0.04593, RHO = 1.2, AREA = Math.PI * R * R, G = 9.81;
const AERO = { cd0: 0.2, cd1: 0.15, cl: 0.5, cle: 0.5, tau: 30, cdl: 0.5, vc: 45 }; // cdl: extra drag below vc m/s (drag rises as the ball slows)

export function rng(seed = 1) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** launch: {ball mph, launch deg, spin rpm, dir deg (+ right), axis deg (+ curves right)}. x = target, y = up, z = right. */
export function fly(L, opts = {}) {
  const v0 = L.ball * MPH, la = L.launch * D2R, dir = L.dir * D2R, ax = L.axis * D2R;
  let p = [0, opts.y0 || 0, 0], v = [v0 * Math.cos(la) * Math.cos(dir), v0 * Math.sin(la), v0 * Math.cos(la) * Math.sin(dir)];
  // spin axis: backspin around +z (for travel along +x) tilted by axis angle, then turned with the start direction
  const sx = 0, sy = -Math.sin(ax), sz = Math.cos(ax);
  const cd = Math.cos(dir), sd = Math.sin(dir);
  const W = [sx * cd - sz * sd, sy, sx * sd + sz * cd];
  let w = L.spin * 2 * Math.PI / 60, t = 0; const dt = 1 / 240, pts = [{ t: 0, x: p[0], y: p[1], z: p[2] }]; let apex = 0;
  const groundY = opts.groundY || (() => 0);
  for (let i = 0; i < 240 * 15; i++) {
    const sp = Math.hypot(v[0], v[1], v[2]), S = R * w / sp;
    const Cd = AERO.cd0 + AERO.cd1 * S + AERO.cdl * Math.max(0, (AERO.vc - sp) / AERO.vc), Cl = AERO.cl * Math.pow(Math.max(S, 1e-6), AERO.cle);
    const k = 0.5 * RHO * AREA * sp / M;
    // lift direction = W x v (unit-scaled by speed)
    const lx = W[1] * v[2] - W[2] * v[1], ly = W[2] * v[0] - W[0] * v[2], lz = W[0] * v[1] - W[1] * v[0];
    const ln = Math.hypot(lx, ly, lz) || 1;
    v[0] += (-k * Cd * v[0] + k * Cl * sp * lx / ln) * dt;
    v[1] += (-G - k * Cd * v[1] + k * Cl * sp * ly / ln) * dt;
    v[2] += (-k * Cd * v[2] + k * Cl * sp * lz / ln) * dt;
    p = [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt]; t += dt; w *= Math.exp(-dt / AERO.tau);
    if (p[1] > apex) apex = p[1];
    if (i % 4 === 3) pts.push({ t, x: p[0], y: p[1], z: p[2] });
    if (t > 0.15 && v[1] < 0 && p[1] <= groundY(p[0], p[2])) break;
  }
  const last = { t, x: p[0], y: p[1], z: p[2] }; pts.push(last);
  return { pts, carry: Math.hypot(p[0], p[2]), apex, t, v, w, land: Math.atan2(-v[1], Math.hypot(v[0], v[2])) / D2R };
}

// Surfaces the ball can land on. e = bounce restitution, mu = skid friction, spinK = how much backspin bites, roll = rolling decel m/s^2
export const SURF = {
  fairway: { e: 0.32, mu: 0.36, spinK: 0.2, roll: 1.75 },
  green: { e: 0.22, mu: 0.39, spinK: 0.22, roll: 1.25 },
  rough: { e: 0.15, mu: 0.6, spinK: 0.1, roll: 3.6 },
  sand: { e: 0.05, mu: 0.9, spinK: 0, roll: 9 },
};

// A ball running fast along the ground skips and drags through the grass, so it slows much quicker than a ball at
// putting pace: above FAST_ROLL m/s the rolling resistance grows with speed (our own estimate, so a low runner or a
// thinned shot stops in tens of yards, not a hundred).
const FAST_ROLL = 6;

/** Bounce and roll from a landing state. surfAt(x,z) -> surface key. Returns points continuing the timeline. */
export function bounceRoll(start, surfAt, rollMul = 1) {
  let { x, z, t } = start; let [vx, vy, vz] = start.v; let w = start.w; const pts = [];
  let y = start.y;
  for (let hop = 0; hop < 6; hop++) {
    const s = SURF[surfAt(x, z)];
    const vh = Math.hypot(vx, vz) || 1e-6, ux = vx / vh, uz = vz / vh;
    let nvh = vh - s.mu * (1 + s.e) * Math.abs(vy) - s.spinK * w * R;
    nvh = Math.max(nvh, -1.6); // a little spin-back at most
    vy = s.e * Math.abs(vy); w *= 0.35; vx = ux * nvh; vz = uz * nvh;
    if (vy < 0.7 || s === SURF.sand) break;
    const th = 2 * vy / G; const n = Math.max(2, Math.ceil(th * 60));
    for (let i = 1; i <= n; i++) { const tt = th * i / n; pts.push({ t: t + tt, x: x + vx * tt, y: vy * tt - 0.5 * G * tt * tt, z: z + vz * tt }); }
    x += vx * th; z += vz * th; t += th; vy = -vy;
  }
  // roll
  let vh = Math.hypot(vx, vz); const sgn = 1; let ux = vh ? vx / vh : 1, uz = vh ? vz / vh : 0;
  if (vh < 0) vh = 0;
  const back = Math.hypot(vx, vz) > 0 && (vx * (start.v[0]) + vz * start.v[2]) < 0;
  const dt = 1 / 60;
  while (vh > 0.02) {
    const s = SURF[surfAt(x, z)]; vh -= s.roll / rollMul * dt * (back ? 2.2 : 1) * (1 + Math.max(0, vh - FAST_ROLL) / 3);
    if (vh <= 0) break;
    x += ux * vh * dt * sgn; z += uz * vh * dt * sgn; t += dt; pts.push({ t, x, y: 0, z });
    if (t - start.t > 25) break;
  }
  pts.push({ t: t + 0.05, x, y: 0, z });
  return { pts, x, z, t };
}

// ---- calibration ---------------------------------------------------------
const carryFix = {};
function fixFor(club) {
  if (carryFix[club.id] == null) {
    const [, ball, launch, spin, , carry] = club.tour;
    const f = fly({ ball, launch, spin, dir: 0, axis: 0 });
    carryFix[club.id] = carry * YD / f.carry;
  }
  return carryFix[club.id];
}

/** How hard this golfer swings the club, as a fraction of the tour ball speed, solved once per club and
 *  carry so a full swing from a flat lie carries carryYd (the viewer's own number, setup.carry). A slower
 *  swing also launches a little higher (+1.2 deg per 10% of speed) and, with an iron or wedge, spins less
 *  (about -5% per 10%; a driver keeps its spin); both are our own estimates. Without a carry the tour
 *  table itself is used. */
const powerMemo = new Map();
const softer = (club, f) => ({ launchAdd: (1 - f) * 12, spinMul: Math.pow(f, club.type === 'driver' ? 0 : club.type === 'wood' || club.type === 'hybrid' ? 0.25 : 0.5) });
export function powerFor(club, carryYd) {
  if (!club.tour || !(carryYd > 0)) return 1;
  const key = club.id + '|' + carryYd; if (powerMemo.has(key)) return powerMemo.get(key);
  const k = fixFor(club), [, ball0, launch0, spin0] = club.tour;
  let lo = 0.3, hi = 1.3;
  for (let i = 0; i < 22; i++) { const f = (lo + hi) / 2, s = softer(club, f); if (fly({ ball: ball0 * f, launch: launch0 + s.launchAdd, spin: spin0 * s.spinMul, dir: 0, axis: 0 }).carry * k < carryYd * YD) lo = f; else hi = f; }
  const f = (lo + hi) / 2; powerMemo.set(key, f); return f;
}

/** Launch for a partial swing from a flat fairway lie. Solved once per club so the carry (and for a
 *  chip, the split between carry and roll) matches the taught distances in data.js. */
const partMemo = new Map(), reachMemo = new Map();
function partialBase(club, sw) {
  const key = club.id + sw.id; if (partMemo.has(key)) return partMemo.get(key);
  const k = fixFor(club), [cs0, ball0, launch0, spin0, , carry0] = club.tour;
  const bis = (lo, hi, low, n = 26) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (low(m)) lo = m; else hi = m; } return (lo + hi) / 2; };
  const carryOf = (ball, launch, spin) => fly({ ball, launch, spin, dir: 0, axis: 0 }).carry * k;
  let out;
  if (sw.id === 'half') { const launch = launch0 + sw.launchAdd, spin = spin0 * sw.spinMul; out = { launch, spin, ball: bis(15, ball0, b => carryOf(b, launch, spin) < sw.carryFrac * carry0 * YD) }; }
  else if (sw.id === 'pitch') { const launch = sw.launch[club.id], spin = sw.spin[club.id]; out = { launch, spin, ball: bis(8, ball0, b => carryOf(b, launch, spin) < sw.carry[club.id] * YD) }; }
  else { // chip: ball speed sets the total distance; the launch angle (how much the hands lean the shaft) sets how much of it is roll
    const spin = sw.spin[club.id], total = sw.total * YD;
    const run = (ball, launch) => { const f = fly({ ball, launch, spin, dir: 0, axis: 0 }), end = f.pts[f.pts.length - 1]; return { carry: end.x * k, total: bounceRoll({ t: f.t, x: end.x * k, y: 0, z: 0, v: f.v, w: f.w }, () => 'green').x }; };
    const ballFor = launch => bis(3, 60, b => run(b, launch).total < total, 22);
    const launch = bis(8, 38, la => run(ballFor(la), la).carry / total < sw.carryFrac[club.id], 12); // a higher launch lands steeper and rolls less, so more of the distance is carry
    out = { launch, spin, ball: ballFor(launch) };
  }
  out.cs = cs0 * out.ball / ball0;
  partMemo.set(key, out); return out;
}

/** Lie geometry: how a sidehill tilts the face (deg, + = points right). From the loft and slope angle. */
export function sidehillFace(club, slopeId, deg) {
  if (slopeId !== 'above' && slopeId !== 'below') return 0;
  const a = Math.atan(Math.sin(club.loft * D2R) * Math.tan(deg * D2R)) / D2R * 0.7;
  return slopeId === 'above' ? -a : a;
}

function slopeDeg(setup) { const s = SEVERITY.find(s => s.id === setup.sev) || SEVERITY[0]; return setup.slope === 'flat' ? 0 : s.deg; }

/** Mean (noise-free) launch for a setup, plus everything the chance model needs. */
export function baseLaunch(setup) {
  const club = clubById(setup.club), ter = terrainById(setup.terrain), pl = PLAYERS.find(p => p.id === setup.player) || PLAYERS[0];
  const fx = ter.fx || {}, deg = slopeDeg(setup);
  let [cs, ball, launch, spin, attack] = club.tour;
  const sw = swingFor(setup);
  if (sw.id !== 'full') { const pb = partialBase(club, sw); cs = pb.cs; ball = pb.ball; launch = pb.launch; spin = pb.spin; attack = sw.attack; }
  // the viewer's own distance: full and half swings scale with how hard they swing; a pitch or chip is played to a fixed distance
  const power = sw.id === 'pitch' || sw.id === 'chip' ? 1 : powerFor(club, setup.carry);
  if (power !== 1) { const s = softer(club, power); launch += s.launchAdd; spin *= s.spinMul; }
  cs *= pl.speed * power; ball *= pl.speed * power;
  if (pl.id === 'mid') { launch += 1.5; spin *= 0.92; ball *= 0.97; }
  if (setup.terrain === 'tee' && club.type !== 'driver' && club.type !== 'wood') { spin *= 0.97; }
  if (club.type === 'driver' && setup.terrain !== 'tee') { launch -= 2.5; spin += 400; ball *= 0.96; } // driver off the deck
  if (club.type === 'wood' && setup.terrain === 'tee') { launch += 0.6; }
  ball *= fx.speedMul || 1; spin *= fx.spinMul || 1; launch += fx.launchAdd || 0;
  let dir = 0;
  if (setup.slope === 'up') { launch += 0.85 * deg; spin *= 1 + 0.012 * deg; ball *= 1 - 0.004 * deg; dir -= 0.12 * deg; }
  if (setup.slope === 'down') { launch = Math.max(3, launch - 0.5 * deg); spin *= 1 - 0.01 * deg; ball *= 1 + 0.001 * deg; dir += 0.12 * deg; }
  if (sw.id === 'pitch' || sw.id === 'chip') { // a short shot is played to the pin: the lie changes launch, spin and roll, so the swing gets a touch longer or shorter to finish the same distance
    const key = [club.id, sw.id, setup.terrain, setup.slope, deg, pl.id].join('|');
    if (!reachMemo.has(key)) {
      const k = fixFor(club), tot = (bs, la, sp, roll) => { const f = fly({ ball: bs, launch: la, spin: sp, dir: 0, axis: 0 }), end = f.pts[f.pts.length - 1]; return bounceRoll({ t: f.t, x: end.x * k, y: 0, z: 0, v: f.v, w: f.w }, () => 'green', roll).x; };
      const pb = partialBase(club, sw), want = tot(pb.ball * pl.speed, pb.launch, pb.spin, 1);
      let lo = 0.6, hi = 1.8; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (tot(ball * m, launch, spin, fx.rollMul || 1) < want) lo = m; else hi = m; }
      reachMemo.set(key, (lo + hi) / 2);
    }
    const m = reachMemo.get(key); ball *= m; cs *= m;
  }
  let face = sidehillFace(club, setup.slope, deg), path = 0;
  // intended shape and trajectory (only on full swings)
  const shaping = club.tour && shapingAllowed(setup);
  const shape = shaping ? SHAPES.find(x => x.id === setup.shape) || SHAPES[0] : SHAPES[0];
  face += shape.face; path += shape.path;
  if (shape.id === 'hook') { launch -= 1.5; spin *= 0.9; } if (shape.id === 'slice') { launch += 1.5; spin *= 1.1; ball *= 0.97; }
  const tf = shaping && trajFor(club), traj = tf ? tf.opts.find(o => o.id === setup.traj) || tf.opts[0] : null;
  if (traj && traj.id !== 'normal') { launch += traj.launch || 0; spin *= traj.spin || 1; ball *= traj.ball || 1; attack += traj.attack || 0; }
  return { club, ter, pl, cs, ball, launch, spin, attack, dir, face, path, deg, shape, traj, sw };
}

/** The ideal aim (deg, + = aim right) that cancels the expected sidehill / slope curve. */
export function idealAim(setup) {
  const b = baseLaunch(setup);
  if (!b.club.tour) return 0;
  const sh = shapeFrom(b, b.face, b.path);
  const f = fly({ ball: b.ball, launch: b.launch, spin: b.spin, dir: b.dir + sh.start, axis: sh.axis });
  return -Math.atan2(f.pts[f.pts.length - 1].z, f.pts[f.pts.length - 1].x) / D2R;
}

function shapeFrom(b, face, path) {
  const wF = b.club.type === 'driver' ? 0.85 : b.club.type === 'wedge' ? 0.7 : 0.76;
  const start = wF * face + (1 - wF) * path;
  const dyn = Math.max(6, b.launch * 1.25);
  const axis = Math.atan2(Math.sin((face - path) * D2R), Math.sin(dyn * D2R)) / D2R;
  return { start, axis };
}

const STRIKES = { pure: 'Pure strike', fat: 'Hit it fat', thin: 'Caught it thin', toe: 'Off the toe', heel: 'Off the heel', flyer: 'Flyer lie' };
const SHORT_STRIKES = { pure: 'Clean strike', fat: 'Chunked it', thin: 'Caught it thin', flyer: 'Jumped out of the grass' };

/** Draw one swing outcome. Returns launch numbers and a strike label. */
// Spread of a tour-level full swing with an iron, hybrid or wedge: face and path (deg) and ball speed (share).
// Set so average proximity matches the tour's approach stats [8]; see the checks in test/golf-physics.test.js.
const IRON_FACE_SD = 1.1, IRON_PATH_SD = 1.3, IRON_SPEED_SD = 0.017;
// A heavy strike off turf costs [base, extra at its worst] of the ball speed: well short of the green, not half way
// there. Sand and thick grass take far more (TERRAINS fx.fat). Our own estimate.
const FAT_TURF = [0.04, 0.1];

export function drawShot(setup, r) {
  const b = baseLaunch(setup);
  const { club, ter, pl } = b; const fx = ter.fx || {};
  const disp = pl.disp * (fx.dispMul || 1) * (b.shape.dispMul || 1) * ((b.traj && b.traj.dispMul) || 1) * (setup.slope === 'flat' ? 1 : 1 + 0.025 * b.deg);
  const isD = club.type === 'driver' || club.type === 'wood';
  const sw = b.sw, short = sw.id === 'pitch' || sw.id === 'chip';
  // face and path are correlated in real swings (a closed face usually comes with an in-to-out path)
  const faceSd = (isD ? 1.25 : short ? 0.8 : IRON_FACE_SD) * disp, pathSd = (isD ? 1.2 : short ? 0.95 : IRON_PATH_SD) * disp;
  const fN = gauss(r) * faceSd;
  let face = b.face + fN, path = b.path + 0.6 * fN + gauss(r) * pathSd;
  // aim: the golfer lines up to cancel the expected lie curve
  const aim = setup.aim || 0;
  // a partial swing is judged by feel, so its speed varies far more from swing to swing than a full swing's does
  const lieSd = short ? ({ rough: 1.4, divot: 1.3, hardpan: 1.15, firstcut: 1.1 }[setup.terrain] || 1) : 1; // touch is harder to judge when grass grabs the hosel or the lie is bare
  let ball = b.ball * (1 + gauss(r) * (sw.speedSd || (isD ? 0.012 : IRON_SPEED_SD)) * lieSd * Math.sqrt(pl.disp)), launch = b.launch + gauss(r) * (sw.launchSd || 0.8) * Math.sqrt(pl.disp), spin = b.spin * (1 + gauss(r) * (short ? 0.1 : 0.07) * Math.sqrt(pl.disp));
  let strike = 'pure';
  const mh = { ...(fx.mishit || { fat: 0.02, thin: 0.02, toe: 0.04, heel: 0.03 }) };
  if (sw.id !== 'full') { mh.fat = (mh.fat || 0) * sw.mis; mh.thin = (mh.thin || 0) * sw.mis; if (short) mh.toe = mh.heel = 0; } // a short swing has less to go wrong; the misses that remain are the chunk and the skull
  const slopeBoost = 1 + 0.04 * b.deg;
  if (setup.slope === 'below') { mh.thin = (mh.thin || 0) * 1.6; mh.toe = (mh.toe || 0) * 1.6; }
  if (setup.slope === 'above') { mh.heel = (mh.heel || 0) * 1.5; mh.fat = (mh.fat || 0) * 1.4; }
  if (setup.slope === 'down') { mh.thin = (mh.thin || 0) * 1.5; mh.fat = (mh.fat || 0) * 1.3; }
  if (setup.slope === 'up') { mh.fat = (mh.fat || 0) * 1.5; }
  let u = r(), acc = 0;
  for (const k of ['fat', 'thin', 'toe', 'heel']) { acc += (mh[k] || 0) * pl.mishit * slopeBoost; if (u < acc) { strike = k; break; } }
  if (strike === 'pure' && fx.flyer && r() < fx.flyer.p * (short ? 0.4 : 1)) { strike = 'flyer'; spin *= short ? 1 - (1 - fx.flyer.spinMul) * 0.6 : fx.flyer.spinMul; ball *= short ? 1 + (fx.flyer.speedMul - 1) * 0.6 : fx.flyer.speedMul; launch -= 0.5; } // grass between face and ball matters less at chipping speed
  const sev = 0.5 + r() * 0.5;
  if (strike === 'fat') { const [f0, f1] = short ? [0.25, 0.3] : fx.fat || FAT_TURF; ball *= 1 - (f0 + f1 * sev); spin *= 0.85; launch += 1.5; }
  if (strike === 'thin' && short) { ball *= 1.08 + 0.22 * sev; launch = Math.max(3, launch * 0.5); spin *= 0.6; } // thin: the leading edge catches the ball low on its equator, so it comes out low and hot and runs past
  else if (strike === 'thin') { ball *= 1 - (0.05 + 0.12 * sev); launch -= 3 + 4 * sev; spin *= 0.55; }
  if (strike === 'toe') { ball *= 1 - (0.03 + 0.05 * sev); if (isD) face -= 1.5 * sev; spin *= isD ? 0.92 : 0.95; }
  if (strike === 'heel') { ball *= 1 - (0.03 + 0.05 * sev); if (isD) face += 1.5 * sev; spin *= isD ? 1.1 : 1.02; }
  const sh = shapeFrom({ ...b, launch }, face, path);
  return { ball, launch: Math.max(1, launch), spin: Math.max(short ? 200 : 500, spin), dir: b.dir + sh.start + aim, axis: sh.axis, face, path, strike, strikeName: (short && SHORT_STRIKES[strike]) || STRIKES[strike], cs: b.cs * (1 + gauss(r) * 0.01), attack: b.attack };
}

/** Course layout for a setup: where the pin/green is, in metres from the ball. */
const layMemo = new Map();
export function layout(setup) {
  const club = clubById(setup.club);
  if (setup.terrain === 'green') return { kind: 'putt', pin: (setup.puttFt || 10) * 0.3048, greenR: 14 };
  if (setup.terrain === 'gsbunker') return { kind: 'bunker', pin: 15 * YD, greenStart: 6 * YD, greenR: 12 * YD };
  const key = JSON.stringify({ ...setup, aim: 0 }); if (layMemo.has(key)) return layMemo.get(key);
  // reference: this club, this player, from a flat fairway (or tee for the driver)
  const ref = expected({ ...setup, terrain: club.type === 'driver' ? 'tee' : 'fairway', slope: 'flat', aim: 0 });
  const tf = trajFor(club), runner = tf && tf.label === 'Trajectory' && tf !== null && setup.traj === 'low' && (club.type !== 'iron' || club.id === '4i' || club.id === '5i'); // a stinger is a fairway shot that runs
  const green = !(club.type === 'driver' || club.id === '3W' || runner);
  let lay;
  // a chip is played from a couple of steps off the putting surface: the green starts 2 yd in front of the ball
  if (swingFor(setup).id === 'chip') lay = { kind: 'green', pin: ref.total, carryRef: ref.carry, greenR: (ref.total - 2 * YD) / 1.15, fairwayHalf: 16 * YD, patchR: 1.7 };
  else {
    lay = { kind: green ? 'green' : 'fairway', pin: ref.total, carryRef: ref.carry, greenR: 9.5 * YD, fairwayHalf: 16 * YD };
    // The golfer picked this club because it covers the distance from this lie: the pin sits where a clean strike
    // finishes (shorter off an upslope, longer with the run off a downslope), not at the flat-fairway number.
    // A pitch adjusts its swing to a fixed distance instead.
    if (swingFor(setup).id !== 'pitch') {
      const m = meanLanding({ ...setup, aim: idealAim(setup) }), roll = m.b.ter.fx.rollMul || 1;
      for (let i = 0; i < 8; i++) { const br = bounceRoll(m.land, surfFn(lay), roll), d = Math.hypot(br.x, br.z); if (Math.abs(d - lay.pin) < 0.3) break; lay.pin = i < 2 ? d : (lay.pin + d) / 2; }
    }
  }
  if (layMemo.size > 300) layMemo.clear();
  layMemo.set(key, lay); return lay;
}

function surfFn(lay) {
  return (x, z) => {
    if (lay.kind === 'bunker') { if (x < lay.greenStart) return 'sand'; return Math.hypot(x - lay.pin, z) < lay.greenR * 1.4 ? 'green' : 'rough'; }
    if (lay.kind === 'green') { if (Math.hypot((x - lay.pin) / 1.15, z) < lay.greenR) return 'green'; return Math.abs(z) < 16 * YD ? 'fairway' : 'rough'; }
    return Math.abs(z) < (lay.fairwayHalf || 16 * YD) ? 'fairway' : 'rough';
  };
}

/** Deterministic mean result (used for layout and for "what this setup should do"). */
function meanLanding(setup) {
  const b = baseLaunch(setup);
  const sh = shapeFrom(b, b.face, b.path);
  const L = { ball: b.ball, launch: b.launch, spin: b.spin, dir: b.dir + sh.start + (setup.aim || 0), axis: sh.axis };
  const f = fly(L); const k = fixFor(b.club);
  const end = f.pts[f.pts.length - 1];
  return { b, f, k, L, land: { t: f.t, x: end.x * k, y: 0, z: end.z * k, v: f.v, w: f.w } };
}

export function expected(setup) {
  const { b, f, k, L, land } = meanLanding(setup);
  const surf = b.club.type === 'driver' || b.club.id === '3W' ? 'fairway' : 'green';
  const br = bounceRoll(land, () => surf, b.ter.fx.rollMul || 1);
  return { carry: f.carry * k, total: Math.hypot(br.x, br.z), apex: f.apex, launch: L };
}

/** Full shot: draws an outcome and returns everything needed to animate and score it. */
export function playShot(setup, r) {
  const lay = layout(setup);
  if (lay.kind === 'putt') return playPutt(setup, lay, r);
  if (lay.kind === 'bunker') return playExplosion(setup, lay, r);
  const shot = drawShot(setup, r);
  const club = clubById(setup.club), k = fixFor(club);
  const f = fly(shot);
  const pts = f.pts.map(p => ({ t: p.t, x: p.x * k, y: p.y, z: p.z * k }));
  const end = pts[pts.length - 1];
  const land = { t: f.t, x: end.x, y: 0, z: end.z, v: f.v, w: f.w };
  const surfAt = surfFn(lay);
  const br = bounceRoll(land, surfAt, (terrainById(setup.terrain).fx || {}).rollMul || 1);
  let rollPts = br.pts, rest = { x: br.x, z: br.z }, restT = br.t, dropped = false;
  const sw = swingFor(setup);
  if (lay.kind === 'green' && (sw.id === 'chip' || sw.id === 'pitch')) {
    // a chip or pitch rolling across the cup drops if it is on line and slow enough (same capture speed as a putt)
    for (let i = 1; i < rollPts.length; i++) {
      const a = rollPts[i - 1], q = rollPts[i]; if (a.y > 0.001 || q.y > 0.001) continue;
      const sp = Math.hypot(q.x - a.x, q.z - a.z) / Math.max(1e-3, q.t - a.t);
      if (Math.hypot(q.x - lay.pin, q.z) < 0.046 && sp < 1.5) { rollPts = rollPts.slice(0, i).concat([{ t: q.t, x: lay.pin, y: 0, z: 0 }, { t: q.t + 0.12, x: lay.pin, y: -0.06, z: 0 }]); rest = { x: lay.pin, z: 0 }; restT = q.t + 0.12; dropped = true; break; }
    }
  }
  const all = pts.concat(rollPts);
  const carry = Math.hypot(end.x, end.z), total = Math.hypot(rest.x, rest.z);
  const toPin = Math.hypot(rest.x - lay.pin, rest.z);
  return { kind: lay.kind, lay, shot, pts: all, landT: f.t, restT, carry, total, apex: f.apex, offline: rest.z, landAngle: f.land,
    surface: surfAt(rest.x, rest.z), toPin, holed: dropped || (lay.kind === 'green' && toPin < 0.06 && r() < 0.5) };
}

function playExplosion(setup, lay, r) {
  const club = clubById(setup.club), pl = PLAYERS.find(p => p.id === setup.player) || PLAYERS[0];
  // sand taken (inches behind the ball). Ideal 1.5"; spread grows with handicap.
  const dsd = 0.38 * pl.disp * (setup.slope === 'down' ? 1 + 0.04 * slopeDeg(setup) : 1);
  const depth = 1.5 + gauss(r) * dsd;
  let strike = 'pure', ball = 26.8, launch = 35, spin = 5600;
  if (club.id === 'LW') { launch += 4; ball *= 0.94; spin += 400; }
  if (club.id === 'GW') { launch -= 6; ball *= 1.08; spin -= 900; }
  const deg = slopeDeg(setup);
  if (setup.slope === 'up') launch += 0.8 * deg; if (setup.slope === 'down') launch -= 0.5 * deg;
  ball *= 1 - 0.32 * (depth - 1.5); spin *= 1 - 0.25 * (depth - 1.5);
  if (depth < 0.35) { strike = 'thin'; ball = 70 + r() * 15; launch = 7 + r() * 5; spin = 2500; }
  else if (depth > 2.75) { strike = 'fat'; ball *= 0.55; launch += 6; }
  const shot = { ball, launch, spin: Math.max(1500, spin), dir: gauss(r) * 2 * pl.disp, axis: gauss(r) * 3, strike, strikeName: strike === 'pure' ? `Splashed ${depth.toFixed(1)} in of sand` : STRIKES[strike], cs: club.tour[0] * pl.speed * 0.72, attack: -8, face: 22, path: -14, depth };
  const f = fly(shot, { y0: 0 });
  const pts = f.pts.map(p => ({ ...p }));
  const end = pts[pts.length - 1];
  const surfAt = surfFn(lay);
  const br = bounceRoll({ t: f.t, x: end.x, y: 0, z: end.z, v: f.v, w: f.w }, surfAt);
  const rest = { x: br.x, z: br.z };
  return { kind: 'bunker', lay, shot, pts: pts.concat(br.pts), landT: f.t, restT: br.t, carry: Math.hypot(end.x, end.z), total: Math.hypot(rest.x, rest.z), apex: f.apex, offline: rest.z, landAngle: f.land, surface: surfAt(rest.x, rest.z), toPin: Math.hypot(rest.x - lay.pin, rest.z) };
}

// ---- putting ---------------------------------------------------------------
const STIMP_DECEL = 0.52; // m/s^2, Stimp 11 (1.83 m/s ball rolls 11 ft)
function greenGrad(setup) {
  if (setup.slope === 'flat') return [0, 0];
  const s = SEVERITY.find(s => s.id === setup.sev) || SEVERITY[0]; const g = s.pct / 100 * G * 5 / 7;
  return { up: [-g, 0], down: [g, 0], above: [0, -g], below: [0, g] }[setup.slope] || [0, 0];
}
/** Roll a putt. Returns path points and whether it dropped. */
export function rollPutt(v0, aimDeg, hole, grad, bumps = null, capture = true) {
  let x = 0, z = 0, vx = v0 * Math.cos(aimDeg * D2R), vz = v0 * Math.sin(aimDeg * D2R), t = 0; const dt = 1 / 120;
  const pts = [{ t: 0, x: 0, y: 0, z: 0 }]; let best = { d: 1e9, v: 0, side: 0 }; let holed = false;
  for (let i = 0; i < 120 * 30; i++) {
    const v = Math.hypot(vx, vz); if (v < 0.015) break;
    let ax = -STIMP_DECEL * vx / v + grad[0], az = -STIMP_DECEL * vz / v + grad[1];
    if (bumps) { const b = bumps(t); az += b; }
    vx += ax * dt; vz += az * dt; x += vx * dt; z += vz * dt; t += dt;
    if (i % 2) pts.push({ t, x, y: 0, z });
    const d = Math.hypot(x - hole, z);
    if (d < best.d) best = { d, v: Math.hypot(vx, vz), side: Math.sign((x - hole) * 0 + z * Math.sign(vx || 1)) };
    if (capture && d < 0.054 * Math.max(0.15, 1 - (Math.hypot(vx, vz) / 1.65) ** 2) ) { holed = true; pts.push({ t: t + 0.08, x: hole, y: -0.04, z: 0 }); break; }
  }
  return { pts, x, z, t, holed, best };
}
/** The ideal read: aim and pace so a perfect stroke dies about 17 in past the hole. */
const puttMemo = new Map();
export function idealPutt(D, grad) {
  const key = D.toFixed(3) + '|' + grad.map(g => g.toFixed(4)).join(',');
  if (!puttMemo.has(key)) puttMemo.set(key, idealPuttSolve(D, grad));
  return puttMemo.get(key);
}
function idealPuttSolve(D, grad) {
  // pace: the speed at the hole that would roll 17 in (0.43 m) past it on this slope, so a downhill putt arrives softer and an uphill one firmer
  const target = Math.sqrt(2 * Math.max(0.12, STIMP_DECEL - grad[0]) * 0.43);
  let lo = 0.3, hi = 9, v0 = 2, aim = 0;
  for (let k = 0; k < 28; k++) {
    v0 = (lo + hi) / 2;
    let a0 = -25, a1 = 25;
    for (let j = 0; j < 30; j++) { aim = (a0 + a1) / 2; const rp = rollPutt(v0, aim, D, grad, null, false); const sgn = signedMiss(rp.pts, D); if (sgn > 0) a1 = aim; else a0 = aim; }
    const rp = rollPutt(v0, aim, D, grad, null, false);
    if (rp.best.v < target || rp.best.d > 0.05 && Math.hypot(rp.x, rp.z) < D) lo = v0; else hi = v0;
  }
  return { v0, aim };
}
function signedMiss(pts, D) { // + = passes right (positive z) of the hole at its closest approach
  let best = 1e9, s = 0; for (const p of pts) { const d = Math.hypot(p.x - D, p.z); if (d < best) { best = d; s = p.z; } } return s;
}
function playPutt(setup, lay, r) {
  const pl = PLAYERS.find(p => p.id === setup.player) || PLAYERS[0];
  const grad = greenGrad(setup), D = lay.pin;
  const ideal = idealPutt(D, grad);
  const readErr = gauss(r) * (0.12 + 0.05 * pl.disp) * ideal.aim; // misjudged break
  // Start-line spread in degrees, fitted so flat tour-level putts drop about 77% from 5 ft, 40% from 10 ft,
  // 15% from 20 ft and 4% from 40 ft (SOURCES [7] in data.js).
  // Slope along the line: a downhill putt arrives slower, so the hole plays bigger, but a slow, dying ball is also
  // pushed off line more by the green and by any misread. On tour, downhill putts are holed a little less often
  // than uphill ones; the two factors below are our own estimate, fitted to keep uphill near the flat rate and
  // downhill a few points under it.
  const along = grad[0], lineMul = along > 0 ? 1 + 2.5 * along : 1 + 0.6 * along;
  const aim = ideal.aim + readErr + gauss(r) * pl.putt.ang * Math.max(0.9, 1.36 - 0.3 / (D * D)) * lineMul;
  const v0 = ideal.v0 * (1 + gauss(r) * pl.putt.spd * (0.8 + D / 25));
  const bumpSd = 0.01 + 0.006 * pl.disp; const phase = r() * 6.28, f2 = 1 + r();
  const bumps = t => bumpSd * Math.sin(phase + t * 3.1 * f2) * 0.6 + bumpSd * Math.sin(phase * 1.7 + t * 7.3) * 0.4;
  const rp = rollPutt(v0, aim, D, grad, bumps, true);
  const rest = rp.holed ? { x: D, z: 0 } : { x: rp.x, z: rp.z };
  return { kind: 'putt', lay, ideal, shot: { v0, aim, strike: rp.holed ? 'holed' : 'miss', strikeName: rp.holed ? 'Holed it' : 'Missed', grad }, pts: rp.pts.map(p => ({ ...p, y: p.y || 0 })), landT: 0, restT: rp.t + 0.1, carry: 0, total: Math.hypot(rest.x, rest.z), offline: rest.z, toPin: rp.holed ? 0 : Math.hypot(rest.x - D, rest.z), holed: rp.holed };
}

/** Run n shots and summarise the odds of this setup. */
export function odds(setup, n = 400, seed = 7) {
  const r = rng(seed); const res = [];
  for (let i = 0; i < n; i++) res.push(playShot(setup, r));
  const lay = res[0].lay;
  const pct = f => Math.round(100 * res.filter(f).length / n);
  const avg = f => res.reduce((s, x) => s + f(x), 0) / n;
  const out = { n, lay, dots: res.map(x => ({ x: x.pts[x.pts.length - 1].x, z: x.pts[x.pts.length - 1].z, s: x.shot.strike })) };
  if (lay.kind === 'putt') { out.made = pct(x => x.holed); out.inside3 = pct(x => x.holed || x.toPin < 0.9144); out.long6 = pct(x => !x.holed && x.toPin > 1.83); out.avgLeft = avg(x => x.toPin); }
  else if (lay.kind === 'fairway') { out.fairway = pct(x => x.surface === 'fairway'); out.avgTotal = avg(x => x.total); out.sdOff = Math.sqrt(avg(x => x.offline ** 2)); }
  else { out.green = pct(x => x.surface === 'green'); out.avgProx = avg(x => x.toPin); out.holed = 100 * res.filter(x => x.holed).length / n; out.inside6 = pct(x => x.holed || x.toPin < 1.83); out.mishit = pct(x => x.shot.strike !== 'pure' && x.shot.strike !== 'flyer'); out.flyer = pct(x => x.shot.strike === 'flyer'); }
  out.pure = pct(x => x.shot.strike === 'pure');
  return out;
}

export { CLUBS };
