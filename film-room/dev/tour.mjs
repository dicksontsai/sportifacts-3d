// A first-time viewer's walk through the page, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]
// For each sport: home, "I watch a lot", every goal, every topic in the list.
// It opens each lesson, checks what a viewer would notice (something off the
// side of the screen, cut-off text, a diagram that is not in view, a small tap
// target, a back button that skips a level) and, for the first lesson of each
// sport, watches the diagram play through at real speed. With an outdir it
// saves a picture of each kind of screen. Exit code 1 if it found anything.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildPage, loadContent } from '../build.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [outdir, ...wantSports] = process.argv.slice(2);
if (outdir) mkdirSync(outdir, { recursive: true });
const content = loadContent();
const sports = Object.keys(content).filter(s => !wantSports.length || wantSports.includes(s));
const pagePath = join(tmpdir(), `film-room-tour-${process.pid}.html`);
writeFileSync(pagePath, buildPage());

const mockClaude = () => {
  // a stand-in so the page starts; the tour only opens starter lessons, which never ask Claude
  const sample = Object.assign(async () => ({ text: '' }), { limits: async () => ({ images: true }) });
  window.claude = { use: async () => sample };
};

const findings = [];
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  const scope = [document.querySelector('header.top'), screen].filter(Boolean);
  scope.forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, .caption, .crumbs').forEach(el => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`off the side of the screen: ${name(el)}`);
    if (el.matches('button, h1, h2, h3') && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut off: ${name(el)}`);
    if (phone && el.matches('button, a, select') && !el.matches('.ptag') && (r.height < 28 || r.width < 28)) out.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}): ${name(el)}`);
  }));
  return out;
};

