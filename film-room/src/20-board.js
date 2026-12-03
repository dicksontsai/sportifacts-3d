/* ================= Board normalization ================= */
function buildBoard(spec, sportKey){
  spec = spec && typeof spec === "object" ? spec : {};
  const F = FIELDS[sportKey];
  const b = { visual:"field", sport:sportKey, title:str(spec.title,60) || "Diagram", players:[], zones:[], notes:[], steps:[], focus:[],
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
  const cx = x => clamp(x, F.x[0]+0.6*F.r, F.x[1]-0.6*F.r), cy = y => clamp(y, F.yLim[0], F.yLim[1]);
  map.forEach(p => { p.x = cx(p.x); p.y = cy(p.y); });
  b.players = [...map.values()];
  if (sportKey === "football") { b.los = clamp(Math.round(num(spec.los,35)), 1, 99); b.ltg = clamp(num(spec.ltg,10), 0, 99); }
  if (Array.isArray(spec.view) && spec.view.length === 2 && !F.fixedView) {
    let lo = num(spec.view[0], F.view[0]), hi = num(spec.view[1], F.view[1]);
    if (hi < lo) [lo,hi] = [hi,lo];
    if (hi - lo < F.minView) { const m = (lo+hi)/2; lo = m - F.minView/2; hi = m + F.minView/2; }
    b.view = [Math.max(lo, F.yLim[0]-4), Math.min(hi, F.yLim[1]+4)];
  }
  if (F.xFit) { const w = Math.min(F.x[1]-F.x[0], (b.view[1]-b.view[0])*F.xFit); b.xr = [-w/2, w/2]; }
  if (spec.ball && typeof spec.ball === "object") {
    if (spec.ball.holder != null && map.has(String(spec.ball.holder))) b.ball = {holder:String(spec.ball.holder)};
    else if (spec.ball.x != null && spec.ball.y != null) { const w = O ? tXY(spec.ball.x, spec.ball.y) : [spec.ball.x, spec.ball.y]; b.ball = {x:cx(num(w[0],0)), y:cy(num(w[1],0))}; }
  } else if (spec.ball === undefined && F.ball && map.has(F.ball)) b.ball = {holder:F.ball};
  const stepNum = v => v == null ? null : clamp(Math.round(num(v,1)),1,9);
  if (Array.isArray(spec.zones)) spec.zones.slice(0,14).forEach(z => {
    if (!z) return; const w = Math.abs(num(z.w,0)), h = Math.abs(num(z.h,0)); if (!w || !h) return;
    if (O) {
      /* along the track: a band w metres long and h lanes wide, bent round the curve */
      const s0 = num(z.x,0) - w/2, y0 = num(z.y,1) - h/2, s1 = s0 + w, y1 = y0 + h, n = Math.max(2, Math.ceil(w/2.5)), pts = [];
      for (let i = 0; i <= n; i++) pts.push(tXY(s0 + w*i/n, y0));
      for (let i = n; i >= 0; i--) pts.push(tXY(s0 + w*i/n, y1));
      const at = tXY(s0 + Math.min(w*0.5, 3), y1 + 0.55);
      b.zones.push({shape:"band", pts, x:at[0], y:at[1], w:Math.min(w,500), h:Math.min(h,20), label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)});
      return;
    }
    b.zones.push({shape: z.shape === "ellipse" ? "ellipse" : "rect", x:num(z.x,0), y:num(z.y,0), w:Math.min(w,500), h:Math.min(h,500),
      label:str(z.label,22), team: z.team === "a" ? "a" : "b", step:stepNum(z.step), until:stepNum(z.until)});
  });
  if (Array.isArray(spec.notes)) spec.notes.slice(0,10).forEach(n => {
    if (!n || !str(n.text,24)) return;
    const w = O ? tXY(n.x, n.y) : [n.x, n.y];
    b.notes.push({x:cx(num(w[0],0)), y:cy(num(w[1],0)), text:str(n.text,24), step:stepNum(n.step), until:stepNum(n.until)});
  });
  if (Array.isArray(spec.steps)) spec.steps.slice(0,6).forEach(s => {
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
      st.moves.push({id:String(m.id), path, kind: KINDS.includes(m.kind) ? m.kind : "route", delay:clamp(num(m.delay,0),0,0.8)});
    });
    if (s.ball && typeof s.ball === "object") {
      const at = clamp(num(s.ball.at,0.4),0,0.9);
      if (s.ball.to != null && map.has(String(s.ball.to))) st.ball = {to:String(s.ball.to), at};
      else if (s.ball.x != null && s.ball.y != null) { const w = O ? tXY(s.ball.x, s.ball.y) : [s.ball.x, s.ball.y]; st.ball = {x:cx(num(w[0],0)), y:cy(num(w[1],0)), at}; }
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
    let [lo, hi] = b.view; const span = hi - lo, m = F.r * 1.6, band = Math.max(F.r * 4, span * 0.08);
    const ys = b.players.map(p => p.y); b.steps.forEach(st => st.moves.forEach(mv => mv.path.forEach(pt => ys.push(pt[1]))));
    const L0 = lo, H0 = hi;
    ys.filter(y => y > L0 - band && y < H0 + band).forEach(y => { lo = Math.min(lo, y - m); hi = Math.max(hi, y + m); });
    b.view = [Math.max(lo, F.yLim[0]-4), Math.min(hi, F.yLim[1]+4)];
  }
  if (Array.isArray(spec.focus)) b.focus = spec.focus.map(String).filter(id => map.has(id)).slice(0,4);
  return b;
}

