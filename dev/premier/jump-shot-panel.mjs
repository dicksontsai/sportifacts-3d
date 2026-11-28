// Side panel content for the premier jump shot (shape: see lib/panel.js).
// Called by jump-shot.mjs, which hands over the finished spec, the solved ball
// flight and a headless player, so every number here is measured from the same
// motion and flight the viewer sees. The result is written next to the sim as
// sims/premier/basketball-jump-shot-panel.js.

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
const cm = m => Math.round(m * 100), f1 = n => n.toFixed(1), f2 = n => n.toFixed(2), deg = n => `${Math.round(n)}°`;
const RIM_R = 0.2286; // 18 in rim

// Full citations for every number and coaching point the sim and this panel use, in the order the Setup tab lists
// them. Each link was opened and the stat checked on the page. In the copy, ref('key') gives the bracketed list number.
const SOURCES = [
  { key: 'okazaki', cite: 'Okazaki, V. H. A., & Rodacki, A. L. F. (2012). Increased distance of shooting on basketball jump shot. Journal of Sports Science and Medicine, 11(2), 231–237.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3737873/', used: 'Take-off speed, release timing after take-off, release height and joint angles at release.' },
  { key: 'cabarkapa', cite: 'Cabarkapa, D., Fry, A. C., Cabarkapa, D. V., Myers, C. A., Jones, G. T., Philipp, N. M., Yu, D., & Deane, M. A. (2022). Differences in biomechanical characteristics between made and missed jump shots in male basketball players. Biomechanics, 2(3), 352–360.', url: 'https://www.mdpi.com/2673-7078/2/3/28', used: 'Knee bend at the deepest point and the entry angle of made shots.' },
  { key: 'tran', cite: 'Tran, C. M., & Silverberg, L. M. (2008). Optimal release conditions for the free throw in men\'s basketball. Journal of Sports Sciences, 26, 1147.', url: 'https://pubmed.ncbi.nlm.nih.gov/18645735/', used: 'Launch angle near 52° and about 3 turns of backspin a second from the free-throw line.' },
  { key: 'noah', cite: 'Noah Basketball (2022). The art and science of 45/11.', url: 'https://www.noahbasketball.com/blog/the-art-and-science-of-45/11', used: 'Best make rate at a 45° entry, 11 in past the front of the rim, from shot-tracking data.' },
  { key: 'wissel', cite: 'Wissel, H. (2012). Basketball: Steps to success (3rd ed.). Human Kinetics. Excerpt: Develop your shot with shooting mechanics.', url: 'https://us.humankinetics.com/blogs/excerpt/develop-your-shot-with-shooting-mechanics', used: 'Hand placement, wrist set, release off the index finger, backspin and the follow-through.' },
  { key: 'spin', cite: 'Poropudas, J. (n.d.). Spin rate: Soft touch from proper shot mechanics. Spalding Smart Basketball, SportIQ.', url: 'https://smartbasketball.spalding.com/pages/spin-rate-soft-touch-from-proper-shot-mechanics', used: 'Backspin of 2.0 to 2.5 turns a second from sensor-ball data.' },
  { key: 'jiang', cite: 'Jiang, H., Kruszewski, A., Cherkashina, E., Theodorou, A., Zacharakis, E., Cherkashin, I., Konovalov, I., & Kruszewski, M. (2022). Compensatory action of the index and middle finger in the kinematic chain of a basketball shot. Acta of Bioengineering and Biomechanics, 24(3), 13–20.', url: 'https://reference-global.com/article/10.37190/abb-02092-2022-01', used: 'Index and middle finger pressure control and shooting scores in 122 college players.' },
  { key: 'guide', cite: 'Breakthrough Basketball (n.d.). How to break bad shooting habits and keep your guide hand quiet.', url: 'https://www.breakthroughbasketball.com/fundamentals/shooting/fix-guide-hand', used: 'Guide-hand thumb position and the thumb-flick fault.' },
  { key: 'physics', cite: 'Barzykina, I. (2017). The physics of an optimal basketball free throw. arXiv:1702.07234.', url: 'https://arxiv.org/abs/1702.07234', used: 'Ball and rim geometry for a clean entry, and how the range of launch angles that score depends on speed.' },
  { key: 'rules', cite: 'National Basketball Association (n.d.). Official rules, Rule No. 1: Court dimensions – equipment.', url: 'https://official.nba.com/rule-no-1-court-dimensions-equipment', used: 'Rim height and diameter, the free-throw line and the three-point line.' }
];
// What is modelled rather than sourced, shown under the Sources list.
const ASSUMPTIONS = 'The ball flight is this sim\'s own model: gravity, air drag with a drag coefficient of 0.5 and backspin lift with a lift coefficient of 0.15, on a 0.62 kg ball 29.5 in around. The two coefficients are typical values for a sphere at this speed, not measurements. The room-for-error windows on the Hands tab come from that model.';
/** The bracketed list number of a source, e.g. ref('noah') gives "[4]". */
export const ref = key => { const i = SOURCES.findIndex(x => x.key === key); if (i < 0) throw new Error('no source ' + key); return `[${i + 1}]`; };

