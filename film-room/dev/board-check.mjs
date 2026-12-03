// Checks a lesson's diagram the way a coach would glance at it: is everyone
// who is named on the board, is anyone off the field or standing on a
// team-mate, are there too many players, is the formation legal.
//
// Used by test/content.test.js on every starter lesson, and by
// dev/check-file.mjs on any board JSON (for example a Claude answer).
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// The page is one classic script, so the pure parts (no drawing) are run in a
// sandbox with just enough of a browser for their top-level lines.
export function loadEngine() {
  const parts = ['00-util.js', '10-fields.js', '20-board.js', '40-body.js', '60-data.js', '70-prompt.js'];
  const code = parts.map(f => readFileSync(join(root, 'src', f), 'utf8')).join('\n') +
    '\n;({ FIELDS, fieldFor, KINDS, buildBoard, buildBody, BODY_PRESETS, SPORTS, SPORT, KNOW, LINES, linesFor, instructions, splitAnswer, parseBlock })';
  const noop = () => null;
  const sandbox = {
    document: { querySelector: noop, querySelectorAll: () => [], createElementNS: () => ({ setAttribute: noop }) },
    matchMedia: () => ({ matches: false }), localStorage: { getItem: noop, setItem: noop }, window: {}, console,
  };
  return vm.runInNewContext(code, sandbox, { filename: 'film-room-engine.js' });
}

// The most players one side may have on the field.
export const MAX_SIDE = {
  football: { a: 11, b: 11 }, soccer: { a: 11, b: 11 }, basketball: { a: 5, b: 5 }, baseball: { a: 4, b: 9 },
  hockey: { a: 6, b: 6 }, volleyball: { a: 6, b: 6 }, tennis: { a: 2, b: 2 }, rugby: { a: 15, b: 15 },
};
// The playing surface from side to side, where the board also shows the benches or the touchline.
const SURFACE_X = { football: [0, 53.34], soccer: [0, 68], hockey: [0, 85], rugby: [0, 70] };
// Field units to metres, for running speeds.
const METRES = { yards: 0.9144, feet: 0.3048, meters: 1 };
const FB_LINEMEN = new Set(['LT', 'LG', 'C', 'RG', 'RT']);

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);

// Where every player stands at the start of each step, and after the last one.
export function standings(b) {
  const at = [Object.fromEntries(b.players.map(p => [p.id, [p.x, p.y]]))];
  b.steps.forEach(st => {
    const next = { ...at[at.length - 1] };
    st.moves.forEach(m => { next[m.id] = m.path[m.path.length - 1]; });
    at.push(next);
  });
  return at;
}

