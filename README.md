# Sportifacts

3D sports simulations that run as a single web page (published as a claude.ai Artifact).

**Live:** https://claude.ai/artifact/KT6kQ4Y6BokUa4WcGjb9Hm (private to the owner until shared)

## What's here

| Path | What it is |
| --- | --- |
| `lib/stage.js` | Three.js stage: renderer, sky, sun with shadows, orbit camera, camera presets. With `onDemand` (the page uses it) a frame is drawn only when the stage is on screen and something changed; call `stage.invalidate()` after changing the scene outside a frame function |
| `lib/figure.js` | Posable 3D athlete. Forward kinematics (joint angles) and two-bone IK (hands/feet to a point) |
| `lib/timeline.js` | Monotone cubic keyframe channels and the playback clock |
| `lib/playback.js` | The shared playback bar (play/pause, ½× ¼× ⅒× slow motion, scrubbable timeline with key moments) used by every immersive in the project |
| `lib/posevideo.js` | Video in: runs the MediaPipe Pose Landmarker on every frame of an uploaded clip (in the page, nothing uploaded) and cleans the track |
| `lib/retarget.js` | Pose track to the 3D athlete: converts landmarks to scene space for a given camera angle (and says which axes that camera can actually see), then poses the Figure bone by bone |
| `lib/specplayer.js` | Plays a JSON "sim spec" (keyframed joints, props, ball path, coaching moments) and holds the prompt Claude uses to write one. A tool that works at a place in the world (a rake on the lawn) carries `tip` keys: the player aims it there and moves the hands to it, since chained joint angles cannot. `node dev/tip-test.mjs` checks that |
| `lib/simio.js` | Export and import of sim specs for debugging: an export is the spec exactly as Claude wrote it, plus the request, the full prompt, the model tier and the moment and camera the viewer was on. A stored sim never picks up later changes to the build prompt, so one whose recorded prompt is not today's offers up front to build its request again (`againBox` in `app.js`). Every Claude-built sim pins two actions under its panel (`simActions`): Enhance this sim, which sends the Ask Claude research request (`RESEARCH_CHIP` in `lib/chat.js`: Claude works out how the real motion goes, lists what was off and what each fix rests on, rebuilds the sim and rewrites its `sources` as full references), and Export. `node dev/chat-mock.mjs` checks the research rebuild with a mocked Claude. `node dev/io-test.mjs` checks it with a mocked Claude. `node dev/prompt-landmarks.mjs` checks that every joint-angle landmark the build prompt teaches Claude is what the figure really does |
| `sims/golf/` | Golf Swing Lab: researched data, ball physics and chance model, swing-plane swing model, props, scene |
| `sims/premier/` | The premier lineup shown in the hub carousel: `index.js` is the registry, one file per hand-researched spec. Premier sims are read-only (chat answers questions, nothing is rebuilt or saved); `draft: true` keeps one out of the carousel while it is built |
| `sims/custom/examples.js` | The built-in Build with Claude example: one unedited answer from Claude to the build prompt (a volleyball spike, a motion that is not in the premier lineup), kept as written |
| `sims/golf/video.js` | Fix my swing: key positions from the hands' path, fault metrics with typical ranges and which camera angle each needs, the ideal swing as the same landmarks, and the brief Claude explains |
| `lib/motionmatch.js` | Fix my motion for any sim: lines a tracked clip up in time with a sim's model motion, solves where the camera stood and which hand the athlete uses, turns away clips that are not that motion, and measures both at the sim's key moments. Knows no sport by name |
| `lib/videoterms.js` | The video terms popup shared by every Fix my ... flow: the action buttons stay on the page, the first press that needs a video asks for agreement, and the answer is remembered on the device. |
| `lib/videopick.js` | What the upload box shows once a clip is chosen, shared by every Fix my ... flow: a tick, "Video ready" and the next step, so it is clear the clip is in and Rebuild in 3D is what comes next. |
| `motion-video.js` | The shared Fix my motion screens (upload, 3D comparison, positions) for every sim the spec player shows: the premier sims and sims built with Claude |
| `index.html`, `app.js`, `video-screen.js` | The page: hub, Golf Swing Lab (with Fix my swing), Build with Claude |
| `art/hub/` | The landing page's pictures, rendered from the real sims by `node dev/hub-art.mjs` (hero stills from six cameras and the two card pictures) |
| `test/` | `npm test` checks the golf model against its real-world anchors |
| `dev/` | Local harness: `node dev/build-local.mjs` then `node dev/smoke.mjs <outdir>` screenshots every screen |

