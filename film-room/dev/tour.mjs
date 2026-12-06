// A first-time viewer's walk through the page, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]
// The hub and the My playbooks page, then for each sport: the sport's board with
// its first play loaded, every list of presets, every preset in the list. It
// loads each preset into the board and checks what a viewer would notice
// (something off the side of the screen, cut-off text, a diagram that is not in
// view, a row with no picture, a small tap target, a timeline that does not match
// the steps, an editor on a play that should only play, a back button with
// nowhere to go) and, for the first preset of each list, watches the diagram play
// through at real speed, saves it to the playbook to see the editor come out, and
// removes it again. Each sport's My plays tab is looked at too, and the side list
// is put away and brought back. With an outdir it saves a picture of each kind of
// screen. Exit code 1 if it found anything.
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
// the side list's tabs, on every play: what there is to load into the board
// (the line-ups are the editor's: the tab is there for a play of the viewer's own, not for a preset)
const TABS = 'lessons:Presets,lineups:Line-ups,mine:My plays', WATCH_TABS = 'lessons:Presets,mine:My plays';
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  const scope = [document.querySelector('#top'), screen].filter(Boolean);
  scope.forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, .caption, .crumbs').forEach(el => {
    if (!vis(el) || el.matches('#libTabs button:not([aria-selected="true"])') || el.closest('.board')) return;   // the side list's tabs sit on a strip that can scroll sideways; a wide field scrolls inside its own frame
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
  await page.goto('file://' + pagePath);
  await page.waitForFunction(() => window.__filmroom && window.__filmroomMaker);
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
    if (document.title !== 'Sportifacts Playbook' || document.querySelector('#brandWord').textContent !== 'Sportifacts Playbook') out.push('the page does not call itself Sportifacts Playbook in its title and its wordmark');
    if (!['#createBtn', '#openBtn', '#booksBtn'].every(s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; })) out.push('Create a play, Open a play and My playbooks are not all on the hub');
    return out;
  }, Object.keys(content).length));
  await shot('1-home');
  // the play in action on the hub: a carousel on a wide screen (none on a phone); the next play is from another sport, and it opens the full play
  {
    const seen = () => page.evaluate(() => ({ shown: !!document.querySelector('#hero').offsetParent, inStage: !!document.querySelector('#heroStage #board'), title: document.querySelector('#heroTitle').textContent, sport: document.querySelector('#heroSport').textContent, drawn: document.querySelectorAll('#heroStage #svg .tok').length }));
    const hero = await seen();
    if (phone) { if (hero.shown || hero.inStage) note('home', ['the play carousel shows on a phone']); }
    else if (!hero.shown || !hero.inStage || !hero.title || !hero.drawn) note('home', ['no play in action on the hub']);
    else {
      await page.click('#heroNext'); await settle();
      const next = await seen();
      if (next.sport === hero.sport) note('home', ['the next play in the carousel is from the same sport']);
      // left alone, the carousel moves on only when a play has run to its end (two turns: the fault was on every other one)
      const early = await page.evaluate(() => new Promise(done => {
        const out = []; let title = document.querySelector('#heroTitle').textContent, last = 0, total = window.__filmroom.visual().total, turns = 0;
        const iv = setInterval(() => {
          const t = document.querySelector('#heroTitle').textContent;
          if (t !== title) { if (last < total - 0.3) out.push(`the carousel left “${title}” at ${last.toFixed(1)} of ${total.toFixed(1)} s`); title = t; total = window.__filmroom.visual().total; if (++turns >= 2) { clearInterval(iv); done(out); } }
          last = window.__filmroom.clock.t;
        }, 50);
        setTimeout(() => { clearInterval(iv); done(out.concat(turns ? [] : ['the carousel did not move on by itself'])); }, 60000);
      }));
      if (early.length) note('home', early);
      const cur = await seen();
      await page.click('#heroOpen'); await settle();
      const on = await page.evaluate(() => ({ screen: window.__filmroom.state.screen, title: document.querySelector('#playTitle').textContent, home: document.querySelector('#board').parentNode.id }));
      if (on.screen !== 'board' || on.title !== cur.title || on.home !== 'boardArea') note('home', [`Open the full play did not put “${cur.title}” on its board`]);
      await page.click('#backBtn'); await settle();
    }
  }
  // My playbooks, from the hub: a page of its own, with nothing kept yet, and Back returns to the hub
  await page.locator('#booksBtn').click();
  note('my playbooks', await screenIs('books'));
  note('my playbooks', await page.evaluate(lookAround, phone));
  note('my playbooks', await page.evaluate(() => {
    const out = [];
    if (document.querySelector('#scrBooks').hidden || !document.querySelector('#ioBox').hidden) out.push('My playbooks is not a page of its own');
    if (!/My playbooks/.test(document.querySelector('#crumbs').textContent)) out.push('the top bar does not say this is My playbooks');
    if (document.querySelectorAll('#booksPage .books-start button').length < 3) out.push('with nothing kept, the My playbooks page does not offer ways to start');
    return out;
  }));
  await shot('1b-my-playbooks');
  await page.locator('#backBtn').click();
  note('my playbooks · Back', await screenIs('home'));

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
      if (topics.length < 3) note(here, [`only ${topics.length} presets listed`]);
      for (let t = 0; t < topics.length; t++) {
        const at = `${here} · ${topics[t]}`;
        await page.locator('#libTabs [data-tab="lessons"]').click();
        await page.locator('#topicList .topic').nth(t).click();
        note(at, await screenIs('board'));
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(80);
        note(at, await page.evaluate(lookAround, phone));
        note(at, await page.evaluate(([phone, wordsOnly, title, TABS]) => {
          const out = [], v = window.__filmroom.visual(), M = window.__filmroomMaker.Maker;
          if (document.querySelector('#paneLessons').hidden) out.push('loading a preset left the list of plays');
          { const on = document.querySelector('#topicList .topic.on b'); if (!on || on.textContent !== title) out.push('the preset on the board is not marked in the list'); }
          { const h = document.querySelector('#playTitle'), f = document.querySelector('.film'), a = document.querySelector('#about'), tl = document.querySelector('#tl');
            if (!h.offsetParent || h.textContent !== title) out.push('the play is not named over its board');
            else if (f.offsetParent && h.getBoundingClientRect().bottom > f.getBoundingClientRect().top + 1) out.push('the play name is not above the board');
            if (!a.offsetParent || !a.querySelector('.lead')) out.push('no line about the play under the timeline');
            else if (tl.offsetParent && a.getBoundingClientRect().top < tl.getBoundingClientRect().bottom - 1) out.push('the line about the play is not under the timeline'); }
          if (wordsOnly) {
            // a preset told in words: no empty board, and the words start near the top
            if (v) out.push('a words-only row opened a diagram');
            const film = document.querySelector('.film'); if (film.getBoundingClientRect().height > 0) out.push('an empty board shows on a words-only preset');
            if (document.querySelector('#tl').getBoundingClientRect().height > 0) out.push('a timeline shows on a words-only preset');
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
          // a preset only plays: no tools, no tracks, nothing to export. Save to my playbook is offered where the play can be made the viewer's own.
          const vis = sel => { const e = document.querySelector(sel); return !!e && !!e.offsetParent; };
          if (M.on || M.kept || document.querySelectorAll('#mkAdd button').length || vis('#exportBtn') || vis('#editBar') || vis('#mkTitle') || document.querySelector('#tlGrid .tl-row.trk') || document.querySelector('#tlGrid .tl-add')) out.push('the editor is out on a preset');
          if (document.querySelector('#editBtn, #saveBtn, #lostBar')) out.push('an Edit button, a Save button or a not-saved bar is still on the page');
          if (vis('#keepBtn') !== !!M.it) out.push(M.it ? 'no Save to my playbook on a preset that can be saved' : 'Save to my playbook is offered on a diagram that only plays');
          else if (M.it && document.querySelector('#keepBtn').textContent.trim() !== 'Save to my playbook') out.push('the button that saves a preset does not say Save to my playbook');
          { const s = document.querySelector('#tlGrid .tl-start'); if (!s || s.textContent !== 'Restart') out.push('the timeline\'s start button does not say Restart on a preset'); }
          { const tabs = [...document.querySelectorAll('#libTabs [data-tab]')].map(b => b.dataset.tab + ':' + b.textContent).join(); if (tabs !== TABS) out.push(`on a preset the side list's tabs are not Presets and My plays (they are ${tabs})`); }
          return out;
        }, [phone, plain[t], topics[t], WATCH_TABS]));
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
        if (t === 0 && await page.locator('#keepBtn').isVisible()) {
          // Save to my playbook: the preset becomes a play of the viewer's own, to be watched until Edit is pressed; Edit brings the editor out. (It starts to play by itself; it is stopped so the board is the set-up.)
          await page.evaluate(() => scrollTo(0, 0));
          await page.locator('#keepBtn').click(); await settle(); await page.waitForTimeout(800);
          await page.evaluate(() => { window.__filmroom.seek(0); scrollTo(0, 0); }); await page.waitForTimeout(120);
          note(at + ' · saved', await page.evaluate(lookAround, phone));
          note(at + ' · saved', await page.evaluate(() => {
            const out = [], M = window.__filmroomMaker.Maker, vis = sel => { const e = document.querySelector(sel); return !!e && !!e.offsetParent; };
            if (!M.kept || M.on || vis('#editBar') || document.querySelectorAll('#mkAdd button').length || vis('#aiTip')) out.push('a saved play does not open to be watched, with the editor put away');
            if (!vis('#viewSw') || document.querySelector('#viewWatch').getAttribute('aria-pressed') !== 'true') out.push('no Watch and Edit switch over a saved play, or it does not say Watch');
            if (!/My playbook/.test(document.querySelector('#saveNote').textContent)) out.push('nothing by the play\'s name says which playbook it was saved to');
            return out;
          }));
          await page.locator('#viewEdit').click(); await page.waitForTimeout(200);
          await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(80);
          note(at + ' · saved', await page.evaluate(lookAround, phone));
          note(at + ' · saved', await page.evaluate(([title, TABS]) => {
            const out = [], W = window.__filmroomMaker, M = W.Maker, v = window.__filmroom.visual(), vis = sel => { const e = document.querySelector(sel); return !!e && !!e.offsetParent; };
            if (!M.on || !M.kept) { out.push('Edit did not bring the editor out on the saved play'); return out; }
            if (!W.madeAll().some(m => m.id === M.it.id && m.title === title)) out.push('the saved play is not kept under the preset\'s name');
            if (document.querySelectorAll('#mkAdd button').length < 3 || !vis('#exportBtn') || vis('#keepBtn')) out.push('a saved play has no tools or no Export, or can be saved again');
            if (!/drag/i.test(document.querySelector('#mkHint').textContent)) out.push('nothing over the board says what a drag does');
            if (!document.querySelector('#mkUndo').offsetParent || !document.querySelector('#mkRedo').offsetParent) out.push('no Undo and Redo by the board');
            if (v && v.kind === 'field' && document.querySelectorAll('#tlGrid .tl-row.trk').length < 1 && M.it.board.steps.some(s => s.moves.length)) out.push('players move but no player has a track');
            const r = document.querySelector('#board').getBoundingClientRect(); if (r.bottom > innerHeight + 1 || r.top < 0) out.push('with the editor out the diagram does not fit on the screen');
            if (document.querySelector('#paneMine').hidden || !document.querySelector('#mineList .bk.open .topic.on')) out.push('the saved play is not shown, marked, in its playbook under My plays');
            { const tabs = [...document.querySelectorAll('#libTabs [data-tab]')].map(b => b.dataset.tab + ':' + b.textContent).join(); if (tabs !== TABS) out.push(`on a saved play the side list's tabs are not Presets, Line-ups and My plays (they are ${tabs})`); }
            return out;
          }, [topics[t], TABS]));
          if (first && g === 1) await shot('3b-saved');
          // one press on its × removes it again; the playbook is then empty, so the sport's own preset goes on the board, and an Undo is offered
          await page.locator('#mineList .topic.on ~ .made-acts .topic-x').click(); await settle(); await page.waitForTimeout(120);
          note(at + ' · removed', await page.evaluate(() => {
            const out = [], W = window.__filmroomMaker, M = W.Maker, keep = document.querySelector('#keepBtn');
            if (W.madeAll().length) out.push('one press on × did not remove the saved play');
            if (!M.it || M.kept || M.on || !keep.offsetParent) out.push('with the playbook empty, removing the play did not leave a preset on the board');
            if (!document.querySelector('#mineList .undo-row button')) out.push('no Undo is offered after a play is removed');
            return out;
          }));
          // the preset that was being looked at goes back on the board
          await page.locator('#libTabs [data-tab="lessons"]').click();
          await page.locator('#topicList .topic').nth(t).click();
        }
        // back in the list, the preset on the board is the one that is marked, in the list it came from
        await page.locator('#libTabs [data-tab="lessons"]').click();
        note(at + ' · the list', await page.evaluate(([g, title]) => {
          const out = [], on = document.querySelector('#topicList .topic.on b');
          if (document.querySelectorAll('#tabs .chip')[g].getAttribute('aria-pressed') !== 'true') out.push('came back to a different list');
          if (!on || on.textContent !== title) out.push('the preset on the board is not the one marked in the list');
          return out;
        }, [g, topics[t]]));
      }
    }
    // My plays: this sport's playbooks as sections of the list, one of them open, with nothing kept in it yet
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#libTabs [data-tab="mine"]').click(); await settle();
    note(`${sport} · My plays`, await page.evaluate(lookAround, phone));
    note(`${sport} · My plays`, await page.evaluate(sport => {
      const out = [];
      if (document.querySelector('#paneMine').hidden) { out.push('the My plays tab did not open'); return out; }
      if (!window.__filmroomMaker.canMake(sport)) return out;
      if (document.querySelectorAll('#mineList .bk').length < 1 || document.querySelectorAll('#mineList .bk.open').length !== 1) out.push('My plays does not show this sport\'s playbooks with one of them open');
      else if (!document.querySelector('#mineList .bk.open .bk-name').textContent.trim()) out.push('the open playbook has no name');
      if (document.querySelector('#paneMine select')) out.push('a pick-list is in My plays with one playbook and nothing kept');
      if (document.querySelector('#mineList .topic-wrap.made')) out.push('a play is kept under My plays though none was left there');
      return out;
    }, sport));
    if (first) await shot('6-my-plays');
    // the side list can be put away so the board has the whole width, and brought back (on a phone it sits under the board, with no Hide)
    if (!phone) {
      await page.locator('#libHide').click(); await page.waitForTimeout(120);
      if (await page.locator('#lib').isVisible() || !(await page.locator('#libBtn').isVisible())) note(`${sport} · the list`, ['Hide did not put the side list away and leave a button that brings it back']);
      note(`${sport} · the list hidden`, await page.evaluate(lookAround, phone));
      if (first) await shot('7-list-hidden');
      await page.locator('#libBtn').click(); await page.waitForTimeout(120);
      if (!(await page.locator('#lib').isVisible())) note(`${sport} · the list`, ['Show the list did not bring the side list back']);
    } else if (await page.locator('#libHide').isVisible() || !(await page.locator('#libBtn').isVisible())) note(`${sport} · the list`, ['on a phone the list should have no Hide, and a button by the play\'s name that goes to it']);
    await page.locator('#libTabs [data-tab="lessons"]').click();
    // Back goes up one level, to the hub, and there is nowhere further back from there
    await page.locator('#backBtn').click();
    note(`${sport} · Back`, await screenIs('home'));
    if (await page.locator('#backBtn').isVisible()) note('home', ['a back button on the hub, with nowhere to go']);
    if (await page.locator('#playHead').isVisible()) note('home', ['Save to my playbook and Export show on the hub, with no play on a board']);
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
console.log(`\nplaybook tour: ${sports.length} sports, desktop and phone, ${groups.size} findings`);
if (groups.size) process.exitCode = 1;
