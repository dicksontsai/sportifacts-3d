// Export / import of built sims, with a mocked Claude: node dev/io-test.mjs <out-dir>
// Checks: a build records its request, prompt, and the model and effort that answered; the export holds the spec exactly as
// Claude wrote it plus the current moment and camera; an export (or a bare spec) imports and opens
// at the exported moment; a failed build keeps Claude's raw answer for copying; bad input is refused;
// a stored sim says so up front when its build instructions are not today's and can be built again;
// Enhance and Export stay pinned under every Claude-built sim.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || '/tmp/io-test'; fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'dev/specs/jumpshot-test.json'), 'utf8'));
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await pg.addInitScript(([s]) => {
  window.__saved = [];
  window.__prompts = [];
  // the build makes a plain sample call that names its model; this mock answers as that model unless the request says FALLBACK
  const sample = async (input, opts = {}) => {
    window.__prompts.push(JSON.stringify(input)); window.__opts = { model: opts.model, modelTier: opts.modelTier, effort: opts.effort, cache: opts.cache };
    if (typeof input !== 'string' || !/USER REQUEST/.test(input)) return { text: 'ok', truncated: false, modelTierApplied: 'default' };
    if (/BREAK ME/.test(input)) { const text = 'Sure! Here is the sim: {"title": "half'; opts.onText({ text, delta: '' }); return { text, truncated: false, modelTierApplied: 'default' }; }
    if (/CUT OFF/.test(input)) { const text = JSON.stringify(s).slice(0, 200); opts.onText({ text, delta: '' }); return { text, truncated: true, modelTierApplied: 'default' }; }
    const text = /ONE KEY/.test(input) ? JSON.stringify({ title: 'Too short', keyframes: [{ t: 0 }] }) : '```json\n' + JSON.stringify(s) + '\n```';
    opts.onText({ text, delta: '' });
    return /FALLBACK/.test(input) ? { text, truncated: false, modelTierApplied: 'default' } : { text, truncated: false, modelTierApplied: 'default', modelApplied: opts.model };
  };
  const downloads = { save: async f => { window.__saved.push(f); return { status: 'saved' }; } };
  window.claude = { use: async name => name === 'sample' ? sample : name === 'downloads' ? downloads : null };
}, [spec]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, extra); if (!ok) fail++; };
const base = `http://localhost:${srv.address().port}/local.html`;
await pg.goto(base + '#build'); await pg.waitForTimeout(1500);

