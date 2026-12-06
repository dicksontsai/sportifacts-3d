/* ================= The top bar's three doors to the viewer's own plays ================= */
/* On every screen the top bar offers "Create a play" (have an AI assistant write one from the play format, or draw one), "Open
   a play" (a file or pasted text; the play says which sport it is, so it opens on that sport's board from anywhere) and "My
   playbooks" (a page of every playbook the viewer keeps, sport by sport, with the plays in each). A play made or opened from any
   of them lands on its sport's board, so Back still goes up to the hub. */

/* a new play is started in a sport, from the hub or from another sport's board */
function createIn(sportKey){
  if (!canMake(sportKey)) return;
  mkSaveNow(); closeIo();
  if (state.screen !== "board" || state.sport !== sportKey) pickSport(sportKey);
  newPlay();
}

/* one of the viewer's plays goes on its sport's board, from the hub, the playbooks page or another sport, with its playbook beside it */
function goToMade(m){
  const it = madeClean(m); if (!it) return;
  mkSaveNow(); closeIo(); closePlay();
  openMaker(it, true);
  renderCrumbs(); setLib("mine"); autoPlay();
  toBoard();
}
/* what the viewer keeps: for each sport, its playbooks that hold a play or were named by the viewer */
function shelves(){
  const here = state.sport;
  return SPORTS.filter(sp => canMake(sp.key)).map(sp => ({sp, books: booksFor(sp.key).map(b => ({b, plays: bookPlays(sp.key, b.id)})).filter(x => x.plays.length || x.b.id || booksKept().some(k => k.sport === sp.key && k.id === ""))}))
    .filter(s => s.books.length).sort((a, b) => (b.sp.key === here) - (a.sp.key === here));
}
/* My playbooks, a page of its own: each sport that has any, its playbooks, the plays in each. A play is opened by picking it;
   a playbook is renamed by double-clicking its name, and exported or removed with the buttons that carry its name's line. */
function renderBooks(){
  const page = $("#booksPage"); page.innerHTML = "";
  dropThumbJobs();
  const all = shelves();
  const head = elOf("div", "books-head"); head.append(elOf("h1", "", "My playbooks"),
    elOf("p", "", all.length ? "The plays you saved, created or opened, kept in this browser. Pick a play to put it on its board." : "Nothing here yet. Save any preset to your playbook, create a play, or open one someone sent you. What you keep stays in this browser."));
  page.appendChild(head);
  const undo = undoRow(); if (undo) page.appendChild(undo);
  if (!all.length) {
    const row = elOf("div", "mk-row books-start");
    row.append(mkBtn("Create a play", "mk-go", () => openIo("format")), mkBtn("Open a play", "mk-btn", () => openIo("open")), mkBtn("Pick a sport", "mk-btn", () => show("home")));
    page.appendChild(row); return;
  }
  all.forEach(({sp, books}) => {
    const sec = elOf("section", "pb-sport card"); sec.dataset.sport = sp.key;
    const top = elOf("div", "pb-sporthead"); top.append(elOf("h2", "", sp.name), mkBtn("New playbook", "mk-btn sm", () => newBook(sp.key))); sec.appendChild(top);
    books.forEach(({b, plays}) => {
      const blk = elOf("div", "pb-block"); blk.dataset.book = b.id;
      const line = elOf("div", "pb-book"), name = bookNameEl(sp.key, b, "h3"); name.tabIndex = 0;
      name.addEventListener("keydown", e => { if (e.key === "F2" || e.key === "Enter") { e.preventDefault(); renameBook(sp.key, b, name); } });
      const acts = elOf("div", "pb-acts");
      acts.append(mkBtn("Rename playbook", "mk-btn sm", () => renameBook(sp.key, b, name)));
      if (plays.length) acts.append(mkBtn("Export playbook", "mk-btn sm", () => exportBook(sp.key, b.id)));
      if (b.id) acts.append(mkBtn("Remove playbook", "mk-btn sm", () => removeBookNow(sp.key, b)));
      line.append(name, elOf("small", "", plays.length === 1 ? "1 play" : plays.length ? `${plays.length} plays` : "No plays yet"), acts); blk.appendChild(line);
      if (plays.length) {
        const grid = elOf("div", "pb-plays");
        plays.forEach(m => grid.appendChild(madeRow(sp, m, () => goToMade(m)).wrap));
        blk.appendChild(grid);
      } else blk.appendChild(elOf("p", "note", "Save a preset while this playbook is open on its sport's board, or create or open a play, and it lands here."));
      sec.appendChild(blk);
    });
    page.appendChild(sec);
  });
}
$("#createBtn").addEventListener("click", () => openIo("format"));
$("#openBtn").addEventListener("click", () => openIo("open"));
$("#booksBtn").addEventListener("click", () => { if (state.screen !== "books") show("books"); });

/* the side list can be put away, so the board has the whole width (a laptop); on a phone, where the list is under the board,
   the same button by the play's name goes down to it */
function setLibHidden(on){ $("#work").classList.toggle("nolib", !!on); lsSet(LIB_HIDE, on ? 1 : 0); if (state.screen === "board" && V) requestAnimationFrame(() => { tlRender(); if (Maker.on && !Maker.drag) mkHandles(); }); }
$("#work").classList.toggle("nolib", !!lsGet(LIB_HIDE, 0));
$("#libHide").addEventListener("click", () => { setLibHidden(true); $("#libBtn").focus({preventScroll:true}); });
$("#libBtn").addEventListener("click", () => {
  if (innerWidth < 1000) {
    /* (the board may be pinned under the top line: the list comes up below it, not behind it) */
    const film = $(".film"), pinned = getComputedStyle(film).position === "sticky";
    scrollTo({top: Math.max(0, $("#lib").getBoundingClientRect().top + scrollY - 60 - (pinned ? film.offsetHeight + 4 : 0)), behavior: reduceMotion ? "auto" : "smooth"});
    return;
  }
  setLibHidden(false); $("#libHide").focus({preventScroll:true});
});
