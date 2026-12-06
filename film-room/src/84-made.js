/* ================= Lessons a viewer makes ================= */
/* A made lesson has a starter lesson's shape (a title, one line, the words, a board) and is kept in this browser. Its board is
   written out in full: every player with a spot and no preset names, so the maker can move anything and a shared lesson needs
   nothing else to be read. Nothing here draws; 85-maker.js is the screen. */
const MADE_KEY = "filmroom.made", BOOK_KEY = "filmroom.books", MADE_MAX = 200, BOOK_MAX = 12, BOOK0 = "My playbook";
/* sports with a board the maker can edit: the built-in field sports, except the track, whose boards are written along the track
   rather than in x and y */
const canMake = k => { const sp = SPORT[k], Fd = FIELDS[k]; return !!(sp && sp.field && !sp.custom && Fd && !Fd.track); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/* what a board may say about its field: the yard line, the whole court, the small diamond or pitch, the pool, the golf hole */
const FIELD_KEYS = ["los","ltg","full","diamond","pitch","pool","span","hole","cx"];

/* Any board (a starter lesson's, one from a shared code) written out in full. It is read the way the page reads
   every board, so what comes out is clean whatever went in, and drawing it gives the same picture. */
function explicitBoard(spec, sport, lines){
  spec = spec && typeof spec === "object" && spec.visual !== "body" ? spec : {};
  const b = buildBoard(lines && !spec.lines ? {...spec, lines} : spec, sport), q = p => [r2(p[0]), r2(p[1])];
  const out = {title: b.title === "Diagram" ? "" : b.title};
  FIELD_KEYS.forEach(k => { if (spec[k] != null && spec[k] !== false) out[k] = JSON.parse(JSON.stringify(spec[k])); });
  if (Array.isArray(spec.view) && spec.view.length === 2 && !b.field.fixedView) out.view = [r2(num(spec.view[0], 0)), r2(num(spec.view[1], 0))];
  out.players = b.players.map(p => { const o = {id:p.id, label:p.label, team:p.team, x:r2(p.x), y:r2(p.y)}; if (p.name) o.name = p.name; if (p.job) o.job = p.job; return o; });
  out.ball = b.ball ? (b.ball.holder ? {holder:b.ball.holder} : {x:r2(b.ball.x), y:r2(b.ball.y)}) : null;
  const shown = (o, it) => { if (it.step) o.step = it.step; if (it.until) o.until = it.until; return o; };
  /* Paths are kept as they were written (held on the field), not as drawn: the board shortens a run that ends on another player
     so the two dots touch, and that is worked out afresh each time from where everyone ends up. Keeping the shortened path would
     shorten it again on the next reading. These lines pick out the same moves buildBoard keeps, in the same order. */
  const F0 = b.field, ids = new Set(b.players.map(p => p.id)), yMax = b.full ? F0.full.yMax : F0.yLim[1];
  const held = pt => [r2(clamp(num(pt[0], 0), F0.x[0] + 0.6 * F0.r, F0.x[1] - 0.6 * F0.r)), r2(clamp(num(pt[1], 0), F0.yLim[0], yMax))];
  const written = (Array.isArray(spec.steps) ? spec.steps.slice(0, MAX_STEPS) : []).filter(Boolean).map(st => (Array.isArray(st.moves) ? st.moves.slice(0, 30) : [])
    .filter(m => m && ids.has(String(m.id)) && Array.isArray(m.path)).map(m => m.path.slice(0, 6).filter(pt => Array.isArray(pt) && pt.length >= 2).map(held)).filter(path => path.length));
  out.steps = b.steps.map((st, i) => {
    const mine = written[i] && written[i].length === st.moves.length ? written[i] : null;
    const o = {caption:st.caption, dur:st.dur, moves:st.moves.map((m, j) => { const mv = {id:m.id, path: mine && mine[j].length === m.path.length ? mine[j] : m.path.map(q), kind:m.kind}; if (m.delay) mv.delay = m.delay; if (m.end < 1) mv.end = m.end; return mv; })};
    if (st.ball) { o.ball = st.ball.to ? {to:st.ball.to, at:st.ball.at} : {x:r2(st.ball.x), y:r2(st.ball.y), at:st.ball.at}; if (st.ball.bend != null) o.ball.bend = st.ball.bend; }
    return o;
  });
  out.zones = b.zones.filter(z => z.shape !== "band").map(z => shown(z.shape === "line" ? {shape:"line", pts:z.pts.map(q), label:z.label, team:z.team}
    : {shape:z.shape, x:r2(z.x), y:r2(z.y), w:r2(z.w), h:r2(z.h), label:z.label, team:z.team}, z));
  out.notes = b.notes.map(n => shown({x:r2(n.x), y:r2(n.y), text:n.text}, n));
  if (b.focus.length) out.focus = b.focus.slice();
  return out;
}

/* A made lesson as it is kept: anything missing or odd is put right, and null means it cannot be a lesson here */
function madeClean(x){
  if (!x || typeof x !== "object" || !canMake(x.sport)) return null;
  const sp = SPORT[x.sport], level = sp.levels.includes(x.level) ? x.level : sp.levels[sp.levels.length - 1];
  const line = (v, n) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "";
  return {id: typeof x.id === "string" && /^[a-z0-9]{4,24}$/.test(x.id) ? x.id : newId(), sport:x.sport, level, title:line(x.title, 60), desc:line(x.desc, 100),
    text: typeof x.text === "string" ? x.text.replace(/\r/g, "").slice(0, 4000) : "", board:explicitBoard(x.board, x.sport, linesFor(level)), at:num(x.at, Date.now()),
    book: typeof x.book === "string" && /^[a-z0-9]{1,24}$/.test(x.book) ? x.book : "",
    /* (a play that came in through Open a play says so: it was written elsewhere, so the tip about asking for one stays away) */
    ...(x.via === "open" ? {via:"open"} : {})};
}
const madeAll = () => { const v = lsGet(MADE_KEY, []); return (Array.isArray(v) ? v : []).filter(x => x && typeof x === "object" && typeof x.id === "string" && canMake(x.sport) && x.board && typeof x.board === "object"); };
const madeFor = sp => madeAll().filter(x => x.sport === sp.key);
/* A play keeps its place in the list when it is saved again; a new one goes to the end of its playbook. */
function saveMade(entry){ const all = madeAll(), i = all.findIndex(x => x.id === entry.id); if (i >= 0) all[i] = entry; else { if (all.length >= MADE_MAX) return false; all.push(entry); } return lsSet(MADE_KEY, all); }
function removeMade(id){ lsSet(MADE_KEY, madeAll().filter(x => x.id !== id)); }

/* ----- playbooks ----- */
/* A playbook is a named set of the viewer's plays for one sport, in the order they put them. Each sport starts with one
   ("My playbook", whose id is the empty string); a play says which it is in with "book". */
const bookName = v => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "";
const booksKept = () => { const v = lsGet(BOOK_KEY, []); return (Array.isArray(v) ? v : []).filter(b => b && typeof b === "object" && typeof b.id === "string" && /^[a-z0-9]{0,24}$/.test(b.id) && typeof b.sport === "string" && bookName(b.name)); };
function booksFor(sportKey){ const own = booksKept().filter(b => b.sport === sportKey).map(b => ({id:b.id, sport:b.sport, name:bookName(b.name)})); const first = own.find(b => b.id === "") || {id:"", sport:sportKey, name:BOOK0}; return [first, ...own.filter(b => b.id !== "")]; }
/* the playbook a play is in: its own, or the sport's first one when that playbook is gone */
const bookOf = m => booksKept().some(b => b.sport === m.sport && b.id === m.book) ? m.book : "";
const bookPlays = (sportKey, id) => madeAll().filter(x => x.sport === sportKey && bookOf(x) === id);
/* name a playbook (a new one when id is null); answers its id, or null when there is no room or no name */
function saveBook(sportKey, id, name){
  name = bookName(name); if (!name || !canMake(sportKey)) return null;
  const all = booksKept(), cur = id == null ? null : all.find(b => b.sport === sportKey && b.id === id);
  if (cur) cur.name = name;
  else { if (id == null && all.filter(b => b.sport === sportKey && b.id).length >= BOOK_MAX) return null; id = id == null ? newId() : id; all.push({id, sport:sportKey, name}); }
  return lsSet(BOOK_KEY, all) ? id : null;
}
/* a playbook goes: its plays move to the sport's first one, so nothing drawn is lost */
function removeBook(sportKey, id){
  if (!id) return;
  lsSet(BOOK_KEY, booksKept().filter(b => !(b.sport === sportKey && b.id === id)));
  lsSet(MADE_KEY, madeAll().map(x => x.sport === sportKey && x.book === id ? {...x, book:""} : x));
}
/* a play moves one place up (-1) or down (1) among the plays of its playbook */
function moveMade(id, dir){
  const all = madeAll(), me = all.find(x => x.id === id); if (!me) return false;
  const mates = all.filter(x => x.sport === me.sport && bookOf(x) === bookOf(me)), i = mates.indexOf(me), other = mates[i + dir]; if (!other) return false;
  const a = all.indexOf(me), b = all.indexOf(other); all[a] = other; all[b] = me;
  return lsSet(MADE_KEY, all);
}

/* ----- a play, or a playbook, as text someone can keep, send, hand to an AI assistant and open here again ----- */
const playOut = m => ({sport:m.sport, level:m.level, title:m.title, desc:m.desc, text:m.text, board:m.board});
const lessonCode = m => JSON.stringify({kind:"filmroom-play", v:1, ...playOut(m)});
const bookCode = (sportKey, name, plays) => JSON.stringify({kind:"filmroom-playbook", v:1, sport:sportKey, name:bookName(name) || BOOK0, plays:plays.map(playOut)});
/* ----- reading a file or pasted text ----- */
/* Every {...} that stands on its own in a text, read one by one: an answer that holds two plays in two code fences. */
function jsonChunks(text){
  const out = []; let depth = 0, start = -1, inStr = false, esc = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"' && depth) inStr = true;
    else if (c === "{") { if (!depth) start = i; depth++; }
    else if (c === "}" && depth) { depth--; if (!depth) { try { out.push(JSON.parse(text.slice(start, i + 1))); } catch (e) {} } } }
  return out;
}
/* The JSON in a text, with a sentence or a code fence around it left out. What an AI assistant often gets slightly wrong is
   put right first: curly quotes, a comma before a closing bracket, a line that is a comment. Answers {v} or {why}. */
