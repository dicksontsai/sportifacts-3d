/* ================= The lesson maker ================= */
/* A viewer builds a lesson of their own on the same board the starter lessons play on: drag players to where they start, add steps,
   drag a player to draw their move, pass the ball, caption each step and write the words. It is kept in this browser as they go
   (84-made.js), plays back through the ordinary lesson screen, and can be handed to someone else as a code.
   The maker is the screen "make": the lesson screen with this panel in place of the words. The board shows the end of the step being
   edited, so a drag always says "this is where they end up". */
const Maker = {on:false, it:null, step:0, sel:null, hist:[], drag:null, dirty:false, saveT:0, team:"a", ctl:null, layer:null, hs:[], hitR:1, drawn:false, playing:false, wordsWas:null};
const MK_STEPS = 6, MK_DURS = [1, 1.5, 2.2, 3, 4, 5, 6];
const MK_KINDS = {route:"Run or route", run:"Carry or sprint (heavy line)", block:"Block or screen", drop:"Drop back or shift (dashed)", dribble:"Dribble (zigzag)"};
const MK_FIELDS = {
  soccer:{key:"pitch", label:"Pitch", opts:[["", "Full size"], ["9v9", "9 a side"], ["7v7", "7 a side"]]},
  baseball:{key:"diamond", label:"Diamond", opts:[["", "90 ft bases"], ["60", "60 ft bases"]]},
  basketball:{key:"full", label:"Court", opts:[["", "Half court"], ["1", "Whole court"]]},
  golf:{key:"hole", label:"Hole", opts:[["", "Par 4"], ["dogleg_left", "Par 4, bends left"], ["par5", "Par 5"], ["par3", "Par 3"]]}
};

$("#makerPane").innerHTML = `
<div class="mk-scroll" id="mkScroll">
  <input type="text" class="mk-title" id="mkTitle" maxlength="60" placeholder="Name your lesson" aria-label="Lesson title">
  <div class="mk-steps" id="mkSteps" role="group" aria-label="The steps of your lesson"></div>
  <p class="mk-hint" id="mkHint"></p>
  <div class="mk-box" id="mkSel" hidden></div>
  <div class="mk-box" id="mkStepBox" hidden></div>
  <div class="mk-row" id="mkAdd"></div>
  <details class="mk-sec" id="mkSetup"><summary>The field and the line-ups</summary><div class="mk-setup" id="mkSetupBody"></div></details>
  <section class="mk-sec">
    <h3>The words</h3>
    <input type="text" id="mkDesc" maxlength="100" placeholder="One line about it, for your list" aria-label="One line about it">
    <textarea id="mkText" rows="7" maxlength="4000" placeholder="Explain what happens and why. Write a player's tag in double square brackets, like [[QB]], and readers can tap it to find that player." aria-label="The words of your lesson"></textarea>
    <div class="mk-row"><button type="button" class="mk-btn" id="mkWords">Ask Claude to write the words</button><button type="button" class="mk-btn" id="mkWordsBack" hidden>Put my words back</button></div>
    <p class="hint" id="mkWordsHint" aria-live="polite"></p>
  </section>
  <section class="mk-sec">
    <h3>Let Claude draw it</h3>
    <p class="mk-note">Describe the play and Claude sets up the board and the steps for you to adjust. You can also ask for a change to what is there.</p>
    <form class="ask" id="mkDraw" autocomplete="off"><textarea id="mkDrawQ" rows="2" placeholder="A give and go down the right side" aria-label="Describe the play"></textarea><button type="submit" class="mk-go" id="mkDrawGo">Draw it</button></form>
    <p class="hint" id="mkDrawHint" aria-live="polite"></p>
  </section>
  <section class="mk-sec">
    <h3>Share or remove</h3>
    <div class="mk-row"><button type="button" class="mk-btn" id="mkCode">Copy the lesson code</button><button type="button" class="mk-btn" id="mkRemove">Remove this lesson</button></div>
    <textarea id="mkCodeBox" rows="3" readonly hidden aria-label="Lesson code"></textarea>
    <p class="mk-note" id="mkCodeNote" hidden></p>
    <div class="mk-row" id="mkSure" hidden><span>Remove it for good?</span><button type="button" class="mk-btn danger" id="mkSureYes">Yes, remove</button><button type="button" class="mk-btn" id="mkSureNo">Keep it</button></div>
  </section>
</div>
<div class="mk-foot"><button type="button" class="mk-btn" id="mkUndo" disabled>Undo</button><span class="hint" id="mkSaved" aria-live="polite"></span><span class="grow"></span><button type="button" class="mk-go" id="mkWatch">Watch it</button></div>`;

