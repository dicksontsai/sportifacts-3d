// Run saved pose tracks through the "fix my motion" fit for one sim, without tracking a video again.
// usage: node dev/motion-match.mjs <sim route, e.g. premier-tennis-serve> track.json [more.json ...]   (raw tracks from dev/motion-track.mjs)
// Prints, per track, whether the clip is accepted and the numbers behind the decision (see checkMotion in lib/motionmatch.js).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, base, ...files] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', jpg: 'image/jpeg' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
pg.on('pageerror', e => console.log('pageerror:', e.message, e.stack?.split('\n')[1]));
await pg.goto(`http://localhost:${srv.address().port}/local.html#${base}-video`);
await pg.waitForSelector('#mvGo', { timeout: 20000 });
for (const f of files) {
  const track = JSON.parse(fs.readFileSync(f, 'utf8'));
  const r = await pg.evaluate(([track, base]) => { const t0 = performance.now(); const sub = window.__sf.mvSubject(base); const r = window.__sf.mv.debug.analyse(track, sub); r.ms = Math.round(performance.now() - t0); return r; }, [track, base]);
  const c = Object.fromEntries(r.gate.gate.checks.map(x => [x.id, x.value + (x.pass ? '' : ' FAIL')]));
  console.log(`${path.basename(f).padEnd(28)} ${r.ok ? 'accepted' : 'TURNED AWAY'}  ${JSON.stringify(c)}  mirror ${r.gate.mirror}  camAz ${Math.round(r.gate.camAz)}  ${r.ms} ms${r.ok ? '\n    ' + r.diffs.join(' | ') + `\n    clip ${r.t0.toFixed(2)}-${r.t1.toFixed(2)} for model ${r.core.map(x => x.toFixed(2)).join('-')}; moments clip/model: ` + r.times.map((t, i) => `${t.toFixed(2)}/${r.model[i].toFixed(2)}`).join(' ') : ''}`);
}
await b.close(); srv.close();
