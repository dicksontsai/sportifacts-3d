// Premier example: a right-hander's flat first serve, built by hand against
// published serve biomechanics (see `sources`). Separate from the
// Build-with-Claude example in sims/custom, which stays an unedited example of
// what Claude produces. Read-only in the app: chat answers questions about it
// but never rebuilds or saves it.
//
// Frame: the net is toward +Z, the baseline is z = 0, the server stands in the
// deuce court (x < 0) and serves down the T.

const G = 9.81;
const path = rows => rows.map(([t, x, y, z, yaw, heel = 0, knee = yaw]) => ({ t, pos: [x, y, z], yaw, heel, knee }));
export const RELEASE_T = 0.80, CONTACT_T = 1.57;
// Measured from the rig with `node dev/shoot-premier.mjs <out> tennis-serve 0.8 right 0.799,1.57`
// (re-measure after changing the arm or trunk keyframes around these times).
export const RELEASE = [-0.729, 2.022, 0.034], CONTACT = [-0.808, 2.716, 0.502];
export const COURT = { netZ: 11.885, netH: 0.914, serviceZ: 18.285, baseZ: 23.77, ballR: 0.033 };
export const SPEED_KMH = 200, LAND = [0.45, 17.6];

// Toss: a pure ballistic arc from the release point that arrives at the contact point at contact time.
export const TOSS_V = [0, 1, 2].map(i => (CONTACT[i] - RELEASE[i]) / (CONTACT_T - RELEASE_T) + (i === 1 ? 0.5 * G * (CONTACT_T - RELEASE_T) : 0));
export const tossAt = t => { const u = t - RELEASE_T; return [RELEASE[0] + TOSS_V[0] * u, RELEASE[1] + TOSS_V[1] * u - 0.5 * G * u * u, RELEASE[2] + TOSS_V[2] * u]; };
function toss() {
  const T = CONTACT_T - RELEASE_T, keys = [];
  for (let k = 0; k < 8; k++) { const t = RELEASE_T + T * k / 8; keys.push({ t: +t.toFixed(3), pos: tossAt(t).map(n => +n.toFixed(3)) }); }
  return keys;
}
// Flight: one serve launched `down` radians below level toward LAND, slowed by air drag (Cd 0.55), with one
// bounce. Returns the path plus the numbers the side panel quotes (times are seconds after contact).
const K = 0.5 * 1.2 * 0.55 * Math.PI * 0.033 ** 2 / 0.057;
export function serveFlight(down, contact = CONTACT, kmh = SPEED_KMH) {
  const V0 = kmh / 3.6, dx = LAND[0] - contact[0], dz = LAND[1] - contact[2], h = Math.hypot(dx, dz), c = Math.cos(down), pts = [], out = { pts };
  let p = [...contact], v = [V0 * c * dx / h, -V0 * Math.sin(down), V0 * c * dz / h], t = 0, bounced = false; const dt = 0.002;
  while (t < 1.2 && p[2] < 34) { // past the far baseline and on to the back of the run-off, so the ball is still moving when the clip ends
    const s = Math.hypot(...v), q = p; v = v.map((u, i) => u - K * s * u * dt - (i === 1 ? G * dt : 0)); p = p.map((u, i) => u + v[i] * dt); t += dt;
    for (const [key, z] of [['net', COURT.netZ], ['base', COURT.baseZ]]) if (q[2] < z && p[2] >= z) { const f = (z - q[2]) / (p[2] - q[2]); out[key] = { t: t - dt + f * dt, x: q[0] + f * (p[0] - q[0]), y: q[1] + f * (p[1] - q[1]), kmh: Math.hypot(...v) * 3.6 }; }
    if (p[1] < 0.033 && v[1] < 0) { // hard court: keeps about 70% of its pace
      const kmhIn = Math.hypot(...v) * 3.6; if (!bounced) pts.land = p[2]; p[1] = 0.033; v = [v[0] * 0.7, -v[1] * 0.73, v[2] * 0.7];
      if (!bounced) out.bounce = { t, x: p[0], z: p[2], kmhIn, kmhOut: Math.hypot(...v) * 3.6 }; bounced = true; pts.push({ t, p: [...p] });
    } else if (Math.round(t / dt) % 25 === 0) pts.push({ t, p: [...p] });
  }
  return out;
}
/** Bisection on the launch angle: the angle below level at which test(flight) flips from true (too flat) to false. */
export function solveDown(test, contact = CONTACT, kmh = SPEED_KMH) {
  let lo = 0, hi = 0.25; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (test(serveFlight(m, contact, kmh))) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const AIM_DOWN = solveDown(f => (f.pts.land ?? 99) > LAND[1]);
const flight = () => serveFlight(AIM_DOWN).pts.map(k => ({ t: +(CONTACT_T + k.t).toFixed(3), pos: k.p.map(n => +n.toFixed(3)) }));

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
    // falling from the peak of the jump: only the hips are keyed, every 0.03 s, so the drop speeds up steadily instead of easing between two keys
    { t: 1.65, root: [-0.454, 1.119, 0.163], yaw: -12.0, joints: {} },
    { t: 1.68, root: [-0.449, 1.087, 0.213], yaw: -10.5, joints: {} },
    { t: 1.71, root: [-0.444, 1.042, 0.259], yaw: -9.2, joints: {} },
    // landing on the front foot inside the court, back leg kicks up for balance
    { t: 1.74, root: [-0.44, 0.985, 0.295], yaw: -8, joints: { pelvis: [42, 8, -2], spine: [8, 4, 0], chest: [8, 12, 0], neck: [-30, 0, 0], shoulderL: [15, 10, -60], elbowL: [95, 0, 0], shoulderR: [50, 10, -30], elbowR: [20, 0, 0], wristR: [10, 0, -20], hipL: [56, 0, 0], hipR: [6, 0, 0], kneeL: [22, 0, 0], kneeR: [75, 0, 0], ankleL: [0, 0, 0], ankleR: [-30, 0, 0] } },
    // the front leg takes the landing: the hips slow to a stop over a tenth of a second, a little lower than they finish
    { t: 1.77, root: [-0.437, 0.931, 0.323], yaw: -6.8, joints: {} },
    { t: 1.80, root: [-0.433, 0.894, 0.348], yaw: -5.7, joints: {} },
    { t: 1.83, root: [-0.430, 0.874, 0.370], yaw: -4.6, joints: {} },
    { t: 1.86, root: [-0.427, 0.87, 0.391], yaw: -3.5, joints: {} },
    // follow-through across the body
    { t: 2.0, root: [-0.42, 0.89, 0.47], yaw: 0, joints: { pelvis: [32, 16, 0], spine: [8, 6, 0], chest: [8, 12, 0], neck: [-20, -5, 0], shoulderL: [20, 15, 0], elbowL: [90, 0, 0], shoulderR: [35, -25, 0], elbowR: [45, 0, 0], wristR: [10, 0, 0], hipL: [48, 0, 0], hipR: [24, 0, 0], kneeL: [40, 0, 0], kneeR: [62, 0, 0], ankleL: [8, 0, 0], ankleR: [-20, 0, 0] } },
    // recover: back foot comes through, ready for the return
    { t: 2.5, root: [-0.50, 0.91, 0.68], yaw: 4, joints: { pelvis: [12, 0, 0], spine: [4, 0, 0], chest: [4, 0, 0], neck: [-5, 0, 0], shoulderL: [40, 6, 0], elbowL: [70, 0, 0], shoulderR: [36, -4, 0], elbowR: [66, 0, 0], wristR: [0, 0, 0], hipL: [16, 0, 0], hipR: [16, 0, 0], kneeL: [22, 0, 0], kneeR: [22, 0, 0], ankleL: [6, 0, 0], ankleR: [6, 0, 0] } }
  ],
  plants: [
    // platform stance: front foot about 45 degrees to the baseline, back foot parallel to it
    { foot: 'L', pos: [-0.42, -0.22], yaw: -38, from: 0, to: 1.05 },
    { foot: 'R', pos: [-0.52, -0.67], yaw: -72, from: 0, to: 1.05 },
    // landings. The front foot's heel comes down on its keyed path below, so the hips are already low when this hold starts:
    // a hold that starts while the hips are still falling pulls them down early, which shows as a hitch
    { foot: 'L', pos: [-0.38, 0.43], yaw: -10, from: 1.86, to: 2.7 },
    { foot: 'R', pos: [-0.66, 0.80], yaw: 4, from: 2.28, to: 2.38, heel: 0.05, heelTo: 0 },
    { foot: 'R', pos: [-0.66, 0.80], yaw: 4, from: 2.38, to: 2.7 }
  ],
  // Between the plants each foot follows a path: [t, x, sole height, z, toe direction, heel lift, knee direction].
  // Without one a foot off the ground hangs from the hip, which pulled the back foot 40 cm along the court as it left and
  // swept it through the surface on the way to its last step.
  steps: [
    { foot: 'L', keys: path([ // front foot: up onto the toes, trails under the body at contact, reaches forward to land first
      [1.05, -0.42, 0, -0.22, -38, 0], [1.18, -0.42, 0, -0.22, -38, 0.018], [1.31, -0.42, 0, -0.22, -38, 0.071], [1.44, -0.42, 0, -0.22, -38, 0.16],
      [1.50, -0.42, 0.06, -0.20, -36, 0.17], [1.57, -0.41, 0.14, -0.14, -30, 0.17],
      [1.64, -0.40, 0.13, 0.08, -20, 0.16], [1.70, -0.39, 0.05, 0.30, -13, 0.16], [1.74, -0.38, 0, 0.43, -10, 0.16],
      [1.78, -0.38, 0, 0.43, -10, 0.13], [1.82, -0.38, 0, 0.43, -10, 0.06], [1.86, -0.38, 0, 0.43, -10, 0]]) },
    { foot: 'R', keys: path([ // back foot: leaves last, kicks up behind as the trunk folds over the landing, then steps through into the court
      [1.05, -0.52, 0, -0.67, -72, 0], [1.17, -0.52, 0, -0.67, -72, 0.019], [1.29, -0.52, 0, -0.67, -72, 0.075], [1.37, -0.52, 0, -0.67, -72, 0.15],
      [1.40, -0.52, 0.035, -0.65, -70, 0.17, -66], [1.46, -0.51, 0.11, -0.58, -64, 0.18, -58], [1.52, -0.49, 0.18, -0.48, -56, 0.18, -45], [1.57, -0.47, 0.24, -0.40, -46, 0.18, -35],
      [1.66, -0.52, 0.48, -0.46, -36, 0.18, -25], [1.74, -0.55, 0.60, -0.42, -30, 0.18, -20], [1.86, -0.60, 0.46, -0.22, -22, 0.17, -15],
      [2.00, -0.64, 0.22, 0.10, -12, 0.14, -8], [2.12, -0.65, 0.08, 0.44, -4, 0.08, 0], [2.21, -0.66, 0.03, 0.70, 2, 0.06], [2.28, -0.66, 0, 0.80, 4, 0.05]]) }
  ],
  ball: { radius: 0.033, color: '#d8f03a', keys: [{ t: 0, held: 'handL' }, ...toss(), { t: CONTACT_T, contact: true }, ...flight().filter(k => k.t <= 2.7)] },
  moments: [
    { t: 0.0, label: 'Start', note: 'Stage 1 of the 8-stage serve model [1]. Platform stance: front foot angled toward the net post, back foot nearly parallel to the baseline, feet about shoulder width apart. The server starts bent forward over the front foot with the ball against the strings, then rocks back.' },
    { t: 0.80, label: 'Release', note: 'The ball leaves the fingertips above head height from a straight, slow tossing arm that lifts along the baseline. Here it rises 1.1 m more, peaks 0.4 m above the contact point and drifts about 0.45 m into the court, so the server has to move forward to hit it.' },
    { t: 1.02, label: 'Loading', note: 'The tossing arm reaches vertical, the knees start to bend and the hitting shoulder drops below the tossing shoulder. The racket comes up late: the hitting arm is still on its way to the trophy position.' },
    { t: 1.20, label: 'Trophy', note: 'Deepest knee bend with both heels off the ground. The hips push forward over the baseline while the trunk leans back, the tossing arm points at the ball, and the hitting elbow sits at shoulder height bent about 90 degrees. The legs drive up from here.' },
    { t: 1.47, label: 'Racket drop', note: 'The legs have pushed the body off the ground, and that push drives the racket down behind the back. The shoulder is rotated back as far as it goes: world-class servers averaged 172 degrees of external rotation at this point [2]. In this serve it comes 0.10 s before contact.' },
    { t: 1.53, label: 'Acceleration', note: 'The elbow straightens, then the upper arm rotates inward, at 2,420 degrees per second on average in world-class men [2]. In a study of power serves that inward rotation supplied 54% of racket head speed at impact, and flexing the hand another 31% [3].' },
    { t: 1.57, label: 'Contact', note: 'Struck 2.72 m up, about 1.5 times the server\'s height [4], and half a metre inside the baseline, with the feet about 20 cm off the ground. World-class servers reach impact with the elbow still slightly bent and the trunk tilted 48 degrees above horizontal [2]. The ball is on the strings for about 5 ms [5] and leaves at 200 km/h.' },
    { t: 1.62, label: 'Deceleration', note: 'The forearm keeps turning over and the racket swings out and down to the hitting side before crossing the body. The muscles at the back of the shoulder work to brake the arm here, which the 8-stage model treats as a stage of its own [1].' },
    { t: 1.74, label: 'Landing', note: 'The server lands on the front foot about 0.45 m inside the baseline, trunk folded forward, back leg kicked up behind for balance. The ball crosses the net a moment later, 0.23 s after contact.' },
    { t: 1.94, label: 'Bounce', note: 'The ball lands near the T 0.37 s after contact. Air drag has slowed it from 200 to about 145 km/h: a served ball lands at about three quarters of its serve speed whatever the pace [4]. The bounce, modelled as keeping 70% of the forward speed, takes it to about 100 km/h, so the returner sees roughly half the speed it left the racket with.' }
  ],
  // Opens from behind the server on the hitting side, looking down the court, so the toss, the contact and the bounce in the
  // service box are all in one picture. The side views sit far enough back to keep the top of the toss in frame.
  camera: { target: [-0.45, 1.7, 0.1], distance: 6.2, view: 'right', best: [-3.8, 2.3, -5.7], bestTarget: [-0.2, 1.5, 2.5] },
  sources: [
    'Kovacs & Ellenbecker (2011), An 8-stage model for evaluating the tennis serve, Sports Health 3(6): 504-513',
    'Fleisig et al. (2003), Kinematics used by world class tennis players to produce high-velocity serves, Sports Biomechanics 2(1): 51-64',
    'Elliott, Marshall & Noffal (1995), Contributions of upper limb segment rotations during the power serve, J Appl Biomech 11(4): 433-442',
    'Cross, Ball Trajectories (University of Sydney School of Physics): drag on a 57 g ball of radius 3.3 cm',
    'Physics of Tennis (University of Sydney School of Physics): impact time and sweet spot',
    'ITF Rules of Tennis 2026: court and net dimensions, foot fault'
  ]
};
