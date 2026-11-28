// Golf Swing Lab: researched data.
//
// Launch numbers: TrackMan PGA Tour averages (club speed mph, ball speed mph,
// launch deg, spin rpm, attack deg, carry yd) for Driver..PW. Wedges GW/SW/LW
// are estimates extrapolated from the same trend (TrackMan does not publish
// full-swing wedge averages in that table).
// Setup and lie guidance: PGA/GOLF.com/Golf Digest/GOLFTEC instruction on
// uneven lies, bunker play (enter 1-2 in behind the ball, open face, open stance,
// ball forward), rough (steeper, firmer grip, flyer risk), divots (ball back,
// hands ahead, punch finish) and hardpan (pick it clean, low-bounce club).
// Tempo: John Novosel "Tour Tempo" 3:1 backswing:downswing (about 0.80 s : 0.27 s),
// putting about 2:1.

export const IN = 0.0254, YD = 0.9144;

// len (m), loft/lie (deg), tour launch, ballPos (m toward target from stance centre),
// stance (m between heels), tau = forward spine tilt (deg), side = spine tilt away from target (deg),
// topClub = club angle in swing plane at the top (270 = parallel), topArm = lead-arm angle at the top
export const CLUBS = [
  { id: 'D', name: 'Driver', type: 'driver', len: 45.5 * IN, loft: 10.5, lie: 58, tour: [113, 167, 10.9, 2686, -1.3, 275], ballPos: 0.19, stance: 0.58, tau: 32, side: 11, topClub: 268, topArm: 128 },
  { id: '3W', name: '3-wood', type: 'wood', len: 43 * IN, loft: 15, lie: 58, tour: [107, 158, 9.2, 3655, -2.9, 243], ballPos: 0.14, stance: 0.54, tau: 34, side: 8, topClub: 264, topArm: 126 },
  { id: '5W', name: '5-wood', type: 'wood', len: 42 * IN, loft: 18, lie: 59, tour: [103, 152, 9.4, 4350, -3.3, 230], ballPos: 0.12, stance: 0.52, tau: 35, side: 7, topClub: 260, topArm: 125 },
  { id: 'H', name: '4-hybrid', type: 'hybrid', len: 40 * IN, loft: 22, lie: 60, tour: [100, 146, 10.2, 4437, -3.5, 225], ballPos: 0.09, stance: 0.5, tau: 36, side: 6, topClub: 256, topArm: 123 },
  { id: '4i', name: '4-iron', type: 'iron', len: 38.5 * IN, loft: 22, lie: 61, tour: [96, 137, 11.0, 4836, -3.4, 203], ballPos: 0.07, stance: 0.48, tau: 37, side: 5, topClub: 254, topArm: 122 },
  { id: '5i', name: '5-iron', type: 'iron', len: 38 * IN, loft: 25, lie: 61.5, tour: [94, 132, 12.1, 5361, -3.7, 194], ballPos: 0.06, stance: 0.47, tau: 38, side: 5, topClub: 252, topArm: 121 },
  { id: '6i', name: '6-iron', type: 'iron', len: 37.5 * IN, loft: 28, lie: 62, tour: [92, 127, 14.1, 6231, -4.1, 183], ballPos: 0.05, stance: 0.46, tau: 39, side: 4, topClub: 250, topArm: 120 },
  { id: '7i', name: '7-iron', type: 'iron', len: 37 * IN, loft: 32, lie: 62.5, tour: [90, 120, 16.3, 7097, -4.3, 172], ballPos: 0.04, stance: 0.45, tau: 40, side: 4, topClub: 248, topArm: 119 },
  { id: '8i', name: '8-iron', type: 'iron', len: 36.5 * IN, loft: 36, lie: 63, tour: [87, 115, 18.1, 7998, -4.5, 160], ballPos: 0.025, stance: 0.43, tau: 41, side: 3, topClub: 246, topArm: 118 },
  { id: '9i', name: '9-iron', type: 'iron', len: 36 * IN, loft: 40, lie: 63.5, tour: [85, 109, 20.4, 8647, -4.7, 148], ballPos: 0.015, stance: 0.41, tau: 42, side: 3, topClub: 243, topArm: 117 },
  { id: 'PW', name: 'Pitching wedge', type: 'wedge', len: 35.75 * IN, loft: 45, lie: 64, tour: [83, 102, 24.2, 9304, -5.0, 136], ballPos: 0.0, stance: 0.39, tau: 43, side: 2, topClub: 240, topArm: 115 },
  { id: 'GW', name: 'Gap wedge (50°)', type: 'wedge', len: 35.5 * IN, loft: 50, lie: 64, tour: [80, 95, 27.0, 9700, -5.2, 122], ballPos: 0.0, stance: 0.37, tau: 43, side: 2, topClub: 236, topArm: 113 },
  { id: 'SW', name: 'Sand wedge (56°)', type: 'wedge', len: 35.25 * IN, loft: 56, lie: 64, tour: [77, 88, 30.5, 10000, -5.4, 108], ballPos: 0.0, stance: 0.36, tau: 44, side: 2, topClub: 232, topArm: 111 },
  { id: 'LW', name: 'Lob wedge (60°)', type: 'wedge', len: 35 * IN, loft: 60, lie: 64, tour: [74, 81, 33.5, 10200, -5.5, 92], ballPos: 0.0, stance: 0.35, tau: 44, side: 2, topClub: 228, topArm: 110 },
  { id: 'P', name: 'Putter', type: 'putter', len: 34 * IN, loft: 3, lie: 70, tour: null, ballPos: 0.04, stance: 0.34, tau: 46, side: 0, topClub: 0, topArm: 0 },
];
export const clubById = id => CLUBS.find(c => c.id === id);

