// Make a test/sample swing video from the 3D model. usage: node dev/render-swing.mjs out.webm view fault [w h]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, view = 'face', fault = 'none', w = 960, h = 720] = process.argv;
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
await pg.goto(`http://localhost:${srv.address().port}/dev/render.html?view=${view}&fault=${fault}`);
await pg.waitForFunction(() => document.title === 'ready');
await pg.evaluate(v => window.cam(v), view);
const dir = fs.mkdtempSync('/tmp/claude-0/-home-user/1bb522a9-5ede-5adc-951a-2278be65e935/scratchpad/frames-');
const fps = 30, t0 = 0.3, t1 = 3.4; let k = 0;
for (let t = t0; t <= t1 + 1e-6; t += 1 / fps) {
  await pg.evaluate(t => window.show(t), t); await pg.waitForTimeout(30);
  await pg.screenshot({ path: `${dir}/f${String(k++).padStart(4, '0')}.png` });
}
await b.close(); srv.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/f%04d.png`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-pix_fmt', 'yuv420p', out]);
fs.rmSync(dir, { recursive: true });
console.log('wrote', out, k, 'frames');
