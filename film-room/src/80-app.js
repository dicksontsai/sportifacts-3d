/* ================= App ================= */
/* Three screens: the hub, a sport's board, and the viewer's playbooks. The board is a coaching clipboard: a play is always on it,
   and presets, line-ups and the viewer's own plays are loaded into it from the side list. Back goes up one level: from a board
   to the hub, from the playbooks to where the viewer came from. */
/* edit: the play on the board is one of the viewer's own, so the editor is out. A preset is only watched until the viewer saves
   it to a playbook: no tools, no tracks, nothing to lose.
   held: the board was left for the playbooks page with its play still on it, so Back can return to it as it was. */
const state = {screen:"home", sport:null, goal:null, lib:"lessons", level:null, board:null, cur:null, tabs:{}, edit:false, book:{}, held:null, from:null};
const SCREENS = {home:"Home", board:"Board", books:"Books"};
const LIB_HIDE = "filmroom.lib.hidden";
/* the board is put away for good: its play is closed (and kept first, if it is one of the viewer's own) */
function leaveBoard(){ dropThumbJobs(); giveBack(true); setPlaying(false); state.edit = false; Maker.editId = null; if (state.held) { state.held = null; thumbing = false; Maker.hold = false; } closePlay(); }
function show(screen, o){
  const from = state.screen; o = o || {};
  closeIo();
  if (from === "home" && screen !== "home") heroStop();
  if (from === "board" && screen === "books" && !o.leave) {
    /* the play stays as it is, behind the playbooks page */
    dropThumbJobs(); giveBack(true); setPlaying(false); mkSaveNow(); mkDragEnd(); hidePop();
    state.held = {t: clock.t}; thumbing = true; Maker.hold = true;
  }
  else if (from === "board" && screen !== "board") leaveBoard();
  else if (from === "books" && state.held && !(screen === "board" && o.held)) leaveBoard();
  if (from === "books" && screen !== "books") dropThumbJobs();
  /* where a board was come to from, so Back goes one level back and not straight to the hub */
  state.from = screen !== "board" ? null : from === "books" && !o.held ? "books" : from === "board" ? state.from : null;
  state.screen = screen;
  Object.entries(SCREENS).forEach(([k, n]) => $("#scr"+n).hidden = k !== screen);
  $("#backBtn").hidden = screen === "home";
  $("#app").classList.toggle("on-board", screen === "board"); $("#app").classList.toggle("on-books", screen === "books");
  if (screen === "books") $("#booksBtn").setAttribute("aria-current", "page"); else $("#booksBtn").removeAttribute("aria-current");
  if (screen === "home") renderHome();
  if (screen === "books") renderBooks();
  if (screen === "board" && o.held && state.held) {
    /* back from the playbooks: the play is drawn again where it stood, and the lists are read again (a play may have gone) */
    const t = state.held.t; state.held = null; thumbing = false; Maker.hold = false;
    if (Maker.it && Maker.kept && !madeAll().some(m => m.id === Maker.it.id)) afterRemove(Maker.it.sport); else { redrawPlay(t); renderLib(); }
  }
  renderCrumbs(); window.scrollTo(0,0);
}
function back(){
  if (state.screen === "books" && state.held && state.sport) show("board", {held:true});
  /* a play picked on the playbooks page goes back to that page */
  else if (state.screen === "board" && state.from === "books") show("books", {leave:true});
  else show("home");
}
/* on a small screen a newly picked play is shown from its name down (the board is pinned there, so it alone would not move) */
function toBoard(){ if (innerWidth < 1000) scrollTo({top:0, behavior: reduceMotion ? "auto" : "smooth"}); }
$("#backBtn").addEventListener("click", back);
$("#homeBtn").addEventListener("click", () => show("home"));
/* the trail: the product (the way home) and the sport, or the playbooks. The play names itself over its board. */
function playTitle(){ return Maker.it ? (Maker.it.title || "Untitled play") : state.cur ? state.cur.title : ""; }
function renderCrumbs(){
  const c = $("#crumbs"); c.innerHTML = "";
  $("#homeBtn").disabled = state.screen === "home";
  const add = (text, cls) => { const d = document.createElement("i"); d.className = "dia"; d.setAttribute("aria-hidden", "true"); const sp = document.createElement("span"); sp.className = "here " + cls; sp.textContent = text; c.append(d, sp); };
  if (state.screen === "books") { add("My playbooks", "at-books"); return; }
  if (state.screen !== "board" || !state.sport) return;
  add(SPORT[state.sport].name, "at-sport");
  renderAbout();
}

/* A still of a real diagram for a card or a row. The big board's own drawing code makes it, and the result is copied out,
   so a card can never show something the board would not. A few at a time, between frames, so a long list never holds up a tap.
   On the board screen the one board is busy with the play, so it is lent out: a frozen copy of the play stands in front while
   the stills are drawn, and the play is drawn again when they are done. */
const thumbCache = new Map(), thumbJobs = []; let thumbN = 0, thumbTimer = 0, lent = null;
function makeThumb(sport, spec){
  const out = {html:"", steps:0, total:0};
  try {
    const body = spec.visual === "body" || !SPORT[sport].field;
    const b = body ? buildBody(spec, sport) : buildBoard(spec, sport);
    if (!(body ? b.figures.length : b.players.length)) return out;
    renderVisual(b);
    const k = Math.min(1, V.steps.length - 1);
    if (V.steps.length) clock.seek(V.starts[k] + V.steps[k].dur * 0.999);
    const copy = svg.cloneNode(true), n = ++thumbN;
    copy.removeAttribute("id"); copy.removeAttribute("role"); copy.removeAttribute("aria-label"); copy.setAttribute("aria-hidden", "true"); copy.setAttribute("focusable", "false");
    /* (a still is a picture: nothing in it takes the keyboard) */
    copy.querySelectorAll("[tabindex]").forEach(e => { e.removeAttribute("tabindex"); e.removeAttribute("role"); e.removeAttribute("aria-label"); });
    out.html = `<div class="${boardEl.className.replace(/\b(editing|mk-\w+|lent|more|swiped)\b/g, "")} thumb" style="${esc(boardEl.getAttribute("style") || "")}">${copy.outerHTML.replace(/(id="|url\(#)((?:arr|tee)-[a-z]+)/g, `$1$2-t${n}`)}</div>`;
    out.steps = V.steps.length; out.total = V.total;
  } catch (e) {}
  return out;
}
function wantThumb(host, key, sport, spec, done){
  const put = th => { host.innerHTML = th.html; host.classList.toggle("empty", !th.html); if (done) done(th); };
  if (thumbCache.has(key)) return put(thumbCache.get(key));
  thumbJobs.push({key, sport, spec, put});
  if (!thumbTimer) thumbTimer = setTimeout(pumpThumbs, 30);
}
function lendBoard(){
  if (lent || state.screen !== "board") return;
  const ran = clock.running;
  setPlaying(false); mkDragEnd(); hidePop();
  const area = $("#boardArea"), ghost = boardEl.cloneNode(true);
  ghost.removeAttribute("id"); ghost.querySelectorAll("[id]").forEach(e => e.removeAttribute("id")); ghost.classList.add("ghost"); ghost.setAttribute("aria-hidden", "true");
  area.style.height = area.offsetHeight + "px"; area.appendChild(ghost); ghost.scrollLeft = boardEl.scrollLeft;
  lent = {ghost, t:clock.t, left:boardEl.scrollLeft, ran}; boardEl.classList.add("lent"); $("#scrBoard").classList.add("busy");
  Maker.hold = true; thumbing = true;
}
/* quiet: the board is being left, so the play is not drawn again */
function giveBack(quiet){
  if (!lent) return;
  const {ghost, t, left, ran} = lent; lent = null; thumbing = false; Maker.hold = false;
  boardEl.classList.remove("lent"); $("#scrBoard").classList.remove("busy");
  if (!quiet) { redrawPlay(t); boardEl.scrollLeft = left; if (ran && V && t < V.total - 0.01) setPlaying(true); }
  ghost.remove(); $("#boardArea").style.height = "";
}
function pumpThumbs(){
  thumbTimer = 0;
  if (!thumbJobs.length) return giveBack();
  lendBoard();
  const t0 = performance.now();
  while (thumbJobs.length && performance.now() - t0 < 10) {
    const j = thumbJobs.shift();
    if (!thumbCache.has(j.key)) thumbCache.set(j.key, makeThumb(j.sport, j.spec));
    if (lent) boardEl.classList.add("lent");   // (drawing a still gives the board its own classes back)
    j.put(thumbCache.get(j.key));
  }
  if (thumbJobs.length) { thumbTimer = setTimeout(pumpThumbs, 16); return; }
  if (lent) giveBack(); else { showEmptyVisual(); heroStart(); }
}
function dropThumbJobs(){ thumbJobs.length = 0; if (thumbTimer) { clearTimeout(thumbTimer); thumbTimer = 0; } }
const allTopics = k => { const seen = new Map(); Object.values((CONTENT[k] && CONTENT[k].topics) || {}).forEach(list => (list || []).forEach(t => { if (t && t.id && !seen.has(t.id)) seen.set(t.id, t); })); return [...seen.values()]; };

