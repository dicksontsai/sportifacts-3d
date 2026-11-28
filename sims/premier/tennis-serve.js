// Premier example: a right-hander's flat first serve, built by hand against
// published serve biomechanics (see `sources`). Separate from the
// Build-with-Claude example in sims/custom, which stays an unedited example of
// what Claude produces. Read-only in the app: chat answers questions about it
// but never rebuilds or saves it.
//
// Frame: the net is toward +Z, the baseline is z = 0, the server stands in the
// deuce court (x < 0) and serves down the T.

const G = 9.81;
const RELEASE_T = 0.60, CONTACT_T = 1.42;
// Measured from the rig with `node dev/shoot-premier.mjs <out> tennis-serve 0.6,1.42 right 4 0.6,1.42`
// (re-measure after changing the arm or trunk keyframes around these times).
const RELEASE = [-0.36, 1.93, 0.19], CONTACT = [-0.3, 2.78, 0.5];

// Toss: a pure ballistic arc from the release point that arrives at the contact point at contact time.
function toss() {
  const T = CONTACT_T - RELEASE_T, keys = [];
  const v = [0, 1, 2].map(i => (CONTACT[i] - RELEASE[i]) / T); v[1] += 0.5 * G * T;
  for (let k = 0; k <= 8; k++) { const t = T * k / 8; if (k === 8) break; keys.push({ t: +(RELEASE_T + t).toFixed(3), pos: [RELEASE[0] + v[0] * t, RELEASE[1] + v[1] * t - 0.5 * G * t * t, RELEASE[2] + v[2] * t].map(n => +n.toFixed(3)) }); }
  return keys;
}
// Flight: 200 km/h off the strings, slowed by air drag (Cd 0.55), aimed to land near the T; then one bounce.
function flight() {
  const K = 0.5 * 1.2 * 0.55 * Math.PI * 0.033 ** 2 / 0.057, V0 = 200 / 3.6, LAND = [0.45, 17.6];
  const sim = down => {
    const dx = LAND[0] - CONTACT[0], dz = LAND[1] - CONTACT[2], h = Math.hypot(dx, dz), c = Math.cos(down), pts = [];
    let p = [...CONTACT], v = [V0 * c * dx / h, -V0 * Math.sin(down), V0 * c * dz / h], t = 0, bounced = false; const dt = 0.002;
    while (t < 1.2 && p[2] < 26) {
      const s = Math.hypot(...v); v = v.map((u, i) => u - K * s * u * dt - (i === 1 ? G * dt : 0)); p = p.map((u, i) => u + v[i] * dt); t += dt;
      if (p[1] < 0.033 && v[1] < 0) { if (!bounced) pts.land = p[2]; bounced = true; p[1] = 0.033; v = [v[0] * 0.7, -v[1] * 0.73, v[2] * 0.7]; pts.push({ t, p: [...p] }); } // hard court: keeps about 70% of its pace
      else if (Math.round(t / dt) % 25 === 0) pts.push({ t, p: [...p] });
    }
    return pts;
  };
  let lo = 0, hi = 0.25; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if ((sim(m).land ?? 99) > LAND[1]) lo = m; else hi = m; }
  return sim((lo + hi) / 2).map(k => ({ t: +(CONTACT_T + k.t).toFixed(3), pos: k.p.map(n => +n.toFixed(3)) }));
}

