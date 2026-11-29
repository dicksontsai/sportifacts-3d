// Contact sheet of any sim spec, for checking poses by eye from several cameras.
// usage: node dev/spec-sheet.mjs <out.png> <module-path-from-repo-root>[#exportName] | <file.json> <times> <cams> [probe]
//   a .json file may be a bare spec or a sim export (its "spec" is used)
//   times: 0.5,1.2,...  or "moments"     cams: side,front,behind,overhead or "x,y,z>tx,ty,tz" separated by ';'
//   TILE=420 sets the tile size. A last argument "probe" prints joint positions at each time instead.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, mod, timesArg = 'moments', camsArg = 'side', mode] = process.argv;
const size = +(process.env.TILE || 420);
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: size, height: size } });
pg.on('pageerror', e => console.log('pageerror:', e.message)); pg.on('console', m => m.type() === 'error' && console.log('console:', m.text()));
await pg.goto(`http://localhost:${srv.address().port}/dev/spec-dev.html`);
await pg.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
const [mpath, name] = mod.split('#');
const json = mpath.endsWith('.json') ? (o => (o && o.spec && o.spec.keyframes ? o.spec : o))(JSON.parse(fs.readFileSync(mpath, 'utf8'))) : null;
const info = json ? await pg.evaluate(raw => window.load(raw), json) : await pg.evaluate(([p, n]) => window.loadModule('/' + p, n), [mpath, name]);
const times = mode === 'eval' ? [] : timesArg === 'moments' ? info.moments.map(m => m[1]) : timesArg.split(',').map(Number);
if (mode === 'eval') { console.log(JSON.stringify(await pg.evaluate(timesArg))); }
else if (mode === 'probe') { for (const t of times) console.log(t, JSON.stringify(await pg.evaluate(t => window.probe(t), t))); }
else {
  const tmp = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.sheet-')); const files = [];
  for (const cam of camsArg.split(';')) for (const t of times) {
    await pg.evaluate(([t, cam]) => window.show(t, cam), [t, cam]); await pg.waitForTimeout(80);
    await pg.evaluate(([t, cam]) => window.show(t, cam), [t, cam]);
    const f = path.join(tmp, `${String(files.length).padStart(3, '0')}.png`); await pg.screenshot({ path: f });
    execFileSync('convert', [f, '-gravity', 'NorthWest', '-fill', 'white', '-undercolor', '#000a', '-pointsize', '14', '-annotate', '+4+4', ` t=${t} `, f]); files.push(f);
  }
  execFileSync('montage', [...files, '-tile', `${process.env.COLS || times.length}x`, '-geometry', '+2+2', '-background', '#111', out]);
  fs.rmSync(tmp, { recursive: true }); console.log('wrote', out, files.length, 'tiles');
}
await b.close(); srv.close();
