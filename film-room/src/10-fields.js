/* ================= Field sports: coordinates and presets ================= */
const P = arr => arr.map(([id,label,x,y]) => ({id,label,x,y}));
const FB_OL = [["LT","LT",23.07,-1],["LG","LG",24.87,-1],["C","C",26.67,-1],["RG","RG",28.47,-1],["RT","RT",30.27,-1]];
const FB_DL = [["DEL","DE",22.2,1.1],["DTL","DT",25.8,1.1],["DTR","DT",29.3,1.1],["DER","DE",31.4,1.1]];
const SOC_BACK4 = [["GK","GK",34,5],["LB","LB",9,28],["LCB","CB",25,22],["RCB","CB",43,22],["RB","RB",59,28]];

const FIELDS = {
  football: {
    unit:"yards", r:0.84, lw:0.24, x:[-4,57.33], view:[-15,27], flip:true, yLim:[-30,50], minView:14, surface:"dark", wide:true,
    teamName:{a:"Offense", b:"Defense", ref:"Official"},
    a:{
      shotgun_2x2:P([...FB_OL,["QB","QB",26.67,-5],["RB","RB",28.5,-5],["X","X",5,-1],["H","H",12.5,-2],["TE","TE",32.2,-1],["Z","Z",46,-2]]),
      shotgun_trips:P([...FB_OL,["QB","QB",26.67,-5],["RB","RB",24.8,-5],["X","X",5,-1],["TE","TE",32.2,-1],["H","H",39,-2],["Z","Z",46,-2]]),
      i_form:P([...FB_OL,["QB","QB",26.67,-2],["FB","FB",26.67,-5],["RB","RB",26.67,-7.5],["TE","TE",32.2,-1],["X","X",6,-1],["Z","Z",46,-2]]),
      singleback_12:P([...FB_OL,["QB","QB",26.67,-2],["RB","RB",26.67,-7],["TE","TE",32.2,-1],["TE2","TE",21.1,-1],["X","X",6,-2],["Z","Z",47,-2]]),
      pistol:P([...FB_OL,["QB","QB",26.67,-4],["RB","RB",26.67,-7],["TE","TE",32.2,-1],["X","X",6,-1],["H","H",12.5,-2],["Z","Z",46,-2]]),
      empty:P([...FB_OL,["QB","QB",26.67,-5],["X","X",4,-1],["H","H",11,-2],["RB","RB",17,-2],["TE","TE",39,-2],["Z","Z",48,-1]])
    },
    b:{
      nickel_2high:P([...FB_DL,["MIKE","M",25,5],["WILL","W",29.5,5],["NB","NB",12.5,5],["CBL","CB",5,6],["CBR","CB",46,6],["FS","FS",18,13],["SS","SS",35,13]]),
      nickel_1high:P([...FB_DL,["MIKE","M",25,5],["WILL","W",29.5,5],["NB","NB",12.5,5],["CBL","CB",5,7],["CBR","CB",46,7],["FS","FS",26.67,15],["SS","SS",34.5,8]]),
      base_43:P([...FB_DL,["SAM","S",33,4.5],["MIKE","M",26.67,5],["WILL","W",22,5],["CBL","CB",6,7],["CBR","CB",46,7],["FS","FS",20,12],["SS","SS",34,11]]),
      base_34:P([["DEL","DE",24,1.1],["NT","NT",26.67,1.1],["DER","DE",29.4,1.1],["OLBL","OLB",20.6,1.3],["OLBR","OLB",32.9,1.3],["ILBL","ILB",24.5,5],["ILBR","ILB",29,5],["CBL","CB",6,7],["CBR","CB",46,7],["FS","FS",19,13],["SS","SS",34,13]]),
      dime:P([...FB_DL,["MIKE","M",26.67,6],["NB","NB",12.5,5],["DB","DB",40,6],["CBL","CB",5,6],["CBR","CB",46,6],["FS","FS",18,14],["SS","SS",35,14]])
    },
    refs:P([["R","R",31,-12],["U","U",22,-12],["DJ","DJ",-1.6,0],["LJ","LJ",54.9,0],["SJ","SJ",-1.6,20],["FJ","FJ",54.9,20],["BJ","BJ",26.67,25]]),
    ball:"C",
    coords:"x runs across the field from the offense's left sideline (0) to the right sideline (53.3); the ball is at x 26.7; hash marks are drawn for the level of play (pro: x 23.6 and 29.8); officials may stand just outside at x -1.6 or 54.9. y is yards from the line of scrimmage: negative is the offense's backfield, positive is downfield. Team a = offense (moving up the screen), team b = defense. Defender ids ending L/R mean screen left/right. Extra fields: los = absolute yard line of the line of scrimmage (35 = own 35, 80 = opponent 20; default 35), ltg = yards to the first-down line (default 10). Set \"refs\": true to add the officials."
  },
  soccer: {
    unit:"meters", r:1.6, lw:0.42, x:[-4,72], view:[-4,109], flip:true, yLim:[-3,108], minView:25, surface:"dark", mirror:[68,105],
    teamName:{a:"Team A (attacking up)", b:"Team B (attacking down)", ref:"Official"},
    a:{
      "433":P([...SOC_BACK4,["DM","DM",34,33],["LCM","CM",23,43],["RCM","CM",45,43],["LW","LW",9,58],["ST","ST",34,62],["RW","RW",59,58]]),
      "4231":P([...SOC_BACK4,["LDM","DM",27,36],["RDM","DM",41,36],["AM","AM",34,50],["LW","LW",10,56],["RW","RW",58,56],["ST","ST",34,63]]),
      "442":P([...SOC_BACK4,["LM","LM",9,45],["LCM","CM",26,40],["RCM","CM",42,40],["RM","RM",59,45],["LS","ST",28,60],["RS","ST",40,60]]),
      "352":P([["GK","GK",34,5],["LCB","CB",20,23],["CB","CB",34,20],["RCB","CB",48,23],["LWB","WB",6,42],["RWB","WB",62,42],["DM","DM",34,34],["LCM","CM",24,45],["RCM","CM",44,45],["LS","ST",29,60],["RS","ST",39,60]])
    },
    b:{}, refs:null, ball:null,
    coords:"Full pitch in meters. x runs from team a's left touchline (0) to the right touchline (68); y from team a's goal line (0) to team b's goal line (105). Team a attacks up the screen; team b attacks down. Penalty areas reach y 16.5 and 88.5; halfway line y 52.5. Team b presets are team a's mirrored (x' = 68 - x, y' = 105 - y) with ids prefixed b (bGK, bLB...); bLB stands on the screen's right."
  },
  basketball: {
    unit:"feet", r:1.35, lw:0.36, x:[-27,27], view:[-2,49], flip:false, yLim:[-1.5,48], minView:51, surface:"light", fixedView:true, lwRatio:0.27, full:{view:[-2,96], yMax:95.5, grow:1.4},
    teamName:{a:"Offense", b:"Defense", ref:"Official"},
    a:{
      five_out:P([["1","1",0,30],["2","2",17,21],["3","3",-17,21],["4","4",-22,3],["5","5",22,3]]),
      four_out_one_in:P([["1","1",0,30],["2","2",17,21],["3","3",-17,21],["4","4",-22,3],["5","5",5,8]]),
      horns:P([["1","1",0,31],["2","2",22,3],["3","3",-22,3],["4","4",-8,19],["5","5",8,19]]),
      one_four_high:P([["1","1",0,32],["2","2",18,19],["3","3",-18,19],["4","4",-8,19],["5","5",8,19]])
    },
    b:{ man:"computed",
      zone_23:P([["X1","X1",-6,21],["X2","X2",6,21],["X3","X3",-14,8],["X4","X4",14,8],["X5","X5",0,6]]),
      zone_32:P([["X1","X1",0,26],["X2","X2",-13,18],["X3","X3",13,18],["X4","X4",-7,8],["X5","X5",7,8]]) },
    refs:null, ball:"1",
    coords:"Half court in feet. x runs from the offense's left sideline (-25) to the right (25). y is feet from the baseline (0) out to half court (47); the hoop is at (0, 5.25) and the offense (team a, ids 1-5) attacks toward y 0, drawn at the top. Free-throw line y 19; the lane, the three-point line and the arc under the hoop are drawn for the level of play (pro: lane x -8 to 8, three-point line 22 ft in the corners and a 23.75 ft arc). Defenders are X1-X5 (team b). To shoot, send the ball to {\"x\":0,\"y\":5.25}. For a press, a backcourt count or anything that needs both ends, set \"full\": true: y then runs on to the far baseline at 94, with the far hoop at (0, 88.75), and the offense starts near the bottom of the screen."
  },
  baseball: {
    unit:"feet", r:7.5, lw:1.2, x:[-245,245], view:[-28,168], flip:true, yLim:[-30,420], minView:100, surface:"dark", xFit:1.3,
    teamName:{a:"Batting team", b:"Fielding team", ref:"Umpire"},
    a:{
      batter:P([["B","B",-8,2]]),
      runner_on_first:P([["B","B",-8,2],["R1","R1",70,60]]),
      runners_on_corners:P([["B","B",-8,2],["R1","R1",70,60],["R3","R3",-66,56]]),
      bases_loaded:P([["B","B",-8,2],["R1","R1",70,60],["R2","R2",8,128],["R3","R3",-66,56]])
    },
    b:{
      standard:P([["P","P",0,60.5],["C","C",0,-9],["1B","1B",60,88],["2B","2B",34,140],["SS","SS",-34,140],["3B","3B",-60,88],["LF","LF",-145,265],["CF","CF",0,320],["RF","RF",145,265]]),
      infield_in:P([["P","P",0,60.5],["C","C",0,-9],["1B","1B",52,74],["2B","2B",24,104],["SS","SS",-24,104],["3B","3B",-52,74],["LF","LF",-135,245],["CF","CF",0,300],["RF","RF",135,245]])
    },
    refs:P([["HP","HP",0,-22],["U1","U1",80,58],["U2","U2",-28,150],["U3","U3",-80,58]]),
    ball:"P",
    coords:"Feet, top-down, home plate at (0,0) with the outfield up the screen. First base (63.6,63.6), second (0,127.3), third (-63.6,63.6), pitcher's rubber (0,60.5). Foul lines run at 45 degrees; the fence is about 330 ft down the lines and 400 ft to center. Team a = batting team (batter B, runners R1-R3), team b = fielders. Set \"refs\": true for umpires. For a youth game add \"diamond\": 60 and use the 60-ft field: first base (42.4,42.4), second (0,84.9), third (-42.4,42.4), rubber (0,46), fence about 200 ft; presets shrink with it."
  },
  hockey: {
    unit:"feet", r:2.6, lw:0.6, x:[-6,91], view:[95,205], flip:true, yLim:[-3,203], minView:50, surface:"light",
    teamName:{a:"Team A (attacking up)", b:"Team B (attacking down)", ref:"Official"},
    a:{
      offensive_zone:P([["C","C",42.5,150],["LW","LW",14,166],["RW","RW",71,166],["LD","LD",18,130],["RD","RD",67,130],["G","G",42.5,14]]),
      breakout:P([["G","G",42.5,14],["LD","LD",24,18],["RD","RD",62,22],["C","C",42.5,45],["LW","LW",7,62],["RW","RW",78,62]]),
      power_play_umbrella:P([["C","C",62,170],["LW","LW",22,170],["RW","RW",42.5,182],["LD","LD",42.5,132],["RD","RD",70,138],["G","G",42.5,14]])
    },
    b:{
      zone_defense:P([["bG","G",42.5,186],["bLD","D",53,176],["bRD","D",32,176],["bC","C",42.5,160],["bLW","W",62,140],["bRW","W",23,140]]),
      forecheck_212:P([["bC","C",30,26],["bLW","W",58,40],["bRW","W",20,60],["bLD","D",58,92],["bRD","D",27,92],["bG","G",42.5,186]]),
      penalty_kill_box:P([["bG","G",42.5,186],["bLD","D",52,177],["bRD","D",33,177],["bC","C",52,158],["bRW","W",33,158]])
    },
    refs:null, ball:null,
    coords:"Feet. x runs across the rink from team a's left boards (0) to the right boards (85). y runs from team a's end boards (0) to the far end boards (200). Team a attacks up the screen toward the goal at (42.5, 189); team b's goal is at (42.5, 11). Blue lines at y 75 and 125, center red line y 100, faceoff circles at x 20.5 and 64.5 (y 31 and 169). Team b ids start with b. The ball here is the puck."
  },
  volleyball: {
    unit:"meters", r:0.42, lw:0.075, x:[-3,12], view:[-3,21], flip:true, yLim:[-2.8,20.8], minView:10, surface:"dark", mirror:[9,18],
    teamName:{a:"Near team", b:"Far team", ref:"Official"},
    a:{
      base_rotation:P([["S","S",7,2],["OPP","OP",7,7],["MB","MB",4.5,7],["OH","OH",2,7],["OH2","OH",2,2],["L","L",4.5,2]]),
      serve_receive:P([["OH","OH",1.8,4.4],["L","L",4.5,3.8],["OH2","OH",7.2,4.4],["S","S",7.8,7.9],["MB","MB",4.5,8.2],["OPP","OP",1.0,8.1]]),
      attack_coverage:P([["S","S",6.2,7.6],["OH","OH",1.5,7.4],["MB","MB",3.6,6.6],["OPP","OP",7.5,6.2],["L","L",2.6,5.4],["OH2","OH",4.5,3.2]])
    },
    b:{
      base_defense:P([["bOH","OH",7.2,9.7],["bMB","MB",4.5,9.7],["bOPP","OP",1.8,9.7],["bL","L",4.5,16],["bOH2","OH",7.6,15.2],["bS","S",1.4,15.2]])
    },
    refs:null, ball:null,
    coords:"Indoor court in meters. x runs across from the near team's left sideline (0) to the right (9). y runs from the near end line (0) to the far end line (18); the net is at y 9 and the attack lines at y 6 and 12. Team a is the near team; team b presets mirror team a's (x' = 9 - x, y' = 18 - y, ids prefixed b) unless named."
  },
  tennis: {
    unit:"meters", r:0.6, lw:0.08, x:[-4.5,15.47], view:[-6,29.8], flip:true, yLim:[-5.5,29.3], minView:12, surface:"dark",
    teamName:{a:"Near player", b:"Far player", ref:"Official"},
    a:{ serve_deuce:P([["A","A",6.3,-0.4]]), serve_ad:P([["A","A",4.6,-0.4]]), baseline:P([["A","A",5.5,-1]]), net:P([["A","A",5.5,8.5]]),
        doubles_serve:P([["A","A",7.2,-0.4],["A2","A2",3.2,8.2]]) },
    b:{ return_deuce:P([["B","B",2.2,24.6]]), return_ad:P([["B","B",8.8,24.6]]), baseline:P([["B","B",5.5,24.8]]), net:P([["B","B",5.5,15.3]]),
        doubles_return:P([["B","B",2.0,24.4],["B2","B2",7.6,17.8]]) },
    refs:null, ball:null,
    coords:"Meters. x runs across the court from the near player's left doubles sideline (0) to the right (10.97); singles sidelines at x 1.37 and 9.6; center line x 5.49. y runs from the near baseline (0) to the far baseline (23.77); net at y 11.89; service lines at y 5.49 and 18.29. Team a = near player(s) (A, A2), team b = far player(s) (B, B2)."
  },
  rugby: {
    unit:"meters", r:1.5, lw:0.4, x:[-4,74], view:[-12,112], flip:true, yLim:[-10,110], minView:30, surface:"dark",
    teamName:{a:"Attack (up)", b:"Defense", ref:"Referee"},
    a:{
      backline_attack:P([["9","9",38,48],["10","10",30,44],["12","12",23,42],["13","13",16,41],["11","11",6,40],["15","15",26,36],["14","14",62,42],["7","7",40,51],["6","6",43,50],["8","8",46,47]]),
      lineout:P([["2","2",-1,40],["4","4",5,40],["5","5",9,40],["6","6",13,40],["9","9",16,37],["10","10",24,32],["12","12",32,30],["13","13",40,28],["14","14",56,27],["15","15",30,22]])
    },
    b:{
      flat_defense:P([["b7","7",37,54],["b6","6",44,54],["b10","10",29,55],["b12","12",22,55],["b13","13",15,56],["b14","14",6,57],["b11","11",62,56],["b9","9",41,58],["b15","15",35,78]]),
      lineout_defense:P([["b2","2",-1,43],["b4","4",5,42],["b5","5",9,42],["b6","6",13,42],["b9","9",16,45],["b10","10",24,50],["b12","12",32,50],["b13","13",40,50],["b11","11",56,50],["b15","15",35,72]])
    },
    refs:null, ball:"9",
    coords:"Meters. x runs across from the attack's left touchline (0) to the right (70). y runs along the field: team a attacks up the screen toward the try line at y 100 (dead-ball line 110); their own try line is y 0. 22 m lines at 22 and 78, halfway 50, 10 m lines at 40 and 60. Team a = attack (ids are jersey numbers), team b = defense (ids b + number)."
  }
};
/* baseball on a 60-ft diamond (youth): a board sets "diamond": 60 and writes real feet on the smaller field.
   Bases (42.4,42.4) (0,84.9) (-42.4,42.4), rubber at 46 ft, fence about 200 ft. Presets shrink with the bases. */
