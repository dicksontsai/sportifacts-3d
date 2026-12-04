/* ================= Lessons a viewer makes ================= */
/* A made lesson has a starter lesson's shape (a title, one line, the words, a board) and is kept in this browser. Its board is
   written out in full: every player with a spot and no preset names, so the maker can move anything and a shared lesson needs
   nothing else to be read. Nothing here draws; 85-maker.js is the screen. */
const MADE_KEY = "filmroom.made", MADE_MAX = 40;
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
  const written = (Array.isArray(spec.steps) ? spec.steps.slice(0, 6) : []).filter(Boolean).map(st => (Array.isArray(st.moves) ? st.moves.slice(0, 30) : [])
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
    text: typeof x.text === "string" ? x.text.replace(/\r/g, "").slice(0, 4000) : "", board:explicitBoard(x.board, x.sport, linesFor(level)), at:num(x.at, Date.now())};
}
const madeAll = () => { const v = lsGet(MADE_KEY, []); return (Array.isArray(v) ? v : []).filter(x => x && typeof x === "object" && typeof x.id === "string" && canMake(x.sport) && x.board && typeof x.board === "object"); };
const madeFor = sp => madeAll().filter(x => x.sport === sp.key);
function saveMade(entry){ const all = madeAll().filter(x => x.id !== entry.id); all.unshift(entry); return lsSet(MADE_KEY, all.slice(0, MADE_MAX)); }
function removeMade(id){ lsSet(MADE_KEY, madeAll().filter(x => x.id !== id)); }

/* A lesson as text someone can copy, send and paste back in */
const lessonCode = m => JSON.stringify({kind:"filmroom-lesson", v:1, sport:m.sport, level:m.level, title:m.title, desc:m.desc, text:m.text, board:m.board});
function readLessonCode(text){
  const a = String(text || "").indexOf("{"), z = String(text || "").lastIndexOf("}");
  if (a < 0 || z <= a) return null;
  let v = null; try { v = JSON.parse(String(text).slice(a, z + 1)); } catch (e) { return null; }
  if (!v || v.kind !== "filmroom-lesson") return null;
  const m = madeClean({...v, id:null, at:Date.now()});
  return m && m.board.players.length ? m : null;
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
