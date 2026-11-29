// Premier example: a right-hander's four-seam fastball from the stretch, built by hand against
// published pitching biomechanics (see `sources`).
// Read-only in the app: chat answers questions about it but
// never rebuilds or saves it.
//
// Frame: the pitcher throws toward +Z. The front edge of the rubber is z = 0 and the back point of
// home plate is z = 18.44 (60 ft 6 in). His throwing arm is on -X (the third-base side), so the
// "Right side" camera is the open side. Heights are above the level of home plate; the rubber is
// 0.254 m (10 in) up and the mound falls 1 inch per foot toward the plate.
import { moundHeight } from '../../lib/specplayer.js';

// ---- timing (seconds). Foot strike to release is 0.145 s in professional pitchers (Fleisig et al. 1999).
const LIFT_T = 1.00, STRIKE_T = 1.65, MER_T = 1.765, RELEASE_T = 1.795, DURATION = 3.0;

// ---- ball flight -------------------------------------------------------------------------------
// Measured from the rig with `node dev/spec-sheet.mjs x sims/premier/baseball-fastball.js <RELEASE_T> right probe`
// (the `handR` point; re-measure after changing the trunk or arm keyframes near release).
const RELEASE = [-0.351, 1.747, 2.013];
const MPH = 0.44704, G = 9.81;
// 2025 league-wide four-seam averages (panel source [1]): 94.5 mph and 2,322 rpm.
const V0 = 94.5 * MPH;
// Air: drag and Magnus lift on a 145 g, 9 1/8 in ball in 1.2 kg/m3 air. Cd 0.34 is the mean that league ball tracking
// measures for pitched balls (Nathan & Young 2020). CL is set so the spin moves the ball as far as the average
// major-league four-seamer: +16 in of "ride" (panel source [2]) and 7.5 in of arm-side run (panel source [3]). Lab values for this
// spin are about 0.2. The ball does not rise, it just drops less.
const K = 0.5 * 1.2 * Math.PI * 0.0369 ** 2 / 0.145, CD = 0.34, CL = 0.194, TILT = 25 * Math.PI / 180;
const PLATE_FRONT = 18.44 - 0.432, TARGET = [0.05, 0.86]; // crosses the front of the plate upper-middle
const R_BALL = 0.037;
const ZONE = [0.48, 0.56]; // strike zone drawn at the plate: bottom edge and height (hollow of the knee to mid-chest for a 6 ft hitter)

// One flight from release until `tEnd` seconds later. With no catcher the ball carries on past the plate and skips on the grass.
function fly(dir, spin = 1, tEnd = 0.6) {
  const pts = []; let p = [...RELEASE], v = dir.map(c => c * V0), t = 0, plate = null; const dt = 0.001;
  const ax = [-Math.cos(TILT), -Math.sin(TILT), 0]; // spin axis: backspin tilted toward the arm side
  while (t < tEnd) {
    const s = Math.hypot(...v), m = [ax[1] * v[2] - ax[2] * v[1], ax[2] * v[0] - ax[0] * v[2], ax[0] * v[1] - ax[1] * v[0]];
    v = v.map((c, i) => c + (-K * CD * s * c + spin * K * CL * s * m[i] - (i === 1 ? G : 0)) * dt);
    p = p.map((c, i) => c + v[i] * dt); t += dt;
    if (!plate && p[2] >= PLATE_FRONT) plate = { t, pos: [...p], mph: Math.hypot(...v) / MPH };
    const bounce = p[1] < R_BALL && v[1] < 0;
    if (bounce) { p[1] = R_BALL; v = [v[0] * 0.7, -v[1] * 0.45, v[2] * 0.7]; spin = 0; } // grass takes the pace and the spin off
    if (bounce || Math.round(t / dt) % 25 === 0) pts.push({ t, pos: [...p] });
  }
  return { pts, plate };
}
function aim() { // a few passes of correcting the launch direction land the ball on the target
  let d = [0, -0.03, 1];
  for (let i = 0; i < 6; i++) {
    const n = Math.hypot(...d), u = d.map(c => c / n), hit = fly(u).plate.pos, L = PLATE_FRONT - RELEASE[2];
    d = [u[0] + (TARGET[0] - hit[0]) / L, u[1] + (TARGET[1] - hit[1]) / L, u[2]];
  }
  const n = Math.hypot(...d); return d.map(c => c / n);
}
const DIR = aim(), FLIGHT = fly(DIR, 1, DURATION - RELEASE_T), NOSPIN = fly(DIR, 0);
/** Numbers the notes quote, worked out from the same flight the sim draws. */
export const FASTBALL_FACTS = {
  time: FLIGHT.plate.t, plateMph: FLIGHT.plate.mph,
  rideIn: (FLIGHT.plate.pos[1] - NOSPIN.plate.pos[1]) / 0.0254, runIn: (NOSPIN.plate.pos[0] - FLIGHT.plate.pos[0]) / 0.0254,
  dropIn: (RELEASE[1] + DIR[1] / DIR[2] * (PLATE_FRONT - RELEASE[2]) - FLIGHT.plate.pos[1]) / 0.0254,
  releaseHeightFt: RELEASE[1] / 0.3048, extensionFt: RELEASE[2] / 0.3048,
  // where it crosses the front of the plate, [x, height] in metres: the real pitch, the same throw with no spin, and the straight line it was thrown on
  plate: FLIGHT.plate.pos.slice(0, 2), noSpin: NOSPIN.plate.pos.slice(0, 2),
  aimed: [0, 1].map(i => RELEASE[i] + DIR[i] / DIR[2] * (PLATE_FRONT - RELEASE[2])),
  zone: { half: 0.216, bottom: ZONE[0], top: ZONE[0] + ZONE[1] }
};
function ballKeys() {
  const r = n => +n.toFixed(3), keys = [{ t: 0, held: 'handR' }, { t: RELEASE_T, pos: RELEASE }];
  for (const k of FLIGHT.pts) keys.push({ t: r(RELEASE_T + k.t), pos: k.pos.map(r) });
  return keys;
}