FIELDS.baseball.base = 90; FIELDS.baseball.rubber = 60.5; FIELDS.baseball.fence = [330, 70];
FIELDS.baseball60 = (() => {
  const B = FIELDS.baseball, k = 60/90;
  /* outfielders play about 150 ft deep in front of a 200-ft fence */
  const OF = new Set(["LF","CF","RF"]);
  const shrink = list => list.map(p => { const f = OF.has(p.id) ? 0.5 : k; return {...p, x: Math.round(p.x*f*10)/10, y: p.id === "P" ? 46 : Math.round(p.y*f*10)/10}; });
  const each = o => Object.fromEntries(Object.entries(o).map(([n, l]) => [n, shrink(l)]));
  return {...B, base:60, rubber:46, fence:[200, 12], r:5, lw:0.85, x:[-160,160], view:[-19,112], yLim:[-20,250], minView:68,
    /* no leadoffs here: runners start on their bases */
    a: Object.fromEntries(Object.entries(each(B.a)).map(([n, l]) => [n, l.map(p => ({...p, ...({R1:{x:42.4,y:42.4}, R2:{x:0,y:84.9}, R3:{x:-42.4,y:42.4}}[p.id] || {})}))])), b: each(B.b), refs: shrink(B.refs).map(p => p.id === "HP" ? {...p, y:-15} : p),
    coords:"Feet, top-down, on a 60-ft youth diamond: home plate at (0,0), first base (42.4,42.4), second (0,84.9), third (-42.4,42.4), pitcher's rubber (0,46). Foul lines run at 45 degrees; the fence is about 200 ft away. Team a = batting team (batter B, runners R1-R3), team b = fielders. Set \"refs\": true for umpires."};
})();
/* Markings that differ by level of play. A sport names its own levels; these three sets of lines cover them. */
const LINES = ["hs","college","pro"];
const linesFor = label => /youth|high school|club|weekend|beginner/i.test(label || "") ? "hs" : /college/i.test(label || "") ? "college" : "pro";
/* for lesson writers (dev/board-format.js): the lines at a level, where they are not the pro ones */
FIELDS.football.linesText = {hs:"At this level the hash marks split the field in thirds: x 17.8 and 35.6.", college:"At this level the hash marks are at x 20 and 33.3."};
FIELDS.basketball.linesText = {hs:"At this level the lane is 12 ft wide (x -6 to 6), the three-point line is a 19.75 ft arc and there is no arc under the hoop.", college:"At this level the lane is 12 ft wide (x -6 to 6), the three-point line is a 22.15 ft arc (21.65 ft in the corners) and there is a 4 ft arc under the hoop."};
/* soccer on a small-sided youth pitch: a board sets "pitch": "7v7" or "9v9" and writes real meters on the smaller field.
   Dots and lines shrink with the pitch, so a board looks the same size on screen. */
