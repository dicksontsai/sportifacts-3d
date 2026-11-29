// Golf scene: puts the ideal swing, the club, the ball and the hole on the shared stage.
import { THREE, mat, mesh } from '../../lib/stage.js';
import { Figure } from '../../lib/figure.js';
import { buildSwing, poseAt, ballLie, groundAt, BUTT } from './swing.js';
import { makeClub, poseClub, makeBall, buildCourse, makeSpray } from './props.js';
import { playShot, layout } from './physics.js';
import { clubById } from './data.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

export class GolfScene {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group(); stage.scene.add(this.root);
    this.fig = new Figure({ glove: 'L', colors: { shirt: 0x2c6e8f, pants: 0x3a3f48, cap: 0xf2f2ee } });
    this.overlays = { plane: true, trail: true, tracer: true, aim: true };
    this.camMode = 'auto';
    stage.onUserOrbit = () => { this.camMode = 'free'; this.onCamMode && this.onCamMode('free'); };
  }
  load(setup) {
    this.setup = setup;
    // tear down
    this.root.clear();
    const club = clubById(setup.club);
    this.rig = new THREE.Group(); this.rig.rotation.order = 'YZX'; this.root.add(this.rig);
    this.rig.add(this.fig.root);
    // swing (built with the rig flat, then tilted)
    this.rig.rotation.set(0, 0, 0); this.rig.updateMatrixWorld(true);
    const sw = this.sw = buildSwing(setup, this.fig);
    const P = sw.P;
    // on a slope, lift the tilted patch (and everything standing on it) clear of the flat course planes
    this.lift = P.deg ? 1.4 * Math.sin(P.deg * D2R) + 0.03 : 0;
    this.rig.position.y = this.lift;
    this.rig.rotation.set(0, (-P.bodyAim + P.stanceOpen) * D2R, P.rigTilt * D2R); // body aimed right = negative yaw; open stance = positive
    this.rig.updateMatrixWorld(true);
    // course
    this.lay = layout(setup);
    const course = buildCourse(setup, this.lay, P);
    this.root.add(course.group); this.flagPos = course.flagPos;
    // tilt the local patch to the slope
    course.local.rotation.order = 'YZX';
    course.local.position.y = this.lift; course.local.rotation.y = this.rig.rotation.y;
    if (P.ground === 'above') course.local.rotation.x = -P.deg * D2R;
    else if (P.ground === 'below') course.local.rotation.x = P.deg * D2R;
    else course.local.rotation.z = P.rigTilt * D2R;
    // club + ball (+ tee)
    this.club = makeClub(club); this.rig.add(this.club);
    this.ball = makeBall(); this.root.add(this.ball);
    this.ballStart = V(0, sw.lieY, 0).applyMatrix4(this.rig.matrixWorld);
    if (setup.terrain === 'tee') {
      const h = sw.lieY - 0.0213;
      const tee = new THREE.Group(); const wood = mat(0xf2f2ee);
      const peg = mesh(new THREE.CylinderGeometry(0.0035, 0.0012, 0.05, 8), wood); peg.position.y = h - 0.026; tee.add(peg);
      const cupT = mesh(new THREE.CylinderGeometry(0.008, 0.0035, 0.01, 10), wood); cupT.position.y = h - 0.002; tee.add(cupT);
      this.rig.add(tee);
    }
    // the shot itself: the one ideal shot for this setup
    this.shot = playShot({ ...setup, aim: P.aim });
    this.impactT = sw.impactT;
    const flightEnd = this.impactT + this.shot.restT;
    this.duration = Math.max(sw.swingEnd + 0.4, flightEnd + 0.8);
    // overlays
    this.buildOverlays();
    // impact effects
    const brush = P.part && P.part.id !== 'half'; // a chip or pitch brushes the grass; it does not take a divot
    const kind = brush ? null : setup.terrain === 'gsbunker' || setup.terrain === 'fwbunker' ? 'sand' : (club.type === 'iron' || club.type === 'wedge' || club.type === 'hybrid') && !['tee', 'hardpan'].includes(setup.terrain) ? 'turf' : null;
    this.spray = kind ? makeSpray(kind, P.part ? 0.6 : setup.terrain === 'fwbunker' ? 0.45 : 1) : null;
    if (this.spray) { this.spray.position.copy(this.ballStart).setY(this.ballStart.y - sw.lieY + 0.002); this.spray.rotation.y = this.rig.rotation.y; this.root.add(this.spray); }
    if (kind === 'turf') {
      this.divot = mesh(new THREE.PlaneGeometry(0.14, 0.05), mat(0x6b5236, { rough: 1 }), { cast: false, receive: true });
      this.divot.rotation.x = -Math.PI / 2; this.divot.position.set(0.09, 0.004, 0); this.divot.visible = false; this.rig.add(this.divot);
    } else this.divot = null;
    this.stage.shadowFocus(V(0, 1, -0.8), 3.5);
    this.setPresets();
    this.update(0);
  }
  setPresets() {
    const z0 = -this.sw.dz;
    // Face-on stands far enough back, and looks high enough, to keep the whole club in the picture at the top of a
    // full swing; a chip or pitch keeps the closer view. 3.2 keeps the ball clear of the buttons along the bottom
    // with the woods, which stand farther from the ball.
    const back = Math.max(3.9, 1.9 * (this.clubTop || 0));
    // In grass the impact camera looks down over the blades, or they hide the ball and the clubhead: fully in deep rough, a little in the first cut.
    const terId = this.sw.P.ter.id, lift = terId === 'rough' ? 1 : terId === 'firstcut' ? 0.3 : 0;
    const toW = (x, y, z) => V(x, y, z).applyMatrix4(this.rig.matrixWorld).toArray();
    // Overhead hangs plumb above the golfer with the target toward the bottom of the picture. Hung square to the
    // ground instead, an uphill lie swung the camera back past the golfer and turned the picture upside down.
    const ot = toW(0, 0, z0 * 0.6), o1 = toW(1, 0, z0 * 0.6), oh = Math.hypot(o1[0] - ot[0], o1[2] - ot[2]) || 1, ox = [(o1[0] - ot[0]) / oh, 0, (o1[2] - ot[2]) / oh];
    this.stage.setPresets({
      face: { label: 'Face-on', pos: toW(0.15, 1.2, Math.max(z0 + back, 3.2)), target: toW(0, 0.85 + 0.15 * Math.min(1, (back - 3.9) / 0.4), z0 * 0.7) },
      dtl: { label: 'Down the line', pos: toW(-4.6, 1.45, z0 * 0.55), target: toW(1.0, 0.85, z0 * 0.55) },
      target: { label: 'From the target', pos: toW(4.4, 1.35, z0), target: toW(0, 0.9, z0) },
      overhead: { label: 'Overhead', pos: [ot[0] + 0.01 * ox[0], ot[1] + 5.4, ot[2] + 0.01 * ox[2]], target: ot },
      impact: { label: 'Impact cam', pos: toW(0.55 - 0.1 * lift, 0.16 + 0.5 * lift, 0.9 - 0.2 * lift), target: toW(-0.05, 0.06 - 0.04 * lift, -0.1) },
    });
  }
  buildOverlays() {
    const sw = this.sw;
    // club path trail: sample clubhead positions
    const pts = [], times = []; this.clubTop = 0;
    for (let t = sw.keys[1].t; t <= sw.swingEnd; t += 1 / 240) {
      const o = poseAt(sw, this.fig, t, null); pts.push(o.headR.clone().applyMatrix4(this.rig.matrixWorld)); times.push(t);
      this.clubTop = Math.max(this.clubTop, o.headR.y); // how high the clubhead gets, for framing the face-on view
    }
    // clubhead speed at impact from the animation (for the readout)
    const k = Math.round((sw.impactT - sw.keys[1].t) * 240);
    this.animSpeed = pts[k + 1] && pts[k - 1] ? pts[k + 1].distanceTo(pts[k - 1]) * 120 / 0.44704 : 0;
    this.trailTimes = times;
    // hands, shaft and clubface at each named position, in the golfer's frame (ball at the origin, x toward the target,
    // y up, z away from the golfer) with the body landmarks the hands are read against
    const inv = this.rig.matrixWorld.clone().invert(), at = j => this.fig.j[j].getWorldPosition(V()).applyMatrix4(inv);
    this.posData = {};
    for (const m of sw.marks) {
      const o = poseAt(sw, this.fig, m.t, null);
      this.posData[m.id] = { hands: o.handsR.clone(), cd: o.cd.clone(), f: o.f.clone(), head: o.headR.clone(), hip: at('pelvis'), shL: at('shoulderL'), shR: at('shoulderR'), top: at('head') };
    }
    const tg = new THREE.BufferGeometry().setFromPoints(pts);
    const cols = new Float32Array(pts.length * 3);
    times.forEach((t, i) => { const c = new THREE.Color(t < sw.impactT - sw.Td ? 0x40a9ff : t < sw.impactT ? 0xff8a3d : 0xf5f5f5); c.toArray(cols, i * 3); });
    tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    this.trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }));
    this.root.add(this.trail);
    // ball tracer
    const sp = this.shot.pts.map(p => this.flightToWorld(p));
    this.tracer = new THREE.Line(new THREE.BufferGeometry().setFromPoints(sp), new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95 }));
    this.root.add(this.tracer);
    // swing plane
    const B = sw.B, HT = sw.HTa;
    const corners = [HT.clone().add(B.e1.clone().multiplyScalar(-1.7)), HT.clone().add(B.e1.clone().multiplyScalar(1.7)), HT.clone().add(B.e1.clone().multiplyScalar(1.7)).add(B.e2.clone().multiplyScalar(1.9)), HT.clone().add(B.e1.clone().multiplyScalar(-1.7)).add(B.e2.clone().multiplyScalar(1.9))];
    const pg = new THREE.BufferGeometry().setFromPoints([corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]]); pg.computeVertexNormals();
    this.plane = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false }));
    this.plane.renderOrder = 2; this.rig.add(this.plane);
    // alignment sticks: target line (yellow, true target) and the body line (white, where the feet aim)
    this.aim = new THREE.Group(); this.root.add(this.aim);
    { const P = this.sw.P; this.aim.rotation.order = 'YZX'; this.aim.position.y = this.lift || 0; if (P.ground === 'above') this.aim.rotation.x = -P.deg * D2R; else if (P.ground === 'below') this.aim.rotation.x = P.deg * D2R; else this.aim.rotation.z = P.rigTilt * D2R; }
    const stick = (len, color) => { const m = mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 8), mat(color, { rough: 0.6 }), { cast: false }); m.rotation.z = Math.PI / 2; return m; };
    const tl = stick(2.2, 0xffd23f); tl.position.set(0.9, 0.01, 0.12); this.aim.add(tl);
    const body = new THREE.Group(); const bl = stick(2.0, 0xf4f4f4), feet = new THREE.Group(); feet.position.set(-this.sw.P.ballPos, 0.012, -sw.dz + 0.17); feet.rotation.y = (this.sw.P.feetOpen || 0) * D2R; feet.add(bl); body.add(feet); // the white stick follows the feet line, open for chips and pitches
    const bp = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 8), mat(0xf4f4f4, { rough: 0.6 }), { cast: false }); bp.rotation.x = Math.PI / 2; bp.position.set(0, 0.012, -sw.dz + 0.42); body.add(bp);
    this.rig.add(body); this.bodyLine = body;
  }
  flightToWorld(p) { return V(this.ballStart.x + p.x, 0.0213 + p.y + Math.max(0, (this.ballStart.y - 0.0213) * (1 - Math.min(1, p.t * 4))), this.ballStart.z + p.z); }
  ballAt(t) {
    if (t < this.impactT) return this.ballStart.clone();
    const tt = t - this.impactT, pts = this.shot.pts;
    if (tt >= pts[pts.length - 1].t) return this.flightToWorld(pts[pts.length - 1]);
    let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].t <= tt) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], f = (tt - a.t) / ((b.t - a.t) || 1);
    return this.flightToWorld({ t: tt, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f });
  }
  update(t) {
    const sw = this.sw, ball = this.ballAt(t);
    this.ball.position.copy(ball);
    // keep the ball visible from far away (a real ball is 4 cm across)
    const dCam = this.stage.camera.position.distanceTo(ball); this.ball.scale.setScalar(t > this.impactT ? Math.max(1, dCam / 9) : 1);
    const o = poseAt(sw, this.fig, t, t > this.impactT ? ball : null);
    poseClub(this.club, o.handsR, o.cd, o.f, BUTT + sw.P.gripDown);
    // overlays
    const ti = this.trailTimes; let n = 0; while (n < ti.length && ti[n] <= t) n++;
    this.trail.geometry.setDrawRange(0, n); this.trail.visible = this.overlays.trail;
    const tt = t - this.impactT; let m = 0; const sp = this.shot.pts; while (m < sp.length && sp[m].t <= tt) m++;
    this.tracer.geometry.setDrawRange(0, m); this.tracer.visible = this.overlays.tracer && tt > 0;
    this.plane.visible = this.overlays.plane; this.aim.visible = this.overlays.aim; this.bodyLine.visible = this.overlays.aim;
    if (this.spray) this.spray.update(t - this.impactT);
    if (this.divot) this.divot.visible = t > this.impactT + 0.01;
    this.cameraAuto(t, ball);
    this.t = t;
  }
  cameraAuto(t, ball) {
    if (this.camMode !== 'auto') return;
    const face = this.stage.presets.face; if (!face) return;
    const fp = V(...face.pos), ft = V(...face.target);
    // stay face-on until the golfer has reached the finish, then go after the ball
    const go = Math.max(0.35, this.sw.swingEnd - this.impactT - 0.1), s = smooth(this.impactT + go, this.impactT + go + 1.05, t);
    // Glide toward the shot camera instead of jumping: scrubbing the timeline moves
    // the ball (and so the follow cam) by tens of metres per drag step.
    const now = performance.now(), dt = Math.min(0.1, (now - (this._camT || now)) / 1000); this._camT = now;
    const k = this.snapCam ? 1 : 1 - Math.exp(-dt * 9); this.snapCam = false;
    if (s <= 0) { this.stage.place(fp, ft, k); return; }
    // Follow from behind, sitting on the line from the tee through the ball, so a straight
    // shot draws a straight tracer. A camera off that line sees the near part of the tracer
    // sweep across the screen, which reads as the ball curving.
    // It trails the ball by more the further the ball has gone, then closes in once the ball is down, so the
    // viewer sees it stop beside the hole instead of a dot on a far green.
    const near = smooth(this.impactT + this.shot.landT, this.impactT + this.shot.restT + 0.5, t), far = 6 + ball.x * 0.28;
    const cx = ball.x - (far + (Math.min(far, 6) - far) * near), onLine = Math.abs(ball.x) > 0.5 ? ball.z * cx / ball.x : 0;
    // On a chip or pitch the spot behind the ball is where the golfer is standing: step out to the ball's side of
    // the line there, so the camera goes round the golfer instead of through the club.
    const fol = V(cx, 2.2 - 0.5 * near + ball.y * 0.35, onLine + 1.6 * (1 - smooth(1.5, 4.5, Math.abs(cx))));
    const ftar = V(ball.x, ball.y * 0.8 + 0.5 * near, ball.z); // look a little above the ball at the end, so the flag stays in the picture
    const p = fp.clone().lerp(fol, s);
    p.z = fp.z + (fol.z - fp.z) * smooth(this.impactT + go, this.impactT + go + 0.55, t); // get behind the line first, then pull back
    // the view turns to the ball before the camera crosses the line, so it never looks back past the golfer at the trees
    this.stage.place(p, ft.lerp(ftar, smooth(this.impactT + go, this.impactT + go + 0.5, t)), k);
  }
  marks() {
    const sw = this.sw, ms = sw.marks.map(m => ({ t: m.t, label: m.label || m.name, short: m.id === 'top' ? 'Top' : (['P1', 'P4', 'P7', 'P10'].includes(m.id) && m.short) || m.id, kind: ['P1', 'P4', 'P7', 'P10', 'top'].includes(m.id) ? 'major' : 'minor', id: m.id, note: m.note }));
    ms.push({ t: this.impactT + this.shot.landT, label: 'Ball lands', short: 'Lands', kind: 'major', id: 'land' });
    ms.push({ t: this.impactT + this.shot.restT, label: 'Ball stops', short: 'Stops', kind: 'major', id: 'rest' });
    return ms;
  }
  warp() {
    const sw = this.sw, t1 = sw.keys[1].t, ti = this.impactT, fin = sw.swingEnd, end = this.duration;
    const land = ti + this.shot.landT;
    return [[0, 0], [t1, 0.06], [ti, 0.5], [fin, 0.68], [Math.max(fin + 0.1, land), 0.84], [Math.max(fin + 0.2, end), 1]];
  }
}
function smooth(a, b, t) { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }
