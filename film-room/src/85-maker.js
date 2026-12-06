/* ================= The lesson maker ================= */
/* The board is a clipboard: any play drawn from above can be changed on it. Drag players to where they start, add steps, drag a
   player to draw their move, pass the ball, caption each step and write the words. A starter lesson arrives as a copy that is
   only kept once the viewer saves it; a play of the viewer's own is kept in this browser as they go (84-made.js) and can be
   handed to someone else as a file or a code. Paused, the board shows the end of the step that is open, so a drag always says
   "this is where they end up"; the timeline under the board (86-timeline.js) opens a step, stretches it and scrubs through. */
const Maker = {on:false, it:null, kept:false, step:0, sel:null, hist:[], redo:[], drag:null, dirty:false, saveT:0, team:"a", layer:null, hs:[], hitR:1, drawn:false, playing:false};
const MK_STEPS = MAX_STEPS;
/* the viewer has put away the tip about asking Claude */
const TIP_KEY = "filmroom.tip.claude";
const MK_KINDS = {route:"Run or route", run:"Carry or sprint (heavy line)", block:"Block or screen", drop:"Drop back or shift (dashed)", dribble:"Dribble (zigzag)"};
const MK_FIELDS = {
  soccer:{key:"pitch", label:"Pitch", opts:[["", "Full size"], ["9v9", "9 a side"], ["7v7", "7 a side"]]},
  baseball:{key:"diamond", label:"Diamond", opts:[["", "90 ft bases"], ["60", "60 ft bases"]]},
  basketball:{key:"full", label:"Court", opts:[["", "Half court"], ["1", "Whole court"]]},
  golf:{key:"hole", label:"Hole", opts:[["", "Par 4"], ["dogleg_left", "Par 4, bends left"], ["par5", "Par 5"], ["par3", "Par 3"]]}
};

/* ----- in and out ----- */
function newLesson(sport, level){
  const sp = SPORT[sport], lv = sp.levels.includes(level) ? level : sp.levels[sp.levels.length - 1];
  return {id:newId(), sport, level:lv, title:"", desc:"", text:"", board:seedBoard(sport, lv), at:Date.now()};
}
/* a play goes on the board. kept: it is one of the viewer's own, so every change is saved as it is made */
function openMaker(entry, kept){
  if (!entry || !canMake(entry.sport)) return;
  if (state.sport !== entry.sport) setSport(entry.sport);
  if (state.screen !== "board") show("board");
  mkLeave(); giveBack(true);
  state.level = entry.level;
  if (!state.cur || kept) state.cur = {from:null, title:entry.title, desc:entry.desc, text:entry.text, sources:entry.sources, tag:""};
  if (kept) state.book[entry.sport] = bookOf(entry);
  Object.assign(Maker, {it:entry, kept:!!kept, step:0, sel:null, hist:[], redo:[], dirty:false, drawn:false, playing:false});
  mkMode(state.edit);
  $("#mkTitle").value = entry.title; $("#mkDesc").value = entry.desc; $("#mkText").value = entry.text;
  $("#mkSaved").textContent = "";
  mkRender(); mkPaint();
}
/* a play with nothing drawn yet (a new play: the line-ups and no steps). Claude is asked to create it, not to change it. */
const mkEmpty = it => !!it && !(it.board.steps || []).length;
function mkTip(){ $("#aiTipSay").textContent = mkEmpty(Maker.it) ? "ask Claude to create the play for you, then open what it writes." : "ask Claude to change this play for you, then open what it writes."; }
/* on: the play on the board can be changed, so the tools and handles are out. A play that can be changed is still only
   watched until the viewer presses Edit (state.edit): then Maker.it is on the board and Maker.on is false. */
function mkMode(on){
  Maker.on = !!(on && Maker.it);
  $("#tl").classList.toggle("editing", Maker.on);
  $("#aiTip").hidden = !Maker.on || !!lsGet(TIP_KEY, 0); mkTip();
  $("#saveBtn").hidden = $("#exportBtn").hidden = !state.edit; $("#newBtn").hidden = !state.edit || !canMake(state.sport);
  $("#saveBtn").disabled = $("#exportBtn").disabled = !Maker.on;
  $("#saveBtn").classList.toggle("need", Maker.on && !Maker.kept && Maker.dirty);
  { const b = $("#editBtn"); b.textContent = state.edit ? "Done" : "Edit"; b.setAttribute("aria-pressed", String(!!state.edit)); b.disabled = !state.edit && !Maker.it;
    b.title = b.disabled ? "This diagram only plays" : state.edit ? "Put the editor away" : "Move the players, draw routes, change the timing"; }
  $("#editBar").hidden = !Maker.on;
  boardEl.classList.toggle("editing", Maker.on);
  if (!Maker.on) { $("#mkAdd").innerHTML = ""; $("#mkHint").textContent = ""; $("#mkSel").hidden = true; $("#mkStepBox").hidden = true;
    $("#mkSaved").textContent = Maker.it && Maker.dirty && !Maker.kept ? "Your changes are not saved yet. Press Edit, then Save, to keep them." : ""; }
}
/* the editor comes out, or is put away. The play stays on the board, at the moment it was showing. */
function setEdit(on){
  on = !!on; if (state.edit === on) return;
  state.edit = on; closeIo(); setPlaying(false);
  const t = clock.t;
  if (Maker.it) {
    mkDragEnd(); Maker.sel = null;
    /* the step on screen is the one that opens: the start of the play is the set-up */
    Maker.step = !on || !V || !V.steps.length || t <= 0.001 ? 0 : t >= V.total - 1e-3 ? V.steps.length : stepAt(t).i + 1;
    mkMode(on); mkRender(); mkPaint();
    if (!on && V) clock.seek(clamp(t, 0, V.total));
  } else mkMode(on);
  renderCrumbs(); setLib(state.lib);
}
$("#editBtn").addEventListener("click", () => setEdit(!state.edit));
function mkLeave(){
  if (!Maker.it) return;
  if (!Maker.kept && Maker.hist.length) mkLost(JSON.parse(JSON.stringify(Maker.it)));
  mkSaveNow();
  mkDragEnd();
  if (Maker.layer) { Maker.layer.remove(); Maker.layer = null; }
  boardEl.classList.remove("editing", "mk-start", "mk-off", "mk-play");
  Maker.it = null; Maker.kept = false; Maker.drawn = false;
  mkMode(false);
}