const FULL = ['D', '3W', '5W', 'H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'];
const NO_DRIVER = FULL.filter(c => c !== 'D');

// Terrain effects on launch (multipliers / adders) and on contact odds.
// mishit: chance per swing for a Tour player from this terrain; scaled up for higher handicaps.
export const TERRAINS = [
  { id: 'tee', name: 'Tee box', clubs: [...FULL], slopes: false,
    blurb: 'Ball on a tee: the cleanest strike in golf.',
    fx: { mishit: { fat: 0.005, thin: 0.01, toe: 0.04, heel: 0.03 } },
    setup: {} },
  { id: 'fairway', name: 'Fairway', clubs: [...NO_DRIVER, 'P'],
    blurb: 'Tight, mown grass. The baseline every number is measured from.',
    fx: { mishit: { fat: 0.02, thin: 0.02, toe: 0.04, heel: 0.03 } }, setup: {} },
  { id: 'firstcut', name: 'First cut', clubs: [...NO_DRIVER, 'P'],
    blurb: 'Slightly longer grass. A little grass gets between face and ball.',
    fx: { spinMul: 0.85, speedMul: 0.99, flyer: { p: 0.25, spinMul: 0.6, speedMul: 1.03 }, mishit: { fat: 0.025, thin: 0.025, toe: 0.04, heel: 0.03 } },
    setup: { grip: 'Grip a touch firmer so the grass does not twist the face.' } },
  { id: 'rough', name: 'Deep rough', clubs: NO_DRIVER.filter(c => c !== '3W'),
    blurb: 'Ball sitting down in thick grass. Grass grabs the hosel and kills spin.',
    fx: { spinMul: 0.62, speedMul: 0.93, launchAdd: 1.2, flyer: { p: 0.12, spinMul: 0.45, speedMul: 1.03 }, mishit: { fat: 0.06, thin: 0.03, toe: 0.05, heel: 0.05 }, dispMul: 1.5 },
    setup: { ballPosAdd: -0.02, steep: 12, faceOpen: 4, grip: 'Grip firmer; the grass grabs the hosel and shuts the face.', swing: 'Hinge the wrists earlier for a steeper, V-shaped swing so less grass gets between face and ball.' } },
  { id: 'fwbunker', name: 'Fairway bunker', clubs: NO_DRIVER.filter(c => c !== '3W'),
    blurb: 'Ball sitting on sand 100+ yards out. Ball first, then a little sand.',
    fx: { speedMul: 0.97, spinMul: 0.9, mishit: { fat: 0.08, thin: 0.06, toe: 0.04, heel: 0.03 } },
    setup: { ballPosAdd: -0.015, gripDown: 1, dig: true, hipQuiet: 0.7, grip: 'Choke down an inch to match feet dug into the sand.', swing: 'Quiet lower body and pick the ball clean. Hit the ball before the sand.' } },
  { id: 'gsbunker', name: 'Greenside bunker', clubs: ['GW', 'SW', 'LW'], slopes: true,
    blurb: 'Explosion shot to a pin 15 yards away. The club never touches the ball.',
    fx: { explosion: true, mishit: { fat: 0.07, thin: 0.04 } },
    setup: { ballPosAdd: 0.06, dig: true, faceOpen: 22, stanceOpen: 18, weightLead: 0.62, swingLen: 0.88, grip: 'Open the face first, then take your grip.', swing: 'Swing along your open foot line, splash the sand 1 to 2 inches behind the ball, and finish full.' } },
  { id: 'divot', name: 'In a divot', clubs: ['H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'],
    blurb: 'Ball sitting in an old divot hole, below the turf line.',
    fx: { speedMul: 0.97, spinMul: 0.8, launchAdd: -2.5, mishit: { fat: 0.06, thin: 0.06, toe: 0.04, heel: 0.04 }, dispMul: 1.25, rollMul: 1.4 },
    setup: { ballPosAdd: -0.035, handsAhead: 4, steep: 10, swingLen: 0.9, finishLen: 0.75, swing: 'Ball back, hands ahead, steep descending blow. Punch it with a shorter finish.' } },
  { id: 'hardpan', name: 'Hardpan', clubs: ['H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW', 'P'],
    blurb: 'Bare, firm dirt. No cushion under the ball; the sole can bounce.',
    fx: { speedMul: 0.99, spinMul: 0.95, launchAdd: -1, mishit: { fat: 0.04, thin: 0.07, toe: 0.04, heel: 0.03 }, rollMul: 1.2 },
    setup: { ballPosAdd: -0.02, handsAhead: 2, swing: 'Pick it clean with a shallow sweep. A high-bounce wedge can skip off the ground into the ball.' } },
  { id: 'green', name: 'Green', clubs: ['P'], slopes: true, blurb: 'Putting surface rolling at a Stimp of 11.', fx: {}, setup: {} },
];
export const terrainById = id => TERRAINS.find(t => t.id === id);

