// The built-in example on the Build with Claude screen.
//
// This is one unedited answer from Claude to the same prompt the Build with Claude button sends
// (specPrompt in lib/specplayer.js) for the request below. It is kept exactly as written, flaws
// included, so the example shows what people really get. To refresh it, send the prompt again and
// paste the answer; do not hand-tune it. Refresh it whenever the prompt changes in a way that
// changes what Claude writes (last refreshed 2026-11-28, after the joint guide rewrite).
// The motion is deliberately one that is NOT in the premier lineup (sims/premier), so the example
// shows something the curated sims do not.
export const EXAMPLE_REQUEST = 'Volleyball spike approach and hit';
export const EXAMPLE = {
 "title": "Volleyball spike (3-step approach)",
 "sport": "Volleyball",
 "summary": "A right-handed outside hitter runs a left-right-left three-step approach, plants both feet with a fast arm swing, and jumps off two feet. In the air the hitting arm cocks high behind the head in a bow-and-arrow shape, then whips through to strike the ball at full reach in front of the shoulder. The approach turns horizontal speed into vertical lift, and the trunk and arm sequence adds hand speed.",
 "duration": 2.7,
 "environment": {
  "surface": "wood",
  "lines": [
   {"from":[-4.5,-9],"to":[-4.5,9]},
   {"from":[4.5,-9],"to":[4.5,9]},
   {"from":[-4.5,-9],"to":[4.5,-9]},
   {"from":[-4.5,9],"to":[4.5,9]},
   {"from":[-4.5,0],"to":[4.5,0]},
   {"from":[-4.5,-3],"to":[4.5,-3]},
   {"from":[-4.5,3],"to":[4.5,3]}
  ],
  "fixtures": [
   {"type":"net","from":[-4.5,0],"to":[4.5,0],"height":2.43}
  ]
 },
 "figure": {"shirt":"#1E5FD6","pants":"#F2F2F2","cap":false},
 "keyframes": [
  {"t":0.0,"root":[-2.0,0.93,-6.0],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[5,0,0],"chest":[0,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[0,5,0],"shoulderR":[0,5,0],"elbowL":[15,0,0],"elbowR":[15,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[10,0,0],"hipR":[10,0,0],"kneeL":[15,0,0],"kneeR":[15,0,0],"ankleL":[0,0,0],"ankleR":[0,0,0]}},
  {"t":0.4,"root":[-1.85,0.91,-5.0],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[10,0,0],"chest":[0,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[-15,5,0],"shoulderR":[20,5,0],"elbowL":[70,0,0],"elbowR":[70,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[35,0,0],"hipR":[-20,0,0],"kneeL":[25,0,0],"kneeR":[35,0,0],"ankleL":[10,0,0],"ankleR":[-15,0,0]}},
  {"t":0.7,"root":[-1.55,0.85,-3.9],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[12,0,0],"chest":[0,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[-30,8,0],"shoulderR":[-30,8,0],"elbowL":[30,0,0],"elbowR":[30,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[-25,0,0],"hipR":[45,0,0],"kneeL":[45,0,0],"kneeR":[30,0,0],"ankleL":[-15,0,0],"ankleR":[10,0,0]}},
  {"t":0.95,"root":[-1.25,0.78,-2.9],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[15,0,0],"chest":[5,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[-55,10,0],"shoulderR":[-55,10,0],"elbowL":[20,0,0],"elbowR":[20,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[55,0,0],"hipR":[50,0,0],"kneeL":[60,0,0],"kneeR":[65,0,0],"ankleL":[10,0,0],"ankleR":[10,0,0]}},
  {"t":1.15,"root":[-1.15,0.74,-2.3],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[10,0,0],"chest":[5,0,0],"neck":[0,0,0],"head":[-10,0,0],
   "shoulderL":[30,40,0],"shoulderR":[30,40,0],"elbowL":[20,0,0],"elbowR":[20,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[75,5,0],"hipR":[75,5,0],"kneeL":[80,0,0],"kneeR":[80,0,0],"ankleL":[15,0,0],"ankleR":[15,0,0]}},
  {"t":1.3,"root":[-1.05,1.2,-2.0],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[-5,0,0],"chest":[-5,0,0],"neck":[0,0,0],"head":[-10,0,0],
   "shoulderL":[50,120,0],"shoulderR":[20,80,40],"elbowL":[20,0,0],"elbowR":[60,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[10,0,0],"hipR":[10,0,0],"kneeL":[20,0,0],"kneeR":[20,0,0],"ankleL":[-30,0,0],"ankleR":[-30,0,0]}},
  {"t":1.42,"root":[-0.95,1.45,-1.7],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[-10,-15,0],"chest":[-10,-20,0],"neck":[0,0,0],"head":[-10,0,0],
   "shoulderL":[40,100,0],"shoulderR":[10,95,100],"elbowL":[30,0,0],"elbowR":[95,0,0],
   "wristL":[0,0,0],"wristR":[0,10,0],
   "hipL":[-5,0,0],"hipR":[-5,0,0],"kneeL":[50,0,0],"kneeR":[60,0,0],"ankleL":[-25,0,0],"ankleR":[-25,0,0]}},
  {"t":1.55,"root":[-0.95,1.58,-1.5],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[5,10,0],"chest":[5,15,0],"neck":[0,0,0],"head":[-15,0,0],
   "shoulderL":[20,30,0],"shoulderR":[15,165,10],"elbowL":[90,0,0],"elbowR":[10,0,0],
   "wristL":[0,0,0],"wristR":[15,0,0],
   "hipL":[15,0,0],"hipR":[25,0,0],"kneeL":[35,0,0],"kneeR":[50,0,0],"ankleL":[-25,0,0],"ankleR":[-25,0,0]}},
  {"t":1.65,"root":[-0.95,1.55,-1.35],"yaw":0,"joints":{
   "pelvis":[10,0,0],"spine":[20,10,0],"chest":[15,10,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[20,20,0],"shoulderR":[45,120,-20],"elbowL":[60,0,0],"elbowR":[40,0,0],
   "wristL":[0,0,0],"wristR":[-20,0,0],
   "hipL":[10,0,0],"hipR":[20,0,0],"kneeL":[30,0,0],"kneeR":[40,0,0],"ankleL":[-20,0,0],"ankleR":[-20,0,0]}},
  {"t":1.82,"root":[-0.95,1.2,-1.2],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[5,0,0],"chest":[0,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[30,40,0],"shoulderR":[30,40,0],"elbowL":[40,0,0],"elbowR":[40,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[10,0,0],"hipR":[10,0,0],"kneeL":[20,0,0],"kneeR":[20,0,0],"ankleL":[-15,0,0],"ankleR":[-15,0,0]}},
  {"t":2.0,"root":[-0.95,0.88,-1.05],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[15,0,0],"chest":[5,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[30,30,0],"shoulderR":[30,30,0],"elbowL":[40,0,0],"elbowR":[40,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[35,5,0],"hipR":[35,5,0],"kneeL":[40,0,0],"kneeR":[40,0,0],"ankleL":[5,0,0],"ankleR":[5,0,0]}},
  {"t":2.2,"root":[-0.95,0.77,-1.0],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[25,0,0],"chest":[5,0,0],"neck":[0,0,0],"head":[-10,0,0],
   "shoulderL":[30,30,0],"shoulderR":[30,30,0],"elbowL":[40,0,0],"elbowR":[40,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[70,5,0],"hipR":[70,5,0],"kneeL":[75,0,0],"kneeR":[75,0,0],"ankleL":[15,0,0],"ankleR":[15,0,0]}},
  {"t":2.7,"root":[-0.95,0.95,-1.0],"yaw":0,"joints":{
   "pelvis":[0,0,0],"spine":[0,0,0],"chest":[0,0,0],"neck":[0,0,0],"head":[0,0,0],
   "shoulderL":[0,5,0],"shoulderR":[0,5,0],"elbowL":[15,0,0],"elbowR":[15,0,0],
   "wristL":[0,0,0],"wristR":[0,0,0],
   "hipL":[0,0,0],"hipR":[0,0,0],"kneeL":[0,0,0],"kneeR":[0,0,0],"ankleL":[0,0,0],"ankleR":[0,0,0]}}
 ],
 "ball": {"radius":0.105,"color":"#F4D03F","keys":[
  {"t":0.0,"pos":[2.2,1.0,3.5]},
  {"t":0.3,"pos":[2.0,2.6,2.8]},
  {"t":0.6,"pos":[1.5,2.2,0.7]},
  {"t":0.8,"pos":[0.9,2.9,0.4]},
  {"t":1.0,"pos":[0.2,3.4,0.1]},
  {"t":1.2,"pos":[-0.4,3.5,-0.3]},
  {"t":1.38,"pos":[-1.0,3.35,-0.9]},
  {"t":1.55,"pos":[-1.1,2.95,-1.25]},
  {"t":1.6,"pos":[-1.0,2.75,-0.6]},
  {"t":1.68,"pos":[-0.8,2.25,1.4]},
  {"t":1.8,"pos":[-0.4,1.3,4.0]},
  {"t":1.9,"pos":[0.0,0.11,6.8]},
  {"t":2.7,"pos":[0.0,0.11,6.8]}
 ]},
 "contacts": [{"hand":"handR","on":"ball","from":1.5,"to":1.56}],
 "plants": [
  {"foot":"R","pos":[-1.45,-2.55],"from":0.95,"to":1.28,"yaw":0,"heel":0},
  {"foot":"L","pos":[-1.05,-2.45],"from":0.95,"to":1.28,"yaw":0,"heel":0}
 ],
 "moments": [
  {"t":0.95,"label":"Closing step","note":"The last two steps (right then left) are the fastest and longest, braking the run and planting both heels with the arms swung back behind the hips. Aim for a roughly 3 m long last-two-step run-up at about 4 to 5 m/s."},
  {"t":1.15,"label":"Loading for takeoff","note":"Both knees bend to about 80 degrees as the arms swing forward and up. This converts forward speed into vertical lift in roughly 0.2 s, and a good outside hitter reaches a vertical jump of 0.6 to 0.8 m."},
  {"t":1.42,"label":"Bow and arrow","note":"The hitting elbow is high and about 95 degrees bent, with the upper arm level with the shoulder, and the chest arches and turns away from the net. The left arm points at the ball for balance and timing."},
  {"t":1.55,"label":"Contact","note":"The hand meets the ball at full arm extension (about 3 m for a female or 3.3 m for a male elite hitter), slightly in front of the hitting shoulder. The elbow is almost straight and the wrist snaps over the top to put topspin on the ball, with hand speed above 20 m/s."},
  {"t":2.0,"label":"Two-foot landing","note":"Land on both feet with knees and hips flexing to 70 to 80 degrees to absorb landing forces of 4 to 6 times body weight, keeping the feet clear of the centre line."}
 ],
 "camera": {"target":[-1.3,1.3,-3.0],"distance":8,"view":"side"},
 "sources": ["USA Volleyball spike approach and arm-swing coaching points", "FIVB court and net dimensions (18 x 9 m, net 2.43 m men)", "Biomechanics of the volleyball spike (jump height and hand speed studies)"]
};
