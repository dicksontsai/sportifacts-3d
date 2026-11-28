// Evaluate a JS expression in the golf dev page: node dev/eval.mjs "<setup query>" "<expression>"
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 300, height: 300 } });
pg.on('pageerror', e => console.log('pageerror:', e.message)); pg.on('console', m => console.log('console:', m.text()));
await pg.goto(`http://localhost:${srv.address().port}/dev/golf-dev.html?${process.argv[2]}`);
await pg.waitForFunction(() => document.title !== '', null, { timeout: 30000 });
console.log(JSON.stringify(await pg.evaluate(process.argv[3])));
await b.close(); srv.close();
