// The premier lineup shown in the hub's carousel. Each entry is either a route
// into a dedicated sim (the Golf Swing Lab) or a hand-researched spec played by
// the shared spec player. Premier specs are read-only: chat answers questions,
// nothing is rebuilt or saved.
//
// `img` is a 2:1 render of the sim made by `node dev/premier-art.mjs`; `art` names
// the drawn fallback in app.js, shown if the image is missing.
//
// `panel` fills the sim's side panel (Setup, Positions, a detail tab); its shape
// is documented in lib/panel.js. Keep it in a file next to the sim.
//
// An entry marked `draft: true` is still being built: it is left out of the
// carousel but can be opened at #premier-<id> for rendering and review. Remove
// the flag only when the motion has been checked from every camera.
//
// `video` plugs the sim into the shared "fix my motion" screen (motion-video.js): `name` is what the
// motion is called in "Fix my <name>", `sides` names each arm and leg of the model so the measures
// read naturally, `cam` is the camera the comparison opens on. All optional.
import { PREMIER_TENNIS_SERVE } from './tennis-serve.js';
import { PREMIER_TENNIS_PANEL } from './tennis-serve-panel.js';
import { PREMIER_BASEBALL_FASTBALL } from './baseball-fastball.js';
import { FASTBALL_PANEL } from './baseball-fastball-panel.js';
import { PREMIER_BASKETBALL_JUMP_SHOT } from './basketball-jump-shot.js';
import { PREMIER_BASKETBALL_PANEL } from './basketball-jump-shot-panel.js';

export const PREMIER = [
  { id: 'golf', route: 'golf', sport: 'Golf', title: 'Golf Swing Lab', tag: 'Fully researched', img: 'sims/premier/art/golf.jpg',
    blurb: 'Every club, lie and slope, with ball flight fitted to tour launch monitor averages and chance-calibrated outcomes. Sources are listed in the lab.',
    facts: ['15 clubs', 'P1 to P10 positions', '3:1 tempo'], cta: 'Open the lab', art: 'golf' },
  { id: 'tennis-serve', spec: PREMIER_TENNIS_SERVE, sport: 'Tennis', title: 'The flat first serve', tag: 'Researched', img: 'sims/premier/art/tennis-serve.jpg',
    blurb: 'A 200 km/h serve down the T: knee bend, trophy position, racket drop and a leap up into contact, staged with the 8-stage serve model from sports medicine.',
    facts: ['8 stages', 'Contact 2.72 m up', 'Real ball flight'], cta: 'Watch the serve', art: 'tennis',
    panel: PREMIER_TENNIS_PANEL,
    video: { name: 'serve', sides: { arm: { R: 'Hitting', L: 'Tossing' }, leg: { R: 'Back', L: 'Front' } } } },
  { id: 'baseball-fastball', spec: PREMIER_BASEBALL_FASTBALL, sport: 'Baseball', title: 'The four-seam fastball', tag: 'Researched', img: 'sims/premier/art/baseball-fastball.jpg',
    blurb: 'A 94.5 mph fastball from a regulation mound: stride, front-leg brace, hips before shoulders and a whip of the arm, timed from motion-capture studies.',
    facts: ['0.145 s foot strike to release', '~170° layback', 'Real ball flight'], cta: 'Watch the pitch', art: 'baseball',
    panel: FASTBALL_PANEL,
    video: { name: 'pitch', sides: { arm: { R: 'Throwing', L: 'Glove' }, leg: { R: 'Back', L: 'Front' } } } },
  { id: 'basketball-jump-shot', spec: PREMIER_BASKETBALL_JUMP_SHOT, sport: 'Basketball', title: 'The one-motion jump shot', tag: 'Researched', img: 'sims/premier/art/basketball-jump-shot.jpg',
    blurb: 'A 15-foot jumper in one continuous motion: the dip, the set point and a release on the way up, with the ball on real physics.',
    facts: ['Release 0.13 s after takeoff', '7.2 m/s at 50°', '45° swish'], cta: 'Watch the shot', art: 'basketball',
    panel: PREMIER_BASKETBALL_PANEL,
    video: { name: 'jump shot', sides: { arm: { R: 'Shooting', L: 'Guide' } } } }
];
