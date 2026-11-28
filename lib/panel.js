// The tabbed side panel content shared by every researched sim: a setup
// checklist, a positions list and a "detail" tab built from typed blocks.
// Sims supply plain data; this file turns it into DOM using the page's own
// classes (.check, .pos, .big, .launch, .odds, .pill), so every sim reads the
// same as the Golf Swing Lab.
//
// PANEL DATA (all parts optional)
//   {
//     setup: [{ k: 'Grip', v: 'Continental...', why: 'optional reason line' }],
//     positions: [{ t: 1.2, name: 'Trophy', note: '...', measures: [['Knee bend', '70°']], cam: 'right' }],
//     detail: { label: 'Contact', blocks: [ ...blocks ] },
//     sources: [{ cite: 'Author (year). Title. Journal vol(issue): pages.', url: 'https://...', used: 'what it was used for' }]
//   }
// Sources are numbered in the order given; refer to one from a note or a row as [2].
// Add `assumptions: '...'` (one sentence) to say plainly which numbers are modelled or measured from the figure rather than sourced.
// `cam` is a camera preset name ('best' if the sim defines one, 'side', 'right', 'front', 'behind', 'overhead')
// or a close-up { pos: [x, y, z], target: [x, y, z] }.
//
// BLOCKS
//   { type: 'pills', items: [{ text: 'In', tone: 'good' | 'warn' | 'bad' }] }
//   { type: 'big',   items: [['200', 'km/h off the strings'], ...] }          headline numbers, four to a row (up to 8)
//   { type: 'grid',  items: [['Launch', '6.1° down'], ...] }                  compact name/value grid
//   { type: 'rows',  title: 'Hands', items: [{ k, v, why, t, cam }] }         checklist; a row with t (and cam) is a button that freezes that moment
//   { type: 'bars',  title: 'Margin', items: [['Clears the net', '16 cm', 40]] }   third value: bar fill 0-100, optional
//   { type: 'figure', svg: '<svg ...>', caption: '...' }                      a drawn illustration; svg comes from the sim's own source file
//   { type: 'note',  text: '...' }
//
// renderBlocks(body, blocks, { seek(t, cam) }) appends them to `body`.

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const CSS = `
.pfig{margin:0;display:grid;gap:6px}
.pfig svg{width:100%;height:auto;max-height:260px;border-radius:10px;background:var(--panel2);display:block}
.pfig figcaption{font-size:14px;color:var(--muted)}
.check li.seek{cursor:pointer}
.check li.seek:hover{background:var(--panel2)}
.check li.seek b::after{content:" ▸";color:var(--click)}
.seekbtn{all:unset;cursor:pointer}
.seekbtn:focus-visible{outline:3px solid var(--click);outline-offset:2px}
.check li .sub{display:block;font-size:13px;color:var(--muted);margin-top:2px}
.check li div{min-width:0;overflow-wrap:anywhere}
.blocks{display:flex;flex-direction:column;gap:14px}
.srcs{margin:0;padding-left:22px;display:grid;gap:8px;font-size:14px}
.srcs a{color:var(--click);overflow-wrap:anywhere}
.srcs .sub{display:block;font-size:13px;color:var(--muted);margin-top:2px}
@media (max-width:480px){#simPanel .tabs button{padding:8px 7px;font-size:14px;white-space:nowrap}}
`;
let styled = false;
function style() { if (styled) return; const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styled = true; }

/** A golf-style checklist. Rows: { k, v, why }. opts.adjust marks rows with a `why` as changed (golf's highlight); otherwise `why` is a quiet second line. */
export function renderRows(items, opts = {}) {
  style();
  const ul = el('ul', 'check');
  for (const it of items || []) {
    const seekable = opts.seek && typeof it.t === 'number';
    const li = el('li', [opts.adjust && it.why ? 'adj' : '', seekable ? 'seek' : ''].filter(Boolean).join(' '));
    li.append(el('b', null, it.k));
    const d = el('div', null, it.v);
    if (it.why) d.append(el('span', opts.adjust ? 'why' : 'sub', it.why));
    li.append(d);
    if (seekable) { // the row stays a list item; its label is the button (a tap anywhere on the row works too)
      const btn = el('button', 'seekbtn', it.k); btn.type = 'button'; btn.title = 'Freeze this moment'; btn.setAttribute('aria-label', `${it.k}: freeze this moment`);
      li.firstChild.textContent = ''; li.firstChild.append(btn); li.onclick = () => opts.seek(it.t, it.cam);
    }
    ul.append(li);
  }
  return ul;
}

