/* ================= Field drawing ================= */
let F = FIELDS.football, B = null, VIEW = null;
function T(x,y){ return [x, F.flip ? VIEW[1]-y : y-VIEW[0]]; }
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
    else [[0.25,0.95],[52.38,53.08],[23.25,23.9],[29.43,30.08]].forEach(([p,q]) => line(g, p, y, q, y, {...W, "stroke-width":0.12, "stroke-opacity":0.7}));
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
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-2, F.x[1], y1+2, {fill:"#22502D"});
  for (let i = 0; i < 14; i++) { const a = -3.5 + i*8.25; rectW(g, -2.5, a, 70.5, Math.min(a+8.25, 108.5), {fill: i % 2 ? "#2C6A3B" : "#2F7040"}); }
  const L = {fill:"none", stroke:"#FFFFFF", "stroke-opacity":0.85, "stroke-width":0.2};
  rectW(g, 0, 0, 68, 105, L); line(g, 0, 52.5, 68, 52.5, L);
  circ(g,34,52.5,9.15,L); circ(g,34,52.5,0.3,{fill:"#FFFFFF"});
  [[0,1],[105,-1]].forEach(([gl,d]) => {
    rectW(g, 13.84, gl, 54.16, gl+d*16.5, L); rectW(g, 24.84, gl, 43.16, gl+d*5.5, L);
    rectW(g, 30.34, gl, 37.66, gl-d*1.6, {...L, "stroke-width":0.3, fill:"rgba(255,255,255,.12)"});
    circ(g, 34, gl+d*11, 0.3, {fill:"#FFFFFF"});
    const ang = Math.acos(5.5/9.15)*180/Math.PI;
    if (d === 1) arcW(g, 34, 11, 9.15, 90-ang, 90+ang, L); else arcW(g, 34, 94, 9.15, -90-ang, -90+ang, L);
  });
}
function drawBasketball(g){
  rectW(g, F.x[0], -3, F.x[1], 50, {fill:"#7B5230"});
  rectW(g, -25, 0, 25, 47, {fill:"#DDAE74"});
  for (let x = -24; x < 25; x += 2.4) line(g, x, 0, x, 47, {stroke:"#9A6A3A","stroke-opacity":0.16,"stroke-width":0.08});
  rectW(g, -8, 0, 8, 19, {fill:"#1E5C50"});
  const L = {fill:"none", stroke:"#16233D", "stroke-opacity":0.9, "stroke-width":0.17};
  const W = {fill:"none", stroke:"#F5F2E7", "stroke-opacity":0.9, "stroke-width":0.17};
  rectW(g, -25, 0, 25, 47, L); rectW(g, -8, 0, 8, 19, W);
  arcW(g,0,19,6,0,180,L); arcW(g,0,19,6,180,360,{...W,"stroke-dasharray":"1 0.8"});
  line(g,-22,0,-22,14.2,L); line(g,22,0,22,14.2,L);
  const a3 = Math.atan2(8.95,22)*180/Math.PI; arcW(g,0,5.25,23.75,a3,180-a3,L);
  arcW(g,0,5.25,4,0,180,W);
  line(g,-25,47,25,47,L); arcW(g,0,47,6,180,360,L);
  line(g,-3,4,3,4,{stroke:"#F5F2E7","stroke-width":0.35});
  circ(g,0,5.25,0.75,{fill:"none",stroke:"#E8590C","stroke-width":0.22});
}
function drawBaseball(g, b){
  const [y0,y1] = b.view;
  rectW(g, F.x[0], y0-10, F.x[1], y1+10, {fill:"#234B2C"});
  // outfield fan inside the fence
  const fence = []; for (let i=0;i<=40;i++){ const a = (45 + 90*i/40)*Math.PI/180; const rr = 330 + 70*Math.sin((i/40)*Math.PI); fence.push([rr*Math.cos(a), rr*Math.sin(a)]); }
  pathW(g, [[0,0], ...fence, [0,0]], {fill:"#2F6B3C"});
  pathW(g, fence, {fill:"none", stroke:"#8A6A45", "stroke-width":10, "stroke-opacity":0.85});
  pathW(g, fence, {fill:"none", stroke:"#1B3A22", "stroke-width":2.2});
  circ(g, 0, 60.5, 95, {fill:"#B98A5A"});
  // infield grass diamond
  pathW(g, [[0,8],[57,63.6],[0,119],[-57,63.6],[0,8]], {fill:"#2F6B3C"});
  circ(g, 0, 60.5, 9, {fill:"#B98A5A"}); circ(g, 0, 0, 13, {fill:"#B98A5A"});
  const L = {stroke:"#FFFFFF","stroke-width":1.1,"stroke-opacity":0.9,fill:"none"};
  pathW(g, [[0,0],[-233,233]], L); pathW(g, [[0,0],[233,233]], L);
  rectW(g, -0.6, 60, 0.6, 61, {fill:"#FFFFFF"});
  [[63.6,63.6],[0,127.3],[-63.6,63.6]].forEach(([x,y]) => { const [sx,sy] = T(x,y); el("rect",{x:sx-1.6,y:sy-1.6,width:3.2,height:3.2,fill:"#FFFFFF",transform:`rotate(45 ${sx} ${sy})`},g); });
  pathW(g, [[-0.7,0],[0.7,0],[0.7,1],[0,1.7],[-0.7,1],[-0.7,0]].map(([x,y])=>[x*1.2,y*1.2-1]), {fill:"#FFFFFF"});
  rectW(g, -6.5, -3, -2, 3, L); rectW(g, 2, -3, 6.5, 3, L);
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
const DRAW = {football:drawFootball, soccer:drawSoccer, basketball:drawBasketball, baseball:drawBaseball, hockey:drawHockey, volleyball:drawVolleyball, tennis:drawTennis, rugby:drawRugby, track:drawTrack};

