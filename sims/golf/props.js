// Golf props: clubs, ball, tee, the hole you are playing, and impact effects.
import { THREE, mat, mesh, grassTexture } from '../../lib/stage.js';
import { RoundedBox } from '../../lib/figure.js';
import { YD } from './data.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

/** A club whose origin is the butt of the grip; -Y runs down the shaft to the hosel. */
export function makeClub(club) {
  const g = new THREE.Group(); g.name = 'club';
  const L = club.len;
  const steel = mat(0xc9ced4, { rough: 0.25, metal: 0.9 });
  const graphite = mat(0x23272e, { rough: 0.4, metal: 0.3 });
  const shaftM = club.type === 'driver' || club.type === 'wood' || club.type === 'hybrid' ? graphite : steel;
  const grip = mesh(new THREE.CylinderGeometry(0.0125, 0.0095, 0.27, 12), mat(0x1b1b1b, { rough: 0.9 })); grip.position.y = -0.135; g.add(grip);
  const shaft = mesh(new THREE.CylinderGeometry(0.0075, 0.0045, L - 0.27, 10), shaftM); shaft.position.y = -0.27 - (L - 0.27) / 2; g.add(shaft);
  // head frame: x' = heel side, y' = up from the sole, z' = face normal (square)
  const lie = club.lie * D2R;
  const hf = new THREE.Group(); hf.position.y = -L;
  hf.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(Math.sin(lie), Math.cos(lie), 0), V(-Math.cos(lie), Math.sin(lie), 0), V(0, 0, 1)));
  g.add(hf);
  const lofted = new THREE.Group(); lofted.rotation.x = -club.loft * D2R * 0.9; hf.add(lofted);
  const head = new THREE.Group(); hf.add(head);
  const chrome = mat(0xd9dde2, { rough: 0.2, metal: 0.95 }), black = mat(0x15181d, { rough: 0.35, metal: 0.4 }), face = mat(0x9aa1aa, { rough: 0.35, metal: 0.8 });
  // toe is toward -x'
  if (club.type === 'driver' || club.type === 'wood') {
    const s = club.type === 'driver' ? 1 : 0.78;
    const body = mesh(new THREE.SphereGeometry(1, 28, 18), black); body.scale.set(0.062 * s, 0.03 * s, 0.056 * s); body.position.set(-0.058 * s, 0.031 * s, -0.052 * s); head.add(body);
    const fp = mesh(new RoundedBox(0.105 * s, 0.05 * s, 0.006), face); fp.position.set(-0.058 * s, 0.03 * s, 0.0); lofted.add(fp);
    const hosel = mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.05, 10), black); hosel.position.set(0.01, 0.022, -0.01); hosel.rotation.z = -(Math.PI / 2 - lie); head.add(hosel);
  } else if (club.type === 'hybrid') {
    const body = mesh(new THREE.SphereGeometry(1, 24, 16), black); body.scale.set(0.05, 0.024, 0.04); body.position.set(-0.048, 0.024, -0.035); head.add(body);
    const fp = mesh(new RoundedBox(0.085, 0.04, 0.006), face); fp.position.set(-0.048, 0.024, 0); lofted.add(fp);
  } else if (club.type === 'putter') {
    const blade = mesh(new RoundedBox(0.11, 0.026, 0.028, 0.006), chrome); blade.position.set(-0.06, 0.014, -0.014); head.add(blade);
    const line = mesh(new THREE.BoxGeometry(0.002, 0.001, 0.02), mat(0xffffff)); line.position.set(-0.06, 0.0275, -0.015); head.add(line);
    const neck = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), chrome); neck.position.set(-0.004, 0.035, -0.01); head.add(neck);
  } else {
    const wedge = club.type === 'wedge';
    const w = wedge ? 0.078 : 0.074, h = wedge ? 0.05 : 0.042;
    const blade = mesh(new RoundedBox(w, h, 0.014, 0.005), chrome); blade.position.set(-w / 2 - 0.012, h / 2, -0.009); lofted.add(blade);
    const groove = mat(0x8c939b, { rough: 0.5, metal: 0.7 });
    for (let i = 0; i < 6; i++) { const gr = mesh(new THREE.BoxGeometry(w * 0.7, 0.0012, 0.001), groove, { cast: false }); gr.position.set(-w / 2 - 0.012, 0.008 + i * h * 0.13, -0.0015); lofted.add(gr); }
    const hosel = mesh(new THREE.CylinderGeometry(0.0075, 0.009, 0.065, 10), chrome); hosel.position.set(0.008, 0.03, -0.006); hosel.rotation.z = -(Math.PI / 2 - lie); head.add(hosel);
  }
  g.userData.len = L;
  return g;
}