/** The back of the ball as the shooter sees it at the set point, with where each finger pad sits. Colours come from the page theme. */
function handMap() {
  const cx = 132, cy = 100, r = 80, px = cx + 15, py = cy + 74; // (px, py): heel of the shooting hand, a little to the shooting side so the index finger lands on the middle
  const at = (a, d) => [px + d * Math.sin(a * D2R), py - d * Math.cos(a * D2R)];
  const fingers = [['thumb', -64, 26, 78], ['index', -7.5, 56, 116], ['middle', 7, 58, 122], ['ring', 22, 56, 113], ['little', 38, 50, 88]];
  const p = v => v.map(n => n.toFixed(1)).join(' ');
  const bones = fingers.map(([, a, d0, d1]) => `M${p(at(a, d0))}L${p(at(a, d1))}`).join('');
  const pads = fingers.map(([name, a, , d1]) => { const [x, y] = at(a, d1), last = name === 'index' || name === 'middle'; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8.5" ry="11" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})" style="fill:var(${last ? '--cta' : '--ink'})"/>`; }).join('');
  const guide = [58, 78, 98, 118].map((y, i) => { const x = cx - Math.sqrt(r * r - (y - cy) ** 2) + 7; return `<ellipse cx="${x.toFixed(1)}" cy="${y}" rx="4.5" ry="9.5" transform="rotate(${[-34, -14, 2, 16][i]} ${x.toFixed(1)} ${y})" style="fill:none;stroke:var(--good);stroke-width:2"/>`; }).join('');
  const label = (x, y, text, anchor = 'start', tone = '--ink') => `<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:var(${tone})">${text}</text>`;
  const lead = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" style="stroke:var(--muted);stroke-width:1;fill:none"/>`;
  const [ix, iy] = at(-7.5, 116), [mx, my] = at(7, 122), [tx, ty] = at(-64, 78), [lx, ly] = at(38, 88);
  return `<svg viewBox="0 0 330 204" role="img" aria-label="Where the fingers sit on the back of the ball: index finger on the middle, thumb out to the side, guide hand on the side of the ball">
  <circle cx="${cx}" cy="${cy}" r="${r}" style="fill:var(--panel);stroke:var(--ink);stroke-width:3"/>
  <path d="M${cx} ${cy - r}V${cy + r}M${cx - r} ${cy}Q${cx} ${cy + 26} ${cx + r} ${cy}" style="stroke:var(--line);stroke-width:2;fill:none"/>
  <path d="${bones}" style="stroke:var(--ink);stroke-opacity:.16;stroke-width:17;stroke-linecap:round;fill:none"/>
  <ellipse cx="${px + 2}" cy="${py - 28}" rx="33" ry="31" style="fill:var(--ink);fill-opacity:.16"/>
  <circle cx="${px}" cy="${py - 30}" r="17" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 3"/>
  ${pads}${guide}
  ${lead(ix, iy - 13, ix, 12)}${lead(mx + 9, my - 6, 228, 34)}${lead(lx + 10, ly, 228, 100)}${lead(tx - 9, ty + 4, 40, 170)}${lead(px + 17, py - 28, 228, 150)}${lead(cx - r + 2, 74, 30, 52)}
  <g style="font:600 11px var(--f-label,sans-serif);letter-spacing:.04em">
    ${label(ix, 9, 'INDEX: ON THE MIDDLE', 'middle')}
    ${label(232, 38, 'LAST TOUCH', 'start', '--cta')}${label(232, 52, 'index + middle', 'start', '--muted')}
    ${label(232, 104, 'SPREAD', 'start')}${label(232, 118, 'comfortable', 'start', '--muted')}
    ${label(232, 154, 'DAYLIGHT', 'start')}${label(232, 168, 'under the palm', 'start', '--muted')}
    ${label(6, 186, 'THUMB', 'start')}${label(6, 199, 'relaxed, out to the side', 'start', '--muted')}
    ${label(4, 34, 'GUIDE', 'start', '--good')}${label(4, 48, 'HAND', 'start', '--good')}
  </g>
</svg>`;
}

export function jumpShotPanel({ spec, pb, angle, T, LAND, TAU, V_TO, STEP, YAW, STANCE, REL, HOOP, DEEP, R, SPIN_HZ, shot, flyRim }) {
  const at = t => {
    const o = pb.at(t);
    return { o, knee: angle(o.hipR, o.kneeR, o.ankleR), elbow: angle(o.shoulderR, o.elbowR, o.wristR), wrist: angle(o.elbowR, o.wristR, o.tipR), ball: o.ball, sole: Math.min(o.toeR.y, o.heelR.y), hip: o.pelvis.y };
  };
  const M = Object.fromEntries(spec.moments.map(m => [m.label, at(m.t)]));
  const ready = M['Ready'], dip = M['Dip'], load = M['Load'], lift = M['Lift'], off = M['Takeoff'], set = M['Set point'], rel = M['Release'], ft = M['Follow-through'];
  const launch = shot.ang * R2D, entry = shot.rim.entry, rise = V_TO * V_TO / (2 * 9.81), dist = Math.hypot(HOOP[0] - REL[0], HOOP[2] - REL[2]);
  const laidBack = 180 - set.wrist, snapped = 180 - ft.wrist;

  // Close-ups follow the ball: camera offsets in metres from the ball at that moment.
  const near = (t, offset, aim = [0, 0, 0]) => { const b = pb.at(t).ball; return { pos: [b.x + offset[0], b.y + offset[1], b.z + offset[2]].map(v => +v.toFixed(2)), target: [b.x + aim[0], b.y + aim[1], b.z + aim[2]].map(v => +v.toFixed(2)) }; };
  const CAM = {
    shooting: t => near(t, [-1.75, -0.05, -0.4], [0, -0.2, 0.02]), // from the shooting side, a touch behind: the hand under the ball, the wrist and the elbow below it
    guide: t => near(t, [1.6, 0.1, 0.55], [0, -0.15, 0]),          // from the guide-hand side
    back: t => near(t, [-0.4, 0.2, -1.7], [0, -0.15, 0]),          // from behind the shooting shoulder: both hands and the line to the rim
    finish: near(T.rel, [-1.9, 0.05, -0.45], [0, -0.1, 0.1]),      // the same side view held where the ball left, for the follow-through
    rim: { pos: [-1.9, 3.75, 2.2], target: [0, 3.0, 4.15] }
  };

  // Room for error. A shot is clean when the ball drops through without touching the rim: at a steeper entry the
  // rim is a wider target. Speed window: how far the release speed can stray at one launch angle. Angle window: how
  // far the launch angle can stray at one speed.
  const clean = (speed, ang) => { const f = flyRim(speed, ang * D2R); if (!f) return false; const room = RIM_R - R / Math.sin(f.entry * D2R); return room > 0 && Math.abs(f.past) <= room; };
  const speedTo = (ang, past) => { let lo = 4, hi = 12; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, f = flyRim(m, ang * D2R); if (!f || f.past < past) lo = m; else hi = m; } return (lo + hi) / 2; };
  const edge = (ok, x0, dir, step) => { let x = x0; if (!ok(x)) return x; while (ok(x + dir * step) && Math.abs(x - x0) < 400 * step) x += dir * step; return x; }; // walk outward: the clean stretch around x0 only
  const windows = (ang, speed = speedTo(ang, 0)) => ({
    ang, speed, entry: flyRim(speed, ang * D2R).entry,
    pct: (edge(v => clean(v, ang), speedTo(ang, 0), 1, 0.002) - edge(v => clean(v, ang), speedTo(ang, 0), -1, 0.002)) / speed * 100,
    deg: edge(a => clean(speed, a), ang, 1, 0.02) - edge(a => clean(speed, a), ang, -1, 0.02)
  });
  const FLAT = 42, HIGH = 58;
  const wHere = windows(launch, shot.speed), wFlat = windows(FLAT), wHigh = windows(HIGH);
  let easiest = { v: 99, a: 0 }; for (let a = 40; a <= 60; a += 0.25) { const v = speedTo(a, DEEP); if (v < easiest.v) easiest = { v, a }; }
  const opening = a => 2 * RIM_R * Math.sin(a * D2R);
  const rowName = (w, name) => `${name}: ${deg(w.ang)} launch, ${deg(w.entry)} entry`;
  const eyes = m => { const d = m.ball.y - m.o.head.y; return Math.abs(d) < 0.04 ? 'level with the eyes' : `${cm(Math.abs(d))} cm ${d > 0 ? 'above' : 'below'} eye level`; };

  const EXTRA = {
    'Ready': { cam: 'best', measures: [['Feet', `${cm(2 * STANCE)} cm apart, toes turned ${YAW}° to the left of the rim`], ['Knees', `${deg(180 - ready.knee)} of bend: soft, not sitting`], ['Ball', `${f2(ready.ball.y)} m up, in front of the shooting-side ribs`], ['Eyes', 'On the rim']] },
    'Dip': { cam: 'right', measures: [['Ball', `${f2(dip.ball.y)} m, hip height: ${cm(ready.ball.y - dip.ball.y)} cm below the ready position`], ['Knees', `${deg(180 - dip.knee)} of bend and still going down`], ['Hands', 'Shooting hand on the outside of the ball, guide hand on the inside']] },
    'Load': { cam: 'right', measures: [['Knees', `${deg(load.knee)} at the joint, the deepest point (made shots in one study: 104 to 110° ${ref('cabarkapa')})`], ['Hips', `${cm(ready.hip - load.hip)} cm lower than at the start`], ['Ball', `${f2(load.ball.y)} m and already rising`], ['Heels', 'Still down']] },
    'Lift': { cam: CAM.shooting(0.76), measures: [['Ball', `${f2(lift.ball.y)} m, ${eyes(lift)}, a forearm in front of the face`], ['Shooting elbow', `${deg(lift.elbow)}: folded, forearm coming under the ball`], ['Shooting hand', 'Turning from the side of the ball to underneath it'], ['Guide hand', 'Flat on the side, fingers up']] },
    'Takeoff': { cam: 'right', measures: [['Speed', `${f2(V_TO)} m/s upward ${ref('okazaki')}`], ['Jump', `${cm(rise)} cm rise, ${f2(TAU)} s in the air`], ['Knees', `${deg(off.knee)}: nearly straight, heels up`], ['Ball', `${f2(off.ball.y)} m, ${eyes(off)}`]] },
    'Set point': { cam: CAM.shooting(T.set), measures: [['Ball', `${f2(set.ball.y)} m, ${eyes(set)} and in front of the forehead`], ['Elbow', `${deg(set.elbow)}, under the ball and pointing at the rim`], ['Wrist', `Laid back about ${deg(laidBack)}`], ['Feet', `${cm(set.sole)} cm off the floor`], ['Guide hand', `Still on the side of the ball for another ${f2(T.off - T.set)} s`]] },
    'Release': { cam: CAM.shooting(T.rel), measures: [['Height', `${f2(REL[1])} m, ${cm(HOOP[1] - REL[1])} cm below the rim`], ['Speed', `${f1(shot.speed)} m/s at ${deg(launch)}`], ['After takeoff', `${f2(T.rel - T.to)} s, still rising`], ['Elbow', `${deg(rel.elbow)} and still straightening`], ['Backspin', `${SPIN_HZ} turns a second ${ref('spin')}`], ['Distance', `${f2(dist)} m to the middle of the rim`]] },
    'Follow-through': { cam: CAM.finish, measures: [['Elbow', `${deg(ft.elbow)}, arm finished high`], ['Wrist', `Snapped through about ${deg(snapped)} past straight`], ['Guide hand', 'Up beside the shot, palm still facing where the ball was'], ['Ball', `Already ${cm(ft.ball.distanceTo(rel.ball))} cm away`]] },
    'Landing': { cam: 'right', measures: [['Air time', `${f2(TAU)} s`], ['Feet', `${cm(STEP)} cm ahead of where they left, toes first`], ['Ball', `${f2(pb.at(LAND).ball.y)} m and climbing`], ['Shooting arm', 'Follow-through still held']] },
    'Top of the arc': { cam: 'best', measures: [['Height', `${f2(shot.apex)} m, ${cm(shot.apex - HOOP[1])} cm above the rim`], ['Launch angle that got it there', deg(launch)], ['Speed', 'Slowest point of the flight']] },
    'Swish': { cam: CAM.rim, measures: [['Entry angle', `${deg(entry)} ${ref('noah')}`], ['Depth', `${cm(DEEP)} cm past the middle of the rim ${ref('noah')}`], ['Flight', `${f2(shot.rim.t)} s`], ['Room', `The rim is a ${cm(opening(entry))} cm wide target from this angle; the ball is ${f1(2 * R * 100)} cm`]] }
  };
  for (const m of spec.moments) if (!EXTRA[m.label]) throw new Error('no panel numbers for position ' + m.label);

  return {
    setup: [
      { k: 'Spot', v: `Straight on, a step behind the free-throw line, which is 15 ft from the backboard ${ref('rules')}. The ball has ${f1(dist)} m to travel to the middle of the rim.` },
      { k: 'Feet', v: `Hip width, about ${cm(2 * STANCE)} cm between the ankles, weight on the balls of the feet.`, why: 'Narrow enough to jump straight up, wide enough to land balanced.' },
      { k: 'Turn', v: `Toes turned about ${YAW}° to the left of the rim for a right-hander.`, why: 'The turn lines the shooting hip, elbow and ball up with the basket, so the arm goes straight up without twisting the shoulders.' },
      { k: 'Knees', v: `Soft: about ${deg(180 - ready.knee)} of bend, hips back a little. Ready to bend, not already sitting.` },
      { k: 'Ball', v: `In the shot pocket: ${f2(ready.ball.y)} m up on the shooting side, close to the body.` },
      { k: 'Shooting hand', v: `Behind and under the ball, on the finger pads, index finger on the middle of the ball ${ref('wissel')}.`, why: 'The Hands tab shows where each finger goes.' },
      { k: 'Guide hand', v: 'Flat on the side of the ball, fingers up. It steadies the ball and adds nothing to the shot.' },
      { k: 'Eyes', v: 'On the rim before the ball moves, and they stay there. The aim point is just past the middle of the rim.' },
      { k: 'Tempo', v: `${f2(T.rel - T.dip0)} s from the first move to the release. Down for ${f2(T.low - T.dip0)} s, up for ${f2(T.rel - T.low)} s, and the ball never stops.` }
    ],
    positions: spec.moments.map(m => ({ t: m.t, name: m.label, note: m.note, ...EXTRA[m.label] })),
    sources: SOURCES.map(({ key, ...rest }) => rest),
    assumptions: ASSUMPTIONS,
    detail: {
      label: 'Hands',
      blocks: [
        { type: 'pills', items: [{ text: 'Swish', tone: 'good' }, { text: `${deg(entry)} entry`, tone: 'good' }, { text: 'Released on the way up', tone: 'good' }] },
        { type: 'big', items: [
          [f1(shot.speed), 'm/s off the fingers'], [deg(launch), 'launch angle'], [String(SPIN_HZ), 'turns of backspin a second'], [f2(REL[1]), 'm release height'],
          [f2(shot.apex), 'm top of the arc'], [deg(entry), 'entry angle'], [f2(shot.rim.t), 's in the air'], [f2(T.rel - T.to), 's from takeoff to release']
        ] },
        { type: 'figure', svg: handMap(), caption: `The back of the ball as a right-handed shooter sees it. The index finger sits on the middle of the ball with the other fingers spread comfortably beside it, and the ball rests on the pads so a little daylight shows under the palm ${ref('wissel')}. The guide hand is flat on the side. At release the ball rolls up the fingers and leaves off the index and middle fingers last (yellow).` },
        { type: 'rows', title: 'Shooting hand', items: [
          { k: 'Finger pads', v: `The ball sits on the pads of the fingers and thumb, not flat in the palm. A relaxed, cupped hand does this on its own ${ref('wissel')}.`, t: 0.76, cam: CAM.shooting(0.76) },
          { k: 'Index finger', v: `On the middle of the ball ${ref('wissel')}. Some shooters centre the gap between the index and middle fingers instead. Either works if it is the same every time.` },
          { k: 'Spread', v: `Fingers spread comfortably, thumb relaxed ${ref('wissel')}.`, why: 'A hand stretched wide goes stiff, and a stiff hand pushes the ball instead of rolling it.' },
          { k: 'Wrist', v: `Laid back about ${deg(laidBack)} at the set point, until the skin wrinkles behind the hand ${ref('wissel')}.`, why: 'That stored bend is the snap that comes next.', t: T.set, cam: CAM.shooting(T.set) },
          { k: 'Elbow', v: 'Under the ball and pointing at the rim, so the forearm is a straight ramp to the basket.', t: T.set, cam: CAM.back(T.set) }
        ] },
        { type: 'rows', title: 'Guide hand', items: [
          { k: 'Where', v: `On the side of the ball, fingers pointing up, thumb pointing back toward your head ${ref('guide')}.`, t: 0.8, cam: CAM.guide(0.8) },
          { k: 'Job', v: 'It carries and steadies the ball from the dip to the set point. It never pushes.', t: T.ballLow, cam: CAM.guide(T.ballLow) },
          { k: 'Comes off', v: `${f2(T.rel - T.off)} s before the ball leaves: it stays on until the point of release and no longer ${ref('wissel')}. It opens and stays up beside the shot, palm still facing the ball.`, t: T.off + 0.02, cam: CAM.guide(T.off + 0.02) },
          { k: 'Common fault', v: `A flick of the guide thumb at release ${ref('guide')}.`, why: 'It adds sidespin and sends misses left or right.' }
        ] },
        { type: 'rows', title: 'Release', items: [
          { k: 'Wrist snap', v: `The wrist and fingers flex forward toward a spot just over the front of the rim ${ref('wissel')} while the elbow is still straightening.`, t: T.rel - 0.02, cam: CAM.shooting(T.rel - 0.02) },
          { k: 'Last touch', v: `The ball rolls up the fingers and leaves off the pad of the index finger ${ref('wissel')}, with the middle finger beside it.`, why: `In a study of 122 college players, fine pressure control in those two fingers went with better shooting scores ${ref('jiang')}.`, t: T.rel, cam: CAM.shooting(T.rel) },
          { k: 'Backspin', v: `That roll spins the ball backwards ${SPIN_HZ} times a second, about ${f1(SPIN_HZ * shot.rim.t)} turns on the way to the rim.`, why: `Backspin softens the ball's touch on the rim, so near misses drop in ${ref('wissel')}. Sensor-ball data puts good shooters at 2.0 to 2.5 turns a second ${ref('spin')}; a free-throw study found about 3 works best ${ref('tran')}.`, t: T.rel + 0.2, cam: 'best' },
          { k: 'Finish', v: `A relaxed gooseneck, index finger pointing at the rim, held until the ball gets there ${ref('wissel')}.`, t: T.rel + 0.09, cam: CAM.finish }
        ] },
        { type: 'bars', title: 'Room for error: release speed', items: [wHere, wFlat, wHigh].map((w, i) => [rowName(w, ['This shot', 'Flat', 'High'][i]), w.pct > 0.02 ? `${f1(w.pct)}% window` : 'Touches the rim', Math.round(Math.min(100, w.pct / 2.5 * 100))]) },
        { type: 'bars', title: 'Room for error: launch angle', items: [wHere, wFlat, wHigh].map((w, i) => [`${['This shot', 'Flat', 'High'][i]}: ${f1(w.speed)} m/s`, w.deg > 0.05 ? `${f1(w.deg)}° window` : 'Touches the rim', Math.round(Math.min(100, w.deg / 6 * 100))]) },
        { type: 'note', text: `The windows show how far the release can stray and still drop through without touching the rim. A flat shot sees the rim as a thin slot: at a ${deg(wFlat.entry)} entry the opening is ${cm(opening(wFlat.entry))} cm for a ${f1(2 * R * 100)} cm ball. A high arc opens the rim and forgives speed errors, but it needs ${f1(wHigh.speed)} m/s instead of ${f1(wHere.speed)} and an error in launch angle moves the ball further. From this spot the launch angle that needs the least speed is ${deg(easiest.a)}; close to it, a degree of angle error barely changes the distance. A medium arc near 45° of entry keeps both windows open, and it is where shot-tracking data finds the best make rate ${ref('noah')}. The windows come from this sim's own flight model, described under the sources on the Setup tab; the clean-entry geometry follows ${ref('physics')}.` },
        { type: 'note', text: 'Numbers in square brackets point to the sources listed on the Setup tab.' }
      ]
    }
  };
}
