// Premier example: a right-hander's flat first serve, built by hand against
// published serve biomechanics (see `sources`). Separate from the
// Build-with-Claude example in sims/custom, which stays an unedited example of
// what Claude produces. Read-only in the app: chat answers questions about it
// but never rebuilds or saves it.
//
// Frame: the net is toward +Z, the baseline is z = 0, the server stands in the
// deuce court (x < 0) and serves down the T.

const G = 9.81;
const RELEASE_T = 0.80, CONTACT_T = 1.57;
// Measured from the rig with `node dev/shoot-premier.mjs <out> tennis-serve 0.8 right 0.799,1.57`
// (re-measure after changing the arm or trunk keyframes around these times).
const RELEASE = [-0.729, 2.022, 0.034], CONTACT = [-0.808, 2.716, 0.502];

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
  summary: 'A right-hander\'s flat first serve from the deuce court, down the T at 200 km/h. Energy flows up the kinetic chain: legs, hips, trunk, shoulder, elbow, wrist. The stages follow the 8-stage serve model used in tennis sports medicine, and the toss and ball flight are computed from gravity and air drag.',
  duration: 2.7,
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
    // ready: bent forward over the front foot, ball against the strings
    { t: 0.0, root: [-0.46, 0.90, -0.35], yaw: -80, joints: { pelvis: [32, 0, 0], chest: [8, 10, 0], neck: [10, 30, 0], shoulderL: [42, 0, 0], elbowL: [25, 0, 0], shoulderR: [40, -12, 0], elbowR: [20, 0, 0], wristR: [0, -55, 0], hipL: [8, 0, 0], hipR: [8, 0, 0], kneeL: [12, 0, 0], kneeR: [12, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0] } },
    // rock back: weight to the back foot, arms drop and separate
    { t: 0.45, root: [-0.50, 0.93, -0.55], yaw: -85, joints: { pelvis: [4, 0, 2], chest: [2, 0, 0], neck: [8, 35, 0], shoulderL: [12, 6, 0], elbowL: [10, 0, 0], shoulderR: [-5, 8, 0], elbowR: [8, 0, 0], wristR: [0, -10, 0] } },
    // release: tossing arm straight, ball leaves the fingers above head height; hitting arm long, down and back
    { t: 0.80, root: [-0.50, 0.92, -0.45], yaw: -88, joints: { pelvis: [0, 0, 6], chest: [0, -4, 6], neck: [-15, 60, 0], shoulderL: [10, 122, 0], elbowL: [3, 0, 0], shoulderR: [-12, 42, 0], elbowR: [8, 0, 0], wristR: [0, 0, 0] } },
    // toss arm reaches vertical, racket comes up, knees start to bend
    { t: 1.02, root: [-0.50, 0.87, -0.37], yaw: -92, joints: { pelvis: [-2, 0, 10], spine: [0, -3, 6], chest: [-4, -8, 8], neck: [-30, 62, 0], shoulderL: [5, 172, 0], elbowL: [0, 0, 0], shoulderR: [-15, 80, 70], elbowR: [85, 0, 0], wristR: [-5, 0, 0] } },
    // trophy: deepest knee bend, hips pushed over the baseline, hitting elbow at shoulder height
    { t: 1.20, root: [-0.50, 0.78, -0.20], yaw: -95, joints: { pelvis: [-6, 0, 22], spine: [-2, -4, 8], chest: [-8, -10, 10], neck: [-40, 60, 0], shoulderL: [5, 176, 0], elbowL: [0, 0, 0], shoulderR: [-18, 92, 100], elbowR: [98, 0, 0], wristR: [-10, 0, 0] } },
    // leg drive: legs extend, racket starts to fall behind the back
    { t: 1.34, root: [-0.50, 0.93, -0.19], yaw: -82, joints: { pelvis: [-8, 0, 6], spine: [-4, 0, 4], chest: [-12, -2, 4], neck: [-42, 52, 0], shoulderL: [25, 130, 0], elbowL: [35, 0, 0], shoulderR: [-8, 105, 135], elbowR: [115, 0, 0], wristR: [-10, 30, 0] } },
    // racket drop: maximum shoulder external rotation as the feet leave the ground
    { t: 1.47, root: [-0.49, 1.09, -0.11], yaw: -58, joints: { pelvis: [-6, 0, -2], spine: [-8, 2, -6], chest: [-16, 6, -8], neck: [-40, 38, 0], shoulderL: [45, 40, 0], elbowL: [95, 0, 0], shoulderR: [5, 120, 165], elbowR: [118, 0, 0], wristR: [-10, 65, 0], hipL: [-6, 0, 0], hipR: [-10, 0, 0], kneeL: [12, 0, 0], kneeR: [18, 0, 0], ankleL: [-38, 0, 0], ankleR: [-38, 0, 0] } },
    // upward swing: elbow extends, shoulder starts to rotate inward
    { t: 1.53, root: [-0.48, 1.14, -0.02], yaw: -34, joints: { pelvis: [0, 0, -4], spine: [0, 2, -8], chest: [-4, 8, -10], neck: [-38, 22, 0], shoulderL: [20, 10, -45], elbowL: [105, 0, 0], shoulderR: [8, 130, 130], elbowR: [50, 0, 0], wristR: [-20, 30, 0], hipL: [-4, 0, 0], hipR: [-14, 0, 0], kneeL: [10, 0, 0], kneeR: [24, 0, 0], ankleL: [-38, 0, 0], ankleR: [-38, 0, 0] } },
    // contact
    { t: 1.57, root: [-0.47, 1.15, 0.04], yaw: -20, joints: { pelvis: [5, 0, -4], spine: [3, 0, -10], chest: [4, 8, -12], neck: [-35, 8, 0], shoulderL: [10, 6, -70], elbowL: [100, 0, 0], shoulderR: [4, 142, 40], elbowR: [15, 0, 0], wristR: [-10, 0, 0], hipL: [-4, 0, 0], hipR: [-10, 0, 0], kneeL: [14, 0, 0], kneeR: [26, 0, 0], ankleL: [-38, 0, 0], ankleR: [-38, 0, 0] } },
    // just after: shoulder internal rotation and forearm pronation carry the racket out and down
    { t: 1.62, root: [-0.46, 1.14, 0.115], yaw: -14, joints: { pelvis: [10, 4, -4], spine: [6, 2, -8], chest: [10, 10, -8], neck: [-18, 4, 0], shoulderL: [10, 6, -70], elbowL: [100, 0, 0], shoulderR: [45, 105, -25], elbowR: [12, 0, 0], wristR: [25, 0, -50], hipL: [14, 0, 0], hipR: [-12, 0, 0], kneeL: [14, 0, 0], kneeR: [40, 0, 0], ankleL: [-25, 0, 0], ankleR: [-38, 0, 0] } },
    // landing on the front foot inside the court, back leg kicks up for balance
    { t: 1.74, root: [-0.44, 1.02, 0.295], yaw: -8, joints: { pelvis: [42, 8, -2], spine: [8, 4, 0], chest: [8, 12, 0], neck: [-30, 0, 0], shoulderL: [15, 10, -60], elbowL: [95, 0, 0], shoulderR: [50, 10, -30], elbowR: [20, 0, 0], wristR: [10, 0, -20], hipL: [56, 0, 0], hipR: [6, 0, 0], kneeL: [22, 0, 0], kneeR: [75, 0, 0], ankleL: [0, 0, 0], ankleR: [-30, 0, 0] } },
    // follow-through across the body
    { t: 2.0, root: [-0.42, 0.89, 0.47], yaw: 0, joints: { pelvis: [32, 16, 0], spine: [8, 6, 0], chest: [8, 12, 0], neck: [-20, -5, 0], shoulderL: [20, 15, 0], elbowL: [90, 0, 0], shoulderR: [35, -25, 0], elbowR: [45, 0, 0], wristR: [10, 0, 0], hipL: [48, 0, 0], hipR: [24, 0, 0], kneeL: [40, 0, 0], kneeR: [62, 0, 0], ankleL: [8, 0, 0], ankleR: [-20, 0, 0] } },
    // recover: back foot comes through, ready for the return
    { t: 2.5, root: [-0.50, 0.91, 0.68], yaw: 4, joints: { pelvis: [12, 0, 0], spine: [4, 0, 0], chest: [4, 0, 0], neck: [-5, 0, 0], shoulderL: [40, 6, 0], elbowL: [70, 0, 0], shoulderR: [36, -4, 0], elbowR: [66, 0, 0], wristR: [0, 0, 0], hipL: [16, 0, 0], hipR: [16, 0, 0], kneeL: [22, 0, 0], kneeR: [22, 0, 0], ankleL: [6, 0, 0], ankleR: [6, 0, 0] } }
  ],
  plants: [
    // platform stance: front foot about 45 degrees to the baseline, back foot parallel to it
    { foot: 'L', pos: [-0.42, -0.22], yaw: -38, from: 0, to: 1.05 },
    { foot: 'R', pos: [-0.52, -0.67], yaw: -72, from: 0, to: 1.05 },
    { foot: 'L', pos: [-0.42, -0.22], yaw: -38, from: 1.05, to: 1.44, heel: 0, heelTo: 0.16 },
    { foot: 'R', pos: [-0.52, -0.67], yaw: -72, from: 1.05, to: 1.40, heel: 0, heelTo: 0.16 },
    { foot: 'L', pos: [-0.38, 0.46], yaw: -10, from: 1.74, to: 1.86, heel: 0.10, heelTo: 0 },
    { foot: 'L', pos: [-0.38, 0.46], yaw: -10, from: 1.86, to: 2.7 },
    { foot: 'R', pos: [-0.66, 0.80], yaw: 4, from: 2.28, to: 2.7 }
  ],
  ball: { radius: 0.033, color: '#d8f03a', keys: [{ t: 0, held: 'handL' }, ...toss(), { t: CONTACT_T, contact: true }, ...flight().filter(k => k.t <= 2.7)] },
  moments: [
    { t: 0.0, label: 'Start', note: 'Stage 1 of the 8-stage model. Platform stance: front foot angled toward the net post, back foot nearly parallel to the baseline, feet about shoulder width apart. He starts bent forward over the front foot with the ball against the strings, then rocks back.' },
    { t: 0.80, label: 'Release', note: 'The ball leaves the fingertips above head height from a straight, slow tossing arm that lifts along the baseline. Here it rises 1.1 m more, peaks 0.4 m above the contact point and drifts about 0.45 m into the court, so the server has to move forward to hit it.' },
    { t: 1.02, label: 'Loading', note: 'The tossing arm reaches vertical, the knees start to bend and the hitting shoulder drops below the tossing shoulder. The racket comes up late: the hitting arm is still on its way to the trophy position.' },
    { t: 1.20, label: 'Trophy', note: 'Deepest knee bend with both heels off the ground. The hips push forward over the baseline while the trunk leans back, the tossing arm points at the ball, and the hitting elbow sits at shoulder height bent about 90 degrees. The legs drive up from here.' },
    { t: 1.47, label: 'Racket drop', note: 'The legs have pushed the body off the ground, and that push drives the racket down behind the back. The shoulder is rotated back as far as it goes: elite servers measure about 170 degrees of external rotation here, roughly 0.1 s before contact.' },
    { t: 1.53, label: 'Acceleration', note: 'Elbow extension comes first, then the upper arm rotates inward at over 2,000 degrees per second in elite men. That inward rotation supplies about half of the racket head speed at contact, and wrist flexion about another third.' },
    { t: 1.57, label: 'Contact', note: 'Struck 2.72 m up (about 1.5 times his height) and half a metre inside the baseline, with the feet 20 cm off the ground. In elite servers the elbow is still bent about 20 degrees and the trunk tilts well away from the hitting arm. The ball is on the strings for about 5 ms and leaves at 200 km/h.' },
    { t: 1.62, label: 'Deceleration', note: 'The forearm keeps turning over and the racket swings out and down to the right before crossing the body. The muscles at the back of the shoulder work hardest here, braking the arm, which is why servers train them.' },
    { t: 1.74, label: 'Landing', note: 'He lands on the front foot about 0.45 m inside the baseline, trunk folded forward, back leg kicked up behind for balance. The ball crosses the net a moment later, 0.25 s after contact.' },
    { t: 1.94, label: 'Bounce', note: 'The ball lands near the T 0.37 s after contact. Air drag has slowed it from 200 to about 145 km/h, and the bounce takes it to about 100 km/h, so the returner sees roughly half the speed it left the racket with.' }
  ],
  camera: { target: [-0.45, 1.45, 0.0], distance: 4.8, view: 'right' },
  sources: [
    'Kovacs & Ellenbecker (2011), An 8-stage model for evaluating the tennis serve, Sports Health 3(6)',
    'Fleisig et al. (2003), Kinematics used by world class tennis players to produce high-velocity serves, Sports Biomechanics 2(1)',
    'Elliott, Marshall & Noffal (1995), Contributions of upper limb segment rotations during the power serve, J Applied Biomechanics 11',
    'ITF court dimensions; ball flight from drag on a 57 g, 6.6 cm ball'
  ]
};
