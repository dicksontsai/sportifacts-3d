// Golf Swing Lab: researched data.
//
// Every number here that was taken from somewhere is traced to an entry in SOURCES below
// (the page shows the same list under "Sources" on the setup screen). Numbers in square
// brackets in comments, such as [1], are SOURCES ids. Anything not tied to a source is
// our own estimate and says so.
//
// Launch numbers (club speed mph, ball speed mph, launch deg, spin rpm, attack deg, carry yd)
// for driver to pitching wedge: tour averages measured by launch monitor [1]. The gap, sand
// and lob wedge rows are our own extrapolation of the same trend (the table stops at the
// pitching wedge).
// Setup and lie guidance: uphill, downhill and sidehill lies [9][10][11]; greenside sand [12],
// deep rough [13] and divots [14]. Fairway bunker, hardpan and flyer-lie guidance and every
// launch multiplier in TERRAINS are our own summary and estimates.
// Tempo: a 3:1 backswing to downswing ratio, about 0.80 s : 0.27 s (24 and 8 video frames) [4].
// Putting tempo of about 2:1 is our own estimate.

// id: the number used in comments. cite: the full reference. url: where to read it. use: what
// the lab takes from it.
export const SOURCES = [
  { id: 1, cite: 'Trackman, "PGA Tour averages" launch monitor table, as reproduced in L. Kerr-Dineen, "This is how far PGA and LPGA Tour players hit it with every club", GOLF.com, 23 April 2019.',
    url: 'https://golf.com/instruction/driving/this-is-how-far-pga-and-lpga-tour-players-hit-it-with-every-club/',
    use: 'Club speed, ball speed, launch angle, spin, attack angle and carry for the driver through the pitching wedge.' },
  { id: 2, cite: 'Trackman Editorial Team, "Trackman Tour Averages", Trackman, 2 May 2024.',
    url: 'https://www.trackman.com/blog/introducing-updated-tour-averages',
    use: 'The publisher\'s updated table (2023 season). The lab still uses the earlier figures in [1].' },
  { id: 3, cite: 'P. W. Bearman and J. K. Harvey, "Golf ball aerodynamics", The Aeronautical Quarterly, vol. 27, no. 2, pp. 112-122, 1976 (Cambridge University Press).',
    url: null,
    use: 'The shape of the flight model: drag and lift that both rise with the ratio of spin to speed. The coefficients themselves are our own fit to the carries in [1].' },
  { id: 4, cite: 'J. Novosel and J. Garrity, "Tour Tempo: Golf\'s Last Secret Finally Revealed", Doubleday, 2004. ISBN 9780385509275.',
    url: null,
    use: 'Full-swing tempo: backswing to downswing in a 3:1 ratio.' },
  { id: 5, cite: 'D. Pelz with J. A. Frank, "Dave Pelz\'s Short Game Bible: Master the Finesse Swing and Lower Your Score", Broadway Books, 1999. ISBN 9780767903448.',
    url: null,
    use: 'Half swing: backswing length as a clock position, with the 9 o\'clock swing carrying about three quarters of the longest finesse swing.' },
  { id: 6, cite: 'S. Lanoue, "What Is the Rule of 12 in Golf Chipping?", Caddie, 2 November 2025.',
    url: 'https://www.caddiehq.com/resources/what-is-the-rule-of-12-in-golf-chipping',
    use: 'Chip carry and roll: one part carry to (12 minus the club number) parts roll, counting the pitching wedge as 10 and the gap wedge as 11.' },
  { id: 7, cite: 'M. Broadie, "Every Shot Counts: Using the Revolutionary Strokes Gained Approach to Improve Your Golf Performance and Strategy", Gotham Books, 2014. ISBN 9781592407507.',
    url: 'https://www.penguinrandomhouse.com/books/309737/every-shot-counts-by-mark-broadie/9781592407507/',
    use: 'Tour putting make rates by distance (about 77% from 5 ft, 50% from 8 ft, 40% from 10 ft, 15% from 20 ft) and the idea of judging each shot against a tour baseline.' },
  { id: 8, cite: 'PGA TOUR, "Stats" (ShotLink data): Driving Accuracy Percentage (stat 102), Proximity to Hole from 10-20 yards (stat 381), Approaches from 50-125 yards (stat 340), from 125-150 yards (stat 339) and from 175-200 yards (stat 337), the same from the rough at 125-150 yards (stat 02366) and 175-200 yards (stat 02368), Putting from 6\' (stat 344) and Putting from 10\' (stat 348).',
    url: 'https://www.pgatour.com/stats',
    use: 'Outcome calibration: about 60% of fairways hit, 6 to 7 ft from 10 to 20 yd off the green, and the tour average proximity of approach shots as shown in November 2026: 18 ft 10 in from 50 to 125 yd, 24 ft 4 in from 125 to 150 yd, 34 ft 9 in from 175 to 200 yd, and from the rough 36 ft 0 in (125 to 150 yd) and 52 ft 3 in (175 to 200 yd). Those averages cover every lie, so the fairway figures in the lab sit a little under them (our own estimate).' },
  { id: 9, cite: 'K. Stewart, "All You Need to Know to Handle Uphill & Downhill Lies on the Golf Course", PGA of America (pga.com).',
    url: 'https://www.pga.com/story/all-you-need-to-know-to-handle-uphill-and-downhill-lies-on-the-golf-course',
    use: 'Uphill and downhill lies: shoulders parallel to the slope, weight on the lower leg, ball toward the higher foot.' },
  { id: 10, cite: 'S. A. Fletcher, "Balance is Key When Hitting Shots from Uneven Lies", PGA of America (pga.com).',
    url: 'https://www.pga.com/story/balance-is-key-when-hitting-from-uneven-lies',
    use: 'Ball above and below the feet: balance, posture and where the ball tends to go.' },
  { id: 11, cite: 'G. Weir, "Hit the slopes! Master any lie with our comprehensive guide", GOLF.com, 22 October 2018.',
    url: 'https://golf.com/instruction/master-any-lie-with-our-comprehensive-guide/',
    use: 'All four slopes: grip down and aim right with the ball above the feet, aim left with it below, lower flight downhill.' },
  { id: 12, cite: 'B. Elliott, "These 5 Bunker Tips Will Instantly Improve Your Sand Shots", PGA of America (pga.com).',
    url: 'https://www.pga.com/story/these-5-bunker-tips-will-instantly-improve-your-sand-shots',
    use: 'Greenside sand: open the face before gripping, dig the feet in, weight forward, enter the sand about two inches behind the ball.' },
  { id: 13, cite: 'B. Elliott, "How to Hit Out of Heavy Rough: 10 Keys to Escape Every Time", PGA of America (pga.com), 15 February 2025.',
    url: 'https://www.pga.com/story/how-to-hit-out-of-heavy-rough-10-keys-to-escape-every-time',
    use: 'Deep rough: a steeper swing, a firmer grip, more loft and a slightly open face.' },
  { id: 14, cite: 'J. Plecker, "Hitting Out of Divots", PGA of America (pga.com).',
    url: 'https://www.pga.com/story/hitting-out-of-divots',
    use: 'Divots: ball a little back, hands and weight forward, a descending strike and a lower flight that runs out.' },
  { id: 15, cite: 'D. W. Meister, A. L. Ladd, E. E. Butler, B. Zhao, A. P. Rogers, C. J. Ray and J. Rose, "Rotational Biomechanics of the Elite Golf Swing: Benchmarks for Amateurs", Journal of Applied Biomechanics, vol. 27, pp. 242-251, 2011.',
    url: null,
    use: 'Body turn of skilled players: peak upper-torso rotation near 99 degrees and peak pelvis rotation near 46 degrees (the ranges Fix my swing checks a swing against).' },
  { id: 16, cite: 'D. Dethier, "Just how often do Tour pros miss short putts? Here\'s some context", GOLF.com, 31 July 2019.',
    url: 'https://golf.com/instruction/putting/pga-tour-putting-make-percentages-distance/',
    use: 'A second check on tour putting make rates by distance.' },
];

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

