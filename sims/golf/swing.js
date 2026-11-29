// The ideal swing for a setup, as keyframed body channels plus a swing-plane
// model for the hands and club.
//
// Hands and club ride a tilted plane that contains the target line and the
// golfer's hub (base of the neck). In that plane a lead-arm angle (phiA) and a
// club angle (phiC) describe a double pendulum: phi = 0 points down the plane at
// the ball, positive = backswing.
//
// Address and impact are SOLVED, not drawn. The club sits behind the ball at its
// lie angle, which fixes where the grip is; the golfer then stands and bends from
// the hips by whatever lets a straight lead arm hang to that grip. At impact the
// body settles until the straight lead arm reaches the (higher, more forward)
// grip again. So a change of club, ball position, lie or slope changes the whole
// posture consistently. The positions in between (P2..P6, P8..P10) are written as
// hand positions and shaft directions a coach would recognise and converted into
// the plane channels once, when the swing is built. All of this runs once per
// setup; each animation frame is only interpolation, two-bone IK and a few
// vector projections.
//
// Rig frame: ball at the origin, target along +X, golfer on the -Z side facing +Z.
import { THREE } from '../../lib/stage.js';
import { channels } from '../../lib/timeline.js';
import { clubById, terrainById, SEVERITY, IN, POSITIONS, SHAPES, trajFor, shapingAllowed, swingFor } from './data.js';
import { sidehillFace, idealAim, idealPutt } from './physics.js';
import { DIMS } from '../../lib/figure.js';
const LEG_Y = DIMS.thigh + DIMS.shin + DIMS.ankleH - DIMS.hipY; // hips over straight legs
const ARM = DIMS.upper + DIMS.fore; // shoulder to wrist, straight
// How the hands hold the club. The wrist joint is not on the shaft: the hand wraps the grip a few
// cm below the wrist, so the arm reaches the grip point with that much to spare.
export const BUTT = 0.055;   // butt of the grip to the middle of the lead hand
export const GAP = 0.07;     // lead-hand grip point to trail-hand grip point (overlapping grip)
const HAND = 0.075;          // wrist joint to the middle of the grip it holds
const REACH = ARM * 0.995 + HAND; // shoulder to grip point with the arm straight but not locked
const RMAX = ARM * 0.999 + HAND;
const PRO = 0.045;            // how far the trail shoulder blade can slide toward the grip (protraction)
const RMAX_T = RMAX + PRO;
const LPRO = 0.03;           // the lead shoulder is drawn toward the club by its pull through impact

const D2R = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PRE = 1.0; // seconds at address before the takeaway

export function ballLie(setup) {
  // centre height of the ball above the ground plane at the ball
  const t = setup.terrain;
  if (t === 'tee') return clubById(setup.club).type === 'driver' ? 0.056 : 0.03;
  return { rough: 0.012, divot: 0.006, firstcut: 0.024, gsbunker: 0.017, fwbunker: 0.02 }[t] ?? 0.0214;
}

export function slopeDeg(setup) { const s = SEVERITY.find(s => s.id === setup.sev) || SEVERITY[0]; return setup.slope === 'flat' ? 0 : setup.terrain === 'green' ? s.pct * 0.57 : s.deg; }

/** Everything about the setup that changes the motion, with the reason for each change. */
export function setupPlan(setup) {
  const club = clubById(setup.club), ter = terrainById(setup.terrain), ts = ter.setup || {};
  const deg = slopeDeg(setup), putt = club.type === 'putter';
  const p = {
    club, ter, deg, putt,
    ballPos: club.ballPos + (ts.ballPosAdd || 0), stance: club.stance, tau: club.tau, side: club.side,
    gripDown: (ts.gripDown || 0) * IN, swingLen: ts.swingLen || 1, finishLen: ts.finishLen || 1, steep: ts.steep || 0,
    hipQuiet: ts.hipQuiet || 1, faceOpen: ts.faceOpen || 0, stanceOpen: ts.stanceOpen || 0, handsAhead: ts.handsAhead || 0,
    knee: 0, aim: 0, rigTilt: 0, ground: 'flat'
  };
  { // intended trajectory changes the setup (ball position, swing and finish length, hands)
    const tf = club.tour && shapingAllowed(setup) && trajFor(club), tr = tf && tf.opts.find(o => o.id === setup.traj);
    if (tr && tr.id !== 'normal') { p.ballPos += tr.ballPos || 0; p.swingLen *= tr.swingLen || 1; p.finishLen *= tr.finishLen || 1; p.handsAhead += tr.handsAhead || 0; p.faceOpen += tr.faceOpen || 0; }
  }
  { // a half swing, pitch or chip has its own narrower, weight-forward setup
    const part = swingFor(setup);
    if (part.id !== 'full') {
      p.part = part; p.stance = part.stance || p.stance * part.stanceMul;
      p.ballPos = (part.ball != null ? part.ball : club.ballPos + part.ballAdd) + (ts.ballPosAdd || 0);
      p.handsAhead += part.handsAhead; p.gripDown += part.gripDown * IN; p.hipQuiet *= part.turn; p.stanceOpen += part.open || 0; p.lead = part.lead;
    }
  }
  if (setup.slope === 'up') { p.rigTilt = deg; p.ballPos += 0.02; p.swingLen *= 0.94; p.finishLen *= 0.85; }
  if (setup.slope === 'down') { p.rigTilt = -deg; p.ballPos -= 0.035; p.swingLen *= 0.92; p.finishLen *= 0.85; }
  if (setup.slope === 'above') { p.ground = 'above'; p.tau -= deg * 0.45; p.gripDown += Math.min(2, deg / 5) * IN; p.swingLen *= 0.92; p.hipQuiet *= 0.85; }
  if (setup.slope === 'below') { p.ground = 'below'; p.tau += deg * 0.4; p.knee += deg * 0.006; p.stance += 0.06; p.swingLen *= 0.88; p.hipQuiet *= 0.7; p.finishLen *= 0.85; }
  if (ts.dig) { p.knee += 0.015; p.sink = 0.015; }
  if (!putt && club.tour) {
    const a = idealAim({ ...setup, aim: 0 });
    p.aim = setup.terrain === 'gsbunker' ? 0 : a; // + = aim right
  }
  if (putt) {
    const D = (setup.puttFt || 10) * 0.3048;
    p.puttIdeal = idealPutt(D, greenGradForAim(setup));
    p.aim = p.puttIdeal.aim; // + = start right (toward +z)
  }
  // A shaped shot is set up, not manipulated: feet, hips and shoulders line up along the swing path, and the
  // clubface is set between that body line and the target. bodyAim and faceAim are degrees right of the pin.
  const shp = !putt && club.tour && shapingAllowed(setup) && SHAPES.find(x => x.id === setup.shape);
  p.bodyAim = p.aim + (shp ? shp.path : 0); p.faceAim = p.aim + (shp ? shp.face : 0);
  if (shp) p.faceOpen += shp.face - shp.path;
  return p;
}
function greenGradForAim(setup) {
  if (setup.slope === 'flat') return [0, 0];
  const s = SEVERITY.find(s => s.id === setup.sev) || SEVERITY[0]; const g = s.pct / 100 * 9.81 * 5 / 7;
  return { up: [-g, 0], down: [g, 0], above: [0, -g], below: [0, g] }[setup.slope];
}