export function checkFieldBoard(sport, spec, eng, text = '') {
  const out = [];
  const say = (level, code, msg) => out.push({ level, code, msg });
  const F = eng.fieldFor ? eng.fieldFor(sport, spec) : eng.FIELDS[sport];
  if (!F) { say('error', 'no_field', `no field for ${sport}`); return out; }
  const b = eng.buildBoard(spec, sport);
  if (!b.players.length) { say('error', 'empty', 'the board has no players'); return out; }
  const ids = new Set(b.players.map(p => p.id));
  const R = F.track ? F.r : (b.r || F.r);   // golf sizes its dots to the view; a whole-track picture draws lanes closer than a dot
  const byId = Object.fromEntries(b.players.map(p => [p.id, p]));

  // ----- who is on the board
  for (const team of ['a', 'b']) {
    // a substitute waiting at the bench or the touchline is on the board but not on the field
    const sx = SURFACE_X[sport], onField = p => !sx || (p.x >= sx[0] && p.x <= sx[1]);
    const n = b.players.filter(p => p.team === team && onField(p)).length, max = MAX_SIDE[sport]?.[team];
    if (max && n > max) say('error', 'too_many', `${n} players on side ${team} (${F.teamName[team]}), at most ${max}`);
  }
  for (const m of text.matchAll(/\[\[([^\]]+)\]\]/g))
    if (!ids.has(m[1])) say('error', 'text_ref', `the text points at [[${m[1]}]], who is not on the board`);
  (spec.focus || []).forEach(id => { if (!ids.has(String(id))) say('warn', 'focus_ref', `focus names ${id}, who is not on the board`); });
  if (spec.ball && spec.ball.holder != null && !ids.has(String(spec.ball.holder)))
    say('error', 'ball_ref', `the ball starts with ${spec.ball.holder}, who is not on the board`);
  const labels = {};
  b.players.forEach(p => { if (p.team !== 'ref') (labels[p.team + ':' + p.id] ||= []).push(p.id); });

  // ----- off the field: the board builder silently pulls these back in
  const yTop = spec.full && F.full ? F.full.yMax : F.yLim[1];   // a whole-court board reaches the far baseline
  const inField = (x, y) => x >= F.x[0] + 0.6 * F.r - 0.02 && x <= F.x[1] - 0.6 * F.r + 0.02 && y >= F.yLim[0] - 0.02 && y <= yTop + 0.02;
  (spec.players || []).forEach(p => {
    if (!p || p.id == null || !byId[String(p.id)] || p.x == null || p.y == null) return;
    if (!F.track && !inField(Number(p.x), Number(p.y))) say('warn', 'off_field', `${p.id} is placed at (${p.x}, ${p.y}), outside the field`);
  });

  // ----- steps
  const steps = Array.isArray(spec.steps) ? spec.steps : [];
  if (!b.steps.length) say('error', 'no_steps', 'the board has no steps');
  if (steps.length > 6) say('warn', 'steps_cut', `${steps.length} steps, only the first 6 are shown`);
  steps.slice(0, 6).forEach((s, i) => {
    const n = i + 1;
    if (!s) return;
    if (!s.caption || !String(s.caption).trim()) say('error', 'no_caption', `step ${n} has no caption`);
    else if (String(s.caption).length > 90) say('warn', 'long_caption', `step ${n} caption is ${String(s.caption).length} characters (90 fit)`);
    (s.moves || []).forEach(m => {
      if (!m) return;
      if (!ids.has(String(m.id))) { say('error', 'move_ref', `step ${n} moves ${m.id}, who is not on the board`); return; }
      if (!Array.isArray(m.path) || !m.path.length) { say('error', 'move_path', `step ${n}: ${m.id} has no path`); return; }
      if (m.path.length > 6) say('warn', 'path_cut', `step ${n}: ${m.id} has ${m.path.length} path points, only 6 are used`);
      if (m.kind && !eng.KINDS.includes(m.kind)) say('warn', 'move_kind', `step ${n}: ${m.id} has unknown kind "${m.kind}", drawn as a route`);
      m.path.slice(0, 6).forEach(pt => {
        if (Array.isArray(pt) && !F.track && !inField(Number(pt[0]), Number(pt[1]))) say('warn', 'off_field', `step ${n}: ${m.id} is sent to (${pt[0]}, ${pt[1]}), outside the field`);
      });
    });
    const dup = (s.moves || []).map(m => m && String(m.id)).filter((id, k, a) => id && a.indexOf(id) !== k);
    if (dup.length) say('error', 'move_twice', `step ${n} moves ${[...new Set(dup)].join(', ')} twice; only the first is played`);
    if (s.ball && s.ball.to != null && !ids.has(String(s.ball.to))) say('error', 'ball_ref', `step ${n} sends the ball to ${s.ball.to}, who is not on the board`);
  });
  if (b.steps.length && b.steps.every(st => !st.moves.length && !st.ball)) say('warn', 'static', 'nothing moves in any step');
  else b.steps.forEach((st, i) => { if (i > 0 && !st.moves.length && !st.ball) say('info', 'still_step', `step ${i + 1} has no movement`); });

  // ----- standing on each other, at the start and after each step
  const at = standings(b);
  at.forEach((pos, k) => {
    const list = b.players.filter(p => p.team !== 'ref');
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const d = dist(pos[list[i].id], pos[list[j].id]);
      const when = k === 0 ? 'at the start' : `after step ${k}`;
      if (d < 0.5 * R) say('error', 'stacked', `${list[i].id} and ${list[j].id} are on the same spot ${when}`);
      else if (d < 1.0 * R) say('warn', 'overlap', `${list[i].id} and ${list[j].id} overlap ${when} (${(d / R).toFixed(1)} dot radii apart)`);
    }
  });

  // ----- out of the picture: someone who moves, holds the ball or is named in the text
  const named = new Set([...text.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1]));
  const lo = b.view[0], hi = b.view[1];
  b.players.forEach(p => {
    const pts = [[p.x, p.y]]; b.steps.forEach(st => st.moves.filter(m => m.id === p.id).forEach(m => pts.push(...m.path)));
    const matters = pts.length > 1 || named.has(p.id) || (b.ball && b.ball.holder === p.id);
    if (!matters) return;
    const off = pts.filter(pt => pt[1] < lo - 0.01 || pt[1] > hi + 0.01 || (F.rot && (pt[0] < b.xr[0] || pt[0] > b.xr[1])));
    if (off.length) say('warn', 'out_of_view', `${p.id} is outside the picture (${off[0][0].toFixed(1)}, ${off[0][1].toFixed(1)}; picture shows y ${lo.toFixed(1)} to ${hi.toFixed(1)}${F.rot ? `, x ${b.xr[0].toFixed(1)} to ${b.xr[1].toFixed(1)}` : ''})`);
  });

  // ----- how fast people are asked to run (the step length is play time)
  const k = METRES[F.unit] || 1;
  let top = 0;
  b.steps.forEach((st, i) => st.moves.forEach(m => {
    const from = at[i][m.id], len = pathLen([from, ...m.path]) * k, secs = st.dur * (1 - m.delay);
    const v = len / secs; top = Math.max(top, v);
    if (v > 12.5) say('info', 'fast', `step ${i + 1}: ${m.id} covers ${len.toFixed(0)} m in ${secs.toFixed(1)} s (${v.toFixed(0)} m/s)`);
  }));

  // ----- football: a legal formation before the snap
  if (sport === 'football' && typeof spec.a === 'string') {
    const off = b.players.filter(p => p.team === 'a'), def = b.players.filter(p => p.team === 'b');
    if (off.length === 11) {
      const line = off.filter(p => p.y >= -1.35);
      if (line.length !== 7) say('error', 'fb_line', `${line.length} offensive players on the line of scrimmage (${line.map(p => p.id).join(', ')}); a legal formation has 7`);
      const xs = line.map(p => p.x), left = Math.min(...xs), right = Math.max(...xs);
      line.forEach(p => {
        if (FB_LINEMEN.has(p.id) || p.x === left || p.x === right) return;
        const runs = b.steps.some(st => st.moves.some(m => m.id === p.id && m.kind === 'route'));
        if (runs) say('error', 'fb_covered', `${p.id} is on the line but not at its end, so is not an eligible receiver, yet runs a route`);
      });
    } else if (off.length < 11 && !Array.isArray(spec.remove)) say('info', 'fb_count', `${off.length} offensive players`);
    off.forEach(p => { if (p.y > -0.4) say('error', 'fb_offside', `${p.id} (offense) lines up past the ball, y ${p.y}`); });
    def.forEach(p => { if (p.y < 0.4) say('error', 'fb_offside', `${p.id} (defense) lines up in the neutral zone or past it, y ${p.y}`); });
  }
  out.top = top;
  return out;
}