/** Point the club: grip point (where the lead hand sits) and unit shaft direction cd (toward the head), face normal f. */
export function poseClub(g, gripPt, cd, f, gripOffset) {
  const y = cd.clone().negate();
  const z = f.clone().sub(y.clone().multiplyScalar(f.dot(y))).normalize();
  const x = V().crossVectors(y, z);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  g.position.copy(gripPt).add(y.clone().multiplyScalar(gripOffset)); // butt sits above the lead hand
}

export function makeBall() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(Math.random() * 64, Math.random() * 64, 1.6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const b = mesh(new THREE.SphereGeometry(0.02134, 24, 18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }));
  b.name = 'ball'; return b;
}

/** Ground, hole and dressing for a setup. Returns {group, local (tilted patch under the golfer), flagPos}. */
export function buildCourse(setup, lay, plan) {
  const G = new THREE.Group();
  const tex = grassTexture('#5e9c3f', '#548f37', 10, 0.05); tex.repeat.set(1, 60); tex.rotation = Math.PI / 2;
  const roughTex = grassTexture('#3f7a2c', '#3b7429', 2, 0.14); roughTex.repeat.set(40, 40);
  const far = 420;
  const roughM = new THREE.MeshStandardMaterial({ map: roughTex, roughness: 1 });
  // The flat ground is a stack of sheets a centimetre apart (rough, fairway, fringe, green, sand, cup).
  // Seen from 100 m away that gap is smaller than the depth buffer can resolve, so the sheets used to
  // flicker through each other while the follow camera moved. Draw them first, in stacking order, each
  // painting over the last whatever the depth buffer says; everything else still depth-tests against them.
  const layer = (m, order) => { m.material = m.material.clone(); m.material.depthFunc = THREE.AlwaysDepth; m.renderOrder = order; return m; };
  const base = layer(mesh(new THREE.PlaneGeometry(1400, 1400), roughM, { cast: false, receive: true }), -60); base.rotation.x = -Math.PI / 2; base.position.set(200, -0.03, 0); G.add(base);
  const fwW = lay.kind === 'putt' ? 60 : (lay.fairwayHalf || 16 * YD) * 2;
  const fwTex = grassTexture('#69a845', '#5c9a3b', 14, 0.04); fwTex.wrapS = fwTex.wrapT = THREE.RepeatWrapping; fwTex.repeat.set(far / 12, 1);
  const fw = layer(mesh(new THREE.PlaneGeometry(far, fwW), new THREE.MeshStandardMaterial({ map: fwTex, roughness: 0.95 }), { cast: false, receive: true }), -50);
  fw.rotation.x = -Math.PI / 2; fw.position.set(far / 2 - 30, -0.02, 0); G.add(fw);
  // trees along both sides
  const trunkM = mat(0x5a4130), leafM = mat(0x2f5e2a, { rough: 1 }), leafM2 = mat(0x3c6d31, { rough: 1 });
  const rnd = mulberry(11);
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, x = -40 + rnd() * 380, z = side * (fwW / 2 + 14 + rnd() * 40);
    const h = 9 + rnd() * 9; const tr = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(0.25, 0.35, h * 0.4, 6), trunkM); trunk.position.y = h * 0.2; tr.add(trunk);
    const cone = mesh(new THREE.ConeGeometry(2.4 + rnd() * 2, h * 0.8, 8), rnd() > .5 ? leafM : leafM2); cone.position.y = h * 0.62; tr.add(cone);
    tr.position.set(x, -0.03, z); G.add(tr);
  }
  // distance markers every 50 yd
  for (let yd = 50; yd <= 300; yd += 50) {
    const post = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), mat(yd % 100 ? 0xf4f4f4 : 0x2f6fb3)); post.position.set(yd * YD, 0.5, -(fwW / 2 + 1.5)); G.add(post);
  }
  let flagPos = null;
  const greenM = new THREE.MeshStandardMaterial({ map: grassTexture('#79b951', '#73b24b', 16, 0.02), roughness: 0.9 });
  const addGreen = (cx, rx, rz) => {
    const g = layer(mesh(new THREE.CircleGeometry(1, 64), greenM, { cast: false, receive: true }), -30); g.scale.set(rx, rz, 1); g.rotation.x = -Math.PI / 2; g.position.set(cx, -0.01, 0); G.add(g);
    const fringe = layer(mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x5f9f3e, roughness: 1 }), { cast: false, receive: true }), -40); fringe.scale.set(rx + 1.2, rz + 1.2, 1); fringe.rotation.x = -Math.PI / 2; fringe.position.set(cx, -0.015, 0); G.add(fringe);
  };
  const addFlag = (x) => {
    const pole = mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.3, 8), mat(0xf5f5f5)); pole.position.set(x, 1.15, 0); G.add(pole);
    const flag = mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshStandardMaterial({ color: 0xe8b21e, side: THREE.DoubleSide })); flag.position.set(x + 0.25, 2.1, 0); G.add(flag);
    const cup = layer(mesh(new THREE.CircleGeometry(0.054, 24), mat(0x111111), { cast: false }), -10); cup.rotation.x = -Math.PI / 2; cup.position.set(x, -0.002, 0); G.add(cup);
    flagPos = V(x, 0, 0);
  };
  if (lay.kind === 'green') { addGreen(lay.pin, lay.greenR * 1.15, lay.greenR); addFlag(lay.pin);
    // greenside bunkers
    [[-1, 0.6], [1, -0.2]].forEach(([s, o]) => { const b = layer(mesh(new THREE.CircleGeometry(1, 40), mat(0xe3d3a5, { rough: 1 }), { cast: false, receive: true }), -20); b.scale.set(7, 4, 1); b.rotation.x = -Math.PI / 2; b.position.set(lay.pin + o * lay.greenR, -0.008, s * (lay.greenR + 4)); G.add(b); });
  }
  if (lay.kind === 'fairway') { const tgt = mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), mat(0xe8b21e)); tgt.position.set(lay.pin, 1.5, 0); G.add(tgt); flagPos = V(lay.pin, 0, 0); }
  if (lay.kind === 'bunker') { addGreen(lay.pin, lay.greenR * 1.2, lay.greenR); addFlag(lay.pin); }
  if (lay.kind === 'putt') { addGreen(Math.max(lay.pin * 0.6, 3), Math.max(16, lay.pin + 6), 14); addFlag(lay.pin); }

  // local patch under the golfer and ball (tilted for slopes)
  const local = new THREE.Group(); G.add(local);
  const t = setup.terrain;
  const patchM = {
    tee: new THREE.MeshStandardMaterial({ map: grassTexture('#6aa646', '#62a041', 6, 0.04), roughness: 0.95 }),
    fairway: new THREE.MeshStandardMaterial({ map: grassTexture('#69a845', '#5c9a3b', 6, 0.04), roughness: 0.95 }),
    firstcut: new THREE.MeshStandardMaterial({ map: grassTexture('#5a9a3a', '#56933a', 2, 0.08), roughness: 1 }),
    rough: new THREE.MeshStandardMaterial({ map: roughTex, roughness: 1 }),
    fwbunker: mat(0xe3d3a5, { rough: 1 }), gsbunker: mat(0xe6d6a8, { rough: 1 }),
    divot: new THREE.MeshStandardMaterial({ map: grassTexture('#69a845', '#5c9a3b', 6, 0.04), roughness: 0.95 }),
    hardpan: new THREE.MeshStandardMaterial({ map: dirtTexture(), roughness: 1 }),
    green: greenM,
  }[t];
  const patch = mesh(new THREE.CircleGeometry(lay.patchR || (t === 'green' ? 9 : 4.5), 64), patchM, { cast: false, receive: true });
  patch.rotation.x = -Math.PI / 2; patch.position.y = 0.0; local.add(patch);
  if (t === 'fwbunker' || t === 'gsbunker') {
    const lip = mesh(new THREE.TorusGeometry(4.5, 0.25, 8, 60), mat(0x4f8a35, { rough: 1 }), { cast: false, receive: true }); lip.rotation.x = -Math.PI / 2; lip.position.y = 0.05; local.add(lip);
    if (t === 'gsbunker') { const face = mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.55, 40, 1, true, -0.9, 1.8), mat(0x5a9a3a, { rough: 1, extra: { side: THREE.DoubleSide } }), { cast: false, receive: true }); face.position.set(0, 0.27, 0); face.rotation.y = Math.PI / 2; local.add(face); }
  }
  if (t === 'divot') {
    const hole = mesh(new THREE.PlaneGeometry(0.2, 0.07), mat(0x5c4630, { rough: 1 }), { cast: false, receive: true }); hole.rotation.x = -Math.PI / 2; hole.position.set(0.02, 0.002, 0); local.add(hole);
  }
  if (t === 'tee') {
    const markers = [-1, 1].map(s => { const m = mesh(new THREE.SphereGeometry(0.06, 12, 8), mat(0x2f6fb3)); m.position.set(0.4, 0.04, s * 2.2); return m; }); markers.forEach(m => local.add(m));
  }
  if (t === 'rough' || t === 'firstcut') {
    const n = t === 'rough' ? 2400 : 900, hgt = t === 'rough' ? 0.075 : 0.035;
    const blade = new THREE.ConeGeometry(0.0035, 1, 3); blade.translate(0, 0.5, 0);
    const inst = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: t === 'rough' ? 0x3e7a2a : 0x4f8c34, roughness: 1 }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), r = mulberry(5);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.6;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7));
      m4.compose(V(Math.cos(a) * d, 0, Math.sin(a) * d), q, V(1, hgt * (0.6 + r() * 0.8), 1)); inst.setMatrixAt(i, m4);
    }
    local.add(inst);
  }
  return { group: G, local, flagPos };
}

function dirtTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#8f7350'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${60 + Math.random() * 60},${50 + Math.random() * 40},30,0.35)`; x.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 2); }
  for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(90,130,60,0.5)'; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 4, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function mulberry(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Sand spray / turf divot particles, deterministic so scrubbing replays them. */
export function makeSpray(kind) {
  const n = kind === 'sand' ? 260 : 26, r = mulberry(kind === 'sand' ? 3 : 9);
  const geo = kind === 'sand' ? new THREE.SphereGeometry(0.006, 5, 4) : new THREE.BoxGeometry(0.05, 0.012, 0.03);
  const m = new THREE.InstancedMesh(geo, mat(kind === 'sand' ? 0xe3cf9a : 0x4c7d2e, { rough: 1 }), n);
  m.castShadow = true;
  const parts = Array.from({ length: n }, () => ({ vx: 1 + r() * (kind === 'sand' ? 5 : 6), vy: 1 + r() * (kind === 'sand' ? 4.5 : 2.2), vz: (r() - 0.5) * (kind === 'sand' ? 3 : 1), x0: -0.05 + r() * 0.12, z0: (r() - 0.5) * 0.06, spin: r() * 10 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  m.update = (dt) => {
    for (let i = 0; i < n; i++) {
      const p = parts[i];
      if (dt < 0) { m4.makeScale(0, 0, 0); m.setMatrixAt(i, m4); continue; }
      const tt = Math.min(dt, kind === 'sand' ? 1.4 : 1.0);
      let y = p.vy * tt - 4.9 * tt * tt; const land = y < 0;
      const tl = land ? (p.vy / 4.9) : tt; y = Math.max(0, y);
      q.setFromEuler(new THREE.Euler(p.spin * tl, p.spin * tl * 0.5, 0));
      m4.compose(V(p.x0 + p.vx * tl * (kind === 'sand' ? 0.35 : 0.8), y + 0.005, p.z0 + p.vz * tl * 0.3), q, V(1, 1, 1));
      const fade = kind === 'sand' && dt > 1.6 ? 0 : 1; if (!fade) m4.makeScale(0, 0, 0);
      m.setMatrixAt(i, m4);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  m.update(-1); return m;
}
