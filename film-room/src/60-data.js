/* ================= Content ================= */

/* Team sports only for now. The lessons for tennis, golf, track and swimming are kept in content/shelved/ and the
   boards that draw them are still in src/10-fields.js: a sport comes back by moving its file up and adding its row here. */
const SPORTS = [
  {key:"football", name:"Football", color:"#2F6B3C", hook:"Coverages, run schemes, refs", team:true, field:true, levels:["High school","College","Pro"]},
  {key:"soccer", name:"Soccer", color:"#2D7444", hook:"Shapes, pressing, offside", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"basketball", name:"Basketball", color:"#C07A3E", hook:"Sets, coverages, zones", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"baseball", name:"Baseball", color:"#9A5B32", hook:"Pitching, defense, base running", team:true, field:true, levels:["Youth","High school","College","Pro"]},
  {key:"hockey", name:"Hockey", color:"#3F79A6", hook:"Forechecks, power plays, offsides", team:true, field:true, levels:["Youth","College","Pro"]},
  {key:"volleyball", name:"Volleyball", color:"#2C6CA8", hook:"Rotations, sets, blocking", team:true, field:true, levels:["Youth club","High school","College","International"]},
  {key:"rugby", name:"Rugby", color:"#3D7A3E", hook:"Rucks, lineouts, sevens", team:true, field:true, levels:["Youth","Fifteens","Sevens"]},
  {key:"lacrosse", name:"Lacrosse", color:"#2F6B3C", hook:"Dodges, slides, clears", team:true, field:true, levels:["Youth","High school","College"]},
  {key:"ultimate", name:"Ultimate", color:"#256B4E", hook:"Stacks, cuts, zones", team:true, field:true, levels:["Youth","College","Club"]},
  {key:"handball", name:"Team handball", color:"#2F7D8C", hook:"Crosses, pivots, fast breaks", team:true, field:true, levels:["Youth","Club","International"]},
  {key:"cricket", name:"Cricket", color:"#3B8049", hook:"Fields, bowling plans, running", team:true, field:true, levels:["T20","One-day","Test"]}
];
function lsGet(k, d){ try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
const SPORT = Object.fromEntries(SPORTS.map(s => [s.key, s]));
/* the play that stands for each sport on the hub: a starter lesson, drawn as it looks at the end of its second step */
const HUB_PLAY = {football:"p_boot", basketball:"pnr_basics", soccer:"overlap", hockey:"pp_131", baseball:"hit_and_run", volleyball:"s_slide", rugby:"pods", lacrosse:"give_and_go", ultimate:"ho_stack", handball:"crossing", cricket:"ring_field"};
