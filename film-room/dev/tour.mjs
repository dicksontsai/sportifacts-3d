// A first-time viewer's walk through the page, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]
// For each sport: the hub, the sport's board with its first play loaded, every
// list of lessons, every lesson in the list. It loads each lesson into the board
// and checks what a viewer would notice (something off the side of the screen,
// cut-off text, a diagram that is not in view, a row with no picture, a small tap
// target, a timeline that does not match the steps, a back button with nowhere to
// go) and, for the first lesson of each list, watches the diagram play through at
// real speed. With an outdir it saves a picture of each kind of screen. Exit
// code 1 if it found anything.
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

const findings = [];
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  const scope = [document.querySelector('header.ribbon'), screen, document.querySelector('#foot:not([hidden])')].filter(Boolean);
  scope.forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, .caption, .crumbs').forEach(el => {
    if (!vis(el) || el.matches('#libTabs button:not([aria-selected="true"])') || el.closest('.board')) return;   // the side list's tabs sit on a strip that can scroll sideways; a wide field scrolls inside its own frame
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`off the side of the screen: ${name(el)}`);
    if (el.matches('button, h1, h2, h3') && !el.matches('.here.rename[title]') && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut off: ${name(el)}`);
    if (phone && el.matches('button, a, select') && !el.matches('.ptag') && (r.height < 28 || r.width < 28)) out.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}): ${name(el)}`);
  }));
  return out;
};