export function checkBodyBoard(sport, spec, eng, text = '') {
  const out = [];
  const say = (level, code, msg) => out.push({ level, code, msg });
  const b = eng.buildBody(spec, sport);
  if (!b.figures.length) { say('error', 'empty', 'the diagram has no figure'); return out; }
  const ids = new Set(b.figures.map(f => f.id));
  for (const m of text.matchAll(/\[\[([^\]]+)\]\]/g))
    if (!ids.has(m[1])) say('error', 'text_ref', `the text points at [[${m[1]}]], who is not in the diagram`);
  const known = name => typeof name !== 'string' || eng.BODY_PRESETS[name] != null;
  const poseName = p => (typeof p === 'string' ? p : p && typeof p === 'object' ? p.preset : null);
  (spec.figures || []).forEach(f => { const n = f && poseName(f.pose); if (n && !known(n)) say('error', 'pose_ref', `figure ${f.id} uses unknown pose "${n}"`); });
  const steps = Array.isArray(spec.steps) ? spec.steps : [];
  if (b.steps.length < 2) say('warn', 'few_steps', `${b.steps.length} step(s); a technique needs at least 2`);
  if (steps.length > 7) say('warn', 'steps_cut', `${steps.length} steps, only the first 7 are shown`);
  steps.slice(0, 7).forEach((s, i) => {
    if (!s) return;
    if (!s.caption || !String(s.caption).trim()) say('error', 'no_caption', `step ${i + 1} has no caption`);
    else if (String(s.caption).length > 90) say('warn', 'long_caption', `step ${i + 1} caption is ${String(s.caption).length} characters (90 fit)`);
    const ps = s.poses && typeof s.poses === 'object' ? s.poses : (s.pose ? { [b.figures[0].id]: s.pose } : {});
    for (const id in ps) {
      if (!ids.has(id)) say('error', 'pose_fig', `step ${i + 1} poses ${id}, who is not in the diagram`);
      const n = poseName(ps[id]); if (n && !known(n)) say('error', 'pose_ref', `step ${i + 1} uses unknown pose "${n}"`);
    }
    if (!Object.keys(ps).length && !s.ball) say('info', 'still_step', `step ${i + 1} changes nothing`);
  });
  return out;
}

