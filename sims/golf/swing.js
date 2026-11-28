// The ideal swing for a setup, as keyframed body channels plus a swing-plane
// model for the hands and club.
//
// Hands and club ride a tilted plane that contains the target line and the
// golfer's hub (base of the neck). In that plane a lead-arm angle (phiA) and a
// club angle (phiC) describe a double pendulum: phi = 0 points down the plane at
// the ball, positive = backswing. At address and impact the hands are SOLVED so
// the clubhead sits exactly at the ball, from the body pose at that moment, so a
// change in posture, ball position or lie changes the whole swing consistently.
//
// Rig frame: ball at the origin, target along +X, golfer on the -Z side facing +Z.
import { THREE } from '../../lib/stage.js';
import { channels } from '../../lib/timeline.js';
import { clubById, terrainById, SEVERITY, IN, POSITIONS, trajFor, shapingAllowed } from './data.js';
import { sidehillFace, idealAim, idealPutt } from './physics.js';
import { DIMS } from '../../lib/figure.js';
const LEG_Y = DIMS.thigh + DIMS.shin + DIMS.ankleH - DIMS.hipY; // hips over straight legs
const ARM = DIMS.upper + DIMS.fore; // shoulder to wrist, straight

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

/** Solve the hands so the clubhead reaches HT: returns {phiA, a, phiC, beta}. */
function solveHands(C, HT, B, Lg, delta, handsX) {
  const sol = phi => {
    const u = dirOf(B, phi);
    const P = C.clone().sub(B.n.clone().multiplyScalar(delta)).sub(HT);
    const pu = P.dot(u), disc = pu * pu - P.lengthSq() + Lg * Lg;
    if (disc < 0) return null;
    const a = -pu - Math.sqrt(disc);
    const hands = C.clone().add(u.multiplyScalar(a)).sub(B.n.clone().multiplyScalar(delta));
    return { a, hands };
  };
  let lo = -40, hi = 40, best = null;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2, s = sol(mid); if (!s) { hi = mid; continue; }
    best = { phi: mid, ...s };
    if (s.hands.x > handsX) lo = mid; else hi = mid; // smaller phi -> hands further toward target
  }
  const v = HT.clone().sub(best.hands).normalize();
  const beta = v.dot(B.n);
  const phiC = Math.atan2(-v.dot(B.e1), -v.dot(B.e2)) / D2R;
  return { phiA: best.phi, a: best.a, phiC, beta, hands: best.hands };
}