/* ----- in and out ----- */
function newLesson(sport, level){
  const sp = SPORT[sport], lv = sp.levels.includes(level) ? level : sp.levels[sp.levels.length - 1];
  return {id:newId(), sport, level:lv, title:"", desc:"", text:"", board:seedBoard(sport, lv), at:Date.now()};
}
function openMaker(entry){
  if (!entry || !canMake(entry.sport)) return;
  if (busy && ctl) ctl.abort();
  dropThumbJobs();
  if (state.sport !== entry.sport) setSport(entry.sport);
  state.level = entry.level; state.goal = "mine"; state.tabs[entry.sport] = "mine"; state.made = null;
  Object.assign(Maker, {it:entry, step:0, sel:null, hist:[], dirty:false, drawn:false, wordsWas:null, playing:false});
  show("make");
  $("#mkTitle").value = entry.title; $("#mkDesc").value = entry.desc; $("#mkText").value = entry.text; $("#mkDrawQ").value = "";
  ["#mkWordsHint","#mkDrawHint","#mkSaved"].forEach(s => $(s).textContent = "");
  $("#mkWordsBack").hidden = true; $("#mkCodeBox").hidden = true; $("#mkCodeNote").hidden = true; $("#mkSure").hidden = true;
  $("#mkSetup").open = !entry.board.steps.length;
  $("#mkScroll").scrollTop = 0;
  mkRender(); mkPaint();
}
/* show() calls these: mkMode whenever the screen changes, mkLeave when the viewer leaves the maker for good */
function mkMode(on){
  Maker.on = !!(on && Maker.it);
  $(".lesson").classList.toggle("making", Maker.on); $("#makerPane").hidden = !Maker.on;
  boardEl.classList.toggle("editing", Maker.on);
  mkCopyBtn();
}
function mkLeave(){
  if (!Maker.it) return;
  mkSaveNow();
  if (Maker.ctl) Maker.ctl.abort();
  mkDragEnd();
  if (Maker.layer) { Maker.layer.remove(); Maker.layer = null; }
  boardEl.classList.remove("editing", "mk-start", "mk-off", "mk-play");
  Maker.it = null; Maker.on = false; Maker.drawn = false;
}

/* ----- keeping it ----- */
function mkTouch(){ Maker.dirty = true; clearTimeout(Maker.saveT); Maker.saveT = setTimeout(mkSaveNow, 400); }
function mkSaveNow(){
  clearTimeout(Maker.saveT); Maker.saveT = 0;
  const it = Maker.it; if (!it || !Maker.dirty) return;
  it.at = Date.now(); it.board.title = it.title;
  const ok = saveMade(JSON.parse(JSON.stringify(it)));
  Maker.dirty = !ok;
  $("#mkSaved").textContent = ok ? "Saved in this browser" : "This browser would not save it. Copy the lesson code to keep it.";
}
/* one change to the board: remembered for Undo, drawn, saved */
function mkEdit(fn){
  const it = Maker.it, before = JSON.stringify({b:it.board, t:it.text});
  fn(it.board, it);
  if (JSON.stringify({b:it.board, t:it.text}) !== before) { Maker.hist.push(before); if (Maker.hist.length > 60) Maker.hist.shift(); mkTouch(); }
  if ($("#mkText").value !== it.text) $("#mkText").value = it.text;
  mkRender(); mkPaint();
}
function mkUndo(){
  const last = Maker.hist.pop(); if (!last) return;
  const v = JSON.parse(last), it = Maker.it; it.board = v.b; it.text = v.t; $("#mkText").value = it.text;
  Maker.sel = null; mkTouch(); mkRender(); mkPaint();
}

/* ----- the board ----- */
/* the time the board is held at: the start, or the end of the step being edited */
function mkTime(){
  const n = V ? V.steps.length : 0, k = Math.min(Maker.step, n);
  return !k ? 0 : k === n ? V.total : V.starts[k-1] + V.steps[k-1].dur * 0.9999;
}
function mkRender(){
  const it = Maker.it, keep = boardEl.scrollLeft, again = Maker.drawn;
  const b = buildBoard({...it.board, title: it.title || "Your lesson", lines: linesFor(it.level)}, it.sport);
  if (Maker.step > b.steps.length) Maker.step = b.steps.length;
  /* (a fresh drawing starts its clock at zero: the listener below must not read that as the viewer scrubbing back to the start) */
  Maker.hold = true; state.board = b; renderVisual(b); Maker.drawn = true;
  boardEl.classList.add("editing"); boardEl.classList.toggle("mk-start", Maker.step === 0); boardEl.classList.remove("mk-off", "mk-play");
  clock.seek(mkTime()); Maker.hold = false; Maker.playing = false;
  mkHandles();
  /* a fresh drawing centres a wide field on a phone; keep the part the viewer was working on in view instead */
  if (again) requestAnimationFrame(() => { boardEl.scrollLeft = keep; });
}
function mkSnap(){ Maker.hold = true; clock.pause(); clock.seek(mkTime()); Maker.hold = false; Maker.playing = false; boardEl.classList.remove("mk-off", "mk-play"); mkHandles(); }
function mkGoStep(k){ Maker.step = k; boardEl.classList.toggle("mk-start", k === 0); mkSnap(); mkPaint(); }
/* the playback bar still works here. While it plays the handles step aside; where it stops is the step being edited. */
clock.on(() => {
  mkCopyBtn();
  if (!Maker.on || !V || Maker.drag || Maker.hold) return;
  if (clock.running) { if (!Maker.playing) { Maker.playing = true; boardEl.classList.add("mk-play"); } return; }
  Maker.playing = false; boardEl.classList.remove("mk-play");
  const off = Math.abs(clock.t - mkTime()) > 1e-3;
  if (off) {
    const n = V.steps.length, k = !n || clock.t <= 0.001 ? 0 : stepAt(clock.t).i + 1;
    if (k !== Maker.step) { Maker.step = k; boardEl.classList.toggle("mk-start", k === 0); mkPaint(); }
  }
  boardEl.classList.toggle("mk-off", Math.abs(clock.t - mkTime()) > 1e-3);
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
    /* a ball in someone's hands sits on top of them: a finger gets the player, a mouse gets whichever is nearer */
    if (ball && bd < ball.r * (touch ? 1.3 : 1) && !(held && mkAt(held) && (touch || bd > mkDist(w, mkAt(held))))) d = ball;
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
  if (!d) { pick(null); return; }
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
  if (!d.moved || !d.pos) { mkHandles(); return; }
  mkDrop(d, d.pos);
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
      else { const was = comp.balls[k-1]; if (to && was && was.holder === to) delete st.ball; else st.ball = to ? {to, at:0.3} : {x:pos[0], y:pos[1], at:0.3}; }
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
document.addEventListener("keydown", e => { if (Maker.on && e.key === "Escape" && Maker.sel && !Maker.drag) { Maker.sel = null; mkHandles(); mkPaint(); } });

/* ----- the panel ----- */
const mkBtn = (text, cls, on) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = text; b.addEventListener("click", on); return b; };
/* a named control: a real label for a text box or a list, a named group for a row of buttons (a label would press the first one) */
const mkField = (label, node) => { const one = node.matches("input,textarea,.pill-sel"), l = document.createElement(one ? "label" : "div"); l.className = "mk-field"; if (!one) { l.setAttribute("role", "group"); l.setAttribute("aria-label", label); }
  const s = document.createElement("span"); s.textContent = label; l.append(s, node); return l; };
const mkSelect = (opts, cur, on) => { const w = document.createElement("span"); w.className = "pill-sel"; const s = document.createElement("select");
  opts.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; o.selected = v === cur; s.appendChild(o); });
  s.addEventListener("change", () => on(s.value)); w.appendChild(s); return w; };
