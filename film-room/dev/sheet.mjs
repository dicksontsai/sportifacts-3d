// Contact sheets of the starter diagrams, to look at every one.
//   node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]
//   node film-room/dev/sheet.mjs <outdir> answer.board.json [more.board.json ...]
// One PNG per sport and list: a row per lesson, a tile for the start and for
// the end of each step, with the caption under it. PHONE=1 draws them at
// phone width. ROWS=n sets how many lessons go on one sheet (default 5).
// TILE=n sets the width of a tile. The second form draws boards written by
// dev/ask.mjs check, all on one sheet named answers.png.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildPage, loadContent } from '../build.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [outdir, ...wants] = process.argv.slice(2);
if (!outdir) { console.error('usage: node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]'); process.exit(1); }
mkdirSync(outdir, { recursive: true });
const phone = !!process.env.PHONE, perSheet = +(process.env.ROWS || 5);
const content = loadContent();
const pagePath = join(tmpdir(), `film-room-sheet-${process.pid}.html`);
writeFileSync(pagePath, buildPage());

export const mockClaude = () => {
  // a stand-in so the page starts; the sheets never ask Claude anything
  const sample = Object.assign(async (input, opts) => ({ text: '' }), { limits: async () => ({ images: true }) });
  window.claude = { use: async () => sample };
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(mockClaude);
await page.goto('file://' + pagePath);
await page.addStyleTag({ content: '[hidden]{display:none!important} .caption{display:none!important}' });
await page.waitForFunction(() => window.__filmroom);

const sheetPage = await browser.newPage({ viewport: { width: 1900, height: 1000 }, deviceScaleFactor: 1 });
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const tileW = +(process.env.TILE || (phone ? 220 : 300));

// one row: the board at its start and at the end of each step
async function tilesFor(sport, board, level) {
  // drawn at the level the lesson is listed at, so the lines are that level's
  await page.evaluate(([s, b, lv]) => window.__filmroom.preview(s, b, lv), [sport, board, level == null ? null : level]);
  const v = await page.evaluate(() => window.__filmroom.visual());
  const tiles = [];
  if (!v) return tiles;
  const times = [0, ...v.starts.map((s, i) => s + v.durs[i])];
  for (let i = 0; i < times.length; i++) {
    await page.evaluate(x => window.__filmroom.seek(x), times[i]);
    await page.waitForTimeout(60);
    const png = await page.locator('#board').screenshot();
    tiles.push({ png: png.toString('base64'), cap: i === 0 ? 'Start' : `${i}. ${v.captions[i - 1]} (${v.durs[i - 1]} s)` });
  }
  return tiles;
}
async function writeSheet(name, rows) {
  const html = `<body style="margin:0;padding:12px;font:13px/1.3 system-ui;background:#fff;color:#111">` + rows.map(r =>
    `<div style="margin-bottom:10px"><div style="font-weight:700;font-size:15px">${esc(r.head)}</div>` +
    `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start">` + r.tiles.map(x =>
      `<div style="width:${tileW}px"><img src="data:image/png;base64,${x.png}" style="width:${tileW}px;display:block;border:1px solid #999"><div>${esc(x.cap)}</div></div>`).join('') +
    `</div></div>`).join('') + `</body>`;
  await sheetPage.setContent(html);
  await sheetPage.screenshot({ path: join(outdir, name), fullPage: true });
}

const files = wants.filter(w => w.endsWith('.json'));
if (files.length) {
  const rows = [];
  for (const f of files) {
    const a = JSON.parse(readFileSync(f, 'utf8'));
    rows.push({ head: `${a.sport} · ${a.title}`, tiles: await tilesFor(a.sport, a.board) });
  }
  for (let k = 0; k < rows.length; k += perSheet) {
    const name = `answers-${String(k / perSheet + 1).padStart(2, '0')}${phone ? '-phone' : ''}.png`;
    await writeSheet(name, rows.slice(k, k + perSheet));
    console.log(name, files.slice(k, k + perSheet).length, 'answers');
  }
} else for (const sport of Object.keys(content)) {
  for (const [list, topics] of Object.entries(content[sport].topics)) {
    const picked = topics.filter(t => !wants.length || wants.some(w => {
      const [s, l, i] = w.split('/'); return s === sport && (!l || l === list) && (!i || i === t.id);
    })).filter(t => t.lesson && t.lesson.board);
    for (let k = 0; k < picked.length; k += perSheet) {
      const rows = [];
      for (const t of picked.slice(k, k + perSheet))
        rows.push({ t, head: `${sport}/${list}/${t.id} · ${t.title}${Array.isArray(t.levels) ? ' · levels ' + t.levels.join(',') : ''}`, tiles: await tilesFor(sport, t.lesson.board, Array.isArray(t.levels) ? t.levels[0] : null) });
      const name = `${sport}-${list}-${String(k / perSheet + 1).padStart(2, '0')}${phone ? '-phone' : ''}.png`;
      await writeSheet(name, rows);
      console.log(name, rows.map(r => r.t.id).join(' '));
    }
  }
}
if (errors.length) { console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n')); process.exitCode = 1; }
await browser.close();