/* 1. the hub */
function renderHome(){
  heroStop(); dropThumbJobs();
  const g = $("#sportGrid"); g.innerHTML = "";
  const chips = $("#sportChips"); chips.innerHTML = "";
  SPORTS.forEach(sp => {
    /* the card shows the sport's chosen play, or failing that its first play that is drawn from above */
    const all = allTopics(sp.key), flat = t => t.lesson && t.lesson.board && t.lesson.board.visual !== "body";
    const play = sp.field ? all.find(t => t.id === HUB_PLAY[sp.key] && flat(t)) || all.find(t => !(CONTENT[sp.key].topics.basics || []).includes(t) && flat(t)) : null;
    if (play) {
      const b = document.createElement("button"); b.type = "button"; b.className = "sport"; b.dataset.sport = sp.key;
      const art = document.createElement("div"); art.className = "art empty"; art.style.setProperty("--tint", sp.color);
      const t = document.createElement("b"); t.textContent = sp.name; const n = document.createElement("span"); n.textContent = `${all.length} plays`;
      b.append(art, t, n); b.addEventListener("click", () => pickSport(sp.key)); g.appendChild(b);
      wantThumb(art, "hub:" + sp.key, sp.key, atLevel(play.lesson.board, levelOf(sp, play)));
      return;
    }
    /* a sport with no play to show is a plain chip under the grid */
    const b = document.createElement("button"); b.type = "button"; b.className = "sport-chip"; b.dataset.sport = sp.key; b.textContent = sp.name;
    b.addEventListener("click", () => pickSport(sp.key)); chips.appendChild(b);
  });
  /* (the play in action starts once the stills are drawn: they are drawn on the same board) */
  if (!thumbJobs.length) heroStart();
}
/* each sport names its own levels of play and lesson lists in content/<sport>.json. A level is no longer something the viewer
   picks: a lesson that only holds at some levels says so on its row, and is drawn with that level's lines. */
SPORTS.forEach(s => { const C = CONTENT[s.key]; if (C && Array.isArray(C.levels) && C.levels.length) s.levels = C.levels.slice(); });
function goalsFor(sp){ const C = CONTENT[sp.key]; return C && Array.isArray(C.tabs) ? C.tabs : []; }
const firstGoal = sp => goalsFor(sp)[0].key;
const topLevel = sp => sp.levels[sp.levels.length - 1];
const levelOf = (sp, tp) => Array.isArray(tp.levels) && tp.levels.length && sp.levels[tp.levels[tp.levels.length - 1]] || topLevel(sp);
/* a diagram is drawn with the lines of its level (hash marks, the lane, the arc, the pool), unless it names its own */
const atLevel = (spec, level) => spec && typeof spec === "object" && !spec.lines && spec.visual !== "body" ? {...spec, lines: linesFor(level || state.level)} : spec;
function setSport(k){
  state.sport = k; state.board = null; state.cur = null;
  const sp = SPORT[k];
  state.level = topLevel(sp);
  state.goal = state.tabs[k] || firstGoal(sp);
}
/* a sport opens on its board, with the play that stands for it on the hub already loaded (or the play that was asked for) */
function pickSport(k, tp){
  setSport(k); show("board");
  const sp = SPORT[k], all = allTopics(k);
  const first = tp || all.find(t => t.id === HUB_PLAY[k]) || (CONTENT[k].topics[state.goal] || [])[0] || all[0];
  { const C = CONTENT[k].topics, home = Object.keys(C).find(g => (C[g] || []).includes(first)); if (home && (tp || !state.tabs[k])) state.goal = home; }
  setLib("lessons");
  if (first) loadLesson(first, true);
}