// ---- the delivery ---------------------------------------------------------------------------------
const H = (x, z) => +moundHeight(x, z).toFixed(3);
const RUBBER_FOOT = [0.02, 0.09], LAND = [-0.15, 1.70], FINISH = [-0.56, 1.80]; // ankle spots [x, z]; stride = 1.61 m, 89% of height

// One row per keyframe: time, pelvis position [x, y, z] (y as on flat ground + mound height), heading, then joints.
const kf = (t, root, yaw, j) => ({ t, root, yaw, joints: j });
const KEYFRAMES = [
  // set position: side-on to the plate, hands together
  kf(0.00, [-0.06, 1.165, 0.26], -90, { pelvis: [4, 0, 0], spine: [2, 0, 0], chest: [2, 0, 0], neck: [0, 40, 0], head: [0, 45, 0],
    shoulderR: [26, 10, -40], elbowR: [96, 0, 0], wristR: [0, 0, 0], shoulderL: [26, 10, -40], elbowL: [96, 0, 0], wristL: [0, 0, 0] }),
  kf(0.40, [-0.06, 1.165, 0.26], -90, { pelvis: [4, 0, 0], spine: [2, 0, 0], chest: [2, 0, 0], neck: [0, 40, 0], head: [0, 45, 0],
    shoulderR: [26, 10, -40], elbowR: [96, 0, 0], shoulderL: [26, 10, -40], elbowL: [96, 0, 0] }),
  kf(0.70, [-0.06, 1.19, 0.16], -97, { pelvis: [5, 0, 2], spine: [3, -2, 0], chest: [2, -3, 0], neck: [0, 43, 0], head: [0, 48, 0],
    shoulderR: [36, 10, -40], elbowR: [100, 0, 0], shoulderL: [36, 10, -40], elbowL: [100, 0, 0] }),
  // top of the leg lift: balanced over the back leg, front hip coiled closed
  kf(LIFT_T, [-0.05, 1.185, 0.11], -105, { pelvis: [6, 0, 3], spine: [3, -3, 0], chest: [3, -5, 0], neck: [0, 45, 0], head: [0, 50, 0],
    shoulderR: [44, 10, -40], elbowR: [104, 0, 0], shoulderL: [44, 10, -40], elbowL: [104, 0, 0] }),
  // hands break, hips start down the slope ahead of the shoulders
  kf(1.20, [-0.05, 1.15, 0.22], -103, { pelvis: [7, 0, 5], spine: [3, -3, 2], chest: [2, -5, 2], neck: [0, 45, 0], head: [0, 50, 0],
    shoulderR: [35, 8, -35], elbowR: [80, 0, 0], shoulderL: [40, 15, -35], elbowL: [85, 0, 0] }),
  kf(1.40, [-0.07, 1.06, 0.52], -97, { pelvis: [5, 0, 4], spine: [2, -4, 2], chest: [2, -6, 2], neck: [0, 45, 0], head: [0, 50, 0],
    shoulderR: [-10, 25, -20], elbowR: [25, 0, 0], shoulderL: [20, 65, -30], elbowL: [45, 0, 0] }),
  // just before foot strike: arms long and opposite, legs in a wide split
  kf(1.57, [-0.09, 0.80, 0.85], -82, { pelvis: [3, 0, 3], spine: [2, -10, 2], chest: [1, -14, 1], neck: [0, 43, 0], head: [0, 48, 0],
    shoulderR: [-25, 85, 35], elbowR: [45, 0, 0], wristR: [-5, 0, 0], shoulderL: [10, 85, -40], elbowL: [35, 0, 0] }),
  // the last of the drop onto the front foot: hips only, so they slow into the landing and rise out of it without a jolt
  kf(1.61, [-0.096, 0.755, 0.922], -72.6, {}),
  // foot strike: pelvis already opening, shoulders still closed, elbow at shoulder height
  kf(STRIKE_T, [-0.10, 0.735, 0.99], -58, { pelvis: [2, 0, 3], spine: [1, -18, 2], chest: [0, -27, 1], neck: [0, 42, 0], head: [0, 48, 0],
    shoulderR: [-22, 90, 50], elbowR: [85, 0, 0], wristR: [-10, 0, 0], shoulderL: [5, 85, -60], elbowL: [80, 0, 0] }),
  kf(1.68, [-0.10, 0.745, 1.036], -40.5, {}),
  // arm cocking: the trunk turns, the forearm lays back
  kf(1.71, [-0.10, 0.775, 1.08], -22, { pelvis: [3, 0, -2], spine: [2, -10, -2], chest: [0, -13, -2], neck: [0, 25, 4], head: [0, 28, 4],
    shoulderR: [-13, 93, 110], elbowR: [95, 0, 0], wristR: [-25, 0, 0], shoulderL: [15, 55, -40], elbowL: [115, 0, 0] }),
  // maximum external rotation: chest square to the plate, forearm laid back about 170 degrees
  kf(MER_T, [-0.10, 0.835, 1.16], 0, { pelvis: [18, 0, -5], spine: [8, 2, -5], chest: [-2, 3, -4], neck: [0, 2, 8], head: [-5, 3, 8],
    shoulderR: [-6, 97, 172], elbowR: [95, 0, 0], wristR: [-40, 0, 0], shoulderL: [15, 30, -50], elbowL: [130, 0, 0] }),
  // release: trunk 35 degrees forward and 20 degrees to the glove side, elbow 25 degrees short of straight
  kf(RELEASE_T, [-0.10, 0.875, 1.22], 8, { pelvis: [18, 0, -7], spine: [10, 8, -8], chest: [8, 12, -7], neck: [-12, -10, 10], head: [-12, -10, 8],
    shoulderR: [0, 110, 95], elbowR: [25, 0, 0], wristR: [5, 0, 0], shoulderL: [10, 22, -60], elbowL: [135, 0, 0] }),
  // deceleration: the arm turns in and slows
  kf(1.84, [-0.10, 0.90, 1.28], 16, { pelvis: [27, 0, -7], spine: [13, 18, -7], chest: [9, 28, -6], neck: [-15, -25, 5], head: [-15, -25, 5],
    shoulderR: [34, 110, 20], elbowR: [20, 0, 0], wristR: [30, 0, 0], shoulderL: [5, 22, -60], elbowL: [130, 0, 0] }),
  // follow-through: chest over the front thigh, back leg swings up behind
  kf(1.96, [-0.11, 0.965, 1.36], 26, { pelvis: [36, 0, -4], spine: [12, 28, -4], chest: [6, 38, -3], neck: [-10, -30, 0], head: [-10, -25, 0],
    shoulderR: [38, 82, -10], elbowR: [30, 0, 0], wristR: [20, 0, 0], shoulderL: [5, 25, -55], elbowL: [120, 0, 0] }),
  kf(2.08, [-0.12, 0.97, 1.40], 32, { pelvis: [36, 0, 0], spine: [12, 28, -2], chest: [6, 36, 0], neck: [-10, -30, 0], head: [-10, -25, 0],
    shoulderR: [38, 80, -10], elbowR: [40, 0, 0], wristR: [10, 0, 0], shoulderL: [5, 25, -55], elbowL: [118, 0, 0] }),
  kf(2.28, [-0.22, 1.00, 1.52], 30, { pelvis: [28, 0, 0], spine: [10, 8, 0], chest: [6, 10, 0], neck: [-12, -15, 0], head: [-12, -15, 0],
    shoulderR: [35, 5, -10], elbowR: [50, 0, 0], wristR: [0, 0, 0], shoulderL: [25, 20, -15], elbowL: [110, 0, 0] }),
  // fielding position: square to the plate, glove up
  kf(2.50, [-0.34, 1.02, 1.72], 12, { pelvis: [18, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], neck: [-8, -4, 0], head: [-8, -4, 0],
    shoulderR: [30, 12, -20], elbowR: [80, 0, 0], shoulderL: [55, 15, -30], elbowL: [100, 0, 0] }),
  kf(DURATION, [-0.35, 1.03, 1.74], 10, { pelvis: [16, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], neck: [-7, -3, 0], head: [-7, -3, 0],
    shoulderR: [30, 12, -20], elbowR: [80, 0, 0], shoulderL: [55, 15, -30], elbowL: [100, 0, 0] })
];