export const SLOPES = [
  { id: 'flat', name: 'Flat' },
  { id: 'up', name: 'Uphill' },
  { id: 'down', name: 'Downhill' },
  { id: 'above', name: 'Ball above feet' },
  { id: 'below', name: 'Ball below feet' },
];
export const SEVERITY = [{ id: 1, name: 'Gentle', deg: 4, pct: 1 }, { id: 2, name: 'Moderate', deg: 8, pct: 2 }, { id: 3, name: 'Steep', deg: 13, pct: 3 }];

export const PLAYERS = [
  { id: 'tour', name: 'Tour pro', speed: 1, disp: 1, mishit: 1, putt: { ang: 1.1, spd: 0.045 } },
  { id: 'scratch', name: 'Scratch', speed: 0.93, disp: 1.9, mishit: 2, putt: { ang: 1.6, spd: 0.065 } },
  { id: 'mid', name: '15 handicap', speed: 0.8, disp: 3.6, mishit: 4.5, putt: { ang: 2.4, spd: 0.1 } },
];

export const PUTT_FT = [5, 10, 20, 40];

// The ten swing positions (P-system used by most teaching pros).
export const POSITIONS = [
  { id: 'P1', name: 'Address', short: 'Address', note: 'Spine tilted from the hips, arms hanging, weight in the balls of the feet.' },
  { id: 'P2', name: 'Takeaway', short: 'P2', note: 'Shaft parallel to the ground and the target line, toe pointing up. Club, hands and chest move together.' },
  { id: 'P3', name: 'Lead arm parallel', short: 'P3', note: 'Lead arm parallel to the ground, wrists hinged so the shaft points up at about 90 degrees to the arm.' },
  { id: 'P4', name: 'Top', short: 'Top', note: 'Shoulders turned about 90 degrees, hips about 45. Lead arm across the chest.' },
  { id: 'P5', name: 'Lead arm parallel down', short: 'P5', note: 'Hips have started to open while the wrists keep their hinge (lag). Weight moving to the lead foot.' },
  { id: 'P6', name: 'Shaft parallel down', short: 'P6', note: 'Shaft parallel to the ground, hands in front of the trail thigh, trail elbow tucked.' },
  { id: 'P7', name: 'Impact', short: 'Impact', note: 'Hips open about 40 degrees, shoulders about 25. Hands ahead of the ball with an iron, weight mostly on the lead foot.' },
  { id: 'P8', name: 'Shaft parallel through', short: 'P8', note: 'Both arms extended, toe up again, chest still rotating toward the target.' },
  { id: 'P9', name: 'Trail arm parallel', short: 'P9', note: 'Trail arm parallel to the ground, wrists re-hinging, head starting to rotate up with the chest.' },
  { id: 'P10', name: 'Finish', short: 'Finish', note: 'Balanced on the lead foot, chest facing the target, trail heel up and trail toe for balance.' },
];

