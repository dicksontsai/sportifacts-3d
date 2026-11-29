// Golf ball physics: the flight, bounce and roll of the one ideal shot each setup plays.
//
// Sources are listed in SOURCES in data.js; numbers in square brackets are its ids.
// Flight: 3D integration with drag and Magnus lift that both rise with the spin ratio [3].
// The coefficients are our own fit, chosen so the tour launch numbers (ball speed, launch,
// spin) reproduce the tour carry for driver to pitching wedge within about 4 yards [1];
// a per-club carry factor removes the rest.
// Nothing is drawn at random: every swing in the lab goes to plan, so a setup always plays the
// same shot and a straight shot flies straight.
import { CLUBS, clubById, terrainById, PLAYERS, SEVERITY, YD, SHAPES, trajFor, shapingAllowed, swingFor } from './data.js';

const D2R = Math.PI / 180, MPH = 0.44704, R = 0.02134, M = 0.04593, RHO = 1.2, AREA = Math.PI * R * R, G = 9.81;
const AERO = { cd0: 0.2, cd1: 0.15, cl: 0.5, cle: 0.5, tau: 30, cdl: 0.5, vc: 45 }; // cdl: extra drag below vc m/s (drag rises as the ball slows)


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
  if (!(carryYd > 0)) return 1;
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

/** Launch numbers for a setup when the swing goes to plan. */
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
  ball *= fx.speedMul || 1; spin *= fx.spinMul || 1; launch += fx.launchAdd || 0; attack += fx.attackAdd || 0;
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
  const shaping = shapingAllowed(setup);
  const shape = shaping ? SHAPES.find(x => x.id === setup.shape) || SHAPES[0] : SHAPES[0];
  face += shape.face; path += shape.path;
  if (shape.id === 'hook') { launch -= 1.5; spin *= 0.9; } if (shape.id === 'slice') { launch += 1.5; spin *= 1.1; ball *= 0.97; }
  const tf = shaping && trajFor(club), traj = tf ? tf.opts.find(o => o.id === setup.traj) || tf.opts[0] : null;
  if (traj && traj.id !== 'normal') { launch += traj.launch || 0; spin *= traj.spin || 1; ball *= traj.ball || 1; attack += traj.attack || 0; }
  return { club, ter, pl, cs, ball, launch, spin, attack, dir, face, path, deg, shape, traj, sw };
}

/** The ideal aim (deg, + = aim right): the line that brings a curving shot (sidehill lie, draw, fade) to rest on
 *  the target line. Turning the aim turns the whole flight and roll with it, so one pass is exact. */
export function idealAim(setup) {
  const b = baseLaunch(setup);
  const sh = shapeFrom(b, b.face, b.path);
  const f = fly({ ball: b.ball, launch: b.launch, spin: b.spin, dir: b.dir + sh.start, axis: sh.axis }), k = fixFor(b.club), end = f.pts[f.pts.length - 1];
  const surf = b.club.type === 'driver' || b.club.id === '3W' ? 'fairway' : 'green';
  const br = bounceRoll({ t: f.t, x: end.x * k, y: 0, z: end.z * k, v: f.v, w: f.w }, () => surf, (b.ter.fx || {}).rollMul || 1);
  return -Math.atan2(br.z, br.x) / D2R;
}

function shapeFrom(b, face, path) {
  const wF = b.club.type === 'driver' ? 0.85 : b.club.type === 'wedge' ? 0.7 : 0.76;
  const start = wF * face + (1 - wF) * path;
  const dyn = Math.max(6, b.launch * 1.25);
  const axis = Math.atan2(Math.sin((face - path) * D2R), Math.sin(dyn * D2R)) / D2R;
  return { start, axis };
}

/** The one shot a setup plays: the swing goes to plan, so the launch is the setup's own numbers with nothing
 *  drawn at random. A straight shot from a flat lie leaves on the target line with no sidespin. */
function idealShot(setup) {
  const b = baseLaunch(setup), sh = shapeFrom(b, b.face, b.path);
  return { ball: b.ball, launch: b.launch, spin: b.spin, dir: b.dir + sh.start + (setup.aim || 0), axis: sh.axis, face: b.face, path: b.path, cs: b.cs, attack: b.attack };
}

// The target (lay.pin) is where the ideal shot stops. The hole, or the fairway marker, stands this far past it on the
// same line, so the ball finishes a short tap-in away with the flag in view instead of sitting on top of the cup.
export const HOLE_PAST = 0.45;

