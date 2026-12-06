/* ================= The hub's plays in action ================= */
/* On a screen wider than a phone the hub shows a preset running, small: a carousel that starts on a play picked by chance and
   goes on to a play of a different sport each time, and opens the full play on its board. There is one board on the page, so
   while the hub is up the board itself sits in the carousel's stage (it takes no touch or key there) and goes home when the
   hub is left. A phone has no carousel. */
const Hero = {on:false, list:[], at:-1, home:null, timer:0, bag:[], speed:1};
const heroWide = matchMedia("(min-width: 681px)");
const heroPlays = k => SPORT[k].field && CONTENT[k] ? allTopics(k).filter(t => t.lesson && t.lesson.board && t.lesson.board.visual !== "body" && !(CONTENT[k].topics.basics || []).includes(t)) : [];
const heroRand = n => Math.floor(Math.random() * n);
/* the next play: every sport gets a turn, in an order drawn by chance, before one comes round again, and never the same sport twice in a row */
function heroPick(){
  const last = Hero.list.length ? Hero.list[Hero.list.length - 1].k : null;
  if (!Hero.bag.length) {
    const ks = SPORTS.map(s => s.key).filter(k => heroPlays(k).length);
    for (let i = ks.length - 1; i > 0; i--) { const j = heroRand(i + 1); [ks[i], ks[j]] = [ks[j], ks[i]]; }
    if (ks.length > 1 && ks[ks.length - 1] === last) ks.unshift(ks.pop());
    Hero.bag = ks;
  }
  const k = Hero.bag.pop(); if (!k) return null;
  const plays = heroPlays(k).filter(t => !Hero.list.some(x => x.tp === t)), all = plays.length ? plays : heroPlays(k);
  return {k, tp: all[heroRand(all.length)]};
}
function heroSay(){
  const it = Hero.list[Hero.at], cap = $("#heroCap"), pp = $("#heroPause");
  if (!it || !V) return;
  const n = V.steps.length, {i} = stepAt(clock.t);
  const html = n ? `<i>Step ${i + 1}/${n}</i>${esc(V.steps[i].caption || "")}` : "";
  if (cap.dataset.h !== html) { cap.dataset.h = html; cap.innerHTML = html; }
  const label = clock.running ? "Pause" : "Play"; if (pp.textContent !== label) pp.textContent = label;
}
function heroDraw(){
  clearTimeout(Hero.timer); Hero.timer = 0;
  for (let tries = 0; tries < 8; tries++) {
    const it = Hero.list[Hero.at]; if (!it) return;
    let b = null; try { b = buildBoard(atLevel(it.tp.lesson.board, levelOf(SPORT[it.k], it.tp)), it.k); } catch (e) { b = null; }
    if (b && b.players.length && b.steps.length) {
      /* (drawing the next play first stops the clock, which still stands at the end of the last one: that is not a play
         that has run out, so it must not set the turn to the play after) */
      Hero.drawing = true; try { renderVisual(b); } finally { Hero.drawing = false; }
      clearTimeout(Hero.timer); Hero.timer = 0;
      $("#heroSport").textContent = SPORT[it.k].name; $("#heroTitle").textContent = it.tp.title;
      $("#heroOpen").setAttribute("aria-label", `Open the full play: ${it.tp.title}, ${SPORT[it.k].name}`);
      $("#heroPrev").disabled = Hero.at <= 0;
      /* (with motion turned down it is a still of the first step's end, and the arrows turn the plays) */
      if (reduceMotion) clock.seek(V.starts[0] + V.steps[0].dur * 0.999); else clock.play();
      heroSay();
      return;
    }
    /* a play that does not draw is passed over */
    const next = heroPick(); if (!next) return;
    Hero.list[Hero.at] = next;
  }
}
function heroGo(dir){
  if (!Hero.on) return;
  const at = Hero.at + dir; if (at < 0) return;
  Hero.held = false;
  if (at >= Hero.list.length) { const next = heroPick(); if (!next) return; Hero.list.push(next); if (Hero.list.length > 40) { Hero.list.shift(); Hero.at--; } }
  Hero.at = Math.min(at, Hero.list.length - 1);
  heroDraw();
}
function heroStart(){
  if (Hero.on || state.screen !== "home" || !heroWide.matches || lent || thumbJobs.length) return;
  if (!SPORTS.some(s => heroPlays(s.key).length)) return;
  Hero.on = true; Hero.home = {parent: boardEl.parentNode, next: boardEl.nextSibling};
  Hero.speed = clock.speed; clock.speed = 1;
  thumbing = true;   // (the board's own caption and timeline are left alone, as when stills are drawn)
  boardEl.inert = true; $("#heroStage").appendChild(boardEl);
  heroGo(1);
}
/* the hub is left, or became a phone's width: the board goes back to its place, empty */
function heroStop(){
  if (!Hero.on) return;
  Hero.on = false; clearTimeout(Hero.timer); Hero.timer = 0;
  clock.pause(); clock.speed = Hero.speed; thumbing = false;
  const {parent, next} = Hero.home; Hero.home = null;
  boardEl.inert = false; parent.insertBefore(boardEl, next && next.parentNode === parent ? next : parent.firstChild);
  showEmptyVisual();
}
/* a box that opened over the hub paused the play: it goes on when the box closes */
function heroResume(){ if (Hero.on && V && !reduceMotion && !clock.running && clock.t < V.total - 0.01 && !Hero.held) clock.play(); }
function heroOpen(){ const it = Hero.list[Hero.at]; if (Hero.on && it) pickSport(it.k, it.tp); }
clock.on(() => {
  if (!Hero.on || !V || Hero.drawing) return;
  heroSay();
  /* a play that has run to its end makes way for the next one, unless the viewer has paused the carousel */
  if (!clock.running && !reduceMotion && !Hero.timer && !Hero.held && V.total && clock.t >= V.total - 0.01) {
    const at = Hero.at, turn = () => { Hero.timer = 0; if (!Hero.on || Hero.held || Hero.at !== at || !V || clock.running || clock.t < V.total - 0.01) return; if (!ioBox.hidden || document.hidden) { Hero.timer = setTimeout(turn, 1000); return; } heroGo(1); };
    Hero.timer = setTimeout(turn, 1600);
  }
});
$("#heroPrev").addEventListener("click", () => heroGo(-1));
$("#heroNext").addEventListener("click", () => heroGo(1));
$("#heroOpen").addEventListener("click", heroOpen);
$("#heroStage").addEventListener("click", heroOpen);
$("#heroPause").addEventListener("click", () => {
  if (!Hero.on || !V) return;
  if (clock.running) { Hero.held = true; clock.pause(); }
  else { Hero.held = false; if (clock.t >= V.total - 0.01) heroGo(1); else clock.play(); }
  heroSay();
});
$("#hero").addEventListener("keydown", e => {
  if (e.key === "ArrowRight") { e.preventDefault(); heroGo(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); heroGo(-1); }
});
heroWide.addEventListener("change", () => { if (heroWide.matches) heroStart(); else heroStop(); });
