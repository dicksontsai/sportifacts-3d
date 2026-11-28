// Checks the golf model against the real-world anchors it was calibrated to.
// Run: npm test
import { expected, odds } from '../sims/golf/physics.js';
const YD = 0.9144; let fails = 0;
const check = (name, v, lo, hi) => { const ok = v >= lo && v <= hi; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${v.toFixed(1)} (want ${lo}-${hi})`); };
const T = { tour: 'tour' };
// TrackMan Tour carries
for (const [club, carry] of [['D', 275], ['7i', 172], ['PW', 136]]) check(`${club} carry yd`, expected({ club, terrain: club === 'D' ? 'tee' : 'fairway', slope: 'flat', sev: 1, player: 'tour' }).carry / YD, carry - 3, carry + 3);
const d = expected({ club: 'D', terrain: 'tee', slope: 'flat', sev: 1, player: 'tour' }); check('Driver roll yd', (d.total - d.carry) / YD, 12, 30);
check('Driver fairways %', odds({ club: 'D', terrain: 'tee', slope: 'flat', sev: 1, player: 'tour' }, 300).fairway, 50, 72);
check('7i proximity ft', odds({ club: '7i', terrain: 'fairway', slope: 'flat', sev: 1, player: 'tour' }, 300).avgProx / 0.3048, 18, 36);
check('Uphill 7i carry loss yd', (expected({ club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, player: 'tour' }).carry - expected({ club: '7i', terrain: 'fairway', slope: 'up', sev: 2, player: 'tour' }).carry) / YD, 4, 25);
check('Deep rough flyer %', odds({ club: '7i', terrain: 'rough', slope: 'flat', sev: 1, player: 'tour' }, 300).flyer, 10, 40);
for (const [ft, lo, hi] of [[5, 65, 88], [10, 30, 55], [20, 8, 25]]) check(`${ft} ft putts made %`, odds({ club: 'P', terrain: 'green', slope: 'flat', sev: 1, player: 'tour', puttFt: ft }, 250).made, lo, hi);
check('Bunker proximity ft', odds({ club: 'SW', terrain: 'gsbunker', slope: 'flat', sev: 1, player: 'tour' }, 300).avgProx / 0.3048, 5, 16);
if (fails) { console.log(`${fails} check(s) failed`); process.exit(1); } else console.log('all checks passed');
