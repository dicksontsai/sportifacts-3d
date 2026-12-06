/* ================= Visual renderer + playback ================= */
const svg = $("#svg"), boardEl = $("#board");
let V = null; // current visual: {kind, b, total, starts, steps, frame(t)}
/* true while the board is lent out to draw stills for the lists (80-app.js): the caption and the timeline are left alone */
let thumbing = false;
/* one clock drives the diagram and the shared playback bar: play and pause, slow motion, a timeline to scrub, a mark where each step starts */
const clock = new Clock();
const playState = {last:0, raf:0, step:-1};
const bar = new PlaybackBar($("#controls"), clock, {speeds:[[1,"1×"],[0.5,"½×"],[0.25,"¼×"]], format:t => {
  const n = V ? V.steps.length : 0; if (!n) return t.toFixed(1) + " s";
  /* (the editor holds the board a hair before the end of its open step: that is still that step) */
  const k = t <= 0.0005 && !clock.running ? 0 : Maker.on && !clock.running && Math.abs(t - mkTime()) < 1e-3 ? Maker.step : stepAt(t).i + 1;
  return (k ? "Step " + k : "Start") + " · " + t.toFixed(1) + " of " + (+V.total.toFixed(1)) + " s"; }});
clock.on(() => { if (V) frame(clock.t); });
let tokens = new Map(), moveEls = [], zoneEls = [], noteEls = [], ballEl = null, comp = null;

function polyLen(pts){ const L=[0]; for (let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1])); return L; }
function pointAt(pts, L, f){
  const total = L[L.length-1]; if (!total) return pts[pts.length-1];
  const d = f*total; let i = 1; while (i < L.length-1 && L[i] < d) i++;
  const seg = L[i]-L[i-1] || 1, u = (d-L[i-1])/seg;
  return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u, pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u];
}
const ease = u => u<0.5 ? 2*u*u : 1-Math.pow(-2*u+2,2)/2;
/* up to speed over the first 30% of the way, then steady: the pace at the far end is within a fifth of the average, so a run carries on smoothly */
const rampIn = v => v < 0.3 ? v*v/0.51 : (v - 0.15)/0.85;
function timeline(steps){ const starts=[]; let t=0; steps.forEach(s => { starts.push(t); t += s.dur; }); return {starts, total:t}; }
function stepAt(t){
  const n = V.steps.length; if (!n) return {i:0,u:0};
  if (t >= V.total) return {i:n-1,u:1};
  let i = 0; while (i < n-1 && V.starts[i+1] <= t) i++;
  return {i, u:(t-V.starts[i])/V.steps[i].dur};
}

function defs(r, lw){
  const d = el("defs", null, svg);
  ["a","b","ref"].forEach(t => {
    const m = el("marker",{id:"arr-"+t, viewBox:"0 0 10 10", refX:"6", refY:"5", markerWidth:"4.2", markerHeight:"4.2", orient:"auto-start-reverse", markerUnits:"strokeWidth"}, d);
    el("path",{d:"M0,0 L10,5 L0,10 L2.5,5 z", class:"mk-"+t}, m);
    const tm = el("marker",{id:"tee-"+t, viewBox:"0 0 10 10", refX:"5", refY:"5", markerWidth:"5", markerHeight:"5", orient:"auto", markerUnits:"strokeWidth"}, d);
    el("path",{d:"M5,0 L5,10", class:"mkl-"+t, "stroke-width":"2.4", fill:"none"}, tm);
  });
  boardEl.style.setProperty("--sw", lw*0.55);
  boardEl.style.setProperty("--dash", `${lw*3} ${lw*2.6}`);
  boardEl.style.setProperty("--dot", `${lw*0.1} ${lw*2.4}`);
}

