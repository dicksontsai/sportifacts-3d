// Side panel content for the premier tennis serve (shape: see lib/panel.js).
// Every ball number here is computed from the same toss and flight model that
// moves the ball in the sim, so the panel can never disagree with the picture.
// Body numbers (knee bends, elbow angles, heights) were measured from the rig
// at each position; re-measure them if the keyframes change.
import { PREMIER_TENNIS_SERVE, RELEASE_T, CONTACT_T, RELEASE, CONTACT, COURT, SPEED_KMH, AIM_DOWN, TOSS_V, tossAt, serveFlight, solveDown } from './tennis-serve.js';

const deg = r => r * 180 / Math.PI, cm = m => Math.round(m * 100), f1 = n => n.toFixed(1), f2 = n => n.toFixed(2);
const round5 = n => Math.round(n / 5) * 5;

const fl = serveFlight(AIM_DOWN);
const tossT = CONTACT_T - RELEASE_T;
const peakT = RELEASE_T + TOSS_V[1] / 9.81, peakY = tossAt(peakT)[1];
const fallSpeed = 9.81 * tossT - TOSS_V[1];
const drift = CONTACT[2] - RELEASE[2];
const netClear = fl.net.y - COURT.ballR - COURT.netH;
const inside = COURT.serviceZ - fl.bounce.z;
const ballAt = dt => { const k = fl.pts.find(q => q.t >= dt); return k ? k.p : CONTACT; };

// How much the launch angle can vary and still clear the net and land in the box (no spin).
const windowDeg = (contact, kmh) => {
  const steep = solveDown(f => !f.net || f.net.y - COURT.ballR > COURT.netH, contact, kmh);
  const flat = solveDown(f => (f.pts.land ?? 99) > COURT.serviceZ, contact, kmh);
  return Math.max(0, deg(steep - flat));
};
const LOWER = 0.30, SLOWER = 180;
const winHere = windowDeg(CONTACT, SPEED_KMH), winLow = windowDeg([CONTACT[0], CONTACT[1] - LOWER, CONTACT[2]], SPEED_KMH), winSlow = windowDeg(CONTACT, SLOWER);
const winBar = w => Math.round(Math.min(100, w / 1.5 * 100));
const winText = w => w > 0.05 ? `${f1(w)}° of launch angle` : 'No flat serve fits';

// The racket face seen from the ball's side, handle to the left. Colours come from the page theme.
const FACE = (() => {
  const cx = 205, cy = 76, rx = 84, ry = 56, strings = [];
  for (let x = cx - rx + 14; x < cx + rx; x += 14) { const h = ry * Math.sqrt(1 - ((x - cx) / rx) ** 2); strings.push(`M${x} ${f1(cy - h)}V${f1(cy + h)}`); }
  for (let y = cy - ry + 12; y < cy + ry; y += 12.5) { const w = rx * Math.sqrt(1 - ((y - cy) / ry) ** 2); strings.push(`M${f1(cx - w)} ${y}H${f1(cx + w)}`); }
  return `<svg viewBox="0 0 320 152" role="img" aria-label="Racket face with the contact point in the middle of the strings">
  <path d="${strings.join('')}" style="stroke:var(--line);stroke-width:1;fill:none"/>
  <ellipse cx="${cx}" cy="${cy}" rx="30" ry="22" style="fill:var(--good-soft);stroke:var(--good);stroke-width:1.5;stroke-dasharray:4 3"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" style="fill:none;stroke:var(--ink);stroke-width:5"/>
  <path d="M${cx - rx + 6} ${cy - 20}L70 ${cy - 6}M${cx - rx + 6} ${cy + 20}L70 ${cy + 6}" style="stroke:var(--ink);stroke-width:5;stroke-linecap:round;fill:none"/>
  <rect x="8" y="${cy - 8}" width="66" height="16" rx="5" style="fill:var(--ink)"/>
  <circle cx="${cx}" cy="${cy}" r="9" style="fill:var(--cta)"/>
  <circle cx="${cx + 46}" cy="${cy}" r="5" style="fill:none;stroke:var(--warn);stroke-width:2"/>
  <g style="fill:var(--ink);font:600 11px var(--f-label,sans-serif);letter-spacing:.04em">
    <text x="${cx}" y="${cy - 14}" text-anchor="middle">CONTACT</text>
    <text x="${cx}" y="${cy + 36}" text-anchor="middle" style="fill:var(--good)">SWEET SPOT</text>
    <text x="${cx + rx + 8}" y="${cy + 4}" style="fill:var(--muted)">TIP</text>
    <text x="41" y="${cy + 26}" text-anchor="middle" style="fill:var(--muted)">HANDLE</text>
  </g>
</svg>`;
})();