/* ----- keeping it ----- */
/* A preset that was changed and then left without Save is not thrown away at once: a line above the board offers to keep it. */
function mkLost(entry){
  const bar = $("#lostBar"); bar.innerHTML = ""; bar.hidden = !entry; if (!entry) return;
  const p = document.createElement("p"); p.textContent = `Your changes to “${entry.title || "Untitled play"}” were not saved.`;
  const keep = mkBtn("Keep them in my playbook", "mk-go", () => { entry.id = newId(); entry.at = Date.now(); entry.book = curBook(entry.sport); const ok = saveMade(entry); mkLost(null); mkNote(ok ? "Kept in your playbook" : "This browser would not save it"); setLib(state.lib); });
  bar.append(p, keep, mkBtn("Discard", "mk-btn", () => mkLost(null)));
}
/* a short word beside Save, where the eye is when it is pressed */
function mkNote(text){
  const n = $("#saveNote"), b = $("#saveBtn"), ok = /^(Saved|Kept)/.test(text); n.textContent = text; if (ok) b.textContent = "Saved";
  clearTimeout(mkNote.t); mkNote.t = setTimeout(() => { n.textContent = ""; b.textContent = "Save"; }, 3200);
}
function mkTouch(){
  Maker.dirty = true; clearTimeout(Maker.saveT); Maker.saveT = setTimeout(mkSaveNow, 400);
  $("#saveBtn").classList.toggle("need", !Maker.kept);
  if (!Maker.kept) $("#mkSaved").textContent = "Changed. Press Save to keep your version in your playbook.";
}
function mkSaveNow(){
  clearTimeout(Maker.saveT); Maker.saveT = 0;
  const it = Maker.it; if (!it || !Maker.dirty) return;
  it.board.title = it.title;
  /* a starter lesson that was changed is the viewer's to keep or not: Save (in the ribbon) keeps it */
  if (!Maker.kept) { $("#mkSaved").textContent = "Changed. Press Save to keep your version in your playbook."; return; }
  it.at = Date.now();
  const ok = saveMade(JSON.parse(JSON.stringify(it)));
  Maker.dirty = !ok;
  $("#mkSaved").textContent = ok ? "Saved in this browser" : "This browser would not save it. Export it to keep it.";
}
/* one change to the board: remembered for Undo, drawn, saved */
/* (merge: a name for a run of changes that Undo should take back together, such as the letters typed into one box) */
function mkEdit(fn, merge){
  const it = Maker.it, before = JSON.stringify({b:it.board, t:it.text});
  fn(it.board, it);
  if (JSON.stringify({b:it.board, t:it.text}) !== before) {
    const same = merge && Maker.merge === merge && Date.now() - Maker.mergeAt < 4000;
    if (!same) { Maker.hist.push(before); if (Maker.hist.length > 60) Maker.hist.shift(); }
    Maker.merge = merge || null; Maker.mergeAt = Date.now(); Maker.redo = []; mkTouch(); }
  if ($("#mkText").value !== it.text) $("#mkText").value = it.text;
  mkRender(); mkPaint();
}
/* Undo takes back the last change, Redo puts it back: one step at a time, as far back as the play was when it was loaded */
function mkBack(from, to){
  const last = from.pop(), it = Maker.it; if (!last || !it) return;
  to.push(JSON.stringify({b:it.board, t:it.text}));
  const v = JSON.parse(last); it.board = v.b; it.text = v.t; $("#mkText").value = it.text;
  { const sel = Maker.sel; if (sel && !(sel.kind === "player" ? it.board.players.some(q => q.id === sel.id) : sel.kind === "note" ? it.board.notes[sel.i] : it.board.zones[sel.i])) Maker.sel = null; }
  if (Maker.step > it.board.steps.length) Maker.step = it.board.steps.length;
  Maker.merge = null; mkTouch(); mkRender(); mkPaint();
}
function mkUndo(){ if (Maker.on) mkBack(Maker.hist, Maker.redo); }
function mkRedo(){ if (Maker.on) mkBack(Maker.redo, Maker.hist); }
document.addEventListener("keydown", e => {
  if (!Maker.on || !(e.ctrlKey || e.metaKey) || e.altKey || e.target.closest("input,textarea,select,[contenteditable]")) return;
  const k = e.key.toLowerCase();
  if (k === "z") { e.preventDefault(); if (e.shiftKey) mkRedo(); else mkUndo(); }
  else if (k === "y") { e.preventDefault(); mkRedo(); }
});

/* ----- the board ----- */
/* the time the board is held at: the start, or the end of the step being edited */
function mkTime(){
  const n = V ? V.steps.length : 0, k = Math.min(Maker.step, n);
  return !k ? 0 : k === n ? V.total : V.starts[k-1] + V.steps[k-1].dur * 0.9999;
}
function mkRender(){
  const it = Maker.it, keep = boardEl.scrollLeft, again = Maker.drawn;
  mkTip();
  const b = buildBoard({...it.board, title: it.title || "Your play", lines: linesFor(it.level)}, it.sport);
  if (Maker.step > b.steps.length) Maker.step = b.steps.length;
  /* (a fresh drawing starts its clock at zero: the listener below must not read that as the viewer scrubbing back to the start) */
  Maker.hold = true; state.board = b; renderVisual(b); Maker.drawn = true;
  boardEl.classList.toggle("editing", Maker.on); boardEl.classList.toggle("mk-start", Maker.on && Maker.step === 0); boardEl.classList.remove("mk-off", "mk-play");
  clock.seek(Maker.on ? mkTime() : 0); Maker.hold = false; Maker.playing = false;
  mkHandles();
  /* a fresh drawing centres a wide field on a phone; keep the part the viewer was working on in view instead */
  if (again) requestAnimationFrame(() => { boardEl.scrollLeft = keep; });
}
function mkSnap(){ Maker.hold = true; clock.pause(); clock.seek(mkTime()); Maker.hold = false; Maker.playing = false; boardEl.classList.remove("mk-off", "mk-play"); mkHandles(); mkSay(); }
function mkGoStep(k){ Maker.step = k; boardEl.classList.toggle("mk-start", k === 0); mkSnap(); mkPaint(); }
/* the playback bar still works here. While it plays the handles step aside. Playing or scrubbing never changes which step is
   being edited (only pressing a step does): the first touch on the board afterwards goes back to it. */
