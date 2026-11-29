// Drive the Ask Claude chat with a mocked Claude: node dev/chat-mock.mjs <out-dir>
// Checks: golf Ask tab answers with context, a built sim gets an OFFER chip, and
// accepting it applies a returned ```sim block (then Undo restores the old one), and the
// opening research chip asks the most capable model, rebuilds the sim and lists its references.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import url from 'url';
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || '/tmp/chat-mock'; fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'dev/specs/jumpshot-test.json'), 'utf8'));
const types = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
pg.on('pageerror', e => console.log('pageerror:', e.message));
await pg.addInitScript(([s]) => {
  try { localStorage.setItem('sf.sims', JSON.stringify([s])); } catch { }
  window.__prompts = [];
  const fixed = JSON.parse(JSON.stringify(s)); fixed.title = 'Jump shot (guide hand fixed)'; fixed.contacts = [{ hand: 'handL', on: 'ball', from: 0.5, to: 1.06 }];
  const replies = [
    'At the set point the guide hand sits on the side of the ball, fingers up, and only steadies it. In this sim the left hand drifts off early, which is a model error, not technique.\n\nOFFER: Research the guide hand placement',
    'I kept the hand on the side of the ball from the gather to release.\n```sim\n' + JSON.stringify(fixed) + '\n```',
  ];
  const studied = JSON.parse(JSON.stringify(s)); studied.title = 'Jump shot (researched)';
  studied.sources = ['First Author A, Second Author B (2000). A placeholder study title long enough to count as a full reference. Journal of Placeholders 1(2), 10-20.', 'Third Author C (2001). Another placeholder reference for the list. Placeholder Press.'];
  const research = 'This rests on what I already know; I cannot look anything up from here.\n\n1. Release came after the peak of the jump. Good shooters let go just before the top, so the release key moved 0.05 s earlier (First Author and Second Author 2000).\n2. The elbow sat outside the shoulder at the set point. It now stays under the ball (Third Author 2001).\n```sim\n' + JSON.stringify(studied) + '\n```';
  let n = 0; window.__tiers = [];
  const sample = async (input, opts) => {
    window.__prompts.push(input); window.__tiers.push(opts.modelTier); const txt = /Research how this motion is really performed/.test(input.at(-1).content) ? research : /golf/i.test(JSON.stringify(input).slice(0, 4000)) && /Golf Swing Lab/.test(JSON.stringify(input)) ? 'Your ball is forward of centre because the 7-iron bottoms out just after the ball.' : replies[Math.min(n++, replies.length - 1)];
    for (let i = 40; i < txt.length; i += 400) { opts.onText && opts.onText({ text: txt.slice(0, i), delta: '' }); await new Promise(r => setTimeout(r, 10)); }
    return { text: txt, truncated: false };
  };
  sample.json = async () => ({});
  window.claude = { use: async name => name === 'sample' ? sample : null };
}, [spec]);
const base = `http://localhost:${srv.address().port}/local.html`;
const P = (...a) => console.log(...a);
// golf
await pg.goto(base + '#golf-swing'); await pg.waitForTimeout(1500);
await pg.click('.tabs button:has-text("Ask Claude")');
await pg.click('#swingPanel .chat .chips button >> nth=0'); await pg.waitForTimeout(800);
P('golf reply:', await pg.$eval('#swingPanel .chat .msg.cl', e => e.textContent));
P('golf prompt has setup:', await pg.evaluate(() => JSON.stringify(window.__prompts[0]).includes('Setup checklist')));
await pg.locator('#swingPanel').screenshot({ path: out + '/golf-chat.png' });
// sim
await pg.goto(base + '#sim-1'); await pg.waitForTimeout(1500);
await pg.fill('#simPanel .chat textarea', "Why isn't the left hand on the ball?"); await pg.keyboard.press('Enter'); await pg.waitForTimeout(800);
P('sim offer chip:', await pg.$eval('#simPanel .chat .chips button.offer', e => e.textContent).catch(() => 'none'));
P('sim prompt has JSON:', await pg.evaluate(() => JSON.stringify(window.__prompts.at(-1)).includes('CURRENT SIM JSON')));
await pg.locator('#simPanel').screenshot({ path: out + '/sim-offer.png' });
await pg.click('#simPanel .chat .chips button.offer'); await pg.waitForTimeout(1500);
P('title after rebuild:', await pg.$eval('#simPanel h2', e => e.textContent), '| hash', await pg.evaluate(() => location.hash));
P('stored after rebuild:', await pg.evaluate(() => { const a = JSON.parse(localStorage.getItem('sf.sims') || '[]'), x = a[0]; const m = (x && x._meta) || {}; return x ? `v${m.v || 1} ${m.how || 'build'}, ${(x._history || []).length} earlier` : 'none'; }));
P('breadcrumb after rebuild:', await pg.$eval('#crumbs .here', e => e.textContent));
P('chat kept:', await pg.$$eval('#simPanel .chat .msg', m => m.length), 'messages');
await pg.locator('#simPanel').screenshot({ path: out + '/sim-rebuilt.png' });
await pg.click('#simPanel .chat a.undo'); await pg.waitForTimeout(800);
P('title after undo:', await pg.$eval('#simPanel h2', e => e.textContent), '| breadcrumb:', await pg.$eval('#crumbs .here', e => e.textContent));
P('stored after undo:', await pg.evaluate(() => { const a = JSON.parse(localStorage.getItem('sf.sims') || '[]'), x = a[0]; const m = (x && x._meta) || {}; return x ? `v${m.v || 1} ${m.how || 'build'}, ${(x._history || []).length} earlier` : 'none'; }));
// research chip: a fresh conversation on the same sim
await pg.reload(); await pg.waitForTimeout(1500);
const chips = await pg.$$eval('#simPanel .chat .chips button', bs => bs.map(x => x.textContent));
P('opening chips:', JSON.stringify(chips));
await pg.locator('#simPanel .chat').screenshot({ path: out + '/sim-chips.png' });
await pg.click('#simPanel .chat .chips button:has-text("Research this")'); await pg.waitForTimeout(1500);
P('research tier:', await pg.evaluate(() => window.__tiers.at(-1)), '| prompt has steps:', await pg.evaluate(() => window.__prompts.at(-1)[0].content.includes('RESEARCH REQUESTS')));
P('title after research:', await pg.$eval('#simPanel h2', e => e.textContent));
P('reply:', (await pg.$eval('#simPanel .chat .msg.cl', e => e.textContent)).slice(0, 160));
P('references listed:', await pg.$$eval('#simPanel ol.srcs li', l => l.length));
await pg.locator('#simPanel').screenshot({ path: out + '/sim-researched.png' });
await pg.evaluate(() => document.querySelector('#simPanel ol.srcs').scrollIntoView()); await pg.screenshot({ path: out + '/sim-researched-sources.png' });
// the pinned Enhance button sends the same research request, and waits while Claude works
await pg.reload(); await pg.waitForTimeout(1500);
await pg.click('#simPanel .setup-actions button:has-text("Enhance this sim")');
P('enhance while working:', await pg.$eval('#simPanel .setup-actions button', e => e.textContent + (e.disabled ? ' (disabled)' : '')));
await pg.waitForTimeout(1500);
P('enhance tier:', await pg.evaluate(() => window.__tiers.at(-1)), '| title:', await pg.$eval('#simPanel h2', e => e.textContent), '| button:', await pg.$eval('#simPanel .setup-actions button', e => e.textContent + (e.disabled ? ' (disabled)' : '')));
await pg.screenshot({ path: out + '/sim-enhanced.png' });
await pg.click('#simPanel .setup-actions button:has-text("Export")'); await pg.waitForTimeout(600);
await pg.screenshot({ path: out + '/sim-export-open.png' });
await pg.setViewportSize({ width: 390, height: 780 }); await pg.waitForTimeout(400); await pg.evaluate(() => document.querySelector('#simPanel').scrollIntoView()); await pg.waitForTimeout(400);
await pg.screenshot({ path: out + '/sim-phone.png' });
await b.close(); srv.close();
