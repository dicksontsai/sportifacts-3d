// A first-time viewer uses the board as a clipboard, on a desktop and on a phone.
//   NODE_PATH=$(npm root -g) node film-room/dev/maker-walk.mjs [outdir]
// From the hub: open soccer, start a new play, set a step by dragging a player,
// pass the ball, bend a run, add a label and a zone, undo, then work the
// timeline (stretch a step, change when a player sets off, move the pass,
// scrub), write the words, play it, find it again under My plays after a
// reload, export it, remove it and open it again from the exported text, and
// change a starter lesson and save the changed copy.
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
const browser = await chromium.launch();

// What a viewer would notice on the screen in front of them.
const lookAround = phone => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const name = el => (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' "' + (el.textContent || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px wide on a ${innerWidth} px screen)`);
  const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden);
  [document.querySelector('header.ribbon'), screen].filter(Boolean).forEach(root => root.querySelectorAll('button, a, h1, h2, h3, select, input, textarea, summary').forEach(el => {
    if (!vis(el) || el.matches('#libTabs button:not([aria-selected="true"])') || el.closest('.pb, .board')) return;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`off the side of the screen: ${name(el)}`);
    if (el.matches('button, h1, h2, h3') && !el.matches('.here.rename[title]') && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut off: ${name(el)}`);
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
  const btn = async text => { const el = page.locator('#ioBox button:visible, #scrBoard button:visible', { hasText: text }).first(); await reach(el); await el.click(); await page.waitForTimeout(50); };
  const type = async (sel, text) => { const el = page.locator(sel).first(); await reach(el); await el.fill(text); };
  const lib = tab => tapOn(`#libTabs [data-tab="${tab}"]`);
  const settle = () => page.waitForFunction(() => window.__filmroom.thumbsLeft() === 0 && !document.querySelector('.board.lent'));
  const tap = async p => { if (phone) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.mouse.click(p[0], p[1]); await page.waitForTimeout(60); };
  // the middle of something on the timeline, brought into view first
  const mid = async sel => { const el = page.locator(sel).first(); if (!(await el.count())) return null; await reach(el); return el.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
  const made = () => mk(() => window.__filmroomMaker.madeAll().map(m => ({ sport: m.sport, title: m.title })));

  // 1. from the hub to a sport's board, and a new play
  await tapOn('[data-sport="soccer"]');
  await settle();
  check(await mk(() => window.__filmroom.state.screen === 'board' && !!window.__filmroom.state.cur), 'board', 'picking a sport did not open its board with a play on it');
  await shot('01-board'); await look('board, first play');
  // a play is only watched until Edit is pressed: no tools, no tracks, nothing to save, and a drag moves nobody
  const quiet = () => mk(() => { const M = window.__filmroomMaker.Maker, vis = s => { const e = document.querySelector(s); return !!e && !!e.offsetParent; };
    return !M.on && !vis('#saveBtn') && !vis('#exportBtn') && !vis('#editBar') && !document.querySelector('#mkAdd button') && !document.querySelector('#tlGrid .tl-row.trk') && !document.querySelector('#tlGrid .tl-add') && !document.querySelector('#tlGrid .tl-grip')
      && [...document.querySelectorAll('#libTabs [data-tab]')].map(t => t.dataset.tab).join() === 'lessons,mine'; });
  check(await quiet(), 'watching', 'the editor is out before Edit was pressed');
  { await tapOn('#tlGrid .tl-start'); const b0 = JSON.stringify(await board()), id0 = JSON.parse(b0).players[0].id, q = await spot(id0);
    if (q) { await drag(q, [q[0] + 40, q[1] + 30]); check(JSON.stringify(await board()) === b0, 'watching', 'a drag changed the play before Edit was pressed'); } }
  await mk(() => window.scrollTo(0, 0));
  await tapOn('#editBtn');
  // the tip about asking Claude: there with the editor, it opens the text to paste, and it stays away once put away
  check(await mk(() => { const t = document.querySelector('#aiTip'); return !!t.offsetParent && /Claude/.test(t.textContent); }), 'tip', 'no tip about asking Claude when the editor opens');
  await tapOn('#aiTipHow');
  check(await mk(() => { const b = document.querySelector('#ioBox'), t = b.querySelector('textarea'); return !b.hidden && t && /What I want changed/.test(t.value) && /"kind":"filmroom-play"/.test(t.value) && /Coordinates/.test(t.value); }), 'tip', 'Show me how does not give the play and its file format to paste');
  await shot('01b-ask-claude'); await look('asking Claude');
  await btn('Close');
  await tapOn('#aiTipNo');
  check(await mk(() => !document.querySelector('#aiTip').offsetParent && !!localStorage.getItem('filmroom.tip.claude')), 'tip', 'Not now did not put the tip away');
  await mk(() => window.scrollTo(0, 0));
  check(await mk(() => { const M = window.__filmroomMaker.Maker, bar = document.querySelector('#editBar'); return M.on && bar.offsetParent && /drag/i.test(bar.textContent) && document.querySelectorAll('#mkAdd button').length >= 3 && document.querySelectorAll('#libTabs [data-tab]').length === 3 && document.querySelector('#editBtn').textContent === 'Done'; }), 'edit', 'Edit did not bring out the tools, the tabs and the line that says what a drag does');
  await shot('01b-editing'); await look('editing, first play');
  await tapOn('#editBtn');
  check(await quiet(), 'watching', 'Done did not put the editor away');
  await tapOn('#editBtn');
  await lib('mine');
  await shot('02-my-plays-empty'); await look('my plays, empty');
  await btn('New play');
  check(await mk(() => window.__filmroomMaker.Maker.on && window.__filmroomMaker.Maker.kept), 'new play', 'New play did not put a play of the viewer\'s own on the board');
  check((await board()).players.length === 22, 'new play', 'a new soccer play should start with both line-ups');
  check(await mk(() => !document.querySelector('#backBtn').hidden && !document.querySelector('#paneLineups').hidden && document.querySelectorAll('#mkSetupBody .mk-chip').length > 4), 'new play', 'a new play does not open on the line-ups');
  // nothing is drawn yet, so the tip (when it is still out) offers to create the play, and its text asks for one
  check(await mk(() => /create the play/.test(document.querySelector('#aiTipSay').textContent)), 'tip', 'on a new play the tip should offer to create the play');
  await mk(() => document.querySelector('#aiTipHow').click());
  check(await mk(() => { const b = document.querySelector('#ioBox'), t = b.querySelector('textarea'); return /^Create/.test(b.querySelector('h2').textContent) && /The play I want/.test(t.value) && !/What I want changed/.test(t.value) && ![...b.querySelectorAll('button')].some(x => x.textContent === 'Save a file'); }), 'tip', 'on a new play Show me how should ask Claude to create the play, as text to copy');
  await btn('Close');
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

  // 5b. a new person: a name, the letters on their dot, a side and a job; a viewer who taps them reads the name and the job
  await mk(() => window.scrollTo(0, 0));
  await btn('Add player');
  await type('#mkSel [data-k="name"]', 'Side judge'); await page.waitForTimeout(60);
  await page.locator('#mkSel .mk-chips .mk-chip').nth(2).click(); await page.waitForTimeout(60);
  await type('#mkSel [data-k="job"]', 'Watches the far touchline'); await page.waitForTimeout(60);
  b = await board();
  { const sj = b.players.find(q => q.name === 'Side judge');
    check(!!sj && sj.label === 'SJ' && sj.team === 'ref' && sj.job === 'Watches the far touchline', 'people', 'a new person did not take a name, letters for the dot, a side and a job');
    check(await mk(() => [...document.querySelectorAll('#svg .tok text.tag')].some(t => t.textContent === 'Side judge')), 'people', 'the name is not written under the dot');
    await mk(() => window.scrollTo(0, 0)); await tapOn('#editBtn');
    if (sj) { const q = await page.evaluate(id => window.__filmroomMaker.spot(id), sj.id); await mk(() => window.__filmroom.seek(0)); await page.waitForTimeout(80); const q0 = await page.evaluate(id => window.__filmroomMaker.spot(id), sj.id); await tap(q0 || q);
      check(await mk(() => { const pop = document.querySelector('#pop'); return !pop.hidden && /Side judge/.test(pop.textContent) && /Watches the far touchline/.test(pop.textContent); }), 'people', 'a viewer who taps the new person does not see their name and job'); }
    await mk(() => window.scrollTo(0, 0)); await tapOn('#editBtn');
    if (sj) { const q = await spot(sj.id); await tap(q); await btn('Remove this player'); b = await board(); check(b.players.length === 22, 'people', 'Remove this player did not remove the new person'); } }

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
  check(await mk(() => window.__filmroomMaker.Maker.step === 0), 'timeline', 'Start did not go back to the picture before anything moves');
  await shot('06-timeline'); await look('timeline');

  // 7. the name over the board and the words under the timeline, written where they are read
  check(await mk(() => { const n = document.querySelector('#mkTitle'), f = document.querySelector('#wordsForm'); return n.offsetParent && f.offsetParent && !document.querySelector('#playTitle').offsetParent; }), 'words', 'with the editor out the name and the words cannot be typed in place');
  await type('#mkTitle', 'My winger cut');
  await type('#mkDesc', 'The striker drops, the winger cuts in.');
  await type('#mkText', 'The **striker** [[ST]] drops off and [[LW]] cuts inside.');
  await shot('07-words-form'); await look('words, writing');
  await page.evaluate(() => scrollTo(0, 0)); await tapOn('#editBtn');
  check(await mk(() => { const h = document.querySelector('#playTitle'), a = document.querySelector('#about'), tl = document.querySelector('#tl'); return h.offsetParent && h.textContent === 'My winger cut' && !document.querySelector('#mkTitle').offsetParent && a.querySelector('.lead').textContent === 'The striker drops, the winger cuts in.' && a.querySelectorAll('.ptag').length === 2 && h.getBoundingClientRect().bottom <= document.querySelector('.film').getBoundingClientRect().top + 1 && a.getBoundingClientRect().top >= tl.getBoundingClientRect().bottom - 1; }), 'words', 'watching, the name is not over the board with the line and two player tags under the timeline');
  check(await mk(() => !document.querySelector('#libTabs [data-tab="words"]')), 'words', 'there is still a Words tab');
  await shot('08-words'); await look('words');
  await page.evaluate(() => scrollTo(0, 0)); await tapOn('#editBtn');

  // 8. play it: the handles step aside, and the first touch afterwards goes back to editing
  await mk(() => window.scrollTo(0, 0));
  await tapOn('.pb .pp'); await page.waitForTimeout(500);
  check(await mk(() => document.querySelector('#board').classList.contains('mk-play') && parseFloat(document.querySelector('#tlGrid .tl-ph').style.left) > 0), 'playing', 'the play did not run with the handles out of the way');
  await tapOn('.pb .pp');
  p = await spot('RW'); await tap(p);
  check(await mk(() => !document.querySelector('#board').classList.contains('mk-off') && !document.querySelector('#board').classList.contains('mk-play')), 'playing', 'a touch after playing did not go back to editing');

  // 9. it is under My plays, and still there after a reload
  await page.waitForTimeout(500);
  await lib('mine'); await settle();
  check(await mk(() => { const r = document.querySelector('.topic-wrap.made'); return r && r.querySelector('b').textContent === 'My winger cut' && !!r.querySelector('.art svg') && r.querySelector('.topic').classList.contains('on'); }), 'my plays', 'the play is not in the list with its picture, marked as the one on the board');
  await shot('09-my-plays'); await look('my plays');
  await load();
  await tapOn('[data-sport="soccer"]'); await settle();
  await lib('mine'); await settle();
  check(await mk(() => !!document.querySelector('.topic-wrap.made')), 'my plays', 'the play was gone after a reload');
  await tapOn('.topic-wrap.made .topic');
  check(await mk(() => !window.__filmroomMaker.Maker.on), 'my plays', 'a saved play opened with the editor out before Edit was pressed');
  await mk(() => window.scrollTo(0, 0)); await tapOn('#editBtn');
  b = await board(); check(b.steps.length === 2 && b.notes.length === 1 && await mk(() => window.__filmroomMaker.Maker.kept), 'my plays', 'opening a saved play did not bring it back as it was');

  // 10. export it, remove it, open it again from the exported text
  await mk(() => window.scrollTo(0, 0));
  await tapOn('#exportBtn');
  const code = await page.inputValue('#ioBox textarea');
  check(/"kind":"filmroom-play"/.test(code), 'export', 'no text of the play to copy');
  if (!phone) { await btn('Save a file'); await page.waitForTimeout(100); check(await mk(() => window.__saved && /\.json$/.test(window.__saved.filename) && window.__saved.data.includes('filmroom-play')), 'export', 'Save a file did not hand the host a .json file of the play'); }
  else check(await mk(() => ![...document.querySelectorAll('#ioBox button')].some(x => x.textContent === 'Save a file')), 'export', 'Save a file is offered where the host cannot save one');
  await shot('10-export'); await look('export');
  await btn('Close');
  await lib('mine');
  await tapOn('.topic-wrap.made .topic-x'); await tapOn('.topic-wrap.made .topic-x');
  check(await mk(() => !document.querySelector('.topic-wrap.made') && window.__filmroomMaker.madeAll().length === 0), 'my plays', 'Remove did not remove the play');
  await btn('Open a play');
  await type('#ioBox textarea', 'not a play'); await btn('Open it');
  check(await mk(() => { const n = document.querySelector('#ioBox .io-msg'); return n && n.textContent.length > 0; }), 'open', 'text that is not a play was taken without a word');
  await shot('11-open'); await look('open a play');
  await type('#ioBox textarea', 'Here it is: ' + code); await btn('Open it');
  await page.waitForTimeout(200);
  check(await mk(() => window.__filmroomMaker.Maker.on && window.__filmroomMaker.Maker.it.title === 'My winger cut' && window.__filmroomMaker.madeAll().length === 1 && document.querySelectorAll('#svg .tok').length === 22), 'open', 'the exported text did not open as the same play, kept under My plays');
  b = await board(); check(b.steps[1].moves.some(m => m.id === 'LW' && m.delay > 0), 'open', 'the opened play lost a move\'s timing');

  // 10b. the playbook: a second play, the order changed, the whole playbook exported, emptied and opened again from that text
  await mk(() => window.scrollTo(0, 0));
  await lib('mine'); await btn('New play'); await page.waitForTimeout(200);
  p = await spot('ST'); await drag(p, [p[0] + 30, p[1] + 20]); await page.waitForTimeout(600);
  await mk(() => window.scrollTo(0, 0)); await tapOn('#saveBtn');
  if (await mk(() => !document.querySelector('#ioBox').hidden)) { await type('#ioBox input[type=text]', 'Second play'); await tapOn('#ioBox button[type=submit]'); }
  await lib('mine'); await settle();
  check(await mk(() => [...document.querySelectorAll('#mineList .topic b')].map(x => x.textContent).join('|') === 'My winger cut|Second play'), 'playbook', 'a new play did not go to the end of the playbook');
  await tapOn('#mineList [data-move="-1"]:not([disabled])');
  check(await mk(() => [...document.querySelectorAll('#mineList .topic b')].map(x => x.textContent).join('|') === 'Second play|My winger cut'), 'playbook', 'the up arrow did not move the play up');
  await shot('11b-playbook'); await look('playbook');
  await btn('Rename'); await type('#ioBox input[type=text]', 'Saturday'); await tapOn('#ioBox button[type=submit]');
  check(await mk(() => document.querySelector('#bookPick').selectedOptions[0].textContent === 'Saturday'), 'playbook', 'Rename did not rename the playbook');
  await btn('Export playbook');
  const bookText = await page.inputValue('#ioBox textarea');
  { let bk = null; try { bk = JSON.parse(bookText); } catch (e) {}
    check(!!bk && bk.kind === 'filmroom-playbook' && bk.name === 'Saturday' && bk.plays.map(x => x.title).join('|') === 'Second play|My winger cut', 'playbook', 'Export playbook did not give one text with both plays'); }
  // Create a play, in the ribbon: the two ways to make one, and the file format an AI assistant writes from
  await btn('Close'); await tapOn('#createBtn');
  check(await mk(() => { const t = document.querySelector('#ioBox textarea').value; return /filmroom-play/.test(t) && /filmroom-playbook/.test(t) && /Coordinates/.test(t) && /"steps"/.test(t) && t.length > 2000; }), 'file format', 'the file format is not described');
  // the format is only ever pasted somewhere: it is copied, never saved as a file, and what to do with it is numbered
  check(await mk(() => { const b = [...document.querySelectorAll('#ioBox button')].map(x => x.textContent); return b.includes('Copy') && !b.includes('Save a file') && document.querySelectorAll('#ioBox .io-steps li').length === 3 && b.some(x => /^New \w+ play$/.test(x)); }), 'create a play', 'Create a play should offer a new play to draw, and the file format with Copy alone under numbered steps');
  // every action on the page is a button: nothing that acts is underlined text
  check(await mk(() => ![...document.querySelectorAll('button')].some(b => b.offsetParent && /underline/.test(getComputedStyle(b).textDecorationLine))), 'buttons', 'an action is drawn as underlined text');
  await shot('11c-format'); await look('the file format');
  await btn('Close');
  await mk(() => { localStorage.removeItem('filmroom.made'); localStorage.removeItem('filmroom.books'); });
  await lib('lessons'); await lib('mine');
  check(await mk(() => !document.querySelector('.topic-wrap.made')), 'playbook', 'the playbook did not empty');
  await btn('Open a play'); await type('#ioBox textarea', 'Sure, here you go:\n```json\n' + bookText + '\n```'); await btn('Open it'); await page.waitForTimeout(300);
  check(await mk(() => document.querySelector('#bookPick').selectedOptions[0].textContent === 'Saturday' && [...document.querySelectorAll('#mineList .topic b')].map(x => x.textContent).join('|') === 'Second play|My winger cut' && window.__filmroomMaker.madeAll().length === 2), 'playbook', 'the playbook did not open again from its text, in order, under its name');

  // 11. up to the hub
  await tapOn('#backBtn');
  check(await mk(() => window.__filmroom.state.screen === 'home'), 'back', 'Back from the board did not go to the hub');

  // 12. a starter lesson can be changed at once, and is only kept when the viewer saves it
  await tapOn('[data-sport="basketball"]'); await settle();
  await mk(() => { const F = window.__filmroom; const t = Object.values(F.CONTENT.basketball.topics).flat().find(x => x.lesson && x.lesson.board && x.lesson.board.visual !== 'body' && (x.lesson.board.steps || []).length > 1); F.loadLesson(t); });
  await page.waitForTimeout(200);
  const before = await mk(() => window.__filmroom.visual().captions);
  b = await board();
  check(await mk(() => !!window.__filmroomMaker.Maker.it && !window.__filmroomMaker.Maker.on && !window.__filmroomMaker.Maker.kept), 'starter lesson', 'a starter lesson drawn from above did not arrive as a copy that can be changed once Edit is pressed');
  await mk(() => window.scrollTo(0, 0)); await tapOn('#editBtn');
  check(await mk(() => window.__filmroomMaker.Maker.on), 'starter lesson', 'Edit did not open the starter lesson for changes');
  check(b.steps.length === before.length && b.steps[0].caption === before[0], 'starter lesson', 'the copy does not hold the lesson\'s steps');
  await tapOn('#tlGrid .tl-clip[data-step="1"]');
  const mover = b.steps[0].moves[0].id;
  p = await spot(mover); await drag(p, [p[0] + 24, p[1] + 18]);
  check((await made()).every(m => m.sport !== 'basketball'), 'starter lesson', 'a changed lesson was saved before the viewer asked');
  check(await mk(() => /Save/.test(document.querySelector('#mkSaved').textContent)), 'starter lesson', 'nothing says a changed lesson has to be saved to be kept');
  check(await mk(() => /^Step 1/.test(document.querySelector('#mkHint').textContent)), 'guide', 'the line over the board does not name the step being edited');
  // Done puts the editor away and keeps the changed play on the board, still not saved
  await mk(() => window.scrollTo(0, 0)); await tapOn('#editBtn');
  { const b2 = await board(); check(JSON.stringify(b2.steps[0].moves) !== JSON.stringify(b.steps[0].moves) && await mk(() => !window.__filmroomMaker.Maker.on && /not saved/.test(document.querySelector('#mkSaved').textContent)), 'starter lesson', 'Done lost the change, or did not say it is not saved'); }
  await tapOn('#editBtn');
  await shot('12-starter-changed'); await look('starter lesson, changed');
  await mk(() => window.scrollTo(0, 0));
  // Save asks what to call it the first time, then says it is saved where the eye is
  await tapOn('#saveBtn');
  check(await mk(() => { const i = document.querySelector('#ioBox input[type=text]'); return !!i && /my version/.test(i.value); }), 'starter lesson', 'Save did not ask for a name');
  await tapOn('#ioBox button[type=submit]');
  check((await made()).some(m => m.sport === 'basketball' && /my version/.test(m.title)), 'starter lesson', 'Save did not keep the changed lesson under My plays');
  check(await mk(() => document.querySelector('#saveBtn').textContent === 'Saved' && !document.querySelector('#paneMine').hidden), 'starter lesson', 'nothing by the Save button says it was saved');
  // a changed lesson that is left without saving can still be kept
  await mk(() => { const F = window.__filmroom; const t = Object.values(F.CONTENT.basketball.topics).flat().filter(x => x.lesson && x.lesson.board && x.lesson.board.visual !== 'body' && (x.lesson.board.steps || []).length > 1)[1]; F.loadLesson(t); });
  await page.waitForTimeout(200);
  await tapOn('#tlGrid .tl-clip[data-step="1"]');
  b = await board(); { const id = b.steps[0].moves[0].id, q = await spot(id); await drag(q, [q[0] + 22, q[1] + 16]); }
  await mk(() => { const F = window.__filmroom; const t = Object.values(F.CONTENT.basketball.topics).flat().filter(x => x.lesson && x.lesson.board && x.lesson.board.visual !== 'body')[3]; F.loadLesson(t); });
  await page.waitForTimeout(200);
  check(await mk(() => { const bar = document.querySelector('#lostBar'); return !bar.hidden && /not saved/.test(bar.textContent); }), 'starter lesson', 'leaving a changed lesson without saving says nothing');
  await btn('Keep them in my playbook');
  check((await made()).filter(m => m.sport === 'basketball').length === 2 && await mk(() => document.querySelector('#lostBar').hidden), 'starter lesson', 'Keep them under My plays did not keep the changed lesson');
  await tapOn('#backBtn');

  // 13. every sport the board can rearrange: a new play, one step, one move, play it
  const sports = await mk(() => Object.keys(window.__filmroom.CONTENT).filter(k => window.__filmroomMaker.canMake(k)));
  for (const sport of sports) {
    await tapOn(`[data-sport="${sport}"]`); await settle();
    await tapOn('#editBtn');
    await lib('mine');
    await btn('New play');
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
    await tapOn('#backBtn');
  }
  await ctx.close();
}
await browser.close();

if (findings.length) { for (const f of findings) console.log(`[${f.where}] ${f.at}: ${f.what}`); console.log(`\n${findings.length} findings`); process.exit(1); }
console.log('maker walk: nothing a viewer would trip on, on a desktop or a phone');
