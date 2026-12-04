/* ================= App ================= */
const state = {screen:"home", sport:null, goal:null, level:null, board:null, text:"", made:null, tabs:{}, levels:{}};
/* the level last picked for each sport is kept in this browser */
try { const s = JSON.parse(localStorage.getItem("filmroom.prefs") || "{}"); if (s && typeof s === "object" && s.levels && typeof s.levels === "object") state.levels = s.levels; } catch (e) {}
function savePrefs(){ try { localStorage.setItem("filmroom.prefs", JSON.stringify({levels:state.levels})); } catch (e) {} }

/* Three levels: the hub, a sport, a play. Back always goes up one. */
const SCREENS = {home:"Home", sport:"Sport", lesson:"Lesson"};
/* the lesson maker ("make") sits at a play's level and uses the play's screen and board, with its own panel in place of the words */
const onBoard = s => s === "lesson" || s === "make";
function show(screen){
  const from = state.screen;
  if (onBoard(from) && screen !== from) { setPlaying(false); state.board = null; }
  /* the maker closes (and saves) when the viewer leaves it */
  if (from === "make" && screen !== "make") mkLeave();
  state.screen = screen;
  Object.entries(SCREENS).forEach(([k, n]) => $("#scr"+n).hidden = k !== (screen === "make" ? "lesson" : screen));
  $("#app").classList.toggle("locked", onBoard(screen));
  $("#backBtn").hidden = screen === "home";
  $("#foot").hidden = onBoard(screen);
  mkMode(screen === "make");
  if (screen === "home") renderHome();
  if (screen === "sport") renderSport();
  renderCrumbs(); window.scrollTo(0,0);
}
function back(){ show(onBoard(state.screen) ? "sport" : "home"); }
$("#backBtn").addEventListener("click", back);
$("#homeBtn").addEventListener("click", () => show("home"));
function renderCrumbs(){
  /* the trail names the levels above this one; the page's own heading says where you are */
  const c = $("#crumbs"); c.innerHTML = "";
  $("#homeBtn").disabled = state.screen === "home";
  if (!onBoard(state.screen) || !state.sport) return;
  const sp = SPORT[state.sport];
  const add = (text, title, cls) => {
    const sl = document.createElement("span"); sl.className = "sep " + cls; sl.textContent = "/"; sl.setAttribute("aria-hidden", "true");
    const b = document.createElement("button"); b.type = "button"; b.className = "crumb " + cls; b.textContent = text; b.title = title; b.addEventListener("click", back);
    c.append(sl, b);
  };
  add(sp.name, `All ${sp.name.toLowerCase()} lessons`, "up");
  const tab = tabsFor(sp).find(g => g.key === state.goal);
  if (tab) add(tab.title, "Back to the list", "hide-sm");
}

/* A still of a real diagram for a card or a row. The big board's own drawing code makes it, and the result is copied out,
   so a card can never show something the board would not. One at a time, between frames, so a long list never holds up a tap. */
const thumbCache = new Map(), thumbJobs = []; let thumbN = 0, thumbTimer = 0;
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
    out.html = `<div class="${boardEl.className} thumb" style="${esc(boardEl.getAttribute("style") || "")}">${copy.outerHTML.replace(/(id="|url\(#)((?:arr|tee)-[a-z]+)/g, `$1$2-t${n}`)}</div>`;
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
function pumpThumbs(){
  thumbTimer = 0;
  if (onBoard(state.screen)) { thumbJobs.length = 0; return; }
  const t0 = performance.now();
  while (thumbJobs.length && performance.now() - t0 < 10) {
    const j = thumbJobs.shift();
    if (!thumbCache.has(j.key)) thumbCache.set(j.key, makeThumb(j.sport, j.spec));
    j.put(thumbCache.get(j.key));
  }
  showEmptyVisual();
  if (thumbJobs.length) thumbTimer = setTimeout(pumpThumbs, 16);
}
function dropThumbJobs(){ thumbJobs.length = 0; if (thumbTimer) { clearTimeout(thumbTimer); thumbTimer = 0; } }
const allTopics = k => { const seen = new Map(); Object.values((CONTENT[k] && CONTENT[k].topics) || {}).forEach(list => (list || []).forEach(t => { if (t && t.id && !seen.has(t.id)) seen.set(t.id, t); })); return [...seen.values()]; };

