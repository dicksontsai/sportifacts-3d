/* ================= Chat with Claude ================= */
let samplePromise = (window.claude && typeof window.claude.use === "function") ? window.claude.use("sample").catch(() => null) : Promise.resolve(null);
let sampleFn = null, sampleOff = false, imagesOK = false, busy = false, ctl = null, attached = null;
samplePromise.then(async s => {
  sampleFn = s;
  if (!s) { setUnavailable("Custom questions work when this page is opened in Claude. Starter topics work anywhere."); return; }
  try { const lim = await s.limits(); imagesOK = !!(lim && lim.images); } catch (e) { imagesOK = false; }
  $$(".attachBtn").forEach(b => b.hidden = !imagesOK);
});
function setUnavailable(msg){
  sampleOff = true; $$(".availHint").forEach(h => { h.textContent = msg; h.classList.add("err"); });
  ["#topicQ","#followQ"].forEach(s => $(s).disabled = true); $$(".send").forEach(b => b.disabled = true); $$(".attachBtn").forEach(b => b.hidden = true);
  $$(".chip").forEach(c => c.disabled = true);
}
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
$("#readerScroll").addEventListener("click", e => {
  const tag = e.target.closest(".ptag"); if (tag && V) { V.tagFlash(tag.dataset.id); if (innerWidth < 900) $(".film").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"}); }
});
/* coaches get a standing "make it a drill" chip under every answer: they came to plan practice */
function drillAsk(){
  const sp = SPORT[state.sport];
  return `Turn this into one practice drill for my ${state.level.toLowerCase()} ${sp.name.toLowerCase()} ${sp.team ? "team" : "athletes"}. Give it a name, how many players and how much space, the setup (draw it on the diagram), the steps, three coaching points, one common mistake and the fix, and one progression to make it harder. Keep it under 200 words.`;
}
function chipsFor(list){
  const coach = state.lens === "Coach" && !list.some(q => /drill/i.test(q));
  if (!list.length && !coach) return null;
  const c = chipsNode(list);
  if (coach){ const b = document.createElement("button"); b.type = "button"; b.className = "chip drill"; b.textContent = "Make it a practice drill"; b.disabled = sampleOff || busy; b.addEventListener("click", () => followUp(drillAsk())); c.prepend(b); }
  return c;
}
function chipsNode(list){
  const c = document.createElement("div"); c.className = "chips"; c.style.marginTop = "10px";
  list.forEach(q => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = q; b.disabled = sampleOff || busy; b.addEventListener("click", () => followUp(q)); c.appendChild(b); });
  return c;
}
function boardCard(board){
  const b = document.createElement("button"); b.type = "button"; b.className = "boardcard";
  b.innerHTML = `<span class="bi"><svg viewBox="0 0 10 10"><path d="M2 1v8l7-4z" fill="currentColor"/></svg></span>`;
  const t = document.createElement("span"); t.textContent = board.title; b.appendChild(t);
  b.addEventListener("click", () => { state.board = board; renderVisual(board); setTimeout(() => setPlaying(true), 200); if (innerWidth < 900) $(".film").scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"}); });
  return b;
}
function splitAnswer(text){
  const i = text.search(/```\s*board/i);
  if (i < 0) { const j = text.lastIndexOf("```"); const tail = j >= 0 ? text.slice(j) : ""; if (j >= 0 && /^```\s*[a-z]*\s*$/i.test(tail)) return {prose:text.slice(0,j), json:null, drawing:true}; return {prose:text, json:null, drawing:false}; }
  const after = text.slice(i).replace(/^```\s*board\s*/i, ""); const end = after.indexOf("```");
  return {prose:text.slice(0,i), json: end >= 0 ? after.slice(0,end) : null, drawing: end < 0};
}
function parseBlock(json){
  if (!json) return null;
  try { const v = JSON.parse(json.trim()); return v && typeof v === "object" ? v : null; }
  catch (e) { const a = json.indexOf("{"), b2 = json.lastIndexOf("}"); if (a >= 0 && b2 > a) { try { return JSON.parse(json.slice(a, b2+1)); } catch (e2) {} } return null; }
}
const ERR = {
  not_granted:"Claude isn't allowed for this page, so only the ready-to-play topics work.", sampling_disabled:"Claude isn't available on this account.",
  not_declared:"This page can't reach Claude right now.", capability_disabled:"This page can't reach Claude in this view.", capability_removed:"This page can't reach Claude in this app version.",
  rate_limited:"You've hit a usage limit. Give it a few minutes, then ask again.", session_expired:"Your Claude session expired. Sign in again, then ask again.",
  image_rejected:"That image couldn't be read. Try a JPG or PNG under 20 MB.", images_unavailable:"Images can't be sent from this view. Ask in words instead.",
  refused:"Claude declined that one. Try asking it a different way.", empty_completion:"No answer came back. Try a shorter question.",
  prompt_too_large:"This conversation got too long, so older messages were trimmed. Ask again."
};
const FATAL = new Set(["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"]);

function followUp(q, img){
  q = (q || "").trim(); if (!q && !img) return; if (busy || sampleOff) return;
  const turn = document.createElement("div"); turn.className = "turn";
  const you = document.createElement("div"); you.className = "you";
  if (img) { const im = document.createElement("img"); im.src = img.url; im.alt = "Attached frame"; you.appendChild(im); }
  you.append(q || IMAGE_Q); turn.appendChild(you);
  const body = document.createElement("div"); body.className = "prose"; turn.appendChild(body);
  $("#followThread").appendChild(turn);
  turn.scrollIntoView({behavior: reduceMotion ? "auto" : "smooth", block:"start"});
  askClaude(q || IMAGE_Q, {main:false, body, holder:turn, img});
}
$("#followAsk").addEventListener("submit", e => { e.preventDefault(); if (busy) { ctl && ctl.abort(); return; } const q = $("#followQ").value; const img = attached; $("#followQ").value = ""; autosize($("#followQ")); clearAttach(false); followUp(q, img); });

async function askClaude(text, opts){
  const body = opts.main ? $("#lessonBody") : opts.body;
  const holder = opts.main ? $("#lessonBody") : opts.holder;
  const img = opts.img || null; if (opts.main && img) clearAttach(false);
  body.innerHTML = `<span class="thinking"><i></i><i></i><i></i> ${img ? "Reading the frame…" : opts.main ? "Putting this together for you…" : "Thinking…"}</span>`;
  if (opts.main && !opts.seed) showEmptyVisual("Drawing it…", true);
  const s = sampleFn || await samplePromise;
  if (!s) { body.innerHTML = `<p class="err">This topic needs Claude, which works when the page is opened in Claude. Starter topics work anywhere.</p>`; if (opts.main) showEmptyVisual("Open this page in Claude to draw custom topics."); return; }
  busy = true; setBusy(true);
  const boardJSON = state.board ? JSON.stringify(state.board.spec) : "null";
  const userContent = `${text}${img ? "\n\n[The viewer attached one image: a frame of the action.]" : ""}\n\n<diagram_on_screen>\n${opts.seed ? JSON.stringify(opts.seed).slice(0,12000) : opts.main ? "null" : boardJSON.slice(0,12000)}\n</diagram_on_screen>`;
  const input = [{role:"user", content: instructions(state)}, ...state.turns.slice(-12), {role:"user", content:userContent}];
  ctl = new AbortController(); let shown = "";
  try {
    const res = await s(input, { signal: ctl.signal, cache:false, modelTier:"default", effort:"low", images: img ? [img.blob] : undefined,
      onText: ({text: t}) => { const sp = splitAnswer(t); shown = sp.prose; body.innerHTML = md(sp.prose) + (sp.drawing ? `<p><span class="thinking"><i></i><i></i><i></i> Drawing the diagram…</span></p>` : ""); }
    });
    const sp = splitAnswer(res.text);
    body.innerHTML = md(sp.prose || res.text);
    state.turns.push({role:"user", content:text + (img ? "\n\n[The viewer attached an image; see the description in the next answer.]" : "")}, {role:"assistant", content:res.text});
    if (opts.save && !res.truncated) saveMine({id: Date.now().toString(36), sport: state.sport, title: opts.save.slice(0, 80), text: res.text, level: state.level, lens: state.lens, at: Date.now()});
    const block = parseBlock(sp.json);
    const board = block && block.board ? buildAny(block.board) : null;
    if (board) {
      state.board = board; renderVisual(board); autoPlay(board, 350);
      if (!opts.main) holder.appendChild(boardCard(board));
    } else if (opts.main) showEmptyVisual(sp.json && !block ? "The diagram came back garbled. Ask “draw that” below to try again." : "No diagram for this one.");
    { const fu = (block && Array.isArray(block.followups) ? block.followups : []).filter(q => typeof q === "string" && q.trim()).map(q => q.trim().slice(0,110)).slice(0,3); const cn = chipsFor(fu); if (cn) holder.appendChild(cn); }
    if (res.truncated) { const n = document.createElement("p"); n.className = "note"; n.textContent = "This answer was cut short. Ask for less at a time."; holder.appendChild(n); }
  } catch (e) {
    const code = e && e.code; const kept = e && e.text ? splitAnswer(e.text).prose : shown;
    body.innerHTML = code === "refused" ? "" : md(kept || "");
    const n = document.createElement("p"); n.className = code === "cancelled" ? "note" : "err"; n.textContent = code === "cancelled" ? "Stopped." : (ERR[code] || "The connection dropped. Ask again."); holder.appendChild(n);
    if (opts.main && !V) showEmptyVisual("No diagram yet.");
    if (code === "prompt_too_large") state.turns = state.turns.slice(-4);
    if (code === "images_unavailable") { imagesOK = false; $$(".attachBtn").forEach(b => b.hidden = true); }
    if (FATAL.has(code)) setUnavailable(ERR[code]);
  } finally { busy = false; ctl = null; setBusy(false); }
}
function setBusy(on){
  const btn = $("#followSend"); btn.textContent = on ? "Stop" : "Ask"; btn.disabled = sampleOff && !on;
  $$(".chip").forEach(c => c.disabled = on || sampleOff);
}
App.askAbout = p => { const q = $("#followQ"); q.value = `What is the ${playerName(p).toLowerCase()} (${p.id}) doing on this play?`; autosize(q); q.focus(); };

/* text boxes */
function autosize(q){ q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight, 140) + "px"; }
["#topicQ","#followQ"].forEach(sel => { const q = $(sel); q.addEventListener("input", () => autosize(q)); q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); q.form.requestSubmit ? q.form.requestSubmit() : q.form.dispatchEvent(new Event("submit", {cancelable:true})); } }); });

