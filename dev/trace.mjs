// Print where body points are, frame by frame, for one premier sim, without a browser: the quickest way to see how a foot,
// knee or the hips travel between two key moments.
// usage: node dev/trace.mjs <premier id> <from s> <to s> [step s] [columns]
//   columns, comma separated: any point (toeL, heelR, ankleL, kneeR, hipL, pelvis, head, wristR, palmR, ball ...) prints x, height
//   above the ground, z; ang:hipR-kneeR-ankleR prints the angle at the middle point; reach:R prints hip to ankle over leg length.
// example: node dev/trace.mjs tennis-serve 1.6 1.9 0.0167 pelvis,toeL,ang:hipL-kneeL-ankleL,reach:L
if (!globalThis.document) globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() { }, getImageData: () => ({ data: [] }), putImageData() { } }) }) };
const { playback, angle } = await import('./bake.mjs'); const { PREMIER } = await import('../sims/premier/index.js'); const { moundHeight } = await import('../lib/specplayer.js');
const [,, id, t0, t1, dt = 1 / 60, cols = 'toeL,heelL,toeR,heelR'] = process.argv;
const e = PREMIER.find(p => p.id === id), pb = playback(e.spec), mound = (e.spec.environment.fixtures || []).some(f => f.type === 'mound');
for (let t = +t0; t <= +t1 + 1e-9; t += +dt) { const r = pb.at(t); console.log(t.toFixed(3), cols.split(',').map(c => { if (c.startsWith("reach:")) { const sd = c.slice(6); return c + " " + (r["hip" + sd].distanceTo(r["ankle" + sd]) / 0.89).toFixed(3); } if (c.startsWith("ang:")) { const [a, b, d] = c.slice(4).split('-'); return c.slice(4) + ' ' + angle(r[a], r[b], r[d]).toFixed(0); } const p = r[c]; const g = mound && /toe|heel/.test(c) ? moundHeight(p.x, p.z) : 0; return `${c} ${p.x.toFixed(2)},${(p.y - g).toFixed(3)},${p.z.toFixed(2)}`; }).join(' | ')); }