/* ----- the side list ----- */
const LIB = [["lessons", "Presets"], ["lineups", "Line-ups"], ["mine", "My plays"]];
/* the line-ups are the editor's, so they are there for a play of the viewer's own */
const libShown = k => k === "lineups" ? state.edit : true;
function setLib(tab){
  if (!libShown(tab)) tab = "lessons";
  state.lib = tab;
  const tb = $("#libTabs"); tb.innerHTML = "";
  LIB.filter(([k]) => libShown(k)).forEach(([k, name]) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(k === tab)); b.dataset.tab = k; b.textContent = name; b.addEventListener("click", () => setLib(k)); tb.appendChild(b); });
  $("#tabs").hidden = tab !== "lessons";
  $("#paneLessons").hidden = tab !== "lessons"; $("#paneLineups").hidden = tab !== "lineups"; $("#paneMine").hidden = tab !== "mine";
  renderLib();
}
function renderLib(){
  if (state.screen !== "board" || !state.sport) return;
  /* the tabs follow the play on the board (the line-ups come with a play of the viewer's own) */
  if ($("#libTabs").children.length !== LIB.filter(([k]) => libShown(k)).length) { setLib(state.lib); return; }
  if (state.lib === "lessons") renderLessons();
  else if (state.lib === "lineups") renderLineups();
  else renderMine();
}
function topicRow(title, desc, onOpen){
  const b = document.createElement("button"); b.type = "button"; b.className = "topic";
  const art = document.createElement("div"); art.className = "art empty";
  const d = document.createElement("div"); d.className = "tx"; const t = document.createElement("b"); t.textContent = title; d.appendChild(t);
  if (desc) { const s = document.createElement("span"); s.textContent = desc; d.appendChild(s); }
  const meta = document.createElement("small"); d.appendChild(meta);
  b.append(art, d); b.addEventListener("click", onOpen);
  return {b, art, meta};
}
/* the preset plays of one list: a picture, the standard name and one line each */
function renderLessons(){
  const sp = SPORT[state.sport], goals = goalsFor(sp);
  if (!goals.some(g => g.key === state.goal)) state.goal = goals[0].key;
  const tb = $("#tabs"); tb.innerHTML = "";
  goals.forEach(g => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", String(g.key === state.goal)); b.textContent = g.title;
    b.addEventListener("click", () => { state.goal = g.key; state.tabs[sp.key] = g.key; renderLessons(); }); tb.appendChild(b); });
  const list = $("#topicList"); list.innerHTML = "";
  (CONTENT[sp.key].topics[state.goal] || []).forEach(tp => {
    const row = topicRow(tp.title, tp.desc || "", () => loadLesson(tp)), spec = tp.lesson && tp.lesson.board;
    row.b.dataset.id = tp.id;
    if (state.cur && state.cur.from === tp.id) row.b.classList.add("on");
    if (spec) { wantThumb(row.art, "t:" + sp.key + ":" + tp.id, sp.key, atLevel(spec, levelOf(sp, tp))); }
    else row.b.classList.add("plain");
    list.appendChild(row.b);
  });
  /* where the list scrolls on its own (a laptop), the lesson on the board is brought into view */
  { const on = list.querySelector(".topic.on"), pane = $("#paneLessons"); if (on && pane.scrollHeight > pane.clientHeight + 4) pane.scrollTop = Math.max(0, on.offsetTop - list.offsetTop - 70); }
}
/* the line-ups (and the field) of the play on the board */
function renderLineups(){
  const ok = Maker.on, note = $("#lineupNote");
  $("#mkSetupBody").hidden = !ok; note.hidden = ok;
  if (ok) mkPaintSetup();
  else note.textContent = canMake(state.sport) ? "This diagram only plays: it is not drawn from above, so there is nothing to line up. Load another play, or create a new one." : `${SPORT[state.sport].name} plays only play here: this board cannot be rearranged yet.`;
}
function renderMine(){
  const sp = SPORT[state.sport], list = $("#mineList"); list.innerHTML = "";
  if (!canMake(sp.key)) { const p = document.createElement("p"); p.className = "note"; p.textContent = `${sp.name} plays only play here: this board cannot be rearranged yet, so there are no plays of your own to keep.`; list.appendChild(p); return; }
  mkList(sp, list);
}
/* the play's name over the board and what it is about under the timeline: read them, or (with the editor out) write them */
function renderAbout(){
  const it = Maker.it, cur = state.cur || {}, on = Maker.on, t = state.screen === "board" ? playTitle() : "";
  $("#playTitle").textContent = t; $("#playTitle").hidden = on || !t; $("#mkTitle").hidden = !on;
  const text = it ? it.text : cur.text || "", lead = (it ? it.desc : cur.desc) || "", body = $("#lessonBody");
  body.innerHTML = text.trim() ? md(text) : "";
  if (lead) { const p = document.createElement("p"); p.className = "lead"; p.textContent = lead; body.prepend(p); }
  { const sn = sourcesNode(it ? it.sources : cur.sources); if (sn) body.appendChild(sn); }
  body.hidden = on; $("#wordsForm").hidden = !on;
  $("#about").hidden = !t || (!on && !body.textContent.trim());
}

