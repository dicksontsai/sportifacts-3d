// Contact sheets of the starter diagrams, to look at every one.
//   node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]
// One PNG per sport and list: a row per lesson, a tile for the start and for
// the end of each step, with the caption under it. PHONE=1 draws them at
// phone width. ROWS=n sets how many lessons go on one sheet (default 5).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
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
const tileW = phone ? 220 : 300;

for (const sport of Object.keys(content)) {
  for (const [list, topics] of Object.entries(content[sport].topics)) {
    const picked = topics.filter(t => !wants.length || wants.some(w => {
      const [s, l, i] = w.split('/'); return s === sport && (!l || l === list) && (!i || i === t.id);
    })).filter(t => t.lesson && t.lesson.board);
    for (let k = 0; k < picked.length; k += perSheet) {
      const rows = [];
      for (const t of picked.slice(k, k + perSheet)) {
        await page.evaluate(([s, b]) => window.__filmroom.preview(s, b), [sport, t.lesson.board]);
        const v = await page.evaluate(() => window.__filmroom.visual());
        const tiles = [];
        if (!v) { rows.push({ t, tiles }); continue; }
        const times = [0, ...v.starts.map((s, i) => s + v.durs[i])];
        for (let i = 0; i < times.length; i++) {
          await page.evaluate(x => window.__filmroom.seek(x), times[i]);
          await page.waitForTimeout(60);
          const png = await page.locator('#board').screenshot();
          tiles.push({ png: png.toString('base64'), cap: i === 0 ? 'Start' : `${i}. ${v.captions[i - 1]}` });
        }
        rows.push({ t, tiles });
      }
      const html = `<body style="margin:0;padding:12px;font:13px/1.3 system-ui;background:#fff;color:#111">` + rows.map(r =>
        `<div style="margin-bottom:10px"><div style="font-weight:700;font-size:15px">${esc(sport)}/${esc(list)}/${esc(r.t.id)} · ${esc(r.t.title)}${Array.isArray(r.t.levels) ? ' · levels ' + r.t.levels.join(',') : ''}</div>` +
        `<div style="display:flex;gap:8px;align-items:flex-start">` + r.tiles.map(x =>
          `<div style="width:${tileW}px"><img src="data:image/png;base64,${x.png}" style="width:${tileW}px;display:block;border:1px solid #999"><div>${esc(x.cap)}</div></div>`).join('') +
        `</div></div>`).join('') + `</body>`;
      await sheetPage.setContent(html);
      const name = `${sport}-${list}-${String(k / perSheet + 1).padStart(2, '0')}${phone ? '-phone' : ''}.png`;
      await sheetPage.screenshot({ path: join(outdir, name), fullPage: true });
      console.log(name, rows.map(r => r.t.id).join(' '));
    }
  }
}
if (errors.length) { console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n')); process.exitCode = 1; }
await browser.close();