// Measurements and camera for each position, keyed by the moment's label.
const EXTRA = {
  'Start': { cam: 'right', measures: [['Feet', '46 cm apart, front foot angled toward the net post, back foot nearly parallel to the baseline'], ['Front knee', '36° bend, weight over the front foot'], ['Ball', 'In the fingertips, resting against the strings']] },
  'Release': { cam: 'right', measures: [['Ball height', `${f2(RELEASE[1])} m, above the head`], ['Toss speed', `${f1(TOSS_V[1])} m/s upward, with no spin`], ['To contact', `${f2(tossT)} s`], ['Hitting arm', 'Long and low behind the body, elbow 8° from straight']] },
  'Loading': { cam: 'right', measures: [['Knees', '41° front, 44° back, and still bending'], ['Hitting elbow', '85° bend, racket on its way up'], ['Shoulders', 'Hitting shoulder 16 cm below the tossing shoulder'], ['Ball', `${f2(tossAt(1.02)[1])} m and rising`]] },
  'Trophy': { cam: 'right', measures: [['Knees', '64° front, 57° back: the deepest bend'], ['Hips', '12 cm lower than at the start'], ['Shoulders', 'Hitting shoulder 25 cm below the tossing shoulder'], ['Hitting elbow', '98° bend, at shoulder height'], ['Ball', `${f2(tossAt(1.20)[1])} m, ${cm(peakY - tossAt(1.20)[1])} cm short of its ${f2(peakY)} m peak`]] },
  'Racket drop': { cam: 'behind', measures: [['To contact', `${f2(CONTACT_T - 1.47)} s`], ['Hitting elbow', '118° bend, racket head pointing at the ground'], ['Hips', '28 cm higher than at the trophy position'], ['Feet', 'Just leaving the ground'], ['Ball', `${f2(tossAt(1.47)[1])} m and falling`]] },
  'Acceleration': { cam: 'behind', measures: [['To contact', `${f2(CONTACT_T - 1.53)} s`], ['Hitting elbow', '50° bend and straightening fast'], ['Order', 'Elbow extends, then the upper arm rotates inward, then the wrist']] },
  'Contact': { cam: 'right', measures: [['Height', `${f2(CONTACT[1])} m`], ['Reach', `${cm(CONTACT[2])} cm inside the baseline`], ['Hitting elbow', '15° short of straight'], ['Feet', 'About 20 cm off the ground'], ['Ball', `Falling at ${f1(fallSpeed)} m/s, leaves at ${SPEED_KMH} km/h aimed ${f1(deg(AIM_DOWN))}° below level`]] },
  'Deceleration': { cam: 'front', measures: [['After contact', '0.05 s'], ['Ball', `Already ${f1(ballAt(0.05)[2] - CONTACT[2])} m away`], ['Racket', 'Swinging out and down to the hitting side, strings turned outward'], ['Back knee', '40° bend, leg starting to kick up']] },
  'Landing': { cam: 'right', measures: [['Air time', '0.30 s'], ['Front foot', '43 cm inside the baseline'], ['Back leg', 'Knee bent 75°, kicked up behind for balance'], ['Ball', `${f1(COURT.netZ - ballAt(0.17)[2])} m short of the net`]] },
  'Bounce': { cam: { pos: [2.6, 1.3, 14.4], target: [0.3, 0.25, 17.9] }, measures: [['After contact', `${f2(fl.bounce.t)} s`], ['Lands', `${cm(inside)} cm inside the service line, ${cm(Math.abs(fl.bounce.x))} cm from the centre line`], ['Speed in', `About ${round5(fl.bounce.kmhIn)} km/h`], ['Speed out', `About ${round5(fl.bounce.kmhOut)} km/h`]] }
};