/** Swing plane basis from hub C and clubhead target HT. */
function planeBasis(C, HT) {
  const th = Math.atan2(C.y - HT.y, HT.z - C.z);
  return { th, e1: V(1, 0, 0), e2: V(0, Math.sin(th), -Math.cos(th)), n: V(0, Math.cos(th), Math.sin(th)) };
}
const dirOf = (B, phi) => B.e2.clone().multiplyScalar(-Math.cos(phi * D2R)).add(B.e1.clone().multiplyScalar(-Math.sin(phi * D2R)));

/** Build the swing. fig: Figure (used to measure the hub for a pose). */
export function buildSwing(setup, fig) {
  const P = setupPlan(setup), club = P.club;
  const Lfull = club.len, Lg = Lfull - BUTT - P.gripDown; // lead-hand grip point to hosel
  const lieY = ballLie(setup);
  const isD = club.type === 'driver', isW = club.type === 'wood' || club.type === 'hybrid', wedge = club.type === 'wedge';
  const bunker = setup.terrain === 'gsbunker';
  // clubhead (hosel) targets at address and impact
  const heel = isD ? 0.062 : isW ? 0.05 : P.putt ? 0.045 : 0.036;
  const HTa = V(-0.032, bunker ? 0.025 : setup.terrain === 'fwbunker' ? 0.018 : isD ? Math.max(0, lieY - 0.035) : 0.0, -heel); // hover in sand (Rule 12.2b); a teed driver hovers level with the bottom of the ball
  const HTi = P.putt ? V(-0.03, 0.006, -heel)
    : bunker ? V(-0.04, -0.028, -heel)
    : isD ? V(-0.018, lieY - 0.028, -heel)
    : setup.terrain === 'tee' ? V(-0.012, lieY - 0.022, -heel)
    : V(-0.012, Math.min(0.004, lieY - 0.017), -heel);
  // hands target x (toward target) at address and impact: shaft lean
  // at address the hands sit in front of the lead thigh whatever the club, so the shaft leans toward the
  // target with the ball back (wedges) and slightly away from it with the ball forward (driver)
  const hxA = Math.min(0.095, (P.putt ? 0.02 : Math.max(-0.11, Math.min(0.06, 0.085 - P.ballPos))) + P.handsAhead * 0.01) - (bunker ? 0.04 : 0);
  const hxI = (isD ? 0.03 : isW ? 0.07 : wedge ? 0.12 : P.putt ? 0.025 : 0.12) + P.handsAhead * 0.012 - (bunker ? 0.05 : 0);

  let tauP = P.tau * 0.85, tauS = P.tau * 0.25; // mostly a hip hinge with a fairly straight back
  let kneeDrop = (P.putt ? 0.04 : 0.06) + P.knee + Math.max(0, P.stance - 0.4) * 0.12; // a wider stance sits lower
  const hipBack = 0.11 + P.tau * 0.0015;
  const sway = isD ? 0.05 : P.putt ? 0 : 0.05;

  // Body pose -> hub (neck base) in rig frame for given stance distance dz
  const inv = () => fig.root.parent ? new THREE.Matrix4().copy(fig.root.parent.matrixWorld).invert() : new THREE.Matrix4();
  const bodyAt = (pose, dz) => {
    applyBody(fig, P, pose, dz, { tauP, tauS, kneeDrop, hipBack });
    fig.root.updateMatrixWorld(true); if (fig.root.parent) fig.root.parent.updateMatrixWorld(true);
    return fig.j.neck.getWorldPosition(V()).applyMatrix4(inv()); // rig coordinates
  };
  const shoulder = side => fig.j['shoulder' + side].getWorldPosition(V()).applyMatrix4(inv());
  const lead = P.lead || 0; // weight set on the lead side (partial swings): the pelvis starts toward the target and stays there
  const addressPose = { hip: 0, chest: 0, sway: lead, side: P.side, lift: 0, tauK: 1 };
  const impactPose = P.putt ? addressPose : { hip: 40 * P.hipQuiet, chest: (isD ? 20 : 26) * P.hipQuiet, sway: lead + sway * P.hipQuiet * (P.part ? P.part.turn : 1), side: P.side + (isD ? 8 : 11) * (P.part ? P.part.turn : 1), lift: 0.015, tauK: 1 };
  if (bunker) Object.assign(impactPose, { hip: 32, chest: 22, sway: 0.06 });

  // ---- address: the club decides where the hands are, the body then stands where the arms reach ----
  // A club soled behind the ball puts the grip on a known line: the shaft rises at about the
  // club's lie angle (woods sit a little flatter than their stamped lie), leaning toward the
  // target by the hands-ahead amount. On a sidehill the sole follows the ground, so the shaft is
  // flatter with the ball above the feet and more upright with it below.
  const lieDrop = isD ? 13 : club.type === 'wood' ? 11 : club.type === 'hybrid' ? 7 : P.putt ? 0 : 5;
  const lamA = (club.lie - lieDrop + ((P.part && P.part.upright) || 0) + (P.ground === 'above' ? -P.deg : P.ground === 'below' ? P.deg : 0)) * D2R; // chipping, you stand closer with the shaft more upright
  const gripOn = (HT, hx, lam) => { const dx = hx - HT.x, r = Math.sqrt(Lg * Lg - dx * dx); return V(hx, HT.y + r * Math.sin(lam), HT.z - r * Math.cos(lam)); };
  const GA = gripOn(HTa, hxA, lamA), cdA = HTa.clone().sub(GA).normalize();
  // Posture is solved, not assumed: the lead arm hangs straight to the grip with the hands a set
  // distance outside the shoulders (more with longer clubs), and the spine bends from the hips by
  // whatever that takes. Longer club, higher hands, taller posture; wedge, more bend.
  const hang = (P.putt ? 0.03 : isD ? 0.27 : club.type === 'wood' ? 0.23 : club.type === 'hybrid' ? 0.19 : wedge ? 0.15 : 0.17) + ((P.part && P.part.hangAdd) || 0);
  let reachA = P.putt ? ARM * 0.88 + HAND : bunker ? REACH - 0.03 : REACH, dz = 0.8; // in sand the club hovers, so the arms hold it up a little short of straight
  const stand = tau => { // place the body for a spine bend; returns how far the lead shoulder is from a straight-arm reach
    tauP = tau * 0.85; tauS = tau * 0.25; bodyAt(addressPose, 1); dz = shoulder('L').z + 1 - GA.z + hang;
    bodyAt(addressPose, dz); return shoulder('L').distanceTo(GA) - reachA;
  };
  const solveTau = () => { let lo = 10, hi = 64; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (stand(m) > 0) lo = m; else hi = m; } P.tau = (lo + hi) / 2; return stand(P.tau); };
  const trailGap = () => shoulder('R').distanceTo(GA.clone().add(cdA.clone().multiplyScalar(GAP))) - (P.putt ? RMAX : RMAX_T); // putting arms are bent, so the trail arm only has to be able to reach
  for (let k = 0; k < 60; k++) {
    solveTau();
    // knees are the second lever: if even standing tall leaves the arms cramped (ball well below the
    // feet with the sole on the slope) come up out of the knees; if no amount of bend gets down to the grip, sit lower
    if (!P.putt && P.tau < 22 && kneeDrop > 0.035) { kneeDrop -= 0.01; continue; }
    if (!P.putt && P.tau > 50 && kneeDrop < 0.17) { kneeDrop += 0.01; continue; }
    // the trail hand is lower on the grip: the trail shoulder drops (spine tilts away from the target) to reach it
    const eT = trailGap(); if (eT <= 0.0005) break;
    if (addressPose.side < Math.min(P.side + 7, isD ? 13 : 11) + Math.max(0, hxA - 0.05) * 80) addressPose.side += Math.min(2, Math.max(0.3, eT * 150));
    else reachA -= Math.min(0.01, Math.max(0.002, eT * 0.6)); // still short: both arms soften a little
  }
  const C0 = bodyAt(addressPose, dz), B = planeBasis(C0, HTa);
  // express a solved grip point and shaft in the swing-plane channels the keyframes use
  const decomp = (G, C, HT) => {
    const v = G.clone().sub(C), x1 = v.dot(B.e1), x2 = v.dot(B.e2), c = HT.clone().sub(G).normalize(), bn = c.dot(B.n);
    return { phiA: Math.atan2(-x1, -x2) / D2R, a: Math.hypot(x1, x2), delta: -v.dot(B.n), phiC: Math.atan2(-c.dot(B.e1), -c.dot(B.e2)) / D2R, beta: bn / Math.sqrt(1 - bn * bn), hands: G, rL: 0 };
  };
  const A0 = { ...decomp(GA, C0, HTa), C: C0, B }; A0.rL = shoulder('L').distanceTo(GA);
  const addr = { shL: shoulder('L'), shR: shoulder('R'), GT: GA.clone().add(cdA.clone().multiplyScalar(GAP)), tau: P.tau, side: addressPose.side, reachA };
  const delta0 = A0.delta;
  // ---- impact: hands a touch higher than address (the shaft is steeper at impact), ahead of the
  // ball by the shaft lean; the body's height settles so the lead arm is straight to the grip ----
  let I, Ci, lamI = lamA + (P.putt ? 0 : 5 * D2R), GI = gripOn(HTi, hxI, lamI);
  if (P.putt) { Ci = C0; I = decomp(GI, Ci, HTi); I.rL = shoulder('L').distanceTo(GI); }
  else {
    // The straight lead arm has to reach hands that are now higher and further forward. The chest
    // stays down over the ball first (a touch more forward bend than address, which is what good
    // players do while the lead leg posts up), and only then does the body sit lower.
    const err = () => { bodyAt(impactPose, dz); return shoulder('L').distanceTo(GI) - REACH - LPRO; };
    const bis = (key, lo, hi) => { // err grows with lift, shrinks with forward bend
      const up = key === 'lift'; impactPose[key] = up ? lo : hi; if (err() > 0) return; impactPose[key] = up ? hi : lo; if (err() < 0) return;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; impactPose[key] = m; if ((err() > 0) === up) hi = m; else lo = m; }
    };
    for (let k = 0; k < 12; k++) {
      impactPose.tauK = 1; impactPose.lift = 0;
      if (err() < 0) { bis('lift', 0, 0.02); if (err() < -0.001) bis('tauK', 0.88, 1); } // arm would be cramped: the lead side posts up, then the chest comes up
      else { bis('tauK', 1, 1.06); if (err() > 0.001) { bis('lift', -0.03, 0); if (err() > 0.001) { bis('tauK', 1.06, 1.14); if (err() > 0.001) bis('lift', -0.09, -0.03); } } }
      const cdI = HTi.clone().sub(GI).normalize(), eT = shoulder('R').distanceTo(GI.clone().add(cdI.multiplyScalar(GAP))) - RMAX_T;
      if (eT <= 0.0005) break;
      impactPose.side += Math.min(2, Math.max(0.3, eT * 150)); // trail shoulder works down and under to stay on the grip
    }
    Ci = bodyAt(impactPose, dz); I = decomp(GI, Ci, HTi); I.rL = shoulder('L').distanceTo(GI);
  }
  const imp = { shL: shoulder('L'), shR: shoulder('R'), G: GI.clone(), pose: { ...impactPose } };
  const deltaI = I.delta;
  // ---- timing: 3:1 backswing to downswing (SOURCES [4] in data.js) ----
  const L = P.swingLen, F = P.finishLen;
  let keys, Tb, Td;
  if (P.putt) {
    // Stroke length follows the pace: the head has to reach v0 / 1.7 (ball speed over putter speed) in the 0.3 s
    // forward stroke, which on a 1.2 m pendulum is about 5.4 degrees of arc per m/s of ball speed. The arc is
    // measured from address, with the follow-through a little longer than the backstroke.
    const v0 = P.puttIdeal.v0; const back = Math.min(24, v0 * 5.4), top = A0.phiA + back, fin = I.phiA - back * 1.15;
    Tb = 0.6; Td = 0.3;
    const t1 = PRE, t4 = t1 + Tb, t7 = t4 + Td;
    const k = (t, phiA, ext = {}) => ({ t, phiA, phiC: phiA + (A0.phiC - A0.phiA), beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: -(phiA - A0.phiA) * 0.95, sway: 0, side: addressPose.side, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, drag: 0, rL: A0.rL, wL: 0, wB: 0, ...ext });
    keys = [k(0, A0.phiA), k(t1, A0.phiA), k(t1 + Tb * 0.5, A0.phiA + back * 0.55), k(t4, top), k(t4 + Td * 0.5, A0.phiA + back * 0.45), { ...k(t7, I.phiA), phiC: I.phiC, beta: I.beta }, k(t7 + Td * 0.9, fin), k(t7 + Td * 0.9 + 1.2, fin, { look: 1 })];
    var marks = [{ t: t1, id: 'P1' }, { t: t4, id: 'top', label: 'Top of stroke' }, { t: t7, id: 'P7' }, { t: t7 + Td * 0.9, id: 'P10', label: 'Finish of stroke' }];
    var impactT = t7;
  } else {
    Tb = P.part ? P.part.Tb : 0.8; Td = P.part ? P.part.Td : Tb / 3; // short-game tempo is nearer 2:1
    const t1 = PRE, t4 = t1 + Tb, t7 = t4 + Td;
    const hq = P.hipQuiet;
    // The in-between positions are written where a coach would describe them: where the hands are
    // relative to the base of the neck (x toward the target, y up, z toward the ball) and where the
    // shaft points. They are converted once, here, into the swing-plane channels that get interpolated.
    const near = (a, ref) => a + 360 * Math.round((ref - a) / 360);
    const hands = (v, ref) => { const x2 = v.dot(B.e2); return { phiA: near(Math.atan2(-v.x, -x2) / D2R, ref), a: Math.hypot(v.x, x2), delta: -v.dot(B.n) }; };
    const shaft = (x, y, z, ref) => { const c = V(x, y, z).normalize(), bn = c.dot(B.n); return { phiC: near(Math.atan2(-c.x, -c.dot(B.e2)) / D2R, ref), beta: bn / Math.sqrt(1 - bn * bn) }; };
    const hA = GA.clone().sub(C0), sA = addressPose.side, sI = impactPose.side;
    const big = Math.max(0, Math.min(1, (club.topArm - 110) / 18)); // 0 lob wedge .. 1 driver: longer club, longer and higher top
    const sig = Math.max(0, 270 - (90 + (club.topClub - 90) * L)) * D2R; // how far short of parallel the shaft stops
    const p2 = V(-0.28, hA.y + 0.08, hA.z - 0.05), p3 = V(-0.46, -0.20, -0.13);
    const p4 = p3.clone().lerp(V(-0.34 + 0.05 * big, 0.23 + 0.09 * big, -0.28 - 0.04 * big), Math.max(0, Math.min(1, (L - 0.55) / 0.45)));
    const p5 = V(-0.42, -0.04, -0.20).lerp(p4, 0.15), p6 = V(-0.14, hA.y + 0.10, hA.z - 0.02);
    const p8 = V(0.34, hA.y + 0.10, hA.z - 0.08), p9 = V(0.52, -0.02, -0.14);
    const g = Math.max(0, Math.min(1, (F - 0.45) / 0.5)); // 0 = held-off punch finish, 1 = full finish
    const p10 = V(0.42, -0.04, -0.22).lerp(V(-0.02, 0.12, -0.26), g), c10 = V(0, 0.95, -0.3).lerp(V(-0.5, -0.35, 0.8), g);
    const fin = { ...hands(p10, -150 * g - 100), ...shaft(c10.x, c10.y, c10.z, -200 - 110 * g), hip: 95 * hq * (0.7 + 0.3 * F), chest: 125 * F, sway: 0.2 * hq * F, side: -4, lift: Math.max(-0.02, kneeDrop - 0.03) * g, tauK: 0.4 + 0.6 * (1 - F) * 0.5, look: 1, heel: 84 * F, footYaw: 72 * F, drag: 0.15 * F };
    keys = [
      { t: 0, phiA: A0.phiA, phiC: A0.phiC, beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: 0, sway: 0, side: sA, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, drag: 0, rL: A0.rL, wL: 1, wB: 0 },
      { t: t1, phiA: A0.phiA, phiC: A0.phiC, beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: 0, sway: 0, side: sA, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, rL: A0.rL },
      { t: t1 + Tb * 0.32, rL: REACH, ...hands(p2, 30), ...shaft(-1, 0.02 + P.steep * 0.01, 0.04, 90), hip: -12 * hq, chest: -36 * L, sway: -0.012 * hq, side: sA * 0.8 },
      { t: t1 + Tb * 0.6, ...hands(p3, 80), ...shaft(-0.10, 0.85, -0.52 + P.steep * 0.01, 175), hip: -28 * hq * L, chest: -70 * L, sway: -0.022 * hq, side: sA * 0.55 },
      { t: t4, ...hands(p4, 140), ...shaft(Math.cos(sig), Math.sin(sig), 0.02, 250), hip: -44 * hq * L, chest: -92 * L, sway: -0.025 * hq, side: sA * 0.45, lift: 0.0 },
      { t: t4 + Td * 0.45, ...hands(p5, 100), ...shaft(0.35, 0.80, -0.48, 200), hip: -12 * hq, chest: -50 * L, sway: sway * 0.45 * hq, side: sA * 0.6, lift: -0.012 },
      { t: t4 + Td * 0.8, ...hands(p6, 40), ...shaft(-1, 0.0, -0.10, 95), hip: 16 * hq, chest: -16, sway: sway * 0.8 * hq, side: sI - 1, lift: -0.008, heel: 4 },
      { t: t7, phiA: I.phiA, phiC: I.phiC, beta: I.beta, delta: deltaI, a: I.a, hip: impactPose.hip, chest: impactPose.chest, sway: impactPose.sway, side: sI, lift: impactPose.lift, tauK: impactPose.tauK, look: 0, heel: 14, rL: I.rL },
      { t: t7 + Td * 0.15, rL: REACH, wB: 1, ...hands(p8, -40), ...shaft(1, 0.02, -0.10, -92), hip: 54 * hq, chest: 52, sway: sway * 1.1 * hq, side: sI - 1, lift: 0.01, tauK: 0.96, look: 0, heel: 30, footYaw: 8 * F, drag: 0.03 * F },
      { t: t7 + Td * 0.38, wL: 0, wB: 0, ...hands(p9, -95), ...shaft(0.15, 0.85, -0.5, -178), hip: 66 * hq, chest: 84 * F, sway: sway * 1.3 * hq, side: sA * 0.3, lift: 0.015, tauK: 0.8, look: 0.3, heel: 62 * F, footYaw: 40 * F, drag: 0.1 * F },
      { t: t7 + Td + 0.75, ...fin },
      { t: t7 + Td + 3.2, ...fin },
    ];
    var impactT = t7;
    var marks = [
      { t: t1, id: 'P1' }, { t: keys[2].t, id: 'P2' }, { t: keys[3].t, id: 'P3' }, { t: t4, id: 'P4' }, { t: keys[5].t, id: 'P5' },
      { t: keys[6].t, id: 'P6' }, { t: t7, id: 'P7' }, { t: keys[8].t, id: 'P8' }, { t: keys[9].t, id: 'P9' }, { t: keys[10].t, id: 'P10' }];
    if (P.part) {
      // Half swing, pitch, chip: the same path as the full swing, travelled only part of the way.
      // Back: address (0) -> shaft parallel (1) -> lead arm parallel (2). Through: impact (0) -> shaft
      // parallel (1) -> trail arm parallel (2). The hands and the wrist set can stop at different
      // points (a chip moves the hands with almost no wrist set). Both arms stay long throughout.
      const pt = P.part, CH = ['phiA', 'a', 'delta', 'phiC', 'beta'];
      const A = { phiA: A0.phiA, a: A0.a, delta: delta0, phiC: A0.phiC, beta: A0.beta }, Im = { phiA: I.phiA, a: I.a, delta: deltaI, phiC: I.phiC, beta: I.beta };
      const K2 = { ...hands(p2, 30), ...shaft(-1, 0.02, 0.04, 90) }, K3 = { ...hands(p3, 80), ...shaft(-0.10, 0.85, -0.52, 175) };
      const K6 = { ...hands(p6, 40), ...shaft(-1, 0.0, -0.10, 95) };
      const K8 = { ...hands(p8, -40), ...shaft(1, 0.02, -0.10, -92) }, K9 = { ...hands(p9, -95), ...shaft(0.15, 0.85, -0.5, -178) };
      const mix = (a, b, f) => Object.fromEntries(CH.map(n => [n, a[n] + (b[n] - a[n]) * f]));
      const at = (q0, q1, q2, x) => x <= 1 ? mix(q0, q1, x) : mix(q1, q2, x - 1);
      const pos = (q0, q1, q2, xH, xC) => { const h = at(q0, q1, q2, xH), c = at(q0, q1, q2, xC); return { phiA: h.phiA, a: h.a, delta: h.delta, phiC: c.phiC, beta: c.beta }; };
      const top = pos(A, K2, K3, pt.back, pt.hinge), end = pos(Im, K8, K9, pt.thru, pt.release);
      const fb = Math.min(1, 1 / pt.back), ft = Math.min(1, 1 / pt.thru), long = pt.back > 1.2, tf = t7 + Td * (0.8 + 0.35 * pt.thru);
      const still = { hip: 0, chest: 0, sway: lead, side: sA, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, drag: 0 };
      const fin = { ...end, rL: REACH, wL: 1, wB: 1, hip: pt.hipFin, chest: pt.chestFin, sway: impactPose.sway + 0.01, side: sA * 0.4, lift: 0.008, tauK: 0.97, look: 0.6, heel: pt.heelFin, footYaw: pt.yawFin, drag: 0 };
      keys = [
        { t: 0, ...A, ...still, rL: A0.rL, wL: 1, wB: 0 },
        { t: t1, ...A, ...still, rL: A0.rL },
        ...(long ? [{ t: t1 + Tb * fb * 0.85, ...K2, rL: REACH, hip: -pt.hipTop * 0.35, chest: -pt.chestTop * 0.5, side: sA * 0.85 }] : []),
        { t: t4, ...top, rL: REACH, hip: -pt.hipTop, chest: -pt.chestTop, side: sA * (1 - 0.2 * Math.min(1, pt.back / 2)) },
        ...(long ? [{ t: t4 + Td * (1 - 0.75 * fb), ...K6, hip: impactPose.hip * 0.35, chest: -pt.chestTop * 0.15, side: sI - 1, heel: 2 }] : []),
        { t: t7, ...Im, hip: impactPose.hip, chest: impactPose.chest, sway: impactPose.sway, side: sI, lift: impactPose.lift, tauK: impactPose.tauK, look: 0, heel: pt.heelFin * 0.25, rL: I.rL },
        ...(pt.thru > 1.2 ? [{ t: t7 + Td * ft * 0.6, ...K8, rL: REACH, wB: 1, hip: (impactPose.hip + pt.hipFin) / 2, chest: (impactPose.chest + pt.chestFin) * 0.55, side: sI - 1, lift: 0.008, tauK: 0.98, heel: pt.heelFin * 0.6, footYaw: pt.yawFin * 0.4 }] : []),
        { t: tf, ...fin },
        { t: tf + 0.6, ...fin, look: 1 },
        { t: tf + 3.0, ...fin, look: 1 },
      ];
      marks = [{ t: t1, id: 'P1', note: pt.setup.posture + '. ' + pt.setup.weight + '.' }, { t: t4, id: 'top', label: 'Top of the backswing', note: pt.notes.top }, { t: t7, id: 'P7', note: pt.notes.P7 }, { t: tf, id: 'P10', label: 'Finish', note: pt.notes.P10 }];
    }
  }
  // carry hold values forward for channels missing on a key
  const names = ['phiA', 'phiC', 'beta', 'delta', 'a', 'hip', 'chest', 'sway', 'side', 'lift', 'tauK', 'look', 'heel', 'footYaw', 'drag', 'rL', 'wL', 'wB'];
  for (let i = 1; i < keys.length; i++) for (const n of names) if (keys[i][n] == null) keys[i][n] = keys[i - 1][n];
  const sample = channels(keys);
  marks = marks.map(m => ({ ...(POSITIONS.find(p => p.id === m.id) || {}), ...m, label: m.label || (POSITIONS.find(p => p.id === m.id) || {}).name }));

  return { P, keys, sample, marks, impactT, Tb, Td, dz, B, Lg, Lfull, HTa, HTi, A0, I, lieY, tauP, tauS, kneeDrop, hipBack, addr, imp, lamA, lamI, sideA: addressPose.side, liftI: impactPose.lift, tauKI: impactPose.tauK, sideI: impactPose.side, reachA, swingEnd: keys[keys.length - 2].t };
}

