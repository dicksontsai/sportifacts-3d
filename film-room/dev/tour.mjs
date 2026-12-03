// A first-time viewer's walk through the page, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]
// For each sport: the hub, the sport's page, Preferences and back, every level
// of play, every list at that level, every lesson in the list. It opens each lesson, checks what a viewer
// would notice (something off the side of the screen, cut-off text, a diagram
// that is not in view, a card with no picture, a small tap target, a back
// button that skips a level) and, for the first lesson of each list, watches
// the diagram play through at real speed. With an outdir it saves a picture of
// each kind of screen. Exit code 1 if it found anything.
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
  const scope = [document.querySelector('header.top'), screen, document.querySelector('#foot:not([hidden])')].filter(Boolean);
  scope.forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, .caption, .crumbs').forEach(el => {
    if (!vis(el) || el.matches('.tab:not([aria-selected="true"])')) return;   // the lists sit on a strip that scrolls sideways; only the chosen one has to be in view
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

  const settle = () => page.waitForFunction(() => window.__filmroom.thumbsLeft() === 0);
  await settle();
  note('home', await page.evaluate(lookAround, phone));
  note('home', await page.evaluate(() => {
    const out = [], n = document.querySelectorAll('[data-sport]').length;
    if (n < 11) out.push(`only ${n} sports to pick`);
    document.querySelectorAll('#sportGrid .sport').forEach(c => { if (!c.querySelector('.art .thumb svg')) out.push(`no play drawn on the ${c.dataset.sport} card`); });
    if (document.querySelectorAll('#sportGrid .sport').length < 11) out.push('fewer than 11 sports shown by a play');
    return out;
  }));
  await shot('1-home');

  for (const sport of sports) {
    const first = sport === sports[0];
    if (await page.locator('#homeBtn').isEnabled()) await page.evaluate(() => document.querySelector('#homeBtn').click());
    await page.locator(`[data-sport="${sport}"]`).click();
    note(sport, await screenIs('sport'));
    // Preferences opens from the header, and Back returns to this sport's page with its lists unchanged
    {
      const lists = await page.locator('#tabs .tab').allTextContents();
      await page.locator('#prefsBtn').click();
      note(`${sport} · preferences`, await screenIs('prefs'));
      note(`${sport} · preferences`, await page.evaluate(lookAround, phone));
      if (!(await page.locator('#backBtn').isVisible()) || !(await page.locator('#homeBtn').isEnabled())) note(`${sport} · preferences`, ['no way back, or no way up to the hub']);
      if (first) await shot('6-preferences');
      await page.locator('#backBtn').click();
      note(`${sport} · preferences`, await screenIs('sport'));
      if (JSON.stringify(lists) !== JSON.stringify(await page.locator('#tabs .tab').allTextContents())) note(sport, ['the lists changed after a visit to Preferences']);
    }
    const levels = await page.locator('#levelSeg .chip').allTextContents();
    if (levels.length < 3) note(sport, [`only ${levels.length} levels`]);
    for (let lv = 0; lv < levels.length; lv++) {
    const top = lv === levels.length - 1;
    await page.locator('#levelSeg .chip').nth(lv).click();
    if (!(await page.locator('#levelNote').textContent()).trim() || !(await page.locator('#levelNote').isVisible())) note(`${sport} · ${levels[lv]}`, ['no line saying what this level is like']);
    const goals = await page.locator('#tabs .tab').allTextContents();
    if (goals.length < 3) note(sport, [`only ${goals.length} lists`]);
    for (let g = 0; g < goals.length; g++) {
      const here = `${sport} · ${levels[lv]} · ${goals[g]}`;
      await page.locator('#tabs .tab').nth(g).click();
      await settle();
      note(here, await page.evaluate(lookAround, phone));
      note(here, await page.evaluate(() => {
        const out = [];
        const rows = [...document.querySelectorAll('#topicList .topic')];
        rows.forEach(r => {
          const name = r.querySelector('b').textContent;
          if (r.classList.contains('plain')) { if (r.querySelector('small').textContent !== 'Words only') out.push(`a row with no picture that does not say so: "${name}"`); return; }
          if (!r.querySelector('.art .thumb svg')) out.push(`no picture on the row "${name}"`);
          if (!/\d+ steps? · \d+ s/.test(r.querySelector('small').textContent)) out.push(`no length on the row "${name}"`);
        });
        if (rows.filter(r => r.classList.contains('plain')).length > 1) out.push('more than one lesson in this list has no picture');
        return out;
      }));
      if (first && top && g === 0) await shot('2-sport');
      const topics = await page.locator('#topicList .topic b').allTextContents();
      const plain = await page.locator('#topicList .topic').evaluateAll(rows => rows.map(r => r.classList.contains('plain')));
      /* the viewer's own list starts empty: it holds only what they make or ask Claude to draw */
      if (topics.length < 3 && goals[g] !== 'My lessons') note(here, [`only ${topics.length} lessons listed`]);
      for (let t = 0; t < topics.length; t++) {
        const at = `${here} · ${topics[t]}`;
        await page.locator('#topicList .topic').nth(t).click();
        note(at, await screenIs('lesson'));
        await page.waitForTimeout(80);
        note(at, await page.evaluate(lookAround, phone));
        note(at, await page.evaluate(([phone, wordsOnly]) => {
          const out = [], v = window.__filmroom.visual();
          if (!document.querySelector('#lessonBody').textContent.trim()) out.push('the lesson has no text');
          // every lesson has the chat with Claude under it, and says who Claude answers for
          const q = document.querySelector('#followQ').getBoundingClientRect();
          if (q.width < 80 || q.height < 30) out.push('no box to ask Claude in');
          if (!document.querySelector('#chatForBtn').textContent.trim()) out.push('the chat does not say who Claude answers for');
          if (wordsOnly) {
            // a lesson told in words: no empty board panel, and the words start near the top
            if (v) out.push('a words-only row opened a diagram');
            const film = document.querySelector('.film'); if (film.getBoundingClientRect().height > 0) out.push('an empty board panel shows on a words-only lesson');
            if (document.querySelector('#lessonBody').getBoundingClientRect().top > innerHeight * 0.5) out.push('the words start more than halfway down the screen');
            return out;
          }
          if (!v) { out.push('no diagram'); return out; }
          const r = document.querySelector('#board').getBoundingClientRect();
          if (r.width < 200 || r.height < 120) out.push(`the diagram is tiny (${Math.round(r.width)}×${Math.round(r.height)})`);
          if (r.bottom > innerHeight + 1 || r.top < 0) out.push('the diagram does not fit on the screen');
          const c = document.querySelector('#controls').getBoundingClientRect();
          if (c.bottom > innerHeight + 1) out.push('the play controls are below the screen');
          if (phone) {
            // the words have to be readable under the board: a strip of text between the board panel and the question box
            const film = document.querySelector('.film').getBoundingClientRect(), foot = document.querySelector('#followAsk').getBoundingClientRect();
            if (foot.top - film.bottom < 180) out.push(`only ${Math.round(foot.top - film.bottom)} px of text shows under the board`);
          }
          if (document.querySelectorAll('#controls .marks i').length < v.durs.length) out.push('fewer step marks on the timeline than steps');
          if (!document.querySelector('#controls .pb input[type=range]')) out.push('no timeline to scrub');
          if (document.querySelectorAll('#controls .spd button').length < 3) out.push('no slow-motion speeds');
          return out;
        }, [phone, plain[t]]));
        if (first && top && g === 0 && t === 0) await shot('3-play');
        if (outdir && plain[t] && !shot.words) { shot.words = true; await shot('5-words-only'); }
        if (t === 0 && top) {
          // watch it through at real speed: it starts by itself, the caption follows the steps, it stops at the end
          const v = await page.evaluate(() => window.__filmroom.visual());
          if (v) {
            const seen = new Set(), t0 = Date.now();
            while (Date.now() - t0 < (v.total + 2.5) * 1000) {
              seen.add(await page.locator('#caption').textContent());
              await page.waitForTimeout(250);
            }
            const missed = v.captions.filter(c => c && ![...seen].some(s => s.includes(c.slice(0, 40))));
            if (missed.length) note(at, [`watching it play, ${missed.length} of ${v.captions.length} captions never showed`]);
            const label = await page.locator('#controls .pp').getAttribute('aria-label');
            if (/pause/i.test(label || '')) note(at, ['still playing well after the last step should have ended']);
            if (phone) {
              // scrolled down into the words, the board is still on the screen
              await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(120);
              note(at, await page.evaluate(() => { const r = document.querySelector('#board').getBoundingClientRect(); return scrollY > 50 && (r.top < -1 || r.bottom > innerHeight) ? ['the board scrolls away with the words'] : []; }));
              if (first && g === 0) await shot('4-play-reading');
              await page.evaluate(() => scrollTo(0, 0));
            }
          }
        }
        // back goes one level, to the list this lesson came from
        await page.locator('#backBtn').click();
        note(at + ' · Back', await screenIs('sport'));
        const tabNow = await page.locator('#tabs .tab[aria-selected="true"]').textContent();
        if (tabNow !== goals[g]) note(at + ' · Back', [`came back to "${tabNow}", not the list the lesson was in`]);
        const again = await page.locator('#topicList .topic b').allTextContents();
        if (again.join('|') !== topics.join('|')) note(at + ' · Back', ['the list changed after coming back']);
      }
      // from a lesson, the sport in the header goes up to its page; from there, Back goes to the hub
      if (g === 0 && top && topics.length) {
        await page.locator('#topicList .topic').first().click();
        if (!phone && !(await page.locator('#crumbs .crumb.hide-sm').isVisible())) note(here, ['no link in the header back to the list']);
        await page.locator('#crumbs .crumb.up').click();
        note(`${sport} · header link`, await screenIs('sport'));
        await page.locator('#backBtn').click();
        note(`${sport} · Back from the sport`, await screenIs('home'));
        if (await page.locator('#backBtn').isVisible()) note('home', ['a back button on the hub, with nowhere to go']);
        await page.locator(`[data-sport="${sport}"]`).click();
      }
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
