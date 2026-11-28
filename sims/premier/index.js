// The premier lineup shown in the hub's carousel. Each entry is either a route
// into a dedicated sim (the Golf Swing Lab) or a hand-researched spec played by
// the shared spec player. Premier specs are read-only: chat answers questions,
// nothing is rebuilt or saved.
//
// `img` is a 2:1 render of the sim made by `node dev/premier-art.mjs`; `art` names
// the drawn fallback in app.js, shown if the image is missing.
//
// An entry marked `draft: true` is still being built: it is left out of the
// carousel but can be opened at #premier-<id> for rendering and review. Remove
// the flag only when the motion has been checked from every camera.
import { PREMIER_TENNIS_SERVE } from './tennis-serve.js';

export const PREMIER = [
  { id: 'golf', route: 'golf', sport: 'Golf', title: 'Golf Swing Lab', tag: 'Fully researched', img: 'sims/premier/art/golf.jpg',
    blurb: 'Every club, lie and slope, with ball flight fitted to TrackMan Tour data and chance-calibrated outcomes.',
    facts: ['15 clubs', 'P1 to P10 positions', 'Tour Tempo 3:1'], cta: 'Open the lab', art: 'golf' },
  { id: 'tennis-serve', spec: PREMIER_TENNIS_SERVE, sport: 'Tennis', title: 'The flat first serve', tag: 'Researched', img: 'sims/premier/art/tennis-serve.jpg',
    blurb: 'A 200 km/h serve down the T: knee bend, trophy position, racket drop and a leap up into contact, staged with the 8-stage serve model from sports medicine.',
    facts: ['8 stages', 'Contact 2.72 m up', 'Real ball flight'], cta: 'Watch the serve', art: 'tennis' }
];