One thing is not in the repo because it is large: the MediaPipe runtime and pose model (`lib/vendor/mediapipe/`, copied at publish time from the Swing Pose Tracker artifact; Apache 2.0, see `lib/vendor/MEDIAPIPE-LICENSE.txt` and `MEDIAPIPE-NOTICE.txt`, which must be published alongside: `vision_bundle.mjs`, `wasm/vision_wasm_internal.{js,wasm}`, `models/pose_landmarker_full.b64.txt`). Test clips for the Fix my swing dev checks are rendered locally into `samples/` with `node dev/render-swing.mjs samples/face-sway.webm face sway` (never published). `node dev/shoot-premier.mjs <out> <id> <times> right,behind,front [measure-times]` makes a contact sheet per camera for a premier sim (and prints hand, racket and leg-reach measurements). `node dev/premier/jump-shot.mjs --write` regenerates the premier jump shot: the motion is written in task space (the jump, the ball's path, how each hand sits on the ball) and `dev/bake.mjs` solves it once into plain keyframes, so playback stays interpolation only. `node dev/shoot-close.mjs <out.png> <route> <times> <cam offset> <target> [cols] [follow]` makes a close-up contact sheet from any angle. `node dev/spec-sheet.mjs <out.png> sims/premier/<id>.js <times> "right;front" [probe|eval]` renders a spec file straight from disk without a build (cameras are presets or `x,y,z>tx,ty,tz`), prints joint, foot and ball positions with `probe`, and its page (`dev/spec-dev.html`) has `armFor`/`tryArm` helpers that turn a world direction for an arm into shoulder angles. `node dev/pose-test.mjs clip.webm face` runs the whole video pipeline headless; `node dev/video-smoke.mjs out cache.json` screenshots the Fix my swing screens.

Three.js r160 is vendored in `lib/vendor/` (MIT, see `THREE-LICENSE.txt`) so the page has no runtime CDN dependency.

## Startup

The hub is plain HTML in `index.html`, so it paints before any script has arrived; an inline script shows a loading line for any other address until `app.js` takes over. `index.html` lists every module `app.js` imports at startup as `<link rel="modulepreload">`, so they download in parallel rather than one import level at a time. Fix my swing and the shared Fix my motion screens (`video-screen.js`, `motion-video.js` and the pose code behind them) are imported the first time one of their screens is opened, and the pose model (about 15 MB over the network) only when a clip is analysed. `npm test` fails if the preload list and the import graph drift apart, or if the pose code becomes a startup import (`test/preloads.test.js`). When you add a module that `app.js` imports at startup, add its preload line.

## Credits

Sportifacts is MIT licensed (`LICENSE`). It is built on three.js (MIT), MediaPipe Tasks Vision and its Pose Landmarker model (Apache 2.0), and the Newsreader, Barlow and Barlow Condensed typefaces (SIL Open Font License 1.1). Versions, authors, where each one is used and where its license text lives are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Update that file whenever third-party work is added or upgraded.

## Golf model in one paragraph

Hands and club ride a tilted swing plane through the target line and the golfer's hub. At address and impact the hands are solved so the clubhead meets the ball from the body pose at that moment, so posture, ball position and lie all change the motion consistently. Timing follows a 3:1 backswing to downswing ratio (about 0.80 s back and 0.27 s down). Ball flight integrates drag and Magnus lift fitted to tour launch monitor averages; every shot is a chance roll on face, path, speed and strike, calibrated to tour stats (about 60% fairways, about 24 ft from 125-150 yd). Distances are the viewer's own, not tour distances: the setup screen takes a carry per club (kept on the device, `carryFor` in `sims/golf/data.js`), unset clubs scale from the ones that are set or from a typical club golfer, and `powerFor` in `sims/golf/physics.js` solves the swing speed that produces that carry.

Every borrowed number and piece of setup guidance is traced to a full reference in `SOURCES` in `sims/golf/data.js` (author, title, publisher, date, link). The page shows the same list under Sources on the golf setup screen, and Ask Claude is given it. When you add or change a number, add or update its entry; say so in the comment when a value is our own estimate.

## Fix my motion with a video

Every sim played by the spec player gets it with no extra work: its panel carries a "Fix my ... with a video" link to `#<sim>-video`. The viewer picks a clip (the first press of "Choose a video" brings up three short terms in a popup, `lib/videoterms.js`, shared with the golf lab and remembered on the device), and the page tracks the body on the device, checks that the clip shows this sim's motion, rebuilds it on a second figure beside the model on the shared playback bar and lists where the two differ at the sim's own key moments. Claude gets those measurements (never the video) when asked to explain them.

What a sim can add, all optional, on its entry in `sims/premier/index.js`: `video: { name: 'serve', sides: { arm: { R: 'Hitting', L: 'Tossing' }, leg: { R: 'Back', L: 'Front' } }, cam: 'right', core: [t0, t1], limits: { angle: 40 } }`. `name` is the word in "Fix my serve"; `sides` names the model's arms and legs so a measure reads "Hitting elbow bend"; `core` is the stretch of the sim a clip must show (found automatically from where the body moves); `limits` loosens or tightens the acceptance check in `checkMotion`.

How a clip is judged (`lib/motionmatch.js`): the pose model sometimes names left and right the wrong way round for a few frames on side-on, turning motions, so `fixSwaps` repairs the raw track first (always before `cleanTrack`). The clip is then fitted to the model over both hands and every camera side, and accepted when the poses are close (`shape`, mean bone error, 38 degrees at most), the limbs move when the model's move (`follow`, at least 0.6, or 0.7 when the poses are more than 30 degrees off), the range of movement is at least 0.55 of the model's and the tempo is believable. On rendered test clips genuine attempts read shape 14 to 29 and follow 0.72 to 0.94; other motions read shape 32 and up and follow under 0.68. A measure is left out of the differences when the camera cannot judge it: a segment pointing at the lens, an angle opening along the lens, or a landmark the tracker was unsure of.

The golf lab keeps its own version (`video-screen.js`, `sims/golf/video.js`) because golf has named faults with known ranges. Both share `lib/posevideo.js` and `lib/retarget.js`.

To try it without filming anything: `node dev/render-motion.mjs clip.webm sims/premier/tennis-serve.js -90` renders a sim as a video (variants: `stiff`, `lowarm`, `still`, a slower `rate`, `flip` for a left-hander), `node dev/motion-video-smoke.mjs <outdir> premier-tennis-serve clip.webm` runs it through the real screens, and `node dev/motion-track.mjs` plus `node dev/motion-match.mjs <sim> track.json ...` show which clips each sim accepts and why.

## Adding a sport

Write (or ask Claude for) a spec: see `specPrompt()` in `lib/specplayer.js` for the format and joint conventions, and `sims/custom/examples.js` for a full example.
