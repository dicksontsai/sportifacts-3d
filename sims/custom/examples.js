// The built-in example on the Build with Claude screen.
//
// This is one unedited answer from Claude to the same prompt the Build with Claude button sends
// (specPrompt in lib/specplayer.js) for the request below. It is kept exactly as written, flaws
// included, so the example shows what people really get. To refresh it, send the prompt again and
// paste the answer; do not hand-tune it.
export const TENNIS_SERVE_REQUEST = 'Tennis serve, a flat first serve from a right-handed player';
export const TENNIS_SERVE = {
 "title": "Tennis serve (flat)",
 "sport": "Tennis",
 "summary": "A right-handed flat first serve from the deuce side, showing the toss, deep knee bend, trophy position, explosive leg drive and rotation, and contact at full reach. The flat serve sends the ball nearly straight with little spin, so speed comes from the kinetic chain: legs, hips, trunk, upper arm, forearm and wrist.",
 "duration": 2.6,
 "environment": {
  "surface": "hardcourt",
  "lines": [
   {
    "from": [-4.115, -11.885],
    "to": [-4.115, 11.885]
   },
   {
    "from": [4.115, -11.885],
    "to": [4.115, 11.885]
   },
   {
    "from": [-5.485, -11.885],
    "to": [-5.485, 11.885]
   },
   {
    "from": [5.485, -11.885],
    "to": [5.485, 11.885]
   },
   {
    "from": [-5.485, -11.885],
    "to": [5.485, -11.885]
   },
   {
    "from": [-5.485, 11.885],
    "to": [5.485, 11.885]
   },
   {
    "from": [-4.115, -6.4],
    "to": [4.115, -6.4]
   },
   {
    "from": [-4.115, 6.4],
    "to": [4.115, 6.4]
   },
   {
    "from": [0, -6.4],
    "to": [0, 6.4]
   },
   {
    "from": [0, -11.885],
    "to": [0, -11.685]
   }
  ],
  "fixtures": [
   {
    "type": "net",
    "from": [-6.4, 0],
    "to": [6.4, 0],
    "height": 0.914
   }
  ]
 },
 "figure": {
  "shirt": "#F5F5F5",
  "pants": "#1F3A5F",
  "cap": true
 },
 "props": [
  {
   "type": "racket",
   "attach": "handR",
   "length": 0.69,
   "color": "#C0392B",
   "tilt": 0,
   "twist": 0
  }
 ],
 "keyframes": [
  {
   "t": 0,
   "root": [0.5, 0.95, -11.9],
   "yaw": -80,
   "joints": {
    "pelvis": [0, 0, 0],
    "spine": [0, 0, 0],
    "chest": [0, 0, 0],
    "shoulderL": [30, 15, 0],
    "shoulderR": [25, 15, 0],
    "elbowL": [20, 0, 0],
    "elbowR": [40, 0, 0],
    "wristR": [0, 0, 0],
    "hipL": [0, 0, 0],
    "hipR": [0, 0, 0],
    "kneeL": [5, 0, 0],
    "kneeR": [5, 0, 0],
    "head": [0, 0, 0]
   }
  },
  {
   "t": 0.35,
   "root": [0.5, 0.93, -11.9],
   "yaw": -85,
   "joints": {
    "pelvis": [0, 0, 0],
    "spine": [3, 0, 0],
    "chest": [0, 0, 0],
    "shoulderL": [60, 15, 0],
    "shoulderR": [-20, 25, 0],
    "elbowL": [10, 0, 0],
    "elbowR": [60, 0, 0],
    "wristR": [0, 0, 0],
    "hipL": [5, 0, 0],
    "hipR": [5, 0, 0],
    "kneeL": [15, 0, 0],
    "kneeR": [15, 0, 0],
    "head": [0, 0, 0]
   }
  },
  {
   "t": 0.7,
   "root": [0.5, 0.92, -11.9],
   "yaw": -90,
   "joints": {
    "pelvis": [0, 0, 0],
    "spine": [3, 0, 3],
    "chest": [0, 0, 0],
    "shoulderL": [150, 5, 0],
    "shoulderR": [-10, 70, 0],
    "elbowL": [0, 0, 0],
    "elbowR": [75, 0, 0],
    "wristR": [0, 0, 0],
    "hipL": [8, 0, 0],
    "hipR": [8, 0, 0],
    "kneeL": [20, 0, 0],
    "kneeR": [20, 0, 0],
    "head": [-10, 0, 0]
   }
  },
  {
   "t": 1,
   "root": [0.5, 0.8, -11.9],
   "yaw": -95,
   "joints": {
    "pelvis": [5, 0, 0],
    "spine": [-5, 0, 8],
    "chest": [0, 0, 0],
    "shoulderL": [170, 0, 0],
    "shoulderR": [10, 90, -10],
    "elbowL": [0, 0, 0],
    "elbowR": [100, 0, 0],
    "wristR": [0, 0, 0],
    "hipL": [35, 0, 0],
    "hipR": [35, 0, 0],
    "kneeL": [50, 0, 0],
    "kneeR": [50, 0, 0],
    "head": [-25, 0, 0]
   }
  },
  {
   "t": 1.25,
   "root": [0.5, 0.78, -11.9],
   "yaw": -100,
   "joints": {
    "pelvis": [8, 0, 0],
    "spine": [-12, 0, 10],
    "chest": [-5, 0, 0],
    "shoulderL": [120, 0, 0],
    "shoulderR": [30, 90, -10],
    "elbowL": [60, 0, 0],
    "elbowR": [95, 0, 0],
    "wristR": [-10, 0, 0],
    "hipL": [40, 0, 0],
    "hipR": [40, 0, 0],
    "kneeL": [60, 0, 0],
    "kneeR": [60, 0, 0],
    "head": [-30, 0, 0]
   }
  },
  {
   "t": 1.5,
   "root": [0.5, 1, -11.9],
   "yaw": -50,
   "joints": {
    "pelvis": [0, 0, 0],
    "spine": [-10, 0, 20],
    "chest": [0, 0, 0],
    "shoulderL": [60, 0, 0],
    "shoulderR": [130, 60, 0],
    "elbowL": [90, 0, 0],
    "elbowR": [100, 0, 0],
    "wristR": [-15, 0, 0],
    "hipL": [5, 0, 0],
    "hipR": [-5, 0, 0],
    "kneeL": [10, 0, 0],
    "kneeR": [10, 0, 0],
    "head": [-30, 0, 0]
   }
  },
  {
   "t": 1.58,
   "root": [0.5, 1.2, -11.8],
   "yaw": -10,
   "joints": {
    "pelvis": [-5, 0, 0],
    "spine": [-8, 0, 15],
    "chest": [0, 0, 0],
    "shoulderL": [50, 0, 0],
    "shoulderR": [170, 20, 0],
    "elbowL": [100, 0, 0],
    "elbowR": [20, 0, 0],
    "wristR": [-20, 0, 0],
    "hipL": [-5, 0, 0],
    "hipR": [-15, 0, 0],
    "kneeL": [5, 0, 0],
    "kneeR": [5, 0, 0],
    "ankleL": [-30, 0, 0],
    "ankleR": [-40, 0, 0],
    "head": [-30, 0, 0]
   }
  },
  {
   "t": 1.64,
   "root": [0.5, 1.28, -11.7],
   "yaw": 5,
   "joints": {
    "pelvis": [-3, 0, 0],
    "spine": [0, 0, 10],
    "chest": [0, 0, 0],
    "shoulderL": [60, 10, 0],
    "shoulderR": [175, 10, 0],
    "elbowL": [110, 0, 0],
    "elbowR": [0, 0, 0],
    "wristR": [10, 0, 0],
    "hipL": [-5, 0, 0],
    "hipR": [-10, 0, 0],
    "kneeL": [0, 0, 0],
    "kneeR": [0, 0, 0],
    "ankleL": [-40, 0, 0],
    "ankleR": [-40, 0, 0],
    "head": [-20, 0, 0]
   }
  },
  {
   "t": 1.72,
   "root": [0.5, 1.25, -11.5],
   "yaw": 25,
   "joints": {
    "pelvis": [10, 0, 0],
    "spine": [15, 0, 0],
    "chest": [0, 0, 0],
    "shoulderL": [40, 25, 0],
    "shoulderR": [120, -20, 0],
    "elbowL": [100, 0, 0],
    "elbowR": [10, 0, 0],
    "wristR": [30, 0, 0],
    "hipL": [10, 0, 0],
    "hipR": [20, 0, 0],
    "kneeL": [10, 0, 0],
    "kneeR": [25, 0, 0],
    "ankleL": [-20, 0, 0],
    "ankleR": [-30, 0, 0],
    "head": [10, 0, 0]
   }
  },
  {
   "t": 1.95,
   "root": [0.5, 1, -11.2],
   "yaw": 40,
   "joints": {
    "pelvis": [30, 0, 0],
    "spine": [30, 0, 0],
    "chest": [0, 0, 0],
    "shoulderL": [30, 30, 0],
    "shoulderR": [-10, -30, 0],
    "elbowL": [70, 0, 0],
    "elbowR": [60, 0, 0],
    "wristR": [10, 0, 0],
    "hipL": [10, 0, 0],
    "hipR": [35, 0, 0],
    "kneeL": [30, 0, 0],
    "kneeR": [55, 0, 0],
    "ankleL": [0, 0, 0],
    "ankleR": [-10, 0, 0],
    "head": [20, 0, 0]
   }
  },
  {
   "t": 2.6,
   "root": [0.4, 0.88, -10.9],
   "yaw": 30,
   "joints": {
    "pelvis": [10, 0, 0],
    "spine": [5, 0, 0],
    "chest": [0, 0, 0],
    "shoulderL": [20, 15, 0],
    "shoulderR": [20, 10, 0],
    "elbowL": [30, 0, 0],
    "elbowR": [40, 0, 0],
    "wristR": [0, 0, 0],
    "hipL": [-5, 0, 0],
    "hipR": [30, 0, 0],
    "kneeL": [10, 0, 0],
    "kneeR": [20, 0, 0],
    "head": [0, 0, 0]
   }
  }
 ],
 "ball": {
  "radius": 0.033,
  "color": "#CCFF00",
  "keys": [
   {
    "t": 0,
    "held": "handL"
   },
   {
    "t": 0.7,
    "held": "handL"
   },
   {
    "t": 0.8,
    "pos": [0.9, 2, -11.5]
   },
   {
    "t": 1,
    "pos": [0.9, 3, -11.35]
   },
   {
    "t": 1.2,
    "pos": [0.9, 3.4, -11.25]
   },
   {
    "t": 1.4,
    "pos": [0.9, 3.3, -11.2]
   },
   {
    "t": 1.6,
    "pos": [0.9, 2.95, -11.1]
   },
   {
    "t": 1.64,
    "contact": true
   },
   {
    "t": 1.74,
    "pos": [0.9, 2.6, -9.5]
   },
   {
    "t": 1.84,
    "pos": [0.9, 2.2, -6.8]
   },
   {
    "t": 1.94,
    "pos": [0.9, 1.9, -4]
   },
   {
    "t": 2.04,
    "pos": [0.9, 1.4, -1.2]
   },
   {
    "t": 2.14,
    "pos": [0.9, 1, 1.6]
   },
   {
    "t": 2.24,
    "pos": [0.9, 0.5, 4.3]
   },
   {
    "t": 2.34,
    "pos": [0.9, 0.033, 6.2]
   },
   {
    "t": 2.6,
    "pos": [0.9, 0.6, 9.5]
   }
  ]
 },
 "contacts": [
  {
   "hand": "handL",
   "on": "ball",
   "from": 0,
   "to": 0.75
  }
 ],
 "moments": [
  {
   "t": 0.8,
   "label": "Ball toss",
   "note": "The tossing arm rises straight up and releases the ball at about eye level to just above head height; the ball peaks near 3.3 to 3.5 m, slightly in front of the baseline and in line with the hitting shoulder."
  },
  {
   "t": 1.25,
   "label": "Trophy position",
   "note": "Knees bend about 60 to 70 degrees and the hitting elbow is near shoulder height, with the racket dropping behind the back. The shoulders tilt about 30 to 40 degrees, loading the legs and trunk."
  },
  {
   "t": 1.5,
   "label": "Racket drop",
   "note": "The racket falls behind the back while the legs drive upward, stretching the shoulder and trunk. This stretch-shortening loop adds power for the upward swing."
  },
  {
   "t": 1.64,
   "label": "Contact",
   "note": "The ball is struck at full extension, about 2.8 to 3.0 m up and slightly in front of the body. Elite flat serves reach 190 to 220 km/h, and the racket head moves about 130 to 160 km/h at impact."
  },
  {
   "t": 1.95,
   "label": "Follow-through",
   "note": "The arm pronates and wraps across the body to the left hip as the player lands on the left foot. This decelerates the arm safely over about 0.3 s and protects the shoulder."
  }
 ],
 "camera": {
  "target": [0.5, 1.6, -9],
  "distance": 7,
  "view": "side"
 },
 "sources": [
  "ITF Coaching Tennis serve biomechanics",
  "USTA serve kinetic chain",
  "Elliott, Fleisig & Nicholls serve research",
  "ITF court dimensions"
 ]
};