clock.on(() => {
  if (!Maker.on || !V || Maker.drag || Maker.hold) return;
  if (clock.running) { if (!Maker.playing) { Maker.playing = true; boardEl.classList.add("mk-play"); mkSay();
      const k = Maker.step; if (k && k < V.steps.length && Math.abs(clock.t - mkTime()) < 0.05) { Maker.hold = true; clock.seek(V.starts[k-1]); Maker.hold = false; } } return; }
  const ran = Maker.playing, was = boardEl.classList.contains("mk-off");
  Maker.playing = false; boardEl.classList.remove("mk-play");
  boardEl.classList.toggle("mk-off", Math.abs(clock.t - mkTime()) > 1e-3);
  if (ran || was !== boardEl.classList.contains("mk-off")) mkSay();
});
/* a point on the screen, in the field's own units */
function mkWorld(ev){
  const m = svg.getScreenCTM(); if (!m) return null;
  const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  return F.rot ? [p.y + B.xr[0], p.x + VIEW[0]] : [p.x, F.flip ? VIEW[1] - p.y : p.y + VIEW[0]];
}
/* nothing can be dragged out of the picture or off the field */
function mkClamp(p){
  const XR = B.xr || F.x, r = F.r * 0.7;
  return [r2(clamp(p[0], Math.max(XR[0], F.x[0]) + r, Math.min(XR[1], F.x[1]) - r)), r2(clamp(p[1], Math.max(VIEW[0], F.yLim[0]) + r * 0.4, Math.min(VIEW[1], F.yLim[1]) - r * 0.4))];
}
const mkDist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const mkAt = id => { const bd = comp && comp.bounds[Math.min(Maker.step, comp.bounds.length - 1)]; return bd ? bd[id] : null; };
const mkBallNow = () => comp ? comp.balls[Math.min(Maker.step, comp.balls.length - 1)] : null;
const mkStepOf = board => Maker.step ? board.steps[Maker.step - 1] : null;
/* the handles drawn over the board for the thing that is picked */
function mkHandles(){
  if (Maker.layer) Maker.layer.remove();
  Maker.layer = null; Maker.hs = [];
  if (!Maker.on || !V || V.kind !== "field") return;
  const g = Maker.layer = el("g", {class:"mk-layer"}, svg), k = Maker.step, sel = Maker.sel, it = Maker.it;
  const m = svg.getScreenCTM(), px = m && m.a ? 1 / Math.abs(m.a) : 0;   // field units per screen pixel
  Maker.px = px; Maker.hitR = Math.max(F.r * 1.5, 20 * px);
  tokens.forEach((tg, id) => {
    if (!tg.querySelector(".mk-hit")) el("circle", {class:"mk-hit", r:Maker.hitR}, tg);
    tg.classList.toggle("mk-sel", !!sel && sel.kind === "player" && sel.id === id);
  });
  noteEls.forEach((n, i) => n.g.classList.toggle("mk-sel", !!sel && sel.kind === "note" && sel.i === i));
  zoneEls.forEach((z, i) => z.g.classList.toggle("mk-sel", !!sel && sel.kind === "zone" && sel.i === i));
  const handle = (cls, at, r, d) => { const [x, y] = T(at[0], at[1]); d.r = r; Maker.hs.push(d); return el("circle", {class:"mk-h " + cls, cx:r2(x), cy:r2(y), r, "data-i":Maker.hs.length - 1}, g); };
  if (ballEl) { const {i, u} = stepAt(clock.t), bp = ballAt(i, u).p, held = mkBallNow() && mkBallNow().holder;
    if (bp) handle("mk-ballhit", bp, held ? F.r * 0.8 : Math.max(F.r * 1.1, 16 * px), {type:"ball", orig:bp}); }
  if (k && sel && sel.kind === "player") {
    const st = it.board.steps[k-1], mv = st && st.moves.find(q => q.id === sel.id), from = comp.bounds[k-1][sel.id];
    if (mv && from) {
      const pts = [from, ...mv.path], wr = Math.max(F.r * 0.5, 8 * px), mr = Math.max(F.r * 0.38, 6 * px);
      if (mv.path.length < 4) for (let j = 0; j < pts.length - 1; j++) handle("mk-mid", [(pts[j][0] + pts[j+1][0]) / 2, (pts[j][1] + pts[j+1][1]) / 2], mr, {type:"mid", id:sel.id, j, orig:[(pts[j][0] + pts[j+1][0]) / 2, (pts[j][1] + pts[j+1][1]) / 2]});
      for (let j = 0; j < mv.path.length - 1; j++) handle("mk-way", mv.path[j], wr, {type:"way", id:sel.id, j, orig:mv.path[j].slice()});
    }
  }
  if (sel && sel.kind === "zone") { const z = it.board.zones[sel.i]; if (z && !z.pts) { const c = [z.x + z.w / 2, z.y + z.h / 2]; handle("mk-size", c, Math.max(F.r * 0.5, 8 * px), {type:"zsize", i:sel.i, orig:c}); } }
}
svg.addEventListener("pointerdown", ev => {
  if (!Maker.on || !V || V.kind !== "field" || Maker.drag || (ev.pointerType === "mouse" && ev.button !== 0)) return;
  /* after a scrub or a play-through, the first touch brings the board back to the step being edited */
  if (clock.running || boardEl.classList.contains("mk-off")) { ev.preventDefault(); mkSnap(); return; }
  const w = mkWorld(ev); if (!w) return;
  /* What is picked up is worked out from where the pointer is, not from the element the browser reports: a finger's touch is
     handed to the nearest thing that looks pressable, which is often the player next to the dot that was meant. */
  const under = document.elementsFromPoint(ev.clientX, ev.clientY), find = cls => under.find(e => e.closest && e.closest(cls)), onLayer = !!ev.target.closest(".mk-layer");
  /* the handles are redrawn for the new pick, unless the finger is on one of them: a touch whose target is taken away is lost,
     so then they are redrawn when the finger lifts */
  const pick = sel => { const was = JSON.stringify(Maker.sel); Maker.sel = sel; if (JSON.stringify(sel) !== was) { if (!onLayer) mkHandles(); mkPaint(); } };
  const player = id => { pick({kind:"player", id}); return {type:"player", id, orig:mkAt(id).slice(), from: Maker.step ? comp.bounds[Maker.step - 1][id] : null}; };
  const px = Maker.px || 0, touch = ev.pointerType === "touch";
  let d = null, best = Infinity;
  Maker.hs.forEach(hd => { if (hd.type === "ball") return; const dd = mkDist(w, hd.orig); if (dd < Math.max(hd.r * 1.5, (touch ? 16 : 9) * px) && dd < best) { best = dd; d = hd; } });
  if (!d) {
    const ball = Maker.hs.find(hd => hd.type === "ball"), held = mkBallNow() && mkBallNow().holder, bd = ball ? mkDist(w, ball.orig) : Infinity;
    /* a ball in someone's hands sits on their shoulder: whichever of the two is nearer the touch is picked up */
    if (ball && bd < ball.r * (touch ? 1.6 : 1) && !(held && mkAt(held) && bd > mkDist(w, mkAt(held)))) d = ball;
  }
  if (!d) {
    let id = null; best = Maker.hitR;
    tokens.forEach((tg, pid) => { const at = mkAt(pid), dd = at ? mkDist(w, at) : Infinity; if (dd < best) { best = dd; id = pid; } });
    if (id != null) d = player(id);
  }
  if (!d && find(".cnote")) {
    const g = find(".cnote").closest(".cnote"), i = noteEls.findIndex(n => n.g === g), n = Maker.it.board.notes[i];
    if (n) { pick({kind:"note", i}); d = {type:"note", i, orig:[n.x, n.y]}; }
  }
  if (!d && find(".zone")) {
    const g = find(".zone").closest(".zone"), i = zoneEls.findIndex(z => z.g === g), z = Maker.it.board.zones[i];
    if (z) { pick({kind:"zone", i}); d = {type:"zone", i, orig:[z.x, z.y]}; }
  }
  if (!d) { pick(null); mkHandles(); mkSay(); return; }
  ev.preventDefault();
  Maker.drag = {...d, start:w, sx:ev.clientX, sy:ev.clientY, moved:false, pos:null};
  window.addEventListener("pointermove", mkDragMove); window.addEventListener("pointerup", mkDragUp); window.addEventListener("pointercancel", mkDragEnd);
});
/* A finger that picked something up must not also scroll the board or the page. The browser does not take touch-action from the
   shapes inside a drawing, so the touch itself is claimed: it arrives just after the pointer event that started the drag. */
["touchstart", "touchmove"].forEach(type => svg.addEventListener(type, ev => { if (Maker.drag && ev.cancelable) ev.preventDefault(); }, {passive:false}));
function mkDragMove(ev){
  const d = Maker.drag; if (!d) return;
  if (!d.moved && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 5) return;
  const w = mkWorld(ev); if (!w) return;
  if (!d.moved) { d.moved = true; if (Maker.layer) Maker.layer.classList.add("mk-dragging"); }
  const pos = d.pos = mkClamp([d.orig[0] + w[0] - d.start[0], d.orig[1] + w[1] - d.start[1]]), [x, y] = T(pos[0], pos[1]);
  const pre = pts => { if (!d.pre) d.pre = el("path", {class:"mk-pre", "stroke-width":F.lw}, Maker.layer); d.pre.setAttribute("d", dPath(pts)); };
  const shift = g => { const [ox, oy] = T(d.orig[0], d.orig[1]); g.setAttribute("transform", `translate(${r2(x - ox)},${r2(y - oy)})`); };
  if (d.type === "player") {
    tokens.get(d.id).setAttribute("transform", `translate(${r2(x)},${r2(y)})`);
    if (d.from) { const st = Maker.it.board.steps[Maker.step - 1], mv = st.moves.find(q => q.id === d.id); pre([d.from, ...(mv ? mv.path.slice(0, -1) : []), pos]); }
  } else if (d.type === "ball") ballEl.setAttribute("transform", `translate(${x},${y}) scale(1)`);
  else if (d.type === "way" || d.type === "mid") {
    const st = Maker.it.board.steps[Maker.step - 1], mv = st.moves.find(q => q.id === d.id), path = mv.path.slice();
    if (d.type === "way") path[d.j] = pos; else path.splice(d.j, 0, pos);
    pre([comp.bounds[Maker.step - 1][d.id], ...path]);
  } else if (d.type === "note") shift(noteEls[d.i].g);
  else if (d.type === "zone") shift(zoneEls[d.i].g);
  else if (d.type === "zsize") { const z = Maker.it.board.zones[d.i], hw = Math.max(Math.abs(pos[0] - z.x), F.r), hh = Math.max(Math.abs(pos[1] - z.y), F.r);
    pre([[z.x - hw, z.y - hh], [z.x + hw, z.y - hh], [z.x + hw, z.y + hh], [z.x - hw, z.y + hh], [z.x - hw, z.y - hh]]); }
}
function mkDragEnd(){
  window.removeEventListener("pointermove", mkDragMove); window.removeEventListener("pointerup", mkDragUp); window.removeEventListener("pointercancel", mkDragEnd);
  const d = Maker.drag; Maker.drag = null;
  if (d && d.moved && Maker.it) mkRender();   // a drag that was called off: put everything back
}
function mkDragUp(){
  const d = Maker.drag; if (!d) return;
  window.removeEventListener("pointermove", mkDragMove); window.removeEventListener("pointerup", mkDragUp); window.removeEventListener("pointercancel", mkDragEnd);
  Maker.drag = null;
  if (!d.moved || !d.pos) {
    if (d.type === "player") mkReveal(".tl-row.trk.cur");
    if (d.type === "way") mkEdit(bd => { const st = mkStepOf(bd), mv = st && st.moves.find(q => q.id === d.id); if (mv && mv.path.length > 1) mv.path.splice(d.j, 1); });
    else mkHandles();
    return; }
  mkDrop(d, d.pos);
  if (d.type === "player" && Maker.step) mkReveal(".tl-row.trk.cur");
}
/* On a phone the board is pinned to the top and the rest scrolls under it: bring something into the part of the screen that is
   free, if it is not there already. (A laptop has the room, so nothing moves.) */
