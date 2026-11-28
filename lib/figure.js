// A posable 3D athlete. Two ways to drive it, mixable per limb:
//  1. Forward kinematics: joint angles in degrees (what Claude-generated sims use).
//  2. Inverse kinematics: put a hand or foot at a world point, with an elbow or
//     knee pole direction (what the golf swing uses to keep both hands on the club).
//
// Figure frame: faces +Z, +Y up, +X is the athlete's LEFT. Standing pelvis is
// at y = 0.95 m. Total height is about 1.80 m.
//
// Joint angle conventions (degrees, rest = standing, arms hanging):
//  pelvis/spine/chest: [flex forward +, twist toward own left +, side bend toward own right +]
//  neck/head:          [nod down +, turn left +, tilt right +]
//  shoulderL/R:        [flex (arm forward/up, 90 = horizontal, 180 = overhead), abduct (out to the side), twist]
//  elbowL/R:           [flex 0 straight .. 150]
//  wristL/R:           [flex palm-side +, deviation, twist]
//  hipL/R:             [flex (thigh forward), abduct (out), twist]
//  kneeL/R:            [flex 0 straight .. 150]
//  ankleL/R:           [toes up +]
import { THREE, mat, mesh } from './stage.js';

const D2R = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const DIMS = { pelvisY: 0.95, hipX: 0.09, hipY: -0.04, spineY: 0.09, chestY: 0.22, neckY: 0.25, headY: 0.07,
  shX: 0.19, shY: 0.19, upper: 0.335, fore: 0.265, hand: 0.085, thigh: 0.45, shin: 0.44, ankleH: 0.075 };

export const JOINTS = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'];