/* ----- the play on the board ----- */
function buildAny(spec, level){
  if (!spec || typeof spec !== "object") return null;
  const sp = SPORT[state.sport];
  if (spec.visual === "body" || !sp.field) { const b = buildBody(spec, state.sport); return b.figures.length ? b : null; }
  const b = buildBoard(atLevel(spec, level), state.sport); return b.players.length ? b : null;
}
/* the play is taken off the board (kept first, if it is one of the viewer's own) */
function closePlay(){ mkLeave(); state.board = null; state.cur = null; clearTimeout(mkNote.t); $("#saveNote").textContent = ""; }
/* the play as it stands is drawn again: after the board was lent out for stills */
function redrawPlay(t){
  /* (the editor draws the end of its open step; a play that was part-way through goes back to where it was) */
  if (Maker.it) { mkRender(); mkPaint(); if (V && Math.abs(num(t, 0) - clock.t) > 1e-3) clock.seek(clamp(num(t, 0), 0, V.total));
    /* (the handles are sized from the picture on screen, which has only just come back) */
    requestAnimationFrame(() => { if (Maker.on && !Maker.drag) mkHandles(); }); return; }
  if (state.board) { renderVisual(state.board); clock.seek(clamp(num(t, 0), 0, V.total)); } else showEmptyVisual("", false, true);
  tlRender();
}
/* a play that was just loaded runs once the lists have their stills, unless the viewer has already taken hold of it */
function autoPlay(){
  if (reduceMotion) return;
  const cur = state.cur; let tries = 0;
  const go = () => {
    if (state.cur !== cur || state.screen !== "board" || Maker.drag || TL.drag || !ioBox.hidden) return;
    if (lent || thumbJobs.length) { if (++tries < 60) setTimeout(go, 150); return; }
    if (!V || !V.steps.length || clock.running || clock.t > 0.01) return;
    if (Maker.on && (Maker.step || Maker.sel || Maker.hist.length)) return;
    setPlaying(true);
  };
  setTimeout(go, 500);
}
/* where a starter lesson's rules and numbers come from: the name is shown, the address is only the link */
function sourcesNode(list){
  const ok = (Array.isArray(list) ? list : []).filter(x => x && typeof x.name === "string" && x.name.trim() && /^https:\/\//.test(x.url || "")).slice(0, 3);
  if (!ok.length) return null;
  const p = document.createElement("p"); p.className = "sources"; p.append(ok.length > 1 ? "Sources: " : "Source: ");
  ok.forEach((x, i) => { if (i) p.append("; "); const a = document.createElement("a"); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = x.name.trim(); p.appendChild(a); });
  return p;
}
/* A starter lesson is loaded into the board. One drawn from above arrives as a copy that can be changed straight away: nothing
   is kept until the viewer saves it. A stick-figure diagram, a track diagram or a lesson told in words only plays. */
function loadLesson(tp, quiet){
  const sp = SPORT[state.sport], L = tp.lesson, level = levelOf(sp, tp);
  closeIo(); closePlay(); giveBack(true);
  state.level = level;
  state.cur = {from:tp.id, title:tp.title, desc:tp.desc || "", text:L.text || "", sources:L.sources, tag:""};
  let b = null; try { b = L.board ? buildAny(L.board, level) : null; } catch (e) { b = null; }
  if (b && b.visual === "field" && canMake(sp.key)) {
    const entry = madeClean({sport:sp.key, level, title:tp.title, desc:tp.desc || "", text:(L.text || "").trim(), board:b.spec});
    if (entry) { entry.from = tp.id; entry.sources = L.sources; openMaker(entry, false); }
  }
  if (!Maker.it) { mkMode(false); state.board = b; if (b) renderVisual(b); else showEmptyVisual("", false, true); tlRender(); }
  renderCrumbs();
  renderLib();
  autoPlay();
  if (!quiet) toBoard();
}