for (const phone of [false, true]) {
  const where = phone ? 'phone' : 'desktop';
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: phone });
  page.on('pageerror', e => findings.push({ where, at: 'anywhere', what: `page error: ${e.message}` }));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) findings.push({ where, at: 'anywhere', what: `console error: ${m.text()}` }); });
  await page.goto('file://' + pagePath);
  await page.waitForFunction(() => window.__filmroom);
  const note = (at, list) => list.forEach(what => findings.push({ where, at, what }));
  const screenIs = async want => { const got = await page.evaluate(() => window.__filmroom.state.screen); return got === want ? [] : [`expected the ${want} screen, got ${got}`]; };
  const shot = async name => { if (outdir) await page.screenshot({ path: join(outdir, `${where}-${name}.png`) }); };

  const settle = () => page.waitForFunction(() => window.__filmroom.thumbsLeft() === 0);
  await settle();
  note('home', await page.evaluate(lookAround, phone));
  note('home', await page.evaluate(sportCount => {
    const out = [], n = document.querySelectorAll('[data-sport]').length;
    if (n !== sportCount) out.push(`${n} sports to pick, not ${sportCount}`);
    document.querySelectorAll('#sportGrid .sport').forEach(c => { if (!c.querySelector('.art .thumb svg')) out.push(`no play drawn on the ${c.dataset.sport} card`); });
    if (document.querySelectorAll('#sportGrid .sport').length < sportCount) out.push('a sport is not shown by a play');
    return out;
  }, Object.keys(content).length));
  await shot('1-home');

  for (const sport of sports) {
    const first = sport === sports[0];
    if (await page.locator('#homeBtn').isEnabled()) await page.evaluate(() => document.querySelector('#homeBtn').click());
    await page.locator(`[data-sport="${sport}"]`).click();
    note(sport, await screenIs('board'));
    await settle();
    // the sport opens with a play already on the board, and says which
    note(sport, await page.evaluate(() => {
      const out = [], F = window.__filmroom;
      if (!F.state.cur) out.push('no play is loaded when the sport opens');
      if (document.querySelectorAll('#crumbs .here').length < 1) out.push('the header does not name the sport');
      { const h = document.querySelector('#playTitle'); if (!h || !h.offsetParent || !h.textContent.trim()) out.push('no play name over the board'); }
      if (!document.querySelector('#topicList .topic.on')) out.push('the play on the board is not marked in the list');
      if (document.querySelector('#levelSeg, [id*="level" i]')) out.push('a level picker is on the page');
      return out;
    }));
    if (first) await shot('2-board');
    const goals = await page.locator('#tabs .chip').allTextContents();
    if (goals.length < 2) note(sport, [`only ${goals.length} lists`]);
    for (let g = 0; g < goals.length; g++) {
      const here = `${sport} · ${goals[g]}`;
      await page.locator('#libTabs [data-tab="lessons"]').click();
      await page.locator('#tabs .chip').nth(g).click();
      await settle();
      note(here, await page.evaluate(lookAround, phone));
      note(here, await page.evaluate(() => {
        const out = [];
        const rows = [...document.querySelectorAll('#topicList .topic')];
        rows.forEach(r => {
          const name = r.querySelector('b').textContent;
          if (r.classList.contains('plain')) { out.push(`a preset with no picture: "${name}"`); return; }
          if (!r.querySelector('.tx span')) out.push(`no line under the name on the row "${name}"`);
          if (!r.querySelector('.art .thumb svg')) out.push(`no picture on the row "${name}"`);
        });
        return out;
      }));
      const topics = await page.locator('#topicList .topic b').allTextContents();
      const plain = await page.locator('#topicList .topic').evaluateAll(rows => rows.map(r => r.classList.contains('plain')));
      if (topics.length < 3) note(here, [`only ${topics.length} lessons listed`]);
      for (let t = 0; t < topics.length; t++) {
        const at = `${here} · ${topics[t]}`;
        await page.locator('#libTabs [data-tab="lessons"]').click();
        await page.locator('#topicList .topic').nth(t).click();
        note(at, await screenIs('board'));
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(80);
        note(at, await page.evaluate(lookAround, phone));
        note(at, await page.evaluate(([phone, wordsOnly, title]) => {
          const out = [], v = window.__filmroom.visual(), M = window.__filmroomMaker.Maker;
          if (document.querySelector('#paneLessons').hidden) out.push('loading a preset left the list of plays');
          { const on = document.querySelector('#topicList .topic.on b'); if (!on || on.textContent !== title) out.push('the preset on the board is not marked in the list'); }
          { const h = document.querySelector('#playTitle'), f = document.querySelector('.film'), a = document.querySelector('#about'), tl = document.querySelector('#tl');
            if (!h.offsetParent || h.textContent !== title) out.push('the play is not named over its board');
            else if (f.offsetParent && h.getBoundingClientRect().bottom > f.getBoundingClientRect().top + 1) out.push('the play name is not above the board');
            if (!a.offsetParent || !a.querySelector('.lead')) out.push('no line about the play under the timeline');
            else if (tl.offsetParent && a.getBoundingClientRect().top < tl.getBoundingClientRect().bottom - 1) out.push('the line about the play is not under the timeline'); }
          if (wordsOnly) {
            // a lesson told in words: no empty board, and the words start near the top
            if (v) out.push('a words-only row opened a diagram');
            const film = document.querySelector('.film'); if (film.getBoundingClientRect().height > 0) out.push('an empty board shows on a words-only lesson');
            if (document.querySelector('#tl').getBoundingClientRect().height > 0) out.push('a timeline shows on a words-only lesson');
            if (document.querySelector('#lessonBody').getBoundingClientRect().top > innerHeight * 0.5) out.push('the words start more than halfway down the screen');
            return out;
          }
          if (!v) { out.push('no diagram'); return out; }
          const r = document.querySelector('#board').getBoundingClientRect();
          if (r.width < 200 || r.height < 120) out.push(`the diagram is tiny (${Math.round(r.width)}×${Math.round(r.height)})`);
          if (r.bottom > innerHeight + 1 || r.top < 0) out.push('the diagram does not fit on the screen');
          const c = document.querySelector('#controls .pp').getBoundingClientRect();
          if (c.bottom > innerHeight + 1) out.push('the play button is below the screen');
          if (document.querySelectorAll('#tlGrid .tl-clip').length !== v.durs.length) out.push('the timeline does not show one clip per step');
          if (!document.querySelector('#tlGrid [role="slider"]')) out.push('no ruler to scrub');
          if (!document.querySelector('#tlGrid .tl-ph')) out.push('no playhead on the timeline');
          if (document.querySelectorAll('#controls .spd button').length < 3) out.push('no slow-motion speeds');
          // a play is only watched until Edit is pressed: no tools, no tracks, nothing to save. Edit is offered where the play can be changed.
          const vis = sel => { const e = document.querySelector(sel); return !!e && !!e.offsetParent; };
          if (M.on || document.querySelectorAll('#mkAdd button').length || vis('#saveBtn') || vis('#exportBtn') || vis('#editBar') || document.querySelector('#tlGrid .tl-row.trk')) out.push('the editor is out before Edit was pressed');
          if (!vis('#editBtn')) out.push('no Edit button');
          else if (document.querySelector('#editBtn').disabled !== !M.it) out.push(M.it ? 'Edit is off on a play that can be changed' : 'Edit is offered on a diagram that only plays');
          return out;
        }, [phone, plain[t], topics[t]]));
        if (first && g === 1 && t === 0) await shot('3-play');
        if (outdir && plain[t] && !shot.words) { shot.words = true; await shot('5-words-only'); }
        if (t === 0) {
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
              // scrolled down into the timeline and the list, the board is still on the screen
              await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(120);
              note(at, await page.evaluate(() => { const r = document.querySelector('#board').getBoundingClientRect(); return scrollY > 50 && (r.top < -1 || r.bottom > innerHeight) ? ['the board scrolls away with the list'] : []; }));
              if (first && g === 1) await shot('4-play-scrolled');
              await page.evaluate(() => scrollTo(0, 0));
            }
          }
        }
        if (t === 0 && await page.locator('#editBtn').isEnabled()) {
          // the editor: out with one press, away with the next
          await page.locator('#editBtn').click(); await page.waitForTimeout(120);
          note(at + ' · editing', await page.evaluate(lookAround, phone));
          note(at + ' · editing', await page.evaluate(() => {
            const out = [], M = window.__filmroomMaker.Maker, v = window.__filmroom.visual();
            if (!M.on) { out.push('Edit did not bring out the editor'); return out; }
            if (document.querySelectorAll('#mkAdd button').length < 3 || document.querySelector('#saveBtn').disabled || !document.querySelector('#saveBtn').offsetParent) out.push('the editor has no tools or cannot save');
            if (!/drag/i.test(document.querySelector('#mkHint').textContent)) out.push('nothing over the board says what a drag does');
            if (!document.querySelector('#mkUndo').offsetParent || !document.querySelector('#mkRedo').offsetParent) out.push('no Undo and Redo by the board');
            if (v && v.kind === 'field' && document.querySelectorAll('#tlGrid .tl-row.trk').length < 1 && M.it.board.steps.some(s => s.moves.length)) out.push('players move but no player has a track');
            const r = document.querySelector('#board').getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < 0) out.push('with the editor out the diagram does not fit on the screen');
            return out;
          }));
          if (first && g === 1) await shot('3b-editing');
          await page.evaluate(() => scrollTo(0, 0));
          await page.locator('#editBtn').click(); await page.waitForTimeout(120);
          note(at, await page.evaluate(() => window.__filmroomMaker.Maker.on || document.querySelector('#editBar').offsetParent ? ['Done did not put the editor away'] : []));
        }
        // back in the list, the lesson on the board is the one that is marked, in the list it came from
        await page.locator('#libTabs [data-tab="lessons"]').click();
        note(at + ' · the list', await page.evaluate(([g, title]) => {
          const out = [], on = document.querySelector('#topicList .topic.on b');
          if (document.querySelectorAll('#tabs .chip')[g].getAttribute('aria-pressed') !== 'true') out.push('came back to a different list');
          if (!on || on.textContent !== title) out.push('the lesson on the board is not the one marked in the list');
          return out;
        }, [g, topics[t]]));
      }
    }
    // Back goes up one level, to the hub, and there is nowhere further back from there
    await page.locator('#backBtn').click();
    note(`${sport} · Back`, await screenIs('home'));
    if (await page.locator('#backBtn').isVisible()) note('home', ['a back button on the hub, with nowhere to go']);
    if (await page.locator('#acts').isVisible()) note('home', ['Save and Export show on the hub, with no play to save']);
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
