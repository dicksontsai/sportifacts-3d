// Summarise an audit file: node dev/report.mjs <audit.jsonl> [brief|pos] [club terrain]
import fs from 'fs';
const [,, f, mode = 'brief', ...sel] = process.argv;
const L = fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const id = s => `${s.club} ${s.terrain}${s.slope !== 'flat' ? ' ' + s.slope + s.sev : ''}${s.traj && s.traj !== 'normal' ? ' ' + s.traj : ''}${s.puttFt ? ' ' + s.puttFt + 'ft' : ''}`;
for (const r of L) {
  if (sel.length && !sel.every(x => id(r.setup).split(' ').includes(x))) continue;
  if (r.error) { console.log(id(r.setup), 'ERR', r.error); continue; }
  const m = r.marks, a = m.P1, i = m.P7, sk = k => (m[k] ? m[k].headPos : [0, 0, 0]);
  const dH = (k) => m[k] ? Math.round(100 * Math.hypot(sk(k)[0] - sk('P1')[0], sk(k)[1] - sk('P1')[1], sk(k)[2] - sk('P1')[2])) : '-';
  if (mode === 'brief') console.log(id(r.setup).padEnd(22), 'dz', r.dz, 'lam', r.lamA, r.lamI, 'side', r.sideA, r.sideI, 'tau', r.tau, 'lift', r.liftI, 'tauK', r.tauKI, 'kd', r.kneeDrop, 'P1 hands y', a.hands[1], 'club', a.head.map((x, k) => (x - r.HTa[k]).toFixed(2)).join(','), 'P7 club', i.head.map((x, k) => (x - r.HTi[k]).toFixed(2)).join(','), 'gap', r.maxGap, '@', r.maxGapT, 'minY', r.minHeadY, '@', r.minHeadT, 'mph', r.animSpeed, 'headMove top/imp', dH('P4') + '/' + dH('P7'), 'elL P1/P4/P7', a.elbowL + '/' + (m.P4 || m.top || {}).elbowL + '/' + i.elbowL, 'elR', a.elbowR + '/' + i.elbowR, 'knees P1', a.kneeL + '/' + a.kneeR, 'P7', i.kneeL + '/' + i.kneeR);
  else { console.log(id(r.setup), 'dz', r.dz, 'plane', r.planeDeg); for (const [k, x] of Object.entries(m)) console.log('  ', k.padEnd(4), 'hands', x.hands.join(','), 'club', x.head.join(','), 'skull', x.headPos.join(','), 'pelvis', x.pelvis.join(','), 'elL', x.elbowL, 'elR', x.elbowR, 'kn', x.kneeL + '/' + x.kneeR, 'leg', x.legL + '/' + x.legR, 'gap', x.gapL + '/' + x.gapR); }
}