/** Pose the body (no arms) for channel values s. Root is the rig-frame stance. */
const _q = [0, 1, 2, 3].map(() => new THREE.Quaternion()), AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
export function applyBody(fig, P, s, dz, k) {
  const j = fig.j;
  fig.root.position.set(-P.ballPos, groundAt(P, -dz), -dz);
  fig.root.rotation.set(0, 0, 0);
  j.torso.position.set((s.sway || 0) + 0.35 * Math.sin((s.side || 0) * D2R), LEG_Y - k.kneeDrop + (s.lift || 0), -k.hipBack * Math.max(0, 1 + 1.25 * ((s.tauK ?? 1) - 1)) + 0.1 * Math.sin(Math.max(0, (s.hip || 0) - 40) * D2R)); // standing up brings the hips back over the feet; past impact they turn around the lead hip, not the middle
  const tk = s.tauK ?? 1, hip = (s.hip || 0) * D2R, chest = (s.chest || 0) * D2R, side = (s.side || 0) * D2R;
  j.torso.quaternion.setFromAxisAngle(AZ, side * 0.55).multiply(_q[0].setFromAxisAngle(AX, k.tauP * tk * D2R)); // lean away from the target, then hinge forward: the trail shoulder drops, it does not swing back
  j.shoulderR.position.set(-DIMS.shX, DIMS.shY, -0.01); j.shoulderL.position.set(DIMS.shX, DIMS.shY, -0.01); // undo last frame's protraction
  j.pelvis.rotation.set(0, hip, 0);
  // The spine keeps its bend toward the ball while the body turns around it: each segment's
  // forward and side bend is set in the stance frame, and only the twist rides on the turn. (Bending
  // each segment in its own turned frame would swing the head a hand's width off the ball.)
  const mid = hip + (chest - hip) * 0.4, bend = k.tauS * tk * 0.5 * D2R;
  const seg = (g, before, sideK, after) => g.quaternion.copy(_q[0].setFromAxisAngle(AY, -before)).multiply(_q[2].setFromAxisAngle(AZ, side * sideK)).multiply(_q[1].setFromAxisAngle(AX, bend)).multiply(_q[3].setFromAxisAngle(AY, after));
  seg(j.spine, hip, 0.2, mid); seg(j.chest, mid, 0.25, chest);
}
export function groundAt(P, z) {
  const sink = P.sink || 0; // feet wiggled into sand
  if (P.ground === 'above') return z * Math.tan(P.deg * D2R) - sink;   // ground falls toward the golfer
  if (P.ground === 'below') return -z * Math.tan(P.deg * D2R) - sink;  // ground rises toward the golfer
  return -sink;
}