/* ----- field ----- */
function compileField(b){
  const pos0 = {}; b.players.forEach(p => pos0[p.id] = [p.x,p.y]);
  const bounds = [pos0], balls = [b.ball];
  b.steps.forEach((s,i) => {
    const prev = bounds[i], next = {...prev};
    s.moves.forEach(m => { m.pts = [prev[m.id], ...m.path]; m.L = polyLen(m.pts); next[m.id] = m.path[m.path.length-1]; });
    bounds.push(next);
    balls.push(s.ball ? (s.ball.to ? {holder:s.ball.to} : {x:s.ball.x, y:s.ball.y}) : balls[i]);
  });
  return {bounds, balls};
}
function posOf(id, i, u){
  if (!B.steps.length) return comp.bounds[0][id];
  const m = B.steps[i].moves.find(mm => mm.id === id);
  if (!m) return comp.bounds[i][id];
  /* a player who keeps running from one step into the next does not stop at the step line: ease in only from a standstill, ease out only to one */
  if (m.roll === undefined) {
    const moves = (k, now) => k >= 0 && k < B.steps.length && B.steps[k].moves.some(mm => mm.id === id && (!now || !mm.delay));
    m.roll = (moves(i-1) && !m.delay ? 1 : 0) + (m.end >= 1 && moves(i+1, true) ? 2 : 0);
  }
  /* a move takes the part of its step from delay to end (the whole step unless it says otherwise) */
  const v = clamp((u - m.delay)/(m.end - m.delay), 0, 1);
  return pointAt(m.pts, m.L, m.roll === 3 ? v : m.roll === 1 ? 1 - rampIn(1-v) : m.roll === 2 ? rampIn(v) : ease(v));
}
function ballOffset(){ return [F.r*0.72, F.flip ? F.r*0.72 : -F.r*0.72]; }
function ballStatePos(state, i, u){
  if (!state) return null;
  if (state.holder) { const p = posOf(state.holder, i, u); if (!p) return null; const o = ballOffset(); return [p[0]+o[0], p[1]+o[1]]; }
  return [state.x, state.y];
}
function ballAt(i, u){
  if (!B.steps.length) return {p: ballStatePos(comp.balls[0],0,0), s:1};
  const st = B.steps[i], before = comp.balls[i];
  if (!st.ball || u < st.ball.at) return {p: ballStatePos(before, i, u), s:1};
  const from = ballStatePos(before, i, st.ball.at) || [0,0];
  const to = st.ball.to ? (() => { const p = comp.bounds[i+1][st.ball.to]; const o = ballOffset(); return [p[0]+o[0], p[1]+o[1]]; })() : [st.ball.x, st.ball.y];
  const f = clamp((u - st.ball.at)/(1 - st.ball.at), 0, 1);
  const ctl = F.ballCurve ? ballCtrl(from, to, st.ball.bend) : null;
  if (ctl) { const g1 = 1-f; return {p:[g1*g1*from[0]+2*g1*f*ctl[0]+f*f*to[0], g1*g1*from[1]+2*g1*f*ctl[1]+f*f*to[1]], s: 1 + Math.sin(Math.PI*f)*0.8}; }
  return {p:[from[0]+(to[0]-from[0])*f, from[1]+(to[1]-from[1])*f], s: 1 + Math.sin(Math.PI*f)*0.55};
}
/* golf: a shot bends to the right of its line for bend > 0 (a fade or slice for a right-hander), left for bend < 0; the ball flies on the drawn curve */
function ballCtrl(from, to, bend){
  const dx = to[0]-from[0], dy = to[1]-from[1], len = Math.hypot(dx, dy) || 1, k = len*0.16*num(bend, 0);
  return [(from[0]+to[0])/2 - dy/len*k, (from[1]+to[1])/2 + dx/len*k];
}
/* golf: the relief area, a circle around the reference point with the part nearer the hole cut away */
function reliefPts(z){
  const pin = B.hole && B.hole.pin, r = z.w/2, out = [];
  const d0 = pin ? Math.hypot(z.x-pin[0], z.y-pin[1]) : 0;
  for (let k = 0; k <= 48; k++) {
    const a = k/48*2*Math.PI; let x = z.x + r*Math.cos(a), y = z.y + r*Math.sin(a);
    if (pin) { const d = Math.hypot(x-pin[0], y-pin[1]); if (d < d0 && d > 0) { x = pin[0] + (x-pin[0])*d0/d; y = pin[1] + (y-pin[1])*d0/d; } }
    out.push([x, y]);
  }
  return out;
}
function zigzag(pts, amp, wave){
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax,ay] = pts[i-1], [bx,by] = pts[i]; const len = Math.hypot(bx-ax, by-ay); if (len < 0.01) continue;
    const nx = -(by-ay)/len, ny = (bx-ax)/len; const n = Math.max(2, Math.floor(len/wave));
    for (let k = 1; k < n; k++) { const f = k/n, s = (k % 2 ? 1 : -1)*amp; out.push([ax+(bx-ax)*f+nx*s, ay+(by-ay)*f+ny*s]); }
    out.push([bx,by]);
  }
  return out;
}
function dPath(pts){ return pts.map((p,i) => { const [x,y] = T(p[0],p[1]); return (i?"L":"M")+r2(x)+","+r2(y); }).join(" "); }
function trimEnd(pts, by){
  if (pts.length < 2) return pts;
  const a = pts[pts.length-2], b2 = pts[pts.length-1], len = Math.hypot(b2[0]-a[0], b2[1]-a[1]); if (len <= by*1.2) return pts;
  const f = (len-by)/len; return [...pts.slice(0,-1), [a[0]+(b2[0]-a[0])*f, a[1]+(b2[1]-a[1])*f]];
}