/** Build the swing. fig: Figure (used to measure the hub for a pose). */
export function buildSwing(setup, fig) {
  const P = setupPlan(setup), club = P.club;
  const Lfull = club.len, Lg = Lfull - 0.045 - P.gripDown; // lead-hand grip point to hosel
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
  const hxA = (isD ? -0.03 : isW ? 0.0 : wedge ? 0.05 : P.putt ? 0.02 : 0.035) + P.handsAhead * 0.01 - (bunker ? 0.04 : 0);
  const hxI = (isD ? 0.03 : isW ? 0.07 : wedge ? 0.12 : P.putt ? 0.025 : 0.12) + P.handsAhead * 0.012 - (bunker ? 0.05 : 0);

  const tauP = P.tau * 0.58, tauS = P.tau * 0.42;
  const kneeDrop = (P.putt ? 0.04 : 0.05) + P.knee, hipBack = 0.11 + P.tau * 0.0015;
  const sway = isD ? 0.05 : P.putt ? 0 : 0.05;

  // Body pose -> hub (neck base) in rig frame for given stance distance dz
  const bodyAt = (pose, dz) => {
    applyBody(fig, P, pose, dz, { tauP, tauS, kneeDrop, hipBack });
    fig.j.shoulderL.position.set(DIMS.shX, DIMS.shY, -0.01); fig.j.shoulderR.position.set(-DIMS.shX, DIMS.shY, -0.01); // undo any protraction
    fig.root.updateMatrixWorld(true);
    const C = fig.j.neck.getWorldPosition(V());
    if (fig.root.parent) { fig.root.parent.updateMatrixWorld(true); C.applyMatrix4(new THREE.Matrix4().copy(fig.root.parent.matrixWorld).invert()); }
    return C; // rig coordinates
  };
  const addressPose = { hip: 0, chest: 0, sway: 0, side: P.side, lift: 0, tauK: 1 };
  const impactPose = P.putt ? addressPose : { hip: 40 * P.hipQuiet, chest: (isD ? 20 : 26) * P.hipQuiet, sway: sway * P.hipQuiet, side: P.side + (isD ? 8 : 11), lift: 0.015, tauK: 1 };
  if (bunker) Object.assign(impactPose, { hip: 32, chest: 22, sway: 0.06 });

  // solve stance distance so the lead arm hangs with a natural reach
  const delta0 = P.putt ? 0.07 : 0.12, aTarget = P.putt ? 0.5 : 0.6;
  let lo = 0.25, hi = 1.8, dz = 0.9, A0 = null;
  for (let i = 0; i < 40; i++) {
    dz = (lo + hi) / 2;
    const C = bodyAt(addressPose, dz); const B = planeBasis(C, HTa);
    const s = solveHands(C, HTa, B, Lg, delta0, hxA);
    if (!s) { hi = dz; continue; }
    A0 = { ...s, C, B };
    // reach measured from the lead SHOULDER (not the neck), so the lead arm hangs straight but
    // never past its length: an over-stretched arm is what lets the hands slide off the grip
    const shL = fig.j.shoulderL.getWorldPosition(V()); if (fig.root.parent) shL.applyMatrix4(new THREE.Matrix4().copy(fig.root.parent.matrixWorld).invert());
    const handsA = C.clone().add(dirOf(B, s.phiA).multiplyScalar(s.a)).sub(B.n.clone().multiplyScalar(delta0));
    const reach = P.putt ? s.a / aTarget * ARM * 0.9 : handsA.distanceTo(shL);
    if (reach > (P.putt ? ARM * 0.9 : ARM * 0.995)) hi = dz; else lo = dz; // farther away -> more reach needed
  }
  const B = A0.B;
  // impact: keep the hands where they put the clubhead on the ball, and lower the body (a little
  // more knee flex, the tour "squat") until both arms actually reach the grip, so no hand floats
  let Ci, I, deltaI = P.putt ? delta0 : 0.1;
  for (let k = 0; k < 12; k++) {
    Ci = bodyAt(impactPose, dz); I = solveHands(Ci, HTi, B, Lg, deltaI, hxI);
    if (P.putt || !I) break;
    const inv = fig.root.parent ? new THREE.Matrix4().copy(fig.root.parent.matrixWorld).invert() : new THREE.Matrix4();
    const shL = fig.j.shoulderL.getWorldPosition(V()).applyMatrix4(inv), shR = fig.j.shoulderR.getWorldPosition(V()).applyMatrix4(inv);
    const h = Ci.clone().add(dirOf(B, I.phiA).multiplyScalar(I.a)).sub(B.n.clone().multiplyScalar(deltaI));
    const over = Math.max(h.distanceTo(shL) - ARM * 1.02, h.clone().add(HTi.clone().sub(h).normalize().multiplyScalar(0.088)).distanceTo(shR) - ARM * 1.02);
    if (over <= 0) break;
    impactPose.lift -= Math.min(0.012, over + 0.002);
  }
  // ---- timing (Tour Tempo 3:1) ----
  const L = P.swingLen, F = P.finishLen;
  let keys, Tb, Td;
  if (P.putt) {
    const v0 = P.puttIdeal.v0; const back = Math.min(26, 2.5 + v0 * 5.2);
    Tb = 0.6; Td = 0.3;
    const t1 = PRE, t4 = t1 + Tb, t7 = t4 + Td;
    const k = (t, phiA, ext = {}) => ({ t, phiA, phiC: phiA + (A0.phiC - A0.phiA), beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: -phiA * 0.95, sway: 0, side: P.side, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, drag: 0, ...ext });
    keys = [k(0, A0.phiA), k(t1, A0.phiA), k(t1 + Tb * 0.5, back * 0.55), k(t4, back), k(t4 + Td * 0.5, back * 0.45), { ...k(t7, I.phiA), phiC: I.phiC, beta: I.beta }, k(t7 + Td * 0.9, -back * 1.15), k(t7 + Td * 0.9 + 1.2, -back * 1.15, { look: 1 })];
    var marks = [{ t: t1, id: 'P1' }, { t: t4, id: 'top', label: 'Top of stroke' }, { t: t7, id: 'P7' }, { t: t7 + Td * 0.9, id: 'P10', label: 'Finish of stroke' }];
    var impactT = t7;
  } else {
    Tb = 0.8; Td = Tb / 3;
    const t1 = PRE, t4 = t1 + Tb, t7 = t4 + Td;
    const hq = P.hipQuiet;
    const topClub = 90 + (club.topClub - 90) * L, topArm = club.topArm * 0.88 * (0.75 + 0.25 * L);
    keys = [
      { t: 0, phiA: A0.phiA, phiC: A0.phiC, beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: 0, sway: 0, side: P.side, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0, drag: 0 },
      { t: t1, phiA: A0.phiA, phiC: A0.phiC, beta: A0.beta, delta: delta0, a: A0.a, hip: 0, chest: 0, sway: 0, side: P.side, lift: 0, tauK: 1, look: 0, heel: 0, footYaw: 0 },
      { t: t1 + Tb * 0.32, phiA: 30, phiC: 90 + P.steep, beta: A0.beta * 0.5, delta: delta0 * 0.75, a: A0.a, hip: -12 * hq, chest: -36 * L, sway: -0.012 * hq, side: P.side + 1 },
      { t: t1 + Tb * 0.6, phiA: 82 * (0.85 + 0.15 * L), phiC: 82 + 92 + P.steep * 0.5, beta: 0, delta: 0.02, a: A0.a - 0.01, hip: -28 * hq * L, chest: -70 * L, sway: -0.022 * hq, side: P.side + 2 },
      { t: t4, phiA: topArm, phiC: topClub, beta: 0, delta: 0.07, a: A0.a - 0.09, hip: -44 * hq * L, chest: -92 * L, sway: -0.025 * hq, side: P.side + 2, lift: 0.0 },
      { t: t4 + Td * 0.45, phiA: 86, phiC: 86 + 118, beta: 0, delta: 0.06, a: A0.a - 0.07, hip: -12 * hq, chest: -50 * L, sway: sway * 0.45 * hq, side: P.side + 3, lift: -0.012 },
      { t: t4 + Td * 0.8, phiA: 44, phiC: 98, beta: I.beta * 0.55, delta: 0.085, a: A0.a - 0.07, hip: 16 * hq, chest: -16, sway: sway * 0.8 * hq, side: impactPose.side - 1, lift: -0.008 },
      { t: t7, phiA: I.phiA, phiC: I.phiC, beta: I.beta, delta: deltaI, a: I.a, hip: impactPose.hip, chest: impactPose.chest, sway: impactPose.sway, side: impactPose.side, lift: impactPose.lift, look: 0, heel: 4 },
      { t: t7 + Td * 0.15, phiA: -44 * F, phiC: -92 * F, beta: I.beta * 0.4, delta: 0.06, a: I.a, hip: 54 * hq, chest: 52, sway: sway * 1.1 * hq, side: impactPose.side - 1, lift: 0.02, look: 0, heel: 24, drag: 0.03 * F },
      { t: t7 + Td * 0.38, phiA: -96 * F, phiC: -178 * F, beta: 0, delta: 0.0, a: I.a - 0.02, hip: 66 * hq, chest: 84 * F, sway: sway * 1.3 * hq, side: P.side - 3, lift: 0.03, look: 0.3, heel: 62 * F, drag: 0.1 * F },
      { t: t7 + Td + 0.75, phiA: -150 * F - 12, phiC: -255 * F - 20, beta: 0, delta: -0.04, a: A0.a - 0.2 * F, hip: 95 * hq * (0.7 + 0.3 * F), chest: 125 * F, sway: 0.2 * hq * F, side: -4, lift: -0.02, tauK: 0.4 + 0.6 * (1 - F) * 0.5, look: 1, heel: 84 * F, footYaw: 28 * F, drag: 0.15 * F },
      { t: t7 + Td + 3.2, phiA: -150 * F - 12, phiC: -255 * F - 20, beta: 0, delta: -0.04, a: A0.a - 0.2 * F, hip: 95 * hq * (0.7 + 0.3 * F), chest: 125 * F, sway: 0.2 * hq * F, side: -4, lift: -0.02, tauK: 0.4 + 0.6 * (1 - F) * 0.5, look: 1, heel: 84 * F, footYaw: 28 * F, drag: 0.15 * F },
    ];
    var impactT = t7;
    var marks = [
      { t: t1, id: 'P1' }, { t: keys[2].t, id: 'P2' }, { t: keys[3].t, id: 'P3' }, { t: t4, id: 'P4' }, { t: keys[5].t, id: 'P5' },
      { t: keys[6].t, id: 'P6' }, { t: t7, id: 'P7' }, { t: keys[8].t, id: 'P8' }, { t: keys[9].t, id: 'P9' }, { t: keys[10].t, id: 'P10' }];
  }
  // carry hold values forward for channels missing on a key
  const names = ['phiA', 'phiC', 'beta', 'delta', 'a', 'hip', 'chest', 'sway', 'side', 'lift', 'tauK', 'look', 'heel', 'footYaw', 'drag'];
  for (let i = 1; i < keys.length; i++) for (const n of names) if (keys[i][n] == null) keys[i][n] = keys[i - 1][n];
  const sample = channels(keys);
  marks = marks.map(m => ({ ...m, ...(POSITIONS.find(p => p.id === m.id) || {}), label: m.label || (POSITIONS.find(p => p.id === m.id) || {}).name }));

  return { P, keys, sample, marks, impactT, Tb, Td, dz, B, Lg, Lfull, HTa, HTi, A0, I, lieY, tauP, tauS, kneeDrop, hipBack, swingEnd: keys[keys.length - 2].t };
}

