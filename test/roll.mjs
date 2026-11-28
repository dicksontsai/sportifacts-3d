import { expected } from '../sims/golf/physics.js';
import { CLUBS } from '../sims/golf/data.js';
const YD=0.9144;
for (const c of CLUBS.filter(c=>c.tour)) { const e=expected({club:c.id,terrain:c.id==='D'?'tee':'fairway',slope:'flat',sev:1,player:'tour'}); console.log(c.id, (e.carry/YD).toFixed(0), 'roll', ((e.total-e.carry)/YD).toFixed(1)); }
for (const t of ['rough','divot','hardpan','firstcut']) { const e=expected({club:'7i',terrain:t,slope:'flat',sev:1,player:'tour'}); console.log('7i',t,(e.carry/YD).toFixed(0),'roll',((e.total-e.carry)/YD).toFixed(1)); }
for (const sl of ['up','down']) { const e=expected({club:'7i',terrain:'fairway',slope:sl,sev:2,player:'tour'}); console.log('7i',sl,(e.carry/YD).toFixed(0),'roll',((e.total-e.carry)/YD).toFixed(1)); }