function renderField(b){
  const F0 = b.field || FIELDS[b.sport];
  B = b; F = F0.track ? {...F0, r:b.r || F0.r, lw:b.lw || F0.lw} : b.r ? {...F0, r:b.r, lw:b.r*F0.lwRatio} : F0; VIEW = b.view; comp = compileField(b);
  boardEl.className = "board " + F.surface + (F.wide ? " wide" : "");
  if (F.pool) boardEl.style.setProperty("--surround", "#2B3A44"); else if (F.track) boardEl.style.setProperty("--surround", "#24352B"); else boardEl.style.removeProperty("--surround");
  const XR = b.xr || F.x, vw = XR[1]-XR[0], vh = VIEW[1]-VIEW[0];
  svg.setAttribute("viewBox", F.rot ? `0 0 ${vh} ${vw}` : `${XR[0]} 0 ${vw} ${vh}`);
  defs(F.r, F.lw);
  const G = {field: el("g",null,svg)}; DRAW[b.sport](G.field, b);
  G.zones = el("g",null,svg); G.paths = el("g",null,svg); G.notes = el("g",null,svg); G.tokens = el("g",null,svg); G.ball = el("g",null,svg);
  const dash = `${F.lw*2} ${F.lw*1.6}`;
  zoneEls = b.zones.map(z => {
    const g = el("g",{class:"zone "+z.team}, G.zones); const [cx,cy] = T(z.x,z.y);
    if (z.shape === "band") { el("path",{d:dPath(z.pts)+"Z","stroke-width":F.lw*0.6,"stroke-dasharray":dash},g);
      if (z.label) { const t = el("text",{x:cx, y:cy, "font-size":F.r*1.05, "dominant-baseline":"central"},g); t.textContent = z.label.toUpperCase(); }
      return {g, it:z}; }
    const zw = F.rot ? z.h : z.w, zh = F.rot ? z.w : z.h;
    if (z.shape === "ellipse") el("ellipse",{cx,cy,rx:zw/2,ry:zh/2,"stroke-width":F.lw*0.6,"stroke-dasharray":dash},g);
    else if (z.shape === "line") { el("path",{d:dPath(z.pts), fill:"none", class:"zline", "stroke-width":F.lw*0.7, "stroke-dasharray":dash},g);
      if (z.label) { const [lx,ly] = T(z.pts[z.pts.length-1][0], z.pts[z.pts.length-1][1]); const t = el("text",{x:lx+F.r*0.6, y:ly, "font-size":F.r*1.05},g); t.textContent = z.label.toUpperCase(); }
      return {g, it:z}; }
    else if (z.shape === "relief") { el("path",{d:dPath(reliefPts(z)), "stroke-width":F.lw*0.6, "stroke-dasharray":dash},g);
      if (z.label) { const t = el("text",{x:cx+z.w/2+F.r*0.4, y:cy, "font-size":F.r*1.05},g); t.textContent = z.label.toUpperCase(); }
      return {g, it:z}; }
    else el("rect",{x:cx-zw/2,y:cy-zh/2,width:zw,height:zh,rx:Math.min(zw,zh)*0.08,"stroke-width":F.lw*0.6,"stroke-dasharray":dash},g);
    if (z.label) { const t = el("text",{x:cx-zw/2+F.r*0.5, y: zh < F.r*1.6 ? cy - F.r*0.6 : cy-zh/2+F.r*1.25, "font-size":F.r*1.05},g); t.textContent = z.label.toUpperCase(); }
    return {g, it:z};
  });
  moveEls = [];
  b.steps.forEach((s, i) => {
    s.moves.forEach(m => {
      const team = b.players.find(pp => pp.id === m.id).team;
      let pts = m.pts; if (m.kind === "dribble") pts = zigzag(pts, F.r*0.3, F.r*0.75);
      const tip = ARROW_KINDS[m.kind] === "tee" ? F.r*0.95 : F.r*1.05;
      moveEls.push({el: el("path",{d:dPath(trimEnd(pts, tip)), class:`mv ${team} ${m.kind}`, "stroke-width": F.lw*(m.kind === "run" || m.kind === "rush" ? 1.25 : m.kind === "motion" ? 0.75 : 1), "marker-end":`url(#${ARROW_KINDS[m.kind]}-${team})`}, G.paths), step:i});
    });
    if (s.ball) {
      const from = ballStatePos(comp.balls[i], i, s.ball.at), to = s.ball.to ? comp.bounds[i+1][s.ball.to] : [s.ball.x, s.ball.y];
      const ctl = from && to && F.ballCurve ? ballCtrl(from, to, s.ball.bend) : null;
      if (ctl) { const [ax,ay] = T(from[0],from[1]), [qx,qy] = T(ctl[0],ctl[1]), [bx,by] = T(to[0],to[1]);
        moveEls.push({el: el("path",{d:`M${ax},${ay} Q${qx},${qy} ${bx},${by}`, class:"mv pass", "stroke-width":F.lw*1.1}, G.paths), step:i}); }
      else if (from && to) {
        const [ax,ay] = T(from[0],from[1]), [bx,by] = T(to[0],to[1]);
        const mx = (ax+bx)/2, my = (ay+by)/2, len = Math.hypot(bx-ax, by-ay) || 1, k = Math.min(len*0.14, F.r*5);
        moveEls.push({el: el("path",{d:`M${ax},${ay} Q${mx-(by-ay)/len*k},${my+(bx-ax)/len*k} ${bx},${by}`, class:"mv pass", "stroke-width":F.lw*1.1}, G.paths), step:i});
      }
    }
  });
  noteEls = b.notes.map(n => noteEl(G.notes, ...T(n.x,n.y), n, F.r*0.8));
  tokens = new Map();
  [...b.players].sort((p,q) => (p.team === "ref") - (q.team === "ref")).forEach(p => {
    const g = el("g",{class:`tok ${p.team}`, tabindex:"0", role:"button", "aria-label":`${p.label} (${F.teamName[p.team]})`}, G.tokens);
    const r = F.r;
    el("circle",{class:"ring", r:r*1.6, "stroke-width":F.lw*0.9}, g);
    if (p.team === "a") el("circle",{class:"shape", r}, g);
    else if (p.team === "b") { const k = r*1.2; el("path",{class:"shape", d:`M0,${-k} L${k},0 L0,${k} L${-k},0 Z`, "stroke-linejoin":"round"}, g); }
    else { el("rect",{class:"shape", x:-r*0.95, y:-r*0.95, width:r*1.9, height:r*1.9, rx:r*0.25}, g); [-1,1].forEach(sd => el("rect",{class:"stripe", x:sd*r*0.95 - (sd>0 ? r*0.38 : 0), y:-r*0.95, width:r*0.38, height:r*1.9}, g)); }
    const lab = p.label || p.id; const scale = (lab.length <= 1 ? 1.15 : lab.length === 2 ? 1.0 : lab.length === 3 ? 0.74 : 0.6) * (p.team === "ref" ? 0.85 : 1);
    el("text",{"font-size": r*scale, y: r*0.04}, g).textContent = lab;
    /* a person with a name of their own wears it under their dot */
    if (p.name) el("text",{class:"tag", "font-size": r*1.05, y: r*2.45}, g).textContent = p.name;
    if (b.focus.includes(p.id)) g.classList.add("focus");
    g.addEventListener("click", ev => { ev.stopPropagation(); showPop(p, g); });
    g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); showPop(p, g); } });
    tokens.set(p.id, g);
  });
  ballEl = null;
  if (b.ball || b.steps.some(s => s.ball)) {
    const R = F.r; ballEl = el("g",{class:"ball"}, G.ball);
    if (b.sport === "football" || b.sport === "rugby") { el("ellipse",{rx:R*0.62, ry:R*0.4, fill: b.sport === "rugby" ? "#F3EEDF" : "#7A3E1B", stroke:"#2A1408", "stroke-width":F.lw*0.4}, ballEl); if (b.sport === "football") el("line",{x1:-R*0.22,y1:0,x2:R*0.22,y2:0,stroke:"#FFFFFF","stroke-width":F.lw*0.45},ballEl); }
    else if (b.sport === "basketball") { el("circle",{r:R*0.6, fill:"#E8590C", stroke:"#3B1A06", "stroke-width":F.lw*0.4}, ballEl); el("path",{d:`M${-R*0.6},0 H${R*0.6} M0,${-R*0.6} V${R*0.6}`, stroke:"#3B1A06", "stroke-width":F.lw*0.3}, ballEl); }
    else if (b.sport === "hockey") el("ellipse",{rx:R*0.45, ry:R*0.32, fill:"#111111"}, ballEl);
    else if (b.sport === "track") el("rect",{x:-R*0.75, y:-R*0.2, width:R*1.5, height:R*0.4, rx:R*0.12, fill:"#F2C230", stroke:"#3B2A10", "stroke-width":F.lw*0.35}, ballEl);
    else if (b.sport === "tennis") el("circle",{r:R*0.42, fill:"#D7F04A", stroke:"#3B4A0A", "stroke-width":F.lw*0.4}, ballEl);
    else if (b.sport === "golf") el("circle",{r:R*0.42, fill:"#FFFFFF", stroke:"#111", "stroke-width":F.lw*0.35}, ballEl);
    else if (b.sport === "ultimate") { el("circle",{r:R*0.62, fill:"#FFFFFF", stroke:"#1B2A22", "stroke-width":F.lw*0.4}, ballEl); el("circle",{r:R*0.36, fill:"none", stroke:"#1B2A22", "stroke-opacity":0.45, "stroke-width":F.lw*0.25}, ballEl); }
    else if (b.sport === "lacrosse") el("circle",{r:R*0.42, fill:"#F5D547", stroke:"#3B2A10", "stroke-width":F.lw*0.4}, ballEl);
    else if (b.sport === "handball") { el("circle",{r:R*0.52, fill:"#F6E7B4", stroke:"#3B2A10", "stroke-width":F.lw*0.45}, ballEl); el("path",{d:`M${-R*0.52},0 Q0,${-R*0.3} ${R*0.52},0`, fill:"none", stroke:"#3B2A10", "stroke-width":F.lw*0.3}, ballEl); }
    else if (b.sport === "cricket") { el("circle",{r:R*0.45, fill:"#B3261E", stroke:"#3A0B08", "stroke-width":F.lw*0.4}, ballEl); el("line",{x1:0, y1:-R*0.45, x2:0, y2:R*0.45, stroke:"#F6E7B4", "stroke-width":F.lw*0.3}, ballEl); }
    else { el("circle",{r:R*0.55, fill:"#FFFFFF", stroke:"#111", "stroke-width":F.lw*0.45}, ballEl); el("circle",{r:R*0.2, fill: b.sport === "volleyball" ? "#2C6CA8" : b.sport === "baseball" ? "#C8312B" : "#111"}, ballEl); }
  }
  return {kind:"field", b, steps:b.steps, ...timeline(b.steps), frame:frameField, tagFlash:flashPlayer, legend:fieldLegend};
}
function noteEl(parent, x, y, n, fs){
  const g = el("g",{class:"cnote"}, parent);
  const w = n.text.length*fs*0.66 + fs*1.2;
  el("rect",{x:x-w/2, y:y-fs*0.85, width:w, height:fs*1.7, rx:fs*0.35},g);
  el("text",{x, y, "font-size":fs},g).textContent = n.text.toUpperCase();
  return {g, it:n};
}
function frameField(t){
  const {i,u} = stepAt(t);
  B.players.forEach(p => { const g = tokens.get(p.id); const pos = posOf(p.id, i, u); if (!g || !pos) return; const [x,y] = T(pos[0],pos[1]); g.setAttribute("transform", `translate(${r2(x)},${r2(y)})`); });
  if (ballEl) { const bp = ballAt(i,u); if (bp.p) { const [x,y] = T(bp.p[0], bp.p[1]); ballEl.setAttribute("transform", `translate(${x},${y}) scale(${bp.s})`); ballEl.style.display = ""; } else ballEl.style.display = "none"; }
  return {i,u};
}
function onStepChangeField(i, cur){
  moveEls.forEach(m => { m.el.classList.remove("future","past","now"); m.el.classList.add(m.step < i ? "past" : m.step === i ? "now" : "future"); });
}
function flashPlayer(id){
  const g = tokens.get(id); if (!g) return;
  g.classList.remove("flash"); void g.getBBox(); g.classList.add("flash"); setTimeout(() => g.classList.remove("flash"), 2600);
}
function fieldLegend(){
  const nm = F.teamName;
  const light = F.surface === "light";
  const A = light ? "#16233D" : "#F5F2E7", Bc = light ? "#FFF6EA" : "#FF8A4C";
  const sw = inner => `<svg viewBox="0 0 22 12" aria-hidden="true">${inner}</svg>`;
  const items = [[sw(`<circle cx="11" cy="6" r="5" fill="${A}" stroke="#fff" stroke-opacity=".55"/>`), nm.a],[sw(`<path d="M11 0.5L16.5 6 11 11.5 5.5 6z" fill="${Bc}" stroke="#C2410C" stroke-opacity=".7"/>`), nm.b]];
  if (B.players.some(p => p.team === "ref")) items.push([sw(`<rect x="6" y="1" width="10" height="10" rx="2" fill="#fff"/><path d="M7.5 1v10M14.5 1v10" stroke="#111" stroke-width="2.5"/>`), nm.ref]);
  if (F.pool) {
    items.push([sw(`<path d="M1 6H17" stroke="#E9EFE9" stroke-width="1.6"/><path d="M15 2.5L21 6 15 9.5z" fill="#E9EFE9"/>`), "swimming"]);
    items.push([sw(`<path d="M1 6H21" stroke="#E9EFE9" stroke-width="1.6" stroke-dasharray="3 2.4"/>`), "underwater"]);
    return items;
  }
  if (F.track) {
    items.push([sw(`<path d="M1 6H17" stroke="#E9EFE9" stroke-width="1.6"/><path d="M15 2.5L21 6 15 9.5z" fill="#E9EFE9"/>`), "running"]);
    if (B.ball || B.steps.some(s => s.ball)) items.push([sw(`<rect x="4" y="4" width="14" height="4" rx="1.2" fill="#F2C230" stroke="#3B2A10"/>`), "baton"]);
    return items;
  }
  items.push([sw(`<path d="M1 6H17" stroke="#E9EFE9" stroke-width="1.6"/><path d="M15 2.5L21 6 15 9.5z" fill="#E9EFE9"/>`), "run / route"]);
  items.push([sw(`<path d="M1 6H19" stroke="#E9EFE9" stroke-width="1.6"/><path d="M19.5 1.5V10.5" stroke="#E9EFE9" stroke-width="2"/>`), "block / screen"]);
  items.push([sw(`<path d="M1 6H21" stroke="#E9EFE9" stroke-width="1.6" stroke-dasharray="3 2.4"/>`), "drop / shift"]);
  items.push([sw(`<path d="M1 6H21" stroke="#FFE7A0" stroke-width="1.8" stroke-dasharray="0.2 3" stroke-linecap="round"/>`), "ball"]);
  return items;
}