FIELDS.soccer.pitch = {w:68, l:105, pa:[40.32,16.5], ga:[18.32,5.5], goal:7.32, mark:11, circle:9.15, arc:9.15, buildOut:null};
const smallPitch = (P, what) => { const k = P.w/68, S = FIELDS.soccer;
  return {...S, pitch:P, r:Math.round(S.r*k*100)/100, lw:Math.round(S.lw*k*100)/100, x:[-4*k, P.w+4*k], view:[-4*k, P.l+4*k], yLim:[-3*k, P.l+3*k], minView:Math.round(25*k), mirror:[P.w,P.l], a:{}, b:{},
    coords:`A small-sided youth pitch (${what}) in meters. x runs from team a's left touchline (0) to the right touchline (${P.w}); y from team a's goal line (0) to team b's goal line (${P.l}). Team a attacks up the screen; team b attacks down. Penalty areas reach y ${P.pa[1]} and ${Math.round((P.l-P.pa[1])*10)/10}; halfway line y ${P.l/2}.${P.buildOut ? ` Build-out lines at y ${P.buildOut[0]} and ${P.buildOut[1]}.` : ""} There are no presets on this pitch: place every player with x and y.`}; };
FIELDS.soccer7 = smallPitch({w:36, l:55, pa:[22,11], ga:[7.3,3.7], goal:3.7, mark:9.1, circle:7.3, arc:0, buildOut:[19.25,35.75]}, "7 a side");
FIELDS.soccer9 = smallPitch({w:46, l:69, pa:[33,12.8], ga:[11,4.6], goal:5.6, mark:9.1, circle:7.3, arc:0, buildOut:null}, "9 a side");
/* the field a board is drawn on: FIELDS[sport], or a variant the board asks for */
function fieldFor(sportKey, spec){
  if (sportKey === "baseball" && spec && Number(spec.diamond) === 60) return FIELDS.baseball60;
  if (sportKey === "soccer" && spec && spec.pitch === "7v7") return FIELDS.soccer7;
  if (sportKey === "soccer" && spec && spec.pitch === "9v9") return FIELDS.soccer9;
  return FIELDS[sportKey];
}

