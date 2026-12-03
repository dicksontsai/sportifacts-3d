/* ================= App ================= */
const App = {};
const state = {screen:"home", sport:null, know:"fan", goal:null, lens:"Fan", level:null, lesson:null, turns:[], board:null, knows:"", metric:false, tabs:{}, levels:{}};
try { const s = JSON.parse(localStorage.getItem("filmroom.prefs") || "{}"); if (s && typeof s === "object") { if (KNOW.some(k => k.key === s.know)) state.know = s.know; state.knows = typeof s.knows === "string" ? s.knows : ""; state.metric = !!s.metric; if (LENSES.includes(s.lens)) state.lens = s.lens; if (s.levels && typeof s.levels === "object") state.levels = s.levels; } } catch (e) {}
function savePrefs(){ try { localStorage.setItem("filmroom.prefs", JSON.stringify({know:state.know, lens:state.lens, knows:state.knows, metric:state.metric, levels:state.levels})); } catch (e) {} }

/* Three levels: the hub, a sport, a play. Back always goes up one. Preferences sits beside them:
   it opens from the header anywhere, and Back returns to the screen it was opened from, left as it was. */
const SCREENS = {home:"Home", sport:"Sport", lesson:"Lesson", prefs:"Prefs"};
/* the lesson maker ("make") sits at a play's level and uses the play's screen and board, with its own panel in place of the words */
const onBoard = s => s === "lesson" || s === "make";
let prefsFrom = "home";
function show(screen){
  const from = state.screen, kept = from === "prefs" && onBoard(prefsFrom);
  if (onBoard(from) && screen !== from) { setPlaying(false); if (screen !== "prefs") state.board = null; }
  if (kept && screen !== prefsFrom) { if (busy && ctl) ctl.abort(); state.board = null; }
  /* the maker closes (and saves) when the viewer leaves it for anywhere but Preferences */
  if (screen !== "make" && (from === "make" ? screen !== "prefs" : from === "prefs" && prefsFrom === "make")) mkLeave();
  if (screen === "prefs" && from !== "prefs") prefsFrom = from;
  state.screen = screen;
  Object.entries(SCREENS).forEach(([k, n]) => $("#scr"+n).hidden = k !== (screen === "make" ? "lesson" : screen));
  $("#app").classList.toggle("locked", onBoard(screen));
  $("#backBtn").hidden = screen === "home";
  $("#prefsBtn").hidden = screen === "prefs";
  $("#foot").hidden = onBoard(screen);
  mkMode(screen === "make");
  if (screen === "home") renderHome();
  if (screen === "sport") renderSport();
  if (screen === "prefs") renderPrefs();
  if (screen === "lesson") paintChatFor();
  renderCrumbs(); if (!(kept && screen === prefsFrom)) window.scrollTo(0,0);
}
function back(){
  if (state.screen === "prefs") return show(prefsFrom);
  if (busy && ctl) ctl.abort(); show(onBoard(state.screen) ? "sport" : "home");
}
$("#backBtn").addEventListener("click", back);
$("#prefsBtn").addEventListener("click", () => show("prefs"));
$("#chatForBtn").addEventListener("click", e => { e.preventDefault(); show("prefs"); });
$("#homeBtn").addEventListener("click", () => { if (busy && ctl) ctl.abort(); show("home"); });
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
    const b = document.createElement("button"); b.type = "button"; b.className = "sport-chip"; b.dataset.sport = sp.key; b.textContent = sp.name;
    b.addEventListener("click", () => pickSport(sp.key));
    if (!sp.custom) return chips.appendChild(b);
    const wrap = document.createElement("span"); wrap.className = "chip-wrap"; wrap.appendChild(b);
    const x = document.createElement("button"); x.type = "button"; x.className = "chip-x"; x.setAttribute("aria-label", `Remove ${sp.name}`); x.title = "Remove"; x.textContent = "×";
    x.addEventListener("click", () => removeSport(sp.key)); wrap.appendChild(x); chips.appendChild(wrap);
  });
  const open = document.createElement("button"); open.type = "button"; open.className = "sport-chip add-open"; open.textContent = "Another sport…";
  const form = document.createElement("form"); form.className = "add-form"; form.hidden = true; form.autocomplete = "off";
  form.innerHTML = `<input maxlength="30" placeholder="e.g. Cricket" aria-label="Which sport?"><button type="submit">Add</button><button type="button" class="add-cancel">Cancel</button>`;
  open.addEventListener("click", () => { open.hidden = true; form.hidden = false; form.querySelector("input").focus(); });
  form.querySelector(".add-cancel").addEventListener("click", () => { form.hidden = true; open.hidden = false; open.focus(); });
  form.addEventListener("submit", e => { e.preventDefault(); const v = form.querySelector("input").value.trim().replace(/\s+/g, " "); if (v) addSport(v); });
  chips.append(open, form);
  const sel = $("#ownSport"), cur = sel.value || state.sport || "football"; sel.innerHTML = "";
  SPORTS.forEach(sp => { const o = document.createElement("option"); o.value = sp.key; o.textContent = sp.name; o.selected = sp.key === cur; sel.appendChild(o); });
}
function addSport(name){
  name = name.slice(0, 30); name = name[0].toUpperCase() + name.slice(1);
  const existing = SPORTS.find(x => x.name.toLowerCase() === name.toLowerCase());
  if (existing) return pickSport(existing.key);
  const list = lsGet("filmroom.sports", []); list.push(name); lsSet("filmroom.sports", list.slice(-12));
  const c = customSport(name, SPORTS.filter(x => x.custom).length); SPORTS.push(c); SPORT[c.key] = c;
  pickSport(c.key);
}
function removeSport(key){
  const sp = SPORT[key]; if (!sp) return;
  lsSet("filmroom.sports", lsGet("filmroom.sports", []).filter(n => n.toLowerCase() !== sp.name.toLowerCase()));
  SPORTS.splice(SPORTS.indexOf(sp), 1); delete SPORT[key]; renderHome();
}
/* each built-in sport names its own levels of play, lesson lists and a line about each level in content/<sport>.json */
SPORTS.forEach(s => { const C = CONTENT[s.key]; if (C && Array.isArray(C.levels) && C.levels.length) s.levels = C.levels.slice(); });
function goalsFor(sp){
  const C = CONTENT[sp.key], own = C && Array.isArray(C.tabs) && C.tabs.length ? C.tabs : GOALS_OWN;
  /* every list shows to every viewer: who is watching is a matter for Claude's answers, not for the lessons */
  return own;
}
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