/** Full pose at time t: body, legs, arms, head; returns club transform data. */
export function poseAt(sw, fig, t, lookTarget) {
  const s = sw.sample(t), P = sw.P, B = sw.B;
  applyBody(fig, P, s, sw.dz, sw);
  fig.root.updateMatrixWorld(true);
  const C = fig.j.neck.getWorldPosition(V());
  // rig-frame -> fig.root parent frame: caller keeps fig.root's parent = rig group, so world = rig * local.
  // We work in rig coordinates by converting via the parent's inverse.
  const toRig = fig.root.parent ? new THREE.Matrix4().copy(fig.root.parent.matrixWorld).invert() : new THREE.Matrix4();
  const toWorld = fig.root.parent ? fig.root.parent.matrixWorld : new THREE.Matrix4();
  const Cr = C.clone().applyMatrix4(toRig);
  const u = dirOf(B, s.phiA);
  const handsR = Cr.clone().add(u.multiplyScalar(s.a)).sub(B.n.clone().multiplyScalar(s.delta));
  const cd = dirOf(B, s.phiC).add(B.n.clone().multiplyScalar(s.beta)).normalize();
  // Arms. Through the backswing and down to impact the lead arm stays straight, so the grip rides
  // a sphere around the lead shoulder (rL); just after impact both arms are straight (wB), which
  // pins the grip to the circle both arms can reach. Past that the keyframes place the hands and
  // the arms fold. A hand is never asked to reach past its arm: the hands come in instead.
  const shL = fig.j.shoulderL.getWorldPosition(V()).applyMatrix4(toRig), shR = fig.j.shoulderR.getWorldPosition(V()).applyMatrix4(toRig);
  const cT = shR.clone().sub(cd.clone().multiplyScalar(GAP)); // where the lead grip point sits when the trail arm is the limit
  if (s.wL > 0) { const d = handsR.clone().sub(shL), L = d.length(); handsR.copy(shL).add(d.multiplyScalar((L + (s.rL - L) * s.wL) / L)); }
  { const e = Math.min(LPRO, handsR.distanceTo(shL) - RMAX); if (e > 0) { shL.add(handsR.clone().sub(shL).normalize().multiplyScalar(e)); fig.j.shoulderL.position.copy(fig.j.shoulderL.parent.worldToLocal(shL.clone().applyMatrix4(toWorld))); } }
  if (s.wB > 0) {
    const ax = cT.clone().sub(shL), d = ax.length(); ax.multiplyScalar(1 / d);
    const m = shL.clone().add(ax.clone().multiplyScalar(d / 2)), p = handsR.clone().sub(m); p.sub(ax.clone().multiplyScalar(p.dot(ax)));
    handsR.lerp(m.add(p.normalize().multiplyScalar(Math.sqrt(Math.max(1e-6, REACH * REACH - d * d / 4)))), s.wB);
  }
  for (let k = 0; k < 3; k++) {
    const eL = handsR.distanceTo(shL) - RMAX; if (eL > 0) handsR.add(shL.clone().sub(handsR).normalize().multiplyScalar(eL));
    const eR = handsR.distanceTo(cT) - RMAX_T; if (eR > 0) handsR.add(cT.clone().sub(handsR).normalize().multiplyScalar(eR));
  }
  const headR = handsR.clone().add(cd.clone().multiplyScalar(sw.Lg));
  // face: square to the arc, then opened by the setup
  const tan = B.e1.clone().multiplyScalar(Math.cos(s.phiC * D2R)).sub(B.e2.clone().multiplyScalar(Math.sin(s.phiC * D2R)));
  let f = tan.sub(cd.clone().multiplyScalar(tan.dot(cd))).normalize();
  if (P.faceOpen) f.applyAxisAngle(cd, P.faceOpen * D2R);
  // legs: feet planted (trail heel lifts and pivots in the finish)
  const W = p => p.clone().applyMatrix4(toWorld);
  const rootR = fig.root.position.clone();
  const half = P.stance / 2;
  const footL = V(rootR.x + half, groundAt(P, rootR.z), rootR.z), footR = V(rootR.x - half + (s.drag || 0), groundAt(P, rootR.z), rootR.z); // drag: trail toe pulled toward the lead foot in the finish
  const ah = 0.075;
  const flareL = 22 * D2R, flareR = (8 - (s.footYaw || 0)) * D2R; // + toward target for the lead foot
  const ankleL = footL.clone().add(V(0, ah, 0));
  const heel = (s.heel || 0) * D2R;
  const fwdR = V(Math.sin(-flareR), 0, Math.cos(flareR)); // trail foot forward dir (rig)
  const toeBall = footR.clone().add(fwdR.clone().multiplyScalar(0.15));
  const ankleR = toeBall.clone().add(V(0, ah, 0).sub(fwdR.clone().multiplyScalar(0.15)).applyAxisAngle(V().crossVectors(V(0, 1, 0), fwdR).normalize(), heel));
  const pelvisQ = fig.j.pelvis.getWorldQuaternion(new THREE.Quaternion());
  const fwdPelvis = V(0, 0, 1).applyQuaternion(pelvisQ);
  fig.ik('leg', 'L', W(ankleL), fwdPelvis.clone().add(V(0.25, 0, 0).applyMatrix4(new THREE.Matrix4().extractRotation(toWorld))));
  fig.ik('leg', 'R', W(ankleR), fwdPelvis.clone().add(V(0.35, 0, 0).applyMatrix4(new THREE.Matrix4().extractRotation(toWorld))));
  const rotW = new THREE.Matrix4().extractRotation(toWorld);
  const footBasis = (grp, fwd, tilt) => {
    let z = fwd.clone().applyMatrix4(rotW).normalize();
    let up = V(0, 1, 0).applyMatrix4(rotW);
    if (tilt) up.applyAxisAngle(V().crossVectors(up, z).normalize(), tilt);
    z = z.sub(up.clone().multiplyScalar(z.dot(up))).normalize();
    fig.setWorldBasis(grp, V().crossVectors(up, z), up, z);
  };
  footBasis(fig.j.ankleL, V(Math.sin(flareL), 0, Math.cos(flareL)), 0);
  footBasis(fig.j.ankleR, fwdR, heel); // heel up: the top of the shoe tips toward the toes
  // arms: lead hand on the grip, trail hand just below it; each wrist sits a hand's breadth up its own forearm line
  const gripT = handsR.clone().add(cd.clone().multiplyScalar(GAP));
  { // the trail shoulder blade slides toward the grip before the arm runs out of length
    const e = Math.min(PRO, gripT.distanceTo(shR) - RMAX);
    if (e > 0) { shR.add(gripT.clone().sub(shR).normalize().multiplyScalar(e)); fig.j.shoulderR.position.copy(fig.j.shoulderR.parent.worldToLocal(W(shR))); }
  }
  const wristL = handsR.clone().add(shL.clone().sub(handsR).normalize().multiplyScalar(HAND)), wristR = gripT.clone().add(shR.clone().sub(gripT).normalize().multiplyScalar(HAND));
  const down = V(0, -1, 0).applyMatrix4(rotW);
  const left = V(1, 0, 0).applyMatrix4(rotW);
  const back = V(0, 0, -1).applyMatrix4(rotW);
  fig.ik('arm', 'L', W(wristL), down.clone().add(left.clone().multiplyScalar(0.35)).add(back.clone().multiplyScalar(0.15)));
  fig.ik('arm', 'R', W(wristR), down.clone().add(left.clone().multiplyScalar(-0.45)).add(back.clone().multiplyScalar(0.2)));
  // hands: each points from its wrist to its grip point, palm turned with the clubface
  const fW = f.clone().applyMatrix4(rotW);
  const handB = (grp, side, wrist, grip) => { const y = wrist.clone().sub(grip).applyMatrix4(rotW).normalize(); const zz = fW.clone().multiplyScalar(side); zz.sub(y.clone().multiplyScalar(zz.dot(y))).normalize(); fig.setWorldBasis(grp, V().crossVectors(y, zz), y, zz); };
  handB(fig.j.wristL, -1, wristL, handsR); handB(fig.j.wristR, 1, wristR, gripT);
  // head: eyes on the ball, then follow it
  const ballW = W(V(0, sw.lieY, 0));
  const tgt = lookTarget && s.look > 0 ? ballW.clone().lerp(lookTarget, Math.min(1, s.look)) : ballW;
  fig.lookAt(tgt, 0.45);
  return { s, handsR, cd, f, headR, Cr };
}
