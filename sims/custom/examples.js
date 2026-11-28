// The built-in example on the Build with Claude screen.
//
// This is one unedited answer from Claude to the same prompt the Build with Claude button sends
// (specPrompt in lib/specplayer.js) for the request below. It is kept exactly as written, flaws
// included, so the example shows what people really get. To refresh it, send the prompt again and
// paste the answer; do not hand-tune it. Refresh it whenever the prompt changes in a way that
// changes what Claude writes (last refreshed for the joint guide rewrite, 2026-11-28).
export const TENNIS_SERVE_REQUEST = 'Tennis serve, a flat first serve from a right-handed player';
export const TENNIS_SERVE = {
 "title": "Tennis serve (flat)",
 "sport": "Tennis",
 "summary": "A right-handed flat first serve from the deuce side, from the ready stance through the ball toss, trophy position, racket drop, leg drive and contact at full reach, to the landing inside the baseline. The power is built from the ground up: knee bend and leg drive, then hip and trunk rotation, then shoulder internal rotation, forearm pronation and wrist snap. The ball is struck near its highest point with a nearly flat racket face, which gives a fast, low-spin ball that just clears the net.",
 "duration": 2.6,
 "environment": {
  "surface": "hardcourt",
  "lines": [
   {"from":[-4.115,0],"to":[4.115,0]},
   {"from":[-4.115,23.77],"to":[4.115,23.77]},
   {"from":[-4.115,0],"to":[-4.115,23.77]},
   {"from":[4.115,0],"to":[4.115,23.77]},
   {"from":[-5.485,0],"to":[-5.485,23.77]},
   {"from":[5.485,0],"to":[5.485,23.77]},
   {"from":[-4.115,5.485],"to":[4.115,5.485]},
   {"from":[-4.115,18.285],"to":[4.115,18.285]},
   {"from":[0,5.485],"to":[0,18.285]},
   {"from":[0,0],"to":[0,0.2]}
  ],
  "fixtures": [
   {"type":"net","from":[-5.03,11.885],"to":[5.03,11.885],"height":0.914}
  ]
 },
 "figure": {"shirt":"#F2F2F2","pants":"#1F3A5F","cap":true},
 "props": [
  {"type":"racket","attach":"handR","length":0.69,"color":"#C0392B","tilt":0,"twist":0}
 ],
 "keyframes": [
  {"t":0.0,"root":[-0.9,0.945,-0.35],"yaw":-65,"joints":{
   "pelvis":[0,0,0],"spine":[4,0,0],"chest":[0,-5,0],"neck":[0,0,0],"head":[0,55,0],
   "shoulderL":[55,15,0],"elbowL":[35,0,0],"wristL":[0,0,0],
   "shoulderR":[30,15,0],"elbowR":[45,0,0],"wristR":[0,0,0],
   "hipL":[5,0,0],"hipR":[5,0,0],"kneeL":[12,0,0],"kneeR":[12,0,0],"ankleL":[0,0,0],"ankleR":[0,0,0]}},
  {"t":0.35,"root":[-0.9,0.94,-0.33],"yaw":-68,"joints":{
   "pelvis":[0,0,0],"spine":[6,0,0],"chest":[0,-8,0],"neck":[0,0,0],"head":[0,55,0],
   "shoulderL":[20,10,0],"elbowL":[10,0,0],"wristL":[0,0,0],
   "shoulderR":[5,15,0],"elbowR":[30,0,0],"wristR":[0,0,0],
   "hipL":[8,0,0],"hipR":[8,0,0],"kneeL":[18,0,0],"kneeR":[18,0,0],"ankleL":[2,0,0],"ankleR":[2,0,0]}},
  {"t":0.7,"root":[-0.9,0.91,-0.3],"yaw":-72,"joints":{
   "pelvis":[0,0,0],"spine":[4,0,0],"chest":[0,-14,0],"neck":[0,0,0],"head":[-5,50,0],
   "shoulderL":[105,8,0],"elbowL":[5,0,0],"wristL":[0,0,0],
   "shoulderR":[0,55,35],"elbowR":[70,0,0],"wristR":[0,0,0],
   "hipL":[20,0,0],"hipR":[20,0,0],"kneeL":[35,0,0],"kneeR":[35,0,0],"ankleL":[8,0,0],"ankleR":[8,0,0]}},
  {"t":0.95,"root":[-0.9,0.873,-0.28],"yaw":-75,"joints":{
   "pelvis":[0,0,0],"spine":[0,0,3],"chest":[-2,-18,4],"neck":[0,0,0],"head":[-20,25,0],
   "shoulderL":[160,8,0],"elbowL":[5,0,0],"wristL":[0,0,0],
   "shoulderR":[5,88,70],"elbowR":[95,0,0],"wristR":[0,10,0],
   "hipL":[28,0,0],"hipR":[28,0,0],"kneeL":[48,0,0],"kneeR":[48,0,0],"ankleL":[14,0,0],"ankleR":[14,0,0]}},
  {"t":1.15,"root":[-0.9,0.83,-0.22],"yaw":-78,"joints":{
   "pelvis":[0,0,0],"spine":[-4,0,8],"chest":[-6,-22,8],"neck":[0,0,0],"head":[-35,10,0],
   "shoulderL":[165,8,0],"elbowL":[5,0,0],"wristL":[0,0,0],
   "shoulderR":[10,95,100],"elbowR":[95,0,0],"wristR":[0,20,0],
   "hipL":[38,0,0],"hipR":[38,0,0],"kneeL":[60,0,0],"kneeR":[60,0,0],"ankleL":[20,0,0],"ankleR":[20,0,0]}},
  {"t":1.30,"root":[-0.9,0.78,-0.15],"yaw":-82,"joints":{
   "pelvis":[0,0,0],"spine":[-8,0,10],"chest":[-8,-25,10],"neck":[0,0,0],"head":[-40,10,0],
   "shoulderL":[150,15,0],"elbowL":[30,0,0],"wristL":[0,0,0],
   "shoulderR":[10,95,110],"elbowR":[125,0,0],"wristR":[0,35,0],
   "hipL":[48,0,0],"hipR":[48,0,0],"kneeL":[72,0,0],"kneeR":[72,0,0],"ankleL":[25,0,0],"ankleR":[25,0,0]}},
  {"t":1.38,"root":[-0.9,1.1,0.0],"yaw":-50,"joints":{
   "pelvis":[0,0,0],"spine":[-10,0,8],"chest":[-8,-8,8],"neck":[0,0,0],"head":[-45,5,0],
   "shoulderL":[100,30,0],"elbowL":[70,0,0],"wristL":[0,0,0],
   "shoulderR":[12,125,70],"elbowR":[60,0,0],"wristR":[0,15,0],
   "hipL":[10,0,0],"hipR":[10,0,0],"kneeL":[30,0,0],"kneeR":[30,0,0],"ankleL":[-35,0,0],"ankleR":[-35,0,0]}},
  {"t":1.43,"root":[-0.9,1.22,0.25],"yaw":-15,"joints":{
   "pelvis":[0,0,0],"spine":[-3,0,8],"chest":[-4,-3,6],"neck":[0,0,0],"head":[-45,0,0],
   "shoulderL":[70,35,0],"elbowL":[90,0,0],"wristL":[0,0,0],
   "shoulderR":[14,155,30],"elbowR":[30,0,0],"wristR":[-5,10,10],
   "hipL":[-4,0,0],"hipR":[-4,0,0],"kneeL":[8,0,0],"kneeR":[8,0,0],"ankleL":[-45,0,0],"ankleR":[-45,0,0]}},
  {"t":1.46,"root":[-0.9,1.28,0.45],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[3,0,-8],"chest":[3,0,-8],"neck":[0,0,0],"head":[-40,0,0],
   "shoulderL":[60,25,0],"elbowL":[100,0,0],"wristL":[0,0,0],
   "shoulderR":[15,165,10],"elbowR":[10,0,0],"wristR":[15,0,25],
   "hipL":[-6,0,0],"hipR":[-6,0,0],"kneeL":[3,0,0],"kneeR":[3,0,0],"ankleL":[-50,0,0],"ankleR":[-50,0,0]}},
  {"t":1.52,"root":[-0.9,1.28,0.62],"yaw":12,"joints":{
   "pelvis":[0,0,0],"spine":[6,0,-4],"chest":[8,8,-4],"neck":[0,0,0],"head":[-20,0,0],
   "shoulderL":[55,30,0],"elbowL":[100,0,0],"wristL":[0,0,0],
   "shoulderR":[20,135,-35],"elbowR":[22,0,0],"wristR":[20,0,45],
   "hipL":[8,0,0],"hipR":[8,0,0],"kneeL":[10,0,0],"kneeR":[10,0,0],"ankleL":[-40,0,0],"ankleR":[-40,0,0]}},
  {"t":1.62,"root":[-0.85,1.02,0.8],"yaw":28,"joints":{
   "pelvis":[0,0,0],"spine":[18,10,0],"chest":[15,15,0],"neck":[0,0,0],"head":[20,20,0],
   "shoulderL":[45,30,0],"elbowL":[90,0,0],"wristL":[0,0,0],
   "shoulderR":[35,75,-60],"elbowR":[45,0,0],"wristR":[10,0,20],
   "hipL":[25,0,0],"hipR":[-15,0,0],"kneeL":[25,0,0],"kneeR":[70,0,0],"ankleL":[-20,0,0],"ankleR":[-20,0,0]}},
  {"t":1.78,"root":[-0.8,0.9,0.95],"yaw":35,"joints":{
   "pelvis":[0,0,0],"spine":[22,12,0],"chest":[18,10,0],"neck":[0,0,0],"head":[10,15,0],
   "shoulderL":[30,25,0],"elbowL":[70,0,0],"wristL":[0,0,0],
   "shoulderR":[50,30,-65],"elbowR":[75,0,0],"wristR":[10,0,10],
   "hipL":[30,0,0],"hipR":[30,0,0],"kneeL":[40,0,0],"kneeR":[60,0,0],"ankleL":[5,0,0],"ankleR":[-10,0,0]}},
  {"t":2.1,"root":[-0.75,0.92,1.1],"yaw":20,"joints":
   {"pelvis":[0,0,0],"spine":[12,6,0],"chest":[8,5,0],"neck":[0,0,0],"head":[0,20,0],
   "shoulderL":[25,15,0],"elbowL":[50,0,0],"wristL":[0,0,0],
   "shoulderR":[35,20,-40],"elbowR":[65,0,0],"wristR":[5,0,10],
   "hipL":[20,0,0],"hipR":[20,0,0],"kneeL":[30,0,0],"kneeR":[35,0,0],"ankleL":[3,0,0],"ankleR":[3,0,0]}},
  {"t":2.6,"root":[-0.75,0.93,1.15],"yaw":10,"joints":{
   "pelvis":[0,0,0],"spine":[6,0,0],"chest":[2,0,0],"neck":[0,0,0],"head":[0,10,0],
   "shoulderL":[20,8,0],"elbowL":[30,0,0],"wristL":[0,0,0],
   "shoulderR":[25,10,-20],"elbowR":[60,0,0],"wristR":[0,0,0],
   "hipL":[8,0,0],"hipR":[8,0,0],"kneeL":[15,0,0],"kneeR":[15,0,0],"ankleL":[0,0,0],"ankleR":[0,0,0]}}
 ],
 "ball": {"radius":0.033,"color":"#D4E157","keys":[
  {"t":0,"held":"handL"},
  {"t":0.95,"held":"handL"},
  {"t":1.12,"pos":[-1.2,2.6,0.3]},
  {"t":1.28,"pos":[-1.28,2.98,0.5]},
  {"t":1.42,"pos":[-1.3,3.05,0.62]},
  {"t":1.46,"contact":true},
  {"t":1.56,"pos":[-0.85,2.32,5.6]},
  {"t":1.66,"pos":[-0.4,1.62,10.3]},
  {"t":1.76,"pos":[0.05,0.8,14.6]},
  {"t":1.84,"pos":[0.55,0.033,17.6]},
  {"t":1.94,"pos":[0.9,0.55,20.6]},
  {"t":2.07,"pos":[1.3,0.8,24.2]}
 ]},
 "contacts": [
  {"hand":"handL","on":"ball","from":0,"to":0.97}
 ],
 "plants": [
  {"foot":"L","pos":[-1.1,0.1],"from":0,"to":1.36,"yaw":-45,"heel":0,"heelTo":0.06},
  {"foot":"R","pos":[-0.7,-0.25],"from":0,"to":1.34,"yaw":-90,"heel":0,"heelTo":0.1},
  {"foot":"L","pos":[-0.55,0.95],"from":1.66,"to":2.6,"yaw":20,"heel":0},
  {"foot":"R","pos":[-0.95,1.35],"from":2.15,"to":2.6,"yaw":10,"heel":0}
 ],
 "moments": [
  {"t":1.15,"label":"Trophy position","note":"Knees are flexed about 60 degrees, the tossing arm points up at the ball and the racket arm is cocked with the elbow near shoulder height and the forearm vertical. The shoulders are tilted so the hitting shoulder is lower, which stores elastic energy in the legs and trunk."},
  {"t":1.3,"label":"Racket drop","note":"Knees reach their deepest flexion, about 70 to 75 degrees, and the elbow folds to roughly 125 degrees as the racket falls behind the back. This stretch of the shoulder rotators and the wrist preloads the whip that follows."},
  {"t":1.38,"label":"Leg drive and rotation","note":"The legs extend explosively, the hips and shoulders rotate toward the net and the arm starts to climb. The kinetic chain runs from legs to hips to trunk to arm, and the acceleration phase from here to contact lasts only about 0.1 to 0.15 s."},
  {"t":1.46,"label":"Contact","note":"The ball is hit at full reach, about 2.8 to 3.0 m, slightly in front of the body and near the top of the toss. The arm is almost straight and the racket face is nearly flat, giving ball speeds of about 190 to 210 km/h for a strong club or pro player."},
  {"t":1.52,"label":"Pronation and follow-through","note":"After contact the forearm pronates and the shoulder internally rotates, which is the main source of racket head speed (shoulder internal rotation can exceed 2000 degrees per second). The arm continues down and across the body."},
  {"t":1.78,"label":"Landing","note":"The player lands on the left foot first, inside the baseline, with the knee absorbing the impact. The right leg swings through so the player is ready to move for the return."}
 ],
 "camera": {"target":[-0.9,1.3,0.3],"distance":6,"view":"behind"},
 "sources": ["USTA and ITF coaching technique guides for the serve","Elliott, Marsh and Blanksby, biomechanics of the tennis serve","Kovacs and Ellenbecker, kinetic chain in the tennis serve","ITF court dimensions rules"]
};