function mkReveal(sel){
  if (innerWidth >= 1000) return;
  const e = typeof sel === "string" ? $(sel) : sel; if (!e || !e.offsetParent) return;
  const film = $(".film"), pinned = getComputedStyle(film).position === "sticky" ? Math.max(0, film.getBoundingClientRect().bottom) : 0, r = e.getBoundingClientRect();
  if (r.top < pinned + 6) scrollBy(0, r.top - pinned - 10);
  else if (r.bottom > innerHeight - 6) scrollBy(0, Math.min(r.top - pinned - 10, r.bottom - innerHeight + 14));
}
/* something was let go at pos: what that means depends on what it is and which step is being edited */
function mkDrop(d, pos){
  const k = Maker.step, near = F.r * 0.7;
  mkEdit(board => {
    const st = mkStepOf(board);
    if (d.type === "player") {
      const p = board.players.find(q => q.id === d.id); if (!p) return;
      if (!st) { p.x = pos[0]; p.y = pos[1]; return; }
      const mv = st.moves.find(q => q.id === d.id), home = mkDist(pos, d.from) < near;
      if (!mv) { if (!home) st.moves.push({id:d.id, path:[pos], kind:"route"}); }
      else if (home && mv.path.length === 1) st.moves = st.moves.filter(q => q !== mv);   // dragged back to where they stood: no move
      else mv.path[mv.path.length - 1] = pos;
    } else if (d.type === "ball") {
      let to = null, best = F.r * 1.7;
      board.players.forEach(p => { const at = mkAt(p.id), dd = at ? mkDist(pos, at) : Infinity; if (p.team !== "ref" && dd < best) { best = dd; to = p.id; } });
      if (!st) board.ball = to ? {holder:to} : {x:pos[0], y:pos[1]};
      else { const was = comp.balls[k-1]; if (to && was && was.holder === to) delete st.ball; else { const at = st.ball ? clamp(num(st.ball.at, 0.3), 0, 0.9) : 0.3; st.ball = to ? {to, at} : {x:pos[0], y:pos[1], at}; } }
    } else if (d.type === "way" || d.type === "mid") {
      const mv = st && st.moves.find(q => q.id === d.id); if (!mv) return;
      const pts = [comp.bounds[k-1][d.id], ...mv.path];
      if (d.type === "mid") { if (mkDist(pos, pts[d.j]) > near && mkDist(pos, pts[d.j+1]) > near) mv.path.splice(d.j, 0, pos); }
      else if (mkDist(pos, pts[d.j]) < near || mkDist(pos, pts[d.j+2]) < near) mv.path.splice(d.j, 1);   // a bend dropped onto its neighbour goes away
      else mv.path[d.j] = pos;
    } else if (d.type === "note") { const n = board.notes[d.i]; if (n) { n.x = pos[0]; n.y = pos[1]; } }
    else if (d.type === "zone") { const z = board.zones[d.i]; if (!z) return;
      if (z.pts) { const dx = pos[0] - d.orig[0], dy = pos[1] - d.orig[1]; z.pts = z.pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]); } else { z.x = pos[0]; z.y = pos[1]; } }
    else if (d.type === "zsize") { const z = board.zones[d.i]; if (z) { z.w = r2(Math.max(Math.abs(pos[0] - z.x), F.r) * 2); z.h = r2(Math.max(Math.abs(pos[1] - z.y), F.r) * 2); } }
  });
}
/* the same move in small steps, for a careful finish or for anyone not using a pointer: one press is half a player's width on the screen */
function mkNudge(sx, sy){
  const sel = Maker.sel, it = Maker.it; if (!sel || !it) return;
  if (clock.running || boardEl.classList.contains("mk-off")) mkSnap();
  const u = F.r, dw = F.rot ? [sy * u, sx * u] : [sx * u, (F.flip ? -sy : sy) * u];
  const orig = sel.kind === "player" ? mkAt(sel.id) : sel.kind === "note" ? (it.board.notes[sel.i] && [it.board.notes[sel.i].x, it.board.notes[sel.i].y]) : (it.board.zones[sel.i] && !it.board.zones[sel.i].pts && [it.board.zones[sel.i].x, it.board.zones[sel.i].y]);
  if (!orig) return;
  const d = sel.kind === "player" ? {type:"player", id:sel.id, orig, from: Maker.step ? comp.bounds[Maker.step - 1][sel.id] : null} : {type:sel.kind, i:sel.i, orig};
  mkDrop(d, mkClamp([orig[0] + dw[0], orig[1] + dw[1]]));
  const again = $(`#mkSel .mk-nudge [data-n="${sx},${sy}"]`); if (again) again.focus();
}
const mkNudgePad = () => { const pad = document.createElement("span"); pad.className = "mk-nudge";
  [["←", -1, 0, "left"], ["↑", 0, -1, "up"], ["↓", 0, 1, "down"], ["→", 1, 0, "right"]].forEach(([t, sx, sy, name]) => { const b = mkBtn(t, "mk-btn sq", () => mkNudge(sx, sy)); b.dataset.n = `${sx},${sy}`; b.setAttribute("aria-label", `Move ${name} a little`); pad.appendChild(b); });
  return mkField("Move a little", pad); };
document.addEventListener("keydown", e => {
  if (!Maker.on || !Maker.sel || Maker.drag) return;
  if (e.key === "Escape") { Maker.sel = null; mkHandles(); mkPaint(); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && !e.target.closest("input,textarea,select,button,[contenteditable]")) {
    e.preventDefault(); const sel = Maker.sel;
    mkEdit(bd => { if (sel.kind === "player") dropPlayer(bd, sel.id); else if (sel.kind === "note") bd.notes.splice(sel.i, 1); else bd.zones.splice(sel.i, 1); Maker.sel = null; });
  }
});