/** A numbered source list: full citation, a link that opens in a new tab, and what the source was used for. */
export function renderSources(sources) {
  style();
  const wrap = el('div'); wrap.style.cssText = 'display:grid;gap:8px';
  wrap.append(el('h3', null, 'Sources'));
  const ol = el('ol', 'srcs');
  for (const s of sources || []) {
    const li = el('li'); li.append(document.createTextNode(s.cite + ' '));
    if (typeof s.url === 'string' && /^https:\/\//.test(s.url)) { const a = el('a', null, s.url.replace(/^https:\/\/(www\.)?/, '')); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); }
    if (s.used) li.append(el('span', 'sub', 'Used for: ' + s.used));
    ol.append(li);
  }
  wrap.append(ol);
  return wrap;
}

/** The positions list: one button per position, like the golf P1-P10 list. onOpen(index) opens it. */
export function renderPositions(positions, onOpen) {
  const ul = el('ul', 'pos');
  (positions || []).forEach((p, i) => {
    const li = el('li'), b = el('button'); b.type = 'button';
    b.append(el('span', 'pid', String(i + 1)), el('span', 'pn', p.name), el('span', 'muted', `${p.t.toFixed(2)}s`));
    b.onclick = () => onOpen(i); li.append(b); ul.append(li);
  });
  return ul;
}

export function renderBlocks(body, blocks, opts = {}) {
  style();
  const wrap = el('div', 'blocks');
  for (const b of blocks || []) {
    if (!b || !b.type) continue;
    if (b.title) wrap.append(el('h3', null, b.title));
    if (b.type === 'pills') {
      const row = el('div', 'btnrow'); for (const p of b.items || []) row.append(el('span', 'pill ' + (['good', 'warn', 'bad'].includes(p.tone) ? p.tone : 'good'), p.text)); wrap.append(row);
    } else if (b.type === 'big') {
      const big = el('div', 'big'); for (const [v, l] of (b.items || []).slice(0, 8)) { const d = el('div'); d.append(el('b', null, v), el('span', null, l)); big.append(d); } wrap.append(big);
    } else if (b.type === 'grid') {
      const g = el('div', 'launch'); for (const [k, v] of b.items || []) { const d = el('div'); d.append(el('span', null, k + ' '), document.createTextNode(v)); g.append(d); } wrap.append(g);
    } else if (b.type === 'rows') {
      wrap.append(renderRows(b.items, { seek: opts.seek }));
    } else if (b.type === 'bars') {
      const res = el('div', 'odds');
      for (const [label, v, pct] of b.items || []) { const r = el('div', 'oddrow'); r.append(el('span', null, label), el('b', null, v)); if (pct != null) { const bar = el('div', 'bar'), i = el('i'); i.style.width = Math.max(0, Math.min(100, pct)) + '%'; bar.append(i); r.append(bar); } res.append(r); }
      wrap.append(res);
    } else if (b.type === 'figure') {
      const f = el('figure', 'pfig'); f.innerHTML = b.svg || ''; // authored in the sim's source file, never user or model text
      if (b.caption) f.append(el('figcaption', null, b.caption)); wrap.append(f);
    } else if (b.type === 'note') {
      wrap.append(el('p', 'note', b.text));
    }
  }
  body.append(wrap);
  return wrap;
}

/** Plain-text version of a panel, so Ask Claude knows the same numbers the viewer sees. */
export function panelText(panel) {
  if (!panel) return '';
  const out = [];
  if (panel.setup && panel.setup.length) out.push('Setup checklist:\n' + panel.setup.map(r => `- ${r.k}: ${r.v}${r.why ? ' (' + r.why + ')' : ''}`).join('\n'));
  if (panel.positions && panel.positions.length) out.push('Positions:\n' + panel.positions.map((p, i) => `- ${i + 1}. ${p.name} at ${p.t.toFixed(2)} s${p.measures && p.measures.length ? ': ' + p.measures.map(m => m.join(' ')).join('; ') : ''}`).join('\n'));
  if (panel.detail) {
    const lines = [];
    for (const b of panel.detail.blocks || []) {
      if (b.title) lines.push(b.title + ':');
      if (b.type === 'pills') lines.push((b.items || []).map(p => p.text).join(', '));
      else if (b.type === 'big' || b.type === 'grid') lines.push(...(b.items || []).map(([a, c]) => b.type === 'big' ? `- ${c}: ${a}` : `- ${a}: ${c}`));
      else if (b.type === 'rows') lines.push(...(b.items || []).map(r => `- ${r.k}: ${r.v}${r.why ? ' (' + r.why + ')' : ''}`));
      else if (b.type === 'bars') lines.push(...(b.items || []).map(([l, v]) => `- ${l}: ${v}`));
      else if (b.type === 'figure' && b.caption) lines.push(b.caption);
      else if (b.type === 'note') lines.push(b.text);
    }
    out.push(`${panel.detail.label || 'Detail'} tab:\n` + lines.join('\n'));
  }
  if (panel.assumptions) out.push(panel.assumptions);
  if (panel.sources && panel.sources.length) out.push('Sources (numbered as cited in the panel):\n' + panel.sources.map((s, i) => `[${i + 1}] ${s.cite}${s.url ? ' ' + s.url : ''}${s.used ? ' Used for: ' + s.used : ''}`).join('\n'));
  return out.join('\n');
}
