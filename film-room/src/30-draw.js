/* ================= Field drawing ================= */
let F = FIELDS.football, B = null, VIEW = null;
/* golf turns the board a quarter turn: the hole runs left to right (tee on the left), the golfer's left at the top */
function T(x,y){ return F.rot ? [y-VIEW[0], x-B.xr[0]] : [x, F.flip ? VIEW[1]-y : y-VIEW[0]]; }
function line(g, x1,y1,x2,y2, attrs){ const [a,b2]=T(x1,y1), [c,d]=T(x2,y2); return el("line",{x1:a,y1:b2,x2:c,y2:d,...attrs},g); }
function rectW(g, x1,y1,x2,y2, attrs){ const [a,b2]=T(x1,y1), [c,d]=T(x2,y2); return el("rect",{x:Math.min(a,c),y:Math.min(b2,d),width:Math.abs(c-a),height:Math.abs(d-b2),...attrs},g); }
function circ(g, x,y,r,attrs){ const [sx,sy]=T(x,y); return el("circle",{cx:sx,cy:sy,r,...attrs},g); }
function pathW(g, pts, attrs){ return el("path",{d:pts.map((p,i)=>{const [x,y]=T(p[0],p[1]); return (i?"L":"M")+r2(x)+","+r2(y);}).join(" "),...attrs},g); }
// arc around a world-space center from angle a0 to a1 (degrees, math convention: 0 = +x, 90 = +y)
function arcW(g, cx0, cy0, r, a0, a1, attrs){
  const pts = []; const n = Math.max(8, Math.ceil(Math.abs(a1-a0)/6));
  for (let i=0;i<=n;i++){ const a = (a0 + (a1-a0)*i/n)*Math.PI/180; pts.push([cx0 + r*Math.cos(a), cy0 + r*Math.sin(a)]); }
  return pathW(g, pts, attrs);
}