/* ----- the panel ----- */
const mkBtn = (text, cls, on) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = text; b.addEventListener("click", on); return b; };
/* a named control: a real label for a text box or a list, a named group for a row of buttons (a label would press the first one) */
const mkField = (label, node) => { const one = node.matches("input,textarea,.pill-sel"), l = document.createElement(one ? "label" : "div"); l.className = "mk-field"; if (!one) { l.setAttribute("role", "group"); l.setAttribute("aria-label", label); }
  const s = document.createElement("span"); s.textContent = label; l.append(s, node); return l; };
const mkSelect = (opts, cur, on) => { const w = document.createElement("span"); w.className = "pill-sel"; const s = document.createElement("select");
  opts.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; o.selected = v === cur; s.appendChild(o); });
  s.addEventListener("change", () => on(s.value)); w.appendChild(s); return w; };
const mkInput = (val, max, on) => { const i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.value = val; i.addEventListener("change", () => on(i.value)); return i; };
/* a text box that changes the board as it is typed in (k names it, so it keeps the cursor when the box around it is drawn again) */
const mkType = (k, val, max, hint, on) => { const i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.value = val; i.dataset.k = k; if (hint) i.placeholder = hint; i.autocomplete = "off"; i.addEventListener("input", () => on(i.value)); return i; };
/* the letters on a dot, made from a name: the initials of two or three words, or the start of one */
const mkAbbrev = name => { const w = name.trim().split(/[\s-]+/).filter(Boolean); return (w.length > 1 ? w.slice(0, 3).map(x => x[0]).join("") : (w[0] || "").slice(0, 3)).toUpperCase(); };
const mkChips = (opts, cur, on) => { const d = document.createElement("span"); d.className = "mk-chips"; opts.forEach(([v, t]) => { const b = mkBtn(t, "mk-chip", () => on(v)); b.setAttribute("aria-pressed", String(v === cur)); d.appendChild(b); }); return d; };
const mkSide = (Fd, team) => Fd.teamName[team].replace(/\s*\(.*\)$/, "");
/* a spot in the middle of the picture that nobody is standing on */
function mkFreeSpot(){
  const XR = B.xr || F.x, c = [(XR[0] + XR[1]) / 2, (VIEW[0] + VIEW[1]) / 2], gap = F.r * 2.4;
  for (let n = 0; n < 40; n++) {
    const a = n * 2.4, r = gap * Math.sqrt(n) * 0.9, p = mkClamp([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
    if (!B.players.some(q => { const at = mkAt(q.id); return mkDist(p, [q.x, q.y]) < gap || (at && mkDist(p, at) < gap); })) return p;
  }
  return mkClamp(c);
}
function mkShownField(item, list){
  const k = Maker.step, cur = !item.step && !item.until ? "all" : item.step && item.until === item.step ? "only" : item.step && !item.until ? "from" : "set";
  const text = cur === "all" ? "The whole play" : cur === "only" ? `Only step ${item.step}` : cur === "from" ? `From step ${item.step} on` : `Steps ${item.step || 1} to ${item.until}`;
  if (!k) { const s = document.createElement("span"); s.className = "mk-static"; s.textContent = text + (Maker.it.board.steps.length ? ". Go to a step to change this." : ""); return mkField("Shown", s); }
  const opts = [["all", "The whole play"], ["from", `From step ${k} on`], ["only", `Only step ${k}`]]; if (cur !== "all" && !(item.step === k && (cur === "from" || cur === "only"))) opts.unshift(["set", text]);
  const now = cur === "all" ? "all" : item.step === k && cur !== "set" ? cur : "set";
  return mkField("Shown", mkSelect(opts, now, v => mkEdit(board => { const it = board[list][Maker.sel.i]; if (!it || v === "set") return; delete it.step; delete it.until; if (v !== "all") it.step = k; if (v === "only") it.until = k; })));
}
function mkPaintSel(){
  const box = $("#mkSel"), sel = Maker.sel, it = Maker.it, board = it.board, k = Maker.step, Fd = fieldFor(it.sport, board);
  /* the box is drawn again after every change: a text box that was being typed in keeps the cursor */
  const typing = box.contains(document.activeElement) && document.activeElement.dataset.k ? {k:document.activeElement.dataset.k, a:document.activeElement.selectionStart, z:document.activeElement.selectionEnd} : null;
  box.innerHTML = "";
  /* beside the board where there is room (a laptop), under the timeline where there is not (a phone) */
  { const home = innerWidth >= 1000 ? $("#selDock") : $("#mkBoxes"); if (box.parentElement !== home) home.appendChild(box); }
  if (typing) queueMicrotask(() => { const i = box.querySelector(`[data-k="${typing.k}"]`); if (i) { i.focus({preventScroll:true}); try { i.setSelectionRange(typing.a, typing.z); } catch (e) {} } });
  const head = (title, sub) => { const h = document.createElement("div"); h.className = "mk-selhead"; const b = document.createElement("b"); b.textContent = title; h.appendChild(b); if (sub) { const s = document.createElement("small"); s.textContent = sub; h.appendChild(s); } box.appendChild(h); };
  const row = (...nodes) => { const r = document.createElement("div"); r.className = "mk-row"; r.append(...nodes); box.appendChild(r); return r; };
  box.hidden = !sel; if (!sel) return;
  if (sel.kind === "player") {
    const p = board.players.find(q => q.id === sel.id); if (!p) { Maker.sel = null; box.hidden = true; return; }
    head(p.name || `${mkSide(Fd, p.team)} ${p.label}`, p.name ? mkSide(Fd, p.team) : "");
    const me = bd => bd.players.find(x => x.id === Maker.sel.id);
    /* the letters on the dot follow the name until the viewer sets them by hand */
    const setLabel = (bd, m, q, lab) => { lab = lab.trim().slice(0, 4); if (!lab || lab === q.label) return;
      const own = q.id === q.label; q.label = lab;
      /* a player the viewer named is tagged by that name, so the tag follows the label */
      if (own) { const base = lab.replace(/[^A-Za-z0-9_]/g, "") || q.id; let id = base, n = 2; while (id !== q.id && bd.players.some(x => x.id === id)) id = base + n++; if (renamePlayer(m, q.id, id)) Maker.sel = {kind:"player", id}; } };
    row(mkField("Name", mkType("name", p.name || "", 28, "Side judge", v => mkEdit((bd, m) => { const q = me(bd); if (!q) return;
        const was = q.name || "", name = v.replace(/\s+/g, " ").slice(0, 28), auto = /^[ABR]\d+$/.test(q.label) || (was && q.label === mkAbbrev(was));
        if (name.trim()) q.name = name; else delete q.name;
        if (auto && mkAbbrev(name)) setLabel(bd, m, q, mkAbbrev(name)); }, "name:" + p.id))),
      mkField("On the dot", mkType("label", p.label, 4, "", v => mkEdit((bd, m) => { const q = me(bd); if (q) setLabel(bd, m, q, v); }, "label"))));
    row(mkField("What they do", mkType("job", p.job || "", 90, "Their job in this play", v => mkEdit(bd => { const q = me(bd); if (!q) return; const job = v.replace(/\s+/g, " ").slice(0, 90); if (job.trim()) q.job = job; else delete q.job; }, "job:" + p.id))));
    row(mkField("Side", mkChips(["a", "b", "ref"].map(t => [t, mkSide(Fd, t)]), p.team, v => mkEdit(bd => { const q = me(bd); if (q) q.team = v; }))));
    const st = mkStepOf(board), mv = st && st.moves.find(q => q.id === p.id), has = mkBallNow() && mkBallNow().holder === p.id;
    if (st) {
      if (mv) { const kinds = Fd.pool ? {route:"Swim", drop:"Underwater (dashed)"} : Fd.holes ? {route:"Walk"} : MK_KINDS, opts = Object.entries(kinds); if (!kinds[mv.kind]) opts.push([mv.kind, mv.kind[0].toUpperCase() + mv.kind.slice(1)]);
        row(mkField("Their line", mkSelect(opts, mv.kind, v => mkEdit(bd => { const m2 = mkStepOf(bd).moves.find(q => q.id === sel.id); if (m2) m2.kind = v; }))),
          mkBtn("Erase this move", "mk-btn", () => mkEdit(bd => { const s2 = mkStepOf(bd); s2.moves = s2.moves.filter(q => q.id !== sel.id); })));
        /* when in the step they set off and arrive: the same thing as dragging the ends of their bar on the timeline */
        const d0 = clamp(num(mv.delay, 0), 0, 0.8), e0 = clamp(num(mv.end, 1), d0 + 0.15, 1), sec = f => `${+(f * st.dur).toFixed(1)} s`;
        const offs = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].filter(f => f <= e0 - 0.15 + 1e-6), ends = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2].filter(f => f >= d0 + 0.15 - 1e-6);
        if (!offs.includes(d0)) offs.push(d0); if (!ends.includes(e0)) ends.push(e0);
        const setT = (key, v) => mkEdit(bd => { const m2 = mkStepOf(bd).moves.find(q => q.id === sel.id); if (!m2) return; const f = +v; if (key === "delay") { if (f > 0) m2.delay = f; else delete m2.delay; } else if (f < 1) m2.end = f; else delete m2.end; });
        row(mkField("Sets off", mkSelect(offs.sort((x, y) => x - y).map(f => [String(f), f ? sec(f) + " in" : "As the step starts"]), String(d0), v => setT("delay", v))),
          mkField("Arrives", mkSelect(ends.sort((x, y) => y - x).map(f => [String(f), f < 1 ? sec(1 - f) + " early" : "As the step ends"]), String(e0), v => setT("end", v)))); }
      else { const n = document.createElement("p"); n.className = "mk-note"; n.textContent = `Drag ${p.name || p.label}, or use the arrows, to draw where they go in step ${k}.`; box.appendChild(n); }
    }
    const acts = [];
    /* with no ball on the board yet, the first player given it has it from the start; after that a step passes it on */
    const pass = st && !!mkBallNow();
    if (p.team !== "ref" && !has) acts.push(mkBtn(pass ? `Pass ${p.name || p.label} the ball in this step` : `Give ${p.name || p.label} the ball`, "mk-btn", () => mkEdit(bd => { if (pass) mkStepOf(bd).ball = {to:sel.id, at:0.3}; else bd.ball = {holder:sel.id}; })));
    acts.push(mkBtn("Remove this player", "mk-btn", () => mkEdit(bd => { dropPlayer(bd, sel.id); Maker.sel = null; })));
    row(mkNudgePad(), ...acts);
  } else if (sel.kind === "note") {
    const n = board.notes[sel.i]; if (!n) { Maker.sel = null; box.hidden = true; return; }
    head("Label on the board");
    row(mkField("Text", mkType("note", n.text, 24, "", v => mkEdit(bd => { const q = bd.notes[sel.i]; if (q && v.trim()) q.text = v.replace(/\s+/g, " ").slice(0, 24); }, "note:" + sel.i))), mkShownField(n, "notes"));
    row(mkNudgePad(), mkBtn("Remove this label", "mk-btn", () => mkEdit(bd => { bd.notes.splice(sel.i, 1); Maker.sel = null; })));
  } else if (sel.kind === "zone") {
    const z = board.zones[sel.i]; if (!z) { Maker.sel = null; box.hidden = true; return; }
    head("Zone", z.pts ? "" : "Drag it to move it. Drag its corner dot to resize it.");
    row(mkField("Name", mkType("zone", z.label || "", 22, "", v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.label = v.replace(/\s+/g, " ").slice(0, 22); }, "zone:" + sel.i))),
      mkField("Colour", mkChips([["a", mkSide(Fd, "a")], ["b", mkSide(Fd, "b")]], z.team, v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.team = v; }))));
    const r2nd = [mkShownField(z, "zones")];
    if (!z.pts && z.shape !== "relief") r2nd.unshift(mkField("Shape", mkChips([["rect", "Box"], ["ellipse", "Oval"]], z.shape, v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.shape = v; }))));
    row(...r2nd);
    row(...(z.pts ? [] : [mkNudgePad()]), mkBtn("Remove this zone", "mk-btn", () => mkEdit(bd => { bd.zones.splice(sel.i, 1); Maker.sel = null; })));
  }
}
/* the picture is drawn in around everything on the board, with room to move */
function mkFitView(bd, Fd){
  const xs = [], ys = [], take = q => { xs.push(q[0]); ys.push(q[1]); };
  bd.players.forEach(p => take([p.x, p.y])); bd.steps.forEach(s => { s.moves.forEach(m => m.path.forEach(take)); if (s.ball && s.ball.x != null) take([s.ball.x, s.ball.y]); });
  if (bd.ball && bd.ball.x != null) take([bd.ball.x, bd.ball.y]);
  if (!ys.length) return;
  let lo = Math.min(...ys) - Fd.r * 4, hi = Math.max(...ys) + Fd.r * 4; const need = Math.max(Fd.minView, (hi - lo));
  if (hi - lo < need) { const mid = (lo + hi) / 2; lo = mid - need / 2; hi = mid + need / 2; }
  bd.view = [r2(Math.max(lo, Fd.yLim[0] - 4)), r2(Math.min(hi, Fd.yLim[1] + 4))];
  if (Fd.xCenter) bd.cx = r2((Math.min(...xs) + Math.max(...xs)) / 2);
}
const mkPresetName = n => { const t = n.replace(/_/g, " ").replace(/\b(\d)(\d)(\d)(\d)?\b/, (x, a, b, c, d) => [a, b, c, d].filter(Boolean).join("-")); return t[0].toUpperCase() + t.slice(1); };
/* is this side standing exactly in that line-up? */
function teamIs(board, sport, team, name){
  const Fd = fieldFor(sport, board), list = team === "a" ? Fd.a[name] : presetB(Fd, name, board.players.filter(p => p.team === "a"));
  if (!Array.isArray(list)) return false;
  const mine = board.players.filter(p => p.team === team);
  return mine.length === list.length && list.every(q => { const p = mine.find(x => x.id === q.id); return p && Math.abs(p.x - q.x) < 0.02 && Math.abs(p.y - q.y) < 0.02; });
}
function mkPaintSetup(){
  const body = $("#mkSetupBody"), it = Maker.it, board = it.board, sp = SPORT[it.sport], Fd = fieldFor(it.sport, board); body.innerHTML = "";
  const row = (...nodes) => { const r = document.createElement("div"); r.className = "mk-row"; r.append(...nodes); body.appendChild(r); };
  const top = [];
  const fo = MK_FIELDS[it.sport];
  if (fo) top.push(mkField(fo.label, mkSelect(fo.opts, board[fo.key] == null ? "" : String(board[fo.key]), v => mkEdit(bd => {
    const was = fieldFor(it.sport, bd);
    if (!v) delete bd[fo.key]; else bd[fo.key] = fo.key === "diamond" ? 60 : fo.key === "full" ? true : v;
    const now = fieldFor(it.sport, bd);
    if (it.sport === "soccer") scaleBoard(bd, now.pitch.w / was.pitch.w, now.pitch.l / was.pitch.l);
    if (it.sport === "baseball") scaleBoard(bd, now.base / was.base, now.base / was.base);
    if (it.sport === "golf") delete bd.view;
  }))));
  if (top.length) row(...top);
  const teams = [];
  ["a", "b"].forEach(team => { const names = teamPresets(board, it.sport, team); if (!names.length) return;
    /* the line-up a side stands in now is lit; one that was changed by hand lights none */
    const now = names.find(n => teamIs(board, it.sport, team, n)) || "";
    const f = mkField(mkSide(Fd, team), mkChips([...names.map(n => [n, mkPresetName(n)]), ["-", "None"]], board.players.some(p => p.team === team) ? now : "-", v => mkEdit(bd => {
      setTeam(bd, it.sport, team, v === "-" ? null : v);
      if (!bd.ball && Fd.ball && bd.players.some(p => p.id === Fd.ball) && !bd.steps.some(s => s.ball)) bd.ball = {holder:Fd.ball}; Maker.sel = null; })));
    f.classList.add("wide"); teams.push(f); });
  teams.forEach(t => row(t));
  const extra = [];
  if (Fd.refs) { const on = board.players.some(p => p.team === "ref" && !p.name && Fd.refs.some(r => r.id === p.id)); extra.push(mkBtn(on ? "Take the officials off" : "Add the officials", "mk-btn", () => mkEdit(bd => { setTeam(bd, it.sport, "ref", on ? null : "refs"); Maker.sel = null; }))); }
  if (!Fd.fixedView && !Fd.pool) {
    const whole = ["hockey", "baseball", "lacrosse", "ultimate", "handball"].includes(it.sport);
    const pic = [["std", "Usual"], ["fit", "Fit the players"]]; if (whole) pic.push(["all", "Whole field"]);
    extra.push(mkField("Picture", mkChips(pic, !board.view ? "std" : "", v => mkEdit(bd => {
      if (v === "std") { delete bd.view; delete bd.cx; return; }
      if (v === "all") { bd.view = [Fd.yLim[0], Fd.yLim[1]]; return; }
      mkFitView(bd, Fd);
    }))));
  }
  if (extra.length) row(...extra);
}
function mkPaint(){
  const it = Maker.it; if (!it) return;
  const board = it.board, n = board.steps.length, k = Maker.step, Fd = fieldFor(it.sport, board);
  if (!Maker.on) { tlRender(); return; }
  mkSay();
  mkPaintSel();
  const box = $("#mkStepBox"); box.innerHTML = ""; box.hidden = !k;
  if (k) {
    const st = board.steps[k-1];
    const cap = document.createElement("textarea"); cap.rows = 2; cap.maxLength = 140; cap.value = st.caption || ""; cap.placeholder = "What happens in this step?"; cap.id = "mkCap";
    cap.addEventListener("input", () => { st.caption = cap.value.replace(/\s+/g, " ").slice(0, 140); if (V && V.steps[k-1]) { V.steps[k-1].caption = str(st.caption, 140); frame(clock.t); } mkTouch(); });
    box.appendChild(mkField(`Caption for step ${k}`, cap));
    const row = document.createElement("div"); row.className = "mk-row";
    if (st.ball) row.appendChild(mkBtn("Remove this step's pass", "mk-btn", () => mkEdit(bd => { delete bd.steps[k-1].ball; })));
    row.appendChild(mkBtn("Remove this step", "mk-btn", () => mkEdit(bd => {
      bd.steps.splice(k-1, 1);
      /* labels and zones tied to steps keep their place in the story */
      ["zones", "notes"].forEach(list => { bd[list] = bd[list].filter(x => { if (x.step === k && x.until === k) return false; if (x.step > k) x.step--; if (x.until >= k) x.until--; if (x.until != null && (x.until < 1 || (x.step && x.until < x.step))) return false; if (x.step > bd.steps.length) { if (bd.steps.length) x.step = bd.steps.length; else delete x.step; } return true; }); });
      Maker.step = Math.min(k, bd.steps.length); Maker.sel = null; })));
    box.appendChild(row);
  }
  const add = $("#mkAdd"); add.innerHTML = "";
  add.appendChild(mkBtn(Fd.pool ? "Add swimmer" : Fd.holes ? "Add golfer" : "Add player", "chip", () => { if (board.players.length >= 40) return; mkEdit(bd => {
    let i = 1, id; do { id = "A" + i++; } while (bd.players.some(p => p.id === id));
    const [x, y] = mkFreeSpot(); bd.players.push({id, label:id, team:"a", x, y}); Maker.sel = {kind:"player", id}; });
    if (innerWidth >= 1000) { const nm = $('#mkSel [data-k="name"]'); if (nm) nm.focus({preventScroll:true}); } else mkReveal("#mkSel"); }));
  add.appendChild(mkBtn("Add label", "chip", () => { if (board.notes.length >= 10) return; mkEdit(bd => { const [x, y] = mkFreeSpot(); bd.notes.push({x, y, text:"Label"}); Maker.sel = {kind:"note", i:bd.notes.length - 1}; }); }));
  add.appendChild(mkBtn("Add zone", "chip", () => { if (board.zones.length >= 14) return; mkEdit(bd => { const XR = B.xr || F.x, [x, y] = mkClamp([(XR[0] + XR[1]) / 2, (VIEW[0] + VIEW[1]) / 2]);
    bd.zones.push({shape:"rect", x, y, w:r2(Math.max((XR[1] - XR[0]) * 0.22, F.r * 4)), h:r2(Math.max((VIEW[1] - VIEW[0]) * 0.16, F.r * 4)), label:"", team:"a"}); Maker.sel = {kind:"zone", i:bd.zones.length - 1}; }); }));
  const hasBall = !!board.ball || board.steps.some(s => s.ball);
  /* (a pool has no ball to add; one that a lesson put there can still be taken away) */
  if (hasBall) add.appendChild(mkBtn("Remove ball", "chip", () => mkEdit(bd => { bd.ball = null; bd.steps.forEach(s => delete s.ball); })));
  else if (!Fd.pool) add.appendChild(mkBtn("Add ball", "chip", () => mkEdit(bd => { const [x, y] = mkFreeSpot(); bd.ball = {x, y}; Maker.step = 0; })));
  if (state.lib === "lineups") mkPaintSetup();
  $("#mkUndo").disabled = !Maker.hist.length; $("#mkRedo").disabled = !Maker.redo.length;
  tlRender();
}
/* Over the board, one line that says what is being edited and what a drag will do there */
function mkSay(){
  const say = $("#mkHint"); say.textContent = ""; if (!Maker.on) return;
  const board = Maker.it.board, n = board.steps.length, k = Maker.step, sel = Maker.sel, Fd = fieldFor(Maker.it.sport, board);
  const many = Fd.pool ? "swimmers" : Fd.holes ? "the golfer" : "players", one = Fd.pool ? "a swimmer" : Fd.holes ? "the golfer" : "a player";
  const ball = !!board.ball || board.steps.some(s => s.ball);
  let text;
  const where = k ? `step ${k}` : "the set-up", away = Maker.playing || boardEl.classList.contains("mk-off");
  if (away) text = `Touch the board to go back to ${where}.`;
  else if (sel && sel.kind === "player") {
    const p = board.players.find(q => q.id === sel.id), who = p ? p.name || p.label : "them", mv = k && board.steps[k-1] && board.steps[k-1].moves.find(q => q.id === sel.id);
    text = !k ? `Drag ${who} to where they start.` : mv ? `Drag ${who} to move where they end up. Drag a dot to bend the line, tap a corner to remove it. Their bar below sets how fast.` : `Drag ${who} to draw where they go.`;
  }
  else if (sel && sel.kind === "zone") text = "Drag the zone to move it, its corner dot to resize it.";
  else if (sel && sel.kind === "note") text = "Drag the label to move it.";
  else if (!k) text = n ? `Drag ${many} to move where they start. Pick a step to draw where they go.` : `Drag ${many} to where they start, then add the first step.`;
  else text = `Drag ${one} to draw where they go.${ball && !Fd.pool ? Fd.holes ? " Drag the ball to where the shot ends." : " Drag the ball onto a player to pass it." : ""}`;
  const b = document.createElement("b"); b.textContent = Maker.playing ? "Playing" : away ? "Paused" : k ? `Step ${k}` : "Set-up"; say.append(b, " ", text);
}
$("#mkUndo").addEventListener("click", mkUndo); $("#mkRedo").addEventListener("click", mkRedo);
$("#mkTitle").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.title = $("#mkTitle").value.replace(/\s+/g, " ").trim().slice(0, 60); $("#visualTitle").textContent = it.title || "Your play"; svg.setAttribute("aria-label", it.title || "Your play"); renderCrumbs(); mkTouch(); });
$("#mkDesc").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.desc = $("#mkDesc").value.replace(/\s+/g, " ").trim().slice(0, 100); mkTouch(); });
$("#mkText").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.text = $("#mkText").value.slice(0, 4000); mkTouch(); });
/* ----- one of the viewer's own plays goes back on the board ----- */
function openMade(m){
  const it = madeClean(m); if (!it) return;
  closeIo(); closePlay();
  openMaker(it, true);
  renderCrumbs(); renderLib(); autoPlay();
  if (innerWidth < 900) $(".film").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"});
}
/* a new play: the sport's usual line-ups, nothing drawn yet */
function newPlay(){
  const it = newLesson(state.sport, topLevel(SPORT[state.sport])), Fd = fieldFor(it.sport, it.board);
  it.book = curBook(it.sport);
  if (!Fd.fixedView && !Fd.pool) mkFitView(it.board, Fd);
  closeIo(); closePlay(); state.edit = true; openMaker(it, true); renderCrumbs(); setLib("lineups");
  if (innerWidth < 1000) scrollTo(0, 0);
}