const mkInput = (val, max, on) => { const i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.value = val; i.addEventListener("change", () => on(i.value)); return i; };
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
  const text = cur === "all" ? "The whole lesson" : cur === "only" ? `Only step ${item.step}` : cur === "from" ? `From step ${item.step} on` : `Steps ${item.step || 1} to ${item.until}`;
  if (!k) { const s = document.createElement("span"); s.className = "mk-static"; s.textContent = text + (Maker.it.board.steps.length ? ". Go to a step to change this." : ""); return mkField("Shown", s); }
  const opts = [["all", "The whole lesson"], ["from", `From step ${k} on`], ["only", `Only step ${k}`]]; if (cur !== "all" && !(item.step === k && (cur === "from" || cur === "only"))) opts.unshift(["set", text]);
  const now = cur === "all" ? "all" : item.step === k && cur !== "set" ? cur : "set";
  return mkField("Shown", mkSelect(opts, now, v => mkEdit(board => { const it = board[list][Maker.sel.i]; if (!it || v === "set") return; delete it.step; delete it.until; if (v !== "all") it.step = k; if (v === "only") it.until = k; })));
}
function mkPaintSel(){
  const box = $("#mkSel"), sel = Maker.sel, it = Maker.it, board = it.board, k = Maker.step, Fd = fieldFor(it.sport, board); box.innerHTML = "";
  const head = (title, sub) => { const h = document.createElement("div"); h.className = "mk-selhead"; const b = document.createElement("b"); b.textContent = title; h.appendChild(b); if (sub) { const s = document.createElement("small"); s.textContent = sub; h.appendChild(s); } box.appendChild(h); };
  const row = (...nodes) => { const r = document.createElement("div"); r.className = "mk-row"; r.append(...nodes); box.appendChild(r); return r; };
  box.hidden = !sel; if (!sel) return;
  if (sel.kind === "player") {
    const p = board.players.find(q => q.id === sel.id); if (!p) { Maker.sel = null; box.hidden = true; return; }
    head(`${mkSide(Fd, p.team)} ${p.label}`, /^[A-Za-z0-9_]{1,12}$/.test(p.id) ? `Tag for your words: [[${p.id}]]` : "");
    row(mkField("Label", mkInput(p.label, 4, v => mkEdit((bd, m) => {
        const q = bd.players.find(x => x.id === sel.id), lab = v.trim().slice(0, 4); if (!q || !lab) return;
        const own = q.id === q.label; q.label = lab;
        /* a player the viewer named is tagged by that name, so the tag follows the label */
        if (own) { const base = lab.replace(/[^A-Za-z0-9_]/g, "") || q.id; let id = base, n = 2; while (id !== q.id && bd.players.some(x => x.id === id)) id = base + n++; if (renamePlayer(m, q.id, id)) Maker.sel = {kind:"player", id}; }
      }))),
      mkField("Side", mkChips(["a", "b", "ref"].map(t => [t, mkSide(Fd, t)]), p.team, v => { Maker.team = v; mkEdit(bd => { const q = bd.players.find(x => x.id === sel.id); if (q) q.team = v; }); })));
    const st = mkStepOf(board), mv = st && st.moves.find(q => q.id === p.id), has = mkBallNow() && mkBallNow().holder === p.id;
    if (st) {
      if (mv) { const kinds = Fd.pool ? {route:"Swim", drop:"Underwater (dashed)"} : Fd.holes ? {route:"Walk"} : MK_KINDS, opts = Object.entries(kinds); if (!kinds[mv.kind]) opts.push([mv.kind, mv.kind[0].toUpperCase() + mv.kind.slice(1)]);
        row(mkField("Their line", mkSelect(opts, mv.kind, v => mkEdit(bd => { const m2 = mkStepOf(bd).moves.find(q => q.id === sel.id); if (m2) m2.kind = v; }))),
          mkBtn("Erase this move", "mk-btn", () => mkEdit(bd => { const s2 = mkStepOf(bd); s2.moves = s2.moves.filter(q => q.id !== sel.id); }))); }
      else { const n = document.createElement("p"); n.className = "mk-note"; n.textContent = `Drag ${p.label}, or use the arrows, to draw where they go in step ${k}.`; box.appendChild(n); }
    }
    const acts = [];
    /* with no ball on the board yet, the first player given it has it from the start; after that a step passes it on */
    const pass = st && !!mkBallNow();
    if (p.team !== "ref" && !has) acts.push(mkBtn(pass ? `Pass ${p.label} the ball in this step` : `Give ${p.label} the ball`, "mk-btn", () => mkEdit(bd => { if (pass) mkStepOf(bd).ball = {to:sel.id, at:0.3}; else bd.ball = {holder:sel.id}; })));
    acts.push(mkBtn("Remove this player", "mk-btn", () => mkEdit(bd => { dropPlayer(bd, sel.id); Maker.sel = null; })));
    row(mkNudgePad(), ...acts);
  } else if (sel.kind === "note") {
    const n = board.notes[sel.i]; if (!n) { Maker.sel = null; box.hidden = true; return; }
    head("Label on the board");
    row(mkField("Text", mkInput(n.text, 24, v => mkEdit(bd => { const q = bd.notes[sel.i]; if (q && v.trim()) q.text = v.trim().slice(0, 24); }))), mkShownField(n, "notes"));
    row(mkNudgePad(), mkBtn("Remove this label", "mk-btn", () => mkEdit(bd => { bd.notes.splice(sel.i, 1); Maker.sel = null; })));
  } else if (sel.kind === "zone") {
    const z = board.zones[sel.i]; if (!z) { Maker.sel = null; box.hidden = true; return; }
    head("Zone", z.pts ? "" : "Drag it to move it. Drag its corner dot to resize it.");
    row(mkField("Name", mkInput(z.label || "", 22, v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.label = v.trim().slice(0, 22); }))),
      mkField("Colour", mkChips([["a", mkSide(Fd, "a")], ["b", mkSide(Fd, "b")]], z.team, v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.team = v; }))));
    const r2nd = [mkShownField(z, "zones")];
    if (!z.pts && z.shape !== "relief") r2nd.unshift(mkField("Shape", mkChips([["rect", "Box"], ["ellipse", "Oval"]], z.shape, v => mkEdit(bd => { const q = bd.zones[sel.i]; if (q) q.shape = v; }))));
    row(...r2nd);
    row(...(z.pts ? [] : [mkNudgePad()]), mkBtn("Remove this zone", "mk-btn", () => mkEdit(bd => { bd.zones.splice(sel.i, 1); Maker.sel = null; })));
  }
}
function mkPaintSetup(){
  const body = $("#mkSetupBody"), it = Maker.it, board = it.board, sp = SPORT[it.sport], Fd = fieldFor(it.sport, board); body.innerHTML = "";
  const row = (...nodes) => { const r = document.createElement("div"); r.className = "mk-row"; r.append(...nodes); body.appendChild(r); };
  const top = [mkField("Level", mkSelect(sp.levels.map(l => [l, l]), it.level, v => { it.level = v; state.level = v; state.levels[sp.key] = v; savePrefs();
    /* the lines on the field follow the level. So does the pool: with nothing drawn yet, the swimmers move to the new pool's blocks */
    mkEdit(bd => { if (Fd.pool && !bd.steps.length) bd.players = seedBoard(it.sport, v).players; }); mkTouch(); }))];
  const fo = MK_FIELDS[it.sport];
  if (fo) top.push(mkField(fo.label, mkSelect(fo.opts, board[fo.key] == null ? "" : String(board[fo.key]), v => mkEdit(bd => {
    const was = fieldFor(it.sport, bd);
    if (!v) delete bd[fo.key]; else bd[fo.key] = fo.key === "diamond" ? 60 : fo.key === "full" ? true : v;
    const now = fieldFor(it.sport, bd);
    if (it.sport === "soccer") scaleBoard(bd, now.pitch.w / was.pitch.w, now.pitch.l / was.pitch.l);
    if (it.sport === "baseball") scaleBoard(bd, now.base / was.base, now.base / was.base);
    if (it.sport === "golf") delete bd.view;
  }))));
  row(...top);
  const teams = [];
  ["a", "b"].forEach(team => { const names = teamPresets(board, it.sport, team); if (!names.length) return;
    teams.push(mkField(mkSide(Fd, team), mkSelect([["", "Change the line-up…"], ...names.map(n => [n, n.replace(/_/g, " ")]), ["-", "Clear this side"]], "", v => { if (v) mkEdit(bd => { setTeam(bd, it.sport, team, v === "-" ? null : v); if (!bd.ball && Fd.ball && bd.players.some(p => p.id === Fd.ball) && !bd.steps.some(s => s.ball)) bd.ball = {holder:Fd.ball}; Maker.sel = null; }); }))); });
  if (teams.length) row(...teams);
  const extra = [];
  if (Fd.refs) { const on = board.players.some(p => p.team === "ref"); extra.push(mkBtn(on ? "Take the officials off" : "Add the officials", "mk-btn", () => mkEdit(bd => { setTeam(bd, it.sport, "ref", on ? null : "refs"); Maker.sel = null; }))); }
  if (!Fd.fixedView && !Fd.pool) {
    const whole = it.sport === "hockey" || it.sport === "baseball";
    const pic = [["std", "Usual"], ["fit", "Fit the players"]]; if (whole) pic.push(["all", "Whole field"]);
    extra.push(mkField("Picture", mkChips(pic, !board.view ? "std" : "", v => mkEdit(bd => {
      if (v === "std") { delete bd.view; delete bd.cx; return; }
      if (v === "all") { bd.view = [Fd.yLim[0], Fd.yLim[1]]; return; }
      const xs = [], ys = [], take = q => { xs.push(q[0]); ys.push(q[1]); };
      bd.players.forEach(p => take([p.x, p.y])); bd.steps.forEach(s => { s.moves.forEach(m => m.path.forEach(take)); if (s.ball && s.ball.x != null) take([s.ball.x, s.ball.y]); });
      if (bd.ball && bd.ball.x != null) take([bd.ball.x, bd.ball.y]);
      if (!ys.length) return;
      let lo = Math.min(...ys) - Fd.r * 4, hi = Math.max(...ys) + Fd.r * 4; const need = Math.max(Fd.minView, (hi - lo));
      if (hi - lo < need) { const mid = (lo + hi) / 2; lo = mid - need / 2; hi = mid + need / 2; }
      bd.view = [r2(Math.max(lo, Fd.yLim[0] - 4)), r2(Math.min(hi, Fd.yLim[1] + 4))];
      if (Fd.xCenter) bd.cx = r2((Math.min(...xs) + Math.max(...xs)) / 2);
    }))));
  }
  if (extra.length) row(...extra);
}
function mkPaint(){
  const it = Maker.it; if (!it) return;
  const board = it.board, n = board.steps.length, k = Maker.step, Fd = fieldFor(it.sport, board);
  const strip = $("#mkSteps"); strip.innerHTML = "";
  const chip = (text, i) => { const b = mkBtn(text, "mk-chip", () => mkGoStep(i)); b.setAttribute("aria-pressed", String(i === k)); strip.appendChild(b); };
  chip("Start", 0); board.steps.forEach((s, i) => chip(`Step ${i + 1}`, i + 1));
  if (n < MK_STEPS) strip.appendChild(mkBtn(n ? "Add a step" : "Add the first step", "mk-chip add" + (n ? "" : " first"), () => { mkEdit(bd => { bd.steps.push({caption:"", dur:2.2, moves:[]}); Maker.step = bd.steps.length; }); }));
  const who = Fd.pool ? "a swimmer" : Fd.holes ? "the golfer" : "a player", ballTip = Fd.pool ? "" : Fd.holes ? " Drag the ball to where the shot finishes." : " To pass, pick the player who gets the ball.";
  $("#mkHint").textContent = !k ? `This is the picture before anything moves. Drag ${Fd.pool ? "swimmers" : Fd.holes ? "the golfer" : "players"} to where they start.${n ? "" : " Then add the first step and drag again to draw the moves."}`
    : `Step ${k}: drag ${who} to where they get to and the line is drawn for you.${ballTip}`;
  mkPaintSel();
  const box = $("#mkStepBox"); box.innerHTML = ""; box.hidden = !k;
  if (k) {
    const st = board.steps[k-1];
    const cap = document.createElement("textarea"); cap.rows = 2; cap.maxLength = 140; cap.value = st.caption || ""; cap.placeholder = "What happens in this step?"; cap.id = "mkCap";
    cap.addEventListener("input", () => { st.caption = cap.value.replace(/\s+/g, " ").slice(0, 140); if (V && V.steps[k-1]) { V.steps[k-1].caption = str(st.caption, 140); frame(clock.t); } mkTouch(); });
    box.appendChild(mkField(`Caption for step ${k}`, cap));
    const row = document.createElement("div"); row.className = "mk-row";
    const di = MK_DURS.reduce((best, d, i) => Math.abs(d - st.dur) < Math.abs(MK_DURS[best] - st.dur) ? i : best, 0);
    const len = document.createElement("span"); len.className = "mk-len"; const val = document.createElement("b"); val.textContent = `${st.dur} s`;
    const setDur = i => mkEdit(bd => { bd.steps[k-1].dur = MK_DURS[clamp(i, 0, MK_DURS.length - 1)]; });
    const less = mkBtn("−", "mk-btn sq", () => setDur(di - 1)), more = mkBtn("+", "mk-btn sq", () => setDur(di + 1));
    less.setAttribute("aria-label", "Shorter step"); more.setAttribute("aria-label", "Longer step"); less.disabled = di === 0 && st.dur <= MK_DURS[0]; more.disabled = di === MK_DURS.length - 1;
    len.append(less, val, more); row.appendChild(mkField("Takes", len));
    if (st.ball) row.appendChild(mkBtn("Undo this step's pass", "mk-btn", () => mkEdit(bd => { delete bd.steps[k-1].ball; })));
    row.appendChild(mkBtn("Remove this step", "mk-btn", () => mkEdit(bd => {
      bd.steps.splice(k-1, 1);
      /* labels and zones tied to steps keep their place in the story */
      ["zones", "notes"].forEach(list => { bd[list] = bd[list].filter(x => { if (x.step === k && x.until === k) return false; if (x.step > k) x.step--; if (x.until >= k) x.until--; if (x.until != null && (x.until < 1 || (x.step && x.until < x.step))) return false; if (x.step > bd.steps.length) { if (bd.steps.length) x.step = bd.steps.length; else delete x.step; } return true; }); });
      Maker.step = Math.min(k, bd.steps.length); Maker.sel = null; })));
    box.appendChild(row);
  }
  const add = $("#mkAdd"); add.innerHTML = "";
  add.appendChild(mkBtn("Add a player", "mk-btn", () => { if (board.players.length >= 40) return; mkEdit(bd => {
    const team = Maker.team, base = team === "a" ? "A" : team === "b" ? "B" : "R"; let i = 1, id; do { id = base + i++; } while (bd.players.some(p => p.id === id));
    const [x, y] = mkFreeSpot(); bd.players.push({id, label:id, team, x, y}); Maker.sel = {kind:"player", id}; }); }));
  add.appendChild(mkBtn("Add a label", "mk-btn", () => { if (board.notes.length >= 10) return; mkEdit(bd => { const [x, y] = mkFreeSpot(); bd.notes.push({x, y, text:"Label"}); Maker.sel = {kind:"note", i:bd.notes.length - 1}; }); }));
  add.appendChild(mkBtn("Add a zone", "mk-btn", () => { if (board.zones.length >= 14) return; mkEdit(bd => { const XR = B.xr || F.x, [x, y] = mkClamp([(XR[0] + XR[1]) / 2, (VIEW[0] + VIEW[1]) / 2]);
    bd.zones.push({shape:"rect", x, y, w:r2(Math.max((XR[1] - XR[0]) * 0.22, F.r * 4)), h:r2(Math.max((VIEW[1] - VIEW[0]) * 0.16, F.r * 4)), label:"", team:"a"}); Maker.sel = {kind:"zone", i:bd.zones.length - 1}; }); }));
  const hasBall = !!board.ball || board.steps.some(s => s.ball);
  add.appendChild(hasBall ? mkBtn("Take the ball away", "mk-btn", () => mkEdit(bd => { bd.ball = null; bd.steps.forEach(s => delete s.ball); }))
    : mkBtn("Add a ball", "mk-btn", () => mkEdit(bd => { const [x, y] = mkFreeSpot(); bd.ball = {x, y}; Maker.step = 0; })));
  mkPaintSetup();
  $("#mkUndo").disabled = !Maker.hist.length;
}
$("#mkUndo").addEventListener("click", mkUndo);
$("#mkTitle").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.title = $("#mkTitle").value.replace(/\s+/g, " ").trim().slice(0, 60); $("#visualTitle").textContent = it.title || "Your lesson"; mkTouch(); });
$("#mkDesc").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.desc = $("#mkDesc").value.replace(/\s+/g, " ").trim().slice(0, 100); mkTouch(); });
$("#mkText").addEventListener("input", () => { const it = Maker.it; if (!it) return; it.text = $("#mkText").value.slice(0, 4000); mkTouch(); });
$("#mkWatch").addEventListener("click", () => { const it = Maker.it; if (!it) return; Maker.dirty = true; mkSaveNow(); openMade(JSON.parse(JSON.stringify(it))); });
$("#mkRemove").addEventListener("click", () => { $("#mkSure").hidden = false; $("#mkSureNo").focus(); });
$("#mkSureNo").addEventListener("click", () => { $("#mkSure").hidden = true; });
$("#mkSureYes").addEventListener("click", () => { const it = Maker.it; if (!it) return; clearTimeout(Maker.saveT); Maker.dirty = false; removeMade(it.id); show("sport"); });
$("#mkCode").addEventListener("click", async () => {
  const it = Maker.it; if (!it) return; it.board.title = it.title;
  const code = lessonCode(it), box = $("#mkCodeBox"), note = $("#mkCodeNote"); box.value = code; box.hidden = false; note.hidden = false;
  let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) {}
  if (!ok) { box.focus({preventScroll:true}); box.select(); }
  note.textContent = (ok ? "Copied. " : "Copy the text above. ") + "Whoever gets it opens My lessons for this sport, chooses Add a lesson from a code and pastes it in.";
});