/* 1. the hub */
function renderHome(){
  dropThumbJobs();
  const g = $("#sportGrid"); g.innerHTML = "";
  const chips = $("#sportChips"); chips.innerHTML = "";
  SPORTS.forEach(sp => {
    /* the card shows the sport's chosen play, or failing that its first play that is drawn from above */
    const all = allTopics(sp.key), flat = t => t.lesson && t.lesson.board && t.lesson.board.visual !== "body";
    const play = sp.field ? all.find(t => t.id === HUB_PLAY[sp.key] && flat(t)) || all.find(t => !(CONTENT[sp.key].topics.basics || []).includes(t) && flat(t)) : null;
    if (play) {
      const b = document.createElement("button"); b.type = "button"; b.className = "sport"; b.dataset.sport = sp.key;
      const art = document.createElement("div"); art.className = "art empty"; art.style.setProperty("--tint", sp.color);
      const t = document.createElement("b"); t.textContent = sp.name; const n = document.createElement("span"); n.textContent = `${all.length} lessons`;
      b.append(art, t, n); b.addEventListener("click", () => pickSport(sp.key)); g.appendChild(b);
      wantThumb(art, "hub:" + sp.key, sp.key, atLevel(play.lesson.board, sp.levels[Array.isArray(play.levels) ? play.levels[0] : sp.levels.length - 1]));
      return;
    }
    /* a sport with no play to show is a plain chip under the grid */
    const b = document.createElement("button"); b.type = "button"; b.className = "sport-chip"; b.dataset.sport = sp.key; b.textContent = sp.name;
    b.addEventListener("click", () => pickSport(sp.key)); chips.appendChild(b);
  });
}
/* each sport names its own levels of play, lesson lists and a line about each level in content/<sport>.json */
SPORTS.forEach(s => { const C = CONTENT[s.key]; if (C && Array.isArray(C.levels) && C.levels.length) s.levels = C.levels.slice(); });
/* a sport's lesson lists, the same for every viewer */
function goalsFor(sp){ const C = CONTENT[sp.key]; return C && Array.isArray(C.tabs) ? C.tabs : []; }
const firstGoal = sp => goalsFor(sp)[0].key;
const levelIndex = () => { const sp = SPORT[state.sport]; return sp ? Math.max(0, sp.levels.indexOf(state.level)) : 0; };
/* a diagram is drawn with the lines of the level being viewed (hash marks, the lane, the arc, the pool), unless it names its own */
const atLevel = (spec, level) => spec && typeof spec === "object" && !spec.lines && spec.visual !== "body" ? {...spec, lines: linesFor(level || state.level)} : spec;
function setSport(k){
  if (state.sport !== k) state.level = null;
  state.sport = k; state.board = null;
  const sp = SPORT[k];
  /* the level last picked for this sport, or its top level */
  if (!sp.levels.includes(state.level)) state.level = sp.levels.includes(state.levels[k]) ? state.levels[k] : sp.levels[sp.levels.length-1];
  state.goal = state.tabs[k] || firstGoal(sp);
}
function pickSport(k){ setSport(k); show("sport"); }

