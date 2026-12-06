// A first-time viewer uses the board as a clipboard, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/maker-walk.mjs [outdir]
// From the hub: open soccer and see that a preset only plays, start a new play
// from Create a play, set a step by dragging a player, pass the ball, bend a
// run, add a label and a zone, undo, then work the timeline (stretch a step,
// change when a player sets off, move the pass, scrub), write the words, play
// it, find it again under My plays after a reload, export it, remove it (and
// take that back) and open it again from the exported text, keep a second play
// and a second playbook, see them on the My playbooks page, and save a preset
// to the playbook and change the copy.
// Then every sport the board can rearrange gets a short play of its own. On the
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

const findings = [];
// the side list's tabs, on every play: what there is to load into the board
// (the line-ups are the editor's: the tab is there for a play of the viewer's own, not for a preset)
const TABS = 'lessons:Presets,lineups:Line-ups,mine:My plays', WATCH_TABS = 'lessons:Presets,mine:My plays';
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  [document.querySelector('#top'), screen, document.querySelector('#ioBox:not([hidden])')].filter(Boolean).forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, input, textarea, summary').forEach(el => {
    if (!vis(el) || el.matches('#libTabs button:not([aria-selected="true"])') || el.closest('.pb, .board')) return;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`off the side of the screen: ${name(el)}`);
    if (el.matches('button, h1, h2, h3') && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut off: ${name(el)}`);
    if (phone && el.matches('button, a, select, input, summary') && !el.matches('.ptag, .sources a, .tl-clip') && (r.height < 28 || r.width < 28)) out.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}): ${name(el)}`);
  }));
  return out;
};

