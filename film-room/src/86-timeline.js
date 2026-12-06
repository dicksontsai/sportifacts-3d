/* ================= The timeline ================= */
/* Under the board, the play laid out along time like a strip of film: a ruler to scrub, one clip per step (as wide as the step is
   long), and under those a track for the ball and for each player who moves, with a bar for each of their moves. On a play that
   can be changed a clip's right edge stretches the step, a bar's ends say when in the step that player sets off and arrives, and
   the ball's mark says when the pass leaves. The shared playback bar above it keeps play, pause, the speeds and the keyboard. */
const TL = {drag:null, before:null, raf:0, all:false, ph:null, clips:[], ruler:null, total:0};
const tlGrid = $("#tlGrid");
const tlPct = v => (v * 100).toFixed(3) + "%";
const tlSnap = (v, by) => Math.round(v / by) * by;
/* who has a track: every player with a move, in the order they first move */
function tlMovers(){
  const seen = []; if (!V || V.kind !== "field") return seen;
  B.steps.forEach(st => st.moves.forEach(m => { if (!seen.includes(m.id)) seen.push(m.id); }));
  /* the players a lesson is about come first */
  const key = new Set(B.focus || []);
  return [...seen.filter(id => key.has(id)), ...seen.filter(id => !key.has(id))];
}
function tlRender(){
  if (thumbing) return;
  const g = tlGrid; g.innerHTML = ""; TL.ph = null; TL.clips = []; TL.ruler = null;
  const tl = $("#tl"), n = V ? V.steps.length : 0, edit = Maker.on, real = TL.total = n ? V.total : 0;
  /* while a step is being stretched the scale holds still, so its edge stays under the pointer; it settles when the drag ends */
  const total = TL.span = TL.drag && TL.drag.kind === "dur" && TL.drag.span ? TL.drag.span : real;
  tl.hidden = !V; if (!V) return;
  tl.classList.toggle("light", boardEl.classList.contains("light"));
  const canAdd = edit && n < MK_STEPS;
  g.classList.toggle("none", !n); g.classList.toggle("tail", canAdd);
  /* A long play is not squeezed: once its shortest step would be too narrow to tap, the strip grows wider than the card and
     scrolls sideways. (Held still while a step is being stretched, like the scale.) */
  if (!(TL.drag && TL.drag.kind === "dur")) {
    const box = $("#tlScroll"), cs = getComputedStyle(g), side = (parseFloat(cs.getPropertyValue("--lab")) || 0) + (parseFloat(cs.getPropertyValue("--tail")) || 0);
    const room = box.clientWidth - side, least = n ? Math.min(...V.steps.map(st => st.dur)) : 1, need = n ? Math.min(80, (innerWidth < 700 ? 46 : 58) / least) * real : 0;
    g.style.minWidth = n && room > 0 && need > room + 1 ? Math.round(need + side) + "px" : "";
    TL.pps = n ? Math.max(room, need) / real : 0;
  }
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const rowOf = (cls, lab) => { const r = mk("div", "tl-row " + cls), lane = mk("div", "tl-lane"); r.append(lab, lane); g.appendChild(r); return lane; };
  /* the ruler: the seconds */
  const ruler = rowOf("ruler", mk("span", "")); TL.ruler = ruler;
  if (n) {
    ruler.dataset.drag = "seek"; ruler.tabIndex = 0; ruler.setAttribute("role", "slider"); ruler.setAttribute("aria-label", "Timeline");
    ruler.setAttribute("aria-valuemin", "0"); ruler.setAttribute("aria-valuemax", total.toFixed(1));
    const every = TL.pps && TL.pps < 16 ? 5 : TL.pps && TL.pps < 34 ? 2 : 1;
    for (let s = 0; s <= total + 1e-6; s += 0.5) { const whole = Math.abs(s - Math.round(s)) < 1e-6, t = mk("i", whole ? "tk" : "tk half"); t.style.left = tlPct(s / total); ruler.appendChild(t);
      if (whole && Math.round(s) % every === 0 && s <= total - 0.25) { const lb = mk("span", "sec", Math.round(s) + "s"); lb.style.left = tlPct(s / total); ruler.appendChild(lb); } }
  }
  /* the steps */
  /* the steps, in order. Ahead of the first one is the picture before anything moves: in the editor that is the set-up, where
     dragging a player changes where they start; in a step, dragging draws where they go. */
  const start = mk("button", "tl-start", edit ? "Set-up" : "Restart"); start.type = "button"; start.title = edit ? "Where everyone starts: drag players to place them" : "Play it again from the start";
  if (edit) start.setAttribute("aria-pressed", String(Maker.step === 0));
  start.addEventListener("click", () => { if (Maker.on) mkGoStep(0); else { clock.pause(); playState.step = -1; clock.seek(0); if (n) setPlaying(true); } });
  const steps = rowOf("steps", start);
  for (let i = 0; i < n; i++) {
    const st = V.steps[i], w = mk("div", "tl-clipw"); w.style.left = tlPct(V.starts[i] / total); w.style.width = tlPct(st.dur / total);
    const c = mk("button", "tl-clip"); c.type = "button"; c.dataset.step = i + 1;
    c.append(mk("b", "", String(i + 1)), mk("span", "", st.caption || `Step ${i + 1}`), mk("small", "", `${+st.dur.toFixed(1)} s`));
    c.title = `Step ${i + 1}${st.caption ? ": " + st.caption : ""}`;
    if (edit) c.setAttribute("aria-pressed", String(Maker.step === i + 1));
    /* watching: a step's clip plays the play from that step */
    c.addEventListener("click", () => { if (Maker.on) mkGoStep(i + 1); else { clock.pause(); clock.seek(V.starts[i] + 0.001); setPlaying(true); } });
    w.appendChild(c); TL.clips.push(c);
    /* the end of the clip is a handle: drag it, or with the keyboard use the arrow keys, to make the step longer or shorter.
       (A real button, so a finger that lands a little off it is still given to it and not to the clip beside it.) */
    if (edit) { const grip = mk("button", "tl-grip"); grip.type = "button"; grip.dataset.drag = "dur"; grip.dataset.step = i + 1; grip.title = "Drag to make this step longer or shorter";
      grip.setAttribute("aria-label", `Length of step ${i + 1}: ${+st.dur.toFixed(1)} seconds. Left and right arrows change it.`);
      grip.addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); e.stopPropagation();
        mkEdit(bd => { const s = bd.steps[i]; if (s) s.dur = clamp(+(s.dur + (e.key === "ArrowRight" ? 0.1 : -0.1)).toFixed(1), 0.8, 6); Maker.step = i + 1; });
        const again = tlGrid.querySelector(`.tl-grip[data-step="${i + 1}"]`); if (again) again.focus(); });
      w.appendChild(grip); }
    steps.appendChild(w);
  }
  if (canAdd) {
    const add = mk("button", "tl-add", n ? "+ Step" : "+ Add the first step"); add.type = "button";
    add.addEventListener("click", () => mkEdit(bd => { bd.steps.push({caption:"", dur:2.2, moves:[]}); Maker.step = bd.steps.length; }));
    steps.parentElement.appendChild(add);
  }
  /* the ball and the players, on a play drawn from above: tracks are the editor's, a viewer who only watches sees the steps */
  if (V.kind === "field" && n && edit) {
    const label = id => { const p = B.players.find(q => q.id === id); return p ? p.label : id; };
    if (B.steps.some(st => st.ball)) {
      const lane = rowOf("trk ball", mk("span", "tl-lab", "Ball"));
      B.steps.forEach((st, i) => { if (!st.ball) return;
        const m = mk("span", "tl-pass", st.ball.to ? "to " + label(st.ball.to) : F.holes ? "shot" : "sent"); m.style.left = tlPct((V.starts[i] + st.ball.at * st.dur) / total);
        if (edit) { m.dataset.drag = "pass"; m.dataset.step = i + 1; m.title = "Drag to change when the ball leaves"; }
        lane.appendChild(m); });
    }
    const movers = tlMovers(), sel = edit && Maker.sel && Maker.sel.kind === "player" ? Maker.sel.id : null, max = innerWidth < 700 ? 3 : 5;
    let shown = TL.all ? movers : movers.slice(0, max);
    if (sel && !shown.includes(sel) && B.players.some(p => p.id === sel)) shown = [sel, ...shown.slice(0, TL.all ? shown.length : max - 1)];
    shown.forEach(id => {
      const p = B.players.find(q => q.id === id); if (!p) return;
      const who = mk(edit ? "button" : "span", "tl-who"); if (edit) { who.type = "button"; who.addEventListener("click", () => tlPick(id, Maker.step)); }
      who.append(mk("i", "dot " + p.team), mk("b", "", p.label)); who.title = playerName(p);
      const lane = rowOf("trk" + (id === sel ? " cur" : ""), who);
      B.steps.forEach((st, i) => { const m = st.moves.find(q => q.id === id); if (!m) return;
        const bar = mk("span", "tl-move " + p.team); bar.style.left = tlPct((V.starts[i] + m.delay * st.dur) / total); bar.style.width = `calc(${tlPct((m.end - m.delay) * st.dur / total)} - 2px)`;
        if (edit) { bar.dataset.drag = "move"; bar.dataset.step = i + 1; bar.dataset.id = id; bar.title = `${p.label} in step ${i + 1}: drag an end to change when they set off or arrive. A shorter bar is a quicker move.`;
          bar.append(mk("i", "e l"), mk("i", "e r"));
          if (id === sel && Maker.step === i + 1) { bar.classList.add("sel"); bar.appendChild(mk("em", "", `${+((m.end - m.delay) * st.dur).toFixed(1)} s`)); } }
        lane.appendChild(bar); });
    });
    if (movers.length > max) {
      const more = mk("button", "mk-btn sm tl-more", TL.all ? "Show fewer tracks" : `Show all ${movers.length} tracks`); more.type = "button";
      more.addEventListener("click", () => { TL.all = !TL.all; tlRender(); }); g.appendChild(more);
    }
  }
  if (n) { const ph = TL.ph = mk("div", "tl-ph"); ph.appendChild(mk("i")); const over = mk("div", "tl-over"); over.appendChild(ph); g.appendChild(over); }
  tlTick();
}
/* the playhead follows the clock; on a play that only plays, the clip being shown is lit */
function tlTick(){
  if (thumbing) return;
  $("#tl").classList.toggle("run", clock.running);
  if (!V || !TL.ph || !TL.total) return;
  const t = clamp(clock.t, 0, TL.total);
  TL.ph.style.left = tlPct(t / (TL.span || TL.total));
  if (TL.ruler) { TL.ruler.setAttribute("aria-valuenow", t.toFixed(1)); TL.ruler.setAttribute("aria-valuetext", `${t.toFixed(1)} seconds, step ${stepAt(t).i + 1} of ${V.steps.length}`); }
  const cur = t <= 0.0005 && !clock.running ? -1 : stepAt(t).i;
  TL.clips.forEach((c, i) => c.classList.toggle("now", i === cur));
  /* on a strip wider than its card, the playhead is kept in view as the time moves (not while a finger is on the strip) */
  { const box = $("#tlScroll");
    if (box.scrollWidth > box.clientWidth + 1 && !TL.drag && TL.seen !== t) {
      const x = TL.ph.getBoundingClientRect().left - box.getBoundingClientRect().left, lab = parseFloat(getComputedStyle(tlGrid).getPropertyValue("--lab")) || 0;
      if (x < lab + 8 || x > box.clientWidth - 24) box.scrollLeft += x - (lab + (box.clientWidth - lab) * 0.3);
    }
    TL.seen = t; }
}
clock.on(tlTick);
/* a player is picked from their track */
function tlPick(id, step){
  if (!Maker.on) return;
  Maker.sel = {kind:"player", id};
  mkGoStep(clamp(step, 0, Maker.it.board.steps.length));
}

