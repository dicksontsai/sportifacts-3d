// Checks the golf model against the real-world anchors it was calibrated to.
// Run: npm test
import { expected, odds, baseLaunch, layout, idealAim, reference } from '../sims/golf/physics.js';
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
check('Driver fairways %', odds({ club: 'D', terrain: 'tee', slope: 'flat', sev: 1, player: 'tour' }, 300).fairway, 50, 72);
check('7i proximity ft', odds({ club: '7i', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour' }, 300).avgProx / 0.3048, 18, 36);
check('Uphill 7i carry loss yd', (expected({ club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour' }).carry - expected({ club: '7i', terrain: 'fairway', slope: 'up', sev: 2, player: 'tour' }).carry) / YD, 4, 25);
check('Deep rough flyer %', odds({ club: '7i', terrain: 'rough', slope: 'flat', sev: 1, player: 'tour' }, 300).flyer, 10, 40);
check('Bunker proximity ft', odds({ club: 'SW', terrain: 'gsbunker', slope: 'flat', sev: 1, player: 'tour' }, 300).avgProx / 0.3048, 5, 16);
// Half swing, pitch, chip. Anchors: a 9-to-3 wedge carries about 70% of full (clock system, SOURCES [5]); a 30 yd pitch
// finishes about 10 ft away and a 15 yd chip about 6-7 ft on Tour, with a few percent holed; an 8-iron chip
// flies about a fifth of the way (rule of 12, SOURCES [6]) and a sand wedge chip about half.
{
  const s = o => ({ club: 'SW', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour', ...o });
  check('Half SW carry, % of full', 100 * expected(s({ swing: 'half' })).carry / expected(s({})).carry, 65, 75);
  check('Half PW proximity ft', odds(s({ club: 'PW', swing: 'half' }), 600).avgProx / 0.3048, 12, 24);
  const pe = expected(s({ swing: 'pitch' })); check('SW pitch carry yd', pe.carry / YD, 28, 32);
  check('SW pitch proximity ft', odds(s({ swing: 'pitch' }), 1500).avgProx / 0.3048, 7, 13);
  for (const [club, lo, hi] of [['8i', 15, 25], ['SW', 44, 56]]) { const e = expected(s({ club, swing: 'chip' })); check(`${club} chip total yd`, e.total / YD, 14, 16); check(`${club} chip carry, % of total`, 100 * e.carry / e.total, lo, hi); }
  const co = odds(s({ club: 'PW', swing: 'chip' }), 1500); check('PW chip proximity ft', co.avgProx / 0.3048, 4.5, 8); check('PW chip holed %', co.holed, 1.5, 8);
  check('Rough chip is harder (ft)', odds(s({ terrain: 'rough', swing: 'chip' }), 1500).avgProx / 0.3048 - odds(s({ swing: 'chip' }), 1500).avgProx / 0.3048, 0.5, 5);
  const up = expected(s({ swing: 'chip', slope: 'up', sev: 3 })); check('Uphill chip still reaches the hole (yd)', up.total / YD, 14, 16);
  check('Part swing ignored where it cannot be played (driver carry yd)', expected(s({ club: 'D', terrain: 'tee', swing: 'chip' })).carry / YD, 272, 278);
}
// the pin sits where a clean strike from the lie finishes, so a slope or a poor lie is harder but never hopeless
{
  const s = o => { const q = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 3, player: 'tour', carry: 140, ...o }; return { ...q, aim: idealAim(q) }; };
  const flat = layout(s({})).pin / YD;
  check('Uphill 7i pin is shorter (yd)', flat - layout(s({ slope: 'up' })).pin / YD, 10, 32);
  check('Downhill 7i pin is longer with the run (yd)', layout(s({ slope: 'down' })).pin / YD - flat, 5, 30);
  check('Uphill fairway bunker 7i on the green %', odds(s({ terrain: 'fwbunker', slope: 'up' }), 400).green, 55, 88);
  check('Downhill 7i on the green %', odds(s({ slope: 'down' }), 400).green, 35, 80);
  check('Flat 7i beats the uphill bunker (points)', odds(s({}), 400).green - odds(s({ terrain: 'fwbunker', slope: 'up' }), 400).green, 3, 35);
  const low = expected(s({ club: '4i', traj: 'low', carry: undefined })); check('Low 4i runner roll yd', (low.total - low.carry) / YD, 20, 60);
}
// lies rank the way they play: the first cut costs a little, deep rough costs a lot
{
  const o = t => odds({ club: '8i', terrain: t, slope: 'flat', sev: 1, player: 'tour' }, 1200, 9), fw = o('fairway'), fc = o('firstcut'), rg = o('rough');
  check('First cut proximity vs fairway (x)', fc.avgProx / fw.avgProx, 1.03, 1.35);
  check('Deep rough proximity vs fairway (x)', rg.avgProx / fw.avgProx, 1.35, 2);
  check('First cut greens hit sit between fairway and rough (points above rough)', fc.green - rg.green, 4, fw.green - rg.green - 2);
}
// approach proximity against the tour averages [7]: 24 ft 4 in from 125-150 yd and 34 ft 9 in from 175-200 yd over every lie
// (so the fairway sits a little under), 36 ft 0 in and 52 ft 3 in from the rough
{
  const o = (club, terrain) => odds({ club, terrain, slope: 'flat', sev: 1, player: 'tour' }, 1500, 11), ft = (...os) => os.reduce((a, x) => a + x.avgProx, 0) / os.length / 0.3048;
  check('Fairway proximity 125-150 yd ft', ft(o('PW', 'fairway'), o('9i', 'fairway')), 16, 24.3);
  check('Fairway proximity 175-200 yd ft', ft(o('6i', 'fairway')), 23, 34.7);
  check('Rough proximity 125-150 yd ft', ft(o('PW', 'rough'), o('9i', 'rough')), 29, 41);
  check('Rough proximity 175-200 yd ft', ft(o('6i', 'rough')), 45, 60);
  const s7 = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour' }, far = Math.min(...odds(s7, 1500, 11).dots.map(d => d.x)) / YD;
  check('A heavy 7i off the fairway still gets most of the way (shortest of 1,500, yd)', far, 110, 165);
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
if (fails) { console.log(`${fails} check(s) failed`); process.exit(1); } else console.log('all checks passed');
