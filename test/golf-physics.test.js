// Checks the golf model against the real-world anchors it was calibrated to.
// Run: npm test
import { expected, baseLaunch, layout, idealAim, reference, playShot, HOLE_PAST } from '../sims/golf/physics.js';
import { carryFor, clubById } from '../sims/golf/data.js';
const YD = 0.9144; let fails = 0;
const check = (name, v, lo, hi) => { const ok = v >= lo && v <= hi; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${v.toFixed(1)} (want ${lo}-${hi})`); };
const T = { tour: 'tour' };
// Tour carries from the launch monitor table (SOURCES [1] in sims/golf/data.js)
for (const [club, carry] of [['D', 275], ['7i', 172], ['PW', 136]]) check(`${club} carry yd`, expected({ club, terrain: club === 'D' ? 'tee' : 'fairway', slope: 'flat', sev: 1, player: 'tour' }).carry / YD, carry - 3, carry + 3);
// The viewer's own distances: a full swing carries the number they entered, with a slower, higher, softer launch
for (const [club, carry] of [['D', 220], ['7i', 140], ['7i', 110], ['PW', 150]]) check(`${club} own carry ${carry} yd`, expected({ club, terrain: club === 'D' ? 'tee' : 'fairway', slope: 'flat', sev: 1, player: 'tour', carry }).carry / YD, carry - 2, carry + 2);
check('Driver 220 yd club speed mph', baseLaunch({ club: 'D', terrain: 'tee', slope: 'flat', sev: 1, player: 'tour', carry: 220 }).cs, 88, 100);
check('Half PW with own 110 yd carry', expected({ club: 'PW', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour', carry: 110, swing: 'half' }).carry / YD, 68, 84);
check('Default 7i carry yd', carryFor(clubById('7i')), 135, 145); check('7i scaled from an own driver of 250', carryFor(clubById('7i'), { D: 250 }), 150, 162);
const d = expected({ club: 'D', terrain: 'tee', slope: 'flat', sev: 1, player: 'tour' }); check('Driver roll yd', (d.total - d.carry) / YD, 12, 30);
check('Uphill 7i carry loss yd', (expected({ club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour' }).carry - expected({ club: '7i', terrain: 'fairway', slope: 'up', sev: 2, player: 'tour' }).carry) / YD, 4, 25);
// Half swing, pitch, chip. Anchors: a 9-to-3 wedge carries about 70% of full (clock system, SOURCES [5]); an 8-iron chip
// flies about a fifth of the way (rule of 12, SOURCES [6]) and a sand wedge chip about half.
{
  const s = o => ({ club: 'SW', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour', ...o });
  check('Half SW carry, % of full', 100 * expected(s({ swing: 'half' })).carry / expected(s({})).carry, 65, 75);
  const pe = expected(s({ swing: 'pitch' })); check('SW pitch carry yd', pe.carry / YD, 28, 32);
  for (const [club, lo, hi] of [['8i', 15, 25], ['SW', 44, 56]]) { const e = expected(s({ club, swing: 'chip' })); check(`${club} chip total yd`, e.total / YD, 14, 16); check(`${club} chip carry, % of total`, 100 * e.carry / e.total, lo, hi); }
  const up = expected(s({ swing: 'chip', slope: 'up', sev: 3 })); check('Uphill chip still reaches the hole (yd)', up.total / YD, 14, 16);
  check('Part swing ignored where it cannot be played (driver carry yd)', expected(s({ club: 'D', terrain: 'tee', swing: 'chip' })).carry / YD, 272, 278);
}
// the pin sits where a clean strike from the lie finishes, so a slope moves it
{
  const s = o => { const q = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 3, player: 'tour', carry: 140, ...o }; return { ...q, aim: idealAim(q) }; };
  const flat = layout(s({})).pin / YD;
  check('Uphill 7i pin is shorter (yd)', flat - layout(s({ slope: 'up' })).pin / YD, 10, 32);
  check('Downhill 7i pin is longer with the run (yd)', layout(s({ slope: 'down' })).pin / YD - flat, 5, 30);
  const low = expected(s({ club: '4i', traj: 'low', carry: undefined })); check('Low 4i runner roll yd', (low.total - low.carry) / YD, 20, 60);
}
// the clean-strike numbers shown next to each swing: a clean strike finishes at the pin, and its delivery matches the setup
{
  const base = { terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full' };
  for (const o of [{ club: '7i' }, { club: '5i', terrain: 'rough', slope: 'up', sev: 3 }, { club: 'D', terrain: 'tee' }, { club: 'PW', swing: 'half' }]) {
    const s = { ...base, ...o }, a = { ...s, aim: idealAim(s) }, r = reference(a);
    check(`Clean ${o.club} ${o.terrain || 'fairway'} ${o.slope || ''} finishes at the target (yd off)`, Math.abs(r.total - layout(s).pin) / YD, 0, 1.5);
  }
  const d = { ...base, club: '7i', shape: 'draw' }, rd = reference({ ...d, aim: idealAim(d) });
  check('Clean draw: face to path, degrees closed', rd.path - rd.face, 2, 3);
  const b = reference({ ...base, club: 'SW', terrain: 'gsbunker' });
  check('Bunker splash: face open to the path, degrees', b.face - b.path, 15, 30); check('Bunker splash: face a little right of the target', b.face, 0, 8);
  check('Bunker splash carry yd', b.carry / YD, 11, 16);
  // the lie changes how steeply the club arrives: steeper out of deep rough and a divot, shallower off hardpan and fairway sand
  const atk = terrain => reference({ ...base, club: '7i', terrain }).attack, fw = atk('fairway');
  check('7i attack angle: deep rough is steeper than the fairway, degrees', fw - atk('rough'), 1, 3); check('7i attack angle: a divot is steeper still, degrees', fw - atk('divot'), 2, 4);
  check('7i attack angle: hardpan is shallower, degrees', atk('hardpan') - fw, 0.5, 2); check('7i attack angle: fairway sand is shallower, degrees', atk('fwbunker') - fw, 0.5, 2.5);
}
// one ideal shot per setup, with nothing random: the same setup always plays the same shot, a straight shot flies
// dead straight, and every shape and lie finishes on the target line a tap-in short of the hole
{
  const base = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full' };
  const play = o => { const s = { ...base, ...o }; return playShot({ ...s, aim: s.terrain === 'gsbunker' ? 0 : idealAim(s) }); };
  const a = play({}), b = play({});
  check('Same setup, same shot (carry difference, m)', Math.abs(a.carry - b.carry) + Math.abs(a.offline - b.offline), 0, 0);
  for (const o of [{}, { club: 'D', terrain: 'tee' }, { club: '9i', terrain: 'tee' }, { club: 'PW', swing: 'chip' }, { club: 'SW', swing: 'pitch' }, { club: '5i', terrain: 'rough' }]) {
    const r = play(o), name = `Straight ${o.club || '7i'} ${o.terrain || 'fairway'}${o.swing ? ' ' + o.swing : ''}`;
    check(`${name}: starts at the target, degrees off`, Math.abs(r.shot.dir), 0, 0.005); check(`${name}: spin axis tilt, degrees`, Math.abs(r.shot.axis), 0, 0.005);
    check(`${name}: furthest from the target line in flight, yd`, Math.max(...r.pts.map(p => Math.abs(p.z))) / YD, 0, 0.01);
  }
  for (const o of [{ shape: 'draw' }, { shape: 'fade' }, { shape: 'hook' }, { shape: 'slice' }, { slope: 'above', sev: 3 }, { slope: 'below', sev: 3 }, { slope: 'up', sev: 3 }, { club: 'D', terrain: 'tee', shape: 'fade' }, { club: 'SW', terrain: 'gsbunker' }, { club: '6i', terrain: 'rough', slope: 'below' }]) {
    const r = play(o), name = `${o.club || '7i'} ${o.terrain || 'fairway'} ${o.shape || o.slope || 'straight'}`;
    check(`${name}: finishes on the target line, yd off`, Math.abs(r.offline) / YD, 0, 0.3);
    check(`${name}: stops short of the ${r.lay.kind === 'fairway' ? 'marker' : 'hole'}, ft`, r.toPin / 0.3048, 0.5, 4);
    if (o.shape) check(`${name}: curves in the air, yd`, Math.abs(r.curve) / YD, 2, 60);
  }
  const d = play({ shape: 'draw' }); check('Draw starts right and curves left (start °, curve yd)', d.shot.dir > 0 && d.curve < 0 ? 1 : 0, 1, 1);
  check('The hole stands a tap-in past the target (m)', HOLE_PAST, 0.3, 0.6);
}
// The landing angle shown is the angle the ball comes down at in the picture.
for (const [club, terrain] of [['D', 'tee'], ['7i', 'fairway'], ['PW', 'fairway'], ['LW', 'fairway']]) {
  const c = clubById(club), sh = playShot({ club, terrain, slope: 'flat', sev: 1, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full', carry: carryFor(c) });
  const n = sh.pts.findIndex(p => p.t >= sh.landT), a = sh.pts[n - 2], b = sh.pts[n];
  const drawn = Math.atan2(a.y - b.y, Math.hypot(b.x - a.x, b.z - a.z)) * 180 / Math.PI;
  check(`${c.name} landing angle shown minus the drawn flight, deg`, sh.landAngle - drawn, -0.6, 0.6);
}
// A trajectory option named for a high flight peaks higher than the stock shot with every kind of club.
for (const [club, terrain] of [['D', 'tee'], ['4i', 'fairway'], ['7i', 'fairway'], ['PW', 'fairway'], ['LW', 'fairway']]) {
  const c = clubById(club), s = { club, terrain, slope: 'flat', sev: 1, player: 'tour', shape: 'straight', swing: 'full', carry: carryFor(c) };
  check(`${c.name} high option peak height over stock, ft`, (playShot({ ...s, traj: 'high' }).apex - playShot({ ...s, traj: 'normal' }).apex) / 0.3048, 2, 25);
}
if (fails) { console.log(`${fails} check(s) failed`); process.exit(1); } else console.log('all checks passed');