// ---- the viewer's own distances ----
// The lab does not assume tour distances. The tour table above stays the anchor for how launch and
// spin go together [1], and each club's speed is then solved so a full swing from a flat lie carries
// the viewer's own number (physics.js powerFor). Until the viewer enters a number, every club is
// scaled to DEFAULT_POWER of the tour carry: about 220 yd with the driver and 140 yd with a 7-iron,
// our own estimate of a typical club golfer.
export const DEFAULT_POWER = 0.8, POWER_RANGE = [0.45, 1.1];
const round5 = v => Math.round(v / 5) * 5;
/** Lowest and highest carry (yd) the lab accepts for a club. */
export const carryRange = club => club.tour ? [round5(club.tour[5] * POWER_RANGE[0]), round5(club.tour[5] * POWER_RANGE[1])] : null;
/** Full-swing carry (yd) for a club. own = { clubId: yd } holds the numbers the viewer entered. A club they
 *  have not set takes its share of the tour carry from the nearest clubs they have set (blended between
 *  the one above and the one below it in the bag), or DEFAULT_POWER when none is set. */
export function carryFor(club, own = {}) {
  if (!club.tour) return null;
  const [lo, hi] = carryRange(club), fit = v => Math.min(hi, Math.max(lo, v));
  if (own[club.id] > 0) return fit(Math.round(own[club.id]));
  const bag = CLUBS.filter(c => c.tour), i = bag.indexOf(club), ratio = j => own[bag[j].id] / bag[j].tour[5];
  let up = i - 1, down = i + 1;
  while (up >= 0 && !(own[bag[up].id] > 0)) up--;
  while (down < bag.length && !(own[bag[down].id] > 0)) down++;
  const k = up >= 0 && down < bag.length ? ratio(up) + (ratio(down) - ratio(up)) * (i - up) / (down - up) : up >= 0 ? ratio(up) : down < bag.length ? ratio(down) : DEFAULT_POWER;
  return fit(round5(club.tour[5] * k));
}