/* your own play, from the hub: a description, or one frame of a clip */
function openOwn(focus){
  $("#ownForm").hidden = false; $("#ownDescribe").setAttribute("aria-expanded", "true");
  if (focus) { $("#ownForm").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"nearest"}); if (!$("#ownQ").disabled) $("#ownQ").focus({preventScroll:true}); }
}
$("#ownDescribe").addEventListener("click", () => openOwn(true));
$("#ownFrame").addEventListener("click", () => {
  openOwn(false);
  if (imagesOK) return $("#file").click();
  $("#ownForm").querySelector(".availHint").textContent = sampleOff ? "" : "Reading a frame needs Claude with images, which this view does not offer. You can still describe the play in words.";
  $("#ownForm").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"nearest"});
});
$("#ownForm").addEventListener("submit", e => {
  e.preventDefault(); const q = $("#ownQ").value.trim(); if (!q && !attached) return;
  setSport($("#ownSport").value); state.goal = "mine"; state.tabs[state.sport] = "mine";
  $("#ownQ").value = ""; openQuestion(q);
});

/* 2. a sport */
function pickBtns(box, opts, cur, label, onPick){
  box.innerHTML = "";
  opts.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = label(o); b.setAttribute("aria-pressed", String(o === cur)); b.addEventListener("click", () => onPick(o)); box.appendChild(b); });
}
const mineFor = sp => lsGet(MINE_KEY, []).filter(x => x && x.sport === sp.key && typeof x.text === "string" && typeof x.title === "string").slice(0, 12);
/* the viewer's own list: lessons they made (where the sport has a board to make them on) and answers Claude drew for them */
function tabsFor(sp){ const t = goalsFor(sp).slice(); if (state.goal === "mine" || mineFor(sp).length || canMake(sp.key)) t.push({key:"mine", title: canMake(sp.key) ? "My lessons" : sp.field ? "My plays" : "My questions"}); return t; }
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
function renderMine(sp, list){
  const mine = mineFor(sp), made = mkList(sp, list);
  if (made && mine.length) list.appendChild(mkListHead("Drawn by Claude for you"));
  if (!mine.length && made) return;
  if (!mine.length) { const p = document.createElement("p"); p.className = "note"; p.textContent = "Nothing saved yet. Ask a question below and the answer is kept here, in this browser."; list.appendChild(p); return; }
  mine.forEach(m => {
    const row = topicRow(m.title, [m.level, m.lens && m.lens !== "Fan" ? m.lens + " view" : ""].filter(Boolean).join(" · "), () => openMine(m));
    const block = parseBlock(splitAnswer(m.text).json);
    if (block && block.board) wantThumb(row.art, "mine:" + m.id, sp.key, atLevel(block.board, m.level), th => row.meta.textContent = lengthText(th)); else row.b.classList.add("plain");
    const wrap = document.createElement("div"); wrap.className = "topic-wrap"; wrap.appendChild(row.b);
    const x = document.createElement("button"); x.type = "button"; x.className = "topic-x"; x.textContent = "×"; x.setAttribute("aria-label", `Remove “${m.title}”`); x.title = "Remove";
    x.addEventListener("click", () => { lsSet(MINE_KEY, lsGet(MINE_KEY, []).filter(y => y.id !== m.id)); renderSport(); });
    wrap.appendChild(x); list.appendChild(wrap);
  });
}
/* 3. the lessons of a list, at the level being viewed */
function topicPool(sp){
  const li = sp.levels.indexOf(state.level), C = CONTENT[sp.key] && CONTENT[sp.key].topics && CONTENT[sp.key].topics[state.goal];
  return (Array.isArray(C) ? C : []).filter(t => !Array.isArray(t.levels) || t.levels.includes(li));
}
let topicReq = 0;
async function customTopics(sp, draw){
  const key = state.goal, cacheKey = `filmroom.topics2.${sp.key}.${key}.${state.level}`;
  const cached = lsGet(cacheKey, null);
  if (Array.isArray(cached) && cached.length) return draw(cached);
  const list = $("#topicList"); const my = ++topicReq;
  list.innerHTML = `<p class="note"><span class="thinking"><i></i><i></i><i></i></span> Finding good starting points for ${sp.name.toLowerCase()}…</p>`;
  const s = sampleFn || await samplePromise;
  if (my !== topicReq) return;
  if (!s) { list.innerHTML = ""; const p = document.createElement("p"); p.className = "note"; p.textContent = `Topics for ${sp.name} come from Claude, which works when this page is opened in Claude. You can still type a question below.`; list.appendChild(p); return; }
  const goal = goalsFor(sp).find(g => g.key === state.goal);
  const who = ({kid:"is a kid around 8 to 13", new:"is brand new to the sport", fan:"watches a lot and knows the basics", played:"has played it"}[state.know] || "watches a lot") + (state.lens === "Parent" ? ", and is a parent watching their own child play" : "");
  try {
    const arr = await s.json(`Suggest 4 starting topics for a viewer who ${who}, learning ${sp.name} at the ${state.level} level. They chose: "${goal ? goal.title + ": " + goal.text : state.goal}". ${isNewish() ? "" : "Skip fundamentals they already know. "}Each title is a direct headline that says what athletes or teams actually do (max 48 characters); each desc is a one-line hook (max 80 characters). If "${sp.name}" is not a real sport or game, return an empty array.
Reply with only a JSON array like [{"title":"...","desc":"..."}].`, modelOptions(claudeAsk()));
    if (my !== topicReq) return;
    const clean = (Array.isArray(arr) ? arr : []).filter(t => t && typeof t.title === "string" && t.title.trim()).slice(0, 4).map((t, i) => ({id:"g"+i, title:t.title.trim().slice(0, 60), desc:String(t.desc || "").trim().slice(0, 100)}));
    if (!clean.length) { list.innerHTML = ""; const p = document.createElement("p"); p.className = "note"; p.textContent = `Claude couldn't find topics for “${sp.name}”. Try asking a question below.`; list.appendChild(p); return; }
    lsSet(cacheKey, clean); draw(clean);
  } catch (e) {
    if (my !== topicReq) return;
    list.innerHTML = ""; const p = document.createElement("p"); p.className = "note"; p.textContent = e && e.code === "rate_limited" ? "Claude is busy right now. Try again in a minute." : "Couldn't load topics. You can still ask a question below."; list.appendChild(p);
  }
}
/* My topics: questions this viewer asked, kept in this browser */
const MINE_KEY = "filmroom.mine";
function saveMine(entry){
  const all = lsGet(MINE_KEY, []).filter(x => x && x.id !== entry.id && !(x.sport === entry.sport && x.title.toLowerCase() === entry.title.toLowerCase()));
  all.unshift(entry); lsSet(MINE_KEY, all.slice(0, 40));
}
function openMine(m){
  startLesson(m.title);
  const sp = splitAnswer(m.text);
  $("#lessonBody").innerHTML = md(sp.prose || m.text);
  const block = parseBlock(sp.json); const board = block && block.board ? buildAny(block.board, m.level) : null;
  if (board) { state.board = board; renderVisual(board); autoPlay(board, 400); } else showEmptyVisual("", false, true);
  state.turns.push({role:"user", content:m.title}, {role:"assistant", content:m.text});
  { const fu = (block && Array.isArray(block.followups) ? block.followups : []).filter(q => typeof q === "string" && q.trim()).slice(0, 3); const cn = chipsFor(fu); if (cn) $("#lessonBody").appendChild(cn); }
}
function renderSport(){
  const sp = SPORT[state.sport]; dropThumbJobs(); topicReq++;
  $("#spName").textContent = sp.name; $("#spHook").textContent = sp.custom ? "Added by you. Claude suggests where to start and draws each answer." : sp.hook;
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
      else { row.b.classList.add("plain"); row.meta.textContent = tp.lesson ? "Words only" : "Claude draws this one"; }
      list.appendChild(row.b);
    });
  };
  if (state.goal === "mine") renderMine(sp, list); else if (sp.custom) customTopics(sp, drawList); else drawList(topicPool(sp));
  $("#topicQ").placeholder = {football:"What's a two-high shell?", soccer:"What's a false 9?", basketball:"What's drop coverage?", golf:"Why do pros lead with the hips?", tennis:"Why serve wide on the deuce side?"}[state.sport] || "Ask anything"; $("#topicQ").style.height = "";
  $("#makeBlock").hidden = !canMake(sp.key) || state.goal === "mine";   // My lessons has its own Make a lesson button
  const more = $("#moreBlock"); more.innerHTML = ""; more.hidden = true;
  const EXPERIENCES = {football:[{title:"Call plays from the booth", text:"Read the defense and radio the call to your QB.", url:"https://claude.ai/artifact/CYiaBzucbTGV8wUa1jwFa8"},{title:"Call the game on TV", text:"Do play-by-play for a live drive.", url:"https://claude.ai/artifact/MWeNDVQ2hTvWwfKuE9SSci"},{title:"Run the TV truck", text:"Pick the cameras and replays as the producer.", url:"https://claude.ai/artifact/JwVnFKZjiCtkSB7SFDbqhF"}]};
  if (EXPERIENCES[state.sport]) {
    more.hidden = false; const h = document.createElement("h3"); h.textContent = `More ways to learn ${sp.name.toLowerCase()}`; more.appendChild(h);
    EXPERIENCES[state.sport].forEach(x => { const d = document.createElement(x.url ? "a" : "div"); d.className = "exp"; if (x.url) { d.href = x.url; d.target = "_blank"; d.rel = "noopener"; } d.innerHTML = `<div><b></b><span class="note"></span></div><small>${x.url ? "Open ↗" : "Coming soon"}</small>`; d.querySelector("b").textContent = x.title; d.querySelector(".note").textContent = x.text; d.firstChild.style.flex = "1"; more.appendChild(d); });
  }
}
$("#topicAsk").addEventListener("submit", e => { e.preventDefault(); const q = $("#topicQ").value.trim(); if (!q && !attached) return; $("#topicQ").value = ""; openQuestion(q); });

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
/* who Claude is answering in the lesson's chat, in a few words: the same choices Preferences holds */
function prefsLine(){
  const sp = SPORT[state.sport], lens = lensName(sp, state.lens);
  return [KNOW.find(k => k.key === state.know).who, lens === "Fan" ? "" : lens === "Parent" ? "parent of a player" : lens.toLowerCase() + "'s view",
    state.knows && (!sp || state.knows !== sp.name) ? "knows " + state.knows.toLowerCase() : "", state.metric ? "metric" : ""].filter(Boolean).join(", ");
}
function paintChatFor(){ $("#chatForBtn").textContent = prefsLine(); const q = $("#followQ"); q.placeholder = innerWidth < 480 ? "Ask Claude" : "Ask Claude about this lesson"; }
function renderPrefs(){
  const box = $("#knowSeg"); box.innerHTML = "";
  KNOW.forEach(k => {
    const b = document.createElement("button"); b.type = "button"; b.className = "know"; b.setAttribute("aria-pressed", String(k.key === state.know));
    const t = document.createElement("b"); t.textContent = k.title; const d = document.createElement("span"); d.textContent = k.text; b.append(t, d);
    b.addEventListener("click", () => { state.know = k.key; savePrefs(); renderPrefs(); }); box.appendChild(b);
  });
  /* a sport has its own word for a player and an official; without a sport open, the plain ones */
  const sp = SPORT[state.sport];
  pickBtns($("#lensSeg"), LENSES, state.lens, o => o === "Parent" ? "Parent of a player" : sp ? lensName(sp, o) : o, v => { state.lens = v; savePrefs(); renderPrefs(); });
  const sel = $("#knowsSel"); sel.innerHTML = "";
  ["", ...KNOWN_SPORTS].forEach(o => { const op = document.createElement("option"); op.value = o; op.textContent = o || "None"; op.selected = o === state.knows; sel.appendChild(op); });
  pickBtns($("#unitsSeg"), ["yards", "metric"], state.metric ? "metric" : "yards", o => o === "metric" ? "Metres too" : "Yards and feet", v => { state.metric = v === "metric"; savePrefs(); renderPrefs(); });
}
$("#knowsSel").addEventListener("change", e => { state.knows = e.target.value; if (state.knows && !["Basketball","Baseball","Football"].includes(state.knows)) state.metric = true; savePrefs(); renderPrefs(); });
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
  dropThumbJobs(); state.turns = []; state.made = null; $("#followThread").innerHTML = ""; $("#lessonTitle").textContent = title; lensChips();
  show("lesson"); $("#readerScroll").scrollTop = 0;
}
function openTopic(tp){
  const L = tp.lesson && tp.lesson.text ? tp.lesson : null;
  /* a starter lesson always opens as written; who is watching only shapes what Claude says when asked */
  if (L) {
    startLesson(tp.title);
    $("#lessonBody").innerHTML = md(L.text);
    const b = L.board ? buildAny(L.board) : null;
    if (b) { state.board = b; renderVisual(b); autoPlay(b, 500); } else showEmptyVisual("", false, true);
    state.turns.push({role:"user", content:`Teach me: ${tp.title}.`}, {role:"assistant", content: L.text + "\n\n```board\n" + JSON.stringify({board:L.board || null, followups:[]}) + "\n```"});
    const fu = (L.followups || []).filter(q => typeof q === "string").slice(0, 3); { const cn = chipsFor(fu); if (cn) $("#lessonBody").appendChild(cn); }
    { const sn = sourcesNode(L.sources); if (sn) $("#lessonBody").appendChild(sn); }
    return;
  }
  startLesson(tp.title);
  askClaude(`Teach me: ${tp.title}${tp.desc ? " (" + tp.desc + ")" : ""}`, {main:true});
}
function openQuestion(q){
  const img = attached;
  startLesson(q || "Reading your frame");
  askClaude(q || IMAGE_Q, {main:true, img, save: q || "Reading your frame"});
}
const IMAGE_Q = "Read this frame: what's going on, and what should I watch for?";