/** Course layout for a setup: where the target is, in metres from the ball. */
const layMemo = new Map();
export function layout(setup) {
  const club = clubById(setup.club);
  const key = JSON.stringify({ ...setup, aim: 0 }); if (layMemo.has(key)) return layMemo.get(key);
  if (setup.terrain === 'gsbunker') { // the golfer picked this wedge for this pin: it sits where a clean splash finishes (about 15 yd with a sand wedge)
    const f = fly({ ...explosionLaunch(setup, 1.5), dir: 0, axis: 0 }, { y0: 0 }), end = f.pts[f.pts.length - 1];
    const lay = { kind: 'bunker', pin: bounceRoll({ t: f.t, x: end.x, y: 0, z: 0, v: f.v, w: f.w }, () => 'green').x, greenStart: 6 * YD, greenR: 12 * YD };
    layMemo.set(key, lay); return lay;
  }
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
// The flight is drawn with its length scaled by the club's carry factor k, so the angle the ball comes down at is
// the model's own angle scaled the same way. This is the landing angle the lab shows.
const landDrawn = (f, k) => Math.atan(Math.tan(f.land * D2R) / k) / D2R;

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

/** What a clean strike with this setup reads on a shot tracker: the delivery and flight numbers to practise toward.
 *  Face and path are measured from the line the golfer aims along; dir is how far an uphill or downhill lie turns
 *  both (add setup.aim and dir for the target line). */
export function reference(setup) {
  const lay = layout(setup);
  if (lay.kind === 'bunker') {
    const L = explosionLaunch(setup, 1.5), f = fly({ ...L, dir: 0, axis: 0 }, { y0: 0 }), end = f.pts[f.pts.length - 1];
    const br = bounceRoll({ t: f.t, x: end.x, y: 0, z: end.z, v: f.v, w: f.w }, surfFn(lay));
    return { ...L, dir: 0, carry: Math.hypot(end.x, end.z), total: Math.hypot(br.x, br.z), apex: f.apex, land: f.land };
  }
  const { b, f, k, land } = meanLanding(setup), br = bounceRoll(land, surfFn(lay), b.ter.fx.rollMul || 1);
  return { cs: b.cs, ball: b.ball, launch: b.launch, spin: b.spin, attack: b.attack, face: b.face, path: b.path, dir: b.dir, carry: f.carry * k, total: Math.hypot(br.x, br.z), apex: f.apex, land: landDrawn(f, k) };
}

/** Full shot: the ideal shot for the setup, with everything needed to animate it and report its numbers. */
export function playShot(setup) {
  const lay = layout(setup);
  if (lay.kind === 'bunker') return playExplosion(setup, lay);
  const shot = idealShot(setup);
  const club = clubById(setup.club), k = fixFor(club);
  const f = fly(shot);
  const pts = f.pts.map(p => ({ t: p.t, x: p.x * k, y: p.y, z: p.z * k }));
  const end = pts[pts.length - 1];
  const surfAt = surfFn(lay);
  const br = bounceRoll({ t: f.t, x: end.x, y: 0, z: end.z, v: f.v, w: f.w }, surfAt, (terrainById(setup.terrain).fx || {}).rollMul || 1);
  return { kind: lay.kind, lay, shot, pts: pts.concat(br.pts), landT: f.t, restT: br.t, carry: Math.hypot(end.x, end.z), total: Math.hypot(br.x, br.z), apex: f.apex, offline: br.z, landAngle: landDrawn(f, k),
    curve: end.z - Math.tan(shot.dir * D2R) * end.x, surface: surfAt(br.x, br.z), toPin: Math.hypot(br.x - lay.pin - HOLE_PAST, br.z) };
}

// A greenside explosion: the sand throws the ball out, so launch depends on how much sand the club takes
// (inches behind the ball; 1.5 is the clean splash). The stance and path are open to the target, the face more so.
function explosionLaunch(setup, depth) {
  const club = clubById(setup.club), pl = PLAYERS.find(p => p.id === setup.player) || PLAYERS[0];
  let ball = 26.8, launch = 35, spin = 5600;
  if (club.id === 'LW') { launch += 4; ball *= 0.94; spin += 400; }
  if (club.id === 'GW') { launch -= 6; ball *= 1.08; spin -= 900; }
  const deg = slopeDeg(setup);
  if (setup.slope === 'up') launch += 0.8 * deg; if (setup.slope === 'down') launch -= 0.5 * deg;
  ball *= 1 - 0.32 * (depth - 1.5); spin *= 1 - 0.25 * (depth - 1.5);
  // the club swings along the open foot line and the face is opened from there, so it points just right of the target
  const ts = terrainById(setup.terrain).setup || {}, open = ts.stanceOpen || 0;
  return { ball, launch, spin: Math.max(1500, spin), cs: club.tour[0] * pl.speed * 0.72, attack: -8, face: (ts.faceOpen || 0) - open, path: -open };
}
function playExplosion(setup, lay) {
  const shot = { ...explosionLaunch(setup, 1.5), dir: 0, axis: 0, depth: 1.5 }; // the clean splash: 1.5 in of sand
  const f = fly(shot, { y0: 0 });
  const pts = f.pts.map(p => ({ ...p }));
  const end = pts[pts.length - 1];
  const surfAt = surfFn(lay);
  const br = bounceRoll({ t: f.t, x: end.x, y: 0, z: end.z, v: f.v, w: f.w }, surfAt);
  return { kind: 'bunker', lay, shot, pts: pts.concat(br.pts), landT: f.t, restT: br.t, carry: Math.hypot(end.x, end.z), total: Math.hypot(br.x, br.z), apex: f.apex, offline: br.z, landAngle: f.land, curve: 0, surface: surfAt(br.x, br.z), toPin: Math.hypot(br.x - lay.pin - HOLE_PAST, br.z) };
}
