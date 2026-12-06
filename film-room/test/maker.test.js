// The lesson maker's own rules, without a browser: any starter board written
// out in full draws the same picture, a new lesson starts with players on the
// field, a lesson survives being turned into a code and back, and the edits
// (a player leaving, a new line-up, a new tag, a smaller pitch) leave the
// board whole.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const store = new Map();
const parts = ['00-util.js', '10-fields.js', '20-board.js', '40-body.js', '60-data.js', '84-made.js'];
const code = parts.map(f => readFileSync(join(root, 'src', f), 'utf8')).join('\n') +
  '\n;({ FIELDS, fieldFor, buildBoard, SPORTS, SPORT, linesFor, canMake, explicitBoard, madeClean, madeAll, saveMade, removeMade, lessonCode, readLessonCode, dropPlayer, setTeam, teamPresets, seedBoard, scaleBoard, renamePlayer, MADE_MAX, readFile, bookCode, booksFor, bookOf, bookPlays, saveBook, removeBook, moveMade, formatText })';
const noop = () => null;
const E = vm.runInNewContext(code, {
  document: { querySelector: noop, querySelectorAll: () => [], createElementNS: () => ({ setAttribute: noop }) },
  matchMedia: () => ({ matches: false }), window: {}, console,
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { store.set(k, String(v)); } },
}, { filename: 'film-room-maker.js' });
const plain = v => JSON.parse(JSON.stringify(v));
const near = (a, b, eps = 0.02) => Math.abs(a - b) <= eps;
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? near(a, b, 0.05)
  : a && b && typeof a === 'object' && typeof b === 'object' ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])) : a === b;

// 1. every starter board, written out in full, is the same board
const content = loadContent();
let boards = 0;
for (const [sport, C] of Object.entries(content)) {
  if (!E.canMake(sport)) continue;
  const seen = new Set();
  for (const list of Object.values(C.topics)) for (const t of list || []) {
    const spec = t.lesson && t.lesson.board;
    if (!spec || spec.visual === 'body' || seen.has(t.id)) continue;
    seen.add(t.id); boards++;
    const at = `${sport}/${t.id}`, level = E.SPORT[sport].levels[Array.isArray(t.levels) ? t.levels[0] : 0], lines = E.linesFor(level);
    const full = E.explicitBoard(spec, sport, lines);
    const a = E.buildBoard({ ...spec, lines: spec.lines || lines }, sport), b = E.buildBoard({ ...full, lines: spec.lines || lines }, sport);
    assert.equal(b.players.length, a.players.length, `${at}: the same players`);
    a.players.forEach((p, i) => { const q = b.players[i]; assert.ok(q.id === p.id && q.team === p.team && q.label === p.label && near(q.x, p.x) && near(q.y, p.y), `${at}: ${p.id} stands where they stood`); });
    assert.deepEqual(plain(b.ball && (b.ball.holder ? b.ball : null)), plain(a.ball && (a.ball.holder ? a.ball : null)), `${at}: the same player starts with the ball`);
    if (a.ball && !a.ball.holder) assert.ok(near(a.ball.x, b.ball.x) && near(a.ball.y, b.ball.y), `${at}: the ball starts in the same place`);
    assert.equal(b.steps.length, a.steps.length, `${at}: the same steps`);
    a.steps.forEach((s, i) => {
      const u = b.steps[i];
      assert.ok(u.caption === s.caption && u.dur === s.dur && u.moves.length === s.moves.length, `${at}: step ${i + 1} reads the same`);
      s.moves.forEach((m, j) => { const n = u.moves[j]; assert.ok(n.id === m.id && n.kind === m.kind && n.path.length === m.path.length && m.path.every((pt, k) => near(pt[0], n.path[k][0], 0.05) && near(pt[1], n.path[k][1], 0.05)), `${at}: step ${i + 1}, ${m.id} goes the same way`); });
      assert.equal(!!u.ball, !!s.ball, `${at}: step ${i + 1} moves the ball or does not`);
      if (s.ball) assert.ok(u.ball.to === s.ball.to && u.ball.at === s.ball.at, `${at}: step ${i + 1}, the ball goes to the same player`);
    });
    assert.ok(b.zones.length === a.zones.length && b.notes.length === a.notes.length, `${at}: the same zones and labels`);
    assert.ok(near(a.view[0], b.view[0], 0.05) && near(a.view[1], b.view[1], 0.05) && near(a.xr[0], b.xr[0], 0.05) && near(a.xr[1], b.xr[1], 0.05), `${at}: the same picture`);
    // (a runner stopped where two dots touch can settle a hundredth of a unit further when it is worked out again from rounded numbers)
    assert.ok(same(plain(E.explicitBoard(full, sport, lines)), plain(full)), `${at}: written out twice, it does not change`);
  }
}
assert.ok(boards > 100, `checked ${boards} starter boards`);