/* ----- Claude's help: draw the board from a description, or write the words for the board ----- */
async function mkClaude(what){
  const it = Maker.it, hint = $(what === "draw" ? "#mkDrawHint" : "#mkWordsHint"), btn = $(what === "draw" ? "#mkDrawGo" : "#mkWords"), label = what === "draw" ? "Draw it" : "Ask Claude to write the words";
  if (!it) return;
  if (Maker.ctl) { Maker.ctl.abort(); return; }
  const q = $("#mkDrawQ").value.trim();
  if (what === "draw" && !q) { $("#mkDrawQ").focus(); return; }
  hint.classList.remove("err");
  const s = sampleFn || await samplePromise;
  if (!s || sampleOff) { hint.textContent = "Claude's help works when this page is opened in Claude. Everything else here works anywhere."; return; }
  const sp = SPORT[it.sport], Fd = fieldFor(it.sport, it.board), mine = JSON.stringify({...it.board, title:it.title}).slice(0, 12000), wasText = it.text;
  const input = what === "draw"
    ? [{role:"user", content:instructions(state)}, {role:"user", content:`${q}\n\nI am making my own lesson with this and will adjust your diagram by hand afterwards. Draw a FIELD diagram: not a BODY diagram, and not null.\n\n<diagram_on_screen>\n${it.board.steps.length || Maker.hist.length ? mine : "null"}\n</diagram_on_screen>`}]
    : [{role:"user", content:`You are helping someone write their own lesson for "Film Room", a page that teaches ${sp.name.toLowerCase()} with a diagram seen from straight above. They built the diagram below and want the words that go beside it.

The lesson is about this level of play: ${it.level}. Write for a regular fan: plain, concrete and correct. 90-180 words, in short paragraphs or a tight list, with the key terms in **bold**. No headings, no preamble, no sign-off.
- Explain what the diagram shows, step by step, and why it works. Stay with what is drawn: do not add moves that are not there.
- When you mention a player who is on the diagram, write their id in double square brackets, like [[${(it.board.players[0] || {id:"A1"}).id}]]. Only bracket ids from the diagram.
- If something drawn would not happen in a real game at this level (an illegal line-up, a player far out of position), say so in one short last line that starts with "Worth checking:".
- Never name a specific real athlete, coach, team, club, school program, broadcaster or brand. Don't name leagues, governing bodies or organizations either: say "the pro game", "college" or "high school".

Their title: ${it.title || "(none yet)"}
${it.text.trim() ? "Their own words so far. Keep their points and their voice, fix what is wrong and fill in what is missing:\n" + it.text.trim().slice(0, 3000) : "They have not written anything yet."}

How to read the diagram. ${Fd.coords} Team a is "${Fd.teamName.a}" and team b is "${Fd.teamName.b}". Each step's "moves" send a player along a path from where they stand, and its "ball" says where the ball goes in that step.
<diagram>
${mine}
</diagram>

Reply with the words of the lesson and nothing else.`}];
  Maker.ctl = new AbortController(); btn.textContent = "Stop";
  hint.innerHTML = `<span class="thinking"><i></i><i></i><i></i> ${what === "draw" ? "Claude is drawing it…" : "Claude is writing…"}</span>`;
  try {
    const res = await s(input, {signal:Maker.ctl.signal, cache:false, ...modelOptions(claudeAsk()), onText: what === "words" ? ({text}) => { if (Maker.it === it) $("#mkText").value = text; } : undefined});
    if (Maker.it !== it) return;
    if (what === "words") {
      const text = res.text.replace(/^```[a-z]*\n?|```\s*$/g, "").trim().slice(0, 4000);
      if (!text) { $("#mkText").value = wasText; hint.textContent = "No words came back. Try again."; return; }
      Maker.wordsWas = wasText; it.text = text; $("#mkText").value = text; $("#mkWordsBack").hidden = !wasText.trim(); mkTouch();
      hint.textContent = "Claude wrote these from your board. Read them through and make them yours.";
    } else {
      const ans = splitAnswer(res.text), block = parseBlock(ans.json), spec = block && block.board && block.board.visual !== "body" ? block.board : null;
      const drawn = spec ? explicitBoard(spec, it.sport, linesFor(it.level)) : null;
      if (!drawn || !drawn.players.length) { hint.textContent = "Claude answered without a board to work on. Say where the players start and where they go, and try again."; return; }
      mkEdit((bd, m) => { m.board = drawn; if (!m.title && drawn.title) { m.title = drawn.title; $("#mkTitle").value = m.title; } if (!m.text.trim()) m.text = ans.prose.trim().slice(0, 4000); Maker.step = 0; Maker.sel = null; });
      $("#mkDrawQ").value = ""; hint.textContent = "Drawn. Step through it and drag anything that is not where you want it. Undo brings your own board back.";
    }
  } catch (e) {
    const code = e && e.code;
    if (Maker.it === it && what === "words") $("#mkText").value = wasText;
    hint.textContent = code === "cancelled" ? "Stopped." : (ERR[code] || "The connection dropped. Try again."); hint.classList.toggle("err", code !== "cancelled");
    if (FATAL.has(code)) setUnavailable(ERR[code]);
  } finally { Maker.ctl = null; btn.textContent = label; }
}
$("#mkWords").addEventListener("click", () => mkClaude("words"));
$("#mkWordsBack").addEventListener("click", () => { const it = Maker.it; if (!it || Maker.wordsWas == null) return; it.text = Maker.wordsWas; $("#mkText").value = it.text; Maker.wordsWas = null; $("#mkWordsBack").hidden = true; $("#mkWordsHint").textContent = ""; mkTouch(); });
$("#mkDraw").addEventListener("submit", e => { e.preventDefault(); mkClaude("draw"); });
$("#mkDrawQ").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); mkClaude("draw"); } });

