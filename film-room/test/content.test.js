// Every starter lesson and its diagram, checked the way a coach would glance
// at it (dev/board-check.mjs). Errors fail. A warning fails unless it is
// listed in known-warnings.json with the reason it is accepted.
//   node film-room/test/content.test.js [--all]   (--all prints the notes too)
import { readFileSync } from 'node:fs';
import { checkAll } from '../dev/board-check.mjs';

const known = JSON.parse(readFileSync(new URL('./known-warnings.json', import.meta.url), 'utf8'));
const { rows, lists, shape } = checkAll();
const all = process.argv.includes('--all');
let errors = 0, warns = 0, notes = 0, accepted = 0;
const used = new Set();

for (const x of shape) { errors++; console.log(`FAIL ${x.sport}: ${x.msg}`); }
for (const l of lists) { errors++; console.log(`FAIL ${l.sport}/${l.list}: level ${l.level} shows ${l.n} topics (3 or 4 wanted)`); }
for (const r of rows) for (const f of r.findings) {
  const key = `${r.sport}/${r.list}/${r.id}`, where = `${key}: ${f.msg}`;
  if (f.level === 'error') { errors++; console.log('FAIL ' + where); }
  else if (f.level === 'warn') {
    const ok = known.find(k => k.topic === key && k.code === f.code);
    if (ok) { accepted++; used.add(ok); } else { warns++; console.log('WARN ' + where); }
  } else { notes++; if (all) console.log('note ' + where); }
}
for (const k of known) if (!used.has(k)) { warns++; console.log(`WARN known-warnings.json lists ${k.topic} (${k.code}), which no longer happens: remove it`); }

const boards = rows.filter(r => !r.findings.some(f => f.code === 'no_board')).length;
console.log(`film room content: ${rows.length} presets, ${boards} diagrams, ${errors} errors, ${warns} new warnings, ${accepted} accepted, ${notes} notes`);
if (errors || warns) process.exit(1);
