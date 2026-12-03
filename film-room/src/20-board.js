/* ================= Board normalization ================= */
function buildBoard(spec, sportKey){
  spec = spec && typeof spec === "object" ? spec : {};
  const F = fieldFor(sportKey, spec);
  const b = { visual:"field", sport:sportKey, field:F, title:str(spec.title,60) || "Diagram", players:[], zones:[], notes:[], steps:[], focus:[],
    view:F.view.slice(), xr:F.x.slice(), los:35, ltg:10, ball:null, spec };
  const map = new Map();
  const put = (p, team) => { if (map.size >= 40) return; map.set(p.id, {id:p.id, label:p.label, team, x:p.x, y:p.y}); };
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
    } else if (p.x != null && p.y != null) {
      put({id, label:(typeof p.label === "string" && p.label.trim() ? p.label.trim() : id).slice(0,4), x:num(p.x,0), y:num(p.y,0)}, ["a","b","ref"].includes(p.team) ? p.team : "a");
    }
  });
  if (Array.isArray(spec.remove)) spec.remove.forEach(id => map.delete(String(id)));
  const cx = x => clamp(x, F.x[0]+0.6*F.r, F.x[1]-0.6*F.r), cy = y => clamp(y, F.yLim[0], F.yLim[1]);
  map.forEach(p => { p.x = cx(p.x); p.y = cy(p.y); });
  b.players = [...map.values()];
  if (sportKey === "football") { b.los = clamp(Math.round(num(spec.los,35)), 1, 99); b.ltg = clamp(num(spec.ltg,10), 0, 99); }
  if (F.pool) {
    /* swimming: the pool comes from the board, or from the level being viewed */
    const lv = typeof state !== "undefined" && state ? state.level : "";
    const key = POOLS[spec.pool] ? spec.pool : lv === "High school" ? "25y6" : lv === "College" ? "25y8" : "50m", P0 = POOLS[key];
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
  if (F.xFit) { const w = Math.min(F.x[1]-F.x[0], (b.view[1]-b.view[0])*F.xFit); b.xr = [-w/2, w/2]; }
  if (spec.ball && typeof spec.ball === "object") {
    if (spec.ball.holder != null && map.has(String(spec.ball.holder))) b.ball = {holder:String(spec.ball.holder)};
    else if (spec.ball.x != null && spec.ball.y != null) b.ball = {x:cx(num(spec.ball.x,0)), y:cy(num(spec.ball.y,0))};
  } else if (spec.ball === undefined && F.ball && map.has(F.ball)) b.ball = {holder:F.ball};
  const stepNum = v => v == null ? null : clamp(Math.round(num(v,1)),1,9);
  if (Array.isArray(spec.zones)) spec.zones.slice(0,14).forEach(z => {
    if (!z) return; const w = Math.abs(num(z.w,0)), h = Math.abs(num(z.h,0)); if (!w || !h) return;
    b.zones.push({shape: z.shape === "ellipse" ? "ellipse" : "rect", x:num(z.x,0), y:num(z.y,0), w:Math.min(w,500), h:Math.min(h,500),
      label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)});
  });
  if (Array.isArray(spec.notes)) spec.notes.slice(0,10).forEach(n => {
    if (!n || !str(n.text,24)) return;
    b.notes.push({x:cx(num(n.x,0)), y:cy(num(n.y,0)), text:str(n.text,24), step:stepNum(n.step), until:stepNum(n.until)});
  });
  if (Array.isArray(spec.steps)) spec.steps.slice(0,6).forEach(s => {
    if (!s) return;
    const st = {caption:str(s.caption,140), dur:clamp(num(s.dur,2.2),0.8,6), moves:[], ball:null};
    if (Array.isArray(s.moves)) s.moves.slice(0,30).forEach(m => {
      if (!m || !map.has(String(m.id)) || !Array.isArray(m.path)) return;
      const path = m.path.slice(0,6).filter(pt => Array.isArray(pt) && pt.length >= 2).map(pt => [cx(num(pt[0],0)), cy(num(pt[1],0))]);
      if (!path.length) return;
      st.moves.push({id:String(m.id), path, kind: KINDS.includes(m.kind) ? m.kind : "route", delay:clamp(num(m.delay,0),0,0.8)});
    });
    if (s.ball && typeof s.ball === "object") {
      const at = clamp(num(s.ball.at,0.4),0,0.9);
      if (s.ball.to != null && map.has(String(s.ball.to))) st.ball = {to:String(s.ball.to), at};
      else if (s.ball.x != null && s.ball.y != null) st.ball = {x:cx(num(s.ball.x,0)), y:cy(num(s.ball.y,0)), at};
    }
    b.steps.push(st);
  });
  /* contact, not a pile: a blocker, tackler or runner sent onto another player stops where the two dots touch, so both labels
     stay readable. Others count where they will be when the step ends. */
  {
    const pos = new Map(b.players.map(p => [p.id, [p.x, p.y]])), gap = F.r * 1.9;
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
    let [lo, hi] = b.view; const span = hi - lo, m = F.r * 1.6, band = Math.max(F.r * 4, span * 0.08);
    const ys = b.players.map(p => p.y); b.steps.forEach(st => st.moves.forEach(mv => mv.path.forEach(pt => ys.push(pt[1]))));
    const L0 = lo, H0 = hi;
    ys.filter(y => y > L0 - band && y < H0 + band).forEach(y => { lo = Math.min(lo, y - m); hi = Math.max(hi, y + m); });
    b.view = [Math.max(lo, F.yLim[0]-4), Math.min(hi, F.yLim[1]+4)];
  }
  if (Array.isArray(spec.focus)) b.focus = spec.focus.map(String).filter(id => map.has(id)).slice(0,4);
  return b;
}

