# Sportifacts

3D sports simulations that run as a single web page (published as a claude.ai Artifact).

**Live:** https://claude.ai/artifact/KT6kQ4Y6BokUa4WcGjb9Hm (private to the owner until shared)

## What's here

| Path | What it is |
| --- | --- |
| `lib/stage.js` | Three.js stage: renderer, sky, sun with shadows, orbit camera, camera presets |
| `lib/figure.js` | Posable 3D athlete. Forward kinematics (joint angles) and two-bone IK (hands/feet to a point) |
| `lib/timeline.js` | Monotone cubic keyframe channels and the playback clock |
| `lib/playback.js` | The shared playback bar (play/pause, ½× ¼× ⅒× slow motion, scrubbable timeline with key moments) used by every immersive in the project |
| `lib/specplayer.js` | Plays a JSON "sim spec" (keyframed joints, props, ball path, coaching moments) and holds the prompt Claude uses to write one |
| `sims/golf/` | Golf Swing Lab: researched data, ball physics and chance model, swing-plane swing model, props, scene |
| `sims/custom/examples.js` | A hand-written tennis serve spec in the same format Claude produces |
| `index.html`, `app.js` | The page: hub, Golf Swing Lab, Build with Claude |
| `test/` | `npm test` checks the golf model against its real-world anchors |
| `dev/` | Local harness: `node dev/build-local.mjs` then `node dev/smoke.mjs <outdir>` screenshots every screen |

Three.js r160 is vendored in `lib/vendor/` (MIT, see `THREE-LICENSE`) so the page has no runtime CDN dependency.

## Golf model in one paragraph

Hands and club ride a tilted swing plane through the target line and the golfer's hub. At address and impact the hands are solved so the clubhead meets the ball from the body pose at that moment, so posture, ball position and lie all change the motion consistently. Timing follows Tour Tempo (3:1, about 0.80 s back and 0.27 s down). Ball flight integrates drag and Magnus lift fitted to TrackMan PGA Tour launch data; every shot is a chance roll on face, path, speed and strike, calibrated to Tour stats (about 60% fairways, about 27 ft from 150-175 yd, 5 ft putts about 77%).

## Adding a sport

Write (or ask Claude for) a spec: see `specPrompt()` in `lib/specplayer.js` for the format and joint conventions, and `sims/custom/examples.js` for a full example.
