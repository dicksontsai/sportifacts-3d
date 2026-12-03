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
    refs:P([["HP","HP",0,-22],["U1","1B",80,58],["U2","2B",-28,150],["U3","3B",-80,58]]),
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
    coords:"Meters. x runs across from the attack's left touchline (0) to the right (70). y runs along the field: the attack's try line is at y 0... no: team a attacks up the screen toward the try line at y 100 (dead-ball line 110); their own try line is y 0. 22 m lines at 22 and 78, halfway 50, 10 m lines at 40 and 60. Team a = attack (ids are jersey numbers), team b = defense (ids b + number)."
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
/* what the prompt tells Claude about the lines at the viewer's level, where they are not the pro ones */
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

const KINDS = ["route","run","block","drop","motion","dribble","screen","rush","cut"];
const ARROW_KINDS = {route:"arr",run:"arr",drop:"arr",motion:"arr",dribble:"arr",rush:"arr",cut:"arr",block:"tee",screen:"tee"};

function presetB(F, name, aPlayers){
  if (F.b && Array.isArray(F.b[name])) return F.b[name];
  if (F.b && F.b[name] === "computed") {
    const hoop = [0,5.25];
    return ["1","2","3","4","5"].map(n => { const p = aPlayers.find(q => q.id === n); if (!p) return null;
      return {id:"X"+n, label:"X"+n, x:p.x+(hoop[0]-p.x)*0.2, y:p.y+(hoop[1]-p.y)*0.2}; }).filter(Boolean);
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
