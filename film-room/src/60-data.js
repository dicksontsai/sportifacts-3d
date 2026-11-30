/* ================= Content ================= */
const ICONS = {
  football:'<ellipse cx="12" cy="12" rx="9.5" ry="5.6" transform="rotate(-35 12 12)"/><path d="M9.2 14.8l5.6-5.6M10.4 11.6l2 2M11.8 10.2l2 2"/>',
  soccer:'<circle cx="12" cy="12" r="9"/><path d="M12 8l3 2.2-1.1 3.5h-3.8L9 10.2z"/><path d="M12 8V3.5M15 10.2l4.3-1.4M13.9 13.7l2.7 3.6M10.1 13.7l-2.7 3.6M9 10.2L4.7 8.8"/>',
  basketball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 2.4 3 10.4 0 12.8M18.4 5.6c-3 2.4-3 10.4 0 12.8"/>',
  baseball:'<circle cx="12" cy="12" r="9"/><path d="M7.2 4.4c2.3 2.2 2.3 13 0 15.2M16.8 4.4c-2.3 2.2-2.3 13 0 15.2"/><path d="M8.6 7.5h1.3M8.9 10h1.3M8.9 14h1.3M8.6 16.5h1.3M14.1 7.5h1.3M13.8 10h1.3M13.8 14h1.3M14.1 16.5h1.3" stroke-width="1.2"/>',
  hockey:'<path d="M8 3l5.5 13.5c.4 1 1.2 1.5 2.3 1.5H20"/><ellipse cx="7" cy="18.5" rx="3.6" ry="1.6"/><path d="M3.4 18.5v1.2c0 .9 1.6 1.6 3.6 1.6s3.6-.7 3.6-1.6v-1.2"/>',
  volleyball:'<circle cx="12" cy="12" r="9"/><path d="M12 3c1.5 4 .8 7.4-1.6 9.6M20.4 9.2c-3.6 1.8-7.6 1.6-9.9 3.4M15.8 20.1c-1-3.8-3.4-6.6-5.3-7.5M3.3 10.3c2.1 3.5 4.8 4.4 7.2 2.3"/>',
  tennis:'<ellipse cx="10" cy="9" rx="5.6" ry="6.4" transform="rotate(-40 10 9)"/><path d="M13.6 13.4L20 20"/><path d="M6.6 6.6l7 5M8.4 4.6l6 6.4M5 9l5.4 5" stroke-width="1"/><circle cx="18.5" cy="6" r="2"/>',
  rugby:'<ellipse cx="12" cy="12" rx="9.5" ry="5.4" transform="rotate(-35 12 12)"/><path d="M7.5 8.8c1.6 2.8 4.8 5.6 8.6 6.4M5.7 12.2c.5-1.4 1.6-2.7 2.8-3.6" stroke-width="1.3"/>',
  golf:'<path d="M9 20V3l8 3.5-8 3.5"/><ellipse cx="11" cy="20" rx="7.5" ry="1.8"/><circle cx="16" cy="17.2" r="1.1"/>',
  track:'<rect x="2.5" y="6" width="19" height="12" rx="6"/><rect x="6" y="9" width="12" height="6" rx="3"/><path d="M12 6v3" />',
  swimming:'<circle cx="17" cy="6" r="2"/><path d="M4 11.5l5-3.2 3 2.6 3.4-1.4"/><path d="M2.5 16c1.6 0 1.6-1.2 3.2-1.2S7.3 16 8.9 16s1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2M2.5 20c1.6 0 1.6-1.2 3.2-1.2S7.3 20 8.9 20s1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2"/>'
};
const icon = (k, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw||1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS._custom}</svg>`;
const UI_ICONS = {
  new:'<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.6M12 16.6v.4"/>',
  fan:'<rect x="3.5" y="5" width="17" height="11" rx="1.5"/><path d="M8.5 20h7M12 16v4"/>',
  played:'<path d="M7 4h10v3a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5A2.5 2.5 0 0 0 7 9M17 5.5h2.5A2.5 2.5 0 0 1 17 9M12 12v4M8.5 20h7M9.5 16h5v4h-5z"/>',
  basics:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  roles:'<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5M13.5 14.6c.9-.6 1.9-.9 3-.9 2.3 0 4.1 1.4 4.6 4.3"/>',
  strategy:'<circle cx="6" cy="17" r="2.2"/><path d="M15 4l4 4M19 4l-4 4"/><path d="M7.8 15.4C11 13 12 10 15.8 9.2" stroke-dasharray="2 2"/><path d="M14 8l2 1.2-1 2"/>',
  rules:'<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M15 3.5v3h3M9 11h6M9 14h6M9 17h4"/>',
  technique:'<circle cx="13" cy="4.5" r="1.8"/><path d="M8 21l3-6-2.5-3 3-4.5L15 10l3.5 1M11 15l3.5 1.5L15 21M11.5 7.5L7 9.5 5.5 13"/>'
};
const uiIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_ICONS[k]}</svg>`;

