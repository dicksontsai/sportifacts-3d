/* ================= Content ================= */

const SPORTS = [
  {key:"football", name:"Football", color:"#2F6B3C", hook:"Coverages, run schemes, refs", team:true, field:true, levels:["High school","College","Pro"]},
  {key:"soccer", name:"Soccer", color:"#2D7444", hook:"Shapes, pressing, offside", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"basketball", name:"Basketball", color:"#C07A3E", hook:"Sets, coverages, zones", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"baseball", name:"Baseball", color:"#9A5B32", hook:"Pitching, defense, base running", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"hockey", name:"Hockey", color:"#3F79A6", hook:"Forechecks, power plays, offsides", team:true, field:true, levels:["Youth","College","Pro"]},
  {key:"volleyball", name:"Volleyball", color:"#2C6CA8", hook:"Rotations, sets, blocking", team:true, field:true, levels:["Youth club","High school","College","International"]},
  {key:"tennis", name:"Tennis", color:"#3A6EA5", hook:"Serves, patterns, scoring", team:false, field:true, levels:["Club","College","Pro tour"]},
  {key:"rugby", name:"Rugby", color:"#3D7A3E", hook:"Rucks, lineouts, sevens", team:true, field:true, levels:["Youth","Fifteens","Sevens"]},
  {key:"golf", name:"Golf", color:"#4F8A3C", hook:"The swing, course strategy", team:false, field:true, levels:["Weekend golfer","College","Tour"]},
  {key:"track", name:"Track & Field", color:"#B5452A", hook:"Starts, relays, race tactics", team:false, field:true, levels:["High school","College","Olympic"]},
  {key:"swimming", name:"Swimming", color:"#1F7FA8", hook:"Strokes, turns, pacing", team:false, field:true, levels:["High school","College","Olympic"]}
];
function lsGet(k, d){ try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
const SPORT = Object.fromEntries(SPORTS.map(s => [s.key, s]));
/* the play that stands for each sport on the hub: a starter lesson, drawn as it looks at the end of its second step */
const HUB_PLAY = {football:"p_boot", basketball:"pnr_basics", soccer:"overlap", hockey:"pp_131", baseball:"hit_and_run", volleyball:"s_slide", tennis:"poach", rugby:"pods", golf:"short_side", track:"b_relay", swimming:"race_yards"};
