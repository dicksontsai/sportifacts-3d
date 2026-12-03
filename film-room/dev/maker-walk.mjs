// A first-time viewer makes a lesson of their own, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/maker-walk.mjs [outdir]
// From the hub: start a soccer lesson, set a step by dragging a player, pass
// the ball, bend a run, add a label and a zone, undo, write the words, watch
// it, find it again under My lessons after a reload, edit it, share it as a
// code and add it back from that code, open a starter lesson as a copy, visit
// Preferences and come back, and ask the stand-in Claude to draw and to write.
// Then every sport the maker offers gets a short lesson of its own. On the
// phone the drags are real touches. With an outdir it saves a picture of each
// screen. Exit code 1 if anything a viewer would notice went wrong.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildPage } from '../build.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const outdir = process.argv[2];
if (outdir) mkdirSync(outdir, { recursive: true });
const pagePath = join(tmpdir(), `film-room-maker-${process.pid}.html`);
writeFileSync(pagePath, buildPage());

// A stand-in for Claude: a fixed board for "draw it", fixed words for "write the words".
const mockClaude = () => {
  const drawn = 'The **winger** [[LW]] goes outside and the ball follows.\n\n```board\n' + JSON.stringify({ board: { title: 'Stand-in play', a: '433', b: '442', ball: { holder: 'LCM' },
    steps: [{ caption: 'The winger runs wide', moves: [{ id: 'LW', path: [[6, 70]], kind: 'run' }], ball: { to: 'LW', at: 0.4 } }, { caption: 'The striker checks in', moves: [{ id: 'ST', path: [[30, 58]] }] }] }, followups: [] }) + '\n```';
  const sample = Object.assign(async (input, opts) => {
    const last = input[input.length - 1].content;
    const text = /Reply with the words of the lesson/.test(last) ? 'Stand-in words about [[LW]] and the **overlap**.' : drawn;
    if (opts && opts.onText) opts.onText({ text });
    return { text };
  }, { limits: async () => ({ images: true }), json: async () => [] });
  window.claude = { use: async () => sample };
};

const findings = [];
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  [document.querySelector('header.top'), screen].filter(Boolean).forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, input, textarea, summary').forEach(el => {
    if (!vis(el) || el.matches('.tab:not([aria-selected="true"])') || el.closest('.pb')) return;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`off the side of the screen: ${name(el)}`);
    if (el.matches('button, h1, h2, h3') && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut off: ${name(el)}`);
    if (phone && el.matches('button, a, select, input, summary') && !el.matches('.ptag, .mk-link, .sources a, #chatForBtn') && (r.height < 28 || r.width < 28)) out.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}): ${name(el)}`);
  }));
  return out;
};