FIELDS.rugby.coords = "Meters. x runs across from the attacking team's left touchline (0) to the right (70). Team a attacks up the screen toward the try line at y 100 (dead-ball line at 110); their own try line is y 0. 22 m lines at y 22 and 78, halfway 50, 10 m lines at 40 and 60. Team a = attack (ids are jersey numbers), team b = defense (ids are b + number).";

/* Swimming: a pool seen from above and turned sideways, the way an overhead race graphic shows it. x runs along the pool from the
   start wall (0) to the turn wall (25 or 50); y runs across it in lanes 2.5 units wide, with the lane nearest the bottom of the screen
   on the swimmers' right as they face the course from the start end. The pool is picked per board ("pool"). */
const POOLS = {
  "25y6": {unit:"yards", len:25, lanes:[1,2,3,4,5,6], mark15:16.4},
  "25y8": {unit:"yards", len:25, lanes:[1,2,3,4,5,6,7,8], mark15:16.4},
  "50m": {unit:"meters", len:50, lanes:[0,1,2,3,4,5,6,7,8,9], mark15:15}
};
const LANE_W = 2.5;
const laneY = (pool, n) => (POOLS[pool].lanes.indexOf(n) + 0.5) * LANE_W;
const onBlocks = (pool, ids) => P(POOLS[pool].lanes.map(n => [(ids || "L") + n, (ids || "L") + n, -1.1, laneY(pool, n)]));
FIELDS.swimming = {
  unit:"meters", r:0.82, lw:0.2, x:[-6,56], view:[-2.6,17.6], flip:true, yLim:[-3.4,28.4], minView:6, surface:"dark", pool:true,
  teamName:{a:"Swimmer", b:"Other team", ref:"Official"},
  a:{ blocks_25y6:onBlocks("25y6"), blocks_25y8:onBlocks("25y8"), blocks_50m:onBlocks("50m") },
  b:{}, refs:null, ball:null,
  coords:"A pool seen from above, turned sideways: swimmers start at the left wall and race to the right. Pick the pool with \"pool\": \"25y6\" (25 yards, 6 lanes numbered 1-6), \"25y8\" (25 yards, lanes 1-8) or \"50m\" (50 meters, lanes 0-9). Match the level: high school and college race in 25-yard pools, the Olympics in a 50 m pool. x is distance from the start wall in the pool's own unit (0 to 25 or 0 to 50; the deck behind the blocks goes to x -4.5, beyond the far wall to len + 3.5). y runs across the pool: each lane is 2.5 wide and the lane at the bottom of the screen is the lowest number. Lane centres: y = 1.25 + 2.5 * k, where k counts lanes from the lowest number (25-yard pools: lane 1 at y 1.25, lane 4 at 8.75, lane 6 at 13.75, lane 8 at 18.75; 50 m: lane 0 at 1.25, lane 4 at 11.25, lane 9 at 23.75). The deck runs 2.6 below y 0 and 2.6 above the last lane: officials stand there (team \"ref\"). Drawn for you: lane ropes, the 15 m marks (x 15 and 35 in the 50 m pool; x 16.4 and 8.6 in a 25-yard pool), backstroke flags 5 from each wall, touchpads and blocks. A swimmer on a block stands at x -1.1; in the water x 0 to len. \"span\": [xMin, xMax] zooms along the pool (at least 8 long), e.g. [-4.5, 18] for the start and the first 15 m; \"view\": [yMin, yMax] zooms across to some lanes. Moves: kind \"route\" (solid) = swimming on the surface, \"drop\" (dashed) = underwater off a start or a wall, \"motion\" = walking on deck. Steps are not real time: a step may cover a whole length. No ball."
};

/* Track: a running track seen from above, the way a stadium camera on the roof sees it. The home straight is at the bottom and runners go
   anticlockwise, so they run left to right along the home straight into the finish line at its right end. Boards are written in TRACK
   coordinates, not x/y: "x" is metres run along lane 1 from the finish line (0 = finish, 100 = end of the first bend, 200 = the 200 m start,
   400 = back at the finish; negative = the home straight before the finish and the chute behind it, down to -130), "y" is the lane
   (1 = middle of lane 1, 8 = middle of lane 8, 0.5 = the inside kerb, 8.5 = the outside edge; below 0.5 is the infield, above 8.5 outside
   the track). A runner at the same x in another lane stands level with lane 1 across the track. buildBoard turns these into
   world metres (TRACK_XY) and bends every path around the curves. */
