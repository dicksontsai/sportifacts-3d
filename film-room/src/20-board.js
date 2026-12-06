/* ================= Board normalization ================= */
function buildBoard(spec, sportKey){
  spec = spec && typeof spec === "object" ? spec : {};
  const F = fieldFor(sportKey, spec);
  const b = { visual:"field", sport:sportKey, field:F, title:str(spec.title,60) || "Diagram", players:[], zones:[], notes:[], steps:[], focus:[],
    view:F.view.slice(), xr:F.x.slice(), los:35, ltg:10, ball:null, spec };
  /* markings that differ by level of play (hash marks, lane width, the arc, the pool): "hs", "college" or "pro"; the page fills this in
     from the level being viewed (linesFor), and it is "pro" when nobody says */
  b.lines = LINES.includes(spec.lines) ? spec.lines : "pro";
  /* the whole playing area where the usual picture is one end of it (basketball's full court) */
  b.full = !!(spec.full && F.full);
  const yMax = b.full ? F.full.yMax : F.yLim[1];
  if (b.full) { b.view = F.full.view.slice(); b.r = F.r * F.full.grow; }   // twice the court in the same picture, so the dots grow to stay readable
  const map = new Map();
  /* a person may carry a name of their own (shown under their dot and when they are tapped) and a line about what they do in this play */
  const own = (to, p) => { const nm = str(p.name, 28), job = str(p.job, 90); if (nm) to.name = nm; else if (p.name === "") delete to.name; if (job) to.job = job; else if (p.job === "") delete to.job; return to; };
  const put = (p, team) => { if (map.size >= 40) return; map.set(p.id, own({id:p.id, label:p.label, team, x:p.x, y:p.y}, p)); };
  const aList = (typeof spec.a === "string" && F.a[spec.a]) || [];
  aList.forEach(p => put(p, "a"));
  if (typeof spec.b === "string") { const bl = presetB(F, spec.b, aList); if (bl) bl.forEach(p => put(p, "b")); }
  if (spec.refs && F.refs) F.refs.forEach(p => put(p, "ref"));
  if (Array.isArray(spec.players)) spec.players.slice(0,40).forEach(p => {
    if (!p || p.id == null) return; const id = String(p.id).slice(0,12);
    const cur = map.get(id);
    if (cur) {
      if (p.x != null) cur.x = num(p.x, cur.x); if (p.y != null) cur.y = num(p.y, cur.y);
      if (typeof p.label === "string" && p.label.trim()) cur.label = p.label.trim().slice(0,4);
      if (["a","b","ref"].includes(p.team)) cur.team = p.team;
      own(cur, p);
    } else if (p.x != null && p.y != null) {
      put({id, label:(typeof p.label === "string" && p.label.trim() ? p.label.trim() : id).slice(0,4), x:num(p.x,0), y:num(p.y,0), name:p.name, job:p.job}, ["a","b","ref"].includes(p.team) ? p.team : "a");
    }
  });
  if (Array.isArray(spec.remove)) spec.remove.forEach(id => map.delete(String(id)));
  /* track: positions are written along the track (x = metres along lane 1 from the finish, y = lane); turn them into world metres */
  const O = F.track ? OVALS[spec.oval === "200" ? "200" : "400"] : null, tr = new Map();
  const sMin = O ? -(O.S + O.chute) : 0;
  const tS = v => Math.max(sMin, Math.min(O.len*6, num(v, 0))), tY = v => clamp(num(v, 1), -3, O.lanes + 3.5);
  const tXY = (sv, yv) => TRACK_XY(O, tS(sv), tY(yv));
  /* a path along the track: every waypoint joined by points about 2.5 m apart, so runners follow the bends */
  const tPath = (from, pts) => { const out = []; let a = from; pts.forEach(q => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0]-a[0])/2.5, Math.abs(q[1]-a[1])/0.5)));
    for (let i = 1; i <= n; i++) { const f = i/n; out.push(TRACK_XY(O, a[0]+(q[0]-a[0])*f, a[1]+(q[1]-a[1])*f)); } a = q; }); return out; };
  if (O) {
    b.oval = spec.oval === "200" ? "200" : "400";
    b.marks = (Array.isArray(spec.marks) ? spec.marks : []).slice(0, 8).map(m => typeof m === "string" ? {mark:m} : m && typeof m === "object" && typeof m.mark === "string" ? {mark:m.mark, x:num(m.x, 0), ahead:clamp(num(m.ahead, 6), 0, 40), lanes: Array.isArray(m.lanes) ? m.lanes.map(Number) : null} : null).filter(Boolean);
    map.forEach(p => { const sv = tS(p.x), yv = tY(p.y); tr.set(p.id, [sv, yv]); [p.x, p.y] = TRACK_XY(O, sv, yv); });
  }
  const cx = x => clamp(x, F.x[0]+0.6*F.r, F.x[1]-0.6*F.r), cy = y => clamp(y, F.yLim[0], yMax);
  map.forEach(p => { p.x = cx(p.x); p.y = cy(p.y); });
  b.players = [...map.values()];
  if (sportKey === "football") { b.los = clamp(Math.round(num(spec.los,35)), 1, 99); b.ltg = clamp(num(spec.ltg,10), 0, 99); }
  if (F.pool) {
    /* swimming: the pool comes from the board, or from the level being viewed */
    const key = POOLS[spec.pool] ? spec.pool : b.lines === "hs" ? "25y6" : b.lines === "college" ? "25y8" : "50m", P0 = POOLS[key];
    b.pool = key; b.view = [-2.6, P0.lanes.length * LANE_W + 2.6];
    let lo = -4.5, hi = P0.len + 3.5;
    if (Array.isArray(spec.span) && spec.span.length === 2) {
      lo = clamp(num(spec.span[0], lo), -4.5, P0.len + 3.5); hi = clamp(num(spec.span[1], hi), -4.5, P0.len + 3.5);
      if (hi < lo) [lo,hi] = [hi,lo];
      if (hi - lo < 8) { const m = (lo+hi)/2; lo = m - 4; hi = m + 4; }
    }
    b.xr = [lo, hi];
  }
  if (Array.isArray(spec.view) && spec.view.length === 2 && !F.fixedView) {
    let lo = num(spec.view[0], F.view[0]), hi = num(spec.view[1], F.view[1]);
    if (hi < lo) [lo,hi] = [hi,lo];
    if (hi - lo < F.minView) { const m = (lo+hi)/2; lo = m - F.minView/2; hi = m + F.minView/2; }
    b.view = [Math.max(lo, F.yLim[0]-4), Math.min(hi, F.yLim[1]+4)];
  }
  if (F.pool) {
    /* a long stretch of pool zoomed to a lane or two is a sliver on a phone: show more lanes until the picture is at least 0.42 as tall as it is wide */
    const need = (b.xr[1]-b.xr[0]) * 0.42, lo0 = -2.6, hi0 = POOLS[b.pool].lanes.length * LANE_W + 2.6; let [lo, hi] = b.view;
    if (hi - lo < need) { const m = (lo+hi)/2; lo = m - need/2; hi = m + need/2; if (lo < lo0) { hi += lo0 - lo; lo = lo0; } if (hi > hi0) { lo -= hi - hi0; hi = hi0; } b.view = [Math.max(lo, lo0), hi]; }
  }
  if (F.holes) b.hole = normHole(spec.hole, F);
  if (F.rScale) b.r = clamp((b.view[1]-b.view[0])*F.rScale, F.rMin, F.rMax || Infinity);
  if (F.xFit) { const w = Math.min(F.x[1]-F.x[0], (b.view[1]-b.view[0])*F.xFit), c = F.xCenter ? clamp(num(spec.cx,0), F.x[0]+w/2, F.x[1]-w/2) : 0; b.xr = [c-w/2, c+w/2]; }
  if (spec.ball && typeof spec.ball === "object") {
    if (spec.ball.holder != null && map.has(String(spec.ball.holder))) b.ball = {holder:String(spec.ball.holder)};
    else if (spec.ball.x != null && spec.ball.y != null) { const w = O ? tXY(spec.ball.x, spec.ball.y) : [spec.ball.x, spec.ball.y]; b.ball = {x:cx(num(w[0],0)), y:cy(num(w[1],0))}; }
  } else if (spec.ball === undefined && F.ball && map.has(F.ball)) b.ball = {holder:F.ball};
  const stepNum = v => v == null ? null : clamp(Math.round(num(v,1)),1,MAX_STEPS);
  if (Array.isArray(spec.zones)) spec.zones.slice(0,14).forEach(z => {
    if (!z) return;
    if (z.shape === "line" && F.holes) { const pts = ptsOf(z.pts, 8); if (pts.length > 1) b.zones.push({shape:"line", pts, x:pts[0][0], y:pts[0][1], label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)}); return; } const w = Math.abs(num(z.w,0)), h = Math.abs(num(z.h, z.shape === "relief" ? z.w : 0)); if (!w || !h) return;
    if (O) {
      /* along the track: a band w metres long and h lanes wide, bent round the curve */
      const s0 = num(z.x,0) - w/2, y0 = num(z.y,1) - h/2, s1 = s0 + w, y1 = y0 + h, n = Math.max(2, Math.ceil(w/2.5)), pts = [];
      for (let i = 0; i <= n; i++) pts.push(tXY(s0 + w*i/n, y0));
      for (let i = n; i >= 0; i--) pts.push(tXY(s0 + w*i/n, y1));
      const at = tXY(s0 + Math.min(w*0.5, 3), y1 + 0.55);
      b.zones.push({shape:"band", pts, x:at[0], y:at[1], w:Math.min(w,500), h:Math.min(h,20), label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)});
      return;
    }
    b.zones.push({shape: z.shape === "ellipse" || (z.shape === "relief" && !F.holes) ? "ellipse" : z.shape === "relief" ? "relief" : "rect", x:num(z.x,0), y:num(z.y,0), w:Math.min(w,500), h:Math.min(h,500),
      label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)});
  });
  if (Array.isArray(spec.notes)) spec.notes.slice(0,10).forEach(n => {
    if (!n || !str(n.text,24)) return;
    const w = O ? tXY(n.x, n.y) : [n.x, n.y];
    b.notes.push({x:cx(num(w[0],0)), y:cy(num(w[1],0)), text:str(n.text,24), step:stepNum(n.step), until:stepNum(n.until)});
  });
  if (Array.isArray(spec.steps)) spec.steps.slice(0,MAX_STEPS).forEach(s => {
    if (!s) return;
    const st = {caption:str(s.caption,140), dur:clamp(num(s.dur,2.2),0.8,6), moves:[], ball:null};
    if (Array.isArray(s.moves)) s.moves.slice(0,30).forEach(m => {
      if (!m || !map.has(String(m.id)) || !Array.isArray(m.path)) return;
      const raw = m.path.slice(0,6).filter(pt => Array.isArray(pt) && pt.length >= 2);
      let path;
      if (O) {
        const id = String(m.id), wp = raw.map(pt => [tS(pt[0]), tY(pt[1])]); if (!wp.length || st.moves.some(q => q.id === id)) return;
        path = tPath(tr.get(id), wp).map(([x,y]) => [cx(x), cy(y)]); tr.set(id, wp[wp.length-1]);
      } else path = raw.map(pt => [cx(num(pt[0],0)), cy(num(pt[1],0))]);
      if (!path.length) return;
      { const delay = clamp(num(m.delay,0),0,0.8); st.moves.push({id:String(m.id), path, kind: KINDS.includes(m.kind) ? m.kind : "route", delay, end:clamp(num(m.end,1), delay + 0.15, 1)}); }
    });
    if (s.ball && typeof s.ball === "object") {
      const at = clamp(num(s.ball.at,0.4),0,0.9), bend = s.ball.bend == null ? null : clamp(num(s.ball.bend,0),-1,1);
      if (s.ball.to != null && map.has(String(s.ball.to))) st.ball = {to:String(s.ball.to), at};
      else if (s.ball.x != null && s.ball.y != null) { const w = O ? tXY(s.ball.x, s.ball.y) : [s.ball.x, s.ball.y]; st.ball = {x:cx(num(w[0],0)), y:cy(num(w[1],0)), at}; }
      if (st.ball && bend != null) st.ball.bend = bend;
    }
    b.steps.push(st);
  });
  if (O) {
    /* the picture: the stretch named in "span", or everyone on the board; kept between 1.3 and 2.2 times as wide as it is tall */
    const pts = [];
    if (Array.isArray(spec.span) && spec.span.length === 2) {
      let a = tS(Math.min(num(spec.span[0],0), num(spec.span[1],0))), c = tS(Math.max(num(spec.span[0],0), num(spec.span[1],0)));
      if (c - a > O.len + 40) c = a + O.len + 40;
      for (let sv = a, d = Math.max(1, (c-a)/90); sv <= c + 0.01; sv += d) [0.1, O.lanes + 0.9].forEach(yv => pts.push(TRACK_XY(O, sv, yv)));
    } else {
      b.players.forEach(p => pts.push([p.x, p.y])); b.steps.forEach(st => st.moves.forEach(m => pts.push(...m.path)));
      b.zones.forEach(z => pts.push(...z.pts));
    }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = Array.isArray(spec.span) ? 1.5 : 5;
    let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    let w = Math.max(x1 - x0, 24), h = Math.max(y1 - y0, 12); const mx = (x0+x1)/2, my = (y0+y1)/2;
    if (w/h < 1.3) w = h*1.3; if (w/h > 2.2) h = w/2.2;
    b.xr = [mx - w/2, mx + w/2]; b.view = [my - h/2, my + h/2];
    b.r = clamp(Math.max(w, h*1.6) * 0.011, 0.6, 2.2); b.lw = b.r * 0.3;
  }
  /* contact, not a pile: a blocker, tackler or runner sent onto another player stops where the two dots touch, so both labels
     stay readable. Others count where they will be when the step ends. */
  {
    const pos = new Map(b.players.map(p => [p.id, [p.x, p.y]])), gap = (b.r || F.r) * 1.9;
    b.steps.forEach(st => {
      const ends = new Map(pos); st.moves.forEach(m => ends.set(m.id, m.path[m.path.length-1]));
      st.moves.forEach(m => {
        const end = m.path[m.path.length-1], prev = m.path.length > 1 ? m.path[m.path.length-2] : pos.get(m.id);
        let hit = null;
        b.players.forEach(q => {
          if (q.id === m.id || q.team === "ref") return;
          const c = ends.get(q.id), d = Math.hypot(end[0]-c[0], end[1]-c[1]);
          if (d < gap && (!hit || d < hit.d)) hit = {c, d};
        });
        if (!hit || !prev) return;
        const sx = prev[0]-end[0], sy = prev[1]-end[1], ss = sx*sx + sy*sy; if (!ss) return;
        const wx = end[0]-hit.c[0], wy = end[1]-hit.c[1], ws = wx*sx + wy*sy, disc = ws*ws - ss*(wx*wx + wy*wy - gap*gap);
        if (disc < 0) return;
        const u = (-ws + Math.sqrt(disc)) / ss;
        if (!(u > 0 && u < 1)) return;
        /* in a pack (a maul, a scrum) stepping back from one player can land on another: keep the change only if it leaves more room */
        const cand = [end[0] + sx*u, end[1] + sy*u];
        const room = pt => Math.min(...b.players.filter(q => q.id !== m.id && q.team !== "ref").map(q => { const c = ends.get(q.id); return Math.hypot(pt[0]-c[0], pt[1]-c[1]); }));
        if (room(cand) > room(end)) { m.path[m.path.length-1] = cand; ends.set(m.id, cand); }
      });
      st.moves.forEach(m => pos.set(m.id, m.path[m.path.length-1]));
    });
  }
  /* a hand-set view can clip a player sitting just past its edge (a safety, a corner): on a phone, where the board is drawn at the view's exact
     shape, that player vanishes. Grow the view to take in anyone near the edge; players further out (the other keeper, a runner heading off) stay out on purpose. */
  if (!F.fixedView && b.view) {
    const R = b.r || F.r; let [lo, hi] = b.view; const span = hi - lo, m = R * 1.6, band = Math.max(R * 4, span * 0.08);
    const ys = b.players.map(p => p.y); b.steps.forEach(st => st.moves.forEach(mv => mv.path.forEach(pt => ys.push(pt[1]))));
    const L0 = lo, H0 = hi;
    ys.filter(y => y > L0 - band && y < H0 + band).forEach(y => { lo = Math.min(lo, y - m); hi = Math.max(hi, y + m); });
    b.view = [Math.max(lo, F.yLim[0]-4), Math.min(hi, F.yLim[1]+4)];
  }
  if (Array.isArray(spec.focus)) b.focus = spec.focus.map(String).filter(id => map.has(id)).slice(0,4);
  if (F.rScale) {   /* golf, cricket: the view may have grown, so size the dots and the width to the final view */
    const span = b.view[1]-b.view[0]; b.r = clamp(span*F.rScale, F.rMin, F.rMax || Infinity);
    const w = Math.min(F.x[1]-F.x[0], span*F.xFit), c = clamp(num(spec.cx,0), F.x[0]+w/2, F.x[1]-w/2); b.xr = [c-w/2, c+w/2];
  }
  return b;
}
const ptsOf = (v, max) => Array.isArray(v) ? v.slice(0,max).filter(p => Array.isArray(p) && p.length >= 2).map(p => [num(p[0],0), num(p[1],0)]) : [];
/* golf: a hole is a preset shape with any part replaced */
function normHole(h, F){
  if (typeof h === "string") h = {preset:h};
  h = h && typeof h === "object" ? h : {};
  const P0 = F.holes[h.preset] || F.holes.par4, pick = k => h[k] !== undefined ? h[k] : P0[k];
  const ell = (o, color) => o && typeof o === "object" ? (Array.isArray(o.pts) ? {pts:ptsOf(o.pts,24), color} : {x:num(o.x,0), y:num(o.y,0), w:Math.abs(num(o.w,10)), h:Math.abs(num(o.h,10)), color}) : null;
  const list = (v, max) => Array.isArray(v) ? v.slice(0,max) : [];
  const pin = pick("pin"), tee = pick("tee"), g = pick("green");
  return {
    par: clamp(Math.round(num(pick("par"),4)),3,6),
    tee: Array.isArray(tee) ? [num(tee[0],0), num(tee[1],0)] : null,
    fairway: list(pick("fairway"),4).map(f => f && {path:ptsOf(f.path,8), w:clamp(num(f.w,32),4,90)}).filter(f => f && f.path.length),
    green: g && typeof g === "object" ? {x:num(g.x,0), y:num(g.y,0), w:clamp(num(g.w,28),4,60), h:clamp(num(g.h,30),4,60)} : null,
    pin: Array.isArray(pin) ? [num(pin[0],0), num(pin[1],0)] : null,
    bunkers: list(pick("bunkers"),10).map(o => ell(o)).filter(Boolean),
    water: list(pick("water"),6).map(o => ell(o, o && o.color === "yellow" ? "yellow" : "red")).filter(Boolean),
    ob: list(pick("ob"),4).map(o => o && {pts:ptsOf(o.line,8)}).filter(o => o && o.pts.length > 1),
    trees: list(pick("trees"),12).filter(t => Array.isArray(t) && t.length >= 3).map(t => [num(t[0],0), num(t[1],0), num(t[2],0)]),
    path: ptsOf(pick("path"), 10),
    stands: list(pick("stands"),4).map(o => ell(o)).filter(Boolean)
  };
}

