/* ================= App ================= */
const App = {};
const state = {screen:"home", sport:null, know:null, goal:null, lens:"Fan", level:null, history:[], lesson:null, turns:[], board:null, knows:"", metric:false};
try { const s = JSON.parse(localStorage.getItem("filmroom.prefs") || "{}"); if (s && typeof s === "object") { state.know = s.know || null; state.knows = typeof s.knows === "string" ? s.knows : ""; state.metric = !!s.metric; } } catch (e) {}
function savePrefs(){ try { localStorage.setItem("filmroom.prefs", JSON.stringify({know:state.know, knows:state.knows, metric:state.metric})); } catch (e) {} }

function show(screen, push){
  if (push !== false && state.screen !== screen) state.history.push(state.screen);
  state.screen = screen;
  ["Home","Tune","Topics","Lesson"].forEach(n => $("#scr"+n).hidden = ("scr"+n) !== ("scr"+screen[0].toUpperCase()+screen.slice(1)));
  $("#app").classList.toggle("locked", screen === "lesson");
  $("#backBtn").hidden = screen === "home";
  $("#brandWord").style.display = screen === "home" || innerWidth > 700 ? "" : "none";
  renderCrumbs(); window.scrollTo(0,0);
}
function back(){ if (busy && ctl) ctl.abort(); const prev = state.history.pop() || "home"; show(prev, false); if (prev === "topics") renderTopics(); }
$("#backBtn").addEventListener("click", back);
$("#homeBtn").addEventListener("click", () => { if (busy && ctl) ctl.abort(); state.history = []; show("home", false); });
function renderCrumbs(){
  const c = $("#crumbs"); c.innerHTML = "";
  if (state.screen === "home" || !state.sport) return;
  const sp = SPORT[state.sport];
  const jump = (scr) => { if (busy && ctl) ctl.abort(); if (scr === "tune") { state.history = ["home"]; renderTune(); } else { state.history = ["home", "tune"]; renderTopics(); } show(scr, false); };
  const a = document.createElement("button"); a.type = "button"; a.className = "sp crumb"; a.innerHTML = `<i style="background:${sp.color}">${icon(sp.key, 1.8)}</i>`; a.append(sp.name);
  a.title = "Change what you want to learn"; a.addEventListener("click", () => jump("tune")); if (state.screen === "tune") a.disabled = true; c.appendChild(a);
  const goal = state.goal && goalsFor(sp).find(g => g.key === state.goal);
  if (goal && (state.screen === "topics" || state.screen === "lesson")) {
    const sl = document.createElement("span"); sl.className = "hide-sm"; sl.textContent = "/"; c.appendChild(sl);
    const s2 = document.createElement("button"); s2.type = "button"; s2.className = "crumb hide-sm"; s2.textContent = goal.title; s2.title = "Back to the topic list";
    if (state.screen === "topics") s2.disabled = true; else s2.addEventListener("click", () => jump("topics")); c.appendChild(s2);
  }
}