// 2. a new lesson starts with something to move, at every level of every sport the maker offers
const makeable = E.SPORTS.filter(s => E.canMake(s.key));
assert.deepEqual(plain(makeable.map(s => s.key).sort()), ['baseball', 'basketball', 'cricket', 'football', 'handball', 'hockey', 'lacrosse', 'rugby', 'soccer', 'ultimate', 'volleyball']);
assert.ok(!E.canMake('track') && !E.canMake('golf') && !E.canMake('c_cricket'), 'no maker for a sport that is not on the hub');
for (const sp of makeable) for (const level of (content[sp.key].levels || sp.levels)) {
  const seed = E.seedBoard(sp.key, level), b = E.buildBoard({ ...seed, lines: E.linesFor(level) }, sp.key);
  assert.ok(seed.players.length > 0 && b.players.length === seed.players.length, `${sp.key} at ${level}: players on the field`);
  assert.ok(new Set(seed.players.map(p => p.id)).size === seed.players.length, `${sp.key} at ${level}: no two players share a tag`);
  b.players.forEach((p, i) => assert.ok(near(p.x, seed.players[i].x) && near(p.y, seed.players[i].y), `${sp.key} at ${level}: ${p.id} starts on the field`));
}
assert.equal(E.seedBoard('soccer', 'Pro').players.filter(p => p.team === 'a').map(p => p.id).includes('ST'), true, 'soccer starts in its usual shape');

// 3. a lesson as a code, and back
const lesson = E.madeClean({ sport: 'soccer', level: 'College', title: '  My   overlap ', desc: 'One line', text: 'The [[LB]] goes round.', board: { a: '442', b: '433', ball: { holder: 'LM' },
  steps: [{ caption: 'Round the outside', moves: [{ id: 'LB', path: [[4, 50], [5, 70]], kind: 'run' }], ball: { to: 'LB', at: 0.5 } }], notes: [{ x: 10, y: 60, text: 'Space', step: 1 }] } });
assert.ok(lesson && lesson.title === 'My overlap' && lesson.board.players.length === 22 && lesson.board.steps[0].moves[0].path.length === 2 && !lesson.board.a);
const back = E.readLessonCode('Try this one: ' + E.lessonCode(lesson) + ' thanks');
assert.ok(back && back.id !== lesson.id, 'a lesson from a code is a new lesson');
assert.deepEqual(plain({ ...back, id: 0, at: 0 }), plain({ ...lesson, id: 0, at: 0 }), 'and otherwise the same one');
for (const bad of ['', 'hello', '{"kind":"other"}', '{"kind":"filmroom-lesson","sport":"track","board":{}}', '{"kind":"filmroom-lesson","sport":"soccer","board":{}}', '{broken'])
  assert.equal(E.readLessonCode(bad), null, `not a lesson: ${bad.slice(0, 30)}`);
const odd = E.madeClean({ sport: 'soccer', level: 'Nowhere', title: 7, text: 'x'.repeat(9000), board: { players: [{ id: 'A', x: 1e9, y: 'north', team: 'z' }, { id: '<b>', x: 3, y: 4 }], steps: 'none', zones: [{ w: 5 }] } });
assert.ok(odd.level === 'Pro' && odd.title === '' && odd.text.length === 4000 && odd.board.players.length === 2 && odd.board.players[0].team === 'a' && odd.board.steps.length === 0, 'an odd lesson is put right, not trusted');

// 3b. when in its step a move starts and ends: kept as written, put right when it is odd, and the same after an export
{ const m = E.madeClean({ sport: 'soccer', level: 'Pro', title: 'Timing', board: { a: '433', b: '433',
    steps: [{ caption: 'Three runs', dur: 2, moves: [{ id: 'ST', path: [[30, 70]], delay: 0.2, end: 0.7 }, { id: 'LW', path: [[12, 70]], delay: 0.5, end: 0.1 }, { id: 'RW', path: [[55, 70]] }] }] } });
  const mv = Object.fromEntries(m.board.steps[0].moves.map(x => [x.id, x]));
  assert.ok(mv.ST.delay === 0.2 && mv.ST.end === 0.7, 'a move keeps the part of the step it was given');
  assert.ok(mv.LW.delay === 0.5 && near(mv.LW.end, 0.65), 'a move that would end before it starts is given a moment to happen in');
  assert.ok(mv.RW.delay === undefined && mv.RW.end === undefined, 'a move that takes the whole step says nothing about timing');
  const drawn = E.buildBoard(m.board, 'soccer').steps[0].moves;
  assert.ok(drawn.every(x => x.end > x.delay && x.end <= 1 && x.delay >= 0), 'every drawn move has a start and an end inside its step');
  const again = E.readLessonCode(E.lessonCode(m));
  assert.deepEqual(plain(again.board.steps), plain(m.board.steps), 'timing survives an export'); }