const OVALS = {
  "400": {len:400, S:84.39, R:36.5, lw:1.22, lanes:8, m1:0.3, chute:130, run:18},
  "200": {len:200, S:45.02, R:17.2, lw:1.0, lanes:6, m1:0.3, chute:0, run:0}
};
const OVAL_B = o => Math.PI * (o.R + o.m1);                       // a bend, measured along lane 1
const OVAL_RM = (o, k) => o.R + o.lw*(k-1) + (k === 1 ? o.m1 : 0.2);   // the measurement line of lane k
function TRACK_XY(o, s, y){
  const B = OVAL_B(o), S = o.S, r = o.R + o.lw*(y - 0.5);
  if (s < 0 && s >= -(S + o.chute)) return [S/2 + s, -r];          // home straight and the chute behind it
  s = ((s % o.len) + o.len) % o.len;
  if (s < B) { const a = -Math.PI/2 + s/B*Math.PI; return [S/2 + r*Math.cos(a), r*Math.sin(a)]; }
  if (s < B + S) return [S/2 - (s - B), r];
  if (s < 2*B + S) { const a = Math.PI/2 + (s - B - S)/B*Math.PI; return [-S/2 + r*Math.cos(a), r*Math.sin(a)]; }
  return [-S/2 + (s - 2*B - S), -r];
}
/* where a runner stands who has run f metres along lane k's own measurement line from the finish line (wraps each lap of that lane) */
function TRACK_LANE_S(o, k, f){
  const Bk = Math.PI*OVAL_RM(o,k), B = OVAL_B(o), S = o.S, Lk = 2*S + 2*Bk;
  f = ((f % Lk) + Lk) % Lk;
  if (f < Bk) return f/Bk*B;
  if (f < Bk + S) return B + (f - Bk);
  if (f < 2*Bk + S) return B + S + (f - Bk - S)/Bk*B;
  return 2*B + S + (f - 2*Bk - S);
}
const OVAL_LAP = (o, k) => 2*o.S + 2*Math.PI*OVAL_RM(o,k);
/* published staggers (metres ahead of lane 1 along each lane) for starts whose runners do not stay in lanes the whole lap */
const STAGGER_800 = [0, 0, 3.526, 7.384, 11.260, 15.151, 19.061, 22.989, 26.933];
const STAGGER_4X400 = [0, 0, 10.564, 22.088, 33.630, 45.185, 56.761, 68.355, 79.965];
/* where each lane starts for a race of this length (track x), on the outdoor track */
function TRACK_START(o, k, race){
  if (race === 800) return TRACK_LANE_S(o, k, STAGGER_800[k] || 0);
  if (race === "4x400") return TRACK_LANE_S(o, k, STAGGER_4X400[k] || 0);
  if (race === 100) return -100;
  if (race === 110) return -110;
  return TRACK_LANE_S(o, k, OVAL_LAP(o,k) - race);   // 200, 300, 400: in lanes all the way
}
const TRACK_P = (race, n, pre) => Array.from({length:n}, (_, i) => { const k = i + 1; return {id:(pre || "L") + k, label:String(k), x:TRACK_START(OVALS["400"], k, race), y:k}; });
FIELDS.track = {
  unit:"meters", r:1.0, lw:0.3, x:[-100,100], view:[-56,56], flip:true, yLim:[-60,60], minView:10, surface:"dark", track:true, fixedView:true,
  teamName:{a:"Runner", b:"Other runners", ref:"Official"},
  a:{ start100:TRACK_P(100, 8), start200:TRACK_P(200, 8), start400:TRACK_P(400, 8), start800:TRACK_P(800, 8), start4x400:TRACK_P("4x400", 8) },
  b:{}, refs:null, ball:null,
  coords:"A 400 m track seen from above. The home straight is at the bottom; runners go anticlockwise, left to right along the home straight into the finish line at its right end. Write every position in TRACK coordinates: x = metres run along lane 1 from the finish line (0 finish, 0-115.6 the first bend, 115.6-200 the back straight, 200 the 200 m start where the second bend begins, 200-315.6 the second bend, 315.6-400 the home straight; negative = before the finish on the home straight, -100 the 100 m start, -110 the 110 m hurdles start, down to -130 in the chute). x may go past 400 for later laps. y = lane: 1 to 8 is the middle of each lane, 0.5 the inside kerb, 8.5 the outside edge, below 0.5 the infield, 9 to 11 outside the track where officials stand. A runner in lane 6 at x 50 is level with lane 1's x 50. Paths are bent around the curves for you, so a path [[0,1],[400,1]] runs one lap. Lane starts as track x for lanes 1 to 8 (staggered, so each lane runs the same distance): 200 m 200, 203.4, 206.9, 210.2, 213.3, 216.2, 219.0, 221.6; 400 m 0, 6.8, 13.8, 20.4, 26.6, 32.4, 37.9, 43.1; 800 m 0, 3.4, 6.9, 10.3, 13.4, 16.4, 19.2, 21.9; 4x400 leg 1 0, 10.3, 20.8, 30.7, 40.0, 48.8, 57.1, 65.0. Presets for team a: start100, start200, start400, start800, start4x400 (ids L1-L8, labelled 1-8). \"span\": [xFrom, xTo] zooms to that stretch of track (default: everyone on the board); [-20, 420] shows the whole track. \"marks\": a list of lines to draw: \"stagger200\", \"stagger400\", \"stagger800\", \"stagger4x400\", \"zones4x100\" (30 m exchange zones), \"zones4x400\", \"break\" (the 800 m and 4x400 break line), \"hurdles110\", \"hurdles100\", \"hurdles400\", \"hurdles300\", or {\"mark\":\"waterfall\",\"x\":start} and {\"mark\":\"group\",\"x\":start,\"ahead\":metres} for a curved distance start and a two-group start (the outer group starts \"ahead\" metres further on, default 6). \"oval\": \"200\" draws a 200 m indoor track with 6 lanes instead (the same coordinates, one lap is 200; the break line comes after two bends). Any mark can be written {\"mark\":name,\"lanes\":[4]} to draw it in some lanes only. Zones: x and y are the middle in track coordinates, w is metres along the track, h is lanes. The ball is the baton."
};

/* Lacrosse: the ten-a-side field game, 110 by 60 yards. A settled offense is six on six in one end, so the line-ups for it
   carry only the six who are in the picture; the face-off and the clear carry all ten. */
