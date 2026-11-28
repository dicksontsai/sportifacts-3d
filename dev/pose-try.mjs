// Try pose variations on a premier sim without editing it: node dev/pose-try.mjs <out.png> <premier-id> <t> <views> '<json array of overrides>'
// Each override is {"shoulderR":[5,120,165],"wristR":[-45,-20,0],"root":[x,y,z],"yaw":-50}; one row per view, one column per override.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const [,, out, id, t, views = 'right', json = '[{}]'] = process.argv; const tries = JSON.parse(json);
const types = { js: 'text/javascript', html: 'text/html', png: 'image/png' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${srv.address().port}/local.html#premier-${id}`); await pg.waitForTimeout(1500);
await pg.keyboard.press('p');
await pg.evaluate(t => { const s = window.__sf.spec; s._orig = s.sample; window.__sf.seek(t); }, +t);
const shots = [];
for (const v of views.split(',')) {
  await pg.click(`#simCams button:text-is("${{ side: 'Left side', right: 'Right side' }[v] || v[0].toUpperCase() + v.slice(1)}")`); await pg.waitForTimeout(900);
  for (const [i, o] of tries.entries()) {
    await pg.evaluate(([t, o]) => { const s = window.__sf.spec, ch = {};
      for (const k in o) { if (k === 'root') { ch.rx = o.root[0]; ch.ry = o.root[1]; ch.rz = o.root[2]; } else if (k === 'yaw') ch.yaw = o.yaw; else o[k].forEach((v, i) => ch[k + '_' + i] = v); }
      s.sample = tt => ({ ...s._orig(tt), ...ch }); s.update(t); }, [+t, o]);
    await pg.waitForTimeout(200);
    shots.push({ t: `${v} #${i} ${JSON.stringify(o)}`, src: 'data:image/png;base64,' + (await pg.locator('.stageslot[data-slot=sim]').screenshot()).toString('base64') });
  }
}
const n = tries.length, sheet = await b.newPage({ viewport: { width: Math.min(2000, n * 420), height: 100 } });
await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},1fr);gap:2px;background:#111;font:12px system-ui;color:#fff">${shots.map(s => `<div style="position:relative"><img src="${s.src}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:4px;background:#000a;padding:2px 4px;max-width:96%">${s.t}</b></div>`).join('')}</body>`);
await sheet.screenshot({ path: out, fullPage: true });
await b.close(); srv.close();
