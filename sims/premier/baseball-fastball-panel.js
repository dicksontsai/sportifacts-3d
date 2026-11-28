// Side panel content for the premier four-seam fastball (shape: see lib/panel.js): the setup checklist,
// what to check at each position, and the Pitch tab (numbers, where the ball crosses the plate, the grip).
// Data only. Every ball number comes from FASTBALL_FACTS, the same flight the sim draws; body numbers
// were measured from the rig at each position, so re-measure them if the keyframes change.
//
// Every statistic is cited in SOURCES at the bottom of this file; the Setup tab prints the list in full
// and the copy refers to it by number.
import { PREMIER_BASEBALL_FASTBALL as SPEC, FASTBALL_FACTS as F } from './baseball-fastball.js';

const n0 = v => String(Math.round(v)), n1 = v => v.toFixed(1);

// ---- Setup ------------------------------------------------------------------------------------------
const SETUP = [
  { k: 'Rubber', v: 'Back foot parallel to the rubber and touching its front edge, front foot ahead of it toward the plate.', why: 'The rules require the pivot foot to stay in contact with the rubber until the pitch is delivered [8].' },
  { k: 'Stance', v: 'The stretch: side-on to the plate, front shoulder pointing at the target, feet about shoulder width apart, knees soft.' },
  { k: 'Hands', v: 'Together at the chest with the ball hidden in the glove.', why: 'With runners on base he must come to a complete stop here before starting, or it is a balk [8].' },
  { k: 'Grip', v: 'Four-seam: index and middle fingers across the horseshoe, pads on the seam, thumb directly underneath [9]. The Pitch tab shows it.' },
  { k: 'Eyes', v: 'Head turned over the front shoulder, eyes on the target from the set until the ball is gone.' },
  { k: 'Target', v: 'Upper middle of the strike zone, where this pitch is drawn to cross.' },
  { k: 'Tempo', v: 'Unhurried up to the top of the leg lift, then fast: the stride takes 0.65 s and foot strike to release only 0.145 s.' }
];

// ---- Positions: what to check at each key moment (label must match the spec's moment label) --------
const MEASURES = {
  'Set': [['Back foot', 'Against the front edge of the rubber'], ['Shoulders', 'Side-on, front shoulder at the target'], ['Rubber height', '10 in above home plate']],
  'Leg lift': [['Front knee', 'About hip height'], ['Balance', 'Head over the back foot'], ['Hands', 'Still together at the chest']],
  'Stride': [['Leads the move', 'The front hip, not the shoulder'], ['Hands', 'Apart: ball down and back, glove toward the plate'], ['Front foot', 'Low, a few inches above the slope']],
  'Foot strike': [['Stride length', '89% of height (pros 85 to 90% [7])'], ['Front knee', 'Bent about 40°'], ['Pelvis', 'About 35° open to the plate'], ['Shoulders', 'Still closed'], ['Throwing elbow', 'Shoulder height, bent about 90°']],
  'Max layback': [['Shoulder external rotation', 'About 170° [7]'], ['Chest', 'Square to the plate'], ['Elbow', 'Bent about 95°'], ['Time to release', '0.03 s']],
  'Release': [['After foot strike', '0.145 s [6]'], ['Trunk', '35° forward, 20° to the glove side'], ['Elbow', '25° short of straight'], ['Front knee', 'Bent about 30° and straightening'], ['Release height', `${n1(F.releaseHeightFt)} ft`], ['Extension', `${n1(F.extensionFt)} ft in front of the rubber`]],
  'Deceleration': [['Arm', 'Still turning in and crossing the body'], ['Trunk', 'Keeps folding over the front leg'], ['Front leg', 'Firm']],
  'Follow-through': [['Throwing hand', 'Outside the front knee'], ['Back leg', 'Swings up behind as a counterweight'], ['Chest', 'Over the front thigh']],
  'At the plate': [['Time from release', `${F.time.toFixed(2)} s`], ['Speed', `${n0(F.plateMph)} mph, down from 94.5`], ['Ride', `${n0(F.rideIn)} in above a spinless ball`], ['Run', `${n0(F.runIn)} in toward the arm side`]],
  'Fielding position': [['Feet', 'Square to the plate, balanced'], ['Glove', 'Up in front of the chest'], ['Eyes', 'On the hitter']]
};

