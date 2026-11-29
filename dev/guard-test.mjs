// Build with Claude content guard, with a mocked Claude: node dev/guard-test.mjs <out-dir>
// Checks: the build prompt carries the content rules, a {"refusal": true} answer shows the page's
// polite message and adds no sim, a normal answer still builds, and new prop / ball shapes load.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || '/tmp/guard-test'; fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'dev/specs/jumpshot-test.json'), 'utf8'));
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await pg.addInitScript(([s]) => {
  window.__prompts = [];
  // a build is a plain sample call whose answer is the sim as JSON text
  const sample = async prompt => {
    if (typeof prompt !== 'string' || !/USER REQUEST/.test(prompt)) return { text: 'ok', truncated: false };
    window.__prompts.push(prompt);
    if (/REFUSE ME/.test(prompt)) return { text: '{"refusal": true}', truncated: false };
    const o = JSON.parse(JSON.stringify(s)); o.title = 'Shapes'; o.props = [{ type: 'hammer', attach: 'handR', length: 0.4 }, { type: 'shovel', attach: 'handL', length: 1.2 }]; o.ball.shape = /box/.test(prompt) ? 'box' : 'football'; return { text: JSON.stringify(o), truncated: false };
  };
  window.claude = { use: async name => name === 'sample' ? sample : null };
}, [spec]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, extra); if (!ok) fail++; };
await pg.goto(`http://localhost:${srv.address().port}/local.html#build`); await pg.waitForTimeout(1500);
check('example chips have icons', await pg.$$eval('#askEx .chip .ico', e => e.length) >= 8);
await pg.screenshot({ path: out + '/build.png' });
const n0 = await pg.$$eval('#simList li', e => e.length);
await pg.fill('#ask', 'REFUSE ME'); await pg.click('#askBtn'); await pg.waitForTimeout(600);
const msg = await pg.$eval('#askStatus', e => e.textContent);
check('refusal shows the polite message', /can't build that one/.test(msg), JSON.stringify(msg));
check('refusal adds no sim', await pg.$$eval('#simList li', e => e.length) === n0);
check('refusal stays on the build screen', await pg.evaluate(() => location.hash) === '#build');
check('nothing saved', await pg.evaluate(() => (JSON.parse(localStorage.getItem('sf.sims') || '[]')).length) === 0);
const pr = await pg.evaluate(() => window.__prompts[0]);
check('prompt has content rules', /DO NOT BUILD/.test(pr) && /"refusal": true/.test(pr) && /everyday or working tasks/.test(pr));
await pg.screenshot({ path: out + '/refused.png' });
for (const q of ['a football throw', 'lifting a box']) {
  await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(400);
  await pg.fill('#ask', q); await pg.click('#askBtn'); await pg.waitForTimeout(1500);
  check(`"${q}" builds and opens`, /^#sim-\d+$/.test(await pg.evaluate(() => location.hash)));
  await pg.keyboard.press('p'); await pg.evaluate(() => window.__sf && window.__sf.seek(0.9)); await pg.waitForTimeout(300);
  await pg.locator('.stageslot[data-slot=sim]').screenshot({ path: `${out}/${q.replace(/ /g, '-')}.png` });
}
check('no page errors', errs.length === 0);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