/* inbounds lines (hash marks), yards from the left sideline: high school splits the field in thirds (53 ft 4 in from each sideline), college is 60 ft in, the pro game 70 ft 9 in */
const HASH = {hs:[[17.45,18.1],[35.23,35.88]], college:[[19.67,20.33],[33,33.66]], pro:[[23.25,23.9],[29.43,30.08]]};
function drawFootball(g, b){
  const [y0,y1] = b.view, los = b.los;
  rectW(g, F.x[0], y0-2, F.x[1], y1+2, {fill:"#234B2C"});
  const aLo = Math.floor((los+y0)/5)*5 - 5, aHi = Math.ceil((los+y1)/5)*5 + 5;
  for (let a = aLo; a < aHi; a += 5) {
    if (a < -10 || a >= 110) continue;
    const ez = a < 0 || a >= 100;
    rectW(g, 0, a-los, 53.33, a+5-los, {fill: ez ? "#1F5733" : ((Math.floor(a/5) % 2 === 0) ? "#2F6B3C" : "#2B6337")});
  }
  const W = {stroke:"#FFFFFF", "stroke-opacity":0.88};
  line(g, 0, y0-2, 0, y1+2, {...W, "stroke-width":0.3}); line(g, 53.33, y0-2, 53.33, y1+2, {...W, "stroke-width":0.3});
  for (let a = Math.max(0, Math.ceil(los+y0)); a <= Math.min(100, Math.floor(los+y1)); a++) {
    const y = a - los;
    if (a % 5 === 0) line(g, 0, y, 53.33, y, {...W, "stroke-width": a % 50 === 0 || a === 0 || a === 100 ? 0.3 : 0.14});
    else [[0.25,0.95],[52.38,53.08],...HASH[b.lines]].forEach(([p,q]) => line(g, p, y, q, y, {...W, "stroke-width":0.12, "stroke-opacity":0.7}));
    if (a % 10 === 0 && a > 0 && a < 100) {
      const n = a <= 50 ? a : 100 - a;
      [[9.6,90],[43.73,-90]].forEach(([x,rot]) => {
        const [sx,sy] = T(x, y);
        const t = el("text",{x:sx,y:sy,"font-size":2.2,fill:"#FFFFFF","fill-opacity":0.72,"text-anchor":"middle","dominant-baseline":"central",transform:`rotate(${rot} ${sx} ${sy})`,"font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600},g);
        t.textContent = String(n);
        if (n !== 50) { const dir = a < 50 ? -1 : 1; const ax = x + (rot === 90 ? -1.55 : 1.55);
          const [px,py] = T(ax, y + dir*1.4), [qx,qy] = T(ax-0.35, y + dir*0.9), [rx,ry] = T(ax+0.35, y + dir*0.9);
          el("polygon",{points:`${px},${py} ${qx},${qy} ${rx},${ry}`,fill:"#FFFFFF","fill-opacity":0.6},g); }
      });
    }
  }
  if (los > 0 && los < 100) line(g, 0, 0, 53.33, 0, {stroke:"#5AA9FF","stroke-width":0.26});
  if (b.ltg > 0 && los + b.ltg <= 100) line(g, 0, b.ltg, 53.33, b.ltg, {stroke:"#F5D34A","stroke-width":0.26});
}
function drawSoccer(g, b){
  const [y0,y1] = b.view, P = F.pitch, k = P.w/68, cx = P.w/2, band = P.l/12.7;
  rectW(g, F.x[0], y0-2, F.x[1], y1+2, {fill:"#22502D"});
  for (let i = 0; i < 14; i++) { const a = -3.5*k + i*band; rectW(g, -2.5*k, a, P.w+2.5*k, Math.min(a+band, P.l+3.5*k), {fill: i % 2 ? "#2C6A3B" : "#2F7040"}); }
  const L = {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.85, "stroke-width":0.2*k};
  rectW(g, 0, 0, P.w, P.l, L); line(g, 0, P.l/2, P.w, P.l/2, L);
  circ(g, cx, P.l/2, P.circle, L); circ(g, cx, P.l/2, 0.3*k, {fill:"#FFFFFF"});
  [[0,1],[P.l,-1]].forEach(([gl,d]) => {
    rectW(g, cx-P.pa[0]/2, gl, cx+P.pa[0]/2, gl+d*P.pa[1], L); rectW(g, cx-P.ga[0]/2, gl, cx+P.ga[0]/2, gl+d*P.ga[1], L);
    rectW(g, cx-P.goal/2, gl, cx+P.goal/2, gl-d*1.6*k, {...L, "stroke-width":0.3*k, fill:"rgba(255,255,255,.12)"});
    circ(g, cx, gl+d*P.mark, 0.3*k, {fill:"#FFFFFF"});
    if (P.arc) { const ang = Math.acos((P.pa[1]-P.mark)/P.arc)*180/Math.PI;
      if (d === 1) arcW(g, cx, P.mark, P.arc, 90-ang, 90+ang, L); else arcW(g, cx, P.l-P.mark, P.arc, -90-ang, -90+ang, L); }
  });
  /* build-out lines: where the other team waits while the keeper plays out */
  if (P.buildOut) P.buildOut.forEach(y => line(g, 0, y, P.w, y, {stroke:"#FFFFFF", "stroke-opacity":0.75, "stroke-width":0.2*k, "stroke-dasharray":`${1.2*k} ${0.9*k}`}));
}
/* Court lines by level: high school has a 12 ft lane, a 19 ft 9 in arc and no restricted arc; college a 12 ft lane, a 22 ft 1 3/4 in arc
   (21 ft 7 7/8 in in the corners) and a 4 ft restricted arc; the pro game a 16 ft lane, a 23 ft 9 in arc (22 ft in the corners) and a 4 ft restricted arc. */
const COURT = {hs:{lane:6, arc:19.75, corner:19.75, ra:0}, college:{lane:6, arc:22.146, corner:21.66, ra:4}, pro:{lane:8, arc:23.75, corner:22, ra:4}};
function drawBasketball(g, b){
  const C = COURT[b.lines] || COURT.pro, end = b.full ? 94 : 47;
  rectW(g, F.x[0], -3, F.x[1], end+3, {fill:"#7B5230"});
  rectW(g, -25, 0, 25, end, {fill:"#DDAE74"});
  for (let x = -24; x < 25; x += 2.4) line(g, x, 0, x, end, {stroke:"#9A6A3A","stroke-opacity":0.16,"stroke-width":0.08});
  const L = {fill:"none", stroke:"#16233D", "stroke-opacity":0.9, "stroke-width":0.17};
  const W = {fill:"none", stroke:"#F5F2E7", "stroke-opacity":0.9, "stroke-width":0.17};
  /* one end of the court; the far end is the same picture turned around */
  const half = far => {
    const Y = y => far ? 94 - y : y, A = (a0, a1) => far ? [-a0, -a1] : [a0, a1];
    rectW(g, -C.lane, Y(0), C.lane, Y(19), {fill:"#1E5C50"}); rectW(g, -C.lane, Y(0), C.lane, Y(19), W);
    arcW(g, 0, Y(19), 6, ...A(0,180), L); arcW(g, 0, Y(19), 6, ...A(180,360), {...W,"stroke-dasharray":"1 0.8"});
    const dy = Math.sqrt(Math.max(0, C.arc*C.arc - C.corner*C.corner)), a3 = Math.atan2(dy, C.corner)*180/Math.PI;
    line(g, -C.corner, Y(0), -C.corner, Y(5.25+dy), L); line(g, C.corner, Y(0), C.corner, Y(5.25+dy), L);
    arcW(g, 0, Y(5.25), C.arc, ...A(a3, 180-a3), L);
    if (C.ra) arcW(g, 0, Y(5.25), C.ra, ...A(0,180), W);
    /* lane spaces for free throws: the block, then three hashes up each side */
    [-1, 1].forEach(sd => {
      rectW(g, sd*C.lane, Y(7), sd*(C.lane+0.7), Y(8), {fill:"#F5F2E7","fill-opacity":0.9});
      [11, 14, 17].forEach(y => line(g, sd*C.lane, Y(y), sd*(C.lane+0.7), Y(y), W));
    });
    line(g, -3, Y(4), 3, Y(4), {stroke:"#F5F2E7","stroke-width":0.35});
    circ(g, 0, Y(5.25), 0.75, {fill:"none",stroke:"#E8590C","stroke-width":0.22});
  };
  rectW(g, -25, 0, 25, end, L);
  half(false);
  line(g, -25, 47, 25, 47, L);
  if (b.full) { arcW(g, 0, 47, 6, 0, 360, L); half(true); } else arcW(g, 0, 47, 6, 180, 360, L);
}
function drawBaseball(g, b){
  const [y0,y1] = b.view, k = (F.base || 90)/90, rub = F.rubber || 60.5, [fr, fb] = F.fence || [330, 70];
  rectW(g, F.x[0], y0-10, F.x[1], y1+10, {fill:"#234B2C"});
  // outfield fan inside the fence
  const fence = []; for (let i=0;i<=40;i++){ const a = (45 + 90*i/40)*Math.PI/180; const rr = fr + fb*Math.sin((i/40)*Math.PI); fence.push([rr*Math.cos(a), rr*Math.sin(a)]); }
  pathW(g, [[0,0], ...fence, [0,0]], {fill:"#2F6B3C"});
  pathW(g, fence, {fill:"none", stroke:"#8A6A45", "stroke-width":10*k, "stroke-opacity":0.85});
  pathW(g, fence, {fill:"none", stroke:"#1B3A22", "stroke-width":2.2*k});
  circ(g, 0, 60.5*k, 95*k, {fill:"#B98A5A"});
  // infield grass diamond
  pathW(g, [[0,8*k],[57*k,63.6*k],[0,119*k],[-57*k,63.6*k],[0,8*k]], {fill:"#2F6B3C"});
  circ(g, 0, rub, 9*k, {fill:"#B98A5A"}); circ(g, 0, 0, 13*k, {fill:"#B98A5A"});
  const L = {stroke:"#FFFFFF","stroke-width":1.1*k,"stroke-opacity":0.9,fill:"none"}, fl = fr/Math.SQRT2;
  pathW(g, [[0,0],[-fl,fl]], L); pathW(g, [[0,0],[fl,fl]], L);
  rectW(g, -0.6*k, rub-0.5*k, 0.6*k, rub+0.5*k, {fill:"#FFFFFF"});
  const bs = 1.6*k;
  [[63.6,63.6],[0,127.3],[-63.6,63.6]].forEach(([x,y]) => { const [sx,sy] = T(x*k,y*k); el("rect",{x:sx-bs,y:sy-bs,width:2*bs,height:2*bs,fill:"#FFFFFF",transform:`rotate(45 ${sx} ${sy})`},g); });
  pathW(g, [[-0.7,0],[0.7,0],[0.7,1],[0,1.7],[-0.7,1],[-0.7,0]].map(([x,y])=>[x*1.2*k,(y*1.2-1)*k]), {fill:"#FFFFFF"});
  rectW(g, -6.5*k, -3*k, -2*k, 3*k, L); rectW(g, 2*k, -3*k, 6.5*k, 3*k, L);
}
function drawHockey(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-5, F.x[1], y1+5, {fill:"#2A3440"});
  const R = 28;
  el("path",{d: (() => { const [ax,ay]=T(0,R),[bx,by]=T(0,200-R),[cx2,cy2]=T(R,200),[dx,dy]=T(85-R,200),[ex,ey]=T(85,200-R),[fx,fy]=T(85,R),[gx,gy]=T(85-R,0),[hx,hy]=T(R,0);
    const sw = F.flip ? 1 : 0; return `M${ax},${ay} L${bx},${by} A${R} ${R} 0 0 ${sw} ${cx2},${cy2} L${dx},${dy} A${R} ${R} 0 0 ${sw} ${ex},${ey} L${fx},${fy} A${R} ${R} 0 0 ${sw} ${gx},${gy} L${hx},${hy} A${R} ${R} 0 0 ${sw} ${ax},${ay} Z`; })(),
    fill:"#EEF4F7", stroke:"#C9D6DE", "stroke-width":1.2}, g);
  const red = {stroke:"#C8312B"}, blue = {stroke:"#2D5DA8"};
  line(g, 3, 11, 82, 11, {...red,"stroke-width":0.35}); line(g, 3, 189, 82, 189, {...red,"stroke-width":0.35});
  line(g, 0, 75, 85, 75, {...blue,"stroke-width":1}); line(g, 0, 125, 85, 125, {...blue,"stroke-width":1});
  line(g, 0, 100, 85, 100, {...red,"stroke-width":1, "stroke-dasharray":"2 1"});
  const C = {fill:"none","stroke-width":0.3,...red};
  circ(g,42.5,100,15,{...C,...blue}); circ(g,42.5,100,0.6,{fill:"#2D5DA8"});
  [[20.5,31],[64.5,31],[20.5,169],[64.5,169]].forEach(([x,y]) => { circ(g,x,y,15,C); circ(g,x,y,1,{fill:"#C8312B"}); });
  [[20.5,80],[64.5,80],[20.5,120],[64.5,120]].forEach(([x,y]) => circ(g,x,y,1,{fill:"#C8312B"}));
  arcW(g,42.5,11,6,0,180,{fill:"rgba(70,130,200,.25)",stroke:"#C8312B","stroke-width":0.3});
  arcW(g,42.5,189,6,180,360,{fill:"rgba(70,130,200,.25)",stroke:"#C8312B","stroke-width":0.3});
  rectW(g, 39.5, 11, 45.5, 7.6, {fill:"none",stroke:"#C8312B","stroke-width":0.5}); rectW(g, 39.5, 189, 45.5, 192.4, {fill:"none",stroke:"#C8312B","stroke-width":0.5});
  /* the goalie's trapezoid behind each net, where the level has one: 28 ft wide at the end boards, and at the goal line
     22 ft in the pro game (8 ft outside each post) or 18 ft in the college game (6 ft outside each post) */
  const tz = {pro:11, college:9}[b.lines];
  if (tz) [[11,0],[189,200]].forEach(([gl,end]) => [-1,1].forEach(sd => line(g, 42.5+sd*tz, gl, 42.5+sd*14, end, {...red,"stroke-width":0.3})));
}
function drawVolleyball(g){
  rectW(g, F.x[0], -3.5, F.x[1], 21.5, {fill:"#D9733E"});
  rectW(g, 0, 0, 9, 18, {fill:"#2C6CA8"});
  rectW(g, 0, 6, 9, 12, {fill:"#2A64A0"});
  const L = {fill:"none",stroke:"#FFFFFF","stroke-width":0.05};
  rectW(g, 0, 0, 9, 18, L); line(g,0,6,9,6,L); line(g,0,12,9,12,L);
  line(g,-1.2,9,10.2,9,{stroke:"#121A22","stroke-width":0.16}); line(g,-1.2,9,10.2,9,{stroke:"#FFFFFF","stroke-width":0.04,"stroke-dasharray":"0.1 0.1"});
  circ(g,-1.2,9,0.12,{fill:"#121A22"}); circ(g,10.2,9,0.12,{fill:"#121A22"});
}
function drawTennis(g){
  rectW(g, F.x[0], -6.5, F.x[1], 30.5, {fill:"#4C8F5A"});
  rectW(g, -3.2, -5.5, 14.17, 29.27, {fill:"#3A6EA5"});
  const L = {fill:"none",stroke:"#FFFFFF","stroke-width":0.06};
  rectW(g, 0, 0, 10.97, 23.77, L);
  line(g,1.37,0,1.37,23.77,L); line(g,9.6,0,9.6,23.77,L);
  line(g,1.37,5.485,9.6,5.485,L); line(g,1.37,18.285,9.6,18.285,L);
  line(g,5.485,5.485,5.485,18.285,L);
  line(g,5.485,0,5.485,0.2,L); line(g,5.485,23.77,5.485,23.57,L);
  line(g,-0.9,11.885,11.87,11.885,{stroke:"#10161C","stroke-width":0.12}); line(g,-0.9,11.885,11.87,11.885,{stroke:"#FFFFFF","stroke-width":0.03});
}
function drawRugby(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-3, F.x[1], y1+3, {fill:"#22502D"});
  for (let i=0;i<12;i++){ const a = -10 + i*10; rectW(g, -2, a, 72, a+10, {fill: i%2 ? "#2C6A3B" : "#2F7040"}); }
  const L = {fill:"none",stroke:"#FFFFFF","stroke-opacity":0.85,"stroke-width":0.22};
  const D = {...L,"stroke-dasharray":"1.2 1.2"};
  rectW(g, 0, -10, 70, 110, L);
  [0,100].forEach(y => line(g,0,y,70,y,{...L,"stroke-width":0.35}));
  [22,78].forEach(y => line(g,0,y,70,y,L)); line(g,0,50,70,50,L);
  [40,60,5,95].forEach(y => line(g,0,y,70,y,D));
  [5,15,55,65].forEach(x => line(g,x,0,x,100,{...L,"stroke-opacity":0.35,"stroke-dasharray":"0.8 4"}));
  [0,100].forEach(y => { line(g,32.2,y,37.8,y,{stroke:"#F5F2E7","stroke-width":0.5}); circ(g,32.2,y,0.5,{fill:"#F5F2E7"}); circ(g,37.8,y,0.5,{fill:"#F5F2E7"}); });
}
function drawPool(g, b){
  const P0 = POOLS[b.pool] || POOLS["50m"], L = P0.len, n = P0.lanes.length, W = n * LANE_W;
  const [y0,y1] = b.view, [xa,xb] = b.xr || F.x;
  rectW(g, xa-3, y0-3, xb+3, y1+3, {fill:"#2B3A44"});
  for (let x = Math.floor(xa-3); x < xb+3; x += 1) line(g, x, y0-3, x, y1+3, {stroke:"#FFFFFF","stroke-opacity":0.035,"stroke-width":0.05});
  rectW(g, 0, 0, L, W, {fill:"#1D78AA"});
  P0.lanes.forEach((ln, k) => {
    const yc = (k + 0.5) * LANE_W;
    rectW(g, 0, yc - LANE_W/2, L, yc + LANE_W/2, {fill: k % 2 ? "#1F7DB0" : "#1B73A4"});
    line(g, 2, yc, L-2, yc, {stroke:"#0D2F45","stroke-width":0.3,"stroke-opacity":0.8});
    [2, L-2].forEach(x => line(g, x, yc-0.5, x, yc+0.5, {stroke:"#0D2F45","stroke-width":0.3,"stroke-opacity":0.8}));
    rectW(g, -0.95, yc-0.75, 0, yc+0.75, {fill:"#D7DEE2", stroke:"#8B979E", "stroke-width":0.06});
    [[-3.3, ln], [L+2.3, ln]].forEach(([x]) => { const [sx,sy] = T(x, yc); const t = el("text",{x:sx,y:sy,"font-size":1.15,fill:"#E6EEF2","fill-opacity":0.8,"text-anchor":"middle","dominant-baseline":"central","font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600},g); t.textContent = String(ln); });
  });
  for (let k = 1; k < n; k++) {
    const y = k * LANE_W;
    line(g, 0, y, L, y, {stroke:"#E8F1F5","stroke-width":0.2,"stroke-dasharray":"0.35 0.25","stroke-opacity":0.85});
    line(g, 0, y, 5, y, {stroke:"#D9443A","stroke-width":0.24}); line(g, L-5, y, L, y, {stroke:"#D9443A","stroke-width":0.24});
    [P0.mark15, L - P0.mark15].forEach(x => line(g, x-0.35, y, x+0.35, y, {stroke:"#F2C230","stroke-width":0.3}));
  }
  const label = (x, y, text) => { const [sx,sy] = T(x, y); const t = el("text",{x:sx,y:sy,"font-size":0.85,fill:"#C9D6DD","fill-opacity":0.85,"text-anchor":"middle","dominant-baseline":"central","font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600,"letter-spacing":0.04},g); t.textContent = text; };
  [P0.mark15, L - P0.mark15].forEach(x => { line(g, x, -0.15, x, W+0.15, {stroke:"#F2C230","stroke-width":0.08,"stroke-opacity":0.55,"stroke-dasharray":"0.5 0.5"}); label(x, W+1.0, "15 M"); });
  [5, L-5].forEach(x => { line(g, x, -0.9, x, W+1.5, {stroke:"#F7E9A8","stroke-width":0.1,"stroke-dasharray":"0.12 0.38","stroke-linecap":"round","stroke-opacity":0.9}); label(x, W+1.9, "FLAGS"); });
  rectW(g, 0, 0, L, W, {fill:"none", stroke:"#E3ECF0", "stroke-width":0.22});
  line(g, 0.12, 0, 0.12, W, {stroke:"#1A1F24","stroke-width":0.24,"stroke-opacity":0.7}); line(g, L-0.12, 0, L-0.12, W, {stroke:"#1A1F24","stroke-width":0.24,"stroke-opacity":0.7});
  label(L/2, -1.5, P0.unit === "yards" ? `${L} YARDS` : `${L} METERS`);
}
function drawGolf(g, b){
  const h = b.hole, [y0,y1] = b.view, [x0,x1] = b.xr, R = b.r || F.r, pad = (y1-y0)*0.1;
  rectW(g, x0-pad, y0-pad, x1+pad, y1+pad, {fill:"#24502C"});
  /* mown first cut and trees first, then the fairway, hazards, green and flag on top */
  const round = {fill:"none", "stroke-linecap":"round", "stroke-linejoin":"round"};
  /* a row of trees: crowns of uneven size and spacing (a fixed pattern, so a board looks the same every time) */
  h.trees.forEach(([x, ya, yb]) => { const out = x < 0 ? -1 : 1; for (let y = Math.min(ya,yb), k = 0; y <= Math.max(ya,yb); k++) {
    const j = Math.sin(k*12.9898 + x*0.7)*43758.5453, u = j - Math.floor(j), rr = 6 + u*3.5;
    circ(g, x + out*(u*9 - 2), y, rr, {fill: k % 3 ? "#183A20" : "#1C4325"}); if (k % 2) circ(g, x + out*(10 + u*6), y + 5, rr*0.9, {fill:"#163620"}); y += 9 + u*8; } });
  h.fairway.forEach(f => pathW(g, f.path, {...round, stroke:"#2F6A39", "stroke-width":f.w + 8}));
  h.fairway.forEach(f => pathW(g, f.path, {...round, stroke:"#3F8A4A", "stroke-width":f.w}));
  if (h.path.length > 1) pathW(g, h.path, {...round, stroke:"#9A9888", "stroke-opacity":0.75, "stroke-width":2.2});
  if (h.tee) rectW(g, h.tee[0]-5, h.tee[1]-9, h.tee[0]+5, h.tee[1]+2, {fill:"#4C9A57", stroke:"#2F6A39", "stroke-width":0.6});
  const shape = (o, attrs) => o.pts ? pathW(g, [...o.pts, o.pts[0]], attrs) : el("ellipse", {cx:T(o.x,o.y)[0], cy:T(o.x,o.y)[1], rx:o.h/2, ry:o.w/2, ...attrs}, g);
  h.water.forEach(o => {
    shape(o, {fill:"#2B6FA3", stroke: o.color === "yellow" ? "#F2D23C" : "#E0403A", "stroke-width":Math.max(0.12, R*0.32), "stroke-linejoin":"round"});
  });
  h.bunkers.forEach(o => shape(o, {fill:"#D8C38B", stroke:"#B9A36C", "stroke-width":Math.max(0.05, R*0.08)}));
  h.stands.forEach(o => rectW(g, o.x-o.w/2, o.y-o.h/2, o.x+o.w/2, o.y+o.h/2, {fill:"#5E6670", stroke:"#3B4148", "stroke-width":Math.max(0.05, R*0.1)}));
  h.ob.forEach(o => pathW(g, o.pts, {...round, stroke:"#FFFFFF", "stroke-opacity":0.9, "stroke-width":Math.max(0.08, R*0.22), "stroke-dasharray":`${R*0.25} ${R*1.4}`}));
  if (h.green) {
    const [gx,gy] = T(h.green.x, h.green.y);
    el("ellipse",{cx:gx, cy:gy, rx:h.green.h/2+2.2, ry:h.green.w/2+2.2, fill:"#4C9A57"}, g);
    el("ellipse",{cx:gx, cy:gy, rx:h.green.h/2, ry:h.green.w/2, fill:"#62B86C"}, g);
  }
  if (h.pin) {
    const [px,py] = T(h.pin[0], h.pin[1]), s = Math.max(0.35, R*0.95);
    el("circle",{cx:px, cy:py, r:Math.max(0.06, s*0.16), fill:"#0E1A12"}, g);
    el("line",{x1:px, y1:py, x2:px, y2:py-s*1.9, stroke:"#F5F2E7", "stroke-width":Math.max(0.04, s*0.12)}, g);
    el("path",{d:`M${px},${py-s*1.9} L${px+s*1.05},${py-s*1.6} L${px},${py-s*1.3} Z`, fill:"#E0403A"}, g);
  }
}
function drawTrack(g, b){
  const O = OVALS[b.oval] || OVALS["400"], n = O.lanes, [y0,y1] = b.view, [xa,xb] = b.xr || F.x, lw = Math.max(0.05, F.r*0.09);
  const XY = (sv, yv) => TRACK_XY(O, sv, yv), B = OVAL_B(O);
  const loop = yv => { const pts = []; for (let sv = 0; sv <= O.len; sv += 2) pts.push(XY(Math.min(sv, O.len - 0.01), yv)); return pts; };
  const along = (s0, s1, yv) => { const pts = [], k = Math.max(2, Math.ceil(Math.abs(s1-s0)/2)); for (let i = 0; i <= k; i++) pts.push(XY(s0 + (s1-s0)*i/k, yv)); return pts; };
  const across = (sv, ya, yb, attrs) => pathW(g, [XY(sv, ya), XY(sv, yb)], attrs);
  const label = (x, y, text, size, fill) => { const [sx,sy] = T(x, y); const t = el("text",{x:sx,y:sy,"font-size":size,fill:fill || "#F3E7DA","fill-opacity":0.85,"text-anchor":"middle","dominant-baseline":"central","font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600,"letter-spacing":0.04},g); t.textContent = text; };
  const RED = "#A8442D", Wt = {stroke:"#F7F1EA", fill:"none"};
  rectW(g, xa-5, y0-5, xb+5, y1+5, {fill:"#24352B"});
  pathW(g, loop(n + 0.5), {fill:RED});
  const yIn = -O.R, yOut = -(O.R + O.lw*n);
  if (O.chute) rectW(g, O.S/2 - O.S - O.chute, yOut, -O.S/2 + 0.5, yIn, {fill:RED});
  if (O.run) rectW(g, O.S/2 - 0.5, yOut, O.S/2 + O.run, yIn, {fill:RED});
  pathW(g, loop(0.5), {fill:"#2F6B3C"});
  for (let k = 0; k <= n; k++) {
    const yv = k + 0.5, at = {...Wt, "stroke-width": k === 0 ? lw*1.8 : lw, "stroke-opacity": k === 0 ? 0.95 : 0.7};
    pathW(g, loop(yv), at);
    if (O.chute) pathW(g, along(-(O.S + O.chute), -O.S, yv), at);
    if (O.run) pathW(g, along(0, 0, yv).concat([[O.S/2 + O.run, -(O.R + O.lw*(yv-0.5))]]), at);
  }
  across(0, 0.5, n + 0.5, {...Wt, "stroke-width":lw*3.2});
  const fin = XY(0, n + 1.6); label(fin[0], fin[1], "FINISH", Math.max(0.9, F.r*1.0));
  for (let k = 1; k <= n; k++) { const p = XY(-4, k); label(p[0], p[1], String(k), O.lw*0.72); }
  const laneTick = (sv, k, attrs) => across(sv, k - 0.5, k + 0.5, attrs);
  const band = (sa, sb, ya, yb, attrs) => { const pts = along(sa, sb, ya).concat(along(sb, sa, yb)); return el("path",{d:pts.map((p,i)=>{const [x,y]=T(p[0],p[1]); return (i?"L":"M")+r2(x)+","+r2(y);}).join(" ")+"Z", ...attrs}, g); };
  const ORA = "#F2C230", BLU = "#7CC4F2", GRN = "#5BD68A";
  (b.marks || []).forEach(m => {
    const kind = m.mark, lanesOf = () => Array.from({length:n}, (_, i) => i + 1).filter(k => !m.lanes || m.lanes.includes(k));
    if (/^stagger(200|400|800|4x400)$/.test(kind) && b.oval === "400") {
      const race = kind === "stagger4x400" ? "4x400" : Number(kind.slice(7));
      lanesOf().forEach(k => laneTick(TRACK_START(O, k, race), k, {...Wt, "stroke-width":lw*2.4}));
    } else if (kind === "zones4x100" && b.oval === "400") {
      lanesOf().forEach(k => { const f0 = OVAL_LAP(O, k) - 400;
        [100, 200, 300].forEach(d => { const sa = TRACK_LANE_S(O, k, f0 + d - 20), sb = TRACK_LANE_S(O, k, f0 + d + 10);
          band(sa, sb, k - 0.5, k + 0.5, {fill:ORA, "fill-opacity":0.12, stroke:"none"});
          [sa, sb].forEach(sv => laneTick(sv, k, {stroke:ORA, "stroke-width":lw*1.8}));
          laneTick(TRACK_LANE_S(O, k, f0 + d), k, {stroke:ORA, "stroke-width":lw*0.8, "stroke-dasharray":`${lw*2} ${lw*2}`}); }); });
    } else if (kind === "zones4x400" && b.oval === "400") {
      lanesOf().forEach(k => { const f = (STAGGER_4X400[k] || 0) + 400, sa = TRACK_LANE_S(O, k, f - 10), sb = TRACK_LANE_S(O, k, f + 10);
        band(sa, sb, k - 0.5, k + 0.5, {fill:BLU, "fill-opacity":0.15, stroke:"none"}); [sa, sb].forEach(sv => laneTick(sv, k, {stroke:BLU, "stroke-width":lw*1.8})); });
      band(-10, 10, 0.5, n + 0.5, {fill:BLU, "fill-opacity":0.12, stroke:"none"});
      [-10, 10].forEach(sv => across(sv, 0.5, n + 0.5, {stroke:BLU, "stroke-width":lw*1.8}));
    } else if (kind === "break") {
      const sv = b.oval === "200" ? 2*B + O.S : B;
      across(sv, 1.5, n + 0.5, {stroke:GRN, "stroke-width":lw*2.6});
      const p = XY(sv, n + 1.5); label(p[0], p[1], "BREAK", Math.max(0.9, F.r*0.9), GRN);
    } else if (/^hurdles(110|100|400|300)$/.test(kind) && b.oval === "400") {
      const ev = Number(kind.slice(7));
      lanesOf().forEach(k => {
        const list = ev === 110 ? Array.from({length:10}, (_, i) => -110 + 13.72 + 9.14*i) : ev === 100 ? Array.from({length:10}, (_, i) => -100 + 13 + 8.5*i)
          : Array.from({length: ev === 400 ? 10 : 8}, (_, i) => TRACK_LANE_S(O, k, OVAL_LAP(O, k) - ev + 45 + 35*i));
        list.forEach(sv => across(sv, k - 0.38, k + 0.38, {stroke:"#FFFFFF", "stroke-width":lw*2.2, "stroke-linecap":"round"}));
      });
    } else if (kind === "waterfall" || kind === "group") {
      const s0 = m.x || 0, ahead = yv => 0.55*(yv - 0.5)*O.lw*Math.PI/2;
      const curve = (ya, yb, sh) => { const pts = []; for (let yv = ya; yv <= yb + 0.001; yv += 0.25) pts.push(XY(s0 + sh + ahead(yv), yv)); pathW(g, pts, {...Wt, "stroke-width":lw*2.4}); };
      if (kind === "waterfall") curve(0.5, n + 0.5, 0);
      else {
        const half = Math.floor(n/2) + 0.5, ah = m.ahead == null ? 6 : m.ahead; curve(0.5, half, 0); curve(half, n + 0.5, ah);
        /* group 2 keeps to the outer half to the end of the first bend (on a 200 m track, to the break line after two bends) */
        const base = ((s0 % O.len) + O.len) % O.len, ends = b.oval === "200" ? [2*B + O.S, 2*B + O.S + O.len] : [B, 2*B + O.S, B + O.len, 2*B + O.S + O.len];
        const cut = ends.find(e => e > base + ah + 1) + (s0 - base);
        pathW(g, along(s0 + ah, cut, half), {stroke:GRN, "stroke-width":lw*1.4, "stroke-dasharray":`${lw*3} ${lw*3}`, fill:"none"});
        across(cut, half - 0.45, half + 0.45, {stroke:GRN, "stroke-width":lw*3});
      }
    }
  });
}
/* lettering laid on the grass, read from the near sideline */
function fieldText(g, x, y, text, size, opacity){
  const [sx,sy] = T(x, y);
  const t = el("text",{x:sx,y:sy,"font-size":size,fill:"#FFFFFF","fill-opacity":opacity || 0.3,"text-anchor":"middle","dominant-baseline":"central","font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600,"letter-spacing":size*0.12},g);
  t.textContent = text; return t;
}
/* Field lacrosse, 110 by 60 yards: goals 15 yards in from each end line inside a 9 ft crease, restraining lines 20 yards either side of
   midfield, the box lines and the wing lines 10 yards in from each sideline */
function drawLacrosse(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-3, F.x[1], y1+3, {fill:"#22502D"});
  for (let i = 0; i < 11; i++) rectW(g, 0, i*10, 60, i*10+10, {fill: i % 2 ? "#2C6A3B" : "#2F7040"});
  const L = {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.88, "stroke-width":0.2};
  rectW(g, 0, 0, 60, 110, L);
  line(g, 0, 55, 60, 55, {...L, "stroke-width":0.32});
  [35,75].forEach(y => line(g, 0, y, 60, y, L));
  [[0,35],[75,110]].forEach(([a,c]) => [10,50].forEach(x => line(g, x, a, x, c, L)));
  [10,50].forEach(x => line(g, x, 45, x, 65, L));
  line(g, 29.2, 54.2, 30.8, 55.8, L); line(g, 29.2, 55.8, 30.8, 54.2, L);
  /* the substitution area, on the bench side */
  [50,60].forEach(y => line(g, -1.6, y, 0, y, L));
  [[15,-1],[95,1]].forEach(([gy,d]) => {
    circ(g, 30, gy, 3, {fill:"rgba(255,255,255,.10)", stroke:"#FFFFFF", "stroke-opacity":0.88, "stroke-width":0.18});
    pathW(g, [[29,gy],[30,gy+d*2.3],[31,gy]], {fill:"rgba(255,255,255,.2)", stroke:"#F5F2E7", "stroke-width":0.12, "stroke-linejoin":"round"});
    line(g, 29, gy, 31, gy, {stroke:"#F28C28", "stroke-width":0.34, "stroke-linecap":"round"});
  });
}
/* Ultimate, 110 by 40 yards: a 70-yard playing field, a 20-yard end zone at each end, and a brick mark 20 yards out from each goal line */
function drawUltimate(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-3, F.x[1], y1+3, {fill:"#22502D"});
  for (let i = 0; i < 7; i++) rectW(g, 0, 20+i*10, 40, 30+i*10, {fill: i % 2 ? "#2C6A3B" : "#2F7040"});
  [[0,20],[90,110]].forEach(([a,c]) => { rectW(g, 0, a, 40, c, {fill:"#256B4E"}); fieldText(g, 20, (a+c)/2, "END ZONE", 3.4, 0.28); });
  const L = {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.88, "stroke-width":0.2};
  rectW(g, 0, 0, 40, 110, L);
  [20,90].forEach(y => line(g, 0, y, 40, y, {...L, "stroke-width":0.32}));
  [40,70].forEach(y => { line(g, 19.3, y-0.7, 20.7, y+0.7, L); line(g, 19.3, y+0.7, 20.7, y-0.7, L); });
}
/* Team handball, 40 by 20 m. The goal-area line is 6 m from the goal: a 3 m straight piece and a quarter circle about each post.
   The free-throw line is the same shape at 9 m, dashed, and stops at the sidelines. */
function drawHandball(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-2, F.x[1], y1+2, {fill:"#343C44"});
  rectW(g, 0, 0, 20, 40, {fill:"#2F7D8C"});
  const L = {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.92, "stroke-width":0.09};
  const area = (gy, d, R) => { const pts = [], n = 30;
    for (let i = 0; i <= n; i++) { const a = Math.PI - Math.PI/2*i/n; pts.push([8.5 + R*Math.cos(a), gy + d*R*Math.sin(a)]); }
    for (let i = 0; i <= n; i++) { const a = Math.PI/2 - Math.PI/2*i/n; pts.push([11.5 + R*Math.cos(a), gy + d*R*Math.sin(a)]); }
    return pts; };
  [[0,1],[40,-1]].forEach(([gy,d]) => {
    const six = area(gy, d, 6);
    pathW(g, [...six, six[0]], {fill:"#22596B"});
    pathW(g, six, L);
    pathW(g, area(gy, d, 9).filter(p => p[0] >= 0 && p[0] <= 20), {...L, "stroke-dasharray":"0.5 0.42"});
    line(g, 9.5, gy+d*7, 10.5, gy+d*7, L);
    line(g, 9.85, gy+d*4, 10.15, gy+d*4, L);
    rectW(g, 8.5, gy, 11.5, gy-d*1, {fill:"rgba(255,255,255,.16)", stroke:"#F5F2E7", "stroke-width":0.08});
    line(g, 8.5, gy, 11.5, gy, {stroke:"#E0403A", "stroke-width":0.18});
  });
  rectW(g, 0, 0, 20, 40, L); line(g, 0, 20, 20, 20, L);
  /* substitution lines, 4.5 m either side of the center line */
  [15.5,24.5].forEach(y => line(g, -0.2, y, 0.2, y, L));
}
/* Cricket: the ground, the 30-yard circle (a half circle about each middle stump, joined by straight lines) and the pitch with its creases.
   Lines are sized to the picture, which may be the whole ground or just the pitch. */
function drawCricket(g, b){
  const [y0,y1] = b.view, [x0,x1] = b.xr, R = b.r || F.r, pad = (y1-y0)*0.1;
  rectW(g, x0-pad, y0-pad, x1+pad, y1+pad, {fill:"#1C4426"});
  const oval = (rx, ry) => { const pts = []; for (let i = 0; i <= 72; i++) { const a = i/72*2*Math.PI; pts.push([rx*Math.cos(a), ry*Math.sin(a)]); } return pts; };
  pathW(g, oval(66, 72), {fill:"#2F7040"});
  [[55,60],[44,48],[33,36],[22,24]].forEach(([rx,ry], i) => pathW(g, oval(rx, ry), {fill: i % 2 ? "#2F7040" : "#2C6A3B"}));
  pathW(g, oval(66, 72), {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.92, "stroke-width":Math.max(0.1, R*0.16)});
  const ring = [];
  for (let i = 0; i <= 36; i++) { const a = i/36*Math.PI; ring.push([27.43*Math.cos(a), 10.06 + 27.43*Math.sin(a)]); }
  for (let i = 0; i <= 36; i++) { const a = Math.PI + i/36*Math.PI; ring.push([27.43*Math.cos(a), -10.06 + 27.43*Math.sin(a)]); }
  ring.push(ring[0]);
  pathW(g, ring, {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.75, "stroke-width":Math.max(0.07, R*0.1), "stroke-dasharray":`${r2(R*0.45)} ${r2(R*0.55)}`});
  rectW(g, -8, -13.5, 8, 13.5, {fill:"#3B8049"});
  rectW(g, -1.525, -11.28, 1.525, 11.28, {fill:"#CBB582"});
  const W = {stroke:"#FFFFFF", "stroke-opacity":0.95, "stroke-width":clamp(R*0.09, 0.04, 0.14)};
  [1,-1].forEach(d => {
    line(g, -1.32, d*10.06, 1.32, d*10.06, W);
    line(g, -1.83, d*8.84, 1.83, d*8.84, W);
    [-1.32,1.32].forEach(x => line(g, x, d*8.84, x, d*11.28, W));
    const s = clamp(R*0.22, 0.12, 0.3);
    rectW(g, -s, d*10.06 - s*0.45, s, d*10.06 + s*0.45, {fill:"#F6E7B4", stroke:"#4A3A18", "stroke-width":s*0.16});
  });
}
const DRAW = {golf:drawGolf, football:drawFootball, soccer:drawSoccer, basketball:drawBasketball, baseball:drawBaseball, hockey:drawHockey, volleyball:drawVolleyball, tennis:drawTennis, rugby:drawRugby, swimming:drawPool, track:drawTrack, lacrosse:drawLacrosse, ultimate:drawUltimate, handball:drawHandball, cricket:drawCricket};

