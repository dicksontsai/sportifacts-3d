// Dump the text of the Setup, Positions and Shot tabs for a list of setups, so the copy can be read against the model.
// usage: node dev/tab-text.mjs out.json '{"club":"7i","terrain":"rough"}' ...   (or SETUPS=file.json with an array of setups)
// Needs local.html (node dev/build-local.mjs). Each entry: { setup, title, hud, setupTab, positions: { P1: text, ... }, shot }.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [,, out, ...args] = process.argv;
const setups = process.env.SETUPS ? JSON.parse(fs.readFileSync(process.env.SETUPS, 'utf8')) : args.map(a => JSON.parse(a));
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', jpg: 'image/jpeg' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const res = [];
for (const setup of setups) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 500 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(s => { localStorage.setItem('sf.setup', s); }, JSON.stringify(setup));
  await pg.goto(`http://localhost:${srv.address().port}/local.html#golf-swing`); await pg.waitForSelector('#swingPanel .tabs button', { timeout: 30000 });
  const text = sel => pg.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : null; }, sel);
  const tab = async name => { await pg.click(`#swingPanel .tabs button:has-text("${name}")`); await pg.waitForTimeout(60); };
  const e = { setup, title: await text('#swingPanel h2, #swingPanel h1'), hud: await text('#setupHud') };
  await tab('Setup'); e.setupTab = await text('#swingPanel');
  await tab('Positions'); e.positions = {};
  for (const id of await pg.evaluate(() => [...document.querySelectorAll('#swingPanel .pos .pid')].map(x => x.textContent === 'Top' ? 'top' : x.textContent))) {
    await pg.evaluate(id => { location.hash = '#golf-pos-' + id; }, id); await pg.waitForTimeout(90);
    e.positions[id] = ((await text('#swingPanel')) || '').split('Previous')[0];
  }
  await pg.evaluate(() => { location.hash = '#golf-swing'; }); await pg.waitForTimeout(90);
  await pg.evaluate(seed => window.__sf.hit(seed), +(process.env.SEED || 1)); await pg.waitForTimeout(150);
  await tab('Shot'); await pg.click('text=Skip to result').catch(() => {}); await pg.waitForTimeout(250); e.shot = await text('#swingPanel');
  if (errs.length) e.errors = errs;
  res.push(e); await ctx.close();
  if (res.length % 10 === 0) console.log(res.length, 'of', setups.length);
}
fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log('wrote', out, res.length);
await b.close(); srv.close();