/* 2. a sport */
function pickBtns(box, opts, cur, label, onPick){
  box.innerHTML = "";
  opts.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = label(o); b.setAttribute("aria-pressed", String(o === cur)); b.addEventListener("click", () => onPick(o)); box.appendChild(b); });
}
/* the viewer's own list, where the sport has a board to make lessons on */
function tabsFor(sp){ const t = goalsFor(sp).slice(); if (canMake(sp.key)) t.push({key:"mine", title:"My lessons"}); return t; }
const lengthText = th => th.steps ? `${th.steps} ${th.steps === 1 ? "step" : "steps"} · ${Math.round(th.total)} s` : "";
function topicRow(title, desc, onOpen){
  const b = document.createElement("button"); b.type = "button"; b.className = "topic";
  const art = document.createElement("div"); art.className = "art empty";
  const d = document.createElement("div"); d.className = "tx"; const t = document.createElement("b"); t.textContent = title; d.appendChild(t);
  if (desc) { const s = document.createElement("span"); s.textContent = desc; d.appendChild(s); }
  const meta = document.createElement("small"); d.appendChild(meta);
  b.append(art, d); b.addEventListener("click", onOpen);
  return {b, art, meta};
}
/* 3. the lessons of a list, at the level being viewed */
function topicPool(sp){
  const li = sp.levels.indexOf(state.level), C = CONTENT[sp.key] && CONTENT[sp.key].topics && CONTENT[sp.key].topics[state.goal];
  return (Array.isArray(C) ? C : []).filter(t => !Array.isArray(t.levels) || t.levels.includes(li));
}
function renderSport(){
  const sp = SPORT[state.sport]; dropThumbJobs();
  $("#spName").textContent = sp.name; $("#spHook").textContent = sp.hook;
  pickBtns($("#levelSeg"), sp.levels, state.level, o => o, v => { state.level = v; state.levels[sp.key] = v; savePrefs(); renderSport(); });
  { const notes = CONTENT[sp.key] && CONTENT[sp.key].levelNotes, n = Array.isArray(notes) && typeof notes[levelIndex()] === "string" ? notes[levelIndex()] : ""; $("#levelNote").textContent = n; $("#levelNote").hidden = !n; }
  const tabs = tabsFor(sp); if (!tabs.some(t => t.key === state.goal)) state.goal = tabs[0].key;
  const tb = $("#tabs"); tb.innerHTML = "";
  tabs.forEach(t => { const b = document.createElement("button"); b.type = "button"; b.className = "tab"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(t.key === state.goal)); b.textContent = t.title;
    b.addEventListener("click", () => { state.goal = t.key; state.tabs[sp.key] = t.key; renderSport(); }); tb.appendChild(b); });
  { const on = tb.querySelector('[aria-selected="true"]'); if (on && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = on.offsetLeft - 16; }
  const list = $("#topicList"); list.innerHTML = "";
  const drawList = pool => {
    list.innerHTML = "";
    pool.forEach(tp => {
      const row = topicRow(tp.title, tp.desc, () => openTopic(tp));
      const spec = tp.lesson && tp.lesson.board;
      if (spec) wantThumb(row.art, "t:" + sp.key + ":" + tp.id + ":" + linesFor(state.level), sp.key, atLevel(spec), th => row.meta.textContent = lengthText(th));
      else { row.b.classList.add("plain"); row.meta.textContent = "Words only"; }
      list.appendChild(row.b);
    });
  };
  if (state.goal === "mine") mkList(sp, list); else drawList(topicPool(sp));
  $("#makeBlock").hidden = !canMake(sp.key) || state.goal === "mine";   // My lessons has its own Make a lesson button
  const more = $("#moreBlock"); more.innerHTML = ""; more.hidden = true;
  const EXPERIENCES = {football:[{title:"Call plays from the booth", text:"Read the defense and radio the call to your QB.", url:"https://claude.ai/artifact/CYiaBzucbTGV8wUa1jwFa8"},{title:"Call the game on TV", text:"Do play-by-play for a live drive.", url:"https://claude.ai/artifact/MWeNDVQ2hTvWwfKuE9SSci"},{title:"Run the TV truck", text:"Pick the cameras and replays as the producer.", url:"https://claude.ai/artifact/JwVnFKZjiCtkSB7SFDbqhF"}]};
  if (EXPERIENCES[state.sport]) {
    more.hidden = false; const h = document.createElement("h3"); h.textContent = `More ways to learn ${sp.name.toLowerCase()}`; more.appendChild(h);
    EXPERIENCES[state.sport].forEach(x => { const d = document.createElement(x.url ? "a" : "div"); d.className = "exp"; if (x.url) { d.href = x.url; d.target = "_blank"; d.rel = "noopener"; } d.innerHTML = `<div><b></b><span class="note"></span></div><small>${x.url ? "Open ↗" : "Coming soon"}</small>`; d.querySelector("b").textContent = x.title; d.querySelector(".note").textContent = x.text; d.firstChild.style.flex = "1"; more.appendChild(d); });
  }
}
/* 4. lesson */
let playObs = null;
function autoPlay(b, delay){
  if (reduceMotion) return;
  if (playObs) { playObs.disconnect(); playObs = null; }
  const go = () => setTimeout(() => { if (V && V.b === b) setPlaying(true); }, delay);
  const film = $(".film"); const r = film.getBoundingClientRect();
  if (r.top < innerHeight * 0.7 || typeof IntersectionObserver === "undefined") return go();
  playObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { playObs.disconnect(); playObs = null; go(); } }, {threshold:0.5});
  playObs.observe(film);
}
function lensChips(){
  $("#lessonLens").innerHTML = ""; const s = document.createElement("span"); s.textContent = state.level; $("#lessonLens").appendChild(s);
}
function buildAny(spec, level){
  if (!spec || typeof spec !== "object") return null;
  const sp = SPORT[state.sport];
  if (spec.visual === "body" || !sp.field) { const b = buildBody(spec, state.sport); return b.figures.length ? b : null; }
  const b = buildBoard(atLevel(spec, level), state.sport); return b.players.length ? b : null;
}
/* where a starter lesson's rules and numbers come from: the name is shown, the address is only the link */
function sourcesNode(list){
  const ok = (Array.isArray(list) ? list : []).filter(x => x && typeof x.name === "string" && x.name.trim() && /^https:\/\//.test(x.url || "")).slice(0, 3);
  if (!ok.length) return null;
  const p = document.createElement("p"); p.className = "sources"; p.append(ok.length > 1 ? "Sources: " : "Source: ");
  ok.forEach((x, i) => { if (i) p.append("; "); const a = document.createElement("a"); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = x.name.trim(); p.appendChild(a); });
  return p;
}
function startLesson(title){
  dropThumbJobs(); state.made = null; state.text = ""; $("#lessonTitle").textContent = title; lensChips();
  show("lesson"); $("#readerScroll").scrollTop = 0;
}
/* a starter lesson: its words, its diagram (or none, for a lesson told in words) and where its facts come from */
function openTopic(tp){
  const L = tp.lesson;
  startLesson(tp.title); state.text = L.text;
  $("#lessonBody").innerHTML = md(L.text);
  const b = L.board ? buildAny(L.board) : null;
  if (b) { state.board = b; renderVisual(b); autoPlay(b, 500); } else showEmptyVisual("", false, true);
  { const sn = sourcesNode(L.sources); if (sn) $("#lessonBody").appendChild(sn); }
}
