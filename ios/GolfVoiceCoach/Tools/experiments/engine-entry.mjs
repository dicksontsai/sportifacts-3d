// Experiment: the whole golf model as one script an app could run, with no page. One function, text in, text out.
// Bundle: npx esbuild Tools/experiments/engine-entry.mjs --bundle --format=iife --minify --alias:model=<model folder> --outfile=golf-engine.js
import { THREE } from 'model/lib/stage.js';
import { Figure } from 'model/lib/figure.js';
import { buildSwing, poseAt } from 'model/sims/golf/swing.js';

const NAMES = { nose: 'head', neck: 'neck', leftShoulder: 'shoulderL', rightShoulder: 'shoulderR', leftElbow: 'elbowL', rightElbow: 'elbowR',
  leftWrist: 'wristL', rightWrist: 'wristR', leftHip: 'hipL', rightHip: 'hipR', leftKnee: 'kneeL', rightKnee: 'kneeR', leftAnkle: 'ankleL', rightAnkle: 'ankleR' };
let fig, rig;
globalThis.modelSwing = function (setupText, fps) {
  if (!fig) { fig = new Figure({ glove: 'L' }); rig = new THREE.Group(); rig.add(fig.root); rig.updateMatrixWorld(true); }
  const setup = { slope: 'flat', sev: 1, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full', ...JSON.parse(setupText) };
  const sw = buildSwing(setup, fig), t0 = sw.marks[0].t, frames = [];
  for (let t = t0; t <= sw.swingEnd + 1e-6; t += 1 / fps) {
    poseAt(sw, fig, t, null); rig.updateMatrixWorld(true);
    frames.push(Object.keys(NAMES).map(j => { const p = fig.j[NAMES[j]].getWorldPosition(new THREE.Vector3()); return [p.x, p.y, p.z].map(v => Math.round(v * 1e4) / 1e4); }));
  }
  return JSON.stringify({ backswing: sw.Tb, downswing: sw.Td, marks: sw.marks.map(m => ({ id: m.id, t: m.t - t0 })), joints: Object.keys(NAMES), frames });
};