/* 1. home */
function renderHome(){
  const g = $("#sportGrid"); g.innerHTML = "";
  SPORTS.forEach(sp => {
    const b = document.createElement("button"); b.type = "button"; b.className = "sport";
    b.innerHTML = `<div class="ico" style="background:${sp.color}">${icon(sp.key)}</div>`;
    const t = document.createElement("b"); t.textContent = sp.name; const s = document.createElement("span"); s.textContent = sp.hook;
    b.append(t, s); b.addEventListener("click", () => pickSport(sp.key));
    if (sp.custom) {
      const wrap = document.createElement("div"); wrap.className = "sport-wrap"; wrap.appendChild(b);
      const x = document.createElement("button"); x.type = "button"; x.className = "sport-x"; x.setAttribute("aria-label", `Remove ${sp.name}`); x.title = "Remove"; x.textContent = "×";
      x.addEventListener("click", () => removeSport(sp.key)); wrap.appendChild(x); g.appendChild(wrap);
    } else g.appendChild(b);
  });
  const add = document.createElement("div"); add.className = "sport sport-add";
  const open = document.createElement("button"); open.type = "button"; open.className = "add-open";
  open.innerHTML = `<div class="ico">${icon("_plus", 2)}</div><b>Add a sport</b><span>Cricket, curling, fencing…</span>`;
  const form = document.createElement("form"); form.className = "add-form"; form.hidden = true; form.autocomplete = "off";
  form.innerHTML = `<b>Which sport?</b><input maxlength="30" placeholder="e.g. Cricket" aria-label="Sport name"><div class="add-row"><button type="submit">Add</button><button type="button" class="add-cancel">Cancel</button></div>`;
  open.addEventListener("click", () => { open.hidden = true; form.hidden = false; form.querySelector("input").focus(); });
  form.querySelector(".add-cancel").addEventListener("click", () => { form.hidden = true; open.hidden = false; });
  form.addEventListener("submit", e => { e.preventDefault(); const v = form.querySelector("input").value.trim().replace(/\s+/g, " "); if (v) addSport(v); });
  add.append(open, form); g.appendChild(add);
}
function addSport(name){
  name = name.slice(0, 30); name = name[0].toUpperCase() + name.slice(1);
  const existing = SPORTS.find(x => x.name.toLowerCase() === name.toLowerCase());
  if (existing) return pickSport(existing.key);
  const list = lsGet("filmroom.sports", []); list.push(name); lsSet("filmroom.sports", list.slice(-12));
  const c = customSport(name, SPORTS.filter(x => x.custom).length); SPORTS.push(c); SPORT[c.key] = c;
  renderHome(); pickSport(c.key);
}
function removeSport(key){
  const sp = SPORT[key]; if (!sp) return;
  lsSet("filmroom.sports", lsGet("filmroom.sports", []).filter(n => n.toLowerCase() !== sp.name.toLowerCase()));
  SPORTS.splice(SPORTS.indexOf(sp), 1); delete SPORT[key]; renderHome();
}
function pickSport(k){
  state.sport = k; state.goal = null; state.level = state.know === "kid" ? SPORT[k].levels[0] : SPORT[k].levels[SPORT[k].levels.length-1]; state.lens = "Fan"; state.board = null;
  renderTune(); show("tune");
}

/* 2. tune */
function cardBtn(item, pressed, onClick){
  const b = document.createElement("button"); b.type = "button"; b.className = "card"; b.setAttribute("aria-pressed", String(!!pressed));
  b.innerHTML = `<div class="ci">${uiIcon(item.icon)}</div>`;
  const t = document.createElement("b"); t.textContent = item.title; const s = document.createElement("span"); s.textContent = item.text;
  b.append(t, s); b.addEventListener("click", onClick); return b;
}
function segBtns(container, opts, cur, onPick){
  container.innerHTML = "";
  opts.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.textContent = o; b.setAttribute("aria-pressed", String(o === cur)); b.addEventListener("click", () => { onPick(o); segBtns(container, opts, o, onPick); }); container.appendChild(b); });
}
function renderTune(){
  const sp = SPORT[state.sport];
  $("#qKnow").textContent = `How well do you know ${sp.name.toLowerCase()}?`;
  const kc = $("#knowCards"); kc.innerHTML = "";
  KNOW.forEach(k => kc.appendChild(cardBtn(k, state.know === k.key, () => { state.know = k.key; if (k.key === "kid" && state.sport && SPORT[state.sport]) state.level = SPORT[state.sport].levels[0]; savePrefs(); renderTune(); $("#goalBlock").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"nearest"}); })));
  const gb = $("#goalBlock"); gb.hidden = !state.know;
  const gc = $("#goalCards"); gc.innerHTML = "";
  goalsFor(sp).forEach(g => gc.appendChild(cardBtn(g, false, () => { state.goal = g.key; renderTopics(); show("topics"); })));
}