FIELDS.lacrosse = {
  unit:"yards", r:1.25, lw:0.34, x:[-4,64], view:[66,112.5], flip:true, yLim:[-2.5,112.5], minView:30, surface:"dark", mirror:[60,110],
  teamName:{a:"Team A (attacking up)", b:"Team B (attacking down)", ref:"Official"},
  a:{
    set_222:P([["M1","M1",20,77],["M2","M2",40,77],["M3","M3",33,90],["A3","A3",27,90],["A1","A1",20,101],["A2","A2",40,101]]),
    set_132:P([["M1","M1",30,75],["M2","M2",11,86],["M3","M3",49,86],["A3","A3",30,89.5],["A1","A1",21,102],["A2","A2",39,102]]),
    set_141:P([["M1","M1",30,75],["A1","A1",9,91],["M2","M2",27,90],["M3","M3",33,90],["A2","A2",51,91],["A3","A3",30,103]]),
    set_231:P([["M1","M1",20,77],["M2","M2",40,77],["A1","A1",9,90],["M3","M3",30,89.5],["A2","A2",51,90],["A3","A3",30,103]]),
    face_off:P([["G","G",30,16.5],["D1","D1",16,27],["D2","D2",30,25],["D3","D3",44,27],["M1","M1",10,54.2],["M2","M2",30,54.2],["M3","M3",50,54.2],["A1","A1",17,80.8],["A2","A2",30,82.5],["A3","A3",43,80.8]]),
    clear:P([["G","G",30,18],["D1","D1",7,20],["D2","D2",53,20],["D3","D3",30,33],["M1","M1",8,45],["M2","M2",30,50],["M3","M3",52,45],["A1","A1",14,62],["A2","A2",30,66],["A3","A3",46,62]])
  },
  b:{ man:"computed",
    zone:P([["bD1","D1",22,93],["bD2","D2",38,93],["bD3","D3",30,91],["bM1","M1",20,82],["bM2","M2",30,80],["bM3","M3",40,82],["bG","G",30,94.2]]),
    ride:P([["bA1","A1",18,24],["bA2","A2",42,24],["bA3","A3",30,30],["bM1","M1",12,50],["bM2","M2",30,53],["bM3","M3",48,50],["bD1","D1",16,72],["bD2","D2",30,76],["bD3","D3",44,72],["bG","G",30,94.2]]) },
  /* man to man: a defender 2.2 yards goal side of each attacker, and the goalie in the crease */
  guard:{goal:[30,95], d:2.2, pairs:[["A1","bD1","D1"],["A2","bD2","D2"],["A3","bD3","D3"],["M1","bM1","M1"],["M2","bM2","M2"],["M3","bM3","M3"]], add:[{id:"bG", label:"G", x:30, y:94.2}],
    text:"bD1 to bD3 on A1 to A3 and bM1 to bM3 on M1 to M3, each 2.2 yards goal side of their player, with the goalie bG in the crease"},
  refs:null, ball:"M1",
  coords:"Yards, a 110 by 60 yard field. x runs across from team a's left sideline (0) to the right (60); y from team a's own end line (0) to the far end line (110). Team a attacks up the screen toward the goal at (30, 95), which sits in a crease 3 yards in radius that attackers stay out of; team a's own goal is at (30, 15). Midfield line y 55, with the face-off spot at (30, 55); restraining lines y 35 and 75; wing lines at x 10 and 50. Behind the goal (y above 95) is in play: the spot at about (30, 103) is called X. Team a: goalie G, defenders D1-D3, midfielders M1-M3, attackers A1-A3. Team b ids start with b (bD1, bM1, bA1, bG). Ten a side on the whole field; a settled offense is six on six plus the goalie in one end, so list only the players in the picture."
};

/* Ultimate: 110 by 40 yards, a 70-yard playing field with a 20-yard end zone at each end. Seven a side. The ball is the disc. */
FIELDS.ultimate = {
  unit:"yards", r:1.35, lw:0.33, x:[-4,44], view:[36,80], flip:true, yLim:[-2,112], minView:30, surface:"dark", mirror:[40,110],
  teamName:{a:"Offense (attacking up)", b:"Defense", ref:"Observer"},
  a:{
    vertical_stack:P([["H1","H1",20,44],["H2","H2",11,41],["H3","H3",20,54],["C1","C1",20,59],["C2","C2",20,64],["C3","C3",20,69],["C4","C4",20,74]]),
    horizontal_stack:P([["H1","H1",20,42],["H2","H2",8,44],["H3","H3",32,44],["C1","C1",5,58],["C2","C2",15,58],["C3","C3",25,58],["C4","C4",35,58]]),
    side_stack:P([["H1","H1",20,44],["H2","H2",30,41],["H3","H3",6,52],["C1","C1",6,57],["C2","C2",6,62],["C3","C3",6,67],["C4","C4",24,62]]),
    end_zone:P([["H1","H1",20,80],["H2","H2",30,77],["H3","H3",10,78],["C1","C1",20,93],["C2","C2",20,97],["C3","C3",20,101],["C4","C4",20,105]]),
    goal_line:P([["C1","C1",4,21],["C2","C2",9.5,21],["H2","H2",15,21],["H1","H1",20,21],["H3","H3",25,21],["C3","C3",30.5,21],["C4","C4",36,21]])
  },
  b:{ person:"computed",
    zone_cup:P([["CUP1","CUP",16.4,45.6],["CUP2","CUP",20,47.4],["CUP3","CUP",23.6,45.6],["WL","WL",7,56],["WR","WR",33,56],["MID","MID",20,58],["DEEP","DEEP",20,76]]) },
  /* person defense: a defender 1.8 yards downfield of each player */
  guard:{off:[0,1.8], pairs:["H1","H2","H3","C1","C2","C3","C4"].map(n => [n, "b"+n, n]), text:"bH1 to bH3 and bC1 to bC4, each 1.8 yards downfield of the player they guard"},
  refs:null, ball:"H1",
  coords:"Yards, a 110 by 40 yard field: a 70 yard playing field with a 20 yard end zone at each end. x runs across from the offense's left sideline (0) to the right (40); y from the back of team a's own end zone (0) to the back of the end zone they attack (110). Goal lines at y 20 and 90; brick marks at (20, 40) and (20, 70). Team a = offense, attacking up the screen: handlers H1-H3, cutters C1-C4. Team b = defense: in person defense bH1-bH3 and bC1-bC4 guard the same-numbered player; the cup zone is CUP1-CUP3 (the cup around the disc), WL and WR (wings), MID and DEEP. Seven a side. The ball is the disc; a catch in the end zone (y 90 to 110) is a goal."
};

/* Team handball: a 40 by 20 m court, seven a side. The goal area (the 6 m line) and the free-throw line (9 m) are a straight piece
   in front of the 3 m goal and a quarter circle around each post. */
