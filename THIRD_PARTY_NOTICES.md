# Third-party software and assets

Sportifacts' own code is MIT licensed (see `LICENSE`). It also uses the work below. Thank you to everyone who made it.

## Shipped with the page

| What | Version | Used for | License | Where the license lives |
| --- | --- | --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) by the three.js authors | r160 | The 3D renderer, in `lib/vendor/three.module.min.js`. The orbit camera in `lib/vendor/OrbitControls.js` comes from the same project (`examples/jsm/controls`). Both are unmodified. | MIT | `lib/vendor/THREE-LICENSE.txt` |
| [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) (`@mediapipe/tasks-vision`) by Google LLC | 0.10.34 | Runs the pose model in the page for Fix my swing (`lib/posevideo.js`). Published with the page under `lib/vendor/mediapipe/`; the files are too large to keep in this repository. Unmodified. | Apache 2.0 | `lib/vendor/MEDIAPIPE-LICENSE.txt`, `lib/vendor/MEDIAPIPE-NOTICE.txt` |
| [MediaPipe Pose Landmarker (full) model](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) by Google LLC | bundled with the above | Finds 33 body landmarks in each frame of an uploaded swing video. Redistributed unmodified, base64-encoded only so the page's host will serve it. | Apache 2.0 | `lib/vendor/MEDIAPIPE-LICENSE.txt`, `lib/vendor/MEDIAPIPE-NOTICE.txt` |

## Loaded at run time, not redistributed

The page links these typefaces from Google Fonts. No font files are stored in this repository.

| What | Used for | License |
| --- | --- | --- |
| [Newsreader](https://fonts.google.com/specimen/Newsreader) by Production Type | Headlines | [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) |
| [Barlow](https://fonts.google.com/specimen/Barlow) by Jeremy Tribby | Body text and controls | [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) |
| [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) by Jeremy Tribby | Labels and readouts | [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) |

## Development tools, not shipped

| What | Used for | License |
| --- | --- | --- |
| [Playwright](https://github.com/microsoft/playwright) by Microsoft, driving Chromium | The scripts in `dev/` that screenshot screens and render the pictures in `art/` and `sims/premier/art/` | Apache 2.0 |
| [Node.js](https://nodejs.org) | Running `npm test` and the `dev/` scripts | MIT |

## Keeping this file honest

The hub's footer has a Credits and licenses section: a short credit line in `index.html`, and a button that shows this file and the license texts beside it (`lib/vendor/THREE-LICENSE.txt`, `MEDIAPIPE-NOTICE.txt`, `MEDIAPIPE-LICENSE.txt`), so all four must be published with the page.

When you add, remove or upgrade anything that someone else wrote (a library, a model, a font, an image), update this file in the same change, and keep the library's own license text next to the vendored copy. Anything redistributed under Apache 2.0 also needs its NOTICE published alongside it.