function goalsFor(sp){
  const gs = sp.team ? GOALS_TEAM : GOALS_SOLO;
  if (isNewish()) return gs;
  return gs.map(g => g.key === "basics" ? {...g, title:"Reading the game", text:"What to watch for that most viewers miss."} : g);
}
/* 3. topics */
function goalListKey(){ return state.goal === "basics" ? (isNewish() ? "basics" : "read") : state.goal; }
function tupleTopic(tp){
  const L = tp[2] && LESSON_BY_ID[tp[2]];
  return {id: tp[2] || tp[0], title: tp[0], desc: tp[1], levels: tp[3], lesson: L ? {text: L.text, board: L.spec, followups: FOLLOW[L.id] || []} : null};
}
function topicPool(sp){
  const key = goalListKey(), li = sp.levels.indexOf(state.level);
  const C = CONTENT[sp.key] && CONTENT[sp.key].topics && CONTENT[sp.key].topics[key];
  let pool = Array.isArray(C) && C.length ? C
    : ((key === "read" && READ_GAME[sp.key]) ? READ_GAME[sp.key] : ((TOPICS[sp.key] || {})[state.goal] || [])).map(tupleTopic);
  return pool.filter(t => !Array.isArray(t.levels) || t.levels.includes(li));
}
let topicReq = 0;
async function customTopics(sp, draw){
  const key = goalListKey(), cacheKey = `filmroom.topics.${sp.key}.${key}.${state.level}`;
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
Reply with only a JSON array like [{"title":"...","desc":"..."}].`, {modelTier:"default", effort:"low"});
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
function renderMine(sp){
  const box = $("#mineBlock"); box.innerHTML = "";
  const mine = lsGet(MINE_KEY, []).filter(x => x && x.sport === sp.key && typeof x.text === "string").slice(0, 8);
  box.hidden = !mine.length; if (!mine.length) return;
  const h = document.createElement("h2"); h.textContent = "My topics"; h.style.fontSize = "22px"; box.appendChild(h);
  const ul = document.createElement("div"); ul.className = "mine-list";
  mine.forEach(m => {
    const row = document.createElement("div"); row.className = "mine";
    const b = document.createElement("button"); b.type = "button"; b.className = "mine-open"; b.textContent = m.title;
    b.addEventListener("click", () => openMine(m));
    const x = document.createElement("button"); x.type = "button"; x.className = "mine-x"; x.textContent = "×"; x.setAttribute("aria-label", `Remove “${m.title}”`); x.title = "Remove";
    x.addEventListener("click", () => { lsSet(MINE_KEY, lsGet(MINE_KEY, []).filter(y => y.id !== m.id)); renderMine(sp); });
    row.append(b, x); ul.appendChild(row);
  });
  box.appendChild(ul);
}
function openMine(m){
  startLesson(m.title);
  const sp = splitAnswer(m.text);
  $("#lessonBody").innerHTML = md(sp.prose || m.text);
  const block = parseBlock(sp.json); const board = block && block.board ? buildAny(block.board) : null;
  if (board) { state.board = board; renderVisual(board); autoPlay(board, 400); } else showEmptyVisual("No diagram for this one.");
  state.turns.push({role:"user", content:m.title}, {role:"assistant", content:m.text});
  { const fu = (block && Array.isArray(block.followups) ? block.followups : []).filter(q => typeof q === "string" && q.trim()).slice(0, 3); const cn = chipsFor(fu); if (cn) $("#lessonBody").appendChild(cn); }
}
function renderTopics(){
  const sp = SPORT[state.sport]; const goal = goalsFor(sp).find(g => g.key === state.goal);
  $("#topicsHead").textContent = goal ? goal.title : "Pick a starting point";
  const pl = $("#personaLine"); pl.innerHTML = "";
  const pill = (label, opts, cur, fmt, onPick) => {
    const w = document.createElement("label"); w.className = "pill-sel";
    const s = document.createElement("select"); s.setAttribute("aria-label", label);
    opts.forEach(o => { const op = document.createElement("option"); op.value = o; op.textContent = fmt(o); op.selected = o === cur; s.appendChild(op); });
    s.addEventListener("change", () => onPick(s.value)); w.appendChild(s); return w;
  };
  pl.append(
    pill("Point of view", sp.lens, state.lens, o => o === "Parent" ? "Parent of a player" : o + " view", v => { state.lens = v; if (v === "Parent" && state.level !== sp.levels[0]) { state.level = sp.levels[0]; renderTopics(); } else if (v === "Parent") renderTopics(); }),
    pill("Level", sp.levels, state.level, o => o, v => { state.level = v; renderTopics(); }),
    pill("A sport you already know", ["", ...KNOWN_SPORTS.filter(n => n !== sp.name)], state.knows === sp.name ? "" : state.knows, o => o ? "I know " + o.toLowerCase() : "Compare to a sport I know", v => { state.knows = v; if (v && v !== "Basketball" && v !== "Baseball" && v !== "Football") state.metric = true; savePrefs(); renderTopics(); }),
    pill("Units", ["yards", "metric"], state.metric ? "metric" : "yards", o => o === "metric" ? "Metres too" : "Yards and feet", v => { state.metric = v === "metric"; savePrefs(); }));
  const list = $("#topicList"); list.innerHTML = "";
  const drawList = pool => {
    list.innerHTML = "";
    pool.forEach((tp, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "topic";
      const n = document.createElement("span"); n.className = "num"; n.textContent = String(i+1).padStart(2, "0");
      const d = document.createElement("div"); const t = document.createElement("b"); t.textContent = tp.title; const s = document.createElement("span"); s.textContent = tp.desc;
      d.append(t, s);
      b.append(n, d); b.addEventListener("click", () => openTopic(tp)); list.appendChild(b);
    });
  };
  if (sp.custom) customTopics(sp, drawList); else drawList(topicPool(sp));
  renderMine(sp);
  $("#topicQ").placeholder = {football:"What's a two-high shell?", soccer:"What's a false 9?", basketball:"What's drop coverage?", golf:"Why do pros lead with the hips?", tennis:"Why serve wide on the deuce side?"}[state.sport] || "Ask anything"; if (state.lens === "Parent") $("#topicQ").placeholder = {football:"What's my kid's job on D?", soccer:"Why is my kid offside?", basketball:"Why was that a travel?", baseball:"Why can't my kid steal?", hockey:"What's icing?", volleyball:"Why does my kid sit out?", swimming:"Why was my kid DQ'd?"}[state.sport] || "What should I watch for?"; $("#topicQ").style.height = "";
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
  const k = KNOW.find(x => x.key === state.know);
  $("#lessonLens").innerHTML = ""; [state.lens + " view", state.level].forEach(t => { const s = document.createElement("span"); s.textContent = t; $("#lessonLens").appendChild(s); });
}
function buildAny(spec){
  if (!spec || typeof spec !== "object") return null;
  const sp = SPORT[state.sport];
  if (spec.visual === "body" || !sp.field) { const b = buildBody(spec, state.sport); return b.figures.length ? b : null; }
  const b = buildBoard(spec, state.sport); return b.players.length ? b : null;
}
function startLesson(title){
  state.turns = []; $("#followThread").innerHTML = ""; $("#lessonTitle").textContent = title; lensChips();
  show("lesson"); $("#readerScroll").scrollTop = 0;
}
function openTopic(tp){
  const L = tp.lesson && tp.lesson.text ? tp.lesson : null;
  const fits = L && !isNewish() && state.lens === "Fan" && !state.knows && !state.metric;
  if (L && !fits && sampleFn) {
    startLesson(tp.title);
    const b = L.board ? buildAny(L.board) : null; if (b) { state.board = b; renderVisual(b); }
    askClaude(`Teach me: ${tp.title} (${tp.desc}). ${b ? "Start from the diagram on screen and adapt it for me." : ""}\n\nA reference version written for a regular fan, to adapt (keep what's right, change the depth and angle for me):\n${L.text}`, {main:true, seed: b ? L.board : null});
    return;
  }
  if (L) {
    startLesson(tp.title);
    $("#lessonBody").innerHTML = md(L.text);
    const b = L.board ? buildAny(L.board) : null;
    if (b) { state.board = b; renderVisual(b); autoPlay(b, 500); } else showEmptyVisual("No diagram for this one.");
    state.turns.push({role:"user", content:`Teach me: ${tp.title}.`}, {role:"assistant", content: L.text + "\n\n```board\n" + JSON.stringify({board:L.board || null, followups:[]}) + "\n```"});
    const fu = (L.followups || []).filter(q => typeof q === "string").slice(0, 3); { const cn = chipsFor(fu); if (cn) $("#lessonBody").appendChild(cn); }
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
const FOLLOW = {
  cover2:["What changes when the middle linebacker drops deep?","What beats Cover 2 deep?"], shell:["What is Cover 4 (quarters)?","How does a QB read a rotation?"],
  tackle:["How is a right tackle's job different?","What is a stunt?"], zone:["What is outside zone?","What makes a running back patient?"], refs:["What does the umpire watch?","Who throws the pass interference flag?"],
  press:["How do teams beat a high press?","What is a press trigger?"], overlap:["What is an underlap?","What does an inverted full-back do?"], offside:["Why isn't it offside from a throw-in?","What is passive offside?"],
  pnr:["What is hedge coverage?","Why do teams switch instead?"], zone23:["How does a 2-3 zone rotate?","What is a 1-3-1 zone?"], horns:["What is Horns Flare?","Why do teams love Horns?"],
  golfswing:["What causes a slice?","Why do my hips move first?","What does lag look like?"]
};

