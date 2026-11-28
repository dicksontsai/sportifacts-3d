// Built-in example spec (hand-written in the same format Claude produces), so the
// sim player has something to show before anyone asks Claude for a new one.
export const TENNIS_SERVE = {
  title: 'Tennis serve (flat)', sport: 'Tennis',
  summary: 'A right-hander\'s flat first serve from the deuce court. The legs load in the trophy position, the racket drops behind the back, and the body uncoils from the ground up so the racket head peaks at contact, about 1 m in front of the baseline and 2.7 m high.',
  duration: 2.6,
  environment: {
    surface: 'hardcourt',
    lines: [
      { from: [0, -5.485], to: [0, 5.485] }, { from: [0, -4.115], to: [23.77, -4.115] }, { from: [0, 4.115], to: [23.77, 4.115] },
      { from: [0, -5.485], to: [23.77, -5.485] }, { from: [0, 5.485], to: [23.77, 5.485] },
      { from: [18.29, -4.115], to: [18.29, 4.115] }, { from: [5.48, -4.115], to: [5.48, 4.115] }, { from: [5.48, 0], to: [18.29, 0] }, { from: [23.77, -5.485], to: [23.77, 5.485] }, { from: [0, -0.1], to: [0.15, -0.1] }
    ],
    fixtures: [{ type: 'net', from: [11.89, -6.4], to: [11.89, 6.4], height: 0.914, color: '#f4f4f4' }]
  },
  figure: { shirt: '#f2f2ee', pants: '#1f2a3a', cap: true },
  props: [{ type: 'racket', attach: 'handR', length: 0.69, color: '#d0392b', tilt: -15 }],
  keyframes: [
    { t: 0.0, root: [-0.25, 0.93, -0.3], yaw: 0, joints: { pelvis: [5, 0, 0], kneeL: [12, 0, 0], kneeR: [12, 0, 0], hipL: [8, 0, 0], hipR: [8, 0, 0], shoulderL: [35, 0, 0], elbowL: [70, 0, 0], shoulderR: [30, 10, 0], elbowR: [55, 0, 0], wristR: [0, 0, 0], neck: [10, 30, 0] } },
    { t: 0.35, root: [-0.27, 0.93, -0.3], yaw: 0, joints: { pelvis: [8, -10, 0], kneeL: [10, 0, 0], kneeR: [14, 0, 0], shoulderL: [5, 5, 0], elbowL: [10, 0, 0], shoulderR: [-15, 15, 0], elbowR: [20, 0, 0], neck: [5, 35, 0] } },
    { t: 0.7, root: [-0.24, 0.9, -0.3], yaw: 0, joints: { pelvis: [2, -25, 8], chest: [-5, -10, 8], kneeL: [22, 0, 0], kneeR: [24, 0, 0], hipL: [14, 0, 0], hipR: [14, 0, 0], shoulderL: [120, 15, 0], elbowL: [5, 0, 0], shoulderR: [-30, 70, 35], elbowR: [70, 0, 0], neck: [-15, 35, 0] } },
    { t: 1.0, root: [-0.2, 0.86, -0.28], yaw: 0, joints: { pelvis: [-4, -30, 14], chest: [-10, -15, 10], kneeL: [38, 0, 0], kneeR: [36, 0, 0], hipL: [22, 0, 0], hipR: [20, 0, 0], ankleL: [8, 0, 0], ankleR: [8, 0, 0], shoulderL: [160, 20, 0], elbowL: [0, 0, 0], shoulderR: [0, 95, 70], elbowR: [95, 0, 0], neck: [-35, 30, 0] } },
    { t: 1.2, root: [-0.12, 0.9, -0.25], yaw: 0, joints: { pelvis: [-8, -20, 12], chest: [-14, -10, 8], kneeL: [25, 0, 0], kneeR: [28, 0, 0], hipL: [12, 0, 0], hipR: [10, 0, 0], ankleL: [-10, 0, 0], ankleR: [-10, 0, 0], shoulderL: [120, 15, 0], elbowL: [10, 0, 0], shoulderR: [30, 110, 125], elbowR: [120, 0, 0], neck: [-40, 20, 0] } },
    { t: 1.31, root: [0.0, 1.0, -0.2], yaw: 0, joints: { pelvis: [-4, 0, 6], chest: [-10, 5, 4], kneeL: [8, 0, 0], kneeR: [10, 0, 0], hipL: [2, 0, 0], hipR: [0, 0, 0], ankleL: [-30, 0, 0], ankleR: [-30, 0, 0], shoulderL: [70, 10, 0], elbowL: [30, 0, 0], shoulderR: [120, 60, 60], elbowR: [60, 0, 0], neck: [-45, 10, 0] } },
    { t: 1.37, root: [0.12, 1.06, -0.15], yaw: 0, joints: { pelvis: [0, 20, 0], chest: [-6, 15, -4], kneeL: [2, 0, 0], kneeR: [4, 0, 0], ankleL: [-35, 0, 0], ankleR: [-35, 0, 0], shoulderL: [40, 5, 0], elbowL: [60, 0, 0], shoulderR: [172, 15, 20], elbowR: [5, 0, 0], wristR: [10, 0, 0], neck: [-45, 0, 0] } },
    { t: 1.46, root: [0.3, 1.02, -0.1], yaw: 0, joints: { pelvis: [12, 40, -4], chest: [12, 20, -6], kneeL: [10, 0, 0], kneeR: [5, 0, 0], hipR: [-20, 0, 0], ankleL: [-20, 0, 0], ankleR: [-30, 0, 0], shoulderL: [25, 0, 0], elbowL: [80, 0, 0], shoulderR: [130, 10, 60], elbowR: [10, 0, 0], wristR: [30, 0, 0], neck: [-20, 0, 0] } },
    { t: 1.75, root: [0.55, 0.9, -0.05], yaw: 0, joints: { pelvis: [25, 55, -6], chest: [15, 20, -8], kneeL: [30, 0, 0], kneeR: [10, 0, 0], hipL: [30, 0, 0], hipR: [-35, 0, 0], ankleL: [0, 0, 0], shoulderL: [15, 20, 0], elbowL: [90, 0, 0], shoulderR: [40, -30, 70], elbowR: [20, 0, 0], wristR: [20, 0, 0], neck: [0, -10, 0] } },
    { t: 2.6, root: [0.85, 0.92, 0.0], yaw: 60, joints: { pelvis: [8, 10, 0], chest: [5, 0, 0], kneeL: [18, 0, 0], kneeR: [16, 0, 0], hipL: [10, 0, 0], hipR: [10, 0, 0], shoulderL: [30, 10, 0], elbowL: [60, 0, 0], shoulderR: [35, 10, 0], elbowR: [60, 0, 0], neck: [10, -20, 0] } }
  ],
  ball: { radius: 0.033, color: '#d8f03a', keys: [
    { t: 0, held: 'handL' },
    { t: 0.62, pos: [-0.05, 1.35, 0.15] }, { t: 0.8, pos: [0.08, 2.35, 0.2] }, { t: 1.0, pos: [0.18, 3.05, 0.16] }, { t: 1.12, pos: [0.22, 3.25, 0.14] }, { t: 1.25, pos: [0.26, 3.2, 0.12] }, { t: 1.37, contact: true },
    { t: 1.47, pos: [5.0, 2.25, 0.9] }, { t: 1.57, pos: [9.6, 1.65, 1.5] }, { t: 1.66, pos: [13.6, 0.95, 2.0] }, { t: 1.76, pos: [17.2, 0.03, 2.5] }, { t: 1.9, pos: [20.6, 0.8, 2.9] }, { t: 2.1, pos: [24.5, 1.15, 3.4] }, { t: 2.6, pos: [31, 0.2, 4.2] }
  ] },
  moments: [
    { t: 0.62, label: 'Toss', note: 'The ball leaves the fingers at about head height with a straight, slow arm. A consistent toss peaks roughly 0.5 m above the contact point.' },
    { t: 1.0, label: 'Trophy', note: 'Knees bent about 35-40 degrees, shoulders tilted up toward the ball and turned away from the net. This is where the legs load.' },
    { t: 1.2, label: 'Racket drop', note: 'The shoulder externally rotates so the racket head drops behind the back. Elite servers reach well over 150 degrees of external rotation here.' },
    { t: 1.37, label: 'Contact', note: 'Fully extended, hitting up and out about a racket length above the head. The legs have driven the body off the ground; racket head speed peaks near 50 m/s for top men.' },
    { t: 1.47, label: 'Pronation', note: 'The forearm pronates through contact and the shoulder internally rotates; that rotation is the single biggest contributor to racket speed.' },
    { t: 1.75, label: 'Landing', note: 'The server lands on the front (left) foot inside the court, with the right leg kicking back for balance.' }
  ],
  camera: { target: [0.2, 1.4, 0], distance: 5.5, view: 'front' },
  sources: ['ITF / USTA serve technique guides', 'Elliott et al., serve biomechanics (shoulder rotation and leg drive)']
};