/* ----- body ----- */
let BODY = null;
function renderBody(b){
  BODY = {b, kp:{}};
  boardEl.className = "board dark"; boardEl.style.removeProperty("--surround");
  b.figures.forEach(f => {
    const list = [f.pose];
    b.steps.forEach((s,i) => list.push(s.poses[f.id] ? resolvePose(s.poses[f.id], list[i]) : list[i]));
    BODY.kp[f.id] = list;
  });
  // balls per step boundary
  const balls = [b.ball]; b.steps.forEach((s,i) => balls.push(s.ball ? {x:s.ball.x, y:s.ball.y} : balls[i])); BODY.balls = balls;
  // fit the view to every keyframe
  let x0=Infinity,x1=-Infinity,y0=0,y1=-Infinity;
  const take = p => { x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); };
  b.figures.forEach(f => BODY.kp[f.id].forEach(pose => { const sk = skeleton(pose, f); Object.values(sk).forEach(v => Array.isArray(v[0]) ? v.forEach(take) : take(v)); }));
  if (balls[0]) take([balls[0].x, balls[0].y]);
  const pad = 0.35; x0 -= pad; x1 += pad; y1 += pad; y0 -= 0.3;
  let w = Math.max(2.4, x1-x0), h = Math.max(2.1, y1-y0);
  const aspect = 1.35; if (w/h < aspect) { const nw = h*aspect; x0 -= (nw-w)/2; w = nw; } else { const nh = w/aspect; y1 += (nh-h); h = nh; }
  BODY.box = {x0, y0, w, h, y1: y0+h};
  svg.setAttribute("viewBox", `${r2(x0)} ${r2(-(y0+h))} ${r2(w)} ${r2(h)}`);
  const g0 = el("g",null,svg);
  el("rect",{x:x0, y:-(y0+h), width:w, height:h, fill:"#101A14"}, g0);
  for (let gx = Math.ceil(x0*4)/4; gx < x0+w; gx += 0.25) el("line",{x1:gx,y1:-(y0+h),x2:gx,y2:-y0,stroke:"#FFFFFF","stroke-opacity": Math.abs(gx % 1) < 0.01 ? 0.07 : 0.03,"stroke-width":0.006},g0);
  for (let gy = Math.ceil(y0*4)/4; gy < y0+h; gy += 0.25) el("line",{x1:x0,y1:-gy,x2:x0+w,y2:-gy,stroke:"#FFFFFF","stroke-opacity": Math.abs(gy % 1) < 0.01 ? 0.07 : 0.03,"stroke-width":0.006},g0);
  const bd = b.backdrop;
  if (bd === "water") { el("rect",{x:x0,y:0,width:w,height:-y0+0.01,fill:"#16476A","fill-opacity":0.75},g0); el("line",{x1:x0,y1:0,x2:x0+w,y2:0,stroke:"#7FC3EA","stroke-width":0.012},g0); }
  else { el("rect",{x:x0,y:0,width:w,height:Math.max(0.01,-y0),fill: bd === "grass" ? "#2F6B3C" : bd === "track" ? "#A8432A" : "#1E2B23"},g0);
         el("line",{x1:x0,y1:0,x2:x0+w,y2:0,stroke: bd === "track" ? "#F5F2E7" : "#5E7666","stroke-width":0.01},g0); }
  BODY.gGhost = el("g",null,svg); BODY.gTrace = el("g",null,svg); BODY.gNotes = el("g",null,svg); BODY.gFig = el("g",null,svg); BODY.gBall = el("g",null,svg);
  // ghost frames at each step's end
  BODY.ghosts = [];
  b.figures.forEach(f => BODY.kp[f.id].forEach((pose, k) => { const g = el("g",{class:"fig ghost"}, BODY.gGhost); drawFigure(g, skeleton(pose, f), f); BODY.ghosts.push({g, k}); }));
  // trace of the tool tip (or the lead hand) over the whole movement
  BODY.trace = b.figures.map(f => {
    const pts = []; const kp = BODY.kp[f.id];
    for (let i = 0; i < b.steps.length; i++) for (let s = 0; s <= 16; s++) { const sk = skeleton(lerpPose(kp[i], kp[i+1], ease(s/16)), f); pts.push(sk.tip || sk.arm1[2]); }
    return {f, pts, el: el("path",{class:"trace","stroke-width":0.022}, BODY.gTrace)};
  });
  noteEls = b.notes.map(n => noteEl(BODY.gNotes, n.x, -n.y, n, 0.075));
  zoneEls = []; moveEls = []; tokens = new Map();
  if (b.ball || b.steps.some(s => s.ball)) { BODY.ballEl = el("circle",{r: b.sport === "golf" ? 0.03 : 0.05, fill:"#FFFFFF", stroke:"#111", "stroke-width":0.006}, BODY.gBall); } else BODY.ballEl = null;
  return {kind:"body", b, steps:b.steps, ...timeline(b.steps), frame:frameBody, tagFlash:()=>{}, legend:bodyLegend};
}
function drawFigure(g, sk, f){
  const m = p => `${r2(p[0]*1000)/1000},${r2(-p[1]*1000)/1000}`;
  const poly = (pts, cls, w) => el("polyline",{points:pts.map(m).join(" "), class:"bone "+cls, "stroke-width":w}, g);
  const side = f.view === "side";
  poly([...sk.leg2, sk.toe2], "far", 0.1);
  poly(sk.arm2, "far", 0.08);
  poly([sk.pelvis, sk.neck], "torso", side ? 0.17 : 0.2);
  if (!side) { poly([sk.arm1[0], sk.arm2[0]], "torso", 0.09); poly([sk.leg1[0], sk.leg2[0]], "torso", 0.11); }
  el("circle",{cx:r2(sk.head[0]*1000)/1000, cy:-r2(sk.head[1]*1000)/1000, r:LEN.headR, class:"head"}, g);
  poly([...sk.leg1, sk.toe1], "near", 0.1);
  poly(sk.arm1, "near", 0.08);
  if (sk.tip) {
    el("line",{x1:sk.grip[0], y1:-sk.grip[1], x2:sk.tip[0], y2:-sk.tip[1], class:"tool", "stroke-width": f.tool === "bat" ? 0.04 : 0.018}, g);
    if (f.tool === "racket") el("ellipse",{cx:sk.tip[0], cy:-sk.tip[1], rx:0.12, ry:0.08, class:"tool", "stroke-width":0.018}, g);
    else if (f.tool === "club" || f.tool === "driver") el("circle",{cx:sk.tip[0], cy:-sk.tip[1], r: f.tool === "driver" ? 0.05 : 0.035, class:"toolhead"}, g);
  }
}
function frameBody(t){
  const {i,u} = stepAt(t);
  const b = BODY.b; const n = b.steps.length;
  BODY.gFig.textContent = "";
  b.figures.forEach(f => {
    const kp = BODY.kp[f.id];
    const pose = n ? lerpPose(kp[i], kp[i+1], ease(u)) : kp[0];
    drawFigure(el("g",{class:"fig"}, BODY.gFig), skeleton(pose, f), f);
  });
  const started = t > 0;
  BODY.ghosts.forEach(gh => { gh.g.style.display = started && (gh.k < i + (u >= 1 ? 1 : 0) || (gh.k <= i && u >= 0.999)) ? "" : "none"; });
  BODY.trace.forEach(tr => { const upto = n ? Math.round((i*17) + u*16) : 0; const pts = tr.pts.slice(0, Math.max(0, upto+1)); tr.el.setAttribute("d", pts.length > 1 ? pts.map((p,k) => (k?"L":"M")+r2(p[0]*1000)/1000+","+r2(-p[1]*1000)/1000).join(" ") : ""); });
  if (BODY.ballEl) {
    let bp = BODY.balls[n ? i : 0];
    const st = n ? b.steps[i] : null;
    if (st && st.ball && u > st.ball.at) { const from = BODY.balls[i] || st.ball; const f2 = clamp((u-st.ball.at)/(1-st.ball.at),0,1); bp = {x:from.x+(st.ball.x-from.x)*f2, y:from.y+(st.ball.y-from.y)*f2}; }
    if (bp) { BODY.ballEl.setAttribute("cx", bp.x); BODY.ballEl.setAttribute("cy", -bp.y); BODY.ballEl.style.display = ""; } else BODY.ballEl.style.display = "none";
  }
  return {i,u};
}
function bodyLegend(){
  const sw = inner => `<svg viewBox="0 0 22 12" aria-hidden="true">${inner}</svg>`;
  return [[sw(`<path d="M3 11L8 3 13 11M8 3V1" stroke="#F5F2E7" stroke-width="1.6" fill="none"/>`), "near side"],[sw(`<path d="M3 11L8 3 13 11" stroke="#A7B0A6" stroke-width="1.6" fill="none"/>`), "far side"],
    [sw(`<path d="M2 10C7 2 15 2 20 8" stroke="#FFE066" stroke-width="1.6" fill="none"/>`), "path of the club or hand"],[sw(`<path d="M3 11L8 3 13 11" stroke="#F5F2E7" stroke-opacity=".3" stroke-width="1.6" fill="none"/>`), "earlier positions"]];
}