/** Pose the body (no arms) for channel values s. Root is the rig-frame stance. */
export function applyBody(fig, P, s, dz, k) {
  const j = fig.j;
  fig.root.position.set(-P.ballPos, groundAt(P, -dz), -dz);
  fig.root.rotation.set(0, 0, 0);
  j.torso.position.set(s.sway || 0, LEG_Y - k.kneeDrop + (s.lift || 0), -k.hipBack * (0.6 + 0.4 * (s.tauK ?? 1)));
  const tk = s.tauK ?? 1;
  j.torso.rotation.set(k.tauP * tk * D2R, 0, (s.side || 0) * 0.55 * D2R);
  j.pelvis.rotation.set(0, (s.hip || 0) * D2R, 0);
  const rel = ((s.chest || 0) - (s.hip || 0));
  j.spine.rotation.set(k.tauS * tk * 0.5 * D2R, rel * 0.4 * D2R, (s.side || 0) * 0.2 * D2R);
  j.chest.rotation.set(k.tauS * tk * 0.5 * D2R, rel * 0.6 * D2R, (s.side || 0) * 0.25 * D2R);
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
  // Keep both hands on the grip: if either wrist target is beyond that arm's reach, bring the
  // hands in toward that shoulder (the arm then bends, as in a real swing) instead of letting the
  // IK fall short and the hand float off the club. Eased out around impact, where the solved
  // hands put the clubhead on the ball.
  {
    // The shoulder girdle reaches first: a golfer's shoulder blades slide forward and down
    // (protraction) by several cm, which is how the trail hand gets onto the grip at address with
    // the clubhead still soled behind the ball. Only what is left over moves the hands.
    const PROTRACT = 0.13;
    const reachOut = (side, grip, R) => {
      const sh = fig.j['shoulder' + side]; sh.position.set((side === 'L' ? 1 : -1) * DIMS.shX, DIMS.shY, -0.01);
      fig.root.updateMatrixWorld(true);
      const p = sh.getWorldPosition(V()).applyMatrix4(toRig), e = grip.distanceTo(p) - R;
      if (e <= 0) return;
      const target = p.clone().add(grip.clone().sub(p).normalize().multiplyScalar(Math.min(e, PROTRACT)));
      sh.position.copy(sh.parent.worldToLocal(target.applyMatrix4(toWorld)));
      fig.root.updateMatrixWorld(true);
    };
    reachOut('L', handsR.clone().sub(cd.clone().multiplyScalar(0.01)), ARM);
    reachOut('R', handsR.clone().add(cd.clone().multiplyScalar(0.088)), ARM * 0.98);
    const shL = fig.j.shoulderL.getWorldPosition(V()).applyMatrix4(toRig), shR = fig.j.shoulderR.getWorldPosition(V()).applyMatrix4(toRig);
    const wImp = P.putt ? 1 : 1 - Math.max(0, 1 - Math.abs(t - sw.impactT) / 0.04);
    const R = ARM * 1.0;
    for (let k = 0; k < 3; k++) {
      const lead = handsR.clone().sub(cd.clone().multiplyScalar(0.01)), trail = handsR.clone().add(cd.clone().multiplyScalar(0.088));
      const eL = lead.distanceTo(shL) - R; if (eL > 0) handsR.add(shL.clone().sub(lead).normalize().multiplyScalar(eL * wImp));
      const eR = trail.distanceTo(shR) - R * 0.98; if (eR > 0) handsR.add(shR.clone().sub(trail).normalize().multiplyScalar(eR * wImp));
    }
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
  footBasis(fig.j.ankleR, fwdR, -heel);
  // arms: lead hand on the grip, trail hand just below it
  const leadR = handsR, trailR = handsR.clone().add(cd.clone().multiplyScalar(0.088));
  const down = V(0, -1, 0).applyMatrix4(rotW);
  const left = V(1, 0, 0).applyMatrix4(rotW);
  const back = V(0, 0, -1).applyMatrix4(rotW);
  fig.ik('arm', 'L', W(leadR.clone().add(cd.clone().multiplyScalar(-0.01))), down.clone().add(left.clone().multiplyScalar(0.35)).add(back.clone().multiplyScalar(0.15)));
  fig.ik('arm', 'R', W(trailR), down.clone().add(left.clone().multiplyScalar(-0.45)).add(back.clone().multiplyScalar(0.2)));
  // hands: palms wrap the grip, pointing along the shaft
  const cdW = cd.clone().applyMatrix4(rotW), fW = f.clone().applyMatrix4(rotW);
  const handB = (grp, side) => { const y = cdW.clone().negate(); const z = fW.clone().multiplyScalar(side).sub(y.clone().multiplyScalar(0)).normalize(); const zz = z.sub(y.clone().multiplyScalar(z.dot(y))).normalize(); fig.setWorldBasis(grp, V().crossVectors(y, zz), y, zz); };
  handB(fig.j.wristL, -1); handB(fig.j.wristR, 1);
  // head: eyes on the ball, then follow it
  const ballW = W(V(0, sw.lieY, 0));
  const tgt = lookTarget && s.look > 0 ? ballW.clone().lerp(lookTarget, Math.min(1, s.look)) : ballW;
  fig.lookAt(tgt, 0.45);
  return { s, handsR, cd, f, headR, Cr };
}
