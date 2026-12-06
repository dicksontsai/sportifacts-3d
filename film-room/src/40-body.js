/* ================= Body figures (technique) ================= */
const LEN = {torso:0.52, neck:0.1, headR:0.11, upper:0.30, fore:0.29, thigh:0.45, shin:0.47, foot:0.2, sh:0.19, hip:0.11};
const TOOL_LEN = {club:1.0, driver:1.12, racket:0.68, bat:0.84, stick:1.5, pole:2.2, baton:0.3, none:0};
const BODY_PRESETS = {
  stand:{torso:0, arm1:[180,180], arm2:[180,180], leg1:[180,180], leg2:[180,180]},
  golf_address:{torso:-8, head:-4, arm1:[192,190], arm2:[168,170], leg1:[168,174], leg2:[192,186], tool:189},
  golf_takeaway:{torso:-10, head:-5, arm1:[212,216], arm2:[196,204], leg1:[170,174], leg2:[192,186], tool:268},
  golf_top:{torso:-14, head:-6, arm1:[285,300], arm2:[250,20], leg1:[184,172], leg2:[190,186], tool:92},
  golf_downswing:{torso:-15, head:-8, x:0.05, arm1:[222,210], arm2:[205,215], leg1:[176,178], leg2:[194,190], tool:318},
  golf_impact:{torso:-17, head:-12, x:0.07, arm1:[176,178], arm2:[160,166], leg1:[172,180], leg2:[198,196], tool:182},
  golf_finish:{torso:8, head:4, x:0.1, arm1:[40,315], arm2:[60,340], leg1:[178,180], leg2:[160,205], tool:250},
  sprint_set:{torso:102, head:120, arm1:[182,180], arm2:[178,180], leg1:[138,218], leg2:[172,238], x:0},
  sprint_drive:{torso:52, head:65, arm1:[225,150], arm2:[120,40], leg1:[100,200], leg2:[222,226]},   // rear leg pushes long and straight, front knee drives up under the chest, front foot off the track
  run_a:{torso:12, head:10, arm1:[215,165], arm2:[145,60], leg1:[115,190], leg2:[200,215]},   // toe-off: one foot on the track, the swing knee forward and its foot in the air (never a two-footed lunge)
  run_b:{torso:12, head:10, arm1:[145,60], arm2:[215,165], leg1:[200,215], leg2:[115,190]},
  // freestyle: the pull is a high-elbow catch (elbow stays up in front, forearm drops vertical), never a straight-arm paddle;
  // the other arm finishes its push at the thigh, then recovers elbow-high over the water
  freestyle_reach:{torso:92, head:96, arm1:[88,90], arm2:[252,262], leg1:[262,268], leg2:[276,272], air:true, y:-0.12},
  freestyle_pull:{torso:90, head:94, arm1:[128,184], arm2:[340,60], leg1:[276,272], leg2:[262,268], air:true, y:-0.12}
};
function dvec(a){ const r = a*Math.PI/180; return [Math.sin(r), Math.cos(r)]; }
function add(p, a, len){ const d = dvec(a); return [p[0]+d[0]*len, p[1]+d[1]*len]; }
function resolvePose(spec, base){
  let out = base ? JSON.parse(JSON.stringify(base)) : JSON.parse(JSON.stringify(BODY_PRESETS.stand));
  if (!spec) return out;
  if (typeof spec === "string") spec = {preset:spec};
  if (spec.preset && BODY_PRESETS[spec.preset]) out = JSON.parse(JSON.stringify(BODY_PRESETS[spec.preset]));
  ["torso","head","tool","x","y"].forEach(k => { if (spec[k] != null && Number.isFinite(Number(spec[k]))) out[k] = Number(spec[k]); });
  ["arm1","arm2","leg1","leg2"].forEach(k => { if (Array.isArray(spec[k]) && spec[k].length >= 2) out[k] = [num(spec[k][0], 180), num(spec[k][1], 180)]; });
  if (spec.air != null) out.air = !!spec.air;
  return out;
}
function skeleton(pose, fig){
  const front = fig.view === "front";
  const P0 = [num(pose.x, 0) + fig.x, num(pose.y, 0)];
  const tor = num(pose.torso,0), hd = num(pose.head, tor);
  const neck = add(P0, tor, LEN.torso);
  const head = add(neck, hd, LEN.neck + LEN.headR);
  const sh1 = front ? add(neck, tor+90, LEN.sh) : neck, sh2 = front ? add(neck, tor-90, LEN.sh) : neck;
  const hp1 = front ? add(P0, tor+90, LEN.hip) : P0, hp2 = front ? add(P0, tor-90, LEN.hip) : P0;
  const limb = (o, ang, l1, l2) => { const m = add(o, ang[0], l1); return [o, m, add(m, ang[1], l2)]; };
  const arm1 = limb(sh1, pose.arm1, LEN.upper, LEN.fore), arm2 = limb(sh2, pose.arm2, LEN.upper, LEN.fore);
  const leg1 = limb(hp1, pose.leg1, LEN.thigh, LEN.shin), leg2 = limb(hp2, pose.leg2, LEN.thigh, LEN.shin);
  const toe = (leg, side) => front ? [leg[2][0] + side*0.07, leg[2][1]] : [leg[2][0] + fig.facing*LEN.foot, leg[2][1]];
  const t1 = toe(leg1, 1), t2 = toe(leg2, -1);
  let sk = {pelvis:P0, neck, head, arm1, arm2, leg1, leg2, toe1:t1, toe2:t2};
  if (!pose.air) { const lift = -Math.min(leg1[2][1], leg2[2][1], t1[1], t2[1]); sk = shift(sk, 0, lift); }
  // tool from the grip (both hands if close together, else the near/lead hand)
  const tl = TOOL_LEN[fig.tool] || 0;
  if (tl && pose.tool != null) {
    const h1 = sk.arm1[2], h2 = sk.arm2[2]; const close = Math.hypot(h1[0]-h2[0], h1[1]-h2[1]) < 0.3;
    const grip = close ? [(h1[0]+h2[0])/2, (h1[1]+h2[1])/2] : h1;
    let len = tl; const dy = dvec(pose.tool)[1];
    // front view: a club that would go through the ground is leaning away from the camera, so draw it foreshortened
    if (!pose.air && dy < -0.05 && grip[1] + dy*len < 0.02) len = Math.max(0.2, (grip[1] - 0.02) / -dy);
    sk.grip = grip; sk.tip = add(grip, pose.tool, len);
  }
  return sk;
}
function shift(sk, dx, dy){
  const m = p => [p[0]+dx, p[1]+dy];
  const o = {}; for (const k in sk) o[k] = Array.isArray(sk[k][0]) ? sk[k].map(m) : m(sk[k]); return o;
}
function lerpAng(a, b, u){ let d = ((b - a + 540) % 360) - 180; return a + d*u; }
function lerpPose(p, q, u){
  const o = {torso:lerpAng(p.torso||0, q.torso||0, u), head:lerpAng(num(p.head,p.torso||0), num(q.head,q.torso||0), u),
    x:num(p.x,0)+(num(q.x,0)-num(p.x,0))*u, y:num(p.y,0)+(num(q.y,0)-num(p.y,0))*u, air: u < 0.5 ? p.air : q.air};
  ["arm1","arm2","leg1","leg2"].forEach(k => o[k] = [lerpAng(p[k][0], q[k][0], u), lerpAng(p[k][1], q[k][1], u)]);
  if (p.tool != null || q.tool != null) o.tool = lerpAng(num(p.tool, num(q.tool,180)), num(q.tool, num(p.tool,180)), u);
  return o;
}
function buildBody(spec, sportKey){
  spec = spec && typeof spec === "object" ? spec : {};
  const b = {visual:"body", sport:sportKey, title:str(spec.title,60) || "Technique", spec, figures:[], steps:[], focus:[],
    backdrop: ["floor","water","grass","track"].includes(spec.backdrop) ? spec.backdrop : (sportKey === "swimming" ? "water" : sportKey === "golf" ? "grass" : sportKey === "track" ? "track" : "floor"),
    ball: spec.ball && spec.ball.x != null ? {x:num(spec.ball.x,0), y:num(spec.ball.y,0)} : null, notes:[]};
  const figs = Array.isArray(spec.figures) && spec.figures.length ? spec.figures.slice(0,3) : [{id:"athlete"}];
  figs.forEach((f,i) => {
    if (!f) return;
    b.figures.push({id:String(f.id || "athlete"+(i+1)).slice(0,16), label:str(f.label,20), view: f.view === "side" ? "side" : (f.view === "front" ? "front" : (spec.view === "side" ? "side" : "front")),
      facing: f.facing === -1 || f.facing === "left" ? -1 : 1, x:num(f.x, i*1.4), tool: TOOL_LEN[f.tool] != null ? f.tool : "none", pose: resolvePose(f.pose)});
  });
  if (Array.isArray(spec.steps)) spec.steps.slice(0,7).forEach(s => {
    if (!s) return;
    const st = {caption:str(s.caption,140), dur:clamp(num(s.dur,1.6),0.5,5), poses:{}, ball:null};
    const ps = s.poses && typeof s.poses === "object" ? s.poses : (s.pose ? {[b.figures[0].id]: s.pose} : {});
    for (const id in ps) if (b.figures.some(f => f.id === id)) st.poses[id] = ps[id];
    if (s.ball && s.ball.x != null) st.ball = {x:num(s.ball.x,0), y:num(s.ball.y,0), at:clamp(num(s.ball.at,0.5),0,0.95)};
    b.steps.push(st);
  });
  if (Array.isArray(spec.notes)) spec.notes.slice(0,6).forEach(n => { if (n && str(n.text,24)) b.notes.push({x:num(n.x,0), y:num(n.y,0), text:str(n.text,24), step:n.step == null ? null : clamp(Math.round(num(n.step,1)),1,9), until:n.until == null ? null : clamp(Math.round(num(n.until,1)),1,9)}); });
  return b;
}