/* attachments */
function setAttach(blob, label){
  clearAttach(true);
  attached = {blob, url: URL.createObjectURL(blob)};
  $$(".attachPreview").forEach(pv => {
    pv.innerHTML = ""; pv.hidden = false;
    const im = document.createElement("img"); im.src = attached.url; im.alt = "";
    const sp = document.createElement("span"); sp.textContent = label || "Frame attached. Ask about it, or just press Ask.";
    const rm = document.createElement("button"); rm.type = "button"; rm.textContent = "Remove"; rm.addEventListener("click", () => clearAttach(true));
    pv.append(im, sp, rm);
  });
}
function clearAttach(revoke){ if (attached && revoke) URL.revokeObjectURL(attached.url); attached = null; $$(".attachPreview").forEach(pv => { pv.hidden = true; pv.innerHTML = ""; }); }
$$(".attachBtn").forEach(b => b.addEventListener("click", () => $("#file").click()));
$("#file").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) takeFile(f); });
function takeFile(f){ if (!imagesOK) return; if (f.type.startsWith("video/")) return openFrameModal(f); if (f.type.startsWith("image/")) setAttach(f, `${f.name || "Image"} attached. Ask about it, or just press Ask.`); }
document.addEventListener("paste", e => { if (!imagesOK || !e.clipboardData || state.screen === "home" || state.screen === "tune") return; const it = [...e.clipboardData.items].find(i => i.type.startsWith("image/")); if (it) { const f = it.getAsFile(); if (f) { e.preventDefault(); setAttach(f, "Pasted image attached. Ask about it, or just press Ask."); } } });
document.addEventListener("dragover", e => { if (imagesOK && (state.screen === "topics" || state.screen === "lesson")) e.preventDefault(); });
document.addEventListener("drop", e => { if (!imagesOK || !(state.screen === "topics" || state.screen === "lesson")) return; e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) takeFile(f); });
const modal = $("#frameModal"), vid = $("#frameVideo"); let vidURL = null;
function openFrameModal(f){ vidURL = URL.createObjectURL(f); vid.src = vidURL; modal.hidden = false; $("#frameUse").focus(); }
function closeFrameModal(){ if (modal.hidden) return; modal.hidden = true; vid.pause(); vid.removeAttribute("src"); vid.load(); if (vidURL) URL.revokeObjectURL(vidURL); vidURL = null; }
$("#frameCancel").addEventListener("click", closeFrameModal);
modal.addEventListener("click", e => { if (e.target === modal) closeFrameModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { hidePop(); closeFrameModal(); } });
$("#frameUse").addEventListener("click", () => {
  if (!vid.videoWidth) return;
  const c = document.createElement("canvas"); const sc = Math.min(1, 1600 / vid.videoWidth);
  c.width = Math.round(vid.videoWidth*sc); c.height = Math.round(vid.videoHeight*sc);
  c.getContext("2d").drawImage(vid, 0, 0, c.width, c.height); const t = vid.currentTime;
  c.toBlob(b => { if (b) setAttach(b, `Frame at ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,"0")} attached. Ask about it, or just press Ask.`); closeFrameModal(); }, "image/jpeg", 0.9);
});

/* boot */
renderHome(); show("home", false);
window.__filmroom = {state, pickSport, openTopic, instructions, buildAny, LESSONS,
  /* for the dev tools: jump the diagram to a time, and say how long it runs */
  seek:t => { if (!V) return; setPlaying(false); playState.t = clamp(t, 0, V.total); frame(playState.t); },
  visual:() => V ? {kind:V.kind, total:V.total, starts:V.starts.slice(), durs:V.steps.map(s => s.dur), captions:V.steps.map(s => s.caption)} : null,
  preview:(sport, spec) => { state.sport = sport; state.know = state.know || "fan"; state.goal = "strategy"; state.level = SPORT[sport].levels[2]; startLesson(spec.title || "Preview"); const b = buildAny(spec); state.board = b; renderVisual(b); if (V) { playState.t = V.total; frame(V.total); } }};
