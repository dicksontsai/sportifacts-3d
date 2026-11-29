// Pose track -> the shared 3D Figure. General for any sport.
//
// 1. toScene(track, opts): turn MediaPipe landmarks into scene-frame points.
//    World landmarks give the 3D body shape around the hips; the image
//    landmarks give how the hips move across the frame (world landmarks are
//    re-centred on the hips every frame, so they cannot show a sway). The
//    camera's position decides which way "across the frame" points in the scene:
//    a single camera only sees motion in its own image plane, so movement
//    toward or away from the lens is reported as unknown (`seen` axes).
// 2. Retargeter.apply(points): pose a Figure so every bone points the same way
//    as the athlete's, using the Figure's own bone lengths, then stand it on
//    the ground. Directions, not positions, so any body size maps cleanly.
//
// Scene frame (same as Figure): +Y up, the athlete faces +Z, +X is the
// athlete's left. camAz is where the camera stands around the athlete in
// degrees: 0 = in front (face-on), -90 = on the athlete's right side,
// 90 = on the left side, 180 = behind.
import { THREE } from './stage.js';
import { DIMS } from './figure.js';
import { LM, LR_PAIRS } from './posevideo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);

/**
 * opts: {camAz: deg, mirror: bool (flip left/right, e.g. show a left-hander
 * as a right-hander), autoYaw: max deg of correction from the first frame's
 * hip + shoulder line (0 = off), refFrame: frame index used as the reference}
 * Returns {frames: [{t, P: Vector3[33] absolute scene points}], seen: {x,y,z}
 * (which scene axes the camera can measure), yawFix, scale}
 */
export function toScene(track, opts = {}) {
  const az = (opts.camAz || 0) * D2R, ref = opts.refFrame || 0;
  const d = V(Math.sin(az), 0, Math.cos(az)), up = V(0, 1, 0), r = V().crossVectors(up, d); // camera: right, up, toward-lens
  const F = track.frames, W = track.w || 1, H = track.h || 1;
  // world landmark (x right, y down, z away from lens) -> scene
  const conv = p => r.clone().multiplyScalar(p[0]).add(up.clone().multiplyScalar(-p[1])).add(d.clone().multiplyScalar(-p[2]));
  let frames = F.map(f => f.world.map(conv));
  if (opts.mirror) frames = frames.map(P => mirrorPts(P));
  // yaw correction: at the reference frame the hip and shoulder lines should run along +X (the athlete squares up)
  let yawFix = 0;
  if (opts.autoYaw) {
    const P = frames[ref];
    const line = V().subVectors(P[LM.hipL], P[LM.hipR]).add(V().subVectors(P[LM.shoulderL], P[LM.shoulderR]));
    const a = Math.atan2(-line.z, line.x); // rotation about Y that would bring it onto +X
    yawFix = Math.max(-opts.autoYaw * D2R, Math.min(opts.autoYaw * D2R, a));
  }
  const q = new THREE.Quaternion().setFromAxisAngle(up, yawFix);
  // metres per image pixel from the legs at the reference frame (both measured, same person)
  const px = (f, i) => V(f.img[i][0] * W, f.img[i][1] * H, 0);
  const legLen = (P, i, j, k) => P[i].distanceTo(P[j]) + P[j].distanceTo(P[k]);
  const f0 = F[ref], P0 = frames[ref];
  const worldLegs = legLen(P0, LM.hipL, LM.kneeL, LM.ankleL) + legLen(P0, LM.hipR, LM.kneeR, LM.ankleR);
  const imgLegs = legLen([...Array(33)].map((_, i) => px(f0, i)), LM.hipL, LM.kneeL, LM.ankleL) + legLen([...Array(33)].map((_, i) => px(f0, i)), LM.hipR, LM.kneeR, LM.ankleR);
  const scale = worldLegs / (imgLegs || 1);
  const hip0 = mid(px(f0, LM.hipL), px(f0, LM.hipR));
  const rr = opts.mirror ? r.clone().negate() : r;
  const out = frames.map((P, i) => {
    const f = F[i], hp = mid(px(f, LM.hipL), px(f, LM.hipR)).sub(hip0);
    const T = rr.clone().multiplyScalar(hp.x * scale).add(up.clone().multiplyScalar(-hp.y * scale));
    return { t: f.t, P: P.map(p => p.applyQuaternion(q).add(T.clone().applyQuaternion(q))) };
  });
  // which scene axes lie in the image plane (|component| of the lens axis small)
  const lens = d.clone().applyQuaternion(q);
  const seen = { x: Math.abs(lens.x) < 0.5, y: true, z: Math.abs(lens.z) < 0.5 };
  return { frames: out, seen, yawFix: yawFix / D2R, scale };
}

function mirrorPts(P) {
  const o = P.map(p => V(-p.x, p.y, p.z));
  for (const [a, b] of LR_PAIRS) { const t = o[a]; o[a] = o[b]; o[b] = t; }
  return o;
}

/** Interpolate scene frames at time t. */
export function framesAt(scene, t) {
  const F = scene.frames; if (t <= F[0].t) return F[0].P; if (t >= F[F.length - 1].t) return F[F.length - 1].P;
  let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; }
  const a = F[lo], b = F[hi], f = (t - a.t) / ((b.t - a.t) || 1);
  return a.P.map((p, i) => p.clone().lerp(b.P[i], f));
}

const SOLE = DIMS.ankleH + 0.008; // ankle joint height when the shoe is flat on the ground

