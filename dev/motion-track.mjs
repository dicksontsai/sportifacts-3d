// Track a video with the pose model and save the raw track, for dev/motion-match.mjs.
// usage: node dev/motion-track.mjs clip.webm out.json   (slow in headless: a minute or two per clip)
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, vid, out] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', wasm: 'application/wasm', webm: 'video/webm', mp4: 'video/mp4', txt: 'text/plain' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const p = u.startsWith('/__vid') ? path.resolve(vid) : path.join(root, u); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage();
pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:${srv.address().port}/dev/spec-dev.html`);
const track = await pg.evaluate(async src => {
  const { trackVideo } = await import('/lib/posevideo.js');
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(await (await fetch(src)).blob()); document.body.append(v); // a blob can be seeked; this plain file server cannot serve byte ranges
  return JSON.stringify(await trackVideo(v, { fps: 30 }));
}, '/__vid.' + vid.split('.').pop());
fs.writeFileSync(out, track); const t = JSON.parse(track);
console.log('wrote', out, t.frames.length, 'frames,', t.frames.filter(f => f.world).length, 'with a person');
await b.close(); srv.close();
