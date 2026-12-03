/* ================= Content ================= */

const SPORTS = [
  {key:"football", name:"Football", color:"#2F6B3C", hook:"Coverages, run schemes, refs", team:true, field:true, levels:["High school","College","Pro"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"soccer", name:"Soccer", color:"#2D7444", hook:"Shapes, pressing, offside", team:true, field:true, levels:["Youth","High school","College","Pro"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"basketball", name:"Basketball", color:"#C07A3E", hook:"Sets, coverages, zones", team:true, field:true, levels:["Youth","High school","College","Pro"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"baseball", name:"Baseball", color:"#9A5B32", hook:"Pitching, defense, base running", team:true, field:true, levels:["Youth","High school","College","Pro"], lens:["Fan","Parent","Player","Coach","Umpire"]},
  {key:"hockey", name:"Hockey", color:"#3F79A6", hook:"Forechecks, power plays, offsides", team:true, field:true, levels:["Youth","College","Pro"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"volleyball", name:"Volleyball", color:"#2C6CA8", hook:"Rotations, sets, blocking", team:true, field:true, levels:["Youth club","High school","College","International"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"tennis", name:"Tennis", color:"#3A6EA5", hook:"Serves, patterns, scoring", team:false, field:true, levels:["Club","College","Pro tour"], lens:["Fan","Parent","Player","Coach","Umpire"]},
  {key:"rugby", name:"Rugby", color:"#3D7A3E", hook:"Rucks, lineouts, sevens", team:true, field:true, levels:["Youth","Fifteens","Sevens"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"golf", name:"Golf", color:"#4F8A3C", hook:"The swing, course strategy", team:false, field:true, levels:["Weekend golfer","College","Tour"], lens:["Fan","Parent","Golfer","Coach","Rules official"]},
  {key:"track", name:"Track & Field", color:"#B5452A", hook:"Starts, relays, race tactics", team:false, field:true, levels:["High school","College","Olympic"], lens:["Fan","Parent","Athlete","Coach","Official"]},
  {key:"swimming", name:"Swimming", color:"#1F7FA8", hook:"Strokes, turns, pacing", team:false, field:true, levels:["High school","College","Olympic"], lens:["Fan","Parent","Swimmer","Coach","Official"]}
];
/* the points of view a viewer can pick in Preferences; each sport's own word for it is the entry at the same place in its lens list */
const LENSES = ["Fan","Parent","Player","Coach","Official"];
const lensName = (sp, lens) => (sp && sp.lens[LENSES.indexOf(lens)]) || "Fan";
/* kids and brand-new viewers get nothing assumed when Claude answers */
const isNewish = () => state.know === "new" || state.know === "kid";
/* sports the viewer added themselves (kept in this browser) */
const CUSTOM_COLORS = ["#5B6B8C","#7A5B8C","#8C6B4F","#4F7F8C","#6B8C4F","#8C4F5B"];
function lsGet(k, d){ try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function customSport(name, i){
  return {key:"c_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24), name, custom:true, color:CUSTOM_COLORS[i % CUSTOM_COLORS.length], hook:"Added by you", team:false, field:false,
    levels:["Beginner","College","Pro"], lens:["Fan","Parent","Athlete","Coach","Official"]};
}
lsGet("filmroom.sports", []).filter(n => typeof n === "string" && n.trim()).slice(0, 12).forEach((n, i) => { const c = customSport(n.trim().slice(0, 30), i); if (!SPORTS.some(x => x.key === c.key)) SPORTS.push(c); });
const SPORT = Object.fromEntries(SPORTS.map(s => [s.key, s]));
/* the play that stands for each sport on the hub: a starter lesson, drawn as it looks at the end of its second step */
const HUB_PLAY = {football:"p_boot", basketball:"pnr_basics", soccer:"overlap", hockey:"pp_131", baseball:"hit_and_run", volleyball:"s_slide", tennis:"poach", rugby:"pods", golf:"short_side", track:"b_relay", swimming:"race_yards"};

/* sports a viewer may already know, for comparisons */
const KNOWN_SPORTS = ["Soccer","Rugby","Cricket","Basketball","Hockey","Baseball","Football","Volleyball","Tennis","Australian rules","Handball"];
const KNOW = [
  {key:"kid", title:"I'm a kid", who:"a kid", text:"I'm 8 to 13. I play or watch, and I want it simple."},
  {key:"new", title:"Brand new", who:"someone brand new", text:"I'm watching but don't really get it yet."},
  {key:"fan", title:"I watch a lot", who:"someone who watches a lot", text:"I know the basics. I want to know why things happen."},
  {key:"played", title:"I've played", who:"someone who has played", text:"Talk to me like a teammate or coach."}
];
/* lesson lists for a sport the viewer added. The built-in sports name their own lists ("tabs") and levels in content/<sport>.json. */
const GOALS_OWN = [
  {key:"basics", title:"How it works", text:"Scoring, formats, what to watch for."},
  {key:"strategy", title:"Tactics", text:"The decisions that win, and what coaches and announcers talk about."},
  {key:"technique", title:"Technique", text:"How the movement works, step by step."},
  {key:"rules", title:"Rules and officials", text:"What's legal, and what gets called."}
];