FIELDS.handball = {
  unit:"meters", r:0.62, lw:0.17, x:[-2.5,22.5], view:[17,42.2], flip:true, yLim:[-2,42], minView:14, surface:"dark", mirror:[20,40],
  teamName:{a:"Attack (up)", b:"Defense", ref:"Referee"},
  a:{
    "attack_3-3":P([["GK","GK",10,1.2],["LW","LW",1.3,37.6],["LB","LB",4,29.5],["CB","CB",10,28],["RB","RB",16,29.5],["RW","RW",18.7,37.6],["PV","PV",10,32.6]]),
    "attack_2-4":P([["GK","GK",10,1.2],["LW","LW",1.3,37.6],["LB","LB",5.5,29],["RB","RB",14.5,29],["RW","RW",18.7,37.6],["PV","PV",7,33],["CB","CB",13,33]]),
    fast_break:P([["GK","GK",10,2.5],["LW","LW",1.8,24],["RW","RW",18.2,24],["LB","LB",5,13],["CB","CB",10,11],["RB","RB",15,13],["PV","PV",10,17]]),
    throw_off:P([["GK","GK",10,1.2],["CB","CB",10,19.5],["LB","LB",5,18.5],["RB","RB",15,18.5],["LW","LW",1.5,19],["RW","RW",18.5,19],["PV","PV",8,17.4]])
  },
  b:{
    "defense_6-0":P([["D1","D1",2.3,37.7],["D2","D2",4.3,34.9],["D3","D3",7.5,33.5],["D4","D4",12.5,33.5],["D5","D5",15.7,34.9],["D6","D6",17.7,37.7],["bGK","GK",10,39.3]]),
    "defense_5-1":P([["D1","D1",2.3,37.7],["D2","D2",5.2,34.3],["D3","D3",10,33.7],["D4","D4",10,30.3],["D5","D5",14.8,34.3],["D6","D6",17.7,37.7],["bGK","GK",10,39.3]]),
    "defense_3-2-1":P([["D1","D1",2.6,37.2],["D2","D2",5.6,32.4],["D3","D3",10,33.7],["D4","D4",10,29.9],["D5","D5",14.4,32.4],["D6","D6",17.4,37.2],["bGK","GK",10,39.3]])
  },
  refs:P([["R1","R",4,23],["R2","R",15.6,40.9]]),
  ball:"CB",
  coords:"Meters, a 40 by 20 m court. x runs across from the attack's left sideline (0) to the right (20); y from team a's own goal line (0) to the goal line they attack (40). Team a attacks up the screen toward the goal at (10, 40), 3 m wide (x 8.5 to 11.5); their own goal is at (10, 0). The goal area is inside the 6 m line: straight at y 34 in front of the goal, curving round to the goal line at x 2.5 and 17.5. Only the keeper stands in it, though a shooter may jump in over it. The free-throw line (9 m, dashed) is at y 31 in front of the goal; the 7 m mark is at (10, 33); the center line is y 20. Team a: keeper GK, wings LW and RW, backs LB, CB and RB, pivot PV. Team b: defenders D1 to D6 counted from the screen's left, keeper bGK. Seven a side. To shoot, send the ball to a spot in the goal, such as {\"x\":9,\"y\":40}. Set \"refs\": true for the two referees."
};

/* Cricket: the whole ground from above, in meters, with the pitch in the middle. The striker's wicket is at the top and the bowler
   runs up the screen, so a right-hander's off side is the screen's left. A fielder is placed by the angle from the line straight
   back down the pitch (toward the off side) and the distance from the striker; "deep" is four meters in from the rope.
   The picture zooms from the whole ground to the pitch and the close catchers, so the dots are sized to the view, as in golf. */
const CK_O = [0, 8.8], CK_B = [66, 72];
const CK_AT = (deg, d) => { const a = deg*Math.PI/180; return [Math.round(-d*Math.sin(a)*10)/10, Math.round((CK_O[1] - d*Math.cos(a))*10)/10]; };
const CK_DEEP = deg => { const a = deg*Math.PI/180, ux = -Math.sin(a), uy = -Math.cos(a), ex = CK_B[0]-4, ey = CK_B[1]-4;
  const A = ux*ux/(ex*ex) + uy*uy/(ey*ey), Bq = 2*CK_O[1]*uy/(ey*ey), C = CK_O[1]*CK_O[1]/(ey*ey) - 1, t = (-Bq + Math.sqrt(Bq*Bq - 4*A*C))/(2*A);
  return [Math.round(ux*t*10)/10, Math.round((CK_O[1] + uy*t)*10)/10]; };
const CK_SPOTS = {
  "1S":[-5.4,27.6], "2S":[-10.2,26.4], "3S":[-15,24.6], GLY:[-20,19], PT:CK_AT(95,24), CV:CK_AT(68,25), XC:CK_AT(48,26), MOF:CK_AT(22,30), MON:CK_AT(-22,30),
  MW:CK_AT(-58,25), SQ:CK_AT(-92,24), SFL:CK_AT(-135,22), SLG:CK_AT(-65,4), SP:CK_AT(65,4), LSL:CK_AT(-158,9),
  "3M":CK_DEEP(152), FL:CK_DEEP(-150), DSQ:CK_DEEP(-97), DMW:CK_DEEP(-55), LON:CK_DEEP(-17), LOF:CK_DEEP(17), DCV:CK_DEEP(68), DPT:CK_DEEP(97)
};
/* a field: the bowler at the top of the run-up, the keeper back (to pace) or up at the stumps (to spin), and nine fielders */
const CK_FIELD = (spin, names) => P([["BWL","BWL",...(spin ? [-2.6,-17] : [-3,-30])], ["WK","WK",...(spin ? [-0.6,12.4] : [-0.4,27.6])],
  ...names.map(n => [n, n, ...(spin && n === "1S" ? [-3.6,14.2] : CK_SPOTS[n])])]);
FIELDS.cricket = {
  unit:"meters", r:2.1, rScale:0.02, rMin:0.6, rMax:3, lwRatio:0.28, lw:0.6, x:[-80,80], view:[-78,78], flip:true, yLim:[-78,78], minView:36, surface:"dark", xFit:1, xCenter:true,
  teamName:{a:"Batting side", b:"Fielding side", ref:"Umpire"},
  a:{ batters:P([["S","S",0.9,8.6],["NS","NS",2.8,-9.2]]) },
  b:{
    pace_attacking:CK_FIELD(false, ["1S","2S","3S","GLY","CV","MOF","MON","SQ","FL"]),
    ring_field:CK_FIELD(false, ["PT","CV","MOF","MON","MW","3M","DCV","DSQ","FL"]),
    powerplay:CK_FIELD(false, ["1S","PT","CV","MOF","MON","MW","SQ","3M","FL"]),
    death_overs:CK_FIELD(false, ["PT","CV","MW","SFL","3M","LOF","LON","DMW","DSQ"]),
    spin_attacking:CK_FIELD(true, ["1S","SLG","SP","PT","CV","MOF","MON","MW","DSQ"]),
    spin_ring:CK_FIELD(true, ["1S","PT","CV","MOF","MW","SQ","LOF","LON","DMW"])
  },
  refs:P([["U1","U",0,-15.5],["U2","U",23,9.5]]),
  ball:"BWL", spots:CK_SPOTS,
  coords:"Meters, the whole ground from above, with the pitch in the middle: 20.12 m between the wickets, the striker's wicket at (0, 10.06) at the top and the bowler's at (0, -10.06). Popping creases at y 8.84 and -8.84. The bowler runs up the screen. A right-handed striker's off side is the screen's left (negative x) and the leg side the right. The 30-yard circle reaches x -27.4 to 27.4 and y -37.5 to 37.5; the boundary is an oval, 66 m square of the wicket and 72 m straight. Team a = the batters: striker S and non-striker NS. Team b = the fielding side: bowler BWL, wicketkeeper WK and nine fielders named for where they stand (1S 2S 3S slips, GLY gully, PT point, CV cover, XC extra cover, MOF mid-off, MON mid-on, MW midwicket, SQ square leg, SFL short fine leg, SLG short leg, SP silly point, LSL leg slip; on the boundary 3M third man, FL fine leg, DSQ deep square leg, DMW deep midwicket, LON long-on, LOF long-off, DCV deep cover, DPT deep point). Eleven in the field. Set \"refs\": true for the two umpires. \"view\": [yMin, yMax] zooms in, for example [-18, 34] for the pitch and the close catchers, and \"cx\" sets the x the picture is centered on; the dots shrink with the picture. A delivery: send the ball to a spot on the pitch with {\"x\",\"y\"}, then in the next step to the striker, the keeper or a fielder."
};