export const PREMIER_TENNIS_PANEL = {
  setup: [
    { k: 'Grip', v: 'Continental: the base knuckle of the index finger on the second bevel, like holding a hammer.', why: 'It lets the forearm turn the strings square at full reach.' },
    { k: 'Stance', v: 'Platform: the feet stay 46 cm apart for the whole motion. Front foot angled toward the net post, back foot nearly parallel to the baseline.' },
    { k: 'Position', v: 'Deuce court, about half a metre from the centre mark, front foot just behind the baseline.', why: 'Touching the baseline or the court with either foot during the service motion is a foot fault [6].' },
    { k: 'Weight', v: 'Starts over the front foot, rocks to the back foot as the arms drop, then moves forward again with the toss.' },
    { k: 'Ball', v: 'Held in the fingertips, not the palm, and lifted with a straight arm.', why: 'It leaves the hand without spin, so it goes where the arm points.' },
    { k: 'Toss', v: `Peaks ${f2(peakY)} m up, ${cm(peakY - CONTACT[1])} cm above the contact point, and drifts ${cm(drift)} cm into the court.`, why: 'A toss out in front pulls the body weight into the shot.' },
    { k: 'Target', v: `Down the T: ${cm(inside)} cm inside the service line and ${cm(Math.abs(fl.bounce.x))} cm from the centre line.` },
    { k: 'Tempo', v: `${f2(RELEASE_T)} s from the start to the release, ${f2(tossT)} s from the release to contact. The racket goes from the drop to the ball in a tenth of a second.` }
  ],
  positions: PREMIER_TENNIS_SERVE.moments.map(m => ({ t: m.t, name: m.label, note: m.note, measures: [], ...EXTRA[m.label] })),
  sources: [
    { cite: 'Kovacs M, Ellenbecker T (2011). An 8-stage model for evaluating the tennis serve: implications for performance enhancement and injury prevention. Sports Health 3(6): 504-513.', url: 'https://doi.org/10.1177/1941738111414175', used: 'the stages of the serve and their order.' },
    { cite: 'Fleisig G, Nicholls R, Elliott B, Escamilla R (2003). Kinematics used by world class tennis players to produce high-velocity serves. Sports Biomechanics 2(1): 51-64.', url: 'https://doi.org/10.1080/14763140308522807', used: 'shoulder external rotation (172°), internal rotation speed (2,420°/s in men), and the elbow and trunk at impact.' },
    { cite: 'Elliott BC, Marshall RN, Noffal GJ (1995). Contributions of upper limb segment rotations during the power serve in tennis. Journal of Applied Biomechanics 11(4): 433-442.', url: 'https://www.bisp-surf.de/Record/PU199606108517', used: 'the share of racket head speed from upper arm rotation (54.2%) and hand flexion (31.0%).' },
    { cite: 'Cross R. Ball Trajectories: Factors Influencing the Flight of the Ball. University of Sydney, School of Physics.', url: 'https://www.physics.usyd.edu.au/~cross/TRAJECTORIES/42.%20Ball%20Trajectories.pdf', used: 'the drag coefficient (0.55), ball mass (57 g) and radius (3.3 cm) behind the flight model, contact height of about 1.5 times body height, landing speed of about 75% of serve speed, and the launch-angle window.' },
    { cite: 'Physics of Tennis. University of Sydney, School of Physics.', url: 'https://www.physics.sydney.edu.au/~cross/tennis.html', used: 'time on the strings (about 5 ms) and where the sweet spot and the best serving spot sit on the racket face.' },
    { cite: 'International Tennis Federation (2026). ITF Rules of Tennis.', url: 'https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf', used: 'court length (23.77 m), singles width (8.23 m), service line (6.40 m from the net), net height at the centre (0.914 m) and the foot fault rule.' }
  ],
  assumptions: 'Not from a source: the bounce is a model assumption (the ball keeps 70% of its forward speed and 73% of its vertical speed), and the body angles and heights in Positions were measured from this 3D figure.',
  detail: {
    label: 'Contact',
    blocks: [
      { type: 'pills', items: [{ text: `In by ${cm(inside)} cm`, tone: 'good' }, { text: 'Down the T', tone: 'good' }, { text: `${cm(netClear)} cm over the net`, tone: netClear > 0.1 ? 'good' : 'warn' }] },
      { type: 'big', items: [
        [String(SPEED_KMH), 'km/h off the strings'], [f2(CONTACT[1]), 'm contact height'], [f1(deg(AIM_DOWN)) + '°', 'below level'], [f2(fl.bounce.t), 's to the bounce'],
        [String(round5(fl.net.kmh)), 'km/h at the net'], [String(round5(fl.bounce.kmhIn)), 'km/h into the bounce'], [String(round5(fl.bounce.kmhOut)), 'km/h after it'], [f2(fl.base.t), 's to the baseline']
      ] },
      { type: 'grid', items: [['Toss peak', `${f2(peakY)} m`], ['Ball at contact', `falling ${f1(fallSpeed)} m/s`], ['On the strings', 'about 5 ms [5]'], ['Net crossing', `${f2(fl.net.t)} s`], ['Net clearance', `${cm(netClear)} cm`], ['At the baseline', `${f1(fl.base.y)} m high`]] },
      { type: 'figure', svg: FACE, caption: 'In this serve the ball meets the middle of the strings. The sweet spot, where the hit feels cleanest, is near the centre (dashed). The ball rebounds best nearer the throat, but a good place to strike a serve is up toward the tip (ring) [5], where the racket head is moving fastest.' },
      { type: 'bars', title: 'Margin for error', items: [
        [`This serve: ${f2(CONTACT[1])} m, ${SPEED_KMH} km/h`, winText(winHere), winBar(winHere)],
        [`Contact ${cm(LOWER)} cm lower`, winText(winLow), winBar(winLow)],
        [`Same height at ${SLOWER} km/h`, winText(winSlow), winBar(winSlow)]
      ] },
      { type: 'note', text: 'The window is how far the launch angle can stray and still clear the net and land in the service box, computed here with no spin. A published estimate for a flat 177 km/h serve is 1.4°; the window shrinks for faster serves and shorter servers, and topspin widens it [4]. That is why contact height matters so much.' },
      { type: 'rows', title: 'Racket path', items: [
        { k: 'Drop', v: 'The leg drive throws the racket head down behind the back while the elbow stays high.', t: 1.47, cam: 'behind' },
        { k: 'Swing up', v: 'The elbow straightens first, with the racket trailing the hand.', t: 1.53, cam: 'behind' },
        { k: 'Square', v: 'The upper arm and forearm rotate inward and bring the strings square to the ball only at the last moment.', t: CONTACT_T, cam: 'right' },
        { k: 'Turn over', v: 'The forearm keeps turning after the ball has gone, so the racket finishes out to the hitting side before it crosses the body.', t: 1.62, cam: 'front' }
      ] }
    ]
  }
};