/* ----- shared ----- */
/* on a phone the full field is wider than the screen: say so, so nobody misses the receivers and corners out wide */
function paintSwipe(){
  let tip = $("#swipeTip");
  const more = boardEl.scrollWidth > boardEl.clientWidth + 8;
  if (!tip) {
    tip = document.createElement("div"); tip.id = "swipeTip"; tip.className = "swipe-tip"; tip.setAttribute("aria-hidden", "true");
    tip.textContent = "↔ Swipe to see the whole field"; $("#boardArea").append(tip);
    boardEl.addEventListener("scroll", () => { if (Date.now() < (paintSwipe.armAt || 0)) return; tip.classList.add("gone"); boardEl.classList.add("swiped"); }, {passive:true});
  }
  paintSwipe.armAt = Date.now() + 400;   // ignore the scroll our own centering causes
  tip.classList.remove("gone"); boardEl.classList.remove("swiped");
  clearTimeout(paintSwipe.t); paintSwipe.t = setTimeout(() => tip.classList.add("gone"), 2600);   // it sits over players, so it steps aside
  tip.hidden = !more; boardEl.classList.toggle("more", more);
  if (more) tip.style.top = (boardEl.offsetTop + boardEl.offsetHeight - 38) + "px";
  if (more) requestAnimationFrame(() => tip.classList.remove("gone"));
}
function renderVisual(b){
  hidePop(); setPlaying(false);
  svg.textContent = ""; svg.removeAttribute("viewBox");
  $("#emptyVisual") && $("#emptyVisual").remove();
  if (!b) { V = null; showEmptyVisual(); return; }
  svg.style.display = ""; $(".lesson").classList.remove("textonly");
  V = b.visual === "body" ? renderBody(b) : renderField(b);
  svg.setAttribute("aria-label", b.title);
  $("#visualTitle").textContent = b.title;
  buildLegend();
  requestAnimationFrame(() => { boardEl.scrollLeft = (boardEl.scrollWidth - boardEl.clientWidth) / 2; paintSwipe(); });
  playState.step = -1; clock.t = 0; clock.setRange(0, V.total || 1);
  bar.setMarks(V.steps.map((st, i) => ({t:V.starts[i], label:`Step ${i+1}`, short:String(i+1), key:true})));
  $("#controls").hidden = !V.steps.length;
}
/* textOnly: a lesson that is told in words, so the film panel steps aside instead of showing an empty board */
function showEmptyVisual(msg, loading, textOnly){
  V = null; svg.textContent = ""; svg.style.display = "none"; boardEl.className = "board dark";
  $(".lesson").classList.toggle("textonly", !!textOnly);
  $("#emptyVisual") && $("#emptyVisual").remove();
  const d = document.createElement("div"); d.className = "empty-visual"; d.id = "emptyVisual";
  d.innerHTML = loading ? `<span class="thinking"><i></i><i></i><i></i></span>` : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 15l3-4 3 3 2-2"/></svg>`;
  const p = document.createElement("div"); p.textContent = msg || "No diagram for this one."; d.appendChild(p);
  boardEl.appendChild(d);
  $("#visualTitle").textContent = loading ? "Drawing it…" : "";
  clock.pause(); $("#controls").hidden = true; $("#caption").parentElement.hidden = true;
  $("#legend").innerHTML = "";
}
function buildLegend(){ $("#legend").innerHTML = V.legend().map(([s,l]) => `<em>${s}${esc(l)}</em>`).join(""); }
$("#keyBtn").addEventListener("click", () => { const lg = $("#legend"); lg.hidden = !lg.hidden; $("#keyBtn").setAttribute("aria-expanded", String(!lg.hidden)); });