// Foot paths: [t, x, sole height, z, toe direction, heel lift, knee direction]. A foot on the ground sits at the mound height there.
const path = rows => rows.map(([t, x, y, z, yaw, heel = 0, knee = yaw]) => ({ t, pos: [x, y, z], yaw, heel, knee }));
const STEPS = [
  { foot: 'L', keys: path([ // stride leg: lift, then down and out, landing slightly closed
    [0.00, 0.00, H(0, 0.43), 0.43, -90], [0.40, 0.00, H(0, 0.43), 0.43, -90],
    [0.70, -0.14, 0.56, 0.36, -95, 0.07], [LIFT_T, -0.40, 0.78, 0.13, -105, 0.07],
    [1.20, -0.38, 0.56, 0.30, -100, 0.06], [1.40, -0.27, 0.34, 0.95, -80, 0.03], [1.56, -0.20, 0.19, 1.46, -40, 0],
    [STRIKE_T, LAND[0], H(...LAND), LAND[1], -10], [DURATION, LAND[0], H(...LAND), LAND[1], -10]]) },
  { foot: 'R', keys: path([ // drive leg: on the rubber, rolls onto the toe, drags off it through release, then swings up and around
    [0.00, RUBBER_FOOT[0], 0.254, RUBBER_FOOT[1], -90], [1.30, RUBBER_FOOT[0], 0.254, RUBBER_FOOT[1], -90],
    [1.50, RUBBER_FOOT[0], 0.254, RUBBER_FOOT[1], -100, 0.03, -90], [STRIKE_T, 0.03, H(0, 0.16) + 0.02, 0.16, -135, 0.09, -75],
    [1.71, 0.02, H(0, 0.34) + 0.035, 0.34, -155, 0.13, -40], [MER_T, 0.01, H(0, 0.53) + 0.035, 0.53, -168, 0.15, -15], [RELEASE_T, 0.00, H(0, 0.63) + 0.035, 0.63, -175, 0.17, -5],
    [1.90, -0.10, 0.42, 0.82, -180, 0.15, 10], [2.04, -0.24, 0.66, 0.96, -170, 0.12, 0], [2.24, -0.55, 0.42, 1.28, -100, 0.08, -30],
    [2.46, FINISH[0], H(...FINISH), FINISH[1], -12, 0, -12], [DURATION, FINISH[0], H(...FINISH), FINISH[1], -12, 0, -12]]) }
];

