// The built-in example on the Build with Claude screen.
//
// This is one unedited answer from Claude to the same prompt the Build with Claude button sends
// (specPrompt in lib/specplayer.js) for the request below. It is kept exactly as written, flaws
// included, so the example shows what people really get. To refresh it, send the prompt again and
// paste the answer; do not hand-tune it. Refresh it whenever the prompt changes in a way that
// changes what Claude writes (last refreshed 2026-11-29, after the prompt gained scenery, lying down and tool rules;
// answered by the default setting in lib/claudeprefs.js).
// The motion is deliberately one that is NOT in the premier lineup (sims/premier), so the example
// shows something the curated sims do not.
export const EXAMPLE_REQUEST = 'Volleyball spike approach and hit';
export const EXAMPLE = {
 "title": "Volleyball spike (3-step approach)",
 "sport": "Volleyball",
 "summary": "A right-handed attacker runs a left-right-left approach, converts horizontal speed into a vertical jump with a double-arm swing, and strikes the set at full reach above the net. The long, fast penultimate step lowers the hips and lets the legs and arms load together, while the bow-and-arrow arm cock and hip-shoulder separation whip the hand through the ball.",
 "duration": 1.9,
 "environment": {
  "surface": "wood",
  "lines": [
   {"from": [-4.5, 0], "to": [4.5, 0]},
   {"from": [-4.5, -3], "to": [4.5, -3]},
   {"from": [-4.5, 3], "to": [4.5, 3]},
   {"from": [-4.5, -9], "to": [-4.5, 9]},
   {"from": [4.5, -9], "to": [4.5, 9]}
  ],
  "fixtures": [
   {"type": "net", "from": [-4.5, 0], "to": [4.5, 0], "height": 2.43},
   {"type": "pole", "pos": [-5.0, 0, 0], "height": 2.55},
   {"type": "pole", "pos": [5.0, 0, 0], "height": 2.55}
  ]
 },
 "figure": {"shirt": "#1E5AA8", "pants": "#1B1B1B", "cap": false, "shorts": true, "sleeveless": false},
 "props": [],
 "keyframes": [
  {"t": 0.0, "root": [0, 0.9, -4.3], "yaw": 0, "joints": {"pelvis": [10, 0, 0], "spine": [10, 0, 0], "chest": [5, 0, 0], "neck": [-10, 0, 0], "shoulderL": [20, 10, 0], "shoulderR": [20, 10, 0], "elbowL": [40, 0, 0], "elbowR": [40, 0, 0], "hipL": [25, 0, 0], "hipR": [15, 0, 0], "kneeL": [30, 0, 0], "kneeR": [25, 0, 0], "ankleL": [5, 0, 0], "ankleR": [0, 0, 0]}},
  {"t": 0.3, "root": [0, 0.9, -3.6], "yaw": 0, "joints": {"pelvis": [12, 0, 0], "spine": [10, 0, 0], "chest": [5, 0, 0], "neck": [-10, 0, 0], "shoulderL": [30, 10, 0], "shoulderR": [-10, 10, 0], "elbowL": [50, 0, 0], "elbowR": [40, 0, 0], "hipL": [35, 0, 0], "hipR": [-10, 0, 0], "kneeL": [25, 0, 0], "kneeR": [30, 0, 0], "ankleL": [5, 0, 0], "ankleR": [-10, 0, 0]}},
  {"t": 0.55, "root": [0, 0.88, -2.7], "yaw": 0, "joints": {"pelvis": [20, 0, 0], "spine": [15, 0, 0], "chest": [5, 0, 0], "neck": [-15, 0, 0], "shoulderL": [-40, 15, 0], "shoulderR": [-40, 15, 0], "elbowL": [15, 0, 0], "elbowR": [15, 0, 0], "hipL": [-15, 0, 0], "hipR": [55, 0, 0], "kneeL": [35, 0, 0], "kneeR": [30, 0, 0], "ankleL": [-15, 0, 0], "ankleR": [10, 0, 0]}},
  {"t": 0.78, "root": [0, 0.74, -1.85], "yaw": 15, "joints": {"pelvis": [30, 0, 0], "spine": [20, 0, 0], "chest": [10, 0, 0], "neck": [-25, 0, 0], "shoulderL": [-70, 20, 0], "shoulderR": [-70, 20, 0], "elbowL": [10, 0, 0], "elbowR": [10, 0, 0], "hipL": [30, 0, 0], "hipR": [65, 0, 0], "kneeL": [60, 0, 0], "kneeR": [80, 0, 0], "ankleL": [15, 0, 0], "ankleR": [25, 0, 0]}},
  {"t": 0.88, "root": [0, 0.7, -1.6], "yaw": 25, "joints": {"pelvis": [25, 0, 0], "spine": [15, 0, 0], "chest": [5, 0, 0], "neck": [-25, 0, 0], "shoulderL": [-50, 15, 0], "shoulderR": [-50, 15, 0], "elbowL": [10, 0, 0], "elbowR": [10, 0, 0], "hipL": [70, 0, 0], "hipR": [75, 0, 0], "kneeL": [90, 0, 0], "kneeR": [90, 0, 0], "ankleL": [25, 0, 0], "ankleR": [25, 0, 0]}},
  {"t": 0.98, "root": [0, 1.02, -1.5], "yaw": 25, "joints": {"pelvis": [5, 0, 0], "spine": [0, 0, 0], "chest": [-5, 0, 0], "neck": [-30, 0, 0], "shoulderL": [100, 20, 0], "shoulderR": [90, 20, 0], "elbowL": [20, 0, 0], "elbowR": [30, 0, 0], "hipL": [10, 0, 0], "hipR": [10, 0, 0], "kneeL": [10, 0, 0], "kneeR": [10, 0, 0], "ankleL": [-30, 0, 0], "ankleR": [-30, 0, 0]}},
  {"t": 1.12, "root": [0, 1.45, -1.38], "yaw": 35, "joints": {"pelvis": [0, 0, 0], "spine": [-10, 15, 0], "chest": [-15, 15, 0], "neck": [-35, -20, 0], "shoulderL": [165, 10, 0], "shoulderR": [10, 95, 100], "elbowL": [15, 0, 0], "elbowR": [100, 0, 0], "wristR": [0, 20, 0], "hipL": [20, 0, 0], "hipR": [10, 0, 0], "kneeL": [35, 0, 0], "kneeR": [50, 0, 0], "ankleL": [-25, 0, 0], "ankleR": [-25, 0, 0]}},
  {"t": 1.2, "root": [0, 1.54, -1.32], "yaw": 25, "joints": {"pelvis": [0, 0, 0], "spine": [-15, 20, 0], "chest": [-20, 20, 0], "neck": [-40, -25, 0], "shoulderL": [140, 10, 0], "shoulderR": [10, 120, 125], "elbowL": [40, 0, 0], "elbowR": [115, 0, 0], "wristR": [-10, 35, 0], "hipL": [25, 0, 0], "hipR": [0, 0, 0], "kneeL": [40, 0, 0], "kneeR": [70, 0, 0], "ankleL": [-25, 0, 0], "ankleR": [-25, 0, 0]}},
  {"t": 1.26, "root": [0, 1.55, -1.28], "yaw": 5, "joints": {"pelvis": [0, 0, 0], "spine": [0, -5, 0], "chest": [5, -10, 0], "neck": [-35, 0, 0], "shoulderL": [40, 20, -20], "shoulderR": [15, 165, 10], "elbowL": [70, 0, 0], "elbowR": [10, 0, 0], "wristR": [10, 0, 0], "hipL": [20, 0, 0], "hipR": [15, 0, 0], "kneeL": [30, 0, 0], "kneeR": [40, 0, 0], "ankleL": [-25, 0, 0], "ankleR": [-25, 0, 0]}},
  {"t": 1.32, "root": [0, 1.52, -1.24], "yaw": -10, "joints": {"pelvis": [5, 0, 0], "spine": [15, -15, 0], "chest": [15, -15, 0], "neck": [-20, 0, 0], "shoulderL": [10, 20, -30], "shoulderR": [60, 120, -20], "elbowL": [80, 0, 0], "elbowR": [20, 0, 0], "wristR": [45, 0, 0], "hipL": [30, 0, 0], "hipR": [30, 0, 0], "kneeL": [30, 0, 0], "kneeR": [35, 0, 0], "ankleL": [-20, 0, 0], "ankleR": [-20, 0, 0]}},
  {"t": 1.48, "root": [0, 1.3, -1.12], "yaw": -15, "joints": {"pelvis": [5, 0, 0], "spine": [20, -15, 0], "chest": [15, -10, 0], "neck": [-15, 0, 0], "shoulderL": [20, 30, 0], "shoulderR": [40, 30, -40], "elbowL": [60, 0, 0], "elbowR": [40, 0, 0], "hipL": [20, 5, 0], "hipR": [20, 5, 0], "kneeL": [20, 0, 0], "kneeR": [20, 0, 0], "ankleL": [-20, 0, 0], "ankleR": [-20, 0, 0]}},
  {"t": 1.6, "root": [0, 0.92, -1.0], "yaw": -10, "joints": {"pelvis": [10, 0, 0], "spine": [15, -10, 0], "chest": [10, -5, 0], "neck": [-10, 0, 0], "shoulderL": [40, 30, 0], "shoulderR": [30, 30, 0], "elbowL": [50, 0, 0], "elbowR": [40, 0, 0], "hipL": [25, 5, 0], "hipR": [25, 5, 0], "kneeL": [30, 0, 0], "kneeR": [30, 0, 0], "ankleL": [-5, 0, 0], "ankleR": [-5, 0, 0]}},
  {"t": 1.75, "root": [0, 0.72, -0.95], "yaw": -5, "joints": {"pelvis": [25, 0, 0], "spine": [20, -5, 0], "chest": [10, 0, 0], "neck": [-15, 0, 0], "shoulderL": [50, 30, 0], "shoulderR": [45, 30, 0], "elbowL": [40, 0, 0], "elbowR": [40, 0, 0], "hipL": [75, 5, 0], "hipR": [75, 5, 0], "kneeL": [85, 0, 0], "kneeR": [85, 0, 0], "ankleL": [20, 0, 0], "ankleR": [20, 0, 0]}},
  {"t": 1.9, "root": [0, 0.83, -0.95], "yaw": 0, "joints": {"pelvis": [15, 0, 0], "spine": [15, 0, 0], "chest": [5, 0, 0], "neck": [-15, 0, 0], "shoulderL": [30, 20, 0], "shoulderR": [30, 20, 0], "elbowL": [40, 0, 0], "elbowR": [40, 0, 0], "hipL": [50, 5, 0], "hipR": [50, 5, 0], "kneeL": [60, 0, 0], "kneeR": [60, 0, 0], "ankleL": [10, 0, 0], "ankleR": [10, 0, 0]}}
 ],
 "ball": {
  "radius": 0.105,
  "color": "#F2D23C",
  "keys": [
   {"t": 0.0, "pos": [-2.6, 2.0, -0.9]},
   {"t": 0.2, "pos": [-2.3, 2.9, -0.9]},
   {"t": 0.4, "pos": [-2.0, 3.6, -0.9]},
   {"t": 0.6, "pos": [-1.65, 4.0, -0.9]},
   {"t": 0.8, "pos": [-1.3, 4.1, -0.9]},
   {"t": 1.0, "pos": [-0.9, 3.8, -0.9]},
   {"t": 1.15, "pos": [-0.6, 3.3, -0.9]},
   {"t": 1.26, "pos": [-0.35, 2.95, -0.85]},
   {"t": 1.36, "pos": [-0.15, 2.4, 0.4]},
   {"t": 1.46, "pos": [0.05, 1.75, 1.7]},
   {"t": 1.56, "pos": [0.25, 1.0, 3.0]},
   {"t": 1.66, "pos": [0.45, 0.11, 4.3]},
   {"t": 1.9, "pos": [0.7, 0.6, 5.4]}
  ]
 },
 "contacts": [],
 "plants": [
  {"foot": "R", "pos": [-0.15, -4.3], "from": 0.0, "to": 0.15, "yaw": 0, "heel": 0.05},
  {"foot": "L", "pos": [0.15, -3.5], "from": 0.3, "to": 0.45, "yaw": 0, "heel": 0},
  {"foot": "R", "pos": [-0.15, -2.0], "from": 0.72, "to": 0.95, "yaw": 20, "heel": 0, "heelTo": 0.12},
  {"foot": "L", "pos": [0.2, -1.65], "from": 0.82, "to": 0.95, "yaw": 35, "heel": 0, "heelTo": 0.12},
  {"foot": "L", "pos": [0.15, -0.95], "from": 1.6, "to": 1.9, "yaw": -5, "heel": 0},
  {"foot": "R", "pos": [-0.15, -0.95], "from": 1.62, "to": 1.9, "yaw": -5, "heel": 0}
 ],
 "moments": [
  {"t": 0.55, "label": "Penultimate step", "note": "The second-to-last step is the longest and fastest of the approach (about 1.2-1.5 m), with both arms swinging back to shoulder height behind the body. Approach speed of roughly 3-4 m/s here is what the jump will convert into height."},
  {"t": 0.88, "label": "Plant and load", "note": "Heel-to-toe plant with the left foot closing slightly ahead and turned toward the net, knees near 90 degrees and the trunk leaning forward. The braking of the plant lasts only about 0.2 s, stretching the quads and glutes for an elastic take-off."},
  {"t": 0.98, "label": "Double-arm swing take-off", "note": "Both arms drive forward and up as the hips, knees and ankles extend together. The arm swing adds roughly 10 percent to jump height, and good attackers rise 0.6-0.8 m."},
  {"t": 1.2, "label": "Bow-and-arrow cock", "note": "Hitting elbow high and back at shoulder level, hand behind the head, while the non-hitting arm points up at the ball. The trunk arches and shoulders turn about 40 degrees past the hips, storing energy for the whip."},
  {"t": 1.26, "label": "Contact at full reach", "note": "Hip turns, then shoulder, then elbow extends and the arm rotates internally to strike the ball high and in front of the hitting shoulder, near the peak of the jump. The wrist snaps over the top for topspin; elite hand speeds reach 15-20 m/s."},
  {"t": 1.75, "label": "Two-foot landing", "note": "Land on both feet together and absorb through ankles, knees and hips (knees bending past 80 degrees). Soft, balanced landings spread forces of several times body weight and reduce patellar tendon and ankle injury risk."}
 ],
 "camera": {"target": [0, 1.3, -1.5], "distance": 6, "view": "side"},
 "sources": ["FIVB coaching manual: attack technique", "Volleyball spike biomechanics literature (approach, arm swing, jump height)", "USA Volleyball approach and arm-swing teaching progressions", "Jump landing and injury prevention research in volleyball"]
};
