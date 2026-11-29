// Shared playback bar. Same controls as The Broadcast Booth: round play/pause
// button, a scrubbable timeline with key moments marked, and a time label,
// plus slow-motion speed chips. Every immersive in the project uses this.
//
//   const bar = new PlaybackBar(container, clock, {speeds, format})
//   bar.setMarks([{t, label, short, kind, key}])   short = a deliberate short form (golf's P2 ... P9); leave it out and the
//   bar shows the whole label. The bar never cuts a name itself: on the timeline a name that has no room is left off
//   (its tick stays), and the readout beside the scrubber puts the name on its own line so a long one fits. key = true
//   marks the moments that must keep their name (the hit, the release).
//
// Keyboard (when focus is not in a text field): Space or P = play/pause,
// Left/Right = step 1/30 s, Shift+Left/Right = previous/next key moment,
// 1-4 = speed chips.

const CSS = `
.pb{display:flex;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 12px;flex-wrap:wrap}
.pb .pp{width:40px;height:40px;border-radius:50%;border:0;background:var(--ink);color:var(--bg);display:grid;place-items:center;flex:none;cursor:pointer}
.pb .pp svg{width:18px;height:18px;fill:currentColor}
.pb .pp:focus-visible,.pb input:focus-visible,.pb .spd button:focus-visible{outline:3px solid var(--click);outline-offset:2px}
.pb .track{position:relative;flex:1 1 300px;min-width:0;height:56px;display:flex;align-items:center}
.pb .track input{width:100%;height:24px;margin:12px 0 0;accent-color:var(--click);position:relative;z-index:1;background:transparent;cursor:pointer}
.pb .marks{position:absolute;inset:0}
.pb .marks i{position:absolute;top:16px;width:3px;height:9px;border-radius:2px;transform:translateX(-1px);background:var(--mark,var(--click));pointer-events:none}
.pb .marks i.minor{background:var(--muted);height:7px;top:18px}
.pb .marks b{position:absolute;bottom:0;transform:translateX(-50%);font:600 10px/1 var(--f-body,system-ui);color:var(--muted);white-space:nowrap;cursor:pointer;padding:2px 3px;letter-spacing:.02em}
.pb .marks b.off{visibility:hidden;pointer-events:none}
.pb .marks b.r1{bottom:auto;top:0}
.pb .marks b:hover{color:var(--ink)}
.pb .marks b.on{color:var(--ink)}
/* the readout: the moment's name over the time, in a fixed width so a changing name never resizes the scrubber mid-drag */
.pb .tl{font-variant-numeric:tabular-nums;font-weight:700;font-size:13px;line-height:1.2;color:var(--muted);width:132px;flex:none;text-align:right;display:flex;flex-direction:column;justify-content:center;align-items:flex-end}
.pb .tl .nm{max-width:100%;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pb .tl .sep{display:none;white-space:pre}
.pb .tl .tm{white-space:nowrap}
.pb .spd{display:flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;flex:none}
.pb .spd button{border:0;background:transparent;color:var(--ink);font:600 13px/1 var(--f-body,system-ui);padding:8px 10px;cursor:pointer;font-variant-numeric:tabular-nums}
.pb .spd button[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
@media (max-width:560px){.pb .tl{width:auto;order:3;flex:1 1 0;min-width:0;display:block;text-align:left}.pb .tl .sep{display:inline}.pb .tl .nm{display:inline}.pb .spd{order:4;margin-left:auto}.pb .track{flex-basis:100%;order:2}.pb .pp{order:1}.pb .marks b.minor-label{display:none}}
`;

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7l1.9.7A5 5 0 1 0 12 7v3L7.5 6 12 2z"/></svg>'
};