// ---- Detail: illustrations --------------------------------------------------------------------------
// Where the pitch crosses the front of the plate, seen from the mound (arm side on the right).
function zoneSvg() {
  const S = 190, cx = 215, gy = 254, X = x => +(cx - x * S).toFixed(1), Y = y => +(gy - y * S).toFixed(1); // screen right = the pitcher's right
  const [ax, ay] = F.aimed, [nx, ny] = F.noSpin, [px, py] = F.plate, z = F.zone, zw = 2 * z.half * S, zr = X(-z.half);
  const dot = (x, y, fill, r = 6, ring = 'var(--panel)') => `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="1.5"/>`;
  const arrow = (x0, y0, x1, y1, col, dash = '') => { // stops short of the dots at both ends
    const dx = X(x1) - X(x0), dy = Y(y1) - Y(y0), L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, a = 9, b = 13;
    const sx = X(x0) + ux * a, sy = Y(y0) + uy * a, ex = X(x1) - ux * b, ey = Y(y1) - uy * b, f = n => n.toFixed(1);
    return `<path d="M${f(sx)} ${f(sy)}L${f(ex)} ${f(ey)}" stroke="${col}" stroke-width="2.5" fill="none" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>` +
      `<path d="M${f(ex + ux * 6)} ${f(ey + uy * 6)}L${f(ex - ux * 4 - uy * 5)} ${f(ey - uy * 4 + ux * 5)}L${f(ex - ux * 4 + uy * 5)} ${f(ey - uy * 4 - ux * 5)}z" fill="${col}"/>`;
  };
  const t = (x, y, s, anchor = 'start', cls = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${s}</text>`;
  return `<svg class="ffzone" viewBox="0 0 400 266" role="img" aria-label="Where the pitch crosses the plate: the line it was thrown on, the same throw with no spin, and the real pitch">
<style>.ffzone text{font:500 13px var(--f-body,system-ui);fill:var(--ink)}.ffzone text.m{fill:var(--muted);font-size:12px}</style>
<path d="M40 ${gy}H360" stroke="var(--line)" stroke-width="2"/>
<path d="M${X(z.half)} ${gy - 1}h${zw.toFixed(1)}l-7 8h${(14 - zw).toFixed(1)}z" fill="var(--panel2)" stroke="var(--muted)" stroke-width="1"/>
${t(X(-z.half) + 12, gy - 6, 'Home plate', 'start', 'm')}
<rect x="${X(z.half)}" y="${Y(z.top)}" width="${zw.toFixed(1)}" height="${((z.top - z.bottom) * S).toFixed(1)}" fill="var(--click-soft)" stroke="var(--click)" stroke-width="1.5" rx="2"/>
${t(zr, Y(z.top) - 7, 'Strike zone', 'end', 'm')}
${arrow(ax, ay, nx, ny, 'var(--muted)', '5 5')}${arrow(nx, ny, px, py, 'var(--good)')}
<path d="M${X(px) + 10} ${Y(py)}H${zr + 8}" stroke="var(--muted)" stroke-width="1"/>
${dot(ax, ay, 'var(--panel)', 5, 'var(--muted)')}${dot(nx, ny, 'var(--muted)')}${dot(px, py, 'var(--good)', 7)}
${t(X(ax) + 12, Y(ay) + 4, 'Thrown on this line')}
${t(X(nx) - 13, Y(ny) - 4, 'Same throw, no spin', 'end')}${t(X(nx) - 13, Y(ny) + 11, `Gravity pulls it ${n0(F.dropIn + F.rideIn)} in down`, 'end', 'm')}
${t(zr + 12, Y(py) - 4, 'The pitch')}${t(zr + 12, Y(py) + 12, `${n0(F.rideIn)} in higher,`, 'start', 'm')}${t(zr + 12, Y(py) + 27, `${n0(F.runIn)} in to the arm side`, 'start', 'm')}
</svg>`;
}

// The four-seam grip, looking down on the back of a right hand.
function gripSvg() {
  const skin = '#d7a57c', edge = '#a67650';
  const seam = 'M103 84C150 68 208 68 232 84C258 100 258 124 232 140C208 156 150 156 103 140';
  const finger = x => `<rect x="${x - 16}" y="62" width="32" height="170" rx="16" fill="${skin}" fill-opacity=".88" stroke="${edge}" stroke-width="1.2"/>` +
    `<rect x="${x - 9}" y="66" width="18" height="17" rx="7" fill="#f3dccb" fill-opacity=".8" stroke="${edge}" stroke-width=".8"/>` +
    `<path d="M${x - 10} 116q10 5 20 0M${x - 10} 122q10 5 20 0M${x - 11} 166q11 5 22 0" stroke="${edge}" stroke-width="1" fill="none" opacity=".7"/>`;
  const lead = (x0, y0, x1, y1) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="var(--muted)" stroke-width="1"/><circle cx="${x0}" cy="${y0}" r="2.2" fill="var(--muted)"/>`;
  const t = (x, y, s, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  return `<svg class="ffgrip" viewBox="0 0 360 262" role="img" aria-label="Four-seam grip: index and middle fingers across the horseshoe seam with the thumb underneath">
<style>.ffgrip text{font:500 12.5px var(--f-body,system-ui);fill:var(--ink)}</style>
<defs><clipPath id="ffBall"><circle cx="180" cy="112" r="78"/></clipPath><clipPath id="ffHand"><rect x="0" y="0" width="360" height="244"/></clipPath></defs>
<g transform="translate(0 18)" clip-path="url(#ffHand)">
<rect x="238" y="126" width="28" height="100" rx="14" fill="${skin}" stroke="${edge}" stroke-width="1.2" transform="rotate(-8 252 200)"/>
<rect x="266" y="150" width="24" height="80" rx="12" fill="${skin}" stroke="${edge}" stroke-width="1.2" transform="rotate(-12 278 210)"/>
<circle cx="180" cy="112" r="78" fill="#f6f3ea" stroke="#b9b3a2" stroke-width="1.5"/>
<g clip-path="url(#ffBall)"><path d="${seam}" fill="none" stroke="#c7362c" stroke-width="2"/><path d="${seam}" fill="none" stroke="#c7362c" stroke-width="10" stroke-dasharray="1.6 5.4" opacity=".9"/></g>
<ellipse cx="180" cy="156" rx="16" ry="25" fill="${skin}" fill-opacity=".25" stroke="${edge}" stroke-width="1.4" stroke-dasharray="4 3"/>
${finger(153)}${finger(207)}
<path d="M128 262V226C128 204 146 196 168 198C200 190 262 192 284 204C298 212 302 226 302 262z" fill="${skin}" stroke="${edge}" stroke-width="1.2"/>
<path d="M144 208q9 -7 18 0M198 206q9 -7 18 0M240 208q8 -6 16 0M270 214q7 -5 14 0" stroke="${edge}" stroke-width="1" fill="none" opacity=".7"/>
<path d="M172 100h16M172 96v8M188 96v8" stroke="#2b2b26" stroke-width="1.3" fill="none"/>
</g>
${lead(180, 112, 180, 30)}${t(180, 20, 'About ½ in apart', 'middle')}
${lead(223, 94, 272, 66)}${t(276, 62, 'Pads on')}${t(276, 76, 'the seam')}
${lead(262, 170, 296, 150)}${t(300, 142, 'Other')}${t(300, 156, 'fingers')}${t(300, 170, 'tucked')}
${lead(168, 186, 84, 204)}${t(80, 200, 'Thumb', 'end')}${t(80, 214, 'underneath', 'end')}
${lead(112, 106, 82, 86)}${t(78, 76, 'Horseshoe', 'end')}${t(78, 90, 'seam', 'end')}
</svg>`;
}

// ---- Positions: the spec's own key moments, each with its measures and a camera ---------------------
const CAMS = {
  'Max layback': { pos: [-2.7, 1.5, 1.6], target: [-0.15, 1.25, 1.2] },
  'Release': { pos: [-2.8, 1.6, 2.0], target: [-0.2, 1.3, 1.6] },
  'At the plate': { pos: [1.5, 1.35, 15.2], target: [0, 0.8, 18.0] },
  'Fielding position': 'front'
};
const POSITIONS = SPEC.moments.map(m => ({ t: m.t, name: m.label, note: m.note, measures: MEASURES[m.label] || [], cam: CAMS[m.label] || 'right' }));
const at = label => SPEC.moments.find(m => m.label === label).t;

// ---- Pitch tab --------------------------------------------------------------------------------------
const TURNS = 2322 / 60 * F.time;
const DETAIL = {
  label: 'Pitch',
  blocks: [
    { type: 'big', items: [['94.5', 'mph at release'], [n0(F.plateMph), 'mph at the plate'], ['2,322', 'rpm backspin'], [F.time.toFixed(2), 's to the plate'],
      [`+${n0(F.rideIn)}`, 'in of ride'], [n0(F.runIn), 'in arm-side run'], [n1(F.releaseHeightFt), 'ft release height'], [n1(F.extensionFt), 'ft extension']] },
    { type: 'grid', items: [['Total drop', `${n0(F.dropIn)} in`], ['Turns in flight', n0(TURNS)], ['Distance', '60 ft 6 in']] },
    { type: 'note', text: 'Speed and spin are the 2025 major-league averages for a four-seam fastball [1]. Ride [2] and run [3] are measured against the same throw with no spin, and air drag follows [5]. The numbered sources are listed on the Setup tab.' },
    { type: 'figure', title: 'Where it crosses the plate', svg: zoneSvg(), caption: `Seen from the mound. Gravity alone would pull the ball ${n0(F.dropIn + F.rideIn)} in below the line it was thrown on. Backspin gives ${n0(F.rideIn)} in of that back and slides the ball ${n0(F.runIn)} in toward the throwing-arm side. The ball never rises: it drops less than a hitter's eye expects.` },
    { type: 'figure', title: 'The four-seam grip', svg: gripSvg(), caption: 'Looking down on the back of a right hand [9] [10].' },
    { type: 'rows', title: 'Fingers and release', items: [
      { k: 'Two fingers', v: 'Index and middle fingers lie across the horseshoe, where the seams are farthest apart. The pads sit on the far seam, about half an inch apart.' },
      { k: 'Thumb', v: 'Directly under the ball, in line with the gap between the two fingers, on or near the bottom seam.' },
      { k: 'Other fingers', v: 'Ring and little finger curl against the side of the ball and stay out of the way.' },
      { k: 'Palm', v: 'The ball sits in the fingers, not the palm. There should be room to slide a finger between the ball and the palm.' },
      { k: 'Wrist', v: 'Laid back as the arm comes forward, then it snaps through so the fingers stay behind the ball.', t: at('Max layback'), cam: CAMS['Max layback'] },
      { k: 'Release', v: 'The thumb lets go first, then the two fingers pull straight down the back of the ball. That last push off the seam makes the backspin.', t: at('Release'), cam: CAMS['Release'] },
      { k: 'The name', v: 'Held this way, four seams cut through the air on every turn. That is why it is called a four-seamer and why it holds its line so well.' }
    ] }
  ]
};

// ---- Sources: numbered in this order; the copy above cites them as [1], [2] ... ----------------------
const SOURCES = [
  { cite: 'Blum, R. (2025, September 30). Flamethrowers rule mound as right-hander average 4-seam fastball reaches 95 mph. Associated Press.', url: 'https://www.news4jax.com/sports/2025/09/30/flamethrowers-rule-mound-as-right-hander-average-4-seam-fastball-reaches-95-mph/',
    used: 'league tracking averages for four-seam fastballs in the 2025 season: 94.5 mph and 2,322 rpm.' },
  { cite: 'Major League Baseball (2024). Induced Vertical Break (IVB). MLB.com Glossary.', url: 'https://www.mlb.com/glossary/statcast/induced-vertical-break',
    used: 'ride: four-seam fastballs averaged +16 in of induced vertical break in the 2024 season.' },
  { cite: 'Gielen, A. (2022, July 12). Basics of Baseball Pitch Movement. Driveline Baseball.', url: 'https://drivelinebaseball.com/blogs/blog/basics-of-baseball-pitch-movement',
    used: 'run: the average right-handed four-seam fastball has about 7.5 in of horizontal break.' },
  { cite: 'Schwartz, N. (2026, April 7). The Cut Fastball is Back in Style. Pitcher List.', url: 'https://pitcherlist.com/the-cut-fastball-is-back-in-style/',
    used: 'a second figure for run: about 8 in of arm-side movement is league average.' },
  { cite: 'Nathan, A., & Young, C. (2020, July 31). Exploring the Variation in the Drag Coefficient of the Baseball. FanGraphs.', url: 'https://blogs.fangraphs.com/exploring-the-variation-in-the-drag-coefficient-of-the-baseball/',
    used: 'air drag: mean drag coefficient 0.34 across 24,000 tracked pitches, and a pitch loses 9 to 10% of its speed on the way to the plate.' },
  { cite: 'Fleisig, G. S., Barrentine, S. W., Zheng, N., Escamilla, R. F., & Andrews, J. R. (1999). Kinematic and kinetic comparison of baseball pitching among various levels of development. Journal of Biomechanics, 32(12), 1371-1375.', url: 'https://doi.org/10.1016/S0021-9290(99)00127-X',
    used: 'timing and arm speed: foot strike to release 0.145 s in professional pitchers, elbow extension and shoulder rotation speeds.' },
  { cite: 'Diffendaffer, A. Z., Bagwell, M. S., Fleisig, G. S., Yanagita, Y., Stewart, M., Cain, E. L., Dugas, J. R., & Wilk, K. E. (2023). The Clinician\'s Guide to Baseball Pitching Biomechanics. Sports Health, 15(2), 274-281.', url: 'https://doi.org/10.1177/19417381221078537',
    used: 'body positions: stride length and the knee, pelvis, trunk, shoulder and elbow angles at foot strike, maximum external rotation and release.' },
  { cite: 'Office of the Commissioner of Baseball (2024). Official Baseball Rules, 2024 edition. Rule 2.01 (layout of the field, the mound, rubber and plate) and Rule 5.07(a)(2) (the set position).',
    used: 'the mound, the 60 ft 6 in distance and the set position.' },
  { cite: 'Major League Baseball. Four-Seam Fastball (FF). MLB.com Glossary.', url: 'https://www.mlb.com/glossary/pitch-types/four-seam-fastball',
    used: 'the grip across the horseshoe, the backspin and the name.' },
  { cite: 'How to Teach the Four-Seam Fastball Grip (2011). Active.com.', url: 'https://www.active.com/baseball/articles/how-to-teach-the-four-seam-fastball-grip',
    used: 'finger spacing, thumb position and the space between ball and palm.' }
];
const ASSUMPTIONS = 'Not from a source: speed at the plate, time to the plate, total drop, release height, extension and turns in flight are computed by this sim from the cited speed, spin and drag, with the lift set so that ride and run match [2] and [3]. The body angles in Positions were measured from this 3D figure.';

export const FASTBALL_PANEL = { setup: SETUP, positions: POSITIONS, detail: DETAIL, sources: SOURCES, assumptions: ASSUMPTIONS };
