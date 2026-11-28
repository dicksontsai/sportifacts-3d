// Flag setups whose audit numbers fall outside what a real swing looks like.
// usage: node dev/outliers.mjs <audit.jsonl> [more.jsonl ...]
import fs from 'fs';
const id = s => `${s.club} ${s.terrain}${s.slope !== 'flat' ? ' ' + s.slope + s.sev : ''}${s.traj && s.traj !== 'normal' ? ' ' + s.traj : ''}${s.puttFt ? ' ' + s.puttFt + 'ft' : ''}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const count = {}; let n = 0, bad = 0;
for (const f of process.argv.slice(2)) for (const line of fs.readFileSync(f, 'utf8').trim().split('\n')) {
  const r = JSON.parse(line), why = []; n++;
  if (r.error) why.push('ERROR ' + r.error);
  else {
    const m = r.marks, a = m.P1, i = m.P7, top = m.P4 || m.top, putt = r.setup.club === 'P';
    const flag = (k, v) => { why.push(k + ' ' + v); };
    if (dist(a.head, r.HTa) > 0.006) flag('address club off ball', dist(a.head, r.HTa).toFixed(3));
    if (dist(i.head, r.HTi) > 0.006) flag('impact club off ball', dist(i.head, r.HTi).toFixed(3));
    if (r.maxGap > 0.012) flag('hand off grip', r.maxGap + ' @' + r.maxGapT);
    if (!putt) {
      if (a.elbowL > 28) flag('lead elbow bent at address', a.elbowL);
      if (top && top.elbowL > 28) flag('lead elbow bent at top', top.elbowL);
      if (i.elbowL > 20) flag('lead elbow bent at impact', i.elbowL);
      if (r.tau < 18 || r.tau > 52) flag('spine bend', r.tau);
      if (r.liftI < -0.05) flag('impact squat', r.liftI);
      const hm = dist(i.headPos, a.headPos); if (hm > 0.085) flag('head moves by impact', hm.toFixed(3));
      const hs = dist(top.headPos, a.headPos); if (hs > 0.06) flag('head sways to top', hs.toFixed(3));
    }
    if (r.reachA != null && !putt && r.reachA < 0.64) flag('arms cramped at address', r.reachA);
    for (const [k, x] of Object.entries(m)) { if (x.legL > 1.035 || x.legR > 1.035) flag('leg over-stretched ' + k, x.legL + '/' + x.legR); }
    if (r.minHeadY < -0.035 && !/bunker|divot/.test(r.setup.terrain)) flag('club digs', r.minHeadY + ' @' + r.minHeadT);
  }
  if (why.length) { bad++; console.log(id(r.setup).padEnd(26), why.join('; ')); for (const w of why) { const k = w.replace(/ [-\d.@/ ]+$/, ''); count[k] = (count[k] || 0) + 1; } }
}
console.log(`\n${bad} of ${n} setups flagged`); for (const [k, v] of Object.entries(count).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(5), k);
