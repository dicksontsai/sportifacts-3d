// The shared Claude setting in the footer, with a mocked Claude: node dev/settings-test.mjs <out-dir>
// Checks: the footer shows the recommended setting, a choice is kept across a reload, and a build and an
// Ask Claude question both go out with the chosen model and effort.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || '/tmp/settings-test'; fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'dev/specs/jumpshot-test.json'), 'utf8'));
const { DEFAULT_PREFS, MODELS } = await import('../lib/claudeprefs.js');
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs = []; pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await pg.addInitScript(([s]) => {
  window.__calls = [];
  const sample = async (input, opts = {}) => {
    window.__calls.push({ model: opts.model, modelTier: opts.modelTier, effort: opts.effort, build: typeof input === 'string' && /USER REQUEST/.test(input) });
    const text = typeof input === 'string' && /USER REQUEST/.test(input) ? JSON.stringify(s) : 'A short answer.';
    if (opts.onText) opts.onText({ text, delta: '' });
    return { text, truncated: false, modelTierApplied: opts.modelTier, modelApplied: opts.model };
  };
  sample.json = async (input, opts = {}) => { window.__calls.push({ model: opts.model, modelTier: opts.modelTier, effort: opts.effort, json: true }); return {}; };
  window.claude = { use: async name => name === 'sample' ? sample : null };
}, [spec]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, extra); if (!ok) fail++; };
const base = `http://localhost:${srv.address().port}/local.html`;
await pg.goto(base); await pg.waitForTimeout(1200);
const def = MODELS.find(m => m.id === DEFAULT_PREFS.model);
const now = () => pg.$eval('#claudeSetNow', e => e.textContent);
check('the footer shows the recommended setting', (await now()).includes(def.name) && (await now()).includes(DEFAULT_PREFS.effort) && /recommended/.test(await now()), await now());
await pg.click('#claudeSet summary'); await pg.waitForTimeout(150);
check('one chip per model and effort, the current ones pressed', await pg.$$eval('#claudeModels .chip', a => a.length) === 3 && await pg.$$eval('#claudeEfforts .chip', a => a.length) === 3 && await pg.$$eval('#claudeSet .chip[aria-pressed="true"]', a => a.length) === 2);
await pg.locator('#claudeSet').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(out, 'settings-default.png') });
const other = MODELS.find(m => m.id !== DEFAULT_PREFS.model), eff = DEFAULT_PREFS.effort === 'high' ? 'medium' : 'high';
await pg.click(`#claudeModels .chip:has-text("${other.name}")`); await pg.click(`#claudeEfforts .chip:has-text("${eff[0].toUpperCase() + eff.slice(1)}")`); await pg.waitForTimeout(100);
check('a choice shows in the footer line', (await now()).includes(other.name) && (await now()).includes(eff) && !/recommended/.test(await now()), await now());
await pg.screenshot({ path: path.join(out, 'settings-changed.png') });
await pg.reload(); await pg.waitForTimeout(1200);
check('the choice is kept across a reload', (await now()).includes(other.name) && (await now()).includes(eff));
await pg.goto(base + '#build'); await pg.waitForTimeout(600);
await pg.fill('#ask', 'a jump shot'); await pg.click('#askBtn'); await pg.waitForTimeout(1500);
const build = (await pg.evaluate(() => window.__calls)).find(c => c.build);
check('a build goes out with the chosen model and effort', build && build.model === other.id && build.effort === eff && build.modelTier === other.tier, JSON.stringify(build));
const meta = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims') || '[]').map(s => s._meta)[0]);
check('the sim records them', meta && meta.model === other.id && meta.effort === eff, JSON.stringify(meta && { model: meta.model, effort: meta.effort }));
await pg.setViewportSize({ width: 390, height: 800 }); await pg.goto(base); await pg.waitForTimeout(800);
await pg.click('#claudeSet summary'); await pg.locator('#claudeSet').scrollIntoViewIfNeeded(); await pg.waitForTimeout(150);
check('no sideways scroll on a phone', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
await pg.screenshot({ path: path.join(out, 'settings-phone.png') });
check('no page errors', !errs.length, errs.join(' | '));
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