export class Retargeter {
  constructor(fig) { this.fig = fig; }
  /** P: Vector3[33] in the figure's parent frame. groundY: where the soles rest. origin: offset added to the pelvis. lift: metres the lower foot is off the ground (a jump). */
  apply(P, { groundY = 0, origin = V(), lift = 0 } = {}) {
    const fig = this.fig, j = fig.j;
    fig.rest();
    const hipL = P[LM.hipL], hipR = P[LM.hipR], shL = P[LM.shoulderL], shR = P[LM.shoulderR];
    const hipC = mid(hipL, hipR), shC = mid(shL, shR);
    const spineUp = V().subVectors(shC, hipC).normalize();
    // pelvis: across = hip line, up = halfway between vertical and the spine (golfers tilt the pelvis too)
    const pelvisUp = V(0, 1, 0).lerp(spineUp, 0.5).normalize();
    const pq = basisQ(V().subVectors(hipL, hipR), pelvisUp);
    const cq = basisQ(V().subVectors(shL, shR), spineUp);
    j.torso.position.copy(hipC).add(origin);
    setWorldQ(j.torso, pq);
    j.pelvis.quaternion.identity();
    setWorldQ(j.spine, pq.clone().slerp(cq, 0.45));
    setWorldQ(j.chest, cq);
    // head: up = shoulders -> ears, across = right ear -> left ear, faces the nose
    const earC = mid(P[LM.earL], P[LM.earR]);
    const headUp = V().subVectors(earC, shC).normalize();
    let across = V().subVectors(P[LM.earL], P[LM.earR]);
    const nose = V().subVectors(P[LM.nose], earC);
    if (across.lengthSq() < 1e-6) across = V().crossVectors(headUp, nose);
    const hq = basisQ(across, headUp);
    setWorldQ(j.neck, cq.clone().slerp(hq, 0.5)); setWorldQ(j.head, hq);
    fig.root.updateMatrixWorld(true);
    // limbs: aim each bone along the athlete's, keep the Figure's lengths
    for (const s of ['L', 'R']) {
      this.chain(j['shoulder' + s], j['elbow' + s], j['wrist' + s], P[LM['shoulder' + s]], P[LM['elbow' + s]], P[LM['wrist' + s]], DIMS.upper, DIMS.fore);
      const hand = mid(P[LM['index' + s]], P[LM['pinky' + s]]);
      this.aim(j['wrist' + s], V().subVectors(hand, P[LM['wrist' + s]]), V().subVectors(P[LM['index' + s]], P[LM['pinky' + s]]));
      this.chain(j['hip' + s], j['knee' + s], j['ankle' + s], P[LM['hip' + s]], P[LM['knee' + s]], P[LM['ankle' + s]], DIMS.thigh, DIMS.shin);
      // foot: shoe runs along +Z of the ankle group, heel -> toe
      const toe = V().subVectors(P[LM['toe' + s]], P[LM['heel' + s]]);
      if (toe.lengthSq() > 1e-6) { toe.normalize(); const x = V().crossVectors(V(0, 1, 0), toe).normalize(); const y = V().crossVectors(toe, x); fig.setWorldBasis(j['ankle' + s], x, y, toe); }
    }
    // stand on the ground: the lower ankle rests at sole height
    fig.root.updateMatrixWorld(true);
    const inv = fig.root.parent ? fig.root.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
    const aL = fig.worldPos('ankleL').applyMatrix4(inv), aR = fig.worldPos('ankleR').applyMatrix4(inv);
    j.torso.position.y += groundY + SOLE + lift - Math.min(aL.y, aR.y);
    fig.root.updateMatrixWorld(true);
  }
  chain(A, B, C, pa, pb, pc, la, lb) {
    B.position.set(0, -la, 0); C.position.set(0, -lb, 0);
    const d1 = V().subVectors(pb, pa), d2 = V().subVectors(pc, pb);
    // bend plane: z axis of both bones points along the side the joint bends toward
    let hint = V().crossVectors(d1, d2);
    hint = hint.lengthSq() > 1e-6 ? V().crossVectors(hint, d1) : V(0, 0, 1);
    this.aim(A, d1, null, hint);
    this.aim(B, d2, null, hint);
  }
  /** Point a group's -Y along dir (scene frame of fig.root's parent). across: optional +X hint; zHint: optional +Z hint. */
  aim(group, dir, across, zHint) {
    const fig = this.fig;
    const pw = fig.root.parent ? fig.root.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    const y = dir.clone().applyQuaternion(pw).negate().normalize();
    let z;
    if (zHint) z = zHint.clone().applyQuaternion(pw);
    else if (across) z = V().crossVectors(across.clone().applyQuaternion(pw), y);
    else z = V(0, 0, 1);
    z.sub(y.clone().multiplyScalar(z.dot(y)));
    if (z.lengthSq() < 1e-8) z = V(0, 0, 1).sub(y.clone().multiplyScalar(y.z));
    z.normalize(); const x = V().crossVectors(y, z);
    fig.setWorldBasis(group, x, y, z);
  }
}

/** Quaternion for a basis with +X along `across` and +Y along `up` (orthogonalised), +Z = X x Y. */
function basisQ(across, up) {
  const y = up.clone().normalize();
  const x = across.clone().sub(y.clone().multiplyScalar(across.dot(y))).normalize();
  const z = V().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
/** Set a group's orientation so that it equals q in the frame of the figure's parent (the scene or a rig). */
function setWorldQ(group, q) {
  // find the parent-of-figure frame: walk up to the group named 'figure'
  let figRoot = group; while (figRoot && figRoot.name !== 'figure') figRoot = figRoot.parent;
  const frame = figRoot && figRoot.parent ? figRoot.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  const wq = frame.multiply(q);
  const pq = group.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  group.quaternion.copy(pq.multiply(wq)); group.updateMatrixWorld(true);
}
