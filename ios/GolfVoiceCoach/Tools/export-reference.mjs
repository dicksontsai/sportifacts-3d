// Runs the Golf Swing Lab model with no page and no drawing, and writes what a camera on a tripod would see of
// it: where each body joint is, frame by frame, from face on and from down the line. The app's tests use the
// file as a swing whose timings are known exactly.
//
// Write the file:   node Tools/export-reference.mjs <folder holding the golf model> Tests/CoachCoreTests/Fixtures/model-swings.json
// Check the file:   the same, with --check added. Fails if the model no longer gives what the file holds.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2).filter(a => a !== '--check'), check = process.argv.includes('--check');
if (args.length !== 2) { console.error('usage: node export-reference.mjs <model folder> <file.json> [--check]'); process.exit(2); }
const root = resolve(args[0]), file = args[1];
const load = p => import(pathToFileURL(resolve(root, p)).href);
const { THREE } = await load('lib/stage.js');
const { Figure } = await load('lib/figure.js');
const { buildSwing, poseAt } = await load('sims/golf/swing.js');

// The app's joint names, and the model's name for each.
const NAMES = { nose: 'head', neck: 'neck', leftShoulder: 'shoulderL', rightShoulder: 'shoulderR', leftElbow: 'elbowL', rightElbow: 'elbowR',
  leftWrist: 'wristL', rightWrist: 'wristR', leftHip: 'hipL', rightHip: 'hipR', leftKnee: 'kneeL', rightKnee: 'kneeR', leftAnkle: 'ankleL', rightAnkle: 'ankleR' };
const joints = Object.keys(NAMES);
// The model's frame: ball at the origin, target along +X, golfer on the -Z side facing +Z, +Y up.
// A flat view with no perspective: [across the picture, up the picture] in metres.
const VIEWS = { faceOn: p => [p.x, p.y], downTheLine: p => [p.z, p.y] };
const FPS = 60, STILL = 1.0, r4 = v => Math.round(v * 1e4) / 1e4;

const fig = new Figure({ glove: 'L' }), rig = new THREE.Group(); rig.add(fig.root); rig.updateMatrixWorld(true);
const swings = [];
for (const [club, terrain] of [['7i', 'fairway'], ['D', 'tee'], ['PW', 'fairway']]) {
  const sw = buildSwing({ club, terrain, slope: 'flat', sev: 1, player: 'tour', shape: 'straight', traj: 'normal', swing: 'full' }, fig);
  const t0 = sw.marks[0].t, frames = { faceOn: [], downTheLine: [] }, clubHead = { faceOn: [], downTheLine: [] };
  const count = Math.round((sw.swingEnd - t0 + 2 * STILL) * FPS);
  for (let i = 0; i <= count; i++) {
    // a second of standing at address before the swing, and a second held at the finish after it
    const o = poseAt(sw, fig, Math.max(t0 - STILL + i / FPS, 0), null); rig.updateMatrixWorld(true);
    const points = joints.map(j => fig.j[NAMES[j]].getWorldPosition(new THREE.Vector3()));
    for (const v in VIEWS) { frames[v].push(points.map(p => VIEWS[v](p).map(r4))); clubHead[v].push(VIEWS[v](o.headR).map(r4)); }
  }
  swings.push({ club, terrain, fps: FPS, startsAt: STILL, backswing: r4(sw.Tb), downswing: r4(sw.Td),
    marks: sw.marks.map(m => ({ id: m.id, t: r4(m.t - t0 + STILL) })), frames, clubHead });
}
const doc = { about: 'Joint positions of the model golfer as a fixed camera sees them, in metres. Written by Tools/export-reference.mjs; do not edit by hand.', joints, swings };

if (!check) {
  writeFileSync(file, JSON.stringify(doc) + '\n');
  console.log(`wrote ${file}: ${swings.length} swings, ${swings[0].frames.faceOn.length} frames each`);
} else {
  // Numbers may differ in the last digit from one machine to the next, so compare with a millimetre of slack.
  const worst = { v: 0, at: '' };
  const walk = (a, b, at) => {
    if (typeof a === 'number' && typeof b === 'number') { const d = Math.abs(a - b); if (d > worst.v) { worst.v = d; worst.at = at; } return; }
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') { if (a !== b) { worst.v = Infinity; worst.at = at; } return; }
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) { if (!(k in a) || !(k in b)) { worst.v = Infinity; worst.at = `${at}.${k}`; return; } walk(a[k], b[k], `${at}.${k}`); }
  };
  walk(JSON.parse(readFileSync(file, 'utf8')), JSON.parse(JSON.stringify(doc)), 'file');
  if (worst.v > 0.001) { console.error(`${file} no longer matches the golf model (largest difference ${worst.v} at ${worst.at}). Write it again and re-run the tests.`); process.exit(1); }
  console.log(`${file} matches the golf model (largest difference ${worst.v.toFixed(5)} m)`);
}
