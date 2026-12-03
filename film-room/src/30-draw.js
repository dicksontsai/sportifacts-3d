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
function drawPool(g, b){
  const p = POOLS[b.pool] || POOLS["25y8"], W = p.n * 1.25, L = p.len, [y0,y1] = b.view, XR = b.xr || F.x;
  rectW(g, XR[0]-2, y0-2, XR[1]+2, y1+2, {fill:"#56646B"});
  rectW(g, -0.4, -W-0.4, L+0.4, W+0.4, {fill:"#D9DEDC"});
  rectW(g, 0, -W, L, W, {fill:"#1B74A6"});
  const lanes = []; for (let i = 0; i < p.n; i++) lanes.push({n:p.first + i, y:laneY(p, p.first + i)});
  /* the 50 m pool races lanes 1 to 8: the two outside lanes are left empty */
  if (p.n === 10) { rectW(g, 0, -W, L, -W+2.5, {fill:"#0E2E44","fill-opacity":0.25}); rectW(g, 0, W-2.5, L, W, {fill:"#0E2E44","fill-opacity":0.25}); }
  const floor = {stroke:"#0C3F63","stroke-opacity":0.5,"stroke-width":0.28};
  lanes.forEach(l => { line(g, 2, l.y, L-2, l.y, floor); line(g, 2, l.y-0.5, 2, l.y+0.5, floor); line(g, L-2, l.y-0.5, L-2, l.y+0.5, floor); });
  /* 15 m from each wall: the limit for swimming underwater */
  const marks = [p.m15, L - p.m15], mid = L === 50 ? [25] : [];
  marks.forEach(x => line(g, x, -W, x, W, {stroke:"#FFD34A","stroke-opacity":0.8,"stroke-width":0.12,"stroke-dasharray":"0.5 0.4"}));
  /* lane ropes: red for the last 5 from each wall, a yellow float at each 15 m mark */
  const rope = {"stroke-width":0.18,"stroke-dasharray":"0.34 0.16"};
  for (let i = 1; i < p.n; i++) {
    const y = -W + 2.5*i;
    line(g, 5, y, L-5, y, {stroke:"#F2F5F3","stroke-opacity":0.8, ...rope});
    line(g, 0, y, 5, y, {stroke:"#E86A55", ...rope}); line(g, L-5, y, L, y, {stroke:"#E86A55", ...rope});
    marks.concat(mid).forEach(x => circ(g, x, y, 0.22, {fill:"#FFD34A"}));
  }
  /* backstroke flags: a line of pennants over the pool */
  [p.flags, L - p.flags].forEach(x => {
    line(g, x, -W-0.9, x, W+0.9, {stroke:"#F2F5F3","stroke-width":0.07});
    circ(g, x, -W-0.9, 0.16, {fill:"#2A3338"}); circ(g, x, W+0.9, 0.16, {fill:"#2A3338"});
    for (let k = 0, y = -W + 0.3; y < W - 0.3; y += 0.62, k++) { const [ax,ay] = T(x, y), [bx,by] = T(x, y+0.44); el("polygon",{points:`${r2(ax)},${r2(ay)} ${r2(bx)},${r2(by)} ${r2(ax+0.46)},${r2((ay+by)/2)}`, fill: k % 2 ? "#F2F5F3" : "#E0523F", "fill-opacity":0.92}, g); }
  });
  /* walls, touchpads, blocks and lane numbers */
  rectW(g, 0, -W, L, W, {fill:"none", stroke:"#F2F5F3","stroke-width":0.14});
  const font = {"font-family":"Barlow Condensed, Arial Narrow, sans-serif","font-weight":600,"text-anchor":"middle","dominant-baseline":"central"};
  lanes.forEach(l => {
    rectW(g, 0, l.y-1.0, 0.16, l.y+1.0, {fill:"#FFD34A"}); rectW(g, L-0.16, l.y-1.0, L, l.y+1.0, {fill:"#FFD34A"});
    rectW(g, -1.5, l.y-0.62, -0.42, l.y+0.62, {fill:"#EEF1EF", stroke:"#2A3338","stroke-width":0.08, rx:0.12});
    const [sx,sy] = T(-0.96, l.y), [tx,ty] = T(L + 1.2, l.y);
    el("text",{x:sx, y:sy, "font-size":0.8, fill:"#2A3338", ...font}, g).textContent = String(l.n);
    el("text",{x:tx, y:ty, "font-size":1.0, fill:"#F2F5F3","fill-opacity":0.9, ...font}, g).textContent = String(l.n);
  });
  /* what the lines are, on the deck */
  const tag = (x, t) => { const [sx,sy] = T(x, -W - 1.75); el("text",{x:sx, y:sy, "font-size":0.78, fill:"#F2F5F3","fill-opacity":0.92,"letter-spacing":0.04, ...font}, g).textContent = t; };
  marks.forEach(x => tag(x, "15 M")); [p.flags, L - p.flags].forEach(x => tag(x, "FLAGS")); mid.forEach(x => tag(x, "25 M"));
}
const DRAW = {football:drawFootball, soccer:drawSoccer, basketball:drawBasketball, baseball:drawBaseball, hockey:drawHockey, volleyball:drawVolleyball, tennis:drawTennis, rugby:drawRugby, swimming:drawPool};