const KINDS = ["route","run","block","drop","motion","dribble","screen","rush","cut"];
const ARROW_KINDS = {route:"arr",run:"arr",drop:"arr",motion:"arr",dribble:"arr",rush:"arr",cut:"arr",block:"tee",screen:"tee"};

function presetB(F, name, aPlayers){
  if (F.b && Array.isArray(F.b[name])) return F.b[name];
  if (F.b && F.b[name] === "computed") {
    /* each defender stands between their player and the goal: a fifth of the way to the hoop in basketball; elsewhere the field
       says who guards whom, how far goal side (or at what fixed offset), and who else comes with them (a goalie) */
    const G = F.guard || {goal:[0,5.25], f:0.2, pairs:["1","2","3","4","5"].map(n => [n, "X"+n, "X"+n])};
    const out = G.pairs.map(([n, id, label]) => { const p = aPlayers.find(q => q.id === n); if (!p) return null;
      if (G.off) return {id, label, x:p.x+G.off[0], y:p.y+G.off[1]};
      const dx = G.goal[0]-p.x, dy = G.goal[1]-p.y, k = G.d ? Math.min(G.d/(Math.hypot(dx, dy) || 1), 0.5) : G.f;
      return {id, label, x:p.x+dx*k, y:p.y+dy*k}; }).filter(Boolean);
    return out.length && G.add ? [...out, ...G.add] : out;
  }
  if (F.mirror && F.a[name]) return F.a[name].map(p => ({id:"b"+p.id, label:p.label, x:F.mirror[0]-p.x, y:F.mirror[1]-p.y}));
  return null;
}


/* Golf: one hole from above, in yards. Unlike a pitch, every hole is different, so a board carries its own "hole" (a preset shape,
   with any part overridden). The view zooms anywhere from the whole hole to a few yards around a ball, so the dots, lines and labels
   are sized to the view (rScale) instead of to the field. */
const GOLF_HOLES = {
  par4:{par:4, tee:[0,0], fairway:[{path:[[0,170],[-3,260],[0,388]], w:34}], green:{x:0,y:420,w:28,h:32}, pin:[2,424],
    bunkers:[{x:25,y:262,w:15,h:24},{x:-21,y:410,w:9,h:18},{x:19,y:432,w:9,h:13}], trees:[[-62,60,410],[62,60,410]]},
  dogleg_left:{par:4, tee:[0,0], fairway:[{path:[[0,165],[2,250],[-30,330],[-80,385]], w:34}], green:{x:-102,y:400,w:30,h:26}, pin:[-104,402],
    bunkers:[{x:-34,y:242,w:20,h:26},{x:-90,y:382,w:14,h:8}], trees:[[-58,40,300],[60,40,420]], ob:[{line:[[78,0],[78,440]]}]},
  par5:{par:5, tee:[0,0], fairway:[{path:[[0,180],[4,300],[0,395]], w:34},{path:[[0,450],[-4,525]], w:30}], green:{x:-6,y:560,w:28,h:34}, pin:[-8,566],
    water:[{pts:[[-90,412],[-30,418],[30,412],[90,420],[90,432],[30,424],[-30,430],[-90,424]], color:"yellow"},{x:22,y:556,w:22,h:44,color:"red"}],
    bunkers:[{x:-24,y:290,w:14,h:22},{x:-26,y:548,w:9,h:18}], trees:[[-64,60,580],[66,60,500]]},
  par3:{par:3, tee:[0,0], fairway:[], green:{x:0,y:172,w:30,h:26}, pin:[-6,176],
    water:[{x:-6,y:148,w:44,h:18,color:"red"}], bunkers:[{x:20,y:180,w:9,h:15},{x:-4,y:192,w:16,h:6}], trees:[[-48,20,200],[48,20,200]]},
  flat:{par:4, tee:null, fairway:[], green:null, pin:null}
};
FIELDS.golf = {
  unit:"yards", r:3, rScale:0.016, rMin:0.22, lwRatio:0.28, x:[-220,220], view:[-12,450], flip:true, yLim:[-30,640], minView:10, surface:"dark",
  xFit:0.62, xCenter:true, ballCurve:true, rot:true,
  teamName:{a:"Golfer", b:"Other player", ref:"Rules official"},
  a:{ on_tee:P([["A","A",0,-4]]), group:P([["A","A",-9,-5],["B","B",9,-5],["C","C",-9,-20],["D","D",9,-20]]) },
  b:{}, refs:null, ball:null, holes:GOLF_HOLES,
  coords:"Yards, one hole seen from above. y is yards from the tee toward the green (drawn left to right on screen, tee at the left); x is yards left (-) or right (+) of the line from the tee, as the golfer faces the green (left is drawn at the top). \"view\": [yMin, yMax] picks the stretch of the hole to show. Set \"hole\" to a preset name or {\"preset\", and any part to change}: par (3-5), tee [x,y], fairway [{\"path\":[[x,y],...],\"w\"}], green {x,y,w,h}, pin [x,y], bunkers [{x,y,w,h}], water [{x,y,w,h} or {\"pts\":[[x,y],...]}, each with \"color\":\"red\"|\"yellow\" (penalty area edge)], ob [{\"line\":[[x,y],...]}] (out of bounds stakes), trees [[x, y from, y to]] (a row of trees), path [[x,y],...] (cart path), stands [{x,y,w,h}] (grandstand). Hole presets: par4 (420 yd straight; green center (0,420), pin (2,424)), dogleg_left (fairway bends left at 250 yd, green (-102,400), OB down the right at x 78), par5 (560 yd; yellow-edged creek across at y about 420, red pond right of the green at (22,556), green (-6,560)), par3 (172 yd over a red-edged pond at (-6,148); green (0,172), pin (-6,176)), flat (empty grass, for close-ups). \"cx\" sets the x the picture is centered on (default 0). The ball is a golf ball: give it {\"x\",\"y\"} and send it with each step's \"ball\": {\"x\",\"y\",\"at\",\"bend\"} (bend -1 to 1: a shot curving left is negative, right positive; 0 is straight). Golfers are team a (A, B...), an opponent or other group team b, a rules official team ref. A club-length is about 1.2 yards. Zones may also be {\"shape\":\"relief\",\"x\",\"y\",\"w\" (2 x radius)}: the relief area around a reference point, cut off where it would be nearer the hole; and {\"shape\":\"line\",\"pts\":[[x,y],...],\"label\"}: a guide line (back on the line, line of sight)."
};