// 4. the edits leave the board whole
{ const m = plain(lesson), b = m.board;
  E.dropPlayer(b, 'LB');
  assert.ok(!b.players.some(p => p.id === 'LB') && !b.steps[0].moves.length && !b.steps[0].ball, 'a player who leaves takes their move and their pass along');
  E.dropPlayer(b, 'LM');
  assert.ok(b.ball && b.ball.holder === undefined && typeof b.ball.x === 'number', 'the ball stays where its holder stood'); }
{ const m = plain(lesson), b = m.board;
  assert.ok(E.teamPresets(b, 'soccer', 'b').includes('352'));
  E.setTeam(b, 'soccer', 'a', '433');
  assert.ok(b.players.filter(p => p.team === 'a').length === 11 && b.players.some(p => p.id === 'ST') && !b.players.some(p => p.id === 'LM'), 'a new line-up replaces the old one');
  assert.ok(b.steps[0].moves.some(mv => mv.id === 'LB'), 'and a player in both keeps their move');
  E.setTeam(b, 'soccer', 'b', null);
  assert.equal(b.players.filter(p => p.team === 'b').length, 0, 'a side can be cleared'); }
{ const m = plain(lesson);
  assert.ok(E.renamePlayer(m, 'LB', 'Sam') && m.text === 'The [[Sam]] goes round.' && m.board.steps[0].moves[0].id === 'Sam' && m.board.steps[0].ball.to === 'Sam', 'a new tag is followed everywhere');
  assert.equal(E.renamePlayer(m, 'Sam', 'GK'), false, 'two players cannot share a tag'); }
{ const m = plain(lesson), b = m.board, was = b.players.find(p => p.id === 'GK').y;
  b.pitch = '7v7'; E.scaleBoard(b, 36 / 68, 55 / 105);
  const drawn = E.buildBoard(b, 'soccer');
  assert.ok(near(b.players.find(p => p.id === 'GK').y, was * 55 / 105) && drawn.players.every(p => p.x >= -3 && p.x <= 39 && p.y >= -3 && p.y <= 58), 'a smaller pitch brings everyone with it'); }

// 5. kept in the browser: in the order they were made, one copy of each, and no more than the list holds
store.clear();
for (let i = 0; i < E.MADE_MAX + 5; i++) assert.equal(E.saveMade({ ...plain(lesson), id: 'made' + String(i).padStart(3, '0'), title: 'Lesson ' + i }), i < E.MADE_MAX, 'a full list takes no more, and says so');
assert.equal(E.madeAll().length, E.MADE_MAX);
assert.equal(E.madeAll()[0].title, 'Lesson 0');
E.saveMade({ ...plain(lesson), id: 'made020', title: 'Changed' });
assert.ok(E.madeAll().length === E.MADE_MAX && E.madeAll()[20].title === 'Changed' && E.madeAll().filter(x => x.id === 'made020').length === 1, 'a play saved again keeps its place');
E.removeMade('made020');
assert.ok(!E.madeAll().some(x => x.id === 'made020'));
store.set('filmroom.made', '{"not":"a list"}');
assert.equal(E.madeAll().length, 0, 'a damaged list reads as empty');

// 6. playbooks: every sport starts with one, plays keep their order in theirs, and a playbook that goes leaves its plays behind
store.clear();
assert.deepEqual(plain(E.booksFor('soccer')), [{ id: '', sport: 'soccer', name: 'My playbook' }]);
const bk = E.saveBook('soccer', null, '  Set   pieces ');
assert.ok(bk && E.booksFor('soccer').length === 2 && E.booksFor('soccer')[1].name === 'Set pieces' && E.booksFor('rugby').length === 1, 'a new playbook belongs to its sport');
assert.equal(E.saveBook('soccer', null, '   '), null, 'a playbook needs a name');
assert.ok(E.saveBook('soccer', '', 'First team') === '' && E.booksFor('soccer')[0].name === 'First team' && E.booksFor('soccer').length === 2, 'the first playbook can be renamed');
['a1', 'a2', 'a3'].forEach((id, i) => E.saveMade({ ...plain(lesson), id: 'play' + id, title: 'P' + i, book: i === 1 ? '' : bk }));
assert.deepEqual(plain(E.bookPlays('soccer', bk).map(m => m.title)), ['P0', 'P2']);
assert.ok(E.moveMade('playa3', -1) && E.bookPlays('soccer', bk).map(m => m.title).join() === 'P2,P0' && E.bookPlays('soccer', '').map(m => m.title).join() === 'P1', 'a play moves among the plays of its own playbook');
assert.equal(E.moveMade('playa3', -1), false, 'the first play cannot move up');
assert.equal(E.bookOf({ sport: 'soccer', book: 'gone' }), '', 'a play whose playbook is gone is in the first one');
E.removeBook('soccer', bk);
assert.ok(E.booksFor('soccer').length === 1 && E.bookPlays('soccer', '').length === 3, 'removing a playbook keeps its plays');

