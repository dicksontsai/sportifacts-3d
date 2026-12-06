/* ================= The ribbon's three doors to the viewer's own plays ================= */
/* On every screen the ribbon offers "Create a play" (draw one, or have an AI assistant write one from the file format), "Open a
   play" (a file or pasted text; the play says which sport it is, so it opens on that sport's board from anywhere) and "My
   playbooks" (every playbook the viewer keeps, sport by sport, with the plays in each). All three use the one box over the
   page. A play made or opened from any of them lands on its sport's board, so Back still goes up to the hub. */

/* a new play is started in a sport, from the hub or from another sport's board */
function createIn(sportKey){
  if (!canMake(sportKey)) return;
  mkSaveNow(); closeIo();
  if (state.screen !== "board" || state.sport !== sportKey) pickSport(sportKey);
  newPlay();
}

/* one of the viewer's plays goes on its sport's board, from the hub or from another sport, with its playbook beside it */
function goToMade(m){
  const it = madeClean(m); if (!it) return;
  mkSaveNow(); closeIo(); closePlay();
  openMaker(it, true);
  renderCrumbs(); setLib("mine"); autoPlay();
  if (innerWidth < 900) $(".film").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"});
}
/* an empty playbook is opened: its sport's board, with that playbook picked beside it */
function goToBook(sportKey, id){
  mkSaveNow(); closeIo();
  if (state.screen !== "board" || state.sport !== sportKey) pickSport(sportKey);
  state.book[sportKey] = id; setLib("mine");
  if (innerWidth < 1000) $("#lib").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"});
}
/* what the viewer keeps: for each sport, its playbooks that hold a play or were named by the viewer */
function shelves(){
  const here = state.screen === "board" ? state.sport : null;
  return SPORTS.filter(sp => canMake(sp.key)).map(sp => ({sp, books: booksFor(sp.key).map(b => ({b, plays: bookPlays(sp.key, b.id)})).filter(x => x.plays.length || x.b.id)}))
    .filter(s => s.books.length).sort((a, b) => (b.sp.key === here) - (a.sp.key === here));
}
function openBooks(){
  if (!ioBox.hidden && ioBox.dataset.mode === "books") { closeIo(); return; }
  mkSaveNow();
  ioBox.dataset.mode = "books"; $("#exportBtn").setAttribute("aria-expanded", "false");
  const all = shelves(), onBoard = state.screen === "board" && canMake(state.sport);
  const h = ioShell("My playbooks", all.length ? "The plays you saved or opened, kept in this browser. Pick one to put it on its board." : "");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  if (!all.length) ioBox.appendChild(el("p", "pb-none", onBoard
    ? "Nothing here yet. Create a play, open one someone sent you, or press Edit on the play on the board and then Save to keep your own version."
    : "Nothing here yet. Create a play, open one someone sent you, or pick a sport, press Edit on any play and then Save to keep your own version."));
  all.forEach(({sp, books}) => {
    const sec = el("section", "pb-sport"); sec.dataset.sport = sp.key;
    sec.appendChild(el("h3", "", sp.name));
    books.forEach(({b, plays}) => {
      const head = el("div", "pb-book"); head.dataset.book = b.id;
      head.append(el("b", "pb-name", b.name), el("small", "", plays.length === 1 ? "1 play" : plays.length ? `${plays.length} plays` : "No plays yet")); sec.appendChild(head);
      /* a playbook with plays is opened by picking one of them; an empty one has its own way in */
      if (!plays.length) { const go = mkBtn("Open", "mk-btn sm", () => goToBook(sp.key, b.id)); go.setAttribute("aria-label", `Open “${b.name}”`); head.appendChild(go); return; }
      const grid = el("div", "pb-plays");
      plays.forEach(m => {
        const row = topicRow(m.title || "Untitled play", m.desc || "", () => goToMade(m));
        row.b.dataset.id = m.id;
        if (Maker.it && Maker.kept && Maker.it.id === m.id && state.screen === "board") row.b.classList.add("on");
        if (m.board.players && m.board.players.length) wantThumb(row.art, "made:" + m.id + ":" + m.at, sp.key, {...m.board, lines:linesFor(m.level)});
        else row.b.classList.add("plain");
        grid.appendChild(row.b);
      });
      sec.appendChild(grid);
    });
    ioBox.appendChild(sec);
  });
  const foot = el("div", "mk-row pb-foot");
  foot.append(mkBtn("Create a play", "mk-btn", () => openIo("format")), mkBtn("Open a play", "mk-btn", () => openIo("open")));
  ioBox.appendChild(foot);
  h.focus({preventScroll:true});
}
$("#createBtn").addEventListener("click", () => { if (!ioBox.hidden && ioBox.dataset.mode === "format") closeIo(); else openIo("format"); });
$("#openBtn").addEventListener("click", () => openIo("open"));
$("#booksBtn").addEventListener("click", openBooks);