// Setup checklist text per club family.
export const CLUB_SETUP = {
  driver: { ball: 'Inside the lead heel', stance: 'Wider than the shoulders', weight: '55% trail foot', posture: 'Tilt your spine away from the target so you hit up on the ball', tee: 'Tee it so half the ball sits above the crown', thought: 'Sweep it off the tee with a level-to-upward strike' },
  wood: { ball: 'Two inches inside the lead heel', stance: 'Shoulder width plus a little', weight: '50/50', posture: 'Slight tilt away from the target', thought: 'Sweep the ball with a shallow strike' },
  hybrid: { ball: 'A ball or two forward of centre', stance: 'Shoulder width', weight: '50/50', posture: 'Tilt from the hips, arms hanging', thought: 'Hit slightly down like an iron, not up like a wood' },
  iron: { ball: 'Just forward of centre (long irons further forward)', stance: 'Shoulder width', weight: '50/50, moving to 80% lead at impact', posture: 'Tilt from the hips, hands under the shoulders', thought: 'Ball first, then turf: the divot starts in front of the ball' },
  wedge: { ball: 'Centre of the stance', stance: 'A little narrower than the shoulders', weight: '55% lead', posture: 'A touch more bend, closer to the ball', thought: 'Turn through with quiet hands and a steeper strike' },
  putter: { ball: 'Just forward of centre, under the lead eye', stance: 'Hip width', weight: '50/50, no shift', posture: 'Eyes over the ball, arms hanging, elbows soft', thought: 'Rock the shoulders, keep the wrists quiet, 2:1 tempo' },
};

export const SLOPE_SETUP = {
  up: { setup: 'Tilt your shoulders to match the slope, with more weight on the trail (downhill) foot. Ball slightly forward.', flight: 'Higher and shorter, often pulled left. Take one more club per few degrees of slope.' },
  down: { setup: 'Tilt your shoulders down the slope, weight on the lead foot. Ball slightly back. Chase the clubhead down the slope.', flight: 'Lower and longer with more roll, tends to go right. Take more loft.' },
  above: { setup: 'Stand taller and choke down. The swing gets flatter, more around your body. Aim right.', flight: 'The tilted face points left, so the ball starts and curves left. Wedges go left the most.' },
  below: { setup: 'Widen the stance, bend more from the hips and knees, and stay down. The swing gets more upright. Aim left.', flight: 'The face points right, so the ball fades or pushes right. Thin and toe strikes go up.' },
};

