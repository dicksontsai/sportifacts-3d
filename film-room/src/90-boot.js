/* ================= The words of a lesson, and start-up ================= */
/* lesson text is light markdown; a player's id in double square brackets becomes a tag that finds them on the board */
function md(text){
  const inline = s => esc(s)
    .replace(/\[\[([A-Za-z0-9_]{1,16})\]\]/g, (m,id) => `<button type="button" class="ptag" data-id="${id}">${id}</button>`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
  const lines = text.replace(/\r/g,"").split("\n"); let html = "", list = null, para = [];
  const flushP = () => { if (para.length) { html += `<p>${inline(para.join(" "))}</p>`; para = []; } };
  const flushL = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const ln = raw.trimEnd(); let m;
    if (!ln.trim()) { flushP(); flushL(); continue; }
    if ((m = ln.match(/^\s*[-*•]\s+(.*)$/))) { flushP(); if (list !== "ul") { flushL(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = ln.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (list !== "ol") { flushL(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = ln.match(/^#{1,4}\s+(.*)$/))) { flushP(); flushL(); html += `<h4>${inline(m[1])}</h4>`; continue; }
    flushL(); para.push(ln.trim());
  }
  flushP(); flushL(); return html;
}
$("#lessonBody").addEventListener("click", e => {
  const tag = e.target.closest(".ptag"); if (tag && V) { V.tagFlash(tag.dataset.id); if (innerWidth < 900) $(".film").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"}); }
});
/* boot */
show("home");
window.__filmroom = {state, Hero, clock, pickSport, loadLesson, setLib, buildAny, CONTENT,
  /* for the dev tools: jump the diagram to a time, and say how long it runs */
  seek:t => { if (!V) return; clock.pause(); clock.seek(t); },
  visual:() => V ? {kind:V.kind, total:V.total, starts:V.starts.slice(), durs:V.steps.map(s => s.dur), captions:V.steps.map(s => s.caption)} : null,
  thumbsLeft:() => thumbJobs.length,
  /* a board the dev tools hand over is shown as it would play, with nothing to change */
  preview:(sport, spec, lv) => { setSport(sport); if (state.screen !== "board") show("board"); closeIo(); closePlay(); giveBack(true);
    state.level = SPORT[sport].levels[Number.isInteger(lv) && SPORT[sport].levels[lv] ? lv : SPORT[sport].levels.length - 1];
    state.cur = {from:null, title:spec.title || "Preview", text:"", tag:""}; mkMode(false);
    const b = buildAny(spec, state.level); state.board = b; renderVisual(b); tlRender(); renderCrumbs(); if (V) { clock.pause(); clock.seek(V.total); } }};