export function checkBoard(sport, spec, eng, text = '') {
  const S = eng.SPORTS.find(s => s.key === sport);
  const body = spec && (spec.visual === 'body' || (S && !S.field));
  return [...(body ? checkBodyBoard(sport, spec, eng, text) : checkFieldBoard(sport, spec, eng, text)), ...checkShortText(spec)];
}
// Labels that will be cut, and player tags where they are not drawn as tags.
export function checkShortText(spec) {
  const out = [];
  const say = (level, code, msg) => out.push({ level, code, msg });
  const texts = [];
  (Array.isArray(spec.notes) ? spec.notes : []).forEach(n => { if (n && typeof n.text === 'string') texts.push(['note', n.text, 24]); });
  (Array.isArray(spec.zones) ? spec.zones : []).forEach(z => { if (z && typeof z.label === 'string') texts.push(['zone label', z.label, 22]); });
  (Array.isArray(spec.steps) ? spec.steps : []).forEach((st, i) => { if (st && typeof st.caption === 'string') texts.push([`step ${i + 1} caption`, st.caption, 140]); });
  if (typeof spec.title === 'string') texts.push(['title', spec.title, 60]);
  for (const [what, t, max] of texts) {
    if (/\[\[/.test(t)) say('warn', 'tag_in_label', `${what} uses [[ ]] tags, which only work in the lesson text: "${t.slice(0, 50)}"`);
    if (t.replace(/\[\[|\]\]/g, '').trim().length > max) say('warn', 'label_cut', `${what} is cut at ${max} characters: "${t}"`);
  }
  return out;
}

// The words around the diagram, and the size of each list at each level.
export function checkTopicText(t, nLv = 3) {
  const out = [];
  const say = (level, code, msg) => out.push({ level, code, msg });
  if (!t.title || t.title.length > 48) say('error', 'title', `title is ${t.title ? t.title.length + ' characters (48 fit)' : 'missing'}`);
  if (!t.desc || t.desc.length > 80) say('error', 'desc', `one-line description is ${t.desc ? t.desc.length + ' characters (80 fit)' : 'missing'}`);
  const les = t.lesson;
  if (!les || !les.text) { say('error', 'no_lesson', 'no lesson text'); return out; }
  const words = les.text.split(/\s+/).length;
  if (words < 70 || words > 230) say('warn', 'length', `lesson is ${words} words (80 to 200 wanted)`);
  const f = les.followups;
  if (!Array.isArray(f) || f.length < 2 || f.length > 3) say('warn', 'followups', `${Array.isArray(f) ? f.length : 0} follow-up questions (2 or 3 wanted)`);
  (f || []).forEach(q => { if (q.length > 70) say('warn', 'followup_long', `follow-up is ${q.length} characters (70 fit): "${q}"`); });
  if (Array.isArray(t.levels) && t.levels.some(l => !(Number.isInteger(l) && l >= 0 && l < nLv))) say('error', 'levels', `levels ${JSON.stringify(t.levels)} must be from 0 to ${nLv - 1}`);
  return out;
}

// What every sport file must say about itself: its levels of play, a line about each, and its lesson lists.
export function checkShape(sport, C, eng) {
  const out = [], say = msg => out.push({ sport, msg });
  const levels = C.levels, tabs = C.tabs, notes = C.levelNotes;
  if (!Array.isArray(levels) || levels.length < 3 || levels.length > 4 || levels.some(l => typeof l !== 'string' || !l.trim())) say('"levels" should name 3 or 4 levels of play');
  if (!Array.isArray(tabs) || !tabs.length) say('"tabs" should name the lesson lists');
  else {
    const keys = tabs.map(t => t && t.key), lists = Object.keys(C.topics || {});
    if (tabs.some(t => !t || typeof t.key !== 'string' || typeof t.title !== 'string' || !t.title.trim())) say('every tab needs a key and a title');
    if (keys.join() !== lists.join()) say(`tabs (${keys.join(', ')}) and lesson lists (${lists.join(', ')}) should match, in order`);
    if (keys[0] !== 'basics') say('the first list should be "basics", shown to brand-new viewers');
  }
  if (eng && Array.isArray(levels) && eng.SPORT[sport] && eng.SPORT[sport].levels.join('|') !== levels.join('|')) say(`levels (${levels.join(', ')}) differ from SPORTS in src/60-data.js (${eng.SPORT[sport].levels.join(', ')}), which the tools outside the page use`);
  if (!Array.isArray(notes) || !Array.isArray(levels) || notes.length !== levels.length) say('"levelNotes" needs one line per level');
  else notes.forEach((n, i) => { if (typeof n !== 'string' || !n.trim() || n.length > 120) say(`the note for ${levels[i]} should be one line of at most 120 characters`); });
  return out;
}

// Every starter lesson, as [{ sport, list, id, title, findings }].
export function checkAll(eng = loadEngine(), content = loadContent()) {
  const rows = [], lists = [], shape = [];
  for (const sport of Object.keys(content)) {
    const seen = new Set();
    shape.push(...checkShape(sport, content[sport], eng));
    const levels = Array.isArray(content[sport].levels) && content[sport].levels.length ? content[sport].levels : eng.SPORT[sport].levels, nLv = levels.length;
    for (const [list, topics] of Object.entries(content[sport].topics || {})) {
      for (let lv = 0; lv < nLv; lv++) {
        const at = topics.filter(t => !Array.isArray(t.levels) || t.levels.includes(lv));
        if (at.length < 3 || at.length > 4) lists.push({ sport, list, level: lv, n: at.length });
        const words = at.filter(t => t.lesson && !t.lesson.board).length;
        if (words > 1) shape.push({ sport, msg: `${list}, ${levels[lv]}: ${words} lessons have no diagram (one at most)` });
      }
      for (const t of topics) {
        const findings = checkTopicText(t, nLv);
        if (!t.id || seen.has(t.id)) findings.push({ level: 'error', code: 'id', msg: `missing or repeated id "${t.id}"` });
        seen.add(t.id);
        const src = t.lesson && t.lesson.sources;
        if (src != null && (!Array.isArray(src) || src.length > 3 || src.some(x => !x || typeof x.name !== 'string' || !x.name.trim() || !/^https:\/\//.test(x.url || ''))))
          findings.push({ level: 'error', code: 'sources', msg: 'sources should be up to 3 of {name, url}, with an https address' });
        let top = 0;
        if (t.lesson && t.lesson.board) {
          /* a board is drawn with the lines of the level it is listed at, as the page draws it */
          const b0 = t.lesson.board, label = levels[Array.isArray(t.levels) && t.levels.length ? t.levels[0] : nLv - 1];
          const spec = b0.lines || b0.visual === 'body' ? b0 : { ...b0, lines: eng.linesFor(label) };
          try { const f = checkBoard(sport, spec, eng, t.lesson.text || ''); top = f.top || 0; findings.push(...f); }
          catch (e) { findings.push({ level: 'error', code: 'threw', msg: `the board builder threw: ${e.message}` }); }
        } else if (t.lesson) findings.push({ level: 'info', code: 'no_board', msg: 'lesson has no diagram' });
        rows.push({ sport, list, id: t.id, title: t.title, findings, top });
      }
    }
  }
  return { rows, lists, shape };
}
