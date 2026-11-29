// Make a test video of any sim spec, for trying the shared "fix my motion" screen (motion-video.js).
// usage: node dev/render-motion.mjs out.webm <spec> [azimuth] [variant] [rate] [flip]
//   spec: a module under sims/ that exports a spec (e.g. sims/premier/tennis-serve.js), or a .json file
//   azimuth: where the camera stands around the athlete, degrees in the sim's world (0 = +Z, 90 = +X). Default 90.
//   variant: none | stiff (shallow knees and trunk) | lowarm (right arm kept low and bent) | still (stands at the first pose)
//   rate: 1 = real speed, 1.5 = the athlete moves 1.5 times slower. flip: "flip" mirrors the picture (a left-hander).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import os from 'os'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, specPath, az = '90', variant = 'none', rate = '1', flip = ''] = process.argv;
let raw;
if (specPath.endsWith('.json')) { raw = JSON.parse(fs.readFileSync(specPath, 'utf8')); raw = raw.spec || raw; }
else { const m = await import(url.pathToFileURL(path.resolve(root, specPath)).href); raw = Object.values(m).find(v => v && v.keyframes); }
raw = JSON.parse(JSON.stringify(raw));
const each = fn => raw.keyframes.forEach(k => { k.joints = k.joints || {}; fn(k); });
const mul = (k, n, i, f) => { if (k.joints[n]) k.joints[n][i] *= f; };
if (variant === 'stiff') each(k => { for (const s of 'LR') { mul(k, 'knee' + s, 0, 0.4); mul(k, 'hip' + s, 0, 0.6); } for (const n of ['pelvis', 'spine', 'chest']) for (const i of [0, 1, 2]) mul(k, n, i, 0.55); if (k.root) k.root[1] = 0.95 - (0.95 - k.root[1]) * 0.4; });
if (variant === 'lowarm') each(k => { mul(k, 'shoulderR', 1, 0.6); mul(k, 'shoulderR', 0, 0.7); if (k.joints.elbowR) k.joints.elbowR[0] = Math.min(140, k.joints.elbowR[0] + 30); });
if (variant === 'still') { const k0 = raw.keyframes[0]; raw.keyframes = raw.keyframes.map(k => ({ ...JSON.parse(JSON.stringify(k0)), t: k.t })); raw.plants = []; raw.steps = []; }
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 960, height: 720 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/dev/spec-dev.html`);
await pg.waitForFunction(() => document.title === 'ready');
const info = await pg.evaluate(r => window.load(r), raw);
// camera: around the middle of where the athlete goes, far enough back for a jump and a raised arm
const roots = raw.keyframes.filter(k => k.root).map(k => k.root), cx = roots.reduce((a, r) => a + r[0], 0) / (roots.length || 1), cz = roots.reduce((a, r) => a + r[2], 0) / (roots.length || 1);
const a = +az * Math.PI / 180, d = 4.9, cam = `${cx + Math.sin(a) * d},1.2,${cz + Math.cos(a) * d}>${cx},1.15,${cz}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-'));
const fps = 30; let k = 0;
for (let t = 0; t <= info.duration * +rate + 1e-6; t += 1 / fps) {
  await pg.evaluate(([t, cam]) => window.show(t, cam), [t / +rate, cam]); await pg.waitForTimeout(25);
  await pg.screenshot({ path: `${dir}/f${String(k++).padStart(4, '0')}.png` });
}
await b.close(); srv.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/f%04d.png`, ...(flip === 'flip' ? ['-vf', 'hflip'] : []), '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-pix_fmt', 'yuv420p', out]);
fs.rmSync(dir, { recursive: true });
console.log('wrote', out, k, 'frames');