// 7. files: one play, a playbook, a bare list, text around them, and things that are not plays
{ const one = E.readFile('```json\n' + E.lessonCode(lesson) + '\n```');
  assert.ok(one && one.name === '' && one.plays.length === 1 && one.plays[0].title === 'My overlap');
  assert.ok(/"kind":"filmroom-play"/.test(E.lessonCode(lesson)));
  assert.ok(E.readLessonCode(E.lessonCode(lesson).replace('filmroom-play', 'filmroom-lesson')), 'a file from before the playbook still opens');
  const book = E.readFile('Here: ' + E.bookCode('soccer', 'Saturday', [lesson, { ...lesson, title: 'Second' }]) + ' enjoy');
  assert.ok(book && book.name === 'Saturday' && book.plays.map(m => m.title).join() === 'My overlap,Second' && book.plays.every(m => m.sport === 'soccer' && m.book === '' && m.id !== lesson.id));
  // as an assistant might write it: no kind on the plays, the sport only on the playbook, line-ups by name, a play that is not one
  const hand = E.readFile(JSON.stringify({ kind: 'filmroom-playbook', sport: 'basketball', name: 'Late game', plays: [
    { title: 'Elbow', board: { a: 'horns', b: 'man', ball: { holder: '1' }, steps: [{ caption: 'Cut', moves: [{ id: '1', path: [[6, 22], [2, 8]], kind: 'cut' }, { id: 'nobody', path: [[0, 0]] }] }] } },
    { title: 'Empty' }, 7, { title: 'No players', board: {} }] }));
  assert.ok(hand && hand.plays.length === 1 && hand.plays[0].sport === 'basketball' && hand.plays[0].board.players.length === 10 && hand.plays[0].board.steps[0].moves.length === 1, 'a hand-written playbook is read, and what is not a play is left out');
  const bare = E.readFile(JSON.stringify([{ sport: 'soccer', title: 'A', board: { a: '433' } }, { sport: 'soccer', title: 'B', board: { a: '442' } }]));
  assert.ok(bare && bare.name === '' && bare.plays.length === 2, 'a bare list of plays is read');
  for (const bad of ['', 'no', '{"kind":"filmroom-playbook","sport":"soccer","plays":[]}', '{"kind":"other","board":{"a":"433"},"sport":"soccer"}', '[1,2,3]']) assert.equal(E.readFile(bad), null, `not a file of plays: ${bad.slice(0, 40)}`); }

// 8. the file format is described for every sport, with its coordinates, its line-ups and a real example that opens
for (const sp of makeable) {
  const ex = E.lessonCode(E.madeClean({ sport: sp.key, title: 'Example', board: E.seedBoard(sp.key, sp.levels[sp.levels.length - 1]) }));
  const text = E.formatText(sp.key, ex);
  assert.ok(text.includes(`"sport":"${sp.key}"`) && /filmroom-playbook/.test(text) && /Coordinates \(/.test(text) && /Team a line-ups:/.test(text) && text.length < 20000, `${sp.key}: the format is described`);
  for (const k of ['"players"', '"steps"', '"moves"', '"path"', '"ball"', '"zones"', '"notes"', '"delay"']) assert.ok(text.includes(k), `${sp.key}: the format names ${k}`);
  assert.ok(E.readLessonCode(text.slice(text.indexOf('An example'))), `${sp.key}: the example in the format opens`);
}

// 9. a play holds up to 20 steps: a longer file is cut there, and the format says so
{ const long = E.madeClean({ sport: 'basketball', title: 'Long', board: { a: 'five_out', b: 'man', ball: { holder: '1' }, steps: Array.from({ length: 26 }, (_, i) => ({ caption: `Step ${i + 1}`, moves: [{ id: '1', path: [[i % 2 ? 6 : -6, 20]] }] })) } });
  assert.equal(long.board.steps.length, 20, 'twenty steps are kept');
  assert.equal(E.readLessonCode(E.lessonCode(long)).board.steps.length, 20, 'and they survive an export');
  assert.ok(/"steps": 1 to 20,/.test(E.formatText('basketball', '')), 'the format gives the limit'); }

console.log(`film room maker: ${boards} starter boards survive being written out in full; ${makeable.length} sports start with players on the field`);