for (const phone of [false, true]) {
  const where = phone ? 'phone' : 'desktop';
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: phone });
  page.on('pageerror', e => findings.push({ where, at: 'anywhere', what: `page error: ${e.message}` }));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) findings.push({ where, at: 'anywhere', what: `console error: ${m.text()}` }); });
  await page.addInitScript(mockClaude);
  await page.goto('file://' + pagePath);
  await page.waitForFunction(() => window.__filmroom);
  const note = (at, list) => list.forEach(what => findings.push({ where, at, what }));
  const screenIs = async want => { const got = await page.evaluate(() => window.__filmroom.state.screen); return got === want ? [] : [`expected the ${want} screen, got ${got}`]; };
  const shot = async name => { if (outdir) await page.screenshot({ path: join(outdir, `${where}-${name}.png`) }); };

  note('home', await page.evaluate(lookAround, phone));
  const nSports = await page.locator('#sportGrid button.sport').count();
  if (nSports < 11) note('home', [`only ${nSports} sports to pick`]);
  await shot('1-home');

  for (const sport of sports) {
    const first = sport === sports[0];
    await page.evaluate(() => document.querySelector('#homeBtn').click());
    await page.locator('#sportGrid button.sport', { hasText: new RegExp('^\\s*' + sport, 'i') }).first().click();
    note(sport, await screenIs('tune'));
    await page.locator('#knowCards .card', { hasText: 'I watch a lot' }).click();
    await page.waitForTimeout(first ? 500 : 50);
    note(`${sport} · how well do you know it`, await page.evaluate(lookAround, phone));
    if (first) await shot('2-know');
    const goals = await page.locator('#goalCards .card b').allTextContents();
    for (let g = 0; g < goals.length; g++) {
      await page.locator('#goalCards .card').nth(g).click();
      note(`${sport} · ${goals[g]}`, await screenIs('topics'));
      note(`${sport} · ${goals[g]}`, await page.evaluate(lookAround, phone));
      if (first && g === 0) await shot('3-topics');
      const topics = await page.locator('#topicList .topic b').allTextContents();
      if (topics.length < 3) note(`${sport} · ${goals[g]}`, [`only ${topics.length} topics listed`]);
      for (let t = 0; t < topics.length; t++) {
        const at = `${sport} · ${goals[g]} · ${topics[t]}`;
        await page.locator('#topicList .topic').nth(t).click();
        note(at, await screenIs('lesson'));
        await page.waitForTimeout(80);
        note(at, await page.evaluate(lookAround, phone));
        note(at, await page.evaluate(phone => {
          const out = [], v = window.__filmroom.visual();
          if (!document.querySelector('#lessonBody').textContent.trim()) out.push('the lesson has no text');
          if (!v) { out.push('no diagram'); return out; }
          const r = document.querySelector('#board').getBoundingClientRect();
          if (r.width < 200 || r.height < 120) out.push(`the diagram is tiny (${Math.round(r.width)}×${Math.round(r.height)})`);
          if (!phone && (r.bottom > innerHeight + 1 || r.top < 0)) out.push('the diagram does not fit on the screen');
          const c = document.querySelector('#controls').getBoundingClientRect();
          if (!phone && c.bottom > innerHeight + 1) out.push('the play controls are below the screen');
          if (document.querySelectorAll('#controls .marks i').length < v.durs.length) out.push('fewer step marks on the timeline than steps');
          if (!document.querySelector('#controls .pb input[type=range]')) out.push('no timeline to scrub');
          if (document.querySelectorAll('#controls .spd button').length < 3) out.push('no slow-motion speeds');
          return out;
        }, phone));
        if (first && g === 0 && t === 0) await shot('4-lesson');
        if (t === 0) {
          // watch it through at real speed: it starts by itself, the caption follows the steps, it stops at the end
          const v = await page.evaluate(() => window.__filmroom.visual());
          if (v) {
            if (phone) await page.locator('#board').scrollIntoViewIfNeeded();
            const seen = new Set(), t0 = Date.now();
            while (Date.now() - t0 < (v.total + 2.5) * 1000) {
              seen.add(await page.locator('#caption').textContent());
              await page.waitForTimeout(250);
            }
            const missed = v.captions.filter(c => c && ![...seen].some(s => s.includes(c.slice(0, 40))));
            if (missed.length) note(at, [`watching it play, ${missed.length} of ${v.captions.length} captions never showed`]);
            const label = await page.locator('#controls .pp').getAttribute('aria-label');
            if (/pause/i.test(label || '')) note(at, ['still playing well after the last step should have ended']);
            if (first && g === 0) await shot('5-lesson-played');
          }
        }
        // back goes one level, to the list this lesson came from
        await page.locator('#backBtn').click();
        note(at + ' · Back', await screenIs('topics'));
        const again = await page.locator('#topicList .topic b').allTextContents();
        if (again.join('|') !== topics.join('|')) note(at + ' · Back', ['the topic list changed after coming back']);
      }
      // from a lesson, the sport in the header goes up to the questions; from the list, Back does too
      if (g === 0 && topics.length) {
        await page.locator('#topicList .topic').first().click();
        const crumbGoal = page.locator('#crumbs .crumb:not(.sp)');
        if (!phone && !(await crumbGoal.isVisible())) note(`${sport} · ${goals[g]}`, ['no link in the header back to the topic list']);
        await page.locator('#crumbs .crumb.sp').click();
        note(`${sport} · header link`, await screenIs('tune'));
        await page.locator('#backBtn').click();
        note(`${sport} · Back from the questions`, await screenIs('home'));
        await page.locator('#sportGrid button.sport', { hasText: new RegExp('^\\s*' + sport, 'i') }).first().click();
      } else {
        await page.locator('#backBtn').click();
        note(`${sport} · Back from the list`, await screenIs('tune'));
      }
    }
  }
  await page.close();
}
await browser.close();

// the same thing seen on many screens is one finding: show it once, with how often and where first
const groups = new Map();
for (const f of findings) {
  const what = `${f.where}: ${f.what}`, g = groups.get(what) || { n: 0, first: f.at };
  g.n++; groups.set(what, g);
}
for (const [what, g] of groups) console.log(`${what}  (${g.n}×, first at ${g.first})`);
if (!groups.size) console.log('nothing found');
console.log(`\nfilm room tour: ${sports.length} sports, desktop and phone, ${groups.size} findings`);
if (groups.size) process.exitCode = 1;