function parseLoose(text){
  const a = text.indexOf("{"), b = text.indexOf("[");
  if (a < 0 && b < 0) return {why:"This is not a play yet. A play's text starts with { and ends with }."};
  const list = b >= 0 && (a < 0 || b < a), o = list ? "[" : "{", c = list ? "]" : "}";
  const from = list ? b : a, to = text.lastIndexOf(c);
  let err = "";
  if (to > from) {
    const raw = text.slice(from, to + 1);
    const tries = [raw, raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"), raw.replace(/[“”]/g, '"').replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1")];
    for (const t of tries) { try { const v = JSON.parse(t); if (v && typeof v === "object") return {v}; } catch (e) { if (!err) err = String(e && e.message || ""); } }
  }
  if (!list) { const many = jsonChunks(text); if (many.length === 1) return {v:many[0]}; if (many.length > 1) return {v:many}; }
  const count = ch => text.split(ch).length - 1, open = count("{") - count("}") + count("[") - count("]");
  if (open > 0 || to <= from) return {why:"The text stops part-way: a bracket is opened and never closed. Copy the whole play again, from the first { to the last }."};
  return {why:"This is not valid JSON yet" + (err ? ` (${err.replace(/\s+/g, " ").slice(0, 90)})` : "") + ". Ask the AI assistant to answer with one JSON object and nothing else."};
}
const quoteList = list => list.map(x => `"${x}"`).join(", ");
/* One play out of a file: the play as it will be kept (m), or why it cannot be one, and what was put right on the way in. */
function checkPlay(x, sportHint){
  if (!x || typeof x !== "object" || Array.isArray(x)) return {why:"it is not a play"};
  if (x.kind != null && x.kind !== "filmroom-play" && x.kind !== "filmroom-lesson") return {why:`its "kind" is "${String(x.kind).slice(0, 30)}"; a play's is "filmroom-play"`};
  if (!x.board || typeof x.board !== "object") return {why:`it has no "board". The play format under Create a play shows what a play holds`};
  const able = SPORTS.filter(s => canMake(s.key)), norm = v => String(v).trim().toLowerCase().replace(/[\s-]+/g, "_");
  const raw = typeof x.sport === "string" && x.sport.trim() ? x.sport : typeof sportHint === "string" ? sportHint : "";
  if (!raw.trim()) return {why:`it does not say its sport. Add "sport": one of ${quoteList(able.map(s => s.key))}`};
  const sp = able.find(s => s.key === norm(raw) || norm(s.name) === norm(raw));
  if (!sp) return {why:`"${raw.trim().slice(0, 30)}" is not a sport here. Use one of ${quoteList(able.map(s => s.key))}`};
  const bd = x.board, Fd = fieldFor(sp.key, bd), aOk = typeof bd.a !== "string" || !!(Fd.a && Fd.a[bd.a]);
  const m = madeClean({...x, sport:sp.key, id:null, book:"", at:Date.now()});
  if (!m || !m.board.players.length) return {why: !aOk
    ? `the team a line-up "${String(bd.a).slice(0, 30)}" is not one ${sp.name.toLowerCase()} has. Use one of ${quoteList(Object.keys(Fd.a || {}))}, or list every player with x and y`
    : `its board has no players. Name a line-up in "a" and "b", or list "players" with x and y`};
  const notes = [], n = (k, one, many) => k === 1 ? one : many.replace("#", k);
  if (!aOk) notes.push(`The team a line-up "${String(bd.a).slice(0, 30)}" is not known, so it was left out.`);
  if (typeof bd.b === "string" && !presetB(Fd, bd.b, (typeof bd.a === "string" && Fd.a && Fd.a[bd.a]) || []) && !(Fd.mirror && Fd.a && Fd.a[bd.b]))
    notes.push(`The team b line-up "${String(bd.b).slice(0, 30)}" is not known, so that team was left off. ${sp.name} has ${quoteList(teamPresets(m.board, sp.key, "b"))}.`);
  { const off = (Array.isArray(bd.players) ? bd.players : []).filter(p => p && p.id != null && typeof p.x === "number" && typeof p.y === "number").filter(p => { const q = m.board.players.find(z => z.id === String(p.id).slice(0, 12)); return q && (Math.abs(q.x - p.x) > 0.5 || Math.abs(q.y - p.y) > 0.5); }).length;
    if (off) notes.push(n(off, "1 player was off the field and was brought back on.", "# players were off the field and were brought back on.")); }
  { const steps = Array.isArray(bd.steps) ? bd.steps.filter(Boolean) : [], asked = steps.slice(0, MAX_STEPS).reduce((s, st) => s + (Array.isArray(st.moves) ? Math.min(30, st.moves.length) : 0), 0), kept = m.board.steps.reduce((s, st) => s + st.moves.length, 0);
    if (steps.length > MAX_STEPS) notes.push(`Only the first ${MAX_STEPS} steps were kept.`);
    if (asked > kept) notes.push(n(asked - kept, "1 move was for a player who is not on the board and was dropped.", "# moves were for players who are not on the board and were dropped."));
    if (!m.board.steps.length) notes.push("It has no steps yet: add the first one under the board."); }
  return {m, notes};
}
/* Reads a file or pasted text: one play, a playbook, or a list of plays. Answers {ok:true, name, plays, all, say, notes}, where
   name is the playbook's name ("" for loose plays), plays are the ones of the first play's sport (a playbook is for one sport)
   and say is one line on what was read; or {ok:false, why}, with why saying what is wrong in words someone can act on. */
function checkFile(text){
  text = String(text || "").replace(/^﻿/, "");
  if (!text.trim()) return {ok:false, empty:true, why:""};
  const p = parseLoose(text); if (!p.v) return {ok:false, why:p.why};
  let v = p.v;
  if (!Array.isArray(v)) { if (v.play && typeof v.play === "object" && !v.board) v = v.play; else if (v.playbook && typeof v.playbook === "object" && !v.plays) v = v.playbook; }
  const isBook = !Array.isArray(v) && (v.kind === "filmroom-playbook" || (v.kind == null && Array.isArray(v.plays)));
  const list = Array.isArray(v) ? v : isBook ? (Array.isArray(v.plays) ? v.plays : []) : [v];
  if (!list.length) return {ok:false, why: isBook ? "This playbook has no plays in it." : "There is no play in this."};
  const all = [], bad = [], notes = [];
  list.slice(0, 60).forEach((x, i) => { const r = checkPlay(x, Array.isArray(v) ? null : v.sport); if (r.m) { all.push(r.m); r.notes.forEach(t => notes.push(list.length > 1 ? `Play ${i + 1}: ${t}` : t)); } else bad.push({i, why:r.why}); });
  if (!all.length) return {ok:false, why: list.length === 1 ? `This is not a play yet: ${bad[0].why}.` : `None of the ${list.length} plays here reads. The first: ${bad[0].why}.`};
  const k = all[0].sport, plays = all.filter(m => m.sport === k), other = all.length - plays.length, sp = SPORT[k].name.toLowerCase();
  if (list.length > 60) notes.unshift("Only the first 60 plays were read.");
  if (other) notes.unshift(`${other === 1 ? "1 play is" : other + " plays are"} for another sport and will be left out: a playbook is for one sport. Open ${other === 1 ? "it" : "them"} separately.`);
  if (bad.length) notes.unshift(`${bad.length === 1 ? "1 play" : bad.length + " plays"} will be left out. Play ${bad[0].i + 1}: ${bad[0].why}.`);
  const name = isBook ? bookName(v.name) || "Playbook" : "", one = plays[0];
  const say = !name && plays.length === 1 ? `Reads as a ${sp} play: “${one.title || "Untitled play"}”, ${one.board.steps.length === 1 ? "1 step" : one.board.steps.length + " steps"}.`
    : `Reads as ${name ? `the ${sp} playbook “${name}”` : `${sp} plays`}: ${plays.length === 1 ? "1 play" : plays.length + " plays"}.`;
  return {ok:true, name, plays, all, say, notes};
}
/* the plays in a text, or null: {name, plays}, where name is the playbook's name or "" for loose plays */
function readFile(text){ const r = checkFile(text); return r.ok ? {name:r.name, plays:r.all} : null; }
/* one play from text, or null */
function readLessonCode(text){ const r = readFile(text); return r && !r.name && r.plays.length === 1 ? r.plays[0] : null; }

/* ----- the file format, in words ----- */
/* What a play file holds, written so that a person or an AI assistant can produce one: the shape of the JSON, this sport's
   coordinates and line-ups, and the limits the board keeps to. The example is a real play. */
function lineupText(Fd){
  const fmt = list => list.map(p => `${p.id}(${Math.round(p.x * 10) / 10},${Math.round(p.y * 10) / 10})`).join(" ");
  let s = "Team a line-ups:\n" + Object.entries(Fd.a || {}).map(([k, v]) => `- ${k}: ${fmt(v)}`).join("\n");
  const bNames = Object.keys(Fd.b || {});
  if (bNames.length) s += "\nTeam b line-ups:\n" + bNames.map(k => `- ${k}: ${Fd.b[k] === "computed" ? (Fd.guard ? Fd.guard.text : "X1 to X5, each set between their player and the hoop") : fmt(Fd.b[k])}`).join("\n");
  if (Fd.mirror) s += `\nAny team a line-up name also works for team b, mirrored (x' = ${Fd.mirror[0]} - x, y' = ${Fd.mirror[1]} - y, ids prefixed b).`;
  if (Fd.refs) s += `\nOfficials (set "refs": true): ${fmt(Fd.refs)}`;
  return s;
}
function formatText(sportKey, example){
  const sp = SPORT[sportKey], Fd = FIELDS[sportKey];
  return `Sportifacts Playbook play file: ${sp.name}

Write ONE JSON object and nothing else. It opens in Sportifacts Playbook with Open a play, at the top of the page (a .json or .txt file, or pasted text).

A play:
{"kind":"filmroom-play","sport":"${sportKey}","title":"up to 60 characters","desc":"one line, up to 100 characters","text":"optional longer words, plain text; a player's id in double square brackets, like [[${(Object.values(Fd.a || {})[0] || [{id:"1"}])[0].id}]], becomes a tag the reader can tap","board":{...}}

A playbook, which is several plays in one file (up to 60):
{"kind":"filmroom-playbook","sport":"${sportKey}","name":"up to 40 characters","plays":[{"title":"...","desc":"...","text":"...","board":{...}}]}

The board is the field seen from straight above:
- "a", "b": the name of a line-up for team a and for team b, spelled exactly as listed below (a name that is not listed leaves that team off). Or leave them out and list every player yourself.
- "players": [{"id","label","team","x","y","name","job"}]. With a line-up, list only the players who start somewhere other than their line-up spot ({"id","x","y"}) and any extra people. "id" is short and unique. "label" is up to 4 characters, drawn on the dot. "team" is "a", "b" or "ref" (an official). "name" (up to 28 characters) and "job" (up to 90) are optional and are shown when the dot is tapped. "remove": [ids] takes line-up players off.
- "ball": {"holder": id} or {"x","y"}.
- "steps": 1 to ${MAX_STEPS}, played in order. Each is {"caption": up to 140 characters, "dur": seconds, 0.8 to 6, "moves":[{"id","path":[[x,y]],"kind","delay","end"}], "ball":{"to": id,"at": 0 to 0.9}}.
  A move takes one player from where they stand through 1 to 6 points; each point is a place on the field (the same x and y as the players), not a distance. They stay where they arrive for the next step. "kind" says how the line is drawn and is one of ${KINDS.join(", ")}: route, cut and run are plain arrows (run is heavier), rush is a heavy arrow, drop and motion are dashed, dribble is a zigzag, block and screen end in a bar. Use only the ones that fit the sport; any other word is drawn as route. "delay" and "end" are optional fractions of the step, from 0 to 1 (not seconds), for when the move starts and finishes. A step's "ball" passes the ball to a player, or to a spot with {"x","y","at"}; "at" is the fraction of the step at which it leaves. A pass or a shot is the step's "ball", never a move.
- "zones": [{"shape":"rect" or "ellipse","x","y","w","h","label": up to 22 characters,"team":"a" or "b","step","until"}]. Shaded areas; x and y are the centre.
- "notes": [{"x","y","text": up to 24 characters,"step","until"}]. Labels on the field. "step" and "until" are optional and count steps from 1.
- "focus": up to 4 ids to ring.${Fd.fixedView ? "" : `
- "view": [yMin, yMax] shows only that stretch of the field, so the players fill the picture.`}

Coordinates (${Fd.unit}): ${Fd.coords}
${lineupText(Fd)}

"level" (optional, beside "sport") is one of ${quoteList(sp.levels)} and picks the field markings. "v" in the example is the format's version and can be left out.

When the file is opened, a player off the field is brought back on and a move for a player who is not there is dropped. Open a play says what it changed, and what is wrong if the text cannot be read.${example ? `

An example, a real play:
${example}` : ""}`;
}

/* ----- changing a board (the maker's edits; each leaves the board whole) ----- */
/* a player leaves: their moves and passes go with them, and a ball they held stays where they stood */
function dropPlayer(board, id){
  const p = board.players.find(x => x.id === id); if (!p) return;
  board.players = board.players.filter(x => x.id !== id);
  if (board.ball && board.ball.holder === id) board.ball = {x:p.x, y:p.y};
  board.steps.forEach(st => { st.moves = st.moves.filter(m => m.id !== id); if (st.ball && st.ball.to === id) delete st.ball; });
  if (board.focus) board.focus = board.focus.filter(x => x !== id);
}
/* the formations a team can start from on this board's field */
function teamPresets(board, sport, team){
  const Fd = fieldFor(sport, board);
  if (team === "a") return Object.keys(Fd.a || {});
  const own = Object.keys(Fd.b || {});
  return Fd.mirror ? [...own, ...Object.keys(Fd.a || {}).filter(n => !own.includes(n))] : own;
}
/* put a team (or the officials) in a formation; name null clears it. Players who are in both keep their moves. */
function setTeam(board, sport, team, name){
  const Fd = fieldFor(sport, board);
  const list = !name ? [] : team === "a" ? Fd.a[name] : team === "ref" ? Fd.refs : presetB(Fd, name, board.players.filter(p => p.team === "a"));
  if (!Array.isArray(list)) return false;
  const want = new Set(list.map(p => p.id));
  /* People the viewer added and named stay through a change of line-up, and the officials button only moves the usual crew. */
  const crew = team === "ref" ? new Set((Fd.refs || []).map(p => p.id)) : null;
  board.players.filter(p => p.team === team ? !want.has(p.id) && !p.name && (!crew || crew.has(p.id)) : want.has(p.id)).map(p => p.id).forEach(id => dropPlayer(board, id));
  const have = new Map(board.players.map(p => [p.id, p]));
  list.forEach(p => { const cur = have.get(p.id); if (cur) { cur.x = r2(p.x); cur.y = r2(p.y); cur.label = p.label; cur.team = team; } else board.players.push({id:p.id, label:p.label, team, x:r2(p.x), y:r2(p.y)}); });
  return true;
}
/* the board a new lesson starts from: the sport's usual line-up on both sides, so there is something to move straight away */
function seedBoard(sport, level){
  const board = {title:"", players:[], ball:null, steps:[], zones:[], notes:[]};
  if (sport === "baseball" && /youth/i.test(level || "")) board.diamond = 60;
  const Fd = fieldFor(sport, board), lines = linesFor(level);
  /* (formations named by numbers come back from Object.keys in number order, so soccer's usual shape is named here) */
  const aName = Fd.pool ? "blocks_" + (lines === "hs" ? "25y6" : lines === "college" ? "25y8" : "50m") : Fd.a && Fd.a["433"] ? "433" : Object.keys(Fd.a || {})[0];
  const bName = Object.keys(Fd.b || {})[0] || (Fd.mirror ? aName : null);
  if (aName) setTeam(board, sport, "a", aName);
  if (bName) setTeam(board, sport, "b", bName);
  if (Fd.ball && board.players.some(p => p.id === Fd.ball)) board.ball = {holder:Fd.ball};
  return board;
}
/* everything on the board, stretched by kx and ky (a move to a smaller pitch or diamond) */
function scaleBoard(board, kx, ky){
  const pt = p => { p.x = r2(p.x * kx); p.y = r2(p.y * ky); };
  board.players.forEach(pt);
  if (board.ball && board.ball.x != null) pt(board.ball);
  board.steps.forEach(st => { st.moves.forEach(m => m.path = m.path.map(q => [r2(q[0] * kx), r2(q[1] * ky)])); if (st.ball && st.ball.x != null) pt(st.ball); });
  board.zones.forEach(z => { if (z.pts) z.pts = z.pts.map(q => [r2(q[0] * kx), r2(q[1] * ky)]); else { pt(z); z.w = r2(z.w * kx); z.h = r2(z.h * ky); } });
  board.notes.forEach(pt);
  delete board.view;
}
/* a player's tag changes: every move, pass and [[tag]] in the words follows it */
function renamePlayer(m, from, to){
  const b = m.board; if (from === to || b.players.some(p => p.id === to)) return false;
  b.players.forEach(p => { if (p.id === from) p.id = to; });
  if (b.ball && b.ball.holder === from) b.ball.holder = to;
  b.steps.forEach(st => { st.moves.forEach(mv => { if (mv.id === from) mv.id = to; }); if (st.ball && st.ball.to === from) st.ball.to = to; });
  if (b.focus) b.focus = b.focus.map(x => x === from ? to : x);
  m.text = m.text.split("[[" + from + "]]").join("[[" + to + "]]");
  return true;
}
