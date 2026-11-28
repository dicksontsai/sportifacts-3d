import { playShot, odds, expected, rng, idealAim, layout } from '../sims/golf/physics.js';
import { CLUBS } from '../sims/golf/data.js';
const YD=0.9144;
for (const c of CLUBS.filter(c=>c.tour)) {
  const s={club:c.id,terrain:c.id==='D'?'tee':'fairway',slope:'flat',sev:1,player:'tour'};
  const e=expected(s); const o=odds(s,400);
  console.log(c.id.padEnd(3),'carry',(e.carry/YD).toFixed(0),'total',(e.total/YD).toFixed(0),'roll',((e.total-e.carry)/YD).toFixed(1), o.green!=null?`green ${o.green}% prox ${(o.avgProx/0.3048).toFixed(0)}ft mishit ${o.mishit}%`:`fw ${o.fairway}% sdOff ${(o.sdOff/YD).toFixed(1)}yd`);
}
for (const ft of [3,5,10,20,40]) { const o=odds({club:'P',terrain:'green',slope:'flat',sev:1,player:'tour',puttFt:ft},300); console.log('putt',ft,'made',o.made,'% in3ft',o.inside3,'over6ft',o.long6); }
for (const sl of ['up','down','above','below']) for (const sev of [2]) { const s={club:'7i',terrain:'fairway',slope:sl,sev,player:'tour'}; s.aim=idealAim(s); const e=expected(s); const o=odds(s,300); console.log('7i',sl,'aim',s.aim.toFixed(1),'carry',(e.carry/YD).toFixed(0),'green',o.green,'prox',(o.avgProx/0.3048).toFixed(0)); }
for (const t of ['firstcut','rough','fwbunker','divot','hardpan']) { const s={club:'7i',terrain:t,slope:'flat',sev:1,player:'tour'}; const e=expected(s); const o=odds(s,300); console.log('7i',t,'carry',(e.carry/YD).toFixed(0),'tot',(e.total/YD).toFixed(0),'green',o.green,'prox',(o.avgProx/0.3048).toFixed(0),'mishit',o.mishit,'flyer',o.flyer); }
for (const c of ['GW','SW','LW']) { const o=odds({club:c,terrain:'gsbunker',slope:'flat',sev:1,player:'tour'},300); console.log('bunker',c,'green',o.green,'prox ft',(o.avgProx/0.3048).toFixed(1)); }
for (const p of ['scratch','mid']) { const o=odds({club:'7i',terrain:'fairway',slope:'flat',sev:1,player:p},300); console.log(p,'7i green',o.green,'prox',(o.avgProx/0.3048).toFixed(0)); const d=odds({club:'D',terrain:'tee',slope:'flat',sev:1,player:p},300); console.log(p,'D fw',d.fairway,'avg',(d.avgTotal/YD).toFixed(0)); }