function frame(t){
  if (!V) return;
  const {i,u} = V.frame(t);
  const n = V.steps.length, cur = n ? i+1 : 0;
  if (cur !== playState.step) {
    playState.step = cur;
    if (V.kind === "field") onStepChangeField(i, cur);
    const vis = it => (!it.step || cur >= it.step) && (!it.until || cur <= it.until);
    zoneEls.forEach(z => z.g.classList.toggle("hidden-step", !vis(z.it)));
    noteEls.forEach(z => z.g.classList.toggle("hidden-step", !vis(z.it)));
  }
  if (thumbing) return;
  const cap = $("#caption");
  if (!n) cap.parentElement.hidden = true;
  else { cap.parentElement.hidden = false; const html = `<i>${t > 0 || clock.running ? `Step ${i+1}/${n}` : "Press play"}</i>${esc(V.steps[i].caption)}`; if (cap.dataset.h !== html) { cap.dataset.h = html; cap.innerHTML = html; } }
}
function tick(now){
  if (!clock.running || !V) return;
  const dt = Math.min(0.05, (now - playState.last)/1000); playState.last = now;
  clock.tick(dt);
  if (clock.running) playState.raf = requestAnimationFrame(tick);
}
/* the clock is started and stopped from many places (the bar, the keyboard, a new diagram): keep the frame loop in step with it */
clock.on(() => {
  if (clock.running && !playState.raf) {
    if (reduceMotion && V && V.steps.length) { const {i} = stepAt(clock.t); clock.running = false; clock.seek(V.starts[i] + V.steps[i].dur); return; }
    playState.last = performance.now(); playState.raf = requestAnimationFrame(tick);
  } else if (!clock.running && playState.raf) { cancelAnimationFrame(playState.raf); playState.raf = 0; }
});
function setPlaying(on){
  if (on && V && V.steps.length) clock.play(); else clock.pause();
}