for (const phone of [false, true]) {
  const where = phone ? 'phone' : 'desktop';
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: phone });
  const page = await ctx.newPage();
  // on the desktop the page is given a host that can save files, as a published page has; on the phone it has none
  if (!phone) await page.addInitScript(() => { window.claude = { use: async name => name === 'downloads' ? { save: async o => { window.__saved = o; } } : null }; });
  const cdp = await ctx.newCDPSession(page);
  const note = (at, what) => findings.push({ where, at, what });
  page.on('pageerror', e => note('anywhere', `page error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) note('anywhere', `console error: ${m.text()}`); });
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
  // bring a control to the middle of the part of the screen that is free: on a phone the board stays at the top
  const reach = el => el.evaluate(e => {
    const n = document.querySelector('.film'), film = n && n.offsetParent && getComputedStyle(n).position === 'sticky' ? n.getBoundingClientRect() : null;
    const top = film && !e.closest('.film') ? Math.max(0, film.bottom) : 0, bottom = innerHeight;
    const r = e.getBoundingClientRect(); if (r.top < top + 4 || r.bottom > bottom - 4) window.scrollBy(0, r.top + r.height / 2 - (top + bottom) / 2);
  });
  const tapOn = async sel => { const el = page.locator(sel).first(); await reach(el); await el.click(); await page.waitForTimeout(50); };
  const btn = async text => { const el = page.locator('#ioBox button:visible, #scrBoard button:visible, #scrBooks button:visible', { hasText: text }).first(); await reach(el); await el.click(); await page.waitForTimeout(50); };
  const type = async (sel, text) => { const el = page.locator(sel).first(); await reach(el); await el.fill(text); };
  const lib = tab => tapOn(`#libTabs [data-tab="${tab}"]`);
  const settle = () => page.waitForFunction(() => window.__filmroom.thumbsLeft() === 0 && !document.querySelector('.board.lent'));
  const tap = async p => { if (phone) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.mouse.click(p[0], p[1]); await page.waitForTimeout(60); };
  // the middle of something on the timeline, brought into view first
  const mid = async sel => { const el = page.locator(sel).first(); if (!(await el.count())) return null; await reach(el); return el.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
  const made = () => mk(() => window.__filmroomMaker.madeAll().map(m => ({ sport: m.sport, title: m.title })));

  // the box over the page goes away three ways: its × button, Escape, or a tap on the layer behind it
  const shut = async how => {
    if (how === 'x') await tapOn('#ioBox .io-x');
    else if (how === 'esc') await page.keyboard.press('Escape');
    else { const at = await mk(() => { const r = document.querySelector('#ioBox').getBoundingClientRect(); return [innerWidth / 2, r.bottom < innerHeight - 12 ? innerHeight - 5 : r.top / 2]; }); if (phone) await page.touchscreen.tap(at[0], at[1]); else await page.mouse.click(at[0], at[1]); }
    await page.waitForTimeout(80);
    check(await mk(() => document.querySelector('#ioBox').hidden && document.querySelector('#ioBack').hidden), 'box', `${how === 'x' ? 'the × button' : how === 'esc' ? 'Escape' : 'a tap outside the box'} did not close it`);
  };
  const seen = sel => page.evaluate(s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; }, sel);
  // the side list's tabs, and the names of the plays in the playbook that is open, in order
  const tabs = () => mk(() => [...document.querySelectorAll('#libTabs [data-tab]')].map(t => t.dataset.tab + ':' + t.textContent).join());
  const rows = () => mk(() => [...document.querySelectorAll('#mineList .bk.open .topic b')].map(x => x.textContent).join('|'));

  // 1. from the hub to a sport's board: a preset is on it, and a preset only plays
  check(await mk(() => document.title === 'Sportifacts Playbook' && document.querySelector('#brandWord').textContent === 'Sportifacts Playbook'), 'hub', 'the page does not call itself Sportifacts Playbook in its title and its wordmark');
  check(await mk(() => ['#createBtn', '#openBtn', '#booksBtn'].every(s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; })), 'hub', 'Create a play, Open a play and My playbooks are not all on the hub');
  await tapOn('[data-sport="soccer"]');
  await settle();
  check(await mk(() => window.__filmroom.state.screen === 'board' && !!window.__filmroom.state.cur), 'board', 'picking a sport did not open its board with a play on it');
  await shot('01-board'); await look('board, first play');
  // a preset is only watched: no tools, no tracks, nothing to export, and a drag moves nobody. What it offers is Save to my playbook.
  // a play of the viewer's own opens to be watched, under a switch between Watch and Edit; Edit brings the editor out
  const watchingOwn = () => mk(() => { const M = window.__filmroomMaker.Maker, vis = s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; };
    return !!M.it && M.kept && !M.on && vis('#viewSw') && document.querySelector('#viewWatch').getAttribute('aria-pressed') === 'true' && document.querySelector('#viewEdit').getAttribute('aria-pressed') === 'false' && vis('#exportBtn') && !vis('#keepBtn') && !vis('#editBar') && !vis('#aiTip') && !vis('#mkTitle') && vis('#playTitle') && !document.querySelector('#mkAdd button') && !document.querySelector('#tlGrid .tl-row.trk')
      && document.querySelector('#tlGrid .tl-start').textContent === 'Restart'; });
  const toEdit = async () => { await mk(() => window.scrollTo(0, 0)); if (!(await mk(() => window.__filmroomMaker.Maker.on))) { await tapOn('#viewEdit'); await page.waitForTimeout(150); } };
  const watching = () => mk(() => { const M = window.__filmroomMaker.Maker, vis = s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; }, keep = document.querySelector('#keepBtn');
    return !!M.it && !M.on && !M.kept && vis('#keepBtn') && keep.textContent.trim() === 'Save to my playbook' && !vis('#exportBtn') && !vis('#editBar') && !vis('#aiTip') && !vis('#mkTitle') && vis('#playTitle') && !document.querySelector('#mkAdd button') && !document.querySelector('#tlGrid .tl-row.trk') && !document.querySelector('#tlGrid .tl-add') && !document.querySelector('#tlGrid .tl-grip')
      && document.querySelector('#tlGrid .tl-start').textContent === 'Restart'; });
  check(await watching(), 'watching', 'a preset does not only play: the editor is out, or Save to my playbook is not what it offers');
  check(await mk(() => !document.querySelector('#editBtn, #saveBtn, #lostBar')), 'watching', 'an Edit button, a Save button or a not-saved bar is still on the page');
  check(await tabs() === WATCH_TABS, 'watching', `on a preset the side list's tabs are not Presets and My plays (they are ${await tabs()})`);
  { await tapOn('#tlGrid .tl-start'); await page.waitForTimeout(150);
    check(await mk(() => /pause/i.test(document.querySelector('#controls .pp').getAttribute('aria-label') || '')), 'watching', 'Restart did not play the preset from the start');
    await mk(() => window.__filmroom.seek(0)); await page.waitForTimeout(80);
    // (a preset may show only part of the field: the player tried is one who is in the picture)
    const b0 = JSON.stringify(await board()), id0 = await mk(() => { const W = window.__filmroomMaker, r = document.querySelector('#board').getBoundingClientRect(); const p = W.Maker.it.board.players.find(q => { const at = W.spot(q.id); return at && at[0] > r.left + 30 && at[0] < r.right - 30 && at[1] > r.top + 30 && at[1] < r.bottom - 30; }); return p ? p.id : null; }); let q = id0 && await spot(id0);
    if (q) { await drag(q, [q[0] + 40, q[1] + 30]); check(JSON.stringify(await board()) === b0, 'watching', 'a drag changed a preset');
      // a tap on a player says who they are
      await mk(() => window.__filmroom.seek(0)); q = await spot(id0); await tap(q);
      check(await mk(() => { const pop = document.querySelector('#pop'); return !pop.hidden && pop.textContent.trim().length > 0; }), 'watching', 'a tap on a player of a preset does not say who they are'); }
    else note('watching', 'no player of the preset is in the picture'); }
  // the side list can be put away so the board has the whole width, and brought back; on a phone it sits under the board, and the button by the play's name goes down to it
  await mk(() => window.scrollTo(0, 0));
  if (!phone) {
    await tapOn('#libHide');
    check(!(await seen('#lib')) && await seen('#libBtn'), 'list', 'Hide did not put the side list away and leave a button that brings it back');
    await shot('01a-list-hidden'); await look('list hidden');
    await tapOn('#libBtn');
    check(await seen('#lib') && !(await seen('#libBtn')), 'list', 'Show the list did not bring the side list back');
  } else {
    check(!(await seen('#libHide')) && await seen('#libBtn'), 'list', 'on a phone the list should have no Hide, and a button by the play\'s name that goes to it');
    await tapOn('#libBtn'); await page.waitForTimeout(700);
    check(await mk(() => { const r = document.querySelector('#lib').getBoundingClientRect(); return r.top < innerHeight - 80 && r.bottom > 0; }), 'list', 'on a phone the button by the play\'s name did not go down to the list');
    await mk(() => window.scrollTo(0, 0));
  }
  // My plays, with nothing kept yet: one playbook, open and empty, as a section of the list and not a pick-list
  await lib('mine');
  check(await mk(() => { const bk = document.querySelectorAll('#mineList .bk'); return bk.length === 1 && bk[0].classList.contains('open') && bk[0].querySelector('.bk-name').textContent === 'My playbook' && /0 plays/.test(bk[0].querySelector('.bk-head').textContent) && !document.querySelector('.topic-wrap.made') && !document.querySelector('#paneMine select'); }), 'my plays, empty', 'My plays does not open on one empty playbook, My playbook, as a section of the list');
  await shot('02-my-plays-empty'); await look('my plays, empty');
  // Create a play, in the top bar: having an AI assistant write it comes first, drawing it second, and the box closes with its ×
  await tapOn('#createBtn');
  check(await mk(() => { const b = document.querySelector('#ioBox'), parts = [...b.querySelectorAll('.io-part')].map(e => e.textContent), x = b.querySelector('.io-x');
    return !b.hidden && /AI assistant/.test(parts[0] || '') && /draw it yourself/i.test(parts[1] || '') && !!x && x.textContent.trim() === '×' && x.getAttribute('aria-label') === 'Close' && ![...b.querySelectorAll('button')].some(q => q.textContent.trim() === 'Close'); }), 'create a play', 'Create a play should lead with the AI assistant, then drawing, and close with a × and no Close button');
  await shot('02b-create'); await look('create a play');
  await shut('x');
  await tapOn('#createBtn'); await btn('New soccer play');
  check(await mk(() => { const W = window.__filmroomMaker, M = W.Maker; return M.on && M.kept && W.madeAll().some(m => m.id === M.it.id) && /My playbook/.test(document.querySelector('#saveNote').textContent); }), 'new play', 'New soccer play did not put a play of the viewer\'s own on the board, kept in the playbook at once');
  check((await board()).players.length === 22, 'new play', 'a new soccer play should start with both line-ups');
  check(await mk(() => !document.querySelector('#backBtn').hidden && !document.querySelector('#paneLineups').hidden && document.querySelectorAll('#mkSetupBody .mk-chip').length > 4), 'new play', 'a new play does not open on the line-ups');
  // a play of the viewer's own always has the editor out: the tools, the line that says what a drag does, a name to type, Export
  check(await mk(() => { const bar = document.querySelector('#editBar'), vis = s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; };
    return !!bar.offsetParent && /drag/i.test(bar.textContent) && document.querySelectorAll('#mkAdd button').length >= 3 && vis('#exportBtn') && !vis('#keepBtn') && vis('#mkTitle') && !vis('#playTitle') && document.querySelector('#tlGrid .tl-start').textContent === 'Set-up'; }), 'editing', 'a play of the viewer\'s own does not have the tools, the line that says what a drag does and Export');
  check(await tabs() === TABS, 'editing', `on a play of the viewer's own the side list's tabs are not Presets, Line-ups and My plays (they are ${await tabs()})`);
  // the tip about asking an AI assistant is there with the editor. Nothing is drawn yet, so it offers to create the play, and its text asks for one, as text to copy
  check(await mk(() => { const t = document.querySelector('#aiTip'); return !!t.offsetParent && /create the play/.test(document.querySelector('#aiTipSay').textContent); }), 'tip', 'on a new play there is no tip that offers to have the play created');
  await tapOn('#aiTipHow');
  check(await mk(() => { const b = document.querySelector('#ioBox'), t = b.querySelector('textarea'); return !b.hidden && !!t && /^Create/.test(b.querySelector('h2').textContent) && /The play I want/.test(t.value) && !/What I want changed/.test(t.value) && /"kind":"filmroom-play"/.test(t.value) && /Coordinates/.test(t.value) && ![...b.querySelectorAll('button')].some(x => x.textContent === 'Save a file'); }), 'tip', 'on a new play Show me how should ask for the play to be created, with its line-up and the file format as text to copy');
  await shot('03a-ask-ai'); await look('asking an AI assistant');
  await shut('esc');
  // Not now puts the tip away
  await tapOn('#aiTipNo');
  check(!(await seen('#aiTip')), 'tip', 'Not now did not put the tip away');
  await mk(() => window.scrollTo(0, 0));
  await shot('03-new-play'); await look('new play');
  // a line-up is one tap
  const lineup = await mk(() => { const c = [...document.querySelectorAll('#mkSetupBody .mk-chip')].find(b => b.getAttribute('aria-pressed') !== 'true' && b.textContent !== 'None'); return c ? c.textContent : null; });
  if (lineup) { await btn(lineup); check(await page.evaluate(t => [...document.querySelectorAll('#mkSetupBody .mk-chip')].some(b => b.textContent === t && b.getAttribute('aria-pressed') === 'true'), lineup), 'new play', `picking the line-up "${lineup}" did not light it`); await tapOn('#mkUndo'); }

  // 2. the start picture: drag a player
  let p = await spot('ST');
  await drag(p, [p[0] + 40, p[1] + 30]);
  let b = await board();
  const st0 = b.players.find(q => q.id === 'ST');
  check(Math.abs(st0.x - 34) > 1 || Math.abs(st0.y - 62) > 1, 'new play, start', 'dragging a player at the start did not move them');
  check(!b.steps.length, 'new play, start', 'a drag at the start made a step');
  // Undo takes the drag back and Redo puts it back
  await mk(() => window.scrollTo(0, 0));
  check(await mk(() => !document.querySelector('#mkUndo').disabled && document.querySelector('#mkRedo').disabled), 'undo', 'after a change Undo is not ready, or Redo is');
  await tapOn('#mkUndo'); { const u = (await board()).players.find(q => q.id === 'ST'); check(Math.abs(u.x - 34) < 0.01 && Math.abs(u.y - 62) < 0.01, 'undo', 'Undo did not put the player back'); }
  await tapOn('#mkRedo'); { const u = (await board()).players.find(q => q.id === 'ST'); check(u.x === st0.x && u.y === st0.y, 'undo', 'Redo did not move the player again'); }
  check(await mk(() => /^Set-up/.test(document.querySelector('#mkHint').textContent)), 'guide', 'the line over the board does not say this is the set-up');

  // 3. a first step: a move, a caption, the ball
  await tapOn('#tlGrid .tl-add');
  p = await spot('ST');
  await drag(p, [p[0] - 30, p[1] - 60]);
  b = await board();
  check(b.steps.length === 1 && b.steps[0].moves.some(m => m.id === 'ST'), 'step 1', 'dragging a player in a step did not draw their move');
  // with a step drawn the tip (put away, but still what Show me how would say) asks for the play to be changed
  check(await mk(() => /change this play/.test(document.querySelector('#aiTipSay').textContent)), 'tip', 'on a play with a step the tip should offer to have the play changed');
  await mk(() => document.querySelector('#aiTipHow').click());
  check(await mk(() => { const b = document.querySelector('#ioBox'), t = b.querySelector('textarea'); return !b.hidden && !!t && /^Change/.test(b.querySelector('h2').textContent) && /What I want changed/.test(t.value) && /"kind":"filmroom-play"/.test(t.value) && /Coordinates/.test(t.value); }), 'tip', 'on a play with a step Show me how does not give the play and its file format to paste');
  await shut('back');
  await type('#mkCap', 'The striker drops off the front line');
  check(await mk(() => document.querySelector('#caption').textContent.includes('The striker drops off')), 'step 1', 'the caption is not shown under the board');
  await btn('Give ST the ball');
  b = await board();
  check(b.ball && b.ball.holder === 'ST', 'step 1', 'Give the ball did not hand it over');
  p = await spot('LW'); await tap(p);
  check(await mk(() => { const s = window.__filmroomMaker.Maker.sel; return s && s.id === 'LW'; }), 'step 1', 'a tap on a player did not pick them');
  await btn('Pass LW the ball in this step');
  b = await board();
  check(b.steps[0].ball && b.steps[0].ball.to === 'LW', 'step 1', 'Pass the ball did not make a pass');
  await shot('04-step1'); await look('step 1');

  // 4. a second step with a bend in the run
  await tapOn('#tlGrid .tl-add');
  p = await spot('LW');
  await drag(p, [p[0] + 50, p[1] - 70]);
  const bend = await mk(() => { const h = document.querySelector('.mk-mid'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  check(!!bend, 'step 2', 'no dot to bend the picked player\'s run');
  if (bend) { await drag(bend, [bend[0] - 35, bend[1] - 10]); b = await board(); const mv = b.steps[1].moves.find(m => m.id === 'LW'); check(mv && mv.path.length === 2, 'step 2', 'dragging the middle dot did not bend the run'); }
  // a corner goes away with one tap on it, and Undo brings it back
  { const way = await mk(() => { const h = document.querySelector('.mk-way'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    check(!!way, 'step 2', 'a bent run shows no corner dot');
    if (way) { await tap(way); b = await board(); check(b.steps[1].moves.find(m => m.id === 'LW').path.length === 1, 'step 2', 'a tap on a corner did not remove it'); await mk(() => window.scrollTo(0, 0)); await tapOn('#mkUndo'); b = await board(); check(b.steps[1].moves.find(m => m.id === 'LW').path.length === 2, 'step 2', 'Undo did not bring the corner back'); } }
  // the picked player's bar in this step stands out on the timeline and says how long the move takes
  p = await spot('LW'); await tap(p);
  check(await mk(() => { const bar = document.querySelector('#tlGrid .tl-move.sel'); return !!bar && bar.dataset.id === 'LW' && /\d s$/.test(bar.textContent) && bar.getBoundingClientRect().height >= 20; }), 'timeline', 'the picked player\'s move is not marked on the timeline with its seconds');
  if (phone) check(await mk(() => { const r = document.querySelector('#tlGrid .tl-row.trk.cur').getBoundingClientRect(), f = document.querySelector('.film').getBoundingClientRect(); return r.top >= f.bottom - 1 && r.bottom <= innerHeight; }), 'timeline', 'on a phone the picked player\'s bar is not brought into view');
  await type('#mkCap', 'The winger cuts inside');

  // 5. a label, a zone, and undo
  await btn('Add label');
  b = await board(); check(b.notes.length === 1, 'tools', 'Add label did nothing');
  await type('#mkSel input[type=text]', 'Space here'); await page.locator('#mkSel input[type=text]').first().blur(); await page.waitForTimeout(60);
  b = await board(); check(b.notes[0] && b.notes[0].text === 'Space here', 'tools', 'the label text did not change');
  await btn('Add zone');
  b = await board(); check(b.zones.length === 1, 'tools', 'Add zone did nothing');
  await mk(() => window.scrollTo(0, 0));
  const c2 = await mk(() => { const h = document.querySelector('.mk-size'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  check(!!c2, 'tools', 'a picked zone has no corner dot');
  if (c2) { const w0 = b.zones[0].w; await drag(c2, [c2[0] + 30, c2[1]]); b = await board(); check(b.zones[0].w !== w0, 'tools', 'dragging the corner dot did not resize the zone'); }
  await shot('05-zone'); await look('zone picked');
  await tapOn('#mkUndo'); await tapOn('#mkUndo');
  b = await board(); check(b.zones.length === 0, 'tools', 'Undo did not take the zone back');

  // 5b. a new person: a name, the letters on their dot, a side and a job; picked, the box beside the board is headed with their name
  await mk(() => window.scrollTo(0, 0));
  await btn('Add player');
  await type('#mkSel [data-k="name"]', 'Side judge'); await page.waitForTimeout(60);
  await page.locator('#mkSel .mk-chips .mk-chip').nth(2).click(); await page.waitForTimeout(60);
  await type('#mkSel [data-k="job"]', 'Watches the far touchline'); await page.waitForTimeout(60);
  b = await board();
  { const sj = b.players.find(q => q.name === 'Side judge');
    check(!!sj && sj.label === 'SJ' && sj.team === 'ref' && sj.job === 'Watches the far touchline', 'people', 'a new person did not take a name, letters for the dot, a side and a job');
    check(await mk(() => [...document.querySelectorAll('#svg .tok text.tag')].some(t => t.textContent === 'Side judge')), 'people', 'the name is not written under the dot');
    await mk(() => window.scrollTo(0, 0));
    if (sj) { const q = await spot(sj.id); await tap(q);
      check(await mk(() => { const box = document.querySelector('#mkSel'), h = box.querySelector('.mk-selhead b'), job = box.querySelector('[data-k="job"]'); return !box.hidden && !!h && h.textContent === 'Side judge' && !!job && job.value === 'Watches the far touchline' && document.querySelector('#pop').hidden; }), 'people', 'picking the new person does not show their name and job to change');
      await btn('Remove this player'); b = await board(); check(b.players.length === 22, 'people', 'Remove this player did not remove the new person'); } }

  // 6. the timeline: one clip per step, a track for the ball and for each player who moves
  check(await mk(() => document.querySelectorAll('#tlGrid .tl-clip').length === 2 && !!document.querySelector('#tlGrid .tl-row.ball .tl-pass') && document.querySelectorAll('#tlGrid .tl-move').length >= 2), 'timeline', 'the timeline does not show the two steps, the pass and the moves');
  let g = await mid('#tlGrid .tl-grip[data-step="1"]');
  const dur0 = b.steps[0].dur;
  if (g) { await drag(g, [g[0] + 46, g[1]]); b = await board(); check(b.steps[0].dur > dur0 + 0.2, 'timeline', 'dragging the end of a clip did not make the step longer'); }
  else note('timeline', 'no grip on the end of a clip');
  await tapOn('#mkUndo');
  b = await board(); check(Math.abs(b.steps[0].dur - dur0) < 1e-6, 'timeline', 'Undo did not give the step its length back');
  g = await mid('#tlGrid .tl-move[data-id="LW"][data-step="2"] .e.l');
  if (g) { await drag(g, [g[0] + 34, g[1]]); b = await board(); const mv = b.steps[1].moves.find(m => m.id === 'LW'); check(mv && mv.delay > 0, 'timeline', 'dragging the front of a player\'s bar did not make them set off later'); }
  else note('timeline', 'no bar for the winger\'s move in step 2');
  g = await mid('#tlGrid .tl-pass[data-step="1"]');
  const at0 = b.steps[0].ball.at;
  if (g) { await drag([g[0] - 12, g[1]], [g[0] + 28, g[1]]); b = await board(); check(b.steps[0].ball.at !== at0, 'timeline', 'dragging the pass along the ball track did not change when it leaves'); }
  g = await mid('#tlGrid .tl-move[data-id="ST"][data-step="1"]');
  if (g) { await tap(g); check(await mk(() => { const M = window.__filmroomMaker.Maker; return M.sel && M.sel.id === 'ST' && M.step === 1; }), 'timeline', 'a tap on a player\'s bar did not pick them in that step'); }
  check(await mk(() => [...document.querySelectorAll('#mkSel .mk-field > span:first-child')].some(e => e.textContent === 'Sets off')), 'timeline', 'no way to set a move\'s timing without dragging');
  g = await mid('#tlGrid .tl-row.ruler .tl-lane');
  if (g) { await drag([g[0] - 60, g[1]], [g[0] + 20, g[1]]); check(await mk(() => { const ph = document.querySelector('#tlGrid .tl-ph'); return ph && parseFloat(ph.style.left) > 30 && document.querySelector('#board').classList.contains('mk-off'); }), 'timeline', 'dragging along the ruler did not scrub the play'); }
  await tapOn('#tlGrid .tl-clip[data-step="2"]');
  check(await mk(() => window.__filmroomMaker.Maker.step === 2 && !document.querySelector('#board').classList.contains('mk-off')), 'timeline', 'a tap on a clip did not open that step');
  await tapOn('#tlGrid .tl-start');
  check(await mk(() => window.__filmroomMaker.Maker.step === 0), 'timeline', 'Set-up did not go back to the picture before anything moves');
  await shot('06-timeline'); await look('timeline');

  // 7. the name over the board and the words under the timeline, written where they are read, and kept as they are typed
  check(await mk(() => { const n = document.querySelector('#mkTitle'), f = document.querySelector('#wordsForm'), tl = document.querySelector('#tl'); return n.offsetParent && f.offsetParent && !document.querySelector('#playTitle').offsetParent && n.getBoundingClientRect().bottom <= document.querySelector('.film').getBoundingClientRect().top + 1 && f.getBoundingClientRect().top >= tl.getBoundingClientRect().bottom - 1; }), 'words', 'the name cannot be typed over the board and the words under the timeline');
  await type('#mkTitle', 'My winger cut');
  await type('#mkDesc', 'The striker drops, the winger cuts in.');
  await type('#mkText', 'The **striker** [[ST]] drops off and [[LW]] cuts inside.');
  await shot('07-words-form'); await look('words, writing');
  await page.waitForTimeout(600);
  check(await mk(() => { const W = window.__filmroomMaker, m = W.madeAll().find(x => x.id === W.Maker.it.id); return !!m && m.title === 'My winger cut' && m.desc === 'The striker drops, the winger cuts in.' && /\[\[LW\]\] cuts inside/.test(m.text) && /saved/i.test(document.querySelector('#mkSaved').textContent); }), 'words', 'the name and the words were not kept as they were typed, or nothing says so');
  check(await mk(() => !document.querySelector('#libTabs [data-tab="words"]')), 'words', 'there is still a Words tab');

  // 8. play it: the handles step aside, and the first touch afterwards goes back to editing
  await mk(() => window.scrollTo(0, 0));
  await tapOn('.pb .pp'); await page.waitForTimeout(500);
  check(await mk(() => document.querySelector('#board').classList.contains('mk-play') && parseFloat(document.querySelector('#tlGrid .tl-ph').style.left) > 0), 'playing', 'the play did not run with the handles out of the way');
  await tapOn('.pb .pp');
  p = await spot('RW'); await tap(p);
  check(await mk(() => !document.querySelector('#board').classList.contains('mk-off') && !document.querySelector('#board').classList.contains('mk-play')), 'playing', 'a touch after playing did not go back to editing');

  // 9. it is under My plays, and still there after a reload; it opens to be watched, and Edit brings the editor out (and Watch puts it away)
  await page.waitForTimeout(500);
  await lib('mine'); await settle();
  check(await mk(() => { const r = document.querySelector('.topic-wrap.made'); return r && r.querySelector('b').textContent === 'My winger cut' && !!r.querySelector('.art svg') && r.querySelector('.topic').classList.contains('on'); }), 'my plays', 'the play is not in the list with its picture, marked as the one on the board');
  await shot('09-my-plays'); await look('my plays');
  await load();
  await tapOn('[data-sport="soccer"]'); await settle();
  await lib('mine'); await settle();
  check(await mk(() => !!document.querySelector('.topic-wrap.made')), 'my plays', 'the play was gone after a reload');
  await tapOn('.topic-wrap.made .topic'); await settle();
  check(await watchingOwn() && await mk(() => document.querySelector('#playTitle').textContent === 'My winger cut'), 'my plays', 'a play of the viewer\'s own did not open to be watched, with the Watch and Edit switch over it');
  await toEdit();
  check(await mk(() => { const M = window.__filmroomMaker.Maker; return M.on && M.kept && !!document.querySelector('#editBar').offsetParent && document.querySelector('#mkTitle').value === 'My winger cut' && document.querySelector('#viewEdit').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#libTabs [data-tab]').length === 3; }), 'my plays', 'Edit did not bring the editor out on a play of the viewer\'s own');
  await tapOn('#viewWatch'); await page.waitForTimeout(150);
  check(await watchingOwn(), 'my plays', 'Watch did not put the editor away again');
  await toEdit();
  b = await board(); check(b.steps.length === 2 && b.notes.length === 1, 'my plays', 'opening a kept play did not bring it back as it was');
  check(!(await seen('#aiTip')), 'tip', 'the tip came back after a reload, though it was put away');

  // 10. export it, remove it (and take that back), open it again from the exported text
  await mk(() => window.scrollTo(0, 0));
  await tapOn('#exportBtn');
  const code = await page.inputValue('#ioBox textarea');
  check(/"kind":"filmroom-play"/.test(code), 'export', 'no text of the play to copy');
  if (!phone) { await btn('Save a file'); await page.waitForTimeout(100); check(await mk(() => window.__saved && /\.json$/.test(window.__saved.filename) && window.__saved.data.includes('filmroom-play')), 'export', 'Save a file did not hand the host a .json file of the play'); }
  else check(await mk(() => ![...document.querySelectorAll('#ioBox button')].some(x => x.textContent === 'Save a file')), 'export', 'Save a file is offered where the host cannot save one');
  await shot('10-export'); await look('export');
  await shut('x');
  // removing is one press, with a few seconds to take it back; the playbook is then empty, so the board goes to the sport's own preset
  await lib('mine'); await settle();
  await tapOn('.topic-wrap.made .topic-x'); await settle();
  check(await mk(() => { const W = window.__filmroomMaker, M = W.Maker; return !document.querySelector('.topic-wrap.made') && W.madeAll().length === 0 && !!M.it && !M.kept && !M.on && !!document.querySelector('#keepBtn').offsetParent && !/Untitled/.test(document.querySelector('#playTitle').textContent); }), 'my plays', 'one press on × did not remove the play and put the sport\'s preset on the board');
  check(await seen('#mineList .undo-row button'), 'my plays', 'no Undo is offered after a play is removed');
  await shot('10b-removed'); await look('play removed');
  await tapOn('#mineList .undo-row button'); await settle();
  check(await mk(() => { const W = window.__filmroomMaker, M = W.Maker; return W.madeAll().length === 1 && M.kept && M.it.title === 'My winger cut' && !!document.querySelector('.topic-wrap.made .topic.on') && !document.querySelector('.undo-row'); }), 'my plays', 'Undo did not put the removed play back, on the board and in the list');
  await tapOn('.topic-wrap.made .topic-x'); await settle();
  const gone = Date.now();
  check(await mk(() => !document.querySelector('.topic-wrap.made') && window.__filmroomMaker.madeAll().length === 0), 'my plays', 'Remove did not remove the play the second time');
  // Open a play, in the top bar: the text is read as it is typed, and Open it waits until it reads as a play
  await tapOn('#openBtn');
  check(await mk(() => document.querySelector('#openGo').disabled && !document.querySelector('#openCheck').textContent.trim()), 'open', 'Open it is ready before there is anything to open');
  const reads = async text => { await type('#openText', text); await page.waitForTimeout(260); return mk(() => ({ say: document.querySelector('#openCheck').textContent.trim(), off: document.querySelector('#openGo').disabled })); };
  { const r = await reads('not a play'); check(r.off && r.say.length > 0, 'open', 'text that is not a play was taken without a word'); }
  { const r = await reads(code.slice(0, 200)); check(r.off && /part-way/.test(r.say), 'open', 'half of a play\'s text is not said to stop part-way'); }
  await shot('11-open'); await look('open a play');
  { const r = await reads('Here it is: ' + code); check(!r.off && /soccer play/.test(r.say) && /My winger cut/.test(r.say), 'open', 'a play\'s text is not said to read as a play, by its name'); }
  await tapOn('#openGo');
  await page.waitForTimeout(200); await settle();
  check(await mk(() => window.__filmroomMaker.Maker.kept && window.__filmroomMaker.Maker.it.title === 'My winger cut' && window.__filmroomMaker.madeAll().length === 1 && document.querySelectorAll('#svg .tok').length === 22), 'open', 'the exported text did not open as the same play, kept under My plays');
  check(await watchingOwn(), 'open', 'an opened play did not arrive to be watched, with the editor put away');
  check(await mk(() => /Added to/.test(document.querySelector('#saveNote').textContent)), 'open', 'nothing by the play\'s name says which playbook the opened play went to');
  b = await board(); check(b.steps[1].moves.some(m => m.id === 'LW' && m.delay > 0), 'open', 'the opened play lost a move\'s timing');
  // (a play that came in as text was written elsewhere: the tip about asking for one stays away from it, in the editor too)
  await mk(() => localStorage.removeItem('filmroom.tip.claude')); await toEdit();
  check(await mk(() => window.__filmroomMaker.Maker.on) && !(await seen('#aiTip')), 'tip', 'the tip about asking Claude shows on a play that was opened from text');
  await mk(() => localStorage.setItem('filmroom.tip.claude', '1'));
  // the Undo for a removal is offered for ten seconds and then goes
  await page.waitForTimeout(Math.max(0, 10600 - (Date.now() - gone)));
  check(await mk(() => !document.querySelector('.undo-row')), 'my plays', 'the Undo for a removed play is still offered after ten seconds');

  // 10b. the playbook: a second play, the order changed, a remove that goes to the next play, the playbook renamed, a second playbook, the whole playbook exported, emptied and opened again from that text
  await mk(() => window.scrollTo(0, 0));
  await tapOn('#createBtn'); await btn('New soccer play'); await page.waitForTimeout(200);
  await type('#mkTitle', 'Second play');
  p = await spot('ST'); await drag(p, [p[0] + 30, p[1] + 20]); await page.waitForTimeout(600);
  await lib('mine'); await settle();
  check(await rows() === 'My winger cut|Second play', 'playbook', 'a new play did not go to the end of the playbook');
  await tapOn('#mineList [data-move="-1"]:not([disabled])');
  check(await rows() === 'Second play|My winger cut', 'playbook', 'Move up did not move the play up');
  // with another play in the playbook, removing the one on the board puts the next one up; Undo puts it back where it was
  await tapOn('#mineList .topic.on ~ .made-acts .topic-x'); await settle();
  check(await mk(() => { const W = window.__filmroomMaker, M = W.Maker; return W.madeAll().length === 1 && M.kept && M.it.title === 'My winger cut'; }), 'playbook', 'removing the play on the board did not put the next play of the playbook on it');
  // (what is changed while the Undo is still offered must not be lost when it is pressed: here, the one line of the play that came up)
  await toEdit();
  await type('#mkDesc', 'The striker drops, the winger cuts in. Twice.'); await page.waitForTimeout(600);
  await tapOn('#mineList .undo-row button'); await settle();
  check(await rows() === 'Second play|My winger cut' && await mk(() => window.__filmroomMaker.Maker.it.title === 'Second play'), 'playbook', 'Undo did not put the play back in its place and on the board');
  check(await mk(() => /Twice\.$/.test(window.__filmroomMaker.madeAll().find(m => m.title === 'My winger cut').desc)), 'playbook', 'Undo for a removed play threw away a change made to another play after the removal');
  await shot('11b-playbook'); await look('playbook');
  // the playbook's name: a double-click on it (or the Rename playbook button) turns it into a box, and Enter keeps what is typed
  if (!phone) { const n = page.locator('#mineList .bk.open .bk-name').first(); await reach(n); await n.dblclick(); } else await btn('Rename playbook');
  await page.waitForTimeout(80);
  check(await seen('#mineList .bk-edit'), 'playbook', 'the playbook\'s name did not turn into a box to type in');
  await type('#mineList .bk-edit', 'Saturday'); await page.locator('#mineList .bk-edit').press('Enter'); await settle();
  check(await mk(() => { const n = document.querySelector('#mineList .bk.open .bk-name'); return !!n && n.textContent === 'Saturday' && !document.querySelector('#mineList .bk-edit'); }), 'playbook', 'Enter did not keep the playbook\'s new name');
  // a second playbook: a name already taken is refused, the new one opens, and one playbook is open at a time
  await tapOn('#mineList .bk-new');
  await type('#ioBox input[type=text]', 'saturday'); await tapOn('#ioBox button[type=submit]');
  check(await mk(() => { const b = document.querySelector('#ioBox'), n = b.querySelector('.io-msg'); return !b.hidden && !!n && /already/.test(n.textContent); }), 'playbook', 'a second playbook with a name already taken was not refused');
  await type('#ioBox input[type=text]', 'Away days'); await tapOn('#ioBox button[type=submit]'); await settle();
  check(await mk(() => { const bk = [...document.querySelectorAll('#mineList .bk')], open = bk.filter(x => x.classList.contains('open')); return bk.length === 2 && open.length === 1 && open[0].querySelector('.bk-name').textContent === 'Away days' && !open[0].querySelector('.topic'); }), 'playbook', 'a new playbook is not listed, open and empty, under the first');
  await shot('11b-two-playbooks'); await look('two playbooks');
  await tapOn('#mineList .bk:not(.open) .bk-head'); await settle();
  check(await mk(() => document.querySelectorAll('#mineList .bk.open').length === 1 && document.querySelector('#mineList .bk.open .bk-name').textContent === 'Saturday') && await rows() === 'Second play|My winger cut', 'playbook', 'a press on a closed playbook did not open it and close the other');
  await tapOn('#mineList .bk:not(.open) .bk-head'); await btn('Remove playbook'); await settle();
  check(await mk(() => document.querySelectorAll('#mineList .bk').length === 1 && document.querySelector('#mineList .bk.open .bk-name').textContent === 'Saturday' && window.__filmroomMaker.madeAll().length === 2), 'playbook', 'Remove playbook did not take the empty playbook away and leave the plays');
  await btn('Export playbook');
  const bookText = await page.inputValue('#ioBox textarea');
  { let bk = null; try { bk = JSON.parse(bookText); } catch (e) {}
    check(!!bk && bk.kind === 'filmroom-playbook' && bk.name === 'Saturday' && bk.plays.map(x => x.title).join('|') === 'Second play|My winger cut', 'playbook', 'Export playbook did not give one text with both plays'); }
  // Create a play, in the top bar: the two ways to make one, and the file format an AI assistant writes from
  await shut('back'); await tapOn('#createBtn');
  check(await mk(() => { const t = document.querySelector('#ioBox textarea').value; return /filmroom-play/.test(t) && /filmroom-playbook/.test(t) && /Coordinates/.test(t) && /"steps"/.test(t) && t.length > 2000; }), 'file format', 'the file format is not described');
  // the format is only ever pasted somewhere: it is copied, never saved as a file, and what to do with it is numbered
  check(await mk(() => { const b = [...document.querySelectorAll('#ioBox button')].map(x => x.textContent); return b.some(x => /^Copy/.test(x)) && !b.includes('Save a file') && document.querySelectorAll('#ioBox .io-steps li').length === 3 && b.some(x => /^New \w+ play$/.test(x)); }), 'create a play', 'Create a play should offer the file format with Copy alone under numbered steps, and a new play to draw');
  // every action on the page is a button: nothing that acts is underlined text
  check(await mk(() => ![...document.querySelectorAll('button')].some(b => b.offsetParent && /underline/.test(getComputedStyle(b).textDecorationLine))), 'buttons', 'an action is drawn as underlined text');
  await shot('11c-format'); await look('the file format');
  await shut('x');
  await mk(() => { localStorage.removeItem('filmroom.made'); localStorage.removeItem('filmroom.books'); });
  await lib('lessons'); await lib('mine');
  check(await mk(() => !document.querySelector('.topic-wrap.made')), 'playbook', 'the playbook did not empty');
  await tapOn('#openBtn');
  { const r = await reads('Sure, here you go:\n```json\n' + bookText + '\n```'); check(!r.off && /playbook/.test(r.say) && /Saturday/.test(r.say) && /2 plays/.test(r.say), 'playbook', 'a playbook\'s text is not said to read as a playbook, by its name and how many plays'); }
  await tapOn('#openGo'); await page.waitForTimeout(300); await settle();
  check(await mk(() => { const n = document.querySelector('#mineList .bk.open .bk-name'); return !!n && n.textContent === 'Saturday' && window.__filmroomMaker.madeAll().length === 2; }) && await rows() === 'Second play|My winger cut', 'playbook', 'the playbook did not open again from its text, in order, under its name');

  // 10c. My playbooks, in the top bar: a page of its own, and Back from it returns to the board as it was
  const onBoard = await mk(() => window.__filmroomMaker.Maker.it.id);
  await tapOn('#booksBtn'); await settle();
  check(await mk(() => window.__filmroom.state.screen === 'books' && !document.querySelector('#scrBooks').hidden && document.querySelector('#scrBoard').hidden && document.querySelector('#ioBox').hidden && /My playbooks/.test(document.querySelector('#crumbs').textContent)), 'my playbooks', 'My playbooks is not a page of its own, named in the top bar');
  check(await mk(() => { const s = document.querySelector('#booksPage .pb-sport[data-sport="soccer"]'), names = s ? [...s.querySelectorAll('.bk-name')].map(e => e.textContent) : []; return !!s && names.includes('Saturday') && s.querySelectorAll('.topic').length === 2 && !!s.querySelector('.topic .art svg'); }), 'my playbooks', 'the page does not show the soccer playbook with its two plays and their pictures');
  await shot('11d-my-playbooks'); await look('my playbooks');
  await tapOn('#backBtn'); await settle();
  check(await page.evaluate(id => { const M = window.__filmroomMaker.Maker; return window.__filmroom.state.screen === 'board' && window.__filmroom.state.sport === 'soccer' && !!M.it && M.it.id === id && document.querySelectorAll('#svg .tok').length === 22; }, onBoard), 'my playbooks', 'Back from My playbooks did not return to the board with its play');
  // a play picked on the page goes onto its board
  await tapOn('#booksBtn'); await settle();
  await tapOn('#booksPage .topic'); await settle();
  check(await mk(() => { const M = window.__filmroomMaker.Maker; return window.__filmroom.state.screen === 'board' && M.kept && M.it.title === 'Second play'; }), 'my playbooks', 'a play picked on the My playbooks page did not open on its board');

  // 11. up to the hub; from there My playbooks goes back to the hub
  await mk(() => window.scrollTo(0, 0));
  await tapOn('#backBtn'); await settle();
  check(await mk(() => window.__filmroom.state.screen === 'books'), 'back', 'Back from a play picked on the My playbooks page did not go back to that page');
  await tapOn('#backBtn'); await settle();
  check(await mk(() => window.__filmroom.state.screen === 'home'), 'back', 'Back from the My playbooks page did not go to the hub');
  await tapOn('#booksBtn'); await settle(); await tapOn('#backBtn');
  check(await mk(() => window.__filmroom.state.screen === 'home'), 'back', 'Back from My playbooks, opened on the hub, did not go to the hub');

  // 12. a preset only plays until it is saved to the playbook; the copy is the viewer's to change, and every change to it is kept
  await tapOn('[data-sport="basketball"]'); await settle();
  const pick = n => page.evaluate(n => { const F = window.__filmroom; const t = Object.values(F.CONTENT.basketball.topics).flat().filter(x => x.lesson && x.lesson.board && x.lesson.board.visual !== 'body' && (x.lesson.board.steps || []).length > 1)[n]; F.loadLesson(t); return t.title; }, n);
  const title = await pick(0);
  await page.waitForTimeout(200); await settle();
  const before = await mk(() => window.__filmroom.visual().captions);
  b = await board();
  check(await watching(), 'preset', 'a preset drawn from above did not arrive as a play that only plays, with Save to my playbook');
  check(b.steps.length === before.length && b.steps[0].caption === before[0], 'preset', 'the play on the board does not hold the preset\'s steps');
  await mk(() => window.scrollTo(0, 0)); await tapOn('#keepBtn'); await settle();
  check(await watchingOwn() && await page.evaluate(t => window.__filmroomMaker.Maker.it.title === t, title), 'preset', 'Save to my playbook did not reopen the preset as a play of the viewer\'s own, to be watched until Edit is pressed');
  check((await made()).filter(m => m.sport === 'basketball' && m.title === title).length === 1, 'preset', 'Save to my playbook did not keep a copy under My plays');
  check(await mk(() => /My playbook/.test(document.querySelector('#saveNote').textContent) && !document.querySelector('#paneMine').hidden && !!document.querySelector('#mineList .topic.on')), 'preset', 'nothing by the play\'s name says which playbook it was saved to, or the list does not show it there');
  await toEdit();
  check(await mk(() => window.__filmroomMaker.Maker.on && !!document.querySelector('#editBar').offsetParent), 'preset', 'Edit did not bring the editor out on the saved copy');
  await tapOn('#tlGrid .tl-clip[data-step="1"]');
  const mover = b.steps[0].moves[0].id, end = (bd, id) => { const m = bd.steps[0].moves.find(x => x.id === id); return m ? m.path[m.path.length - 1] : [NaN, NaN]; }, far = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
  p = await spot(mover); await drag(p, [p[0] + 24, p[1] + 18]);
  check(await mk(() => /^Step 1/.test(document.querySelector('#mkHint').textContent)), 'guide', 'the line over the board does not name the step being edited');
  await page.waitForTimeout(600);
  const mine = end(await board(), mover);
  check(far(mine, end(b, mover)) > 0.3, 'preset', 'a drag did not change the saved copy');
  check(far(await page.evaluate(([t, id]) => { const m = window.__filmroomMaker.madeAll().find(x => x.sport === 'basketball' && x.title === t), mv = m && m.board.steps[0].moves.find(x => x.id === id); return mv ? mv.path[mv.path.length - 1] : [NaN, NaN]; }, [title, mover]), mine) < 0.05 && await mk(() => /saved/i.test(document.querySelector('#mkSaved').textContent)), 'preset', 'a change to the saved copy was not kept as it was made, or nothing says it is');
  await shot('12-preset-saved-changed'); await look('preset, saved and changed');
  // the preset itself stays as it was, and still only plays
  await pick(0); await page.waitForTimeout(200); await settle();
  check(await watching() && far(end(await board(), mover), end(b, mover)) < 0.05, 'preset', 'saving and changing a copy changed the preset itself, or left it open to change');
  // going away and coming back: the copy is as it was left
  await mk(() => window.scrollTo(0, 0)); await tapOn('#backBtn');
  await tapOn('[data-sport="basketball"]'); await settle();
  await lib('mine'); await settle();
  await tapOn('.topic-wrap.made .topic'); await settle();
  check(await page.evaluate(t => { const M = window.__filmroomMaker.Maker; return M.kept && M.it.title === t; }, title) && far(end(await board(), mover), mine) < 0.05, 'preset', 'the changed copy was not as it was left after going to the hub and coming back');
  // a second preset saved lands in the same playbook, after the first
  const title2 = await pick(1);
  await page.waitForTimeout(200); await settle();
  await mk(() => window.scrollTo(0, 0)); await tapOn('#keepBtn'); await settle();
  check((await made()).filter(m => m.sport === 'basketball').map(m => m.title).join('|') === title + '|' + title2 && await rows() === title + '|' + title2, 'preset', 'a second preset saved did not land in the playbook after the first');
  await mk(() => window.scrollTo(0, 0)); await tapOn('#backBtn');

  // 13. every sport the board can rearrange: a new play, one step, one move, play it
  const sports = await mk(() => Object.keys(window.__filmroom.CONTENT).filter(k => window.__filmroomMaker.canMake(k)));
  for (const sport of sports) {
    await tapOn(`[data-sport="${sport}"]`); await settle();
    await tapOn('#createBtn');
    await tapOn('#ioBox button:text-matches("^New .+ play$")');
    check(await page.evaluate(k => { const W = window.__filmroomMaker, M = W.Maker; return M.on && M.kept && M.it.sport === k && W.madeAll().some(m => m.id === M.it.id); }, sport), `${sport}`, 'Create a play did not start a new play of this sport, kept at once');
    b = await board(); check(b.players.length > 0, `${sport}`, 'a new play starts with an empty board');
    await look(`${sport}, new play`);
    await tapOn('#tlGrid .tl-add');
    const id = b.players.find(q => q.team === 'a').id;
    p = await spot(id);
    const r = await mk(() => { const q = document.querySelector('#board').getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; });
    const to = [Math.min(Math.max(p[0] + (p[0] > (r[0] + r[2]) / 2 ? -45 : 45), r[0] + 12), r[2] - 12), Math.min(Math.max(p[1] + (p[1] > (r[1] + r[3]) / 2 ? -40 : 40), r[1] + 12), r[3] - 12)];
    await drag(p, to);
    b = await board(); check(b.steps[0] && b.steps[0].moves.some(m => m.id === id), `${sport}`, `dragging ${id} in a step did not draw a move`);
    check(await mk(() => document.querySelectorAll('#tlGrid .tl-move').length === 1), `${sport}`, 'the move has no bar on the timeline');
    await shot(`20-${sport}`); await look(`${sport}, step 1`);
    await mk(() => window.scrollTo(0, 0));
    await tapOn('#tlGrid .tl-start'); await tapOn('.pb .pp'); await page.waitForTimeout(350);
    check(await mk(() => document.querySelector('#board').classList.contains('mk-play')), `${sport}`, 'the new play did not run');
    await page.waitForTimeout(450);
    await lib('mine'); await settle();
    check(await mk(() => !!document.querySelector('.topic-wrap.made')), `${sport}`, 'the new play is not under My plays');
    await mk(() => window.scrollTo(0, 0)); await tapOn('#backBtn');
  }
  await ctx.close();
}
await browser.close();

// the same thing seen on many screens is one finding: show it once, with how often and where first
if (findings.length) {
  const groups = new Map();
  for (const f of findings) { const what = `[${f.where}] ${f.what}`, g = groups.get(what) || { n: 0, first: f.at }; g.n++; groups.set(what, g); }
  for (const [what, g] of groups) console.log(g.n > 1 ? `${what}  (${g.n}×, first at ${g.first})` : what.replace('] ', `] ${g.first}: `));
  console.log(`\n${groups.size} findings`); process.exit(1);
}
console.log('maker walk: nothing a viewer would trip on, on a desktop or a phone');