let injected = false;
export class PlaybackBar {
  constructor(host, clock, opts = {}) {
    if (!injected) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); injected = true; }
    this.clock = clock;
    this.speeds = opts.speeds || [[1, 'Real'], [0.5, '½×'], [0.25, '¼×'], [0.1, '⅒×']];
    this.format = opts.format || (t => t.toFixed(2) + 's');
    this.marks = [];
    this.warp = null; // optional [[t,u],...] piecewise-linear map so short key phases get more bar
    const el = this.el = document.createElement('div');
    el.className = 'pb';
    el.innerHTML = `<button class="pp" type="button" aria-label="Play"></button>
      <div class="track"><div class="marks"></div><input type="range" min="0" max="1" step="0.001" value="0" aria-label="Timeline"></div>
      <span class="tl" aria-live="off"><span class="nm"></span><span class="sep"> · </span><span class="tm"></span></span>
      <div class="spd" role="group" aria-label="Playback speed"></div>`;
    host.append(el);
    this.pp = el.querySelector('.pp'); this.range = el.querySelector('input'); this.label = el.querySelector('.tl');
    this.nameEl = el.querySelector('.nm'); this.sepEl = el.querySelector('.sep'); this.timeEl = el.querySelector('.tm');
    this.marksEl = el.querySelector('.marks');
    const spd = el.querySelector('.spd');
    this.speedBtns = this.speeds.map(([v, lab], i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = lab;
      b.title = v === 1 ? 'Real speed (1)' : `Slow motion ${lab} (${i + 1})`;
      b.onclick = () => clock.setSpeed(v); spd.append(b); return b;
    });
    this.pp.onclick = () => clock.toggle();
    this.range.addEventListener('pointerdown', () => { this.dragging = true; this.wasRunning = clock.running; clock.pause(); });
    this.range.addEventListener('input', () => clock.seek(this.toT(+this.range.value)));
    const end = () => { if (this.dragging) { this.dragging = false; if (this.wasRunning && clock.t < clock.t1 - 1e-3) clock.play(); } };
    this.range.addEventListener('change', end); this.range.addEventListener('pointerup', end);
    this.unsub = clock.on(() => this.sync());
    this.onKey = e => {
      if (!this.el.isConnected || this.el.closest('[hidden]')) return;
      if (e.target.closest && e.target.closest('textarea,input[type=text],select,[contenteditable]')) return;
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); clock.toggle(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (e.target === this.range && !e.shiftKey) return; // native range keys already seek
        e.preventDefault(); clock.pause();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        if (e.shiftKey) this.jumpMark(dir); else clock.seek(clock.t + dir / 30);
      } else if (/^[1-9]$/.test(e.key) && this.speeds[+e.key - 1]) clock.setSpeed(this.speeds[+e.key - 1][0]);
    };
    document.addEventListener('keydown', this.onKey);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.layoutMarks()); // names are measured, so measure again in the real font
    this.sync();
  }
  jumpMark(dir) {
    const t = this.clock.t, ms = this.marks.map(m => m.t);
    const next = dir > 0 ? ms.find(x => x > t + 1e-3) : [...ms].reverse().find(x => x < t - 1e-3);
    if (next != null) this.clock.seek(next);
  }
  /** points: [[t,u],...] with u in 0..1, both increasing. null = linear. */
  setWarp(points) { this.warp = points; this.setMarks(this.marks); }
  toU(t) {
    const { t0, t1 } = this.clock;
    if (!this.warp) return (t - t0) / ((t1 - t0) || 1);
    const w = this.warp; if (t <= w[0][0]) return w[0][1];
    for (let i = 1; i < w.length; i++) if (t <= w[i][0]) return w[i-1][1] + (t - w[i-1][0]) / (w[i][0] - w[i-1][0]) * (w[i][1] - w[i-1][1]);
    return w[w.length - 1][1];
  }
  toT(u) {
    const { t0, t1 } = this.clock;
    if (!this.warp) return t0 + u * (t1 - t0);
    const w = this.warp; if (u <= w[0][1]) return w[0][0];
    for (let i = 1; i < w.length; i++) if (u <= w[i][1]) return w[i-1][0] + (u - w[i-1][1]) / (w[i][1] - w[i-1][1]) * (w[i][0] - w[i-1][0]);
    return w[w.length - 1][0];
  }
  setMarks(marks) {
    this.marks = [...marks].sort((a, b) => a.t - b.t);
    this.marksEl.textContent = '';
    this.marks.forEach(m => {
      const pct = this.toU(m.t) * 100 + '%';
      const i = document.createElement('i'); i.style.left = pct; if (m.kind === 'minor') i.className = 'minor';
      this.marksEl.append(i);
      const text = m.short || m.label; m._b = null;
      if (!text) return;
      const b = document.createElement('b'); b.textContent = text; b.style.left = pct; b.title = m.label || text;
      if (m.kind === 'minor') b.classList.add('minor-label');
      b.onclick = () => { this.clock.pause(); this.clock.seek(m.t); };
      m._b = b; this.marksEl.append(b);
    });
    this.layoutMarks();
    if (!this._ro && typeof ResizeObserver !== 'undefined') { this._ro = new ResizeObserver(() => this.layoutMarks()); this._ro.observe(this.marksEl); }
    this.sync();
  }
  /** Names sit in two rows, below the scrubber and above it. Each goes in the first row where its whole width is clear of the
   *  names already there; one with no room in either row is left off rather than cut short (its tick stays, and the readout
   *  names it). Marks flagged `key` (the hit, the release) are placed first, then the major ones, then the minor ones, so a crowd
   *  of moments cannot push the important names off. */
  layoutMarks() {
    const W = this.marksEl.clientWidth, w = W || 390, rows = [[], []]; // per row: [left, right] of each name placed, px
    const rank = m => m.key ? 0 : m.kind === 'minor' ? 2 : 1;
    for (const pass of [0, 1, 2]) for (const m of this.marks) {
      const b = m._b; if (!b || rank(m) !== pass) continue;
      b.classList.remove('off');
      if (W && !b.offsetWidth) continue; // not shown at this width (step names on a phone): it takes no room
      const half = ((W && b.offsetWidth) || b.textContent.length * 5.6 + 8) / 2 + 2, at = this.toU(m.t) * w;
      const x = Math.max(half - 10, Math.min(w + 10 - half, at)); // a name at either end slides inward so the bar's edge never clips it
      b.style.marginLeft = W ? (x - at).toFixed(1) + 'px' : '';
      const row = half * 2 > w * 0.34 ? -1 : rows.findIndex(r => r.every(([l, rt]) => x + half <= l || x - half >= rt)); // a name a third of the bar wide would crowd out the rest
      b.classList.toggle('off', row < 0); b.classList.toggle('r1', row === 1);
      if (row >= 0) rows[row].push([x - half, x + half]);
    }
  }
  currentMark() { let cur = null; for (const m of this.marks) if (m.t <= this.clock.t + 1e-3) cur = m; return cur; }
  sync() {
    const c = this.clock;
    this.range.min = 0; this.range.max = 1;
    if (!this.dragging) this.range.value = this.toU(c.t);
    const atEnd = !c.running && c.t >= c.t1 - 1e-3;
    const st = c.running ? 'pause' : atEnd ? 'replay' : 'play';
    if (st !== this._ppState) { this._ppState = st; this.pp.innerHTML = ICON[st]; this.pp.setAttribute('aria-label', c.running ? 'Pause' : atEnd ? 'Replay' : 'Play'); }
    const cur = this.currentMark();
    // "Name · 1.23s": the name and the time go in their own parts, so a wide screen can stack them and a phone can run them on
    const txt = this.format(c.t, cur), cut = txt.lastIndexOf(' · '), name = cut < 0 ? '' : txt.slice(0, cut), time = cut < 0 ? txt : txt.slice(cut + 3);
    if (name !== this._name) { this._name = name; this.nameEl.textContent = name; this.sepEl.textContent = name ? ' · ' : ''; }
    if (time !== this._time) { this._time = time; this.timeEl.textContent = time; }
    this.marks.forEach(m => m._b && m._b.classList.toggle('on', m === cur));
    this.speedBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(this.speeds[i][0] === c.speed)));
  }
  destroy() { this.unsub(); if (this._ro) this._ro.disconnect(); document.removeEventListener('keydown', this.onKey); this.el.remove(); }
}