const F = FASTBALL_FACTS, n1 = v => v.toFixed(1), n0 = v => Math.round(v);

export const PREMIER_BASEBALL_FASTBALL = {
  title: 'Baseball pitch: four-seam fastball', sport: 'Baseball',
  summary: 'A right-hander\'s four-seam fastball from the stretch at the 2025 major-league average: 94.5 mph with 2,322 rpm of backspin. The body is a whip: the stride carries it down the mound, the front leg braces, the hips turn before the shoulders, and the arm lays back and snaps through in about a seventh of a second. Positions and timing follow published motion-capture studies of pitching.',
  duration: DURATION,
  environment: {
    surface: 'field',
    lines: [{ from: [2.8, 15.64], to: [24, -5.56] }, { from: [-2.8, 15.64], to: [-24, -5.56] }], // foul lines; the plate fixture chalks the stretch across the dirt
    fixtures: [
      { type: 'mound', pos: [0, 0, 0], height: 0.254 },
      { type: 'plate', pos: [0, 0, 18.44] },
      { type: 'zone', pos: [0, ZONE[0], PLATE_FRONT], height: ZONE[1], color: '#ffffff' }
    ]
  },
  figure: { shirt: '#f1f1ec', pants: '#e4e4de', cap: true },
  props: [{ type: 'glove', attach: 'handL', color: '#2b4f9e' }],
  keyframes: KEYFRAMES,
  steps: STEPS,
  ball: { radius: R_BALL, color: '#f5f2e8', keys: ballKeys() },
  contacts: [{ hand: 'handR', on: 'handL', from: 0, to: 1.12 }],
  moments: [
    { t: 0.2, label: 'Set', note: 'From the stretch he stands side-on, back foot against the rubber, hands together at the chest. The rubber is 60 ft 6 in from the back point of home plate and 10 in above it, so the whole pitch runs downhill.' },
    { t: LIFT_T, label: 'Leg lift', note: 'The front knee comes up to about hip height while he balances over the back leg with the hands still together. The front hip turns slightly away from the plate, which coils the pelvis before anything moves forward.' },
    { t: 1.4, label: 'Stride', note: 'The hands break and the hips lead down the slope while the head and shoulders stay back. The throwing hand swings down and back as the glove reaches at the plate. The front foot stays low and sweeps out, not up.' },
    { t: STRIKE_T, label: 'Foot strike', note: 'The stride is 89% of his height (pros: 85 to 90%). The front foot lands slightly closed with the knee bent. The pelvis has already begun to face the plate (about 35 degrees) while the shoulders are still closed: that stretch between hips and shoulders is where velocity is stored. The throwing elbow is at shoulder height, bent about 90 degrees.' },
    { t: MER_T, label: 'Max layback', note: 'Maximum external rotation: the chest is square to the plate and the forearm lies back until it is nearly parallel to the ground, about 170 degrees in pros. The front of the shoulder and the inside of the elbow carry their highest loads here, just 0.03 s before release.' },
    { t: RELEASE_T, label: 'Release', note: `0.145 s after foot strike. The trunk is tilted about 35 degrees forward and 20 degrees to the glove side, the front knee is firming up, and the elbow is 25 degrees short of straight. The shoulder turns in at up to 7,500 degrees per second, the fastest joint motion measured in sport. The ball leaves ${n1(F.releaseHeightFt)} ft high and ${n1(F.extensionFt)} ft in front of the rubber.` },
    { t: 1.84, label: 'Deceleration', note: 'The ball is gone but the arm is still moving at full speed. The muscles at the back of the shoulder now have to brake it while the joint is being pulled forward. Letting the trunk keep folding over the front leg spreads that braking over a longer path.' },
    { t: 2.0, label: 'Follow-through', note: 'The chest finishes over a firm front leg, the throwing hand ends outside the front knee and the back leg swings up behind as a counterweight. A long, relaxed finish is a sign the arm slowed down gradually.' },
    { t: +(RELEASE_T + F.time).toFixed(3), label: 'At the plate', note: `The ball reaches the front of the plate ${F.time.toFixed(2)} s after release, down to ${n0(F.plateMph)} mph from air drag. With no spin it would fall ${n0(F.dropIn + F.rideIn)} in below the line it was thrown on. Backspin cuts that to ${n0(F.dropIn)} in (${n0(F.rideIn)} in of "ride") and moves it ${n0(F.runIn)} in toward the arm side. A four-seamer never rises: it just drops less than the hitter expects.` },
    { t: 2.55, label: 'Fielding position', note: 'He lands balanced and square to the plate with the glove up. He is the closest fielder to the hitter, and a line drive back through the middle gets to him in under half a second.' }
  ],
  // Opens from behind the pitcher on the throwing-arm side, looking at the plate, so the delivery and the ball's path to the
  // strike zone are in one picture. From the side views the ball is out of the frame two metres after release.
  camera: { target: [-0.1, 1.0, 1.0], distance: 4.8, view: 'right', best: [-3.0, 2.0, -4.2], bestTarget: [0, 1.2, 4] },
  sources: [ // short forms (the player keeps 6 lines of 140 characters); the full citations are in baseball-fastball-panel.js
    'Fleisig GS et al. (1999). Kinematic and kinetic comparison of baseball pitching among various levels of development. J Biomech 32(12).',
    'Diffendaffer AZ et al. (2023). The Clinician\'s Guide to Baseball Pitching Biomechanics. Sports Health 15(2):274-281.',
    'Blum R (2025). Flamethrowers rule mound as right-hander average 4-seam fastball reaches 95 mph. Associated Press, 30 Sep.',
    'MLB.com Glossary (2024). Induced Vertical Break (IVB). Gielen A (2022). Basics of Baseball Pitch Movement. Driveline Baseball.',
    'Nathan A, Young C (2020). Exploring the Variation in the Drag Coefficient of the Baseball. FanGraphs, 31 Jul.',
    'Office of the Commissioner of Baseball (2024). Official Baseball Rules: Rules 2.01 and 5.07(a)(2).'
  ]
};