for (const phone of [false, true]) {
  const where = phone ? 'phone' : 'desktop';
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: phone });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const note = (at, what) => findings.push({ where, at, what });
  page.on('pageerror', e => note('anywhere', `page error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) note('anywhere', `console error: ${m.text()}`); });
  await page.addInitScript(mockClaude);
  const load = async () => { await page.goto('file://' + pagePath); await page.waitForFunction(() => window.__filmroom && window.__filmroomMaker); };
  await load();
  const shot = async name => { if (outdir) await page.screenshot({ path: join(outdir, `${where}-${name}.png`) }); };
  const look = async at => { for (const what of await page.evaluate(lookAround, phone)) note(at, what); };
  const check = (ok, at, what) => { if (!ok) note(at, what); };
  const mk = fn => page.evaluate(fn);
  const board = () => mk(() => JSON.parse(JSON.stringify(window.__filmroomMaker.Maker.it.board)));
  // drag from one point on the screen to another: the mouse on a desktop, a finger on a phone
  const drag = async (from, to) => {
    const pts = Array.from({ length: 8 }, (_, i) => [from[0] + (to[0] - from[0]) * (i + 1) / 8, from[1] + (to[1] - from[1]) * (i + 1) / 8]);
    if (phone) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
      for (const [x, y] of pts) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(from[0], from[1]); await page.mouse.down();
      for (const [x, y] of pts) await page.mouse.move(x, y);
      await page.mouse.up();
    }
    await page.waitForTimeout(60);
  };
  // where a player is on the screen, scrolled into view first (a phone shows part of a wide field)
  const spot = async id => {
    await mk(() => window.scrollTo(0, 0));
    await page.evaluate(id => { const b = document.querySelector('#board'), p = window.__filmroomMaker.spot(id), r = b.getBoundingClientRect(); if (p && (p[0] < r.left + 30 || p[0] > r.right - 30)) b.scrollLeft += p[0] - (r.left + r.width / 2); }, id);
    await page.waitForTimeout(80);
    return page.evaluate(id => window.__filmroomMaker.spot(id), id);
  };
  // bring a control to the middle of the part of the screen that is free: on a phone the board stays at the top and the footer at the bottom
  const reach = el => el.evaluate(e => {
    const stuck = q => { const n = document.querySelector(q); return n && n.offsetParent && getComputedStyle(n).position === 'sticky' ? n.getBoundingClientRect() : null; };
    const film = stuck('.film'), foot = stuck('.lesson.making .mk-foot') || stuck('.lesson:not(.making) .reader-foot');
    const top = film && !e.closest('.film') ? Math.max(0, film.bottom) : 0, bottom = foot && !e.closest('.mk-foot, .reader-foot') ? Math.min(innerHeight, foot.top) : innerHeight;
    const r = e.getBoundingClientRect(); if (r.top < top + 4 || r.bottom > bottom - 4) window.scrollBy(0, r.top + r.height / 2 - (top + bottom) / 2);
  });
  const tapOn = async sel => { const el = page.locator(sel).first(); await reach(el); await el.click(); await page.waitForTimeout(50); };
  const btn = async text => { const el = page.locator('#makerPane button', { hasText: text }).first(); await reach(el); await el.click(); await page.waitForTimeout(50); };
  const type = async (sel, text) => { const el = page.locator(sel).first(); await reach(el); await el.fill(text); };

  // 1. from the hub into the maker
  await tapOn('#ownMake');
  await page.selectOption('#makeSport', 'soccer');
  await shot('01-hub-make'); await look('hub, make your own');
  await tapOn('#makeForm button[type=submit]');
  check(await mk(() => window.__filmroom.state.screen === 'make'), 'maker', 'Start building did not open the maker');
  check((await board()).players.length === 22, 'maker', 'a new soccer lesson should start with both line-ups');
  check(await mk(() => !document.querySelector('#backBtn').hidden && document.querySelectorAll('#crumbs .crumb').length >= 1), 'maker', 'no way back up from the maker');
  await shot('02-maker-start'); await look('maker, start');

  // 2. the start picture: drag a player
  let p = await spot('ST');
  await drag(p, [p[0] + 40, p[1] + 30]);
  let b = await board();
  const st0 = b.players.find(q => q.id === 'ST');
  check(Math.abs(st0.x - 34) > 1 || Math.abs(st0.y - 62) > 1, 'maker, start', 'dragging a player at the start did not move them');
  check(!b.steps.length, 'maker, start', 'a drag at the start made a step');

  // 3. a first step: a move, a caption, the ball
  await btn('Add the first step');
  p = await spot('ST');
  await drag(p, [p[0] - 30, p[1] - 60]);
  b = await board();
  check(b.steps.length === 1 && b.steps[0].moves.some(m => m.id === 'ST'), 'maker, step 1', 'dragging a player in a step did not draw their move');
  await type('#mkCap', 'The striker drops off the front line');
  check(await mk(() => document.querySelector('#caption').textContent.includes('The striker drops off')), 'maker, step 1', 'the caption is not shown on the board');
  await btn('Give ST the ball');
  b = await board();
  check(b.ball && b.ball.holder === 'ST', 'maker, step 1', 'Give the ball did not hand it over');
  p = await spot('LW'); if (phone) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.mouse.click(p[0], p[1]);
  await page.waitForTimeout(60);
  check(await mk(() => { const s = window.__filmroomMaker.Maker.sel; return s && s.id === 'LW'; }), 'maker, step 1', 'a tap on a player did not pick them');
  await btn('Pass LW the ball in this step');
  b = await board();
  check(b.steps[0].ball && b.steps[0].ball.to === 'LW', 'maker, step 1', 'Pass the ball did not make a pass');
  await shot('03-maker-step1'); await look('maker, step 1');

  // 4. a second step with a bend in the run
  await btn('Add a step');
  p = await spot('LW');
  await drag(p, [p[0] + 50, p[1] - 70]);
  const mid = await mk(() => { const h = document.querySelector('.mk-mid'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  check(!!mid, 'maker, step 2', 'no dot to bend the picked player\'s run');
  if (mid) { await drag(mid, [mid[0] - 35, mid[1] - 10]); b = await board(); const mv = b.steps[1].moves.find(m => m.id === 'LW'); check(mv && mv.path.length === 2, 'maker, step 2', 'dragging the middle dot did not bend the run'); }
  await type('#mkCap', 'The winger cuts inside');

  // 5. a label, a zone, and undo
  await btn('Add a label');
  b = await board(); check(b.notes.length === 1, 'maker', 'Add a label did nothing');
  await type('#mkSel input[type=text]', 'Space here'); await page.locator('#mkSel input[type=text]').first().blur(); await page.waitForTimeout(60);
  b = await board(); check(b.notes[0] && b.notes[0].text === 'Space here', 'maker', 'the label text did not change');
  await btn('Add a zone');
  b = await board(); check(b.zones.length === 1, 'maker', 'Add a zone did nothing');
  const corner = await mk(() => { const h = document.querySelector('.mk-size'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  check(!!corner, 'maker', 'a picked zone has no corner dot');
  if (corner) { const w0 = b.zones[0].w; await mk(() => window.scrollTo(0, 0)); const c2 = await mk(() => { const r = document.querySelector('.mk-size').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await drag(c2, [c2[0] + 30, c2[1]]); b = await board(); check(b.zones[0].w !== w0, 'maker', 'dragging the corner dot did not resize the zone'); }
  await shot('04-maker-zone'); await look('maker, zone picked');
  await tapOn('#mkUndo'); await tapOn('#mkUndo');
  b = await board(); check(b.zones.length === 0, 'maker', 'Undo did not take the zone back');

  // 6. the words, then watch it
  await type('#mkTitle', 'My winger cut');
  await type('#mkDesc', 'The striker drops, the winger cuts in.');
  await type('#mkText', 'The **striker** [[ST]] drops off and [[LW]] cuts inside.');
  await shot('05-maker-words'); await look('maker, words');
  await tapOn('#mkWatch');
  await page.waitForTimeout(300);
  check(await mk(() => window.__filmroom.state.screen === 'lesson' && document.querySelector('#lessonTitle').textContent === 'My winger cut'), 'made lesson', 'Watch it did not open the lesson');
  check(await mk(() => document.querySelectorAll('#lessonBody .ptag').length === 2), 'made lesson', 'player tags in the words are not tappable');
  check(await mk(() => { const v = window.__filmroom.visual(); return v && v.durs.length === 2 && v.captions[1] === 'The winger cuts inside'; }), 'made lesson', 'the lesson does not play the two steps that were made');
  check(await mk(() => !document.querySelector('#copyBtn').hidden && document.querySelector('#copyBtn').textContent === 'Edit'), 'made lesson', 'no Edit button on a lesson the viewer made');
  await page.waitForTimeout(1500);
  check(await mk(() => { const t = document.querySelector('.pb input[type=range]'); return t && Number(t.value) > 0; }), 'made lesson', 'the lesson did not start playing');
  await shot('06-made-lesson'); await look('made lesson');

  // 7. back up one level: it is in the list, and still there after a reload
  await tapOn('#backBtn');
  check(await mk(() => window.__filmroom.state.screen === 'sport' && window.__filmroom.state.goal === 'mine'), 'my lessons', 'Back from a made lesson did not land on My lessons');
  await page.waitForFunction(() => window.__filmroom.thumbsLeft() === 0);
  check(await mk(() => { const r = document.querySelector('.topic-wrap.made'); return r && r.querySelector('b').textContent === 'My winger cut' && !!r.querySelector('.art svg'); }), 'my lessons', 'the made lesson is not in the list with its picture');
  await shot('07-my-lessons'); await look('my lessons');
  await load();
  await mk(() => { window.__filmroom.pickSport('soccer'); });
  await tapOn('.tab:has-text("My lessons")');
  check(await mk(() => !!document.querySelector('.topic-wrap.made')), 'my lessons', 'the lesson was gone after a reload');

  // 8. edit it, copy its code, remove it, add it back from the code
  await tapOn('.topic-wrap.made .topic-edit');
  b = await board(); check(b.steps.length === 2 && b.notes.length === 1, 'maker, editing', 'Edit did not bring the lesson back as it was');
  await tapOn('#mkCode');
  const code = await page.inputValue('#mkCodeBox');
  check(/"kind":"filmroom-lesson"/.test(code), 'maker, editing', 'no lesson code to copy');
  await shot('08-maker-code');
  await tapOn('#mkRemove'); await tapOn('#mkSureYes');
  check(await mk(() => window.__filmroom.state.screen === 'sport' && !document.querySelector('.topic-wrap.made')), 'my lessons', 'Remove did not remove the lesson');
  await tapOn('.mk-listtop .mk-btn');
  await type('.mk-import textarea', 'not a code'); await tapOn('.mk-import button[type=submit]');
  check(await mk(() => document.querySelector('.mk-import .err').textContent.length > 0), 'my lessons', 'a bad code was taken without a word');
  await type('.mk-import textarea', 'Here it is: ' + code); await tapOn('.mk-import button[type=submit]');
  check(await mk(() => window.__filmroom.state.screen === 'lesson' && document.querySelector('#lessonTitle').textContent === 'My winger cut'), 'my lessons', 'a pasted code did not open the lesson');

  // 9. Preferences from the maker, and back: nothing lost
  await tapOn('#copyBtn');
  await btn('Step 1');
  await tapOn('#prefsBtn');
  check(await mk(() => window.__filmroom.state.screen === 'prefs'), 'preferences', 'Preferences did not open from the maker');
  await tapOn('#backBtn');
  check(await mk(() => window.__filmroom.state.screen === 'make' && window.__filmroomMaker.Maker.step === 1 && !document.querySelector('#makerPane').hidden && document.querySelectorAll('#svg .tok').length === 22), 'preferences', 'Back from Preferences did not return to the maker as it was');
  p = await spot('RW'); await drag(p, [p[0] - 20, p[1] - 40]);
  b = await board(); check(b.steps[0].moves.some(m => m.id === 'RW'), 'preferences', 'the board did not take a drag after coming back from Preferences');

  // 10. the playback bar in the maker: watch it through, then the first touch goes back to editing
  await mk(() => window.scrollTo(0, 0));
  await tapOn('.pb .pp'); await page.waitForTimeout(400);
  check(await mk(() => document.querySelector('#board').classList.contains('mk-play')), 'maker, playing', 'the handles stay up while the lesson plays');
  await tapOn('.pb .pp');
  p = await spot('RW');
  if (phone) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.mouse.click(p[0], p[1]);
  await page.waitForTimeout(80);
  check(await mk(() => !document.querySelector('#board').classList.contains('mk-off') && !document.querySelector('#board').classList.contains('mk-play')), 'maker, playing', 'a touch after playing did not go back to editing');

  // 11. Claude's help (a stand-in here): draw it, then write the words
  await type('#mkDrawQ', 'The winger goes wide'); await tapOn('#mkDrawGo'); await page.waitForTimeout(200);
  b = await board(); check(b.steps.length === 2 && b.steps[0].caption === 'The winger runs wide' && b.ball && b.ball.holder === 'LCM', 'maker, Claude draws', 'the drawn board did not replace the one in the maker');
  await tapOn('#mkUndo');
  b = await board(); check(b.steps[0].caption !== 'The winger runs wide', 'maker, Claude draws', 'Undo did not bring the viewer\'s own board back');
  await tapOn('#mkWords'); await page.waitForTimeout(200);
  check((await page.inputValue('#mkText')).startsWith('Stand-in words'), 'maker, Claude writes', 'the words did not arrive');
  await tapOn('#mkWordsBack');
  check((await page.inputValue('#mkText')).includes('drops off'), 'maker, Claude writes', 'Put my words back did not');
  await shot('09-maker-claude'); await look('maker, after Claude');
  await tapOn('#backBtn');

  // 12. a starter lesson opened as a copy to change
  await mk(() => { const F = window.__filmroom; F.pickSport('basketball'); const t = Object.values(F.CONTENT.basketball.topics).flat().find(x => x.lesson && x.lesson.board && x.lesson.board.visual !== 'body' && (x.lesson.board.steps || []).length > 1); F.openTopic(t); });
  await page.waitForTimeout(200);
  check(await mk(() => !document.querySelector('#copyBtn').hidden && document.querySelector('#copyBtn').textContent === 'Edit a copy'), 'starter lesson', 'no Edit a copy on a starter lesson with a board');
  await shot('10-starter-lesson'); await look('starter lesson');
  const before = await mk(() => window.__filmroom.visual().captions);
  await tapOn('#copyBtn');
  b = await board();
  check(b.steps.length === before.length && b.steps[0].caption === before[0] && (await page.inputValue('#mkText')).length > 40, 'copy of a starter lesson', 'the copy does not hold the lesson\'s steps and words');
  check(await mk(() => window.__filmroomMaker.madeAll().every(m => m.sport !== 'basketball')), 'copy of a starter lesson', 'a copy was saved before anything was changed');
  await shot('11-copy-in-maker'); await look('copy of a starter lesson');
  await tapOn('#backBtn');

  // 13. every sport the maker offers: start, one step, one move, watch
  const sports = await mk(() => Object.keys(window.__filmroom.CONTENT).filter(k => window.__filmroomMaker.canMake(k)));
  for (const sport of sports) {
    await mk(() => document.querySelector('#homeBtn').click());
    await page.evaluate(k => window.__filmroom.pickSport(k), sport);
    await mk(() => document.querySelector('#tabs .tab').click());   // My lessons has its own button, so look on a starter list
    check(await mk(() => !document.querySelector('#makeBlock').hidden), `${sport}`, 'no way to make a lesson from the sport page');
    await tapOn('#makeOpen');
    b = await board(); check(b.players.length > 0, `${sport} maker`, 'a new lesson starts with an empty board');
    await look(`${sport} maker, start`);
    await btn('Add the first step');
    const id = b.players.find(q => q.team === 'a').id;
    p = await spot(id);
    const r = await mk(() => { const q = document.querySelector('#board').getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; });
    const to = [Math.min(Math.max(p[0] + (p[0] > (r[0] + r[2]) / 2 ? -45 : 45), r[0] + 12), r[2] - 12), Math.min(Math.max(p[1] + (p[1] > (r[1] + r[3]) / 2 ? -40 : 40), r[1] + 12), r[3] - 12)];
    await drag(p, to);
    b = await board(); check(b.steps[0] && b.steps[0].moves.some(m => m.id === id), `${sport} maker`, `dragging ${id} in a step did not draw a move`);
    await shot(`20-${sport}-maker`); await look(`${sport} maker, step 1`);
    await tapOn('#mkWatch'); await page.waitForTimeout(250);
    check(await mk(() => { const v = window.__filmroom.visual(); return window.__filmroom.state.screen === 'lesson' && v && v.durs.length === 1; }), `${sport} made lesson`, 'the made lesson did not open with its step');
    await look(`${sport} made lesson`);
    await tapOn('#backBtn');
    check(await mk(() => window.__filmroom.state.screen === 'sport' && !!document.querySelector('.topic-wrap.made')), `${sport}`, 'Back from the made lesson did not show it in My lessons');
  }
  // the track has no maker: say nothing, offer nothing
  await mk(() => { document.querySelector('#homeBtn').click(); window.__filmroom.pickSport('track'); });
  check(await mk(() => document.querySelector('#makeBlock').hidden && ![...document.querySelectorAll('.tab')].some(t => t.textContent === 'My lessons')), 'track', 'the track page offers a maker it does not have');
  await ctx.close();
}
await browser.close();

if (findings.length) { for (const f of findings) console.log(`[${f.where}] ${f.at}: ${f.what}`); console.log(`\n${findings.length} findings`); process.exit(1); }
console.log('maker walk: nothing a viewer would trip on, on a desktop or a phone');