/* ----- a made lesson, played back like any other ----- */
function openMade(m){
  if (state.sport !== m.sport) setSport(m.sport);
  const sp = SPORT[m.sport]; if (sp.levels.includes(m.level)) state.level = m.level;
  state.goal = "mine"; state.tabs[m.sport] = "mine";
  startLesson(m.title || "Untitled lesson"); state.made = m.id;
  { const s = document.createElement("span"); s.textContent = "Made by you"; $("#lessonLens").prepend(s); }
  const body = $("#lessonBody"); body.innerHTML = m.text.trim() ? md(m.text) : "";
  const p = document.createElement("p"); p.className = "note"; p.append(m.text.trim() ? "You made this lesson. " : "No words yet. ");
  const eb = mkBtn(m.text.trim() ? "Edit it" : "Add them", "mk-link", () => mkEditMade(m.id)); p.appendChild(eb); body.appendChild(p);
  const board = m.board.players.length ? buildAny(m.board, m.level) : null;
  if (board) { state.board = board; renderVisual(board); autoPlay(board, 500); } else showEmptyVisual("", false, true);
  state.turns.push({role:"user", content:`Teach me: ${m.title || "my own lesson"}.`}, {role:"assistant", content:(m.text.trim() || "(No words yet.)") + "\n\n```board\n" + JSON.stringify({board:m.board, followups:[]}) + "\n```"});
  mkCopyBtn();
}
function mkEditMade(id){ const m = madeAll().find(x => x.id === id); if (m) openMaker(madeClean(m)); }
/* any lesson with a board from above can be opened as a copy to change: the board on screen and the words beside it */
function mkCopyBtn(){
  const btn = $("#copyBtn"), ok = state.screen === "lesson" && !!V && V.kind === "field" && canMake(state.sport) && !busy;
  btn.hidden = !ok; btn.textContent = state.made ? "Edit" : "Edit a copy";
}
$("#copyBtn").addEventListener("click", () => {
  if (state.made) return mkEditMade(state.made);
  const b = state.board; if (!b || b.visual !== "field" || !canMake(state.sport)) return;
  const first = state.turns.find(t => t.role === "assistant");
  const copy = madeClean({sport:state.sport, level:state.level, title:$("#lessonTitle").textContent, desc:"", text:first ? splitAnswer(first.content).prose.trim() : "", board:b.spec});
  if (copy) { openMaker(copy); $("#mkSaved").textContent = "A copy to change. It is saved as yours once you change something."; }
});