const FULL = ['D', '3W', '5W', 'H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'];
const NO_DRIVER = FULL.filter(c => c !== 'D');

// Terrain effects on launch (multipliers / adders) and on contact odds.
// mishit: chance per swing for a Tour player from this terrain; scaled up for higher handicaps.
// fat: share of ball speed a heavy strike costs, [base, extra at its worst]; turf default is FAT_TURF in physics.js.
// dispMul: how much wider face and path spread from this lie. Deep rough is set against the tour's rough proximity [8].
// flyer: chance that grass is trapped between face and ball on a clean strike, and what it does to spin and speed.
// Our own estimates, set so the first cut costs a little and deep rough costs a lot. A first-cut flyer is common
// but mild (about 10 yd long); out of deep rough it is rarer and jumps further.
export const TERRAINS = [
  { id: 'tee', name: 'Tee box', clubs: [...FULL], slopes: false,
    blurb: 'Ball on a tee: the cleanest strike in golf.',
    fx: { mishit: { fat: 0.005, thin: 0.01, toe: 0.04, heel: 0.03 } },
    setup: {} },
  { id: 'fairway', name: 'Fairway', clubs: [...NO_DRIVER],
    blurb: 'Tight, mown grass. The baseline every number is measured from.',
    fx: { mishit: { fat: 0.02, thin: 0.02, toe: 0.04, heel: 0.03 } }, setup: {} },
  { id: 'firstcut', name: 'First cut', clubs: [...NO_DRIVER],
    blurb: 'Slightly longer grass. A little grass gets between face and ball.',
    fx: { spinMul: 0.85, speedMul: 0.99, flyer: { p: 0.15, spinMul: 0.75, speedMul: 1.02 }, mishit: { fat: 0.025, thin: 0.025, toe: 0.04, heel: 0.03 } },
    setup: { grip: 'Grip a touch firmer so the grass does not twist the face.' } },
  { id: 'rough', name: 'Deep rough', clubs: NO_DRIVER.filter(c => c !== '3W'),
    blurb: 'Ball sitting down in thick grass. Grass grabs the hosel and kills spin.',
    fx: { spinMul: 0.62, speedMul: 0.93, launchAdd: 1.2, flyer: { p: 0.12, spinMul: 0.45, speedMul: 1.03 }, mishit: { fat: 0.06, thin: 0.03, toe: 0.05, heel: 0.05 }, fat: [0.08, 0.2], dispMul: 2.2 },
    setup: { ballPosAdd: -0.02, steep: 12, faceOpen: 4, grip: 'Grip firmer; the grass grabs the hosel and shuts the face.', swing: 'Hinge the wrists earlier for a steeper, V-shaped swing so less grass gets between face and ball.' } },
  { id: 'fwbunker', name: 'Fairway bunker', clubs: NO_DRIVER.filter(c => c !== '3W'),
    blurb: 'Ball sitting on sand 100+ yards out. Ball first, then a little sand.',
    fx: { speedMul: 0.97, spinMul: 0.9, mishit: { fat: 0.08, thin: 0.06, toe: 0.04, heel: 0.03 }, fat: [0.12, 0.3] },
    setup: { ballPosAdd: -0.015, gripDown: 1, dig: true, hipQuiet: 0.7, grip: 'Choke down an inch to match feet dug into the sand.', swing: 'Quiet lower body and pick the ball clean. Hit the ball before the sand.' } },
  { id: 'gsbunker', name: 'Greenside bunker', clubs: ['GW', 'SW', 'LW'], slopes: true,
    blurb: 'Explosion shot to a pin 15 yards away. The club never touches the ball.',
    fx: { explosion: true, mishit: { fat: 0.07, thin: 0.04 } },
    setup: { ballPosAdd: 0.06, dig: true, faceOpen: 22, stanceOpen: 18, weightLead: 0.62, swingLen: 0.88, grip: 'Open the face first, then take your grip.', swing: 'Swing along your open foot line, splash the sand 1 to 2 inches behind the ball, and finish full.' } },
  { id: 'divot', name: 'In a divot', clubs: ['H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'],
    blurb: 'Ball sitting in an old divot hole, below the turf line.',
    fx: { speedMul: 0.97, spinMul: 0.8, launchAdd: -2.5, mishit: { fat: 0.06, thin: 0.06, toe: 0.04, heel: 0.04 }, dispMul: 1.25, rollMul: 1.4 },
    setup: { ballPosAdd: -0.035, handsAhead: 4, steep: 10, swingLen: 0.9, finishLen: 0.75, swing: 'Ball back, hands ahead, steep descending blow. Punch it with a shorter finish.' } },
  { id: 'hardpan', name: 'Hardpan', clubs: ['H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', 'GW', 'SW', 'LW'],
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

// putt.ang: start-line spread (deg), putt.spd: pace spread. Tour values reproduce the tour make rates [7];
// the amateur values are our own estimate (a 15 handicap holes about half from 5 ft and a fifth from 10 ft).
export const PLAYERS = [
  { id: 'tour', name: 'Tour pro', speed: 1, disp: 1, mishit: 1, putt: { ang: 1.1, spd: 0.045 } },
  { id: 'scratch', name: 'Scratch', speed: 0.93, disp: 1.9, mishit: 2, putt: { ang: 1.4, spd: 0.065 } },
  { id: 'mid', name: '15 handicap', speed: 0.8, disp: 3.6, mishit: 4.5, putt: { ang: 1.8, spd: 0.1 } },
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
export function shapingAllowed(setup) { const c = clubById(setup.club); return c.type !== 'putter' && setup.terrain !== 'gsbunker' && setup.terrain !== 'green' && swingFor(setup).id === 'full'; }

// ---- partial swings: half swing, pitch, chip ----
// Half swing: the lead arm stops at 9 o'clock on a clock face; in the clock system for wedge
// distance control that swing carries about three quarters of the longest finesse swing, so
// roughly 70% of a full-power swing [5]. Chips: the rule of 12, carry : roll is
// 1 : (12 - club number), so an 8-iron flies one part and rolls four and a pitching wedge one
// and two [6]; the sand and lob wedge shares (about half and 0.6 carry) are our own estimates.
// Pitch launch and spin (a 30-40 yd pitch with a 56 degree wedge launching near 30 degrees
// with 5,000-6,500 rpm) and the short-game tempo of about 2:1 are our own estimates.
// Outcome spread is calibrated to tour proximity [8]: about 6-7 ft from 10-20 yd off the green,
// 9-10 ft from 20-30 yd, 15-17 ft from 50-100 yd in the fairway.
//
// back / hinge: how far the hands travel and the wrists set, on a path address (0) -> shaft parallel
// to the ground (1) -> lead arm parallel (2). thru / release: the same after impact.
// lead: pelvis shift toward the target at address (m), which is where "weight forward" comes from.
const WEDGES = ['PW', 'GW', 'SW', 'LW'];
export const SWINGS = [
  { id: 'full', name: 'Full swing' },
  { id: 'half', name: 'Half swing', sub: '9 to 3', clubs: ['7i', '8i', '9i', ...WEDGES],
    blurb: 'Lead arm back to parallel (9 o\'clock), through to trail arm parallel (3 o\'clock). About 70% of your full carry, flatter and with less spin, so it is the stock shot for an in-between yardage or into wind.',
    carryFrac: 0.7, launchAdd: -1, spinMul: 0.85, attack: -4, speedSd: 0.038, launchSd: 0.9, mis: 0.9,
    back: 2, hinge: 2, thru: 2, release: 2, Tb: 0.66, Td: 0.25, chestTop: 68, hipTop: 28, chestFin: 88, hipFin: 62, heelFin: 50, yawFin: 30, turn: 0.9,
    stanceMul: 0.9, ballAdd: -0.01, handsAhead: 1, gripDown: 0.5, lead: 0.015,
    notes: { top: 'Lead arm parallel to the ground, wrists fully set so the shaft points straight up: the 9 o\'clock position. The chest has turned about 70 degrees; the weight has not drifted back.', P7: 'Same impact as the full swing, just slower: hands ahead, hips open, weight on the lead side. Ball first, then turf.', P10: 'Trail arm parallel to the ground with the shaft pointing up: 3 o\'clock. Chest faces the target and the finish is held, which is what takes the spin and height off.' },
    setup: { ball: 'Centre of the stance, or a ball back for a lower flight', stance: 'A little narrower than the full swing', weight: '55% on the lead foot, and it stays there', posture: 'Same posture as the full swing, gripped down half an inch', thought: 'Arms and chest turn back and through together; the length of the backswing sets the distance, not the effort' } },
  { id: 'pitch', name: 'Pitch', sub: '25-40 yd', clubs: [...WEDGES],
    blurb: 'A high, soft shot that flies most of the way and stops quickly. Hands swing back to about hip height with the wrists set, and the chest turns through to face the target.',
    carry: { PW: 40, GW: 35, SW: 30, LW: 25 }, launch: { PW: 28, GW: 30, SW: 31, LW: 34 }, spin: { PW: 5400, GW: 5600, SW: 5800, LW: 6200 }, attack: -5, speedSd: 0.046, launchSd: 1.3, mis: 0.7,
    back: 1.55, hinge: 1.7, thru: 1.5, release: 1.35, Tb: 0.6, Td: 0.29, chestTop: 42, hipTop: 14, chestFin: 70, hipFin: 45, heelFin: 28, yawFin: 12, turn: 0.75,
    stance: 0.26, ball: 0.0, handsAhead: 0.5, gripDown: 1, lead: 0.03, open: 10, upright: 1.5, hangAdd: -0.02,
    notes: { top: 'Hands about hip high with the wrists set, so the shaft is above parallel while the lead arm is well short of it. The lower body has barely moved and the weight is still on the lead foot.', P7: 'The chest is turning through and the hands are only just ahead of the ball, so the club keeps its loft and its bounce can skim the turf.', P10: 'Chest facing the target, hands about hip high, clubface still looking at the sky. The length of the finish matches the length of the backswing.' },
    setup: { ball: 'Centre of a narrow stance', stance: 'Narrow, heels under a foot apart, lead foot flared and pulled back a little', weight: '60% on the lead foot, and it stays there', posture: 'Stand a little closer, grip down an inch, hands just ahead of the ball', thought: 'Let the wrists set on the way back, then turn the chest through and let the loft do the work. Never help the ball up' } },
  { id: 'chip', name: 'Chip', sub: 'just off the green', clubs: ['7i', '8i', '9i', ...WEDGES],
    blurb: 'A low shot from just off the green that lands a few steps on and rolls like a putt. Less loft means less air and more roll: an 8-iron flies about a fifth of the way to the hole, a sand wedge about half.',
    total: 15, carryFrac: { '7i': 1 / 6, '8i': 1 / 5, '9i': 1 / 4, PW: 1 / 3, GW: 0.4, SW: 0.5, LW: 0.6 }, spin: { '7i': 1500, '8i': 1800, '9i': 2100, PW: 2500, GW: 2900, SW: 3300, LW: 3700 }, attack: -4, speedSd: 0.06, launchSd: 1.4, mis: 0.5,
    back: 0.8, hinge: 0.5, thru: 0.75, release: 0.45, Tb: 0.5, Td: 0.25, chestTop: 16, hipTop: 4, chestFin: 30, hipFin: 16, heelFin: 6, yawFin: 0, turn: 0.35,
    stance: 0.17, ball: -0.05, handsAhead: 2, gripDown: 1.5, lead: 0.04, open: 12, upright: 4, hangAdd: -0.05,
    notes: { top: 'A short backswing: hands just past the trail thigh, clubhead below the hands and barely any wrist set. Arms and shoulders move as one triangle.', P7: 'Hands ahead of the clubhead and the lead wrist flat, so the ball comes off low. Weight is still on the lead foot, where it started.', P10: 'The club finishes low and pointing at the target with the lead wrist still flat. No flick of the wrists, and the chest has turned a little toward the hole.' },
    setup: { ball: 'Back of centre, off the inside of the trail foot', stance: 'Feet almost together, lead foot flared toward the target', weight: '65-70% on the lead foot, and it stays there', posture: 'Stand closer to the ball, grip down toward the steel, hands ahead so the shaft leans toward the target', thought: 'A putting-like rock of the shoulders with quiet wrists. Lead wrist stays flat and the hands stay ahead of the clubhead through the strike' } },
];
// Partial swings are fairway-and-around-the-green shots; tee shots, sand and putts have their own technique.
export const PART_TERRAINS = ['fairway', 'firstcut', 'rough', 'divot', 'hardpan'];
export function swingOptions(setup) { return SWINGS.filter(w => w.id === 'full' || (PART_TERRAINS.includes(setup.terrain) && w.clubs.includes(setup.club))); }
/** The swing type actually in play for a setup (falls back to the full swing where a partial one does not apply). */
export function swingFor(setup) { const w = SWINGS.find(x => x.id === setup.swing); return w && w.id !== 'full' && PART_TERRAINS.includes(setup.terrain) && w.clubs.includes(setup.club) ? w : SWINGS[0]; }