export const PREMIER_TENNIS_SERVE = {
  title: 'Tennis serve: flat first serve', sport: 'Tennis',
  summary: 'A right-hander\'s flat first serve from the deuce court, down the T at 200 km/h. Energy flows up the kinetic chain: legs, hips, trunk, shoulder, elbow, wrist. The stages follow the 8-stage serve model used in tennis sports medicine, and the joint angles at the key instants follow motion-capture studies of elite servers.',
  duration: 2.6,
  environment: {
    surface: 'hardcourt',
    lines: [
      { from: [-5.485, 0], to: [5.485, 0] }, { from: [-5.485, 23.77], to: [5.485, 23.77] },
      { from: [-5.485, 0], to: [-5.485, 23.77] }, { from: [5.485, 0], to: [5.485, 23.77] },
      { from: [-4.115, 0], to: [-4.115, 23.77] }, { from: [4.115, 0], to: [4.115, 23.77] },
      { from: [-4.115, 5.485], to: [4.115, 5.485] }, { from: [-4.115, 18.285], to: [4.115, 18.285] }, { from: [0, 5.485], to: [0, 18.285] },
      { from: [0, 0], to: [0, 0.1] }, { from: [0, 23.67], to: [0, 23.77] }
    ],
    fixtures: [{ type: 'net', from: [-6.4, 11.885], to: [6.4, 11.885], height: 0.914, color: '#f4f4f4' }]
  },
  figure: { shirt: '#f2f2ee', pants: '#1f2a3a', cap: true },
  props: [{ type: 'racket', attach: 'handR', length: 0.685, color: '#d0392b', tilt: 0, twist: 0 }],
  keyframes: [
    // ready: side-on, weight forward, racket and ball together
    { t: 0.0, root: [-0.47, 0.93, -0.32], yaw: -72, joints: { pelvis: [6, 0, 0], chest: [4, 14, 0], neck: [0, 55, 0], shoulderL: [42, 8, 0], elbowL: [62, 0, 0], shoulderR: [38, -6, 0], elbowR: [58, 0, 0], hipL: [8, 0, 0], hipR: [8, 0, 0], kneeL: [12, 0, 0], kneeR: [12, 0, 0] } },
    // rock back, hands drop together
    { t: 0.30, root: [-0.48, 0.92, -0.40], yaw: -78, joints: { pelvis: [8, 0, 4], chest: [4, 4, 0], neck: [5, 50, 0], shoulderL: [18, 6, 0], elbowL: [14, 0, 0], shoulderR: [8, 6, 0], elbowR: [18, 0, 0] } },
    // release: tossing arm straight at about head height, hitting arm swinging back
    { t: 0.60, root: [-0.49, 0.92, -0.36], yaw: -84, joints: { pelvis: [2, 0, 6], chest: [0, -4, 4], neck: [-12, 60, 0], shoulderL: [32, 104, 0], elbowL: [4, 0, 0], shoulderR: [-28, 24, 0], elbowR: [18, 0, 0] } },
    // loading: knees bending, hitting shoulder dropping below the tossing shoulder
    { t: 0.85, root: [-0.50, 0.88, -0.29], yaw: -90, joints: { pelvis: [-3, 0, 10], spine: [0, -3, 6], chest: [-5, -8, 8], neck: [-30, 62, 0], shoulderL: [20, 158, 0], elbowL: [0, 0, 0], shoulderR: [-22, 68, 45], elbowR: [72, 0, 0] } },
    // trophy: deepest knee bend, hips pushed toward the net, racket up
    { t: 1.05, root: [-0.50, 0.83, -0.22], yaw: -94, joints: { pelvis: [-6, 0, 12], spine: [-2, -5, 8], chest: [-8, -12, 10], neck: [-38, 60, 0], shoulderL: [10, 170, 0], elbowL: [0, 0, 0], shoulderR: [-15, 95, 95], elbowR: [100, 0, 0], wristR: [-10, 0, 0] } },
    // leg drive: legs extend, racket starts to fall behind the back
    { t: 1.18, root: [-0.50, 0.93, -0.15], yaw: -82, joints: { pelvis: [-8, 0, 8], spine: [-4, 0, 4], chest: [-12, -4, 6], neck: [-40, 55, 0], shoulderL: [30, 120, 0], elbowL: [30, 0, 0], shoulderR: [-10, 100, 130], elbowR: [112, 0, 0], wristR: [-15, 0, 0] } },
    // racket drop: maximum shoulder external rotation as the feet leave the ground
    { t: 1.31, root: [-0.49, 1.04, -0.05], yaw: -56, joints: { pelvis: [-4, 0, -2], spine: [-4, 2, -4], chest: [-12, 6, -6], neck: [-40, 40, 0], shoulderL: [40, 50, 0], elbowL: [80, 0, 0], shoulderR: [0, 106, 170], elbowR: [116, 0, 0], wristR: [-20, 0, 0], hipL: [-8, 0, 0], hipR: [-10, 0, 0], kneeL: [14, 0, 0], kneeR: [20, 0, 0], ankleL: [-35, 0, 0], ankleR: [-35, 0, 0] } },
    // upward swing: elbow extends, shoulder starts to rotate inward
    { t: 1.38, root: [-0.48, 1.09, 0.04], yaw: -32, joints: { pelvis: [4, 0, -9], spine: [2, 2, -8], chest: [0, 8, -12], neck: [-38, 25, 0], shoulderL: [35, 20, 0], elbowL: [100, 0, 0], shoulderR: [12, 112, 95], elbowR: [62, 0, 0], wristR: [-25, 0, 0], hipL: [-4, 0, 0], hipR: [-14, 0, 0], kneeL: [10, 0, 0], kneeR: [24, 0, 0], ankleL: [-38, 0, 0], ankleR: [-38, 0, 0] } },
    // contact
    { t: 1.42, root: [-0.47, 1.11, 0.10], yaw: -18, joints: { pelvis: [8, 0, -12], spine: [4, 0, -10], chest: [6, 8, -16], neck: [-35, 10, 0], shoulderL: [30, 10, 0], elbowL: [105, 0, 0], shoulderR: [20, 115, 40], elbowR: [20, 0, 0], wristR: [-15, 0, 0], hipL: [0, 0, 0], hipR: [-18, 0, 0], kneeL: [10, 0, 0], kneeR: [30, 0, 0], ankleL: [-38, 0, 0], ankleR: [-38, 0, 0] } },
    // just after: shoulder internal rotation and forearm pronation carry the racket out and down
    { t: 1.47, root: [-0.46, 1.10, 0.17], yaw: -12, joints: { pelvis: [14, 4, -10], spine: [6, 2, -8], chest: [10, 10, -10], neck: [-20, 5, 0], shoulderL: [30, 8, 0], elbowL: [105, 0, 0], shoulderR: [48, 100, -20], elbowR: [14, 0, 0], wristR: [25, 0, -50], hipL: [10, 0, 0], hipR: [-28, 0, 0], kneeL: [12, 0, 0], kneeR: [45, 0, 0], ankleL: [-30, 0, 0], ankleR: [-38, 0, 0] } },
    // landing on the front foot inside the court, back leg kicks up for balance
    { t: 1.58, root: [-0.44, 0.95, 0.34], yaw: -6, joints: { pelvis: [28, 8, -4], spine: [8, 4, -2], chest: [10, 14, 0], neck: [-10, 0, 0], shoulderL: [25, 10, 0], elbowL: [100, 0, 0], shoulderR: [55, 40, -40], elbowR: [22, 0, 0], wristR: [20, 0, -40], hipL: [35, 0, 0], hipR: [-48, 0, 0], kneeL: [28, 0, 0], kneeR: [78, 0, 0], ankleL: [0, 0, 0], ankleR: [-30, 0, 0] } },
    // follow-through across the body
    { t: 1.85, root: [-0.42, 0.89, 0.48], yaw: 0, joints: { pelvis: [30, 18, 0], spine: [8, 6, 0], chest: [8, 14, 0], neck: [-15, -10, 0], shoulderL: [20, 15, 0], elbowL: [90, 0, 0], shoulderR: [42, -28, 0], elbowR: [42, 0, 0], wristR: [10, 0, 0], hipL: [48, 0, 0], hipR: [-30, 0, 0], kneeL: [40, 0, 0], kneeR: [70, 0, 0], ankleL: [8, 0, 0], ankleR: [-20, 0, 0] } },
    // recover: back foot comes through, ready for the return
    { t: 2.40, root: [-0.50, 0.91, 0.66], yaw: 4, joints: { pelvis: [12, 0, 0], spine: [4, 0, 0], chest: [4, 0, 0], neck: [-5, 0, 0], shoulderL: [40, 6, 0], elbowL: [70, 0, 0], shoulderR: [36, -4, 0], elbowR: [66, 0, 0], wristR: [0, 0, 0], hipL: [16, 0, 0], hipR: [16, 0, 0], kneeL: [22, 0, 0], kneeR: [22, 0, 0], ankleL: [6, 0, 0], ankleR: [6, 0, 0] } }
  ],
  plants: [
    // platform stance: front foot about 45 degrees to the baseline, back foot parallel to it
    { foot: 'L', pos: [-0.42, -0.13], yaw: -48, from: 0, to: 1.08 },
    { foot: 'R', pos: [-0.52, -0.58], yaw: -86, from: 0, to: 1.06 },
    { foot: 'L', pos: [-0.42, -0.13], yaw: -48, from: 1.08, to: 1.30, heel: 0, heelTo: 0.15 },
    { foot: 'R', pos: [-0.52, -0.58], yaw: -86, from: 1.06, to: 1.24, heel: 0, heelTo: 0.15 },
    { foot: 'L', pos: [-0.39, 0.44], yaw: -12, from: 1.58, to: 2.6 },
    { foot: 'R', pos: [-0.66, 0.74], yaw: 4, from: 2.12, to: 2.6 }
  ],
  ball: { radius: 0.033, color: '#d8f03a', keys: [{ t: 0, held: 'handL' }, ...toss(), { t: CONTACT_T, contact: true }, ...flight().filter(k => k.t <= 2.6)] },
  moments: [],
  camera: { target: [-0.4, 1.5, 0.1], distance: 6, view: 'right' },
  sources: []
};