/* ----- the ways in: the list of your own lessons, the sport page, the hub ----- */
function mkListHead(text){ const h = document.createElement("h3"); h.className = "mk-listhead"; h.textContent = text; return h; }
function mkList(sp, list){
  if (!canMake(sp.key)) return 0;
  const made = madeFor(sp);
  const top = document.createElement("div"); top.className = "mk-listtop";
  const form = document.createElement("form"); form.className = "mk-import"; form.hidden = true; form.autocomplete = "off";
  form.innerHTML = `<textarea rows="3" placeholder="Paste a lesson code here" aria-label="Lesson code"></textarea><div class="mk-row"><button type="submit" class="mk-go">Add it</button><button type="button" class="mk-btn">Cancel</button><span class="err" aria-live="polite"></span></div>`;
  const open = mkBtn("Add a lesson from a code", "mk-btn", () => { form.hidden = false; open.hidden = true; form.querySelector("textarea").focus(); });
  form.querySelector(".mk-btn").addEventListener("click", () => { form.hidden = true; open.hidden = false; });
  form.addEventListener("submit", e => { e.preventDefault(); const m = readLessonCode(form.querySelector("textarea").value);
    if (!m) { form.querySelector(".err").textContent = "That is not a lesson code. Copy the whole code and paste it again."; return; }
    saveMade(m); openMade(m); });
  top.append(mkBtn("Make a lesson", "mk-go", () => openMaker(newLesson(sp.key, state.level))), open);
  list.append(top, form);
  if (!made.length) { const p = document.createElement("p"); p.className = "note"; p.textContent = "Lessons you make are kept here, in this browser."; list.appendChild(p); return 0; }
  list.appendChild(mkListHead("Made by you"));
  made.forEach(m => {
    const row = topicRow(m.title || "Untitled lesson", m.desc, () => openMade(m));
    if (m.board.players && m.board.players.length) wantThumb(row.art, "made:" + m.id + ":" + m.at, sp.key, {...m.board, lines:linesFor(m.level)}, th => row.meta.textContent = [m.level, lengthText(th)].filter(Boolean).join(" · "));
    else { row.b.classList.add("plain"); row.meta.textContent = m.level; }
    const wrap = document.createElement("div"); wrap.className = "topic-wrap made"; wrap.appendChild(row.b);
    const name = m.title || "Untitled lesson";
    const ed = mkBtn("Edit", "topic-edit", () => openMaker(madeClean(m))); ed.setAttribute("aria-label", `Edit “${name}”`);
    const x = mkBtn("×", "topic-x", () => { if (x.dataset.sure) { removeMade(m.id); renderSport(); return; } x.dataset.sure = "1"; x.textContent = "Remove?"; x.classList.add("sure"); setTimeout(() => { delete x.dataset.sure; x.textContent = "×"; x.classList.remove("sure"); }, 3500); });
    x.setAttribute("aria-label", `Remove “${name}”`); x.title = "Remove";
    const acts = document.createElement("div"); acts.className = "made-acts"; acts.append(ed, x); wrap.appendChild(acts); list.appendChild(wrap);
  });
  return made.length;
}
$("#makeOpen").addEventListener("click", () => openMaker(newLesson(state.sport, state.level)));
$("#ownMake").addEventListener("click", () => {
  const sel = $("#makeSport"), cur = sel.value || state.sport || "football"; sel.innerHTML = "";
  SPORTS.filter(sp => canMake(sp.key)).forEach(sp => { const o = document.createElement("option"); o.value = sp.key; o.textContent = sp.name; o.selected = sp.key === cur; sel.appendChild(o); });
  $("#ownForm").hidden = true; $("#ownDescribe").setAttribute("aria-expanded", "false");
  $("#makeForm").hidden = false; $("#ownMake").setAttribute("aria-expanded", "true");
  $("#makeForm").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"nearest"});
});
["#ownDescribe", "#ownFrame"].forEach(s => $(s).addEventListener("click", () => { $("#makeForm").hidden = true; $("#ownMake").setAttribute("aria-expanded", "false"); }));
$("#makeForm").addEventListener("submit", e => { e.preventDefault(); const k = $("#makeSport").value; if (!canMake(k)) return; setSport(k); openMaker(newLesson(k, state.level)); });

/* for the dev tools and tests */
window.__filmroomMaker = {Maker, openMaker, newLesson, openMade, madeAll, madeClean, saveMade, lessonCode, readLessonCode, explicitBoard, canMake,
  /* where a player stands on the screen at the step being edited, and the same for the ball */
  spot:id => { const at = mkAt(id); if (!at) return null; const m = svg.getScreenCTM(), [x, y] = T(at[0], at[1]), p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; },
  toScreen:(wx, wy) => { const m = svg.getScreenCTM(), [x, y] = T(wx, wy), p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; }};