// build, then export
await pg.fill('#ask', 'a jump shot'); await pg.click('#askBtn'); await pg.waitForTimeout(1500);
check('build opens the sim', await pg.evaluate(() => location.hash) === '#sim-1');
await pg.keyboard.press('p'); await pg.evaluate(() => window.__sf.seek(0.9)); await pg.waitForTimeout(300);
await pg.click('#simCams button >> nth=2'); await pg.waitForTimeout(1100);
await pg.click('#simPanel .setup-actions button:has-text("Export")'); await pg.waitForTimeout(200);
const ex = JSON.parse(await pg.$eval('#simPanel details.io textarea', e => e.value));
check('export kind', ex.kind === 'sportifacts-sim' && ex.version === 1);
check('export has the request', ex.build.request === 'a jump shot');
check('export has the full prompt', /USER REQUEST: a jump shot/.test(ex.build.prompt) && /JOINT ANGLES/.test(ex.build.prompt));
check('export has the model tier and build time', ['quick', 'default', 'complex'].includes(ex.build.modelTier) && !!Date.parse(ex.build.builtAt));
const asked = await pg.evaluate(() => window.__opts);
check('the build names its model and effort and asks afresh', /^claude-/.test(asked.model) && ['low', 'medium', 'high'].includes(asked.effort) && asked.cache === false, JSON.stringify(asked));
check('export records the model that answered and the effort', ex.build.model === asked.model && ex.build.modelRequested === asked.model && ex.build.effort === asked.effort && ex.build.modelTierApplied === 'default' && !('modelNote' in ex.build), JSON.stringify({ ...ex.build, prompt: undefined }));
check('export spec is exactly what Claude wrote', JSON.stringify(ex.spec) === JSON.stringify(spec));
check('export has the moment and camera', Math.abs(ex.view.time - 0.9) < 0.01 && ex.view.camera === 'front' && ex.view.cameraPos.length === 3, JSON.stringify(ex.view));
await pg.click('#simPanel details.io button:has-text("Copy JSON")'); await pg.waitForTimeout(300);
const clip = await pg.evaluate(() => navigator.clipboard.readText());
check('copy puts the export on the clipboard', JSON.parse(clip).build.request === 'a jump shot', await pg.$eval('#simPanel details.io .status', e => e.textContent));
await pg.click('#simPanel details.io button:has-text("Download")'); await pg.waitForTimeout(300);
const saved = await pg.evaluate(() => window.__saved.map(f => ({ filename: f.filename, n: f.data.length })));
check('download saves a .json file', saved.length === 1 && saved[0].filename === 'sportifacts-' + spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '.json', JSON.stringify(saved));
await pg.locator('#simPanel').screenshot({ path: out + '/export.png' });
await pg.fill('#simPanel .chat textarea', 'What should I notice?'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
const chatPrompt = await pg.evaluate(() => window.__prompts.at(-1) || '');
check('chat sees the sim but not the build details', /CURRENT SIM JSON/.test(chatPrompt) && !/_meta|USER REQUEST/.test(chatPrompt));

// the example exports too, with its request
await pg.evaluate(() => { location.hash = 'sim-0'; }); await pg.waitForTimeout(800);
await pg.click('#simPanel .setup-actions button:has-text("Export")'); await pg.waitForTimeout(200);
const ex0 = JSON.parse(await pg.$eval('#simPanel details.io textarea', e => e.value));
check('example export names its request', /Volleyball spike/.test(ex0.build.request) && Array.isArray(ex0.spec.keyframes));

// import the export: opens at the same instant and camera
await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(500);
await pg.click('details.io:has(#impText) summary');
await pg.fill('#impText', clip); await pg.click('#impBtn'); await pg.waitForTimeout(1500);
check('import opens a new sim', await pg.evaluate(() => location.hash) === '#sim-2');
check('import opens at the exported moment', Math.abs(await pg.evaluate(() => window.__sf.spec.t) - 0.9) < 0.02);
const cam = await pg.evaluate(() => window.__sf.stage.camera.position.toArray().map(n => +n.toFixed(3)));
check('import restores the camera', JSON.stringify(cam) === JSON.stringify(ex.view.cameraPos), JSON.stringify(cam));
const stored = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')));
check('import keeps the build details', stored.length === 2 && stored[1]._meta.request === 'a jump shot' && !!stored[1]._meta.importedAt);
await pg.locator('.stageslot[data-slot=sim]').screenshot({ path: out + '/imported.png' });

// bare spec inside a code fence, bad input
await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(500);
await pg.fill('#impText', 'Here you go:\n```json\n' + JSON.stringify(spec) + '\n```'); await pg.click('#impBtn'); await pg.waitForTimeout(1200);
check('a bare spec imports', await pg.evaluate(() => location.hash) === '#sim-3');
await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(500);
for (const [name, text, re] of [['not JSON', 'hello', /not JSON/], ['no keyframes', '{"title":"x"}', /keyframes/], ['one keyframe', '{"keyframes":[{"t":0}]}', /two keyframes/], ['refusal', '{"refusal":true,"keyframes":[]}', /declined/]]) {
  await pg.fill('#impText', text); await pg.click('#impBtn'); await pg.waitForTimeout(200);
  const m = await pg.$eval('#impStatus', e => e.textContent);
  check(`import refuses ${name}`, re.test(m) && await pg.evaluate(() => location.hash) === '#build', JSON.stringify(m));
}
await pg.locator('[data-screen=build] .panel >> nth=0').screenshot({ path: out + '/import.png' });

// failed builds keep the raw answer
for (const [q, want] of [['BREAK ME', r => r.reply.includes('"half') && r.spec === null], ['CUT OFF', r => r.reply.length === 200 && r.spec === null], ['ONE KEY', r => r.spec && r.spec.title === 'Too short' && /^claude-/.test(r.build.model) && !!r.build.effort]]) {
  await pg.fill('#ask', q); await pg.click('#askBtn'); await pg.waitForTimeout(500);
  check(`"${q}" offers the raw answer`, await pg.$eval('#askDebug', e => !e.hidden));
  await pg.click('#askRawBtn'); await pg.waitForTimeout(200);
  const r = JSON.parse(await pg.evaluate(() => navigator.clipboard.readText()));
  check(`"${q}" copy holds request, prompt and answer`, r.kind === 'sportifacts-failed-build' && r.build.request === q && /USER REQUEST/.test(r.build.prompt) && want(r), r.error);
}
check('failed builds add no sim', (await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')))).length === 3);
// building a stored sim again: offered up front only when its build instructions are not today's. Enhance and Export stay pinned on every sim.
const againAt = async n => { await pg.evaluate(n => { location.hash = 'sim-' + n; }, n); await pg.waitForTimeout(700); return pg.$eval('#simPanel .again.stale', e => ({ stale: true, btn: e.querySelector('button').textContent, text: e.textContent, first: e.previousElementSibling === e.parentElement.firstElementChild })).catch(() => null); };
const pinned = () => pg.$eval('#simPanel .setup-actions', e => ({ btns: [...e.querySelectorAll('button')].map(b => b.textContent), sticky: getComputedStyle(e).position === 'sticky', last: e === e.parentElement.lastElementChild })).catch(() => null);
check('the example has no build-again box', await againAt(0) === null);
const pin0 = await pinned();
check('the example pins Enhance and Export under its panel', pin0 && pin0.sticky && pin0.last && pin0.btns.join('|') === 'Enhance this sim|Export', JSON.stringify(pin0));
check('a sim built with today\'s instructions has no build-again box', await againAt(1) === null && (await pg.$eval('#simPanel', e => e.textContent)).includes('Build it again') === false);
const pin1 = await pinned();
check('a stored sim pins Enhance and Export too', pin1 && pin1.sticky && pin1.btns.length === 2, JSON.stringify(pin1));
const bare = await againAt(3);
check('a sim with no build record is flagged and uses its title as the request', bare && bare.stale && bare.first && bare.btn === 'Rebuild with the latest instructions' && bare.text.includes(`Request: "${spec.title}"`), JSON.stringify(bare));
await pg.locator('#simPanel').screenshot({ path: out + '/again.png' });
await pg.click('#simPanel .again button'); await pg.waitForTimeout(1500);
const after = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')));
check('rebuild makes the next version of the same sim, not another copy', await pg.evaluate(() => location.hash) === '#sim-3' && after.length === 3 && after[2]._meta.v === 2 && after[2]._meta.how === 'rebuild' && after[2]._meta.request === spec.title && /USER REQUEST/.test(after[2]._meta.prompt) && after[2]._history.length === 1 && after[2]._history[0]._meta.v === 1 && !after[2]._history[0]._meta.prompt, JSON.stringify(after.map(x => [x._meta.v, (x._history || []).length])));
check('the rebuilt sim is no longer flagged', (await pg.$('#simPanel .again.stale')) === null);
const vbox = () => pg.$eval('#simPanel details.vers', e => ({ sum: e.querySelector('summary').textContent, rows: [...e.querySelectorAll('.verlist button')].map(b => b.textContent), on: [...e.querySelectorAll('.verlist button.on')].map(b => b.querySelector('.pid').textContent).join() })).catch(() => null);
const v2 = await vbox();
check('the sim lists its versions, newest first, with how each was made', v2 && /^Version 2 of 2, the latest\. Rebuilt with newer instructions/.test(v2.sum) && v2.rows.length === 2 && /^v2Rebuilt with newer instructions/.test(v2.rows[0]) && /showing/.test(v2.rows[0]) && /^v1Imported/.test(v2.rows[1]) && v2.on === 'v2', JSON.stringify(v2));
check('the sim list counts the versions', /2 versions/.test(await pg.evaluate(() => { location.hash = 'build'; return new Promise(r => setTimeout(() => r(document.querySelectorAll('#simList li')[3].textContent), 400)); })));
await pg.evaluate(() => { location.hash = 'sim-3'; }); await pg.waitForTimeout(700);
await pg.click('#simPanel details.vers summary'); await pg.click('#simPanel .verlist li:nth-child(2) button'); await pg.waitForTimeout(700);
const v1 = await vbox(), sw = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims'))[2]);
check('picking an older version shows it and keeps the others', v1 && /^Version 1 of 2\./.test(v1.sum) && v1.on === 'v1' && sw._meta.v === 1 && sw._history.length === 1 && sw._history[0]._meta.v === 2 && await pg.$eval('#simPanel details.vers', e => e.open), JSON.stringify(v1));
check('an older version does not offer another rebuild', (await pg.$('#simPanel .again.stale')) === null);
await pg.locator('#simPanel').screenshot({ path: out + '/versions.png' });
await pg.click('#simPanel .verlist li:nth-child(1) button'); await pg.waitForTimeout(700);
check('picking the latest version again restores it', (await vbox()).on === 'v2' && (await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims'))[2]._meta.v)) === 2);
check('the export holds one version, with its number', await pg.evaluate(() => { const d = document.querySelector('#simPanel details.io'); d.open = true; d.dispatchEvent(new Event('toggle')); const e = JSON.parse(d.querySelector('textarea').value); return e.build.v === 2 && e.build.how === 'rebuild' && !('_history' in e.spec) && !('_meta' in e.spec); }));
await pg.evaluate(() => { const a = JSON.parse(localStorage.getItem('sf.sims')); a[0]._meta.prompt = 'older instructions\nUSER REQUEST: a jump shot'; localStorage.setItem('sf.sims', JSON.stringify(a)); });
await pg.reload(); await pg.waitForTimeout(1500);
const old = await againAt(1);
check('a sim built with older instructions is flagged', old && old.stale && /older build instructions/.test(old.text) && old.btn === 'Rebuild with the latest instructions', JSON.stringify(old));
// a build the named model did not answer says so instead of claiming a model
await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(500);
await pg.fill('#ask', 'FALLBACK jump shot'); await pg.click('#askBtn'); await pg.waitForTimeout(1500);
const fb = (await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')))).at(-1)._meta;
check('a fallback build records no model id, the tier that answered and a note', fb.model === null && /^claude-/.test(fb.modelRequested) && fb.modelTierApplied === 'default' && !!fb.effort && /did not answer/.test(fb.modelNote), JSON.stringify({ ...fb, prompt: undefined }));
// the same request built again from the Build screen is a new version of that sim; copies stored before versions existed are folded together on load
const nBefore = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')).length);
await pg.evaluate(() => { location.hash = 'build'; }); await pg.waitForTimeout(500);
await pg.fill('#ask', 'A Jump  shot'); await pg.click('#askBtn'); await pg.waitForTimeout(1500);
const same = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')));
check('building a request that already has a sim adds a version to it', await pg.evaluate(() => location.hash) === '#sim-1' && same.length === nBefore && same[0]._meta.how === 'again' && same[0]._history.length >= 1, JSON.stringify([same.length, nBefore, same[0]._meta.how]));
await pg.evaluate(s => { const mk = (title, at) => ({ ...s, title, _meta: { request: 'Raking leaves', prompt: 'p', builtAt: at } }); localStorage.setItem('sf.sims', JSON.stringify([mk('Copy one', '2026-01-01T00:00:00Z'), { ...s, title: 'Other', _meta: { request: 'Other thing', builtAt: '2026-01-01T12:00:00Z' } }, mk('Copy three', '2026-01-03T00:00:00Z'), mk('Copy two', '2026-01-02T00:00:00Z')])); }, spec);
await pg.reload(); await pg.waitForTimeout(1500);
const folded = await pg.evaluate(() => JSON.parse(localStorage.getItem('sf.sims')));
check('three stored copies of one request become one sim with three versions', folded.length === 2 && folded[0].title === 'Copy three' && folded[0]._meta.v === 3 && folded[0]._history.map(h => h.title + h._meta.v).join() === 'Copy one1,Copy two2' && folded[1].title === 'Other', JSON.stringify(folded.map(f => [f.title, f._meta.v, (f._history || []).length])));
await pg.evaluate(() => { location.hash = 'sim-1'; }); await pg.waitForTimeout(700);
check('the folded sim opens on its newest version and lists all three', await pg.$eval('#simPanel h2', e => e.textContent) === 'Copy three' && (await vbox()).rows.length === 3);
check('no page errors', errs.length === 0);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