/* keyboard viewers: the bar listens for Space, the arrow keys and the speed keys; Home starts over */
document.addEventListener("keydown", e => {
  if (!V || !V.steps.length || !boardEl.offsetParent || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest("input,textarea,select,[contenteditable]")) return;
  if (e.key === "Home") { e.preventDefault(); clock.pause(); playState.step = -1; clock.seek(0); }
});

/* player popover (field only) */
const pop = $("#pop");
function showPop(p, g){
  if (Maker.on) return;   // in the lesson maker a tap picks the player up instead
  const br = $("#boardArea").getBoundingClientRect(), tr = g.getBoundingClientRect();
  pop.innerHTML = "";
  const b = document.createElement("b"); b.textContent = playerName(p);
  const sm = document.createElement("small"); sm.textContent = `${F.teamName[p.team]} · ${p.label || p.id}`;
  pop.append(b, sm);
  if (p.job) { const j = document.createElement("p"); j.textContent = p.job; pop.appendChild(j); }
  pop.hidden = false;
  const w = 230, x = clamp(tr.left - br.left + tr.width/2 - w/2, 8, br.width - w - 8);
  let y = tr.bottom - br.top + 8; if (y + 64 > br.height) y = tr.top - br.top - 72;
  pop.style.left = x + "px"; pop.style.top = Math.max(8, y) + "px";
}
function hidePop(){ pop.hidden = true; }
boardEl.addEventListener("click", hidePop);
const NAMES = {QB:"Quarterback",RB:"Running back",FB:"Fullback",TE:"Tight end",TE2:"Tight end",X:"X receiver",Z:"Z receiver",H:"Slot receiver",LT:"Left tackle",LG:"Left guard",C:"Center",RG:"Right guard",RT:"Right tackle",
  DEL:"Defensive end",DER:"Defensive end",DTL:"Defensive tackle",DTR:"Defensive tackle",NT:"Nose tackle",MIKE:"Mike linebacker",WILL:"Will linebacker",SAM:"Sam linebacker",OLBL:"Outside linebacker",OLBR:"Outside linebacker",ILBL:"Inside linebacker",ILBR:"Inside linebacker",NB:"Nickel back",DB:"Dime back",CBL:"Cornerback",CBR:"Cornerback",FS:"Free safety",SS:"Strong safety",
  R:"Referee",U:"Umpire",DJ:"Down judge",LJ:"Line judge",SJ:"Side judge",FJ:"Field judge",BJ:"Back judge"};
