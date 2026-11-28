// The premier lineup shown in the hub's carousel. Each entry is either a route
// into a dedicated sim (the Golf Swing Lab) or a hand-researched spec played by
// the shared spec player. Premier specs are read-only: chat answers questions,
// nothing is rebuilt or saved.
//
// An entry marked `draft: true` is still being built: it is left out of the
// carousel but can be opened at #premier-<id> for rendering and review. Remove
// the flag only when the motion has been checked from every camera.
import { PREMIER_TENNIS_SERVE } from './tennis-serve.js';

export const PREMIER = [
  { id: 'golf', route: 'golf', sport: 'Golf', title: 'Golf Swing Lab', tag: 'Fully researched',
    blurb: 'Every club, lie and slope, with ball flight fitted to TrackMan Tour data and chance-calibrated outcomes.',
    facts: ['15 clubs', 'P1 to P10 positions', 'Tour Tempo 3:1'], cta: 'Open the lab', art: 'golf' },
  { id: 'tennis-serve', draft: true, spec: PREMIER_TENNIS_SERVE, sport: 'Tennis', title: 'The flat first serve', tag: 'Researched',
    blurb: 'The kinetic chain from leg drive to pronation, staged with the 8-stage serve model from sports medicine.',
    facts: ['8 stages', '~170° shoulder rotation', '190-220 km/h'], cta: 'Watch the serve', art: 'tennis' }
];