// ---- intentional shot shaping (right-handed golfer) ----
// face / path in degrees, + = right of target. The ball starts mostly where the face points
// (D-plane) and curves away from the path: face closed to path = draw, open to path = fade.
// Aim is solved so the finished shot ends at the target, so a draw aims right and curves back.
export const SHAPES = [
  { id: 'straight', name: 'Straight', face: 0, path: 0, dispMul: 1, how: '' },
  { id: 'draw', name: 'Draw', face: 1.5, path: 4, dispMul: 1.05,
    how: 'Align feet, hips and shoulders right of the target along the path you want; set the clubface between that line and the target (closed to your body line). Swing out along your body line: the ball starts right and curves back.' },
  { id: 'fade', name: 'Fade', face: -1.5, path: -4, dispMul: 1.05,
    how: 'Align your body left of the target; set the clubface between that line and the target (open to your body line). Swing along your body line, holding the face a touch open through impact: the ball starts left and drifts back.' },
  { id: 'hook', name: 'Hook', face: 2.5, path: 8, dispMul: 1.3,
    how: 'For bending it around trouble: aim well right, close the face more, swing hard from the inside and let the forearms roll. Expect a lower flight and more run, and a wider spread.' },
  { id: 'slice', name: 'Slice', face: -2.5, path: -8, dispMul: 1.3,
    how: 'For bending it around trouble: aim well left, open the face, swing out-to-in along your feet and hold the face off through the finish. Expect a higher, weaker flight that lands softer and shorter.' },
];
// Height / spin options depend on the club. Long clubs can only change trajectory (spin follows);
// wedges are where spin is a real choice. launch deg added, spin and ball speed multiplied.
export const TRAJ = {
  driver: { label: 'Trajectory', note: 'With the driver you trade height and spin through tee height and ball position, not by trying to spin it.', opts: [
    { id: 'normal', name: 'Stock' },
    { id: 'high', name: 'High launch, low spin', launch: 2.5, spin: 0.86, ball: 1.0, attack: 3, dispMul: 1.15, ballPos: 0.012, how: 'Tee it so half the ball sits above the crown, ball off the lead heel, tilt the spine away from the target and hit up on it (about +3° attack). The longest drive in calm air.' },
    { id: 'low', name: 'Low (into the wind)', launch: -3, spin: 0.95, ball: 0.97, attack: -2, ballPos: -0.03, swingLen: 0.9, finishLen: 0.7, how: 'Tee it lower, ball an inch back, a three-quarter finish with the chest over the ball. Less height so the wind has less to work on.' }] },
  long: { label: 'Trajectory', note: 'With long clubs you cannot dial spin directly. You change height, and spin follows from the launch.', opts: [
    { id: 'normal', name: 'Stock' },
    { id: 'high', name: 'High', launch: 2.5, spin: 1.05, ball: 0.99, ballPos: 0.015, how: 'Ball a ball-width forward, a little more weight on the trail side at address, full high finish. Lands steeper over a hazard.' },
    { id: 'low', name: 'Stinger / punch', launch: -3.5, spin: 0.85, ball: 0.97, ballPos: -0.03, swingLen: 0.8, finishLen: 0.55, handsAhead: 2, how: 'Ball back of centre, hands ahead, weight forward, abbreviated finish with the hands low. Runs out once it lands.' }] },
  mid: { label: 'Trajectory', note: 'Mid and short irons change height and a little spin with ball position and finish length.', opts: [
    { id: 'normal', name: 'Stock' },
    { id: 'high', name: 'High, soft landing', launch: 2.5, spin: 1.07, ball: 0.99, ballPos: 0.015, how: 'Ball slightly forward, full release and a high finish. Stops faster on a firm green.' },
    { id: 'low', name: 'Knockdown', launch: -3, spin: 0.9, ball: 0.97, ballPos: -0.025, swingLen: 0.8, finishLen: 0.55, handsAhead: 2, how: 'Take one more club, grip down an inch, ball back, three-quarter swing, hold the finish low. Flies lower and is less affected by wind.' }] },
  wedge: { label: 'Trajectory and spin', note: 'Wedges are where spin is a real choice: clean contact, a slightly lower launch and an accelerating strike add spin; a high, floaty shot actually spins a little less.', opts: [
    { id: 'normal', name: 'Stock' },
    { id: 'high', name: 'High and soft', launch: 6, spin: 0.92, ball: 0.88, ballPos: 0.02, faceOpen: 10, how: 'Open the face about 10°, ball forward, longer and slower swing with full release. Lands softly and rolls only a little.' },
    { id: 'spin', name: 'Low checker (max spin)', launch: -4, spin: 1.12, ball: 0.95, ballPos: -0.02, swingLen: 0.8, finishLen: 0.6, handsAhead: 1.5, how: 'Ball slightly back, hands ahead, a crisp ball-first strike with a short, held finish. Comes in low, takes two hops and checks. Needs a clean lie and clean grooves.' }] },
};
export function trajFor(club) { return club.type === 'driver' ? TRAJ.driver : club.type === 'wedge' ? TRAJ.wedge : club.type === 'wood' || club.type === 'hybrid' || club.id === '4i' || club.id === '5i' ? TRAJ.long : club.type === 'iron' ? TRAJ.mid : null; }
export function shapingAllowed(setup) { const c = clubById(setup.club); return c.type !== 'putter' && setup.terrain !== 'gsbunker' && setup.terrain !== 'green'; }