const SPORTS = [
  {key:"football", name:"Football", color:"#2F6B3C", hook:"Coverages, run schemes, refs", team:true, field:true, levels:["High school","College","NFL"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"soccer", name:"Soccer", color:"#2D7444", hook:"Shapes, pressing, offside", team:true, field:true, levels:["Youth","College","Pro"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"basketball", name:"Basketball", color:"#C07A3E", hook:"Sets, coverages, zones", team:true, field:true, levels:["High school","College","NBA"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"baseball", name:"Baseball", color:"#9A5B32", hook:"Pitching, defense, base running", team:true, field:true, levels:["High school","College","MLB"], lens:["Fan","Parent","Player","Coach","Umpire"]},
  {key:"hockey", name:"Hockey", color:"#3F79A6", hook:"Forechecks, power plays, offsides", team:true, field:true, levels:["Youth","College","NHL"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"volleyball", name:"Volleyball", color:"#2C6CA8", hook:"Rotations, sets, blocking", team:true, field:true, levels:["High school","College","Olympic"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"tennis", name:"Tennis", color:"#3A6EA5", hook:"Serves, patterns, scoring", team:false, field:true, levels:["Club","College","Pro tour"], lens:["Fan","Parent","Player","Coach","Umpire"]},
  {key:"rugby", name:"Rugby", color:"#3D7A3E", hook:"Rucks, lineouts, sevens", team:true, field:true, levels:["Club","College","Pro / Olympic sevens"], lens:["Fan","Parent","Player","Coach","Ref"]},
  {key:"golf", name:"Golf", color:"#4F8A3C", hook:"The swing, course strategy", team:false, field:false, levels:["Weekend golfer","College","Tour"], lens:["Fan","Parent","Golfer","Coach","Rules official"]},
  {key:"track", name:"Track & Field", color:"#B5452A", hook:"Starts, relays, race tactics", team:false, field:false, levels:["High school","College","Olympic"], lens:["Fan","Parent","Athlete","Coach","Official"]},
  {key:"swimming", name:"Swimming", color:"#1F7FA8", hook:"Strokes, turns, pacing", team:false, field:false, levels:["High school","College","Olympic"], lens:["Fan","Parent","Swimmer","Coach","Official"]}
];
UI_ICONS.kid = '<circle cx="12" cy="7.5" r="3.2"/><path d="M6 20.5c.6-4.2 3-6.4 6-6.4s5.4 2.2 6 6.4"/><path d="M4 11.5l2.2-1M20 11.5l-2.2-1"/>';
/* kids get the brand-new path (basics first, nothing assumed) plus a kid's voice from Claude, at the youngest level of play */
const isNewish = () => state.know === "new" || state.know === "kid";
ICONS._custom = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/>';
ICONS._plus = '<path d="M12 5v14M5 12h14"/>';
/* sports the viewer added themselves (kept in this browser) */
const CUSTOM_COLORS = ["#5B6B8C","#7A5B8C","#8C6B4F","#4F7F8C","#6B8C4F","#8C4F5B"];
function lsGet(k, d){ try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function customSport(name, i){
  return {key:"c_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24), name, custom:true, color:CUSTOM_COLORS[i % CUSTOM_COLORS.length], hook:"Added by you", team:false, field:false,
    levels:["Beginner","College","Pro / Olympic"], lens:["Fan","Parent","Athlete","Coach","Official"]};
}
lsGet("filmroom.sports", []).filter(n => typeof n === "string" && n.trim()).slice(0, 12).forEach((n, i) => { const c = customSport(n.trim().slice(0, 30), i); if (!SPORTS.some(x => x.key === c.key)) SPORTS.push(c); });
const SPORT = Object.fromEntries(SPORTS.map(s => [s.key, s]));

/* sports a viewer may already know, for comparisons */
const KNOWN_SPORTS = ["Soccer","Rugby","Cricket","Basketball","Hockey","Baseball","Football","Volleyball","Tennis","Australian rules","Handball"];
/* "How the game works" for viewers who already know the basics: what most viewers miss. */
const READ_GAME = {
 football:[["Why 3rd and 4 changes everything","How one number decides the play call and the defense."],["Reading the picture before the snap","Motion, safeties and what the QB is checking."],["Why teams go for it on 4th now","The math that changed coaching."],["The last two minutes","Timeouts, spikes and the clock."]],
 soccer:[["Watch the player without the ball","Runs that open space for someone else."],["Rest defense","Who stays back when a team attacks."],["When a team changes shape","How 4-3-3 becomes 3-2-5 with the ball."]],
 basketball:[["The two-for-one","Why teams rush a shot at the end of a quarter."],["Watching the weak side","Where the help defense really happens."],["Why corner threes are gold","The shortest three and the hardest to guard."]],
 baseball:[["Why the count changes everything","What 3-1 and 0-2 really mean for both sides."],["The shift is gone. What now?","How MLB infields position today.",null,[2]],["Small ball","Bunts, steals and the hit-and-run.",null,[0,1]],["Times through the order","Why starters get pulled when they look fine.",null,[1,2]]],
 hockey:[["Why teams dump the puck in","Giving it away to get it back."],["Pulling the goalie","When and why teams risk an empty net."],["Line matching","Coaches chasing the matchups they want.",null,[1,2]]],
 volleyball:[["Why the setter's first touch matters","How a pass decides the attack."],["Reading the hitter's approach","Where blockers look."],["Serving tough vs. serving in","The risk every server takes."]],
 tennis:[["Why players serve wide on the deuce side","Opening the court for the next shot."],["Big points","How players change at 30-40."],["Court position","Why stepping in can win a rally."]],
 rugby:[["Watching the breakdown","Where most matches are won."],["Kicking for territory","Why teams give the ball away on purpose."],["Sevens: space and speed","Why one missed tackle is a try."]],
 golf:[["Why pros miss on the safe side","Short-siding and where to aim."],["Strokes gained","The stat that explains who's really playing well.",null,[1,2]],["Course management","Playing to your miss, not the pin.",null,[0]],["Sunday pressure","How leaders play the final holes."]],
 track:[["Watching the first 30 meters","Who wins the start and who wins the race."],["Reading a 1500 m race","Positioning on the last lap."],["Wind and records","Why a tailwind can void a record."]],
 swimming:[["Turns and underwaters","Where races are won off the wall."],["Lane draw","Why the middle lanes matter."],["Splits","How swimmers pace a 200 m race."]]
};
const KNOW = [
  {key:"kid", icon:"kid", title:"I'm a kid", text:"I'm 8 to 13. I play or watch, and I want it simple."},
  {key:"new", icon:"new", title:"Brand new", text:"I'm watching but don't really get it yet."},
  {key:"fan", icon:"fan", title:"I watch a lot", text:"I know the basics. I want to know why things happen."},
  {key:"played", icon:"played", title:"I've played", text:"Talk to me like a teammate or coach."}
];
const GOALS_TEAM = [
  {key:"basics", icon:"basics", title:"How the game works", text:"Scoring, the flow of play, what to watch for."},
  {key:"roles", icon:"roles", title:"Positions and roles", text:"Who does what, and why it matters."},
  {key:"strategy", icon:"strategy", title:"Plays and strategy", text:"The tactics coaches and announcers talk about."},
  {key:"rules", icon:"rules", title:"Rules and refs", text:"Calls, penalties, and what officials watch."}
];
const GOALS_SOLO = [
  {key:"basics", icon:"basics", title:"How it works", text:"Scoring, formats, what to watch for."},
  {key:"technique", icon:"technique", title:"Technique", text:"How the movement works, step by step."},
  {key:"strategy", icon:"strategy", title:"Strategy", text:"The decisions that win matches and races."},
  {key:"rules", icon:"rules", title:"Rules and officials", text:"What's legal, and what gets called."}
];

/* topics: [title, one-line, starter lesson id (plays instantly)] */
const TOPICS = {
 football:{
  basics:[["Downs and distance","Why every play is about getting 10 yards in 4 tries."],["What happens on one play","From the huddle to the whistle, in order."],["Offense, defense and special teams","Who is on the field when."],["How to watch a play","Where to look in the first two seconds."]],
  roles:[["Left tackle in pass pro","The kick slide, the speed rush, and the pocket.","tackle"],["The quarterback's pre-snap job","Reading the defense and changing the play."],["Linebackers: Mike, Will, Sam","What each name means."],["Safeties vs. corners","Who covers deep, who covers receivers."]],
  strategy:[["Cover 2","Two deep safeties, and the hole that beats it.","cover2"],["Reading the shell","Two-high or one-high? What the safeties tell the QB.","shell"],["Inside zone","The whole line steps together; the back finds the crease.","zone"],["How an RPO works","One read decides run or pass."]],
  rules:[["Where the officials stand","Seven officials, seven keys. What the field judge does.","refs",[2]],["Where the officials stand","Usually eight officials, including the center judge.",null,[1]],["Where the officials stand","Often a five-person crew, and who watches what.",null,[0]],["What counts as a catch","One foot in college and high school, two in the NFL."],["Holding","What it is, and why it isn't called every play."],["Pass interference","When contact becomes a flag."],["Offside vs. encroachment vs. false start","Three pre-snap fouls that look alike."]]
 },
 soccer:{
  basics:[["How a match flows","Possession, transitions and set pieces."],["Formations as numbers","What 4-3-3 and 4-4-2 really describe."],["Why kids play small-sided","7v7 and 9v9 before the full field.",null,[0]],["Why teams pass backward","Keeping the ball to find a better opening."]],
  roles:[["The modern full-back","Overlaps, underlaps and inverting.","overlap"],["What a holding midfielder does","The 6, and why teams can't live without one."],["The false 9","A striker who drops into midfield."],["Goalkeeper as a passer","Why keepers now start attacks."]],
  strategy:[["Pressing from a 4-3-3","Trigger, curve, trap: how teams win the ball high.","press"],["Playing out from the back","How teams beat a press."],["The low block","Defending deep and narrow."],["Counterattacks","Turning a turnover into a chance in seconds."]],
  rules:[["The offside trap","Why the flag goes up, frame by frame.","offside"],["Handball","What counts and what doesn't."],["Fouls, yellow cards and red cards","How referees decide."],["VAR","What it can and can't overturn.",null,[2]],["Substitution rules","Why college and youth games allow re-entry.",null,[0,1]]]
 },
 basketball:{
  basics:[["How a possession works","Spacing, ball movement and finding a good shot."],["Why spacing matters","Five players, one ball, lots of floor."],["Fouls and free throws","Bonus, and-ones and fouling late."]],
  roles:[["Point guard","Running the offense."],["The modern big","Screens, rolls, pops and rim protection."],["The 3-and-D wing","The most valuable role player."]],
  strategy:[["Pick-and-roll vs. drop","Why drop coverage gives up the pull-up jumper.","pnr"],["Beating a 2-3 zone","Flash the high post, then punish the corner.","zone23",[0,1]],["Why zones are rare in the pros","Defensive three seconds, and when teams zone anyway.",null,[2]],["Stack pick-and-roll","A back screen on the screener's defender.",null,[2]],["Horns","Two bigs at the elbows and a pick-your-poison read.","horns"],["Switching everything","Why teams switch and how offenses hunt mismatches."]],
  rules:[["Block vs. charge","Where the defender's feet are."],["Traveling and the gather step","What counts as a step."],["Goaltending","When a block is illegal."],["Defensive three seconds","Why pro defenders can't camp in the lane.",null,[2]]]
 },
 baseball:{
  basics:[["Innings, outs and counts","How a game is structured."],["What the pitcher and batter are battling over","The count and why it matters."],["How runs score","Getting on, moving up, coming home."]],
  roles:[["The catcher","Calling pitches, framing and controlling the run game."],["Shortstop","The captain of the infield."],["The bullpen","Starters, setup men and the closer.",null,[1,2]],["Pitch count rules","How many pitches a high schooler can throw.",null,[0]]],
  strategy:[["Positioning the infield","Normal depth vs. infield in."],["Stealing second","The pitcher, the catcher and the jump."],["Pitch sequencing","Setting up a hitter over an at-bat."]],
  rules:[["The strike zone","Who calls it and how it's defined."],["The infield fly rule","Why it exists."],["Balks","What the pitcher can't do."],["The pitch clock","How MLB sped the game up.",null,[2]]]
 },
 hockey:{
  basics:[["How a shift works","Why lines change every 45 seconds."],["Zones and the blue lines","Offensive, neutral and defensive zones."],["Power plays and penalty kills","Playing with one more or one fewer."]],
  roles:[["Centers vs. wingers","Faceoffs, defense and puck support."],["Defensemen","Gaps, breakouts and the point shot."],["The goalie","Angles and rebound control."]],
  strategy:[["The breakout","Getting the puck out of your own zone."],["A 2-1-2 forecheck","Pressuring the other team in their end."],["The umbrella power play","Moving the puck to open a shot."]],
  rules:[["Offside","Why the puck has to cross the blue line first."],["Icing","When the puck goes the length of the ice."],["Common penalties","Tripping, hooking, interference."],["Body checking by age","When checking is allowed in youth hockey.",null,[0]],["The coach's challenge","What NHL coaches can ask to review.",null,[2]]]
 },
 volleyball:{
  basics:[["Rally scoring","Every rally wins a point."],["Bump, set, spike","The three touches."],["Rotations","Why players move after side-outs."]],
  roles:[["The setter","The quarterback of the court."],["The libero","The defensive specialist in a different jersey."],["Middle blockers","Quick attacks and closing the block."]],
  strategy:[["Serve receive","How a team sets up to pass the serve."],["Reading the block","Where hitters aim."],["Base defense","Where defenders stand against an attack."]],
  rules:[["Net violations and center line","What touching the net costs you."],["Back-row attacks","Who can attack from where."],["Rotation faults","Being out of position at the serve."]]
 },
 tennis:{
  basics:[["How tennis scoring works","15, 30, 40, deuce and tiebreaks."],["Singles vs. doubles court","Which lines count when."],["What makes a great serve","Speed, spin and placement."]],
  roles:[["Doubles: server's partner","Poaching and covering the middle."],["The baseliner vs. the net rusher","Two ways to win points."],["The chair umpire and line calls","Who decides what.",null,[2]]],
  strategy:[["Serve and plus one","Planning the first two shots."],["Hitting crosscourt vs. down the line","Why players change direction when they do."],["Attacking the second serve","Return position and aggression."]],
  rules:[["Lets and faults","When a serve doesn't count."],["Foot faults","Where the server's feet must be."],["Challenges and electronic line calling","How calls get reviewed.",null,[2]],["Calling your own lines","The honor system and when to ask for a roving umpire.",null,[0,1]],["No-ad scoring","How college matches stay short.",null,[1]]]
 },
 rugby:{
  basics:[["How rugby scores","Tries, conversions, penalties and drop goals."],["Passing backward, running forward","The one rule that shapes everything."],["Rugby sevens vs. fifteens","The Olympic game is a different sport."]],
  roles:[["The scrum-half","Feeding the backline from the ruck."],["The fly-half","The playmaker at 10."],["Forwards vs. backs","Ball-winners and ball-carriers."]],
  strategy:[["Attacking from a ruck","How a backline creates an overlap."],["The lineout","Lifting, throwing and calling."],["Defensive line speed","Rushing up to cut off passes."]],
  rules:[["The ruck and offside line","Where defenders can stand."],["Knock-ons and forward passes","Why play stops."],["High tackles","What the referee looks for."]]
 },
 golf:{
  basics:[["How a round works","Par, strokes and match play vs. stroke play."],["What each club is for","Driver, irons, wedges, putter."],["How to watch a tournament","Leaderboards, cut lines and Sundays."]],
  technique:[["The golf swing in five positions","Address, top, downswing, impact, finish.","golfswing"],["Why tour players lean the shaft at impact","Hands ahead of the ball."],["What causes a slice","Club path and face angle."],["The putting stroke","A pendulum from the shoulders."]],
  strategy:[["Laying up vs. going for the green","Risk and reward on a par 5."],["Reading a putt","Slope, speed and grain."],["Playing in the wind","Flighting the ball down."]],
  rules:[["Out of bounds vs. penalty areas","Stroke and distance, and drops."],["Unplayable lies","Your three options."],["How a ruling happens on tour","When players call an official.",null,[2]],["Handicaps and net scores","How players of different levels compete.",null,[0]],["How college golf is scored","Five play, the best four count.",null,[1]]]
 },
 track:{
  basics:[["Sprints, middle distance, distance","How events differ."],["How a heat becomes a final","Qualifying by place and time."],["Field events in two minutes","Jumps and throws."]],
  technique:[["The sprint start","From the blocks to upright running."],["Sprinting form","Arms, knees and stride."],["The relay baton exchange","The handoff zone."]],
  strategy:[["How a 400 m race is run","Pacing a full lap."],["Kicking in the 1500 m","When to make a move."],["Drafting in distance races","Why runners tuck in behind."]],
  rules:[["False starts","Reaction time and disqualification."],["Lane violations","Staying in your lane on the turn."],["Relay zone rules","Where the baton must change hands."]]
 },
 swimming:{
  basics:[["The four strokes","Freestyle, backstroke, breaststroke, butterfly."],["How races are seeded","Heats, semis and finals."],["Reading the world-record line","The line on the TV broadcast.",null,[2]],["Yards vs. meters","Why high school and college times look different.",null,[0,1]],["Dual meets","How a team meet is scored.",null,[0,1]]],
  technique:[["The freestyle stroke cycle","Reach, pull, push, recover."],["The flip turn","Turning at the wall without losing speed."],["Underwater dolphin kicks","Why swimmers stay under after the start."]],
  strategy:[["Pacing a 200","Even splits vs. going out fast."],["Lane position","Why the middle lanes go to the fastest."],["The relay takeover","Timing the exchange."]],
  rules:[["Breaststroke disqualifications","Kicks, pulls and two-hand touches."],["The 15 m mark","How far you can stay underwater."],["False starts","One and done."]]
 }
};

/* hand-built starter lessons (play instantly, no waiting) */
const LESSONS = {
football: [
 { id:"cover2", title:"Cover 2", blurb:"Two deep safeties, corners in the flats, and the hole that beats it.",
   text:"**Cover 2** splits the deep field in half: each safety ([[FS]], [[SS]]) owns one **deep half**. The corners ([[CBL]], [[CBR]]) jam the outside receiver and sink into the **flat**, and the linebackers and nickel drop to hook and curl zones underneath.\n\nIt's strong against quick outside throws and keeps everything in front. The soft spots are the **hole** along the sideline between the corner and the safety, and the deep middle between the two safeties.\n\n**Smash** attacks the hole: the outside receiver runs a short hitch to hold the corner down, and the slot ([[H]]) runs a corner route over the top of him, landing before the safety can get width.",
   spec:{ title:"Cover 2 vs. Smash", sport:"football", a:"shotgun_2x2", b:"nickel_2high", focus:["FS","SS"],
     zones:[{shape:"rect",x:13.3,y:21,w:25.5,h:9,label:"Deep half",team:"b",step:2},{shape:"rect",x:40,y:21,w:25.5,h:9,label:"Deep half",team:"b",step:2},{shape:"rect",x:6,y:5.5,w:11,h:6,label:"Flat",team:"b",step:2},{shape:"rect",x:47.3,y:5.5,w:11,h:6,label:"Flat",team:"b",step:2}],
     notes:[{x:13,y:14.2,text:"The hole",step:3}],
     steps:[
      {caption:"Pre-snap: two safeties deep, corners rolled up near the line.", dur:1.8, moves:[]},
      {caption:"Snap: corners sink to the flats, safeties split the deep field in halves.", dur:2.4, moves:[
        {id:"FS",path:[[15,17],[13.3,20]],kind:"drop"},{id:"SS",path:[[38,17],[40,20]],kind:"drop"},
        {id:"CBL",path:[[5.6,4.6],[7.5,5.5]],kind:"drop"},{id:"CBR",path:[[45.6,4.6],[44.5,5.5]],kind:"drop"},
        {id:"NB",path:[[14,8],[15.5,10]],kind:"drop"},{id:"MIKE",path:[[26.67,10],[26.67,13]],kind:"drop"},{id:"WILL",path:[[32,8.5],[35,10]],kind:"drop"},
        {id:"DEL",path:[[21.8,-1]],kind:"rush"},{id:"DTL",path:[[25.7,-0.3]],kind:"rush"},{id:"DTR",path:[[29.2,-0.2]],kind:"rush"},{id:"DER",path:[[31.9,-0.9]],kind:"rush"},
        {id:"LT",path:[[22.7,-2.6]],kind:"block"},{id:"LG",path:[[24.8,-1.9]],kind:"block"},{id:"C",path:[[26.67,-1.8]],kind:"block"},{id:"RG",path:[[28.5,-1.9]],kind:"block"},{id:"RT",path:[[30.8,-2.4]],kind:"block"},
        {id:"QB",path:[[26.67,-7]],kind:"drop"},{id:"RB",path:[[29,-4.2]],kind:"block"},
        {id:"TE",path:[[34,0.8],[39,2.5]],kind:"route"},{id:"X",path:[[5,5],[5.3,4.2]],kind:"route"},{id:"H",path:[[12.5,4],[11.5,7]],kind:"route"},{id:"Z",path:[[46,5],[45.6,4.2]],kind:"route"}]},
      {caption:"Smash: the hitch holds the corner down; the corner route lands in the hole before the safety gets there.", dur:2.4, moves:[
        {id:"H",path:[[9.5,12],[5,17]],kind:"route"},{id:"CBL",path:[[7.2,5.2]],kind:"drop"},{id:"FS",path:[[11.8,20.6]],kind:"drop"}], ball:{to:"H",at:0.45}}
     ]}},
 { id:"shell", title:"Reading the shell", blurb:"Two-high or one-high? What the safeties tell the QB.",
   text:"The **shell** is what the safeties show before the snap. **Two-high** (both safeties 12 to 15 yards deep) usually means Cover 2, Cover 4 (quarters) or Cover 6. **One-high** (a single safety in the middle) usually means Cover 1 or Cover 3, with an extra defender near the box for the run.\n\nDefenses know quarterbacks read this, so they **rotate late**: show two-high, then at the snap the [[SS]] drops down into the box and the [[FS]] spins to the middle. A pass the QB picked against Cover 2 now goes into Cover 3. That's why you hear analysts talk about a QB's **post-snap** read.",
   spec:{ title:"Two-high shell rotates to one-high", sport:"football", a:"shotgun_2x2", b:"nickel_2high", focus:["FS","SS"],
     notes:[{x:26.67,y:18,text:"Two high",until:1},{x:26.67,y:11.6,text:"One high",step:3}],
     zones:[{shape:"rect",x:8.9,y:19,w:17.4,h:12,label:"Deep third",team:"b",step:3},{shape:"rect",x:26.67,y:20,w:17.4,h:12,label:"Deep third",team:"b",step:3},{shape:"rect",x:44.4,y:19,w:17.4,h:12,label:"Deep third",team:"b",step:3}],
     steps:[
      {caption:"Pre-snap: both safeties deep. The QB expects Cover 2 or Cover 4.", dur:2.2, moves:[]},
      {caption:"At the snap the strong safety drops into the box and the free safety spins to the middle.", dur:2.6, moves:[
        {id:"SS",path:[[33,9],[32,7.5]],kind:"drop"},{id:"FS",path:[[22.5,15],[26.67,16]],kind:"drop"},
        {id:"CBL",path:[[4.6,8],[5,11]],kind:"drop"},{id:"CBR",path:[[46.4,8],[46,11]],kind:"drop"},{id:"QB",path:[[26.67,-7]],kind:"drop"}]},
      {caption:"Now it's one-high Cover 3. The QB has to re-read after the snap.", dur:1.8, moves:[]}
     ]}},
 { id:"tackle", title:"Left tackle in pass pro", blurb:"The kick slide, the speed rush, and the pocket.",
   text:"A **left tackle** ([[LT]]) protects the quarterback's blind side when he's right-handed, so he usually faces the defense's best edge rusher ([[DEL]]).\n\n**His jobs:**\n- **Pass protection:** kick-slide back and out to meet the rusher, keep his hands inside, and push the rusher past the spot where the QB sets up (the **launch point**).\n- **Run blocking:** zone steps, reach blocks on outside runs, cutting off the backside on runs away.\n- **Communication:** pass off stunts and twists with the left guard, and know when a back or tight end is helping.\n- **Discipline:** no false starts on the road, where he can't hear the snap count.\n\nIf he wins, the QB can step up into a clean pocket.",
   spec:{ title:"Left tackle vs. speed rush", sport:"football", a:"shotgun_2x2", b:"nickel_2high", focus:["LT"], view:[-14,16],
     players:[{id:"DEL",x:20.8,y:1.1}],
     notes:[{x:31.5,y:-9.6,text:"Launch point",step:2}],
     steps:[
      {caption:"Snap: the LT kick-slides back and out to meet the speed rush.", dur:2.1, moves:[
        {id:"DEL",path:[[20.4,-1.2],[20.3,-3.4]],kind:"rush"},{id:"LT",path:[[22.3,-2.3],[21.9,-3.4]],kind:"block"},
        {id:"LG",path:[[24.6,-2]],kind:"block"},{id:"C",path:[[26.67,-1.9]],kind:"block"},{id:"RG",path:[[28.7,-2]],kind:"block"},{id:"RT",path:[[31,-2.5]],kind:"block"},
        {id:"DTL",path:[[25.6,-0.6]],kind:"rush"},{id:"DTR",path:[[29,-0.5]],kind:"rush"},{id:"DER",path:[[31.9,-0.9]],kind:"rush"},
        {id:"QB",path:[[26.67,-7.5]],kind:"drop"},{id:"RB",path:[[29.5,-4]],kind:"block"},{id:"TE",path:[[32.4,-1.7]],kind:"block"},
        {id:"X",path:[[5,7]],kind:"route"},{id:"CBL",path:[[5.5,9]],kind:"drop"},{id:"H",path:[[12.5,6],[16,10]],kind:"route"},{id:"Z",path:[[46,9]],kind:"route"}]},
      {caption:"The rusher bends the corner; the LT rides him past the QB's launch point.", dur:2.2, moves:[
        {id:"DEL",path:[[21.2,-6.2],[23.6,-9]],kind:"rush"},{id:"LT",path:[[22.6,-5.6],[24.7,-7.9]],kind:"block"},
        {id:"QB",path:[[26.67,-6.2]],kind:"run"},{id:"X",path:[[3.8,5.6]],kind:"route"},{id:"CBL",path:[[4.6,7.8]],kind:"drop"}]},
      {caption:"Clean pocket: the QB steps up and throws the comeback.", dur:1.6, moves:[], ball:{to:"X",at:0.15}}
     ]}},
 { id:"zone", title:"Inside zone", blurb:"The whole line steps together; the back finds the crease.",
   text:"**Inside zone** is the most common run in football. Every lineman takes the same **zone step** to the play side and blocks whoever shows up in his area, so the line moves as one unit.\n\n**Double teams** (combos) are the engine: two linemen hit a defensive tackle together, then one climbs to a linebacker. Here [[RG]] climbs to the [[MIKE]] and [[LG]] climbs to the [[WILL]].\n\nThe running back ([[RB]]) aims at the play-side guard and reads the first defensive lineman past the center. If it stays clean he hits it front-side; if the defense flows hard, he **cuts back**.",
   spec:{ title:"Inside zone right", sport:"football", a:"singleback_12", b:"base_43", focus:["RB"], view:[-12,16],
     notes:[{x:22,y:8.6,text:"Cutback",step:3}],
     steps:[
      {caption:"Snap: the whole line takes the same zone step to the right.", dur:1.8, moves:[
        {id:"LT",path:[[23.9,-0.4]],kind:"block"},{id:"LG",path:[[25.3,-0.3]],kind:"block"},{id:"C",path:[[26.2,-0.2]],kind:"block"},{id:"RG",path:[[28.8,-0.4]],kind:"block"},{id:"RT",path:[[29.9,-0.3]],kind:"block"},
        {id:"TE",path:[[32,0]],kind:"block"},{id:"TE2",path:[[22,-0.3]],kind:"block"},
        {id:"DTL",path:[[25.8,1.4]],kind:"rush"},{id:"DTR",path:[[29.4,1.5]],kind:"rush"},{id:"DER",path:[[31.6,1.6]],kind:"rush"},{id:"DEL",path:[[23,1.3]],kind:"rush"},
        {id:"QB",path:[[27.6,-3.6]],kind:"drop"},{id:"RB",path:[[28.2,-4.6]],kind:"run"},
        {id:"MIKE",path:[[27.4,4.2]],kind:"run"},{id:"WILL",path:[[23.6,4.4]],kind:"run"},{id:"SAM",path:[[32.6,3.8]],kind:"run"}], ball:{to:"RB",at:0.75}},
      {caption:"Combos: the guards come off the double teams and climb to the linebackers.", dur:1.9, moves:[
        {id:"RG",path:[[28.6,2.2],[28.4,3.4]],kind:"block"},{id:"RT",path:[[29.6,0.3]],kind:"block"},{id:"DTR",path:[[29.8,1.9]],kind:"rush"},
        {id:"LG",path:[[24.6,2.4],[24.2,3.2]],kind:"block"},{id:"C",path:[[25.9,-0.3]],kind:"block"},
        {id:"MIKE",path:[[28,5]],kind:"run"},{id:"WILL",path:[[23.8,4.8]],kind:"run"},{id:"RB",path:[[28.4,-2.4]],kind:"run"}]},
      {caption:"Read: the back presses the line, then cuts into the crease between the blocks.", dur:2.2, moves:[
        {id:"RB",path:[[27.2,0.8],[26.9,5],[26.6,9]],kind:"run"},{id:"FS",path:[[23.5,9],[25,10]],kind:"drop"},{id:"SS",path:[[31,8]],kind:"drop"}]}
     ]}},
 { id:"refs", title:"Where the officials stand", blurb:"Seven officials, seven keys. What the field judge does.",
   text:"An NFL crew has seven officials, and each one has a **key** at the snap.\n\n- **Referee** ([[R]]): behind the backfield, watches the QB and roughing calls.\n- **Umpire** ([[U]]): in the NFL he stands in the offensive backfield; he watches the interior line for holding.\n- **Down judge** and **line judge** ([[DJ]], [[LJ]]): on the line of scrimmage at each sideline. Offside, false starts, the spot of the ball.\n- **Side judge** and **field judge** ([[SJ]], [[FJ]]): about 20 yards deep on each sideline. They take the receivers on their side: catches, pass interference, sideline calls.\n- **Back judge** ([[BJ]]): the deepest, in the middle, for deep passes and the tight end and backs.\n\nThe **field judge** also stands under the goal posts with the back judge to rule on field goals and extra points.",
   spec:{ title:"Officials on a deep pass", sport:"football", a:"i_form", b:"base_43", refs:true, focus:["FJ"], view:[-16,30],
     steps:[
      {caption:"Pre-snap: seven officials, each assigned a key.", dur:2.2, moves:[]},
      {caption:"Snap: the deep officials drift back with the receivers on their side.", dur:2.6, moves:[
        {id:"X",path:[[6,10],[6.5,22]],kind:"route"},{id:"Z",path:[[46,10],[46.5,22]],kind:"route"},
        {id:"CBL",path:[[6.5,12],[7.2,21]],kind:"drop"},{id:"CBR",path:[[45.5,12],[45.6,21]],kind:"drop"},{id:"FS",path:[[17,16]],kind:"drop"},{id:"SS",path:[[36,17],[40,20]],kind:"drop"},
        {id:"FJ",path:[[54.9,25.5]],kind:"drop"},{id:"SJ",path:[[-1.6,25.5]],kind:"drop"},{id:"BJ",path:[[26.67,28.4]],kind:"drop"},
        {id:"QB",path:[[26.67,-8]],kind:"drop"},{id:"FB",path:[[24.5,-4]],kind:"block"},{id:"R",path:[[32,-13]],kind:"motion"}]},
      {caption:"Deep ball to his side: the field judge rules on the catch, the sideline, and interference.", dur:2.1, moves:[
        {id:"Z",path:[[47.5,26.5]],kind:"route"},{id:"CBR",path:[[46.6,25]],kind:"drop"},{id:"FJ",path:[[54.9,26.8]],kind:"drop"}], ball:{to:"Z",at:0.1}}
     ]}}
],
soccer: [
 { id:"press", title:"Pressing from a 4-3-3", blurb:"Trigger, curve, trap: how teams win the ball high.",
   text:"A **high press** tries to win the ball near the opponent's goal. It waits for a **trigger**, here the keeper's short pass to a center-back.\n\nThe striker ([[ST]]) doesn't run straight at the ball; he **curves** his run so his body blocks the pass back to the keeper. That pushes the ball wide to the full-back ([[bRB]]), where the touchline works as an extra defender. The winger ([[LW]]) jumps him, the midfielder ([[LCM]]) locks onto the nearest pass inside, and the full-back ([[LB]]) steps up to cut out the ball down the line.",
   spec:{ title:"High press: trap the full-back", sport:"soccer", a:"433", b:"433", view:[38,107],
     players:[{id:"ST",x:34,y:86},{id:"LW",x:15,y:82},{id:"RW",x:53,y:82},{id:"LCM",x:25,y:72},{id:"RCM",x:43,y:72},{id:"DM",x:34,y:62},{id:"LB",x:11,y:60},{id:"RB",x:57,y:60},{id:"LCB",x:27,y:50},{id:"RCB",x:41,y:50},{id:"GK",x:34,y:22},{id:"bRB",x:7,y:74},{id:"bLB",x:61,y:74}],
     ball:{holder:"bGK"}, focus:["ST"],
     zones:[{shape:"rect",x:11,y:73,w:18,h:16,label:"Trap",team:"a",step:2}],
     steps:[
      {caption:"Trigger: the keeper plays it short to the center-back. Go.", dur:2.2, moves:[
        {id:"ST",path:[[31,90],[28.5,89.5]],kind:"run"},{id:"LW",path:[[12,79]],kind:"run"},{id:"LCM",path:[[23,68]],kind:"run"}], ball:{to:"bRCB",at:0.05}},
      {caption:"The striker's curved run blocks the pass back. The only option is wide.", dur:2.2, moves:[
        {id:"ST",path:[[27,87.6]],kind:"run"},{id:"LW",path:[[9.8,77.2]],kind:"run"},{id:"LCM",path:[[20.5,66.5]],kind:"run"},{id:"LB",path:[[9,58]],kind:"run"}], ball:{to:"bRB",at:0.2}},
      {caption:"Trapped on the touchline: the forced ball down the line gets cut out.", dur:2, moves:[
        {id:"LB",path:[[9,55.5]],kind:"run"},{id:"bRW",path:[[8,51]],kind:"run"}], ball:{to:"LB",at:0.15}}
     ]}},
 { id:"overlap", title:"The overlapping full-back", blurb:"Winger tucks in, full-back flies past, cross.",
   text:"An **overlap** creates a 2-v-1 on the wing. The winger ([[LW]]) drifts inside with or without the ball, and the defending full-back ([[bRB]]) follows him. That leaves the touchline empty.\n\nThe full-back ([[LB]]) sprints around the outside into that space. If the opposing wide midfielder ([[bRM]]) doesn't track the run all the way back, the overlapping player is free to cross while runners attack the near post, the penalty spot and the back post.",
   spec:{ title:"Overlap down the left", sport:"soccer", a:"433", b:"442", view:[48,107],
     players:[{id:"GK",x:34,y:20},{id:"LB",x:12,y:64},{id:"LCB",x:24,y:55},{id:"RCB",x:44,y:55},{id:"RB",x:56,y:64},{id:"DM",x:34,y:62},{id:"LCM",x:22,y:72},{id:"RCM",x:46,y:74},{id:"LW",x:8,y:82},{id:"ST",x:34,y:86},{id:"RW",x:60,y:82},
       {id:"bGK",x:34,y:101},{id:"bRB",x:12,y:86},{id:"bRCB",x:27,y:89},{id:"bLCB",x:41,y:89},{id:"bLB",x:56,y:86},{id:"bRM",x:14,y:75},{id:"bRCM",x:28,y:77},{id:"bLCM",x:40,y:77},{id:"bLM",x:54,y:75},{id:"bRS",x:30,y:62},{id:"bLS",x:40,y:64}],
     ball:{holder:"LCM"}, focus:["LB"],
     zones:[{shape:"ellipse",x:7,y:90,w:11,h:12,label:"Space",team:"a",step:2}],
     steps:[
      {caption:"The winger drifts inside and drags the full-back with him.", dur:2, moves:[
        {id:"LW",path:[[14,84],[19,85]],kind:"route"},{id:"bRB",path:[[15,87.5],[19.5,88]],kind:"drop"}]},
      {caption:"The full-back overlaps into the space the winger left.", dur:2.4, moves:[
        {id:"LB",path:[[8,74],[6,90]],kind:"run"},{id:"bRM",path:[[11,82]],kind:"drop"}], ball:{to:"LB",at:0.55}},
      {caption:"Cross: runners attack the near post, the spot and the back post.", dur:2, moves:[
        {id:"ST",path:[[33,97]],kind:"run"},{id:"RW",path:[[48,95]],kind:"run"},{id:"LW",path:[[24,96]],kind:"run"},{id:"bRCB",path:[[30,96]],kind:"drop"},{id:"bLCB",path:[[40,96]],kind:"drop"}], ball:{to:"ST",at:0.3}}
     ]}},
 { id:"offside", title:"The offside trap", blurb:"Why the flag goes up, frame by frame.",
   text:"A player is **offside** if, at the moment a teammate plays the ball, he's in the opponent's half and nearer the goal line than both the ball and the **second-last defender** (usually the last outfield defender, since the keeper is normally the last). Being level is onside.\n\nThe key word is **moment**: what matters is where [[ST]] is when the pass is played, not where he receives it. A well-drilled back four steps up together just before the pass, leaving the striker stranded beyond the line.",
   spec:{ title:"Back four steps up: offside", sport:"soccer", a:"433", b:"433", view:[55,107],
     players:[{id:"ST",x:30,y:81},{id:"LW",x:8,y:72.5},{id:"RW",x:56,y:78},{id:"LCM",x:24,y:66},{id:"RCM",x:40,y:64},{id:"DM",x:34,y:58},
       {id:"bRB",x:12,y:82},{id:"bRCB",x:27,y:82},{id:"bLCB",x:41,y:82},{id:"bLB",x:56,y:82},{id:"bGK",x:34,y:100},{id:"bDM",x:34,y:74},{id:"bRCM",x:24,y:72},{id:"bLCM",x:45,y:72}],
     ball:{holder:"RCM"}, focus:["ST"],
     zones:[{shape:"rect",x:34,y:82,w:68,h:0.3,label:"Last defender",team:"b",until:1},{shape:"rect",x:34,y:78,w:68,h:0.3,label:"Offside line",team:"b",step:2}],
     notes:[{x:47,y:85,text:"Offside",step:3}],
     steps:[
      {caption:"Flat back four. The striker waits on the last defender's shoulder: onside.", dur:2.2, moves:[]},
      {caption:"The passer shapes to play it; the whole line steps up together.", dur:2, moves:[
        {id:"bRB",path:[[12,78]],kind:"drop"},{id:"bRCB",path:[[27,78]],kind:"drop"},{id:"bLCB",path:[[41,78]],kind:"drop"},{id:"bLB",path:[[56,78]],kind:"drop"},{id:"ST",path:[[30.5,81.5]],kind:"run"}]},
      {caption:"Ball played: the striker is beyond the line at that moment, so the flag goes up.", dur:2, moves:[
        {id:"ST",path:[[32,94]],kind:"run"}], ball:{to:"ST",at:0.05}}
     ]}}
],
basketball: [
 { id:"pnr", title:"Pick-and-roll vs. drop", blurb:"Why drop coverage gives up the pull-up jumper.",
   text:"In a **pick-and-roll**, the big ([[5]]) sets a screen on the ball handler's defender ([[X1]]). In **drop coverage**, the big's defender ([[X5]]) sinks back toward the free-throw line instead of stepping up.\n\nDrop protects the rim and keeps the roll man in front, but it concedes the space in between: a guard who can hit the **pull-up mid-range** or a floater gets that shot all night. Teams that face an elite shooter switch to **hedging**, **blitzing** or **switching** instead.",
   spec:{ title:"Pick-and-roll vs. drop coverage", sport:"basketball", a:"four_out_one_in", b:"man", focus:["5","X5"],
     notes:[{x:-13,y:27.5,text:"Pull-up",step:3}],
     steps:[
      {caption:"The big comes up to set a ball screen at the top.", dur:1.8, moves:[
        {id:"5",path:[[3,18],[-2.2,26.5]],kind:"screen"},{id:"X5",path:[[1,13],[-1,17]],kind:"drop"}]},
      {caption:"The guard turns the corner; X5 drops to protect the paint as 5 rolls.", dur:2.2, moves:[
        {id:"1",path:[[-4,29],[-8,23.5]],kind:"dribble"},{id:"X1",path:[[-1.5,23.2],[-5,21.5]],kind:"drop",delay:0.2},{id:"X5",path:[[-3,15]],kind:"drop"},{id:"5",path:[[-3.5,19],[-2,10]],kind:"run",delay:0.35}]},
      {caption:"Drop leaves the mid-range open: the guard rises for the pull-up.", dur:1.6, moves:[], ball:{x:0,y:5.25,at:0.25}}
     ]}},
 { id:"zone23", title:"Beating a 2-3 zone", blurb:"Flash the high post, then punish the corner.",
   text:"A **2-3 zone** puts two guards up top ([[X1]], [[X2]]) and three players along the baseline. Its weak spot is the **high post**, the area around the free-throw line, which sits between the two layers.\n\nGet the ball to a player flashing there ([[5]]) and the zone has to collapse on him. When the baseline defender on the side ([[X3]]) steps up to help, the corner shooter behind him is open. Ball movement beats a zone faster than dribbling.",
   spec:{ title:"Attacking the 2-3 zone", sport:"basketball", a:"four_out_one_in", b:"zone_23",
     players:[{id:"5",x:6,y:7}], focus:["5"],
     zones:[{shape:"ellipse",x:0,y:17,w:10,h:6,label:"Soft spot",team:"a",until:2}],
     notes:[{x:-18.5,y:9,text:"Open",step:3}],
     steps:[
      {caption:"A 2-3 zone leaves a soft spot at the free-throw line. The 5 flashes into it.", dur:2, moves:[{id:"5",path:[[3,12],[0,17.5]],kind:"cut"}]},
      {caption:"Ball to the middle: the zone collapses on him.", dur:1.8, moves:[
        {id:"X5",path:[[0,12.5]],kind:"drop",delay:0.3},{id:"X1",path:[[-3,20.5]],kind:"drop"},{id:"X2",path:[[3,20.5]],kind:"drop"},{id:"X3",path:[[-8.5,11]],kind:"drop",delay:0.35}], ball:{to:"5",at:0.1}},
      {caption:"Kick it to the corner X3 just left. Open three.", dur:1.8, moves:[{id:"X3",path:[[-15.5,6]],kind:"drop",delay:0.55}], ball:{to:"4",at:0.15}}
     ]}},
 { id:"horns", title:"Horns", blurb:"Two bigs at the elbows and a pick-your-poison read.",
   text:"**Horns** starts with both bigs at the elbows ([[4]], [[5]]) and shooters in the corners. It's popular because it gives the point guard a screen on either side and spaces the floor.\n\nThe classic option: [[1]] uses one big's screen while the other big **pops** to the top. The defense has to choose between stopping the roll to the rim and closing out on the popper. Either way, somebody's open.",
   spec:{ title:"Horns: roll or pop", sport:"basketball", a:"horns", b:"man", focus:["4","5"],
     notes:[{x:-2,y:33.6,text:"Open 3",step:3}],
     steps:[
      {caption:"Horns: bigs at both elbows, shooters in the corners.", dur:1.6, moves:[]},
      {caption:"The 1 comes off the 5's screen while the 4 pops to the top.", dur:2.2, moves:[
        {id:"5",path:[[4,24],[2.4,27.6]],kind:"screen"},{id:"X5",path:[[4.5,21]],kind:"drop"},
        {id:"1",path:[[4,30.5],[9,25]],kind:"dribble",delay:0.35},{id:"X1",path:[[4.5,23.5]],kind:"drop",delay:0.4},
        {id:"4",path:[[-5,24],[-2,29.5]],kind:"cut",delay:0.2},{id:"X4",path:[[-3,21]],kind:"drop",delay:0.4}]},
      {caption:"Pick your poison: 5 rolls to the rim, and the 4 is open up top.", dur:1.8, moves:[
        {id:"5",path:[[3,14],[1.5,8]],kind:"run"},{id:"X5",path:[[3,12]],kind:"drop"}], ball:{to:"4",at:0.35}}
     ]}}
]};
LESSONS.golf = [
 { id:"golfswing", title:"The golf swing in five positions", blurb:"Address, top, downswing, impact, finish.",
   text:"A good swing is a chain of positions that the body moves through in order. Coaches film it **face-on** (from in front of the golfer) and check a few checkpoints.\n\n- **Address:** knees flexed, weight even, arms hanging, the shaft leaning slightly toward the target.\n- **Takeaway:** the club moves back low and wide, so it's parallel to the ground with the hands at hip height.\n- **Top:** the shoulders have turned about 90 degrees, the lead arm is across the chest, and the club points toward the target.\n- **Downswing and impact:** the lower body starts the move. The hips shift toward the target, the wrists hold their angle (**lag**), and at impact the hands are ahead of the ball.\n- **Finish:** weight on the lead foot, chest facing the target, trail heel up.\n\nWatch the yellow line: that's the path of the club head. A smooth, wide arc is what you're after.",
   spec:{ visual:"body", title:"Golf swing, face-on", backdrop:"grass", ball:{x:0.06,y:0.03},
     figures:[{id:"golfer", view:"front", tool:"club", pose:"golf_address"}],
     steps:[
      {caption:"Address: knees flexed, arms hang, shaft leans slightly toward the target.", dur:1.2, pose:"golf_address"},
      {caption:"Takeaway: low and wide. Club parallel to the ground at hip height.", dur:1.3, pose:"golf_takeaway"},
      {caption:"Top: shoulders turned about 90 degrees, club pointing at the target.", dur:1.4, pose:"golf_top"},
      {caption:"Downswing: hips lead toward the target; the wrists hold their angle.", dur:0.9, pose:"golf_downswing"},
      {caption:"Impact: hands ahead of the ball, weight moving to the lead side.", dur:0.6, pose:"golf_impact", ball:{x:2.4,y:1.1,at:0.6}},
      {caption:"Finish: chest to the target, weight on the lead foot, trail heel up.", dur:1.3, pose:"golf_finish"}
     ]}}
];
