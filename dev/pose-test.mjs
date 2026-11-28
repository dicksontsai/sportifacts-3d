// usage: node dev/pose-test.mjs video.webm|raw-track.json face|dtl [save-raw.json]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, vid, view = 'face'] = process.argv;
const types = { json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', wasm: 'application/wasm', webm: 'video/webm', txt: 'text/plain' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const p = u.startsWith('/__vid') ? path.resolve(vid) : path.join(root, u); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage();
pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:${srv.address().port}/dev/pose-test.html?${vid.endsWith('.json') ? 'raw=/__vid.json' : 'src=/__vid.webm'}&view=${view}`);
await pg.waitForFunction(() => document.title === 'done', null, { timeout: 300000 });
console.log(JSON.stringify(await pg.evaluate(() => window.result)));
if (process.argv[4]) fs.writeFileSync(process.argv[4], JSON.stringify(await pg.evaluate(() => window.raw)));
await b.close(); srv.close();