/* ----- dragging on the timeline ----- */
/* The grid is rebuilt while a drag changes the play, so the drag is held by the grid itself, which stays. */
const tlLaneBox = () => { const r = (TL.ruler || tlGrid).getBoundingClientRect(); return r; };
function tlSeek(ev){ const r = tlLaneBox(); if (r.width > 0 && TL.total) clock.seek(clamp((ev.clientX - r.left) / r.width, 0, 1) * (TL.span || TL.total)); }
/* a change made by a drag: drawn at once, remembered for Undo once the drag ends */
function tlLive(fn){
  const it = Maker.it; if (!it) return;
  if (!TL.before) TL.before = JSON.stringify({b:it.board, t:it.text});
  fn(it.board);
  if (!TL.raf) TL.raf = requestAnimationFrame(() => { TL.raf = 0; if (Maker.on) { mkRender(); mkPaint(); if (TL.say && TL.drag) { const say = $("#mkHint"), b = say.querySelector("b"); say.textContent = ""; if (b) say.append(b, " "); say.append(TL.say); } } });
}
function tlDragEnd(){
  const d = TL.drag; TL.drag = null; TL.say = ""; tlGrid.classList.remove("dragging");
  if (!d) return;
  if (d.kind === "seek") { if (d.wasRunning && clock.t < clock.t1 - 1e-3) clock.play(); return; }
  if (TL.raf) { cancelAnimationFrame(TL.raf); TL.raf = 0; }
  const it = Maker.it, before = TL.before; TL.before = null;
  if (!it || !Maker.on) return;
  if (before && before !== JSON.stringify({b:it.board, t:it.text})) { Maker.hist.push(before); if (Maker.hist.length > 60) Maker.hist.shift(); Maker.redo = []; mkTouch(); }
  if (!d.moved && d.kind === "move") { tlPick(d.id, d.step); return; }
  mkRender(); mkPaint();
}
tlGrid.addEventListener("pointerdown", ev => {
  if (ev.button > 0 || TL.drag || !V) return;
  const h = ev.target.closest("[data-drag]"); if (!h || !tlGrid.contains(h)) return;
  const kind = h.dataset.drag, r = tlLaneBox(); if (!(r.width > 0) || !TL.total) return;
  const d = {kind, x0:ev.clientX, pps:r.width / TL.total, step:+h.dataset.step || 0, id:h.dataset.id || null, moved:false, pid:ev.pointerId};
  if (kind === "seek") { d.wasRunning = clock.running; clock.pause(); TL.drag = d; tlSeek(ev); }
  else {
    if (!Maker.on) return;
    const st = Maker.it.board.steps[d.step - 1]; if (!st) return;
    clock.pause();
    if (kind === "dur") { d.dur0 = st.dur; d.span = TL.total; }
    else if (kind === "pass") { if (!st.ball) return; d.at0 = clamp(num(st.ball.at, 0.4), 0, 0.9); }
    else { const m = st.moves.find(q => q.id === d.id); if (!m) return; d.d0 = clamp(num(m.delay, 0), 0, 0.8); d.e0 = clamp(num(m.end, 1), d.d0 + 0.15, 1);
      d.part = ev.target.classList.contains("l") ? "l" : ev.target.classList.contains("r") ? "r" : "mid"; }
    if (Maker.step !== d.step && kind !== "move") { Maker.step = d.step; boardEl.classList.toggle("mk-start", false); }
    TL.drag = d;
  }
  tlGrid.classList.add("dragging");
  try { tlGrid.setPointerCapture(ev.pointerId); } catch (e) {}
  ev.preventDefault();
});
tlGrid.addEventListener("pointermove", ev => {
  const d = TL.drag; if (!d || ev.pointerId !== d.pid) return;
  if (d.kind === "seek") { tlSeek(ev); return; }
  const dx = ev.clientX - d.x0; if (!d.moved && Math.abs(dx) < 3) return;
  d.moved = true;
  tlLive(bd => {
    const st = bd.steps[d.step - 1]; if (!st) return;
    if (d.kind === "dur") { st.dur = clamp(+tlSnap(d.dur0 + dx / d.pps, 0.1).toFixed(1), 0.8, 6); TL.say = `Step ${d.step} takes ${st.dur} s.`; }
    else if (d.kind === "pass") { if (st.ball) { st.ball.at = +clamp(tlSnap(d.at0 + dx / (d.pps * st.dur), 0.05), 0, 0.9).toFixed(2); TL.say = `The ball leaves ${+(st.ball.at * st.dur).toFixed(1)} s into the step.`; } }
    else { const m = st.moves.find(q => q.id === d.id); if (!m) return;
      const df = dx / (d.pps * st.dur); let a = d.d0, z = d.e0;
      if (d.part === "l") a = clamp(tlSnap(d.d0 + df, 0.05), 0, Math.min(0.8, z - 0.15));
      else if (d.part === "r") z = clamp(tlSnap(d.e0 + df, 0.05), a + 0.15, 1);
      else { const sh = clamp(tlSnap(df, 0.05), -d.d0, Math.min(1 - d.e0, 0.8 - d.d0)); a = d.d0 + sh; z = d.e0 + sh; }
      a = +a.toFixed(2); z = +z.toFixed(2);
      if (a > 0) m.delay = a; else delete m.delay;
      if (z < 1) m.end = z; else delete m.end;
      const sec = f => `${+(f * st.dur).toFixed(1)} s`, pl = bd.players.find(q => q.id === d.id) || {}, who = pl.name || pl.label || "They";
      TL.say = `${who} ${a > 0 ? "sets off " + sec(a) + " into the step" : "sets off as the step starts"}, and takes ${sec(z - a)} to get there.`; }
  });
});
tlGrid.addEventListener("pointerup", ev => { if (TL.drag && ev.pointerId === TL.drag.pid) tlDragEnd(); });
tlGrid.addEventListener("pointercancel", ev => { if (TL.drag && ev.pointerId === TL.drag.pid) tlDragEnd(); });
addEventListener("resize", () => { if (state.screen === "board" && V && !TL.drag) tlRender(); });