const SOC = {GK:"Goalkeeper",LB:"Left back",RB:"Right back",LCB:"Center-back",RCB:"Center-back",CB:"Center-back",DM:"Defensive midfielder",LDM:"Defensive midfielder",RDM:"Defensive midfielder",LCM:"Central midfielder",RCM:"Central midfielder",AM:"Attacking midfielder",LW:"Left winger",RW:"Right winger",ST:"Striker",LS:"Striker",RS:"Striker",LM:"Left midfielder",RM:"Right midfielder",LWB:"Left wing-back",RWB:"Right wing-back"};
const BB = {"1":"Point guard","2":"Shooting guard","3":"Small forward","4":"Power forward","5":"Center"};
const LAX = {G:"Goalie",D:"Defender",M:"Midfielder",A:"Attacker"};
const ULT = {H:"Handler",C:"Cutter",CUP:"Cup",WL:"Left wing",WR:"Right wing",MID:"Mid",DEEP:"Deep"};
const HB = {GK:"Goalkeeper",LW:"Left wing",RW:"Right wing",LB:"Left back",CB:"Center back",RB:"Right back",PV:"Pivot"};
const CK = {S:"Striker",NS:"Non-striker",BWL:"Bowler",WK:"Wicketkeeper","1S":"First slip","2S":"Second slip","3S":"Third slip",GLY:"Gully",PT:"Point",CV:"Cover",XC:"Extra cover",MOF:"Mid-off",MON:"Mid-on",MW:"Midwicket",SQ:"Square leg",
  SFL:"Short fine leg",SLG:"Short leg",SP:"Silly point",LSL:"Leg slip","3M":"Third man",FL:"Fine leg",DSQ:"Deep square leg",DMW:"Deep midwicket",LON:"Long-on",LOF:"Long-off",DCV:"Deep cover",DPT:"Deep point",U1:"Umpire",U2:"Square-leg umpire"};
function playerName(p){
  if (p.name) return p.name;
  const s = B ? B.sport : "";
  if (s === "lacrosse") return LAX[p.id.replace(/^b/, "").replace(/\d$/, "")] || p.label;
  if (s === "ultimate") return /^b[HC]\d$/.test(p.id) ? `Defender on ${p.id.slice(1)}` : (ULT[p.id.replace(/\d$/, "")] || p.label);
  if (s === "handball") return /^D\d$/.test(p.id) ? "Defender" : p.team === "ref" ? "Referee" : (HB[p.id.replace(/^b/, "")] || p.label);
  if (s === "cricket") return CK[p.id] || p.label;
  if (s === "soccer") return SOC[p.id.replace(/^b(?=[A-Z])/, "")] || p.label;
  if (s === "basketball") return /^X\d$/.test(p.id) ? `Defender on the ${(BB[p.id.slice(1)]||p.id).toLowerCase()}` : (BB[p.id] || p.label);
  if (s === "football") return NAMES[p.id] || p.label;
  return p.label;
}