/* ----- the playbook: the viewer's own plays for this sport ----- */
/* the playbook that is open for a sport (the first one, until another is picked or a play from another is opened) */
const curBook = k => { const id = state.book[k] || ""; return booksFor(k).some(b => b.id === id) ? id : ""; };
function mkList(sp, list){
  const books = booksFor(sp.key), cur = curBook(sp.key), book = books.find(b => b.id === cur), made = bookPlays(sp.key, cur);
  /* which playbook, and a way to start another */
  const pick = mkSelect(books.map(b => [b.id, b.name]).concat([["+", "New playbook…"]]), cur, v => {
    if (v === "+") { pickSel.value = cur; askName({mode:"book", title:"New playbook", sub:"A playbook is a set of your plays for one sport, kept in this browser. Export it as one file to share it.", label:"The playbook's name", hint:"Red zone, Corner kicks, Under-12s…", go:"Make it",
      done:name => { const id = saveBook(sp.key, null, name); if (id == null) { mkNote("No room for another playbook"); return; } state.book[sp.key] = id; setLib("mine"); }}); return; }
    state.book[sp.key] = v; renderLib();
  });
  const pickSel = pick.querySelector("select"); pickSel.id = "bookPick"; pickSel.setAttribute("aria-label", "Playbook");
  const head = document.createElement("div"); head.className = "mk-listtop book-head"; head.append(pick);
  const top = document.createElement("div"); top.className = "mk-listtop";
  top.append(mkBtn("New play", "mk-go", newPlay), mkBtn("Open a file", "mk-btn", () => openIo("open")));
  list.append(head, top);
  if (!made.length) { const p = document.createElement("p"); p.className = "note"; p.textContent = "Nothing in this playbook yet. Start a new play, change a preset and press Save, or open a file. Plays are kept in this browser."; list.appendChild(p); }
  made.forEach((m, i) => {
    const row = topicRow(m.title || "Untitled play", m.desc || "", () => openMade(m));
    if (Maker.it && Maker.kept && Maker.it.id === m.id) row.b.classList.add("on");
    if (m.board.players && m.board.players.length) wantThumb(row.art, "made:" + m.id + ":" + m.at, sp.key, {...m.board, lines:linesFor(m.level)});
    else row.b.classList.add("plain");
    const wrap = document.createElement("div"); wrap.className = "topic-wrap made"; wrap.appendChild(row.b);
    const name = m.title || "Untitled play";
    const x = mkBtn("×", "topic-x", () => {
      if (!x.dataset.sure) { x.dataset.sure = "1"; x.textContent = "Remove?"; x.classList.add("sure"); setTimeout(() => { delete x.dataset.sure; x.textContent = "×"; x.classList.remove("sure"); }, 3500); return; }
      /* the play on the board stays there, as a copy that is no longer kept */
      if (Maker.it && Maker.it.id === m.id) { clearTimeout(Maker.saveT); Maker.kept = false; Maker.dirty = false; $("#mkSaved").textContent = "Removed from your playbook. Press Save to keep it again."; }
      removeMade(m.id); renderLib();
    });
    x.setAttribute("aria-label", `Remove “${name}”`); x.title = "Remove";
    const acts = document.createElement("div"); acts.className = "made-acts";
    if (state.edit && made.length > 1) wrap.classList.add("sort");
    /* with the editor out, a play can be moved up or down its playbook */
    if (state.edit && made.length > 1) [[-1, "↑", "up"], [1, "↓", "down"]].forEach(([d, sign, word]) => {
      const mv = mkBtn(sign, "topic-x", () => { mkSaveNow(); if (moveMade(m.id, d)) { renderLib(); const again = $(`#mineList .topic[data-id="${m.id}"]`); const same = again && again.parentNode.querySelector(`[data-move="${d}"]`); if (same && !same.disabled) same.focus(); else if (again) again.focus(); } });
      mv.dataset.move = d; mv.disabled = d < 0 ? i === 0 : i === made.length - 1; mv.setAttribute("aria-label", `Move “${name}” ${word}`); mv.title = "Move " + word; acts.append(mv); });
    row.b.dataset.id = m.id;
    acts.append(x); wrap.appendChild(acts); list.appendChild(wrap);
  });
  /* what can be done with the playbook as a whole */
  const foot = document.createElement("div"); foot.className = "mk-listtop book-foot";
  if (made.length) foot.append(mkBtn("Export playbook", "mk-btn sm", () => openIo("export", "book")));
  foot.append(mkBtn("Rename", "mk-btn sm", () => askName({mode:"book", title:"Rename this playbook", label:"The playbook's name", value:book.name, go:"Rename", done:name => { saveBook(sp.key, cur, name); setLib("mine"); }})));
  if (cur) { const rm = mkBtn("Remove playbook", "mk-btn sm", () => {
    if (!rm.dataset.sure) { rm.dataset.sure = "1"; rm.textContent = made.length ? `Remove? Its plays move to ${books[0].name}` : "Remove?"; setTimeout(() => { delete rm.dataset.sure; rm.textContent = "Remove playbook"; }, 4000); return; }
    mkSaveNow(); removeBook(sp.key, cur); if (Maker.it && Maker.kept && Maker.it.book === cur) Maker.it.book = ""; state.book[sp.key] = ""; renderLib(); }); foot.append(rm); }
  { const f = mkBtn("File format", "mk-btn sm", () => openIo("format")); f.classList.add("fmt-here"); foot.append(f); }
  list.append(foot);
  return made.length;
}

/* for the dev tools and tests */
window.__filmroomMaker = {Maker, openMaker, newLesson, newPlay, openMade, madeAll, madeClean, saveMade, lessonCode, readLessonCode, explicitBoard, canMake, readFile, bookCode, booksFor, bookPlays, formatText,
  /* where a player stands on the screen at the step being edited, and the same for the ball */
  spot:id => { const at = mkAt(id); if (!at) return null; const m = svg.getScreenCTM(), [x, y] = T(at[0], at[1]), p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; },
  toScreen:(wx, wy) => { const m = svg.getScreenCTM(), [x, y] = T(wx, wy), p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; }};