/* ================= Export, create a play, open a play ================= */
/* A play of the viewer's own is kept in this browser. To take it anywhere else it is written out as a small file, or as the same
   text to copy; either can be opened here again, on any device. Saving a file needs the page's host to offer it, so the text is
   always there as well. All of this happens in one box over the page. While it is up the page behind is still: a layer takes
   every tap (a tap there closes the box), the page does not scroll, and Tab stays inside the box. */
let saver = null;
(async () => { try { const d = window.claude && typeof window.claude.use === "function" ? await window.claude.use("downloads") : null; saver = d && typeof d.save === "function" ? d : null; } catch (e) { saver = null; } })();
const ioBox = $("#ioBox"), ioBack = $("#ioBack");
/* what had the focus when the box came up: closing hands the focus back to it */
let ioFrom = null;
function closeIo(){
  if (ioBox.hidden) return;
  ioBox.hidden = true; ioBack.hidden = true; ioBox.innerHTML = ""; document.documentElement.classList.remove("io-open");
  const f = ioFrom; ioFrom = null;
  if (f && f.isConnected && f.offsetParent && f !== document.body) f.focus({preventScroll:true});
  heroResume();
}
ioBack.addEventListener("click", closeIo);
function ioShell(title, sub){
  if (ioBox.hidden) { ioFrom = document.activeElement; setPlaying(false); }
  ioBox.innerHTML = ""; ioBox.hidden = false; ioBack.hidden = false; document.documentElement.classList.add("io-open");
  const head = document.createElement("div"); head.className = "io-head";
  const h = document.createElement("h2"); h.id = "ioTitle"; h.textContent = title; h.tabIndex = -1;
  const x = mkBtn("×", "io-x", closeIo); x.setAttribute("aria-label", "Close"); x.title = "Close";
  head.append(h, x); ioBox.appendChild(head);
  if (sub) { const p = document.createElement("p"); p.className = "note"; p.textContent = sub; ioBox.appendChild(p); }
  ioBox.scrollTop = 0;
  return h;
}
const ioNote = (text, bad) => { let n = ioBox.querySelector(".io-msg"); if (!n) { n = document.createElement("p"); n.className = "io-msg"; n.setAttribute("role", "status"); ioBox.appendChild(n); } n.textContent = text; n.classList.toggle("bad", !!bad); };
const fileName = (text, fallback) => (text || fallback).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || fallback;
/* text the viewer takes away. A play or a playbook can be saved as a file where the host lets the page, and copied in any case;
   text that is only ever pasted somewhere (the play format, the text for Claude) is copied and nothing else. */