function capsule(r, len, m, sx = 1, sz = 1) {
  const g = new THREE.CapsuleGeometry(r, len, 6, 14); const o = mesh(g, m); o.scale.set(sx, 1, sz); return o;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function limb(r0, r1, len, m) { const o = mesh(new THREE.CylinderGeometry(r0, r1, len, 14), m); o.position.y = -len / 2; return o; }

export class Figure {
  constructor(opts = {}) {
    const c = this.colors = { skin: 0xc99a74, shirt: 0x2f6fb3, pants: 0x2b3440, shoe: 0xf2f2ee, cap: 0x1d2a3a, glove: 0xf7f7f2, hair: 0x2a1d14, ...opts.colors };
    const M = this.M = {};
    for (const k in c) M[k] = mat(c[k], { rough: k === 'shoe' ? 0.5 : 0.8 });
    const d = DIMS;
    const G = () => new THREE.Group();
    const j = this.j = {};
    this.root = G(); this.root.name = 'figure';
    j.torso = G(); j.torso.position.y = d.pelvisY; j.torso.rotation.order = 'YXZ'; this.root.add(j.torso);
    j.pelvis = G(); j.torso.add(j.pelvis); j.pelvis.rotation.order = 'XZY';
    j.pelvis.add(at(capsule(0.125, 0.08, M.pants, 1.3, 0.85), 0, -0.02, 0));
    const belt = mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 20), mat(0x1a1a1a)); belt.scale.set(1.08, 1, 0.78); belt.position.y = 0.07; j.pelvis.add(belt);
    j.spine = G(); j.spine.position.y = d.spineY; j.spine.rotation.order = 'XZY'; j.pelvis.add(j.spine);
    j.spine.add(at(capsule(0.12, 0.1, M.shirt, 1.18, 0.82), 0, 0.09, 0));
    j.chest = G(); j.chest.position.y = d.chestY; j.chest.rotation.order = 'XZY'; j.spine.add(j.chest);
    j.chest.add(at(capsule(0.145, 0.12, M.shirt, 1.28, 0.78), 0, 0.1, 0));
    const collar = mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.05, 14), M.shirt); collar.position.y = 0.235; j.chest.add(collar);
    j.neck = G(); j.neck.position.y = d.neckY; j.chest.add(j.neck);
    { const nk = limb(0.048, 0.052, 0.09, M.skin); nk.position.y = 0.035 + 0.045; j.neck.add(nk); }
    j.head = G(); j.head.position.y = d.headY; j.neck.add(j.head);
    const skull = mesh(new THREE.SphereGeometry(0.105, 24, 18), M.skin); skull.scale.set(0.9, 1.07, 1); skull.position.set(0, 0.1, 0.0); j.head.add(skull);
    const nose = mesh(new THREE.SphereGeometry(0.02, 10, 8), M.skin); nose.scale.set(0.9, 1.1, 1.3); nose.position.set(0, 0.085, 0.1); j.head.add(nose);
    [-1, 1].forEach(s => { const e = mesh(new THREE.SphereGeometry(0.022, 8, 6), M.skin); e.scale.set(0.5, 1, 0.8); e.position.set(s * 0.093, 0.095, -0.005); j.head.add(e); });
    const eyeM = mat(0x161616);
    [-1, 1].forEach(s => { const e = mesh(new THREE.SphereGeometry(0.011, 8, 6), eyeM, { cast: false }); e.position.set(s * 0.035, 0.115, 0.088); j.head.add(e); });
    if (opts.cap !== false) {
      const cap = mesh(new THREE.SphereGeometry(0.11, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.cap); cap.scale.set(0.93, 0.8, 1.02); cap.position.set(0, 0.14, -0.005); j.head.add(cap);
      const brim = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 20, 1, false, -Math.PI / 2, Math.PI), M.cap); brim.scale.set(1, 1, 0.9); brim.position.set(0, 0.145, 0.07); brim.rotation.x = 0.12; j.head.add(brim);
    } else {
      const hair = mesh(new THREE.SphereGeometry(0.108, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), M.hair); hair.scale.set(0.93, 0.9, 1.03); hair.position.set(0, 0.12, -0.01); j.head.add(hair);
    }
    // arms
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const sh = j['shoulder' + side] = G(); sh.position.set(s * d.shX, d.shY, -0.01); sh.rotation.order = 'ZXY'; j.chest.add(sh);
      sh.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), opts.sleeveless ? M.skin : M.shirt));
      if (!opts.sleeveless) sh.add(limb(0.06, 0.055, 0.14, M.shirt));
      sh.add(limb(0.047, 0.041, d.upper, M.skin));
      const el = j['elbow' + side] = G(); el.position.y = -d.upper; sh.add(el);
      el.add(mesh(new THREE.SphereGeometry(0.041, 12, 8), M.skin));
      el.add(limb(0.04, 0.031, d.fore, M.skin));
      const wr = j['wrist' + side] = G(); wr.position.y = -d.fore; el.add(wr);
      const glove = opts.glove === 'L' && side === 'L' ? M.glove : opts.glove === 'R' && side === 'R' ? M.glove : M.skin;
      const hand = mesh(new THREE.SphereGeometry(0.05, 14, 10), glove); hand.scale.set(0.75, 1.05, 0.55); hand.position.y = -0.045; wr.add(hand);
      const thumb = mesh(new THREE.CapsuleGeometry(0.014, 0.03, 4, 8), glove); thumb.position.set(s * -0.02, -0.04, 0.028); thumb.rotation.z = s * 0.5; wr.add(thumb);
      // legs
      const hip = j['hip' + side] = G(); hip.position.set(s * d.hipX, d.hipY, 0); hip.rotation.order = 'ZXY'; j.pelvis.add(hip);
      const legM = opts.shorts ? M.skin : M.pants; // shorts: bare legs below a looser, shorter trouser leg
      hip.add(limb(0.078, 0.06, d.thigh, legM)); if (opts.shorts) hip.add(limb(0.086, 0.09, 0.27, M.pants));
      const kn = j['knee' + side] = G(); kn.position.y = -d.thigh; hip.add(kn);
      kn.add(mesh(new THREE.SphereGeometry(0.06, 12, 8), legM));
      kn.add(limb(0.058, 0.047, d.shin, legM));
      const an = j['ankle' + side] = G(); an.position.y = -d.shin; kn.add(an);
      const shoe = mesh(new RoundedBox(0.1, 0.075, 0.27), M.shoe); shoe.position.set(0, -0.04, 0.065); an.add(shoe);
      const sole = mesh(new RoundedBox(0.104, 0.018, 0.275), mat(0x2a2a2a)); sole.position.set(0, -0.074, 0.065); an.add(sole);
    }
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    this.tmp = { q: new THREE.Quaternion(), m: new THREE.Matrix4() };
  }

  /** Reset every joint to the standing rest pose. */
  rest() { for (const n of JOINTS) { const g = this.j[n === 'pelvis' ? 'torso' : n]; g.quaternion.identity(); } this.j.pelvis.quaternion.identity(); this.j.torso.position.set(0, DIMS.pelvisY, 0); }

  /** pose: {root:[x,y,z] pelvis position (optional), yaw: deg, joints:{name:[a,b,c]}} */
  setFK(pose) {
    const j = this.j;
    // yaw turns the athlete about their own vertical axis, wherever they stand (not about the world origin)
    if (pose.root) { this.root.position.set(pose.root[0], 0, pose.root[2]); j.torso.position.set(0, pose.root[1], 0); }
    this.root.rotation.y = (pose.yaw || 0) * D2R;
    const g = (n, i) => (pose.joints && pose.joints[n] && pose.joints[n][i]) || 0;
    const trunk = (grp, n) => grp.rotation.set(g(n, 0) * D2R, g(n, 1) * D2R, g(n, 2) * D2R);
    trunk(j.torso, 'pelvis'); j.pelvis.rotation.set(0, 0, 0); trunk(j.spine, 'spine'); trunk(j.chest, 'chest');
    j.neck.rotation.set(g('neck', 0) * D2R, g('neck', 1) * D2R, g('neck', 2) * D2R);
    j.head.rotation.set(g('head', 0) * D2R, g('head', 1) * D2R, g('head', 2) * D2R);
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      j['shoulder' + side].rotation.set(-g('shoulder' + side, 0) * D2R, s * g('shoulder' + side, 2) * D2R, s * g('shoulder' + side, 1) * D2R);
      j['elbow' + side].rotation.set(-g('elbow' + side, 0) * D2R, 0, 0);
      j['wrist' + side].rotation.set(-g('wrist' + side, 0) * D2R, s * g('wrist' + side, 2) * D2R, s * g('wrist' + side, 1) * D2R);
      j['hip' + side].rotation.set(-g('hip' + side, 0) * D2R, s * g('hip' + side, 2) * D2R, s * g('hip' + side, 1) * D2R);
      j['knee' + side].rotation.set(g('knee' + side, 0) * D2R, 0, 0);
      j['ankle' + side].rotation.set(-g('ankle' + side, 0) * D2R, 0, 0);
    }
    this.root.updateMatrixWorld(true);
  }

  worldPos(name, out = V()) { return this.j[name].getWorldPosition(out); }

  /** Orient a bone group so its -Y axis points from its origin to `to` (world), with +Z toward `hint`. */
  aimBone(group, from, to, hint) {
    const y = V().subVectors(from, to).normalize();
    let z = hint.clone().sub(y.clone().multiplyScalar(hint.dot(y)));
    if (z.lengthSq() < 1e-8) z = V(0, 0, 1).sub(y.clone().multiplyScalar(y.z));
    z.normalize(); const x = V().crossVectors(y, z);
    const m = this.tmp.m.makeBasis(x, y, z);
    const wq = new THREE.Quaternion().setFromRotationMatrix(m);
    const pq = group.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    group.quaternion.copy(pq.multiply(wq));
    group.updateMatrixWorld(true);
  }

  /** Two-bone IK. side 'L'|'R', limb 'arm'|'leg'. pole: world direction the elbow/knee should point. Returns reach ratio. */
  ik(limbName, side, target, pole) {
    const arm = limbName === 'arm';
    const A = this.j[(arm ? 'shoulder' : 'hip') + side], B = this.j[(arm ? 'elbow' : 'knee') + side], C = this.j[(arm ? 'wrist' : 'ankle') + side];
    const a = arm ? DIMS.upper : DIMS.thigh, b = arm ? DIMS.fore : DIMS.shin;
    this.root.updateMatrixWorld(true);
    const S = A.getWorldPosition(V());
    const toT = V().subVectors(target, S); let dist = toT.length();
    const ratio = dist / (a + b);
    // allow a few percent of stretch so contact points never separate
    let ka = 1; if (dist > (a + b) * 0.999) { ka = Math.min(dist / ((a + b) * 0.999), 1.06); }
    const la = a * ka, lb = b * ka;
    dist = Math.min(Math.max(dist, Math.abs(la - lb) + 1e-4), (la + lb) * 0.9999);
    const u = toT.normalize();
    let w = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u)));
    if (w.lengthSq() < 1e-8) w = V(0, 0, 1); w.normalize();
    const cosA = (la * la + dist * dist - lb * lb) / (2 * la * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const E = S.clone().add(u.clone().multiplyScalar(la * cosA)).add(w.clone().multiplyScalar(la * sinA));
    const T = S.clone().add(u.clone().multiplyScalar(dist));
    B.position.y = -la; C.position.y = -lb;
    this.aimBone(A, S, E, w);
    this.aimBone(B, E, T, w);
    return ratio;
  }

  /** Set a group's world orientation from a basis (x,y,z world vectors). */
  setWorldBasis(group, x, y, z) {
    const wq = new THREE.Quaternion().setFromRotationMatrix(this.tmp.m.makeBasis(x, y, z));
    const pq = group.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    group.quaternion.copy(pq.multiply(wq)); group.updateMatrixWorld(true);
  }

  /** Turn neck + head so the face looks at a world point. */
  lookAt(target, neckShare = 0.4) {
    const j = this.j; this.root.updateMatrixWorld(true);
    j.neck.quaternion.identity(); j.head.quaternion.identity(); j.neck.updateMatrixWorld(true);
    const hp = j.head.getWorldPosition(V()).add(V(0, 0.1, 0));
    const cq = j.chest.getWorldQuaternion(new THREE.Quaternion());
    const up = V(0, 1, 0).applyQuaternion(cq);
    const z = V().subVectors(target, hp).normalize();
    const x = V().crossVectors(up, z).normalize(); const y = V().crossVectors(z, x);
    const D = new THREE.Quaternion().setFromRotationMatrix(this.tmp.m.makeBasis(x, y, z));
    const L = cq.clone().invert().multiply(D);
    j.neck.quaternion.identity().slerp(L, neckShare);
    j.head.quaternion.copy(j.neck.quaternion.clone().invert().multiply(L));
    this.root.updateMatrixWorld(true);
  }
}

/** Box with rounded edges (for shoes and club heads). */
export class RoundedBox extends THREE.BufferGeometry {
  constructor(w, h, d, r = Math.min(w, h, d) * 0.3, seg = 3) {
    super();
    const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
    const p = g.attributes.position, v = new THREE.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const c = new THREE.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
      const n = v.clone().sub(c); if (n.lengthSq() > 0) n.normalize().multiplyScalar(r);
      p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
    }
    g.computeVertexNormals(); this.copy(g);
  }
}