function ioTake(text, name, label, o){
  o = o || {};
  const box = document.createElement("textarea"); box.readOnly = true; box.rows = 5; box.value = text; box.setAttribute("aria-label", label); box.addEventListener("focus", () => box.select());
  const copy = mkBtn(o.copyOnly ? "Copy" : "Copy as text", o.copyOnly || !saver ? "mk-go" : "mk-btn", async () => {
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { box.focus(); box.select(); try { ok = document.execCommand("copy"); } catch (e2) {} }
    ioNote(ok ? (o.copyOnly ? "Copied." : "Copied. Paste it anywhere to keep it or send it.") : "Select the text in the box and copy it.");
  });
  if (o.copyOnly) return {box, copy};
  const row = document.createElement("div"); row.className = "mk-row";
  if (saver) row.appendChild(mkBtn("Save a file", "mk-go", async () => {
    try { await saver.save({filename: name, data: text}); ioNote("Saved as " + name + "."); }
    catch (e) { ioNote(e && e.code === "declined" ? "Not saved." : "The file could not be saved here. Copy the text instead."); }
  }));
  row.appendChild(copy);
  ioBox.append(row, box);
  return {box, copy};
}
/* what to do with a text, as numbered steps: each is its words and, after them, any control the step needs */
function ioSteps(steps){
  const ol = document.createElement("ol"); ol.className = "io-steps";
  steps.forEach(parts => { const li = document.createElement("li"); const line = document.createElement("div"); line.className = "io-step"; parts.forEach(x => { if (typeof x === "string") { const t = document.createElement("span"); t.textContent = x; line.appendChild(t); } else if (x) line.appendChild(x); }); li.appendChild(line); ol.appendChild(li); });
  ioBox.appendChild(ol);
  return ol;
}
/* where "Copied." is said: beside the Copy button */
const ioSaid = () => { const n = document.createElement("span"); n.className = "io-msg"; n.setAttribute("role", "status"); return n; };
/* a real play to end the description with: the one on the board if it is this sport's, else the sport's own first play */
function formatExample(k){
  if (Maker.it && Maker.it.sport === k) return lessonCode(Maker.it);
  try {
    const sp = SPORT[k], all = allTopics(k), tp = all.find(t => t.id === HUB_PLAY[k]) || all[0], level = levelOf(sp, tp);
    const e = madeClean({sport:k, level, title:tp.title, desc:tp.desc || "", text:"", board:buildBoard(atLevel(tp.lesson.board, level), k).spec});
    return e ? lessonCode(e) : "";
  } catch (e) { return ""; }
}
/* a whole playbook as one file */
function exportBook(sportKey, id){
  mkSaveNow();
  const book = booksFor(sportKey).find(b => b.id === id), plays = bookPlays(sportKey, id); if (!book || !plays.length) return;
  ioBox.dataset.mode = "export";
  const h = ioShell("Export this playbook", `Every play in “${book.name}” goes out together. Opening it with Open a play, here or on any device, adds the playbook and its plays.`);
  ioTake(bookCode(sportKey, book.name, plays), fileName(book.name, "playbook") + "-playbook.json", "The playbook as text");
  h.focus({preventScroll:true});
}
function openIo(mode, what){
  ioBox.dataset.mode = mode;
  const sp = SPORT[state.sport];
  if (mode === "export") {
    /* the play on the board (a playbook is exported from its own buttons) */
    mkSaveNow();
    const it = Maker.it; if (!it) return;
    const h = ioShell("Export this play", "The whole play goes with it: the line-ups, every step and its timing, the labels and the words. Bring it back, on any device, with Open a play at the top of the page.");
    ioTake(lessonCode(it), fileName(it.title, "play") + ".json", "The play as text");
    h.focus({preventScroll:true});
  } else if (mode === "ask") {
    /* the play and its format as one text to paste into a chat with Claude. The page talks to no AI itself. */
    mkSaveNow();
    const it = Maker.it; if (!it) { closeIo(); return; }
    /* a new play with nothing drawn yet is created; any other play is changed */
    const fresh = mkEmpty(it);
    const h = ioShell(fresh ? "Create this play with Claude" : "Change this play with Claude", "");
    const text = (fresh
      ? `I am using Sportifacts Playbook, a coaching clipboard that reads a play as one JSON object. Create the play I describe, starting from the line-up below, and answer with the whole play as ONE JSON object and nothing else.\n\nThe play I want: (write it here)\n\nMy starting line-up:\n`
      : `I am using Sportifacts Playbook, a coaching clipboard that reads a play as one JSON object. Change my play as I describe, and answer with the whole changed play as ONE JSON object and nothing else.\n\nWhat I want changed: (write it here)\n\nMy play:\n`)
      + `${lessonCode(it)}\n\n${formatText(sp.key, "")}`;
    const t = ioTake(text, "", "The play and its format, for Claude", {copyOnly:true});
    ioSteps([
      ["Copy the text below.", t.copy, ioSaid()],
      [fresh ? "Paste it into a chat with Claude and, on its first lines, describe the play you want." : "Paste it into a chat with Claude and, on its first lines, say what you want changed."],
      ["Copy the play Claude writes back and bring it in here.", mkBtn("Open a play", "mk-btn sm", () => openIo("open"))]]);
    t.box.rows = 8; ioBox.appendChild(t.box);
    h.focus({preventScroll:true});
  } else if (mode === "format") {
    /* Create a play. Two ways, for the sport picked at the top. First: have an AI assistant write it from the play format, a
       description of a play as one JSON object (the shape is the same for every sport; the field's coordinates, the line-ups
       and the example are the chosen sport's). Second: draw it on the board, starting from the usual line-ups. */
    const k = SPORT[what] ? what : state.sport && SPORT[state.sport] ? state.sport : SPORTS[0].key, low = SPORT[k].name.toLowerCase();
    const h = ioShell("Create a play", "");
    const part = text => { const e = document.createElement("h3"); e.className = "io-part"; e.textContent = text; ioBox.appendChild(e); };
    const pick = mkSelect(SPORTS.map(s => [s.key, s.name]), k, v => openIo("format", v)); pick.querySelector("select").id = "createSport";
    const sport = document.createElement("label"); sport.className = "mk-row io-pick"; sport.append("Sport", pick); ioBox.appendChild(sport);
    part("Have an AI assistant write it");
    const t = ioTake(formatText(k, formatExample(k)), "", "The play format", {copyOnly:true}); t.copy.textContent = "Copy the format";
    ioSteps([
      ["Copy the play format. It tells an AI assistant how to write a play this page can open.", t.copy, ioSaid()],
      [`Paste it into your AI assistant and describe the ${low} play, or the whole playbook, you want.`],
      ["Copy what it writes and bring it back here.", mkBtn("Open a play", "mk-btn sm", () => openIo("open"))]]);
    const more = document.createElement("details"); more.className = "io-more"; const sum = document.createElement("summary"); sum.textContent = "Read the play format"; t.box.rows = 9; more.append(sum, t.box); ioBox.appendChild(more);
    if (canMake(k)) {
      part("Or draw it yourself");
      const draw = document.createElement("div"); draw.className = "io-step"; const say = document.createElement("span"); say.textContent = "Start from the usual line-ups, drag the players and add steps.";
      draw.append(say, mkBtn(`New ${low} play`, "mk-btn", () => createIn(k))); ioBox.appendChild(draw);
    }
    h.focus({preventScroll:true});
  } else {
    /* Open a play: a file, or pasted text. The text is checked as it is typed or pasted, and the line under the box says what it
       reads as, what will be put right, or what is wrong with it. */
    const h = ioShell("Open a play", "Bring in a play or a playbook: choose its file or paste its text. It can come from Export here, or from an AI assistant that was given the play format under Create a play.");
    const row = document.createElement("div"); row.className = "mk-row";
    const file = document.createElement("input"); file.type = "file"; file.accept = ".json,.txt,application/json,text/plain"; file.setAttribute("aria-label", "A play or playbook file");
    const box = document.createElement("textarea"); box.rows = 6; box.id = "openText"; box.placeholder = "Or paste a play's or a playbook's text here"; box.setAttribute("aria-label", "A play or a playbook as text"); box.setAttribute("aria-describedby", "openCheck"); box.spellcheck = false;
    const say = document.createElement("div"); say.className = "io-check"; say.id = "openCheck"; say.setAttribute("role", "status");
    const go = mkBtn("Open it", "mk-go", () => { const r = checkFile(box.value); tell(r); if (r.ok) take(r); }); go.id = "openGo"; go.disabled = true;
    /* the line under the box: nothing yet, what it reads as (and what will be put right), or what is wrong */
    function tell(r, from){
      say.innerHTML = ""; say.className = "io-check" + (r.empty ? "" : r.ok ? " good" : " bad");
      box.setAttribute("aria-invalid", String(!r.ok && !r.empty)); go.disabled = !r.ok;
      if (r.empty) return;
      const p = document.createElement("p"); p.textContent = (from ? from + ": " : "") + (r.ok ? r.say : r.why); say.appendChild(p);
      if (r.ok && r.notes.length) { const ul = document.createElement("ul"); r.notes.slice(0, 5).forEach(t => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); if (r.notes.length > 5) { const li = document.createElement("li"); li.textContent = `And ${r.notes.length - 5} more.`; ul.appendChild(li); } say.appendChild(ul); }
    }
    const take = r => {
      const k = r.plays[0].sport, plays = r.plays, fix = r.notes.length ? ` ${r.notes.length === 1 ? "1 thing was" : r.notes.length + " things were"} put right on the way in.` : "";
      let said = "";
      if (r.name || plays.length > 1) {
        /* a playbook arrives as a new playbook; a name already taken gets a number */
        const taken = new Set(booksFor(k).map(b => b.name)); let name = r.name || "Opened plays";
        for (let n = 2; taken.has(name) && n < 99; n++) name = `${r.name || "Opened plays"} (${n})`.slice(0, 40);
        const id = saveBook(k, null, name), into = id == null ? curBook(k) : id;
        let kept = 0; plays.forEach(m => { m.book = into; m.via = "open"; if (saveMade(m)) kept++; });
        if (!kept) { tell({ok:false, why:"This browser has no room to keep those plays."}); return; }
        state.book[k] = into;
        said = `Added ${kept} ${kept === 1 ? "play" : "plays"} ${id == null ? `to “${bookTitle(k, into)}”` : `as the playbook “${name}”`}.`;
        closeIo(); closePlay(); openMaker(madeAll().find(m => m.id === plays[0].id) || plays[0], true);
      } else {
        const m = plays[0]; m.book = curBook(k); m.via = "open";
        closeIo(); closePlay(); openMaker(m, true); Maker.dirty = true; mkSaveNow();
        said = Maker.dirty ? "This browser would not save it" : `Added to “${bookTitle(k, m.book)}”.`;
      }
      renderCrumbs(); setLib("mine"); autoPlay(); mkNote(said + fix);
    };
    let wait = 0;
    box.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => tell(checkFile(box.value)), 140); });
    box.addEventListener("paste", () => { clearTimeout(wait); wait = setTimeout(() => tell(checkFile(box.value)), 0); });
    box.addEventListener("keydown", e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !go.disabled) { e.preventDefault(); go.click(); } });
    file.addEventListener("change", () => { const f = file.files && file.files[0]; if (!f) return; if (f.size > 3000000) { tell({ok:false, why:"That file is too big to be a playbook."}, f.name); return; }
      const rd = new FileReader(); rd.onload = () => { const r = checkFile(String(rd.result || "")); if (r.ok) take(r); else tell(r.empty ? {ok:false, why:"The file is empty."} : r, f.name); }; rd.onerror = () => tell({ok:false, why:"That file could not be read."}, f.name); rd.readAsText(f); });
    row.append(file); ioBox.append(row, box, say);
    const act = document.createElement("div"); act.className = "mk-row"; act.append(go); ioBox.appendChild(act);
    const mine = document.createElement("div"); mine.className = "io-step io-aside"; const q = document.createElement("span"); q.textContent = "Looking for a play you already saved?";
    mine.append(q, mkBtn("My playbooks", "mk-btn sm", () => { closeIo(); show("books"); })); ioBox.appendChild(mine);
    h.focus({preventScroll:true});
  }
}
/* asks for one name (a new playbook's) in the box over the page */
function askName(o){
  ioBox.dataset.mode = o.mode;
  ioShell(o.title, o.sub || "");
  const form = document.createElement("form"); form.className = "mk-row"; form.autocomplete = "off";
  const name = document.createElement("input"); name.type = "text"; name.maxLength = o.max || 40; name.placeholder = o.hint || ""; name.setAttribute("aria-label", o.label); name.value = o.value || "";
  const go = document.createElement("button"); go.type = "submit"; go.className = "mk-go"; go.textContent = o.go || "Save";
  form.append(name, go); ioBox.appendChild(form);
  form.addEventListener("submit", e => { e.preventDefault(); const v = name.value.replace(/\s+/g, " ").trim().slice(0, o.max || 40);
    if (!v && !o.empty) { ioNote("Type a name first.", true); name.focus(); return; }
    const no = o.check ? o.check(v) : ""; if (no) { ioNote(no, true); name.focus(); return; }
    closeIo(); o.done(v); });
  name.focus({preventScroll:true}); name.select();
}
$("#exportBtn").addEventListener("click", () => openIo("export"));
$("#aiTipHow").addEventListener("click", () => openIo("ask"));
$("#aiTipNo").addEventListener("click", () => { lsSet(TIP_KEY, 1); $("#aiTip").hidden = true; });
/* while the box is up: Escape closes it, and Tab goes round inside it */
document.addEventListener("keydown", e => {
  if (ioBox.hidden) return;
  if (e.key === "Escape") { e.preventDefault(); closeIo(); return; }
  if (e.key !== "Tab") return;
  const can = [...ioBox.querySelectorAll('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled && el.offsetParent);
  if (!can.length) { e.preventDefault(); return; }
  const first = can[0], last = can[can.length - 1], at = document.activeElement;
  if (!ioBox.contains(at) || at === ioBox.querySelector("h2")) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
});
