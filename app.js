// Sportifacts 3D: hub, Golf Swing Lab and Build-with-Claude screens.
// Navigation is hierarchical: every screen has a parent, the Back button and
// Esc go up exactly one level, and the breadcrumb links every ancestor.
import { Stage, THREE } from './lib/stage.js';
import { Clock } from './lib/timeline.js';
import { PlaybackBar } from './lib/playback.js';
import { SpecScene, sanitizeSpec, specPrompt, SPEC_FORMAT, openSide } from './lib/specplayer.js';
import { SimChat, RESEARCH_CHIP } from './lib/chat.js';
import { renderRows, renderPositions, renderBlocks, renderSources, panelText } from './lib/panel.js';
import { buildMeta, bareSpec, packSim, packFailure, unpackSim, exportName, parseReply, modelRecord, versionsOf, withVersion, showVersion, simKey, groupSims, versionModel, HOW } from './lib/simio.js';
import { MODELS, EFFORTS, DEFAULT_PREFS, claudePrefs, setClaudePrefs, claudeAsk, modelOptions, prefsLabel } from './lib/claudeprefs.js';
import { GolfScene } from './sims/golf/scene.js';
import { CLUBS, TERRAINS, SLOPES, SEVERITY, PLAYERS, POSITIONS, CLUB_SETUP, SLOPE_SETUP, SHAPES, SWINGS, PART_TERRAINS, SOURCES, swingFor, trajFor, shapingAllowed, carryFor, carryRange, clubById, terrainById, YD, IN } from './sims/golf/data.js';
import { baseLaunch, expected, layout, reference } from './sims/golf/physics.js';
import { EXAMPLE, EXAMPLE_REQUEST } from './sims/custom/examples.js';
import { PREMIER } from './sims/premier/index.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const icon = d => `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`;

// ---------- shared stage, clock, playback bar ----------
const stageHost = el('div'); stageHost.id = 'stageHost';
// The scene is drawn only when something changes (see lib/stage.js). Under browser automation it is drawn
// every frame, so the dev screenshot scripts can change the scene directly and capture it.
const stage = new Stage(stageHost, { label: '3D view of the athlete. Drag to orbit, scroll or pinch to zoom.', onDemand: !navigator.webdriver });
const golf = new GolfScene(stage);
const spec = new SpecScene(stage);
const clock = new Clock();
const bar = new PlaybackBar($('#barSlot'), clock, {
  format: (t, m) => (between(t, m) ? between(t, m)[1] + ' · ' : m ? (m.short || m.id || m.label) + ' · ' : '') + `${t.toFixed(2)}s` // "Name · time": the bar shows the name whole, in a fixed width
});
let active = null; // 'golf' | 'spec'
window.__sf = { seek: t => { clock.pause(); clock.seek(t); }, spec, golf, clock, bar, stage, THREE, mvSubject: b => mvSubject(b), hit: () => { swingEntered = null; showSwing(null); } }; // test hook (dev screenshots)
let lastT = -1, posedT = -1, glide = 0;
stage.onFrame(dt => {
  clock.tick(dt);
  const t = clock.t, moved = t !== posedT;
  // The athlete is only posed while the 3D view is on screen and the clock moves: the hub, a paused sim, or a stage
  // scrolled out of sight costs nothing. The golf Auto camera glides after the ball on its own, so it gets about
  // three more seconds of steps after the clock stops or the viewer does something, enough for it to settle.
  if (moved || stage.need > 0) glide = 180;
  if (stage.visible && (moved || glide > 0 && active === 'golf' && golf.camMode === 'auto')) {
    if (active === 'golf' && golf.setup) golf.update(t);
    if (active === 'spec' && spec.spec) spec.update(t);
    if (active === 'video') vctx.updateVideo(t);
    if (active === 'mvideo' && mv) mv.update(t);
    if (moved) stage.invalidate();
    posedT = t; glide--;
  }
  if (t !== lastT) { lastT = t; onTime(t); }
});
function useScene(which) {
  stage.invalidate(); posedT = -1;
  if (which === 'golf' && active !== 'golf' && golf.setup) golf.setPresets();
  if (which === 'spec' && active !== 'spec' && spec.spec) spec.load(spec.spec);
  active = which; golf.root.visible = which === 'golf' || which === 'video'; spec.root.visible = which === 'spec' || which === 'mvideo';
}
function mountStage(slotName) {
  const slot = document.querySelector(`[data-slot="${slotName}"]`); if (slot && stageHost.parentElement !== slot) slot.prepend(stageHost);
  stage.resize(); stage.show();
}

// ---------- state ----------
// What an earlier visit saved may come from an older version of the page, so only values that still exist are kept.
function savedSetup() {
  const s = { club: '7i', terrain: 'fairway', slope: 'flat', sev: 2, shape: 'straight', traj: 'normal', swing: 'full' };
  const v = store.get('sf.setup', null), has = (list, x) => list.some(o => o.id === x);
  if (!v || typeof v !== 'object') return s;
  if (has(CLUBS, v.club) && has(TERRAINS, v.terrain) && terrainById(v.terrain).clubs.includes(v.club)) { s.club = v.club; s.terrain = v.terrain; }
  if (has(SLOPES, v.slope) && terrainById(s.terrain).slopes !== false) s.slope = v.slope;
  if (has(SEVERITY, v.sev)) s.sev = v.sev;
  if (has(SHAPES, v.shape)) s.shape = v.shape;
  const tf = trajFor(clubById(s.club)); if (tf && has(tf.opts, v.traj)) s.traj = v.traj;
  if (has(SWINGS, v.swing)) s.swing = v.swing;
  return s;
}
function savedSims() { // [raw, clean] pairs, so the two lists below always line up
  const g = groupSims(store.get('sf.sims', [])), out = []; // copies of one request made before versions existed become one sim with versions
  for (const raw of g.sims) { try { out.push([raw, sanitizeSpec(raw)]); } catch { /* no longer a valid sim */ } }
  if (g.merged) store.set('sf.sims', out.map(x => x[0]));
  return out;
}
const saveSims = () => store.set('sf.sims', S.rawSims.slice(-8));
const _saved = savedSims();
const S = {
  setup: Object.assign(savedSetup(), { player: 'tour' }), // one player model
  loadedKey: null, tab: 'setup', sims: [sanitizeSpec(EXAMPLE), ..._saved.map(x => x[1])],
  rawSims: _saved.map(x => x[0])
};
const PREMIER_SPECS = {}; // id -> sanitized spec (read-only: never stored)
for (const p of PREMIER) if (p.spec) { try { PREMIER_SPECS[p.id] = sanitizeSpec(p.spec); } catch (e) { console.warn('premier spec', p.id, e.message); } }
const setupKey = () => JSON.stringify(S.setup);
// The viewer's own full-swing carry per club (yd), kept on this device. setup.carry is the number for the club in hand.
S.own = store.get('sf.carry', {}); if (!S.own || typeof S.own !== 'object') S.own = {};
function syncCarry() { S.setup.carry = carryFor(clubById(S.setup.club), S.own); }
syncCarry();
function setupLabel(s = S.setup) {
  const c = clubById(s.club), t = terrainById(s.terrain);
  const lie = s.slope === 'flat' ? '' : `, ${SLOPES.find(x => x.id === s.slope).name.toLowerCase()}`;
  const sh = shapingAllowed(s) && s.shape !== 'straight' ? ', ' + SHAPES.find(x => x.id === s.shape).name.toLowerCase() : '';
  const tf = shapingAllowed(s) && trajFor(c), tr = tf && s.traj !== 'normal' && tf.opts.find(o => o.id === s.traj);
  const part = swingFor(s);
  return `${c.name}${part.id === 'full' ? '' : ' ' + part.name.toLowerCase()}, ${t.name.toLowerCase()}${lie}${sh}${tr ? ', ' + tr.name.toLowerCase() : ''}`;
}

// ---------- routing ----------
const ROUTES = {
  hub: { title: 'Sportifacts 3D', parent: null, screen: 'hub' },
  golf: { title: 'Golf Swing Lab', parent: 'hub', screen: 'golf' },
  'golf-swing': { title: () => setupLabel(), parent: 'golf', screen: 'swing' },
  build: { title: 'Build with Claude', parent: 'hub', screen: 'build' },
};
// Fix my swing loads on demand: its code is fetched the first time one of its screens is opened
// (and the pose model later still, when a clip is analysed), so the hub and the labs start without it.
const VID_ROUTE = /^golf-video(-play|-pos-\w+)?$/;
let vid = null, vidLoad = null;
function loadVideo() {
  if (!vidLoad) vidLoad = import('./video-screen.js').then(m => { vid = m.initVideo(vctx); }, e => { vidLoad = null; throw e; });
  return vidLoad;
}
function showVideoWait(info) {
  const st = $('#vidWaitStatus'), retry = $('#vidWaitRetry'), name = info.title, here = info.mv ? MV_ROUTE : VID_ROUTE;
  $('#vidWaitTitle').textContent = name;
  clock.pause(); st.className = 'status'; st.textContent = `Loading ${name}…`; retry.hidden = true; retry.onclick = () => showVideoWait(info);
  (info.mv ? loadMotionVideo() : loadVideo()).then(() => { if (here.test(route)) render(); },
    e => { console.error(e); st.className = 'status err'; st.textContent = `${name} did not load. Check your connection and try again.`; retry.hidden = false; });
}
// The same for every sim the spec player shows (premier sims and sims built with Claude): one shared screen,
// loaded on demand like the golf one. The sim hands over what it is called and its key moments (mvSubject).
const MV_ROUTE = /^(premier-[\w-]+?|sim-\d+)-video(|-play|-pos-\d+)$/;
let mv = null, mvLoad = null;
function loadMotionVideo() {
  if (!mvLoad) mvLoad = import('./motion-video.js').then(m => { mv = m.initMotionVideo(mvctx); window.__sf.mv = mv; }, e => { mvLoad = null; throw e; });
  return mvLoad;
}
const hash = str => { let h = 5381; for (let i = 0; i < str.length; i++) h = (h * 33 ^ str.charCodeAt(i)) >>> 0; return h.toString(36); };
/** What the shared video screen needs to know about a sim. base: 'premier-<id>' or 'sim-<n>'. Null when there is no such sim. */
function mvSubject(base) {
  const pm = /^premier-([\w-]+)$/.exec(base), sm = /^sim-(\d+)$/.exec(base);
  if (pm && PREMIER_SPECS[pm[1]]) {
    const e = premierEntry(pm[1]), s = PREMIER_SPECS[pm[1]], v = e.video || {};
    return { base, key: 'premier:' + pm[1], spec: s, title: s.title, sport: s.sport, name: v.name || 'motion', sides: v.sides, core: v.core, limits: v.limits, cam: v.cam || (s.camera.best ? 'best' : s.camera.view),
      positions: premierPositions(pm[1]).map(p => ({ t: p.t, name: p.name, note: p.note || '' })) };
  }
  if (sm && S.sims[+sm[1]]) {
    const s = S.sims[+sm[1]];
    return { base, key: 'sim:' + hash(s.title + JSON.stringify(s.keyframes)), spec: s, title: s.title, sport: s.sport, name: 'motion', builtByClaude: true, cam: s.camera.best ? 'best' : openSide(s),
      positions: s.moments.map(m => ({ t: m.t, name: m.label, note: m.note || '' })) };
  }
  return null;
}
/** The "have a video of your own?" box on a sim's panel. */
function videoBox(base) {
  const sub = mvSubject(base), box = el('div', 'again');
  box.append(el('p', 'note', `Have a video of your own ${sub.name}? It is rebuilt in 3D beside this one, lined up at each key moment, and Claude explains the differences. The video stays on your device.`));
  const b = el('a', 'btn', `Fix my ${sub.name} with a video`); b.href = `#${base}-video`;
  box.append(b); return box;
}
function routeInfo(r) {
  if (ROUTES[r]) return ROUTES[r];
  if (VID_ROUTE.test(r)) return vid ? vid.routes(r) : { title: 'Fix my swing', parent: 'golf', screen: 'vidwait' };
  const mm = MV_ROUTE.exec(r);
  if (mm) { const sub = mvSubject(mm[1]); return !sub ? null : mv ? mv.routes(sub, mm[2]) : { title: `Fix my ${sub.name}`, parent: mm[1], screen: 'vidwait', mv: { base: mm[1] } }; }
  const pm = /^golf-pos-(P\d+|top)$/.exec(r); // "top" is the top of a half swing, pitch or chip
  if (pm) { const p = pm[1] === 'top' ? { name: 'Top of the backswing' } : POSITIONS.find(x => x.id === pm[1]); return p ? { title: p.id ? `${p.id} ${p.name}` : p.name, parent: 'golf-swing', screen: 'swing', pos: pm[1] } : null; }
  const pp = /^premier-([\w-]+)-pos-(\d+)$/.exec(r);
  if (pp && PREMIER_SPECS[pp[1]] && premierPositions(pp[1])[+pp[2] - 1]) return { title: premierPositions(pp[1])[+pp[2] - 1].name, parent: 'premier-' + pp[1], screen: 'sim', premier: pp[1], pos: +pp[2] - 1 };
  const pr = /^premier-([\w-]+)$/.exec(r);
  if (pr && PREMIER_SPECS[pr[1]]) return { title: PREMIER_SPECS[pr[1]].title, parent: 'hub', screen: 'sim', premier: pr[1] };
  const sm = /^sim-(\d+)$/.exec(r);
  if (sm && S.sims[+sm[1]]) return { title: S.sims[+sm[1]].title, parent: 'build', screen: 'sim', sim: +sm[1] };
  return null;
}
let route = 'hub';
function go(r) { if (location.hash.slice(1) !== r) location.hash = r; else render(); }
window.addEventListener('hashchange', render);
function up() { const info = routeInfo(route); if (info && info.parent) go(info.parent); }
$('#backBtn').onclick = up;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('textarea,input')) up(); });

function render() {
  if (!window.__sfUp) { window.__sfUp = true; delete document.documentElement.dataset.boot; } // the page is live: the loading states in index.html step aside
  let r = location.hash.slice(1) || 'hub';
  if (!routeInfo(r)) { r = 'hub'; if (location.hash) history.replaceState(null, '', '#hub'); }
  const moved = r !== route;
  route = r; const info = routeInfo(r);
  document.querySelectorAll('[data-screen]').forEach(s => s.hidden = s.dataset.screen !== info.screen);
  // breadcrumb
  const chain = []; let c = r; while (c) { chain.unshift(c); c = routeInfo(c).parent; }
  const cr = $('#crumbs'); cr.textContent = '';
  chain.forEach((id, i) => {
    const t = routeInfo(id).title; const txt = typeof t === 'function' ? t() : t;
    if (i) cr.append(el('span', 'sep', '›'));
    const home = i ? '' : ' home'; // the first crumb is the product name, set like the headlines
    if (i < chain.length - 1) { const a = el('a', home.trim() || null, txt); a.href = '#' + id; cr.append(a); }
    else { const here = el('span', 'here' + home, txt); here.setAttribute('aria-current', 'page'); if (i) { here.setAttribute('role', 'heading'); here.setAttribute('aria-level', '1'); } cr.append(here); } // inner screens: the current crumb is the page's top heading (the hub has its own)
  });
  const parent = info.parent && routeInfo(info.parent);
  $('#backBtn').hidden = !parent;
  if (parent) { const t = parent.title, name = typeof t === 'function' ? t() : t; $('#backBtn').setAttribute('aria-label', 'Back to ' + name); $('#backBtn').title = 'Back to ' + name; }
  if (!info.screen.startsWith('vid')) vctx.leaveVideo();
  if (mv && !info.screen.startsWith('mv')) mv.leave();
  if (!info.premier) premierEntered = null; // coming back to a premier sim later plays it from the top again
  if (info.screen === 'vidup' || info.screen === 'vidplay') vid.show(info);
  else if (info.screen === 'vidwait') showVideoWait(info);
  else if (info.screen === 'mvup' || info.screen === 'mvplay') mv.show(info, mvSubject(info.mv.base));
  else if (info.screen === 'golf') showSetup();
  else if (info.screen === 'swing') showSwing(info.pos);
  else if (info.screen === 'build') showBuild();
  else if (info.screen === 'sim') { if (info.premier) showPremier(info.premier, info.pos); else showSim(info.sim); }
  else if (info.screen === 'hub') { clock.pause(); renderCarousel(); }
  else { clock.pause(); }
  if (moved) window.scrollTo({ top: 0 }); // setup chips re-render in place; only a new screen starts at the top
}

// ---------- hub ----------
// Premier carousel: one slide in the centre with its neighbours peeking in from the sides, and a
// caption under the stage that names the centre slide. It turns by itself until the viewer takes
// over, pauses it, or asks for reduced motion.
const ART = {
  golf: '<path d="M0 150h400" stroke="#2F7D3B" stroke-width="5"/><circle cx="286" cy="146" r="6" fill="#fff"/><path d="M170 48l19 28 3 40-14 34M192 116l14 34M189 76l-30 22 54-72" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="181" cy="34" r="12" fill="#fff"/><path d="M213 26 268 144" stroke="#cfd8d2" stroke-width="3"/><path d="M100 110C130 0 310 0 350 96" stroke="#F2B517" stroke-width="3" stroke-dasharray="6 6" fill="none"/>',
  tennis: '<path d="M0 150h400" stroke="#3a6ea5" stroke-width="5"/><path d="M230 150v-40h170" stroke="#e8eef2" stroke-width="2" fill="none" opacity=".6"/><circle cx="170" cy="52" r="12" fill="#fff"/><path d="M172 66l6 42-12 42M178 108l18 40M174 74l-26-30M174 74l30-36 8-22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="216" cy="2" rx="9" ry="13" fill="none" stroke="#d0392b" stroke-width="4" transform="rotate(18 216 2)"/><circle cx="238" cy="14" r="6" fill="#d8f03a"/><path d="M246 18C300 40 340 80 372 128" stroke="#F2B517" stroke-width="3" stroke-dasharray="6 6" fill="none"/>',
  baseball: '<path d="M0 152h400" stroke="#2F7D3B" stroke-width="5"/><path d="M60 151C110 128 230 128 290 151z" fill="#a8703f"/><rect x="146" y="131" width="26" height="5" rx="2" fill="#fff"/><circle cx="196" cy="50" r="12" fill="#fff"/><path d="M196 66l-6 44-38 24M190 110l34 14 12 22M196 72l-30-6-6-28M196 72l28 8-2 22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="222" cy="104" r="9" fill="#2b4f9e"/><circle cx="158" cy="30" r="6" fill="#fff"/><path d="M166 26C240 8 330 40 384 96" stroke="#F2B517" stroke-width="3" stroke-dasharray="6 6" fill="none"/><path d="M372 84h20v26h-20z" stroke="#e8eef2" stroke-width="2" fill="none" opacity=".7"/>',
  basketball: '<path d="M0 150h400" stroke="#c99a62" stroke-width="5"/><path d="M318 18v52M300 70h36" stroke="#e8eef2" stroke-width="3" fill="none" opacity=".7"/><ellipse cx="302" cy="72" rx="16" ry="4" fill="none" stroke="#e2561c" stroke-width="3"/><path d="M288 74l6 22h16l6-22" stroke="#fff" stroke-width="1.5" fill="none" opacity=".8"/><circle cx="118" cy="62" r="11" fill="#fff"/><path d="M118 76l-2 38-6 34M116 114l12 34M118 82l22-18 6-30M118 84l18-12 2-22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="156" cy="20" r="9" fill="#e2761c"/><path d="M166 16C210 -6 262 10 296 60" stroke="#F2B517" stroke-width="3" stroke-dasharray="6 6" fill="none"/>'
};
let carousel = null;
function renderCarousel() {
  if (carousel) { carousel.wake(); return; }
  const stage = $('#premTrack'), dots = $('#premDots'), caps = $('#premCap'), box = stage.closest('.prem'), playBtn = $('#premPlay');
  const items = PREMIER.filter(p => !p.draft && (p.route || PREMIER_SPECS[p.id])), n = items.length;
  carousel = { wake() { } }; if (!n) { box.hidden = true; return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const open = p => go(p.route || 'premier-' + p.id);
  let cur = 0, auto = n > 1 && !calm.matches, held = false, seen = false, timer = 0, dragged = false;
  // each slide's place relative to the centre: 0 is the centre, -1 and 1 peek in, the rest wait out of sight
  const fold = (d, dir) => dir >= 0 ? ((d + 1) % n + n) % n - 1 : -(((1 - d) % n + n) % n - 1);
  const place = items.map((_, i) => fold(i, 1));
  const slides = items.map((p, i) => {
    const b = el('button', 'pcard'); b.type = 'button'; b.dataset.art = p.art || '';
    const art = el('div', 'part'); art.innerHTML = `<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${ART[p.art] || ''}</svg>`;
    if (p.img) {
      const im = el('img'); im.alt = ''; im.loading = i ? 'lazy' : 'eager'; im.decoding = 'async'; im.draggable = false; im.onerror = () => im.remove(); im.src = p.img; art.append(im);
    }
    b.append(art); b.onclick = () => { if (dragged) return; if (place[i] === 0) open(p); else turn(place[i], true); };
    stage.append(b);
    const cap = el('div', 'pcap'), text = el('div', 'pctext'), side = el('div', 'pcside'), facts = el('div', 'pfacts'), cta = el('button', 'btn');
    (p.facts || []).forEach(f => facts.append(el('span', null, f)));
    cta.type = 'button'; cta.innerHTML = `<span></span>${icon('M9 6l6 6-6 6')}`; cta.firstChild.textContent = p.cta || 'Open'; cta.onclick = () => open(p);
    text.append(el('span', 'ptag', `${p.sport} · ${p.tag}`), el('h3', 'ptitle', p.title), el('p', null, p.blurb)); side.append(facts, cta); cap.append(text, side); caps.append(cap);
    const d = el('button'); d.type = 'button'; d.setAttribute('aria-label', `Show ${p.title}`); d.onclick = () => { let k = ((i - cur) % n + n) % n; if (k > n / 2) k -= n; turn(k, true); }; dots.append(d);
    return b;
  });
  const paint = () => slides.forEach((b, i) => {
    const d = place[i], p = items[i];
    b.style.setProperty('--d', d); b.classList.toggle('is-cur', d === 0); b.classList.toggle('is-near', Math.abs(d) === 1);
    b.tabIndex = d === 0 ? 0 : -1; b.setAttribute('aria-label', d === 0 ? `${p.cta || 'Open'}: ${p.title}` : `Show ${p.title}`);
    caps.children[i].classList.toggle('on', d === 0); dots.children[i].setAttribute('aria-current', String(d === 0));
  });
  // move a slide to a new place without the glide (it is out of sight when this happens)
  const jump = (i, d) => { if (place[i] === d) return; const b = slides[i]; place[i] = d; b.classList.add('snap'); b.style.setProperty('--d', d); void b.offsetWidth; b.classList.remove('snap'); };
  let settle = 0;
  function turn(k, byUser) {
    if (!k || n < 2) return;
    if (byUser) setAuto(false);
    const dir = Math.sign(k); slides.forEach((_, i) => jump(i, fold(place[i], dir))); // incoming slides line up on the side they arrive from
    place.forEach((d, i) => { place[i] = d - k; }); cur = ((cur + k) % n + n) % n; paint();
    clearTimeout(settle); settle = setTimeout(() => slides.forEach((_, i) => jump(i, fold(place[i], 1))), 600);
    caps.setAttribute('aria-live', byUser ? 'polite' : 'off');
    arm();
  }
  // turning by itself: only on the hub, in view, with nobody pointing at it
  function arm() { clearTimeout(timer); if (auto && !held && seen && !document.hidden) timer = setTimeout(() => { if (route === 'hub') turn(1); }, 7200); }
  function setAuto(on) {
    auto = on && n > 1; arm(); playBtn.hidden = n < 2;
    playBtn.setAttribute('aria-label', auto ? 'Pause the carousel' : 'Play the carousel');
    playBtn.firstElementChild.innerHTML = auto ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M8 5.5v13l11-6.5z"/>';
  }
  playBtn.onclick = () => { held = false; setAuto(!auto); }; // pressing play means go, even while the pointer or focus is still on the carousel
  $('#premPrev').onclick = () => turn(-1, true); $('#premNext').onclick = () => turn(1, true);
  $('#premPrev').hidden = $('#premNext').hidden = dots.hidden = n < 2;
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(-1, true); else if (e.key === 'ArrowRight') turn(1, true); });
  const hold = on => { held = on; arm(); };
  box.addEventListener('pointerenter', () => hold(true)); box.addEventListener('pointerleave', () => hold(false));
  box.addEventListener('focusin', () => hold(true)); box.addEventListener('focusout', () => hold(false));
  document.addEventListener('visibilitychange', arm);
  new IntersectionObserver(es => { seen = es[0].isIntersecting; arm(); }, { threshold: 0.5 }).observe(stage);
  // the slides are placed by transform alone, so the stage itself must never scroll (older browsers without overflow:clip can)
  stage.addEventListener('scroll', () => { if (stage.scrollLeft || stage.scrollTop) stage.scrollTo(0, 0); });
  // swipe or drag sideways to turn; a sideways two-finger scroll does the same
  let px = null, dx = 0;
  stage.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.premarrow')) return; px = e.clientX; dx = 0; dragged = false; });
  stage.addEventListener('pointermove', e => {
    if (px == null) return; dx = e.clientX - px;
    if (!dragged && Math.abs(dx) > 8) { dragged = true; stage.classList.add('drag'); try { stage.setPointerCapture(e.pointerId); } catch { } }
    if (dragged) stage.style.setProperty('--drag', dx + 'px');
  });
  const drop = () => {
    if (px == null) return; px = null; stage.classList.remove('drag'); stage.style.removeProperty('--drag');
    if (dragged && Math.abs(dx) > 48) turn(dx < 0 ? 1 : -1, true);
    setTimeout(() => { dragged = false; }, 0); // the click that ends a drag must not open the sim
  };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
  let wsum = 0, wlock = 0;
  stage.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault();
    const now = performance.now(); if (now < wlock) { wsum = 0; return; }
    wsum += e.deltaX; if (Math.abs(wsum) > 50) { turn(wsum > 0 ? 1 : -1, true); wsum = 0; wlock = now + 800; }
  }, { passive: false });
  carousel.wake = () => { arm(); };
  paint(); setAuto(auto);
}
$('#goGolf').onclick = () => go('golf');
// Credits: the notices and license texts are published beside the page and shown in place, so they can be read wherever the page is embedded.
$('#creditsMore').onclick = async () => {
  const b = $('#creditsMore'), pre = $('#creditsText'), files = ['THIRD_PARTY_NOTICES.md', 'lib/vendor/THREE-LICENSE.txt', 'lib/vendor/MEDIAPIPE-NOTICE.txt', 'lib/vendor/MEDIAPIPE-LICENSE.txt'];
  b.disabled = true;
  const texts = await Promise.all(files.map(f => fetch(f).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).catch(() => '(this file could not be loaded)')));
  pre.textContent = texts.map((t, i) => `===== ${files[i]} =====\n\n${t.trim()}`).join('\n\n\n'); pre.hidden = false; b.hidden = true;
};
// Claude settings (footer): one model and effort for every Claude call on the page.
function claudeSettings() {
  const p = claudePrefs(), set = q => { setClaudePrefs(q); claudeSettings(); };
  $('#claudeSetNow').textContent = prefsLabel(p) + (p.model === DEFAULT_PREFS.model && p.effort === DEFAULT_PREFS.effort ? ' (recommended)' : '');
  const fill = (id, list, cur, key) => { const box = $(id); box.textContent = ''; list.forEach(o => box.append(chip(o.name, o.id === DEFAULT_PREFS[key] ? 'recommended' : o.note || '', o.id === cur, () => set({ [key]: o.id })))); };
  fill('#claudeModels', MODELS, p.model, 'model'); fill('#claudeEfforts', EFFORTS, p.effort, 'effort');
}
claudeSettings();
$('#setupVideo').onclick = () => go('golf-video');

// ---------- golf setup ----------
function chip(label, sub, pressed, onClick, opts = {}) {
  const b = el('button', 'chip'); b.type = 'button'; b.textContent = label;
  if (sub) b.append(el('small', null, sub));
  b.setAttribute('aria-pressed', String(!!pressed)); b.onclick = onClick;
  if (opts.disabled) { b.disabled = true; b.title = opts.title || ''; }
  else if (opts.title) b.title = opts.title;
  return b;
}
const CLUB_SHORT = { D: 'Driver', '3W': '3W', '5W': '5W', H: 'Hybrid' };
function naturalTerrain(club) { return club.type === 'driver' ? 'tee' : 'fairway'; }
function fixSetup(changed) {
  const s = S.setup, ter = terrainById(s.terrain), club = clubById(s.club);
  let note = '';
  if (!ter.clubs.includes(s.club)) {
    if (changed === 'club') { s.terrain = naturalTerrain(club); note = `${club.name}: moved to the ${terrainById(s.terrain).name.toLowerCase()}, since it is not played from ${ter.name.toLowerCase()}.`; }
    else { const pick = s.terrain === 'gsbunker' ? 'SW' : s.terrain === 'tee' ? 'D' : ter.clubs.includes('7i') ? '7i' : ter.clubs[0]; s.club = pick; note = `Switched to the ${clubById(pick).name.toLowerCase()}: ${club.name.toLowerCase()} is not a real option from ${ter.name.toLowerCase()}.`; }
  }
  if (terrainById(s.terrain).slopes === false) s.slope = 'flat';
  if (s.swing && s.swing !== 'full' && swingFor(s).id === 'full') { // the part swing does not exist with this club or lie
    const w = SWINGS.find(x => x.id === s.swing); s.swing = 'full';
    if (w) note = (note ? note + ' ' : '') + `Back to a full swing: a ${w.name.toLowerCase()} is not played ${PART_TERRAINS.includes(s.terrain) ? 'with the ' + clubById(s.club).name.toLowerCase() : 'from ' + terrainById(s.terrain).name.toLowerCase()}.`;
  }
  return note;
}
let setupNote = '', swingMoved = null, hinted = false;
function showSetup() {
  useScene('golf'); mountStage('golf'); clock.pause();
  buildSetupUI();
  loadGolf(false);
  golf.camMode = 'fixed'; clock.seek(0);
  stage.goTo(stage.userMoved ? null : 'face', { instant: true });
  if (!stage.userMoved) { const tq = threeQuarter(), tg = stage.presets.face.target.map((v, i) => v + (golf.ball.position.getComponent(i) - v) * 0.2); stage.goTo({ pos: tq.map((v, i) => tg[i] + (v - tg[i]) * 1.06), target: tg }, { instant: true }); } // look a little toward the ball, so the clubhead and ball sit clear of the label in the corner
  golf.update(0);
  camRow($('#setupCams'), ['face', 'dtl', 'target', 'overhead'], false);
}
function threeQuarter() { const f = stage.presets.face.pos, d = stage.presets.dtl.pos; return [f[0] * 0.45 + d[0] * 0.55, 1.5, f[2] * 0.55 + d[2] * 0.45]; }
// The golf lab's reference list (sims/golf/data.js SOURCES), shown under "Sources" on the setup screen.
function buildSources() {
  const ol = $('#golfSourceList'); if (!ol || ol.children.length) return;
  for (const src of SOURCES) {
    const li = el('li', null, src.cite);
    if (src.url && src.url.startsWith('https://')) { const a = el('a', null, src.url.replace(/^https:\/\/(www\.)?/, '').split('/')[0]); a.href = src.url; a.target = '_blank'; a.rel = 'noopener'; li.append(' ', a); }
    li.append(el('span', null, 'Used for: ' + src.use)); ol.append(li);
  }
}
function buildSetupUI() {
  buildSources();
  const s = S.setup, club = clubById(s.club), ter = terrainById(s.terrain);
  const cc = $('#clubChips'); cc.textContent = '';
  CLUBS.forEach(c => cc.append(chip(CLUB_SHORT[c.id] || c.id, `${carryFor(c, S.own)} yd`, c.id === s.club, () => { s.club = c.id; setupNote = fixSetup('club'); changed(); }, { title: c.name + (ter.clubs.includes(c.id) ? '' : ` (moves you to the ${terrainById(naturalTerrain(c)).name.toLowerCase()})`) })));
  // the viewer's own distance for the club in hand
  const [lo, hi] = carryRange(club), mine = S.own[club.id] > 0, any = Object.keys(S.own).length > 0, v = carryFor(club, S.own), inp = $('#carryIn');
  const setOwn = y => { if (!(y > 0)) { inp.value = v; return; } S.own[club.id] = Math.min(hi, Math.max(lo, Math.round(y))); store.set('sf.carry', S.own); changed(); };
  $('#carryTitle').textContent = `Your ${club.name.replace(/ \(.*/, '').toLowerCase()} carry`;
  inp.min = lo; inp.max = hi; inp.value = v; inp.onchange = () => setOwn(+inp.value);
  $('#carryDown').disabled = v <= lo; $('#carryDown').onclick = () => setOwn(v - 5);
  $('#carryUp').disabled = v >= hi; $('#carryUp').onclick = () => setOwn(v + 5);
  $('#carryReset').hidden = !any; $('#carryReset').onclick = () => { S.own = {}; store.set('sf.carry', S.own); changed(); };
  $('#carryNote').textContent = mine ? 'Your number for a full swing from a flat lie. Every shot with this club is now played to it.'
    : any ? 'Scaled from the clubs you have set. Change it if this club goes a different distance for you.'
    : 'A typical club golfer, not a tour pro. Enter how far you carry this club; the others scale to match until you set them too.';
  const tc = $('#terChips'); tc.textContent = '';
  TERRAINS.forEach(t => tc.append(chip(t.name, null, t.id === s.terrain, () => { s.terrain = t.id; setupNote = fixSetup('terrain'); changed(); })));
  $('#terNote').textContent = (setupNote ? setupNote + ' ' : '') + ter.blurb;
  const sc = $('#slopeChips'); sc.textContent = '';
  const flatOnly = ter.slopes === false;
  SLOPES.forEach(sl => sc.append(chip(sl.name, null, sl.id === s.slope, () => { s.slope = sl.id; changed(); }, { disabled: flatOnly && sl.id !== 'flat', title: flatOnly ? 'Tee boxes are flat' : '' })));
  const sv = $('#sevChips'); sv.textContent = '';
  if (s.slope !== 'flat') SEVERITY.forEach(v => sv.append(chip(v.name, `${v.deg}°`, v.id === s.sev, () => { s.sev = v.id; changed(); })));
  // swing length: full, half, pitch, chip. Picking one the club or lie cannot play moves you to one that can.
  const part = swingFor(s), wc = $('#swingChips'); wc.textContent = '';
  SWINGS.forEach(w => wc.append(chip(w.name, w.sub || null, w.id === part.id, () => {
    s.swing = w.id; setupNote = ''; swingMoved = null;
    if (w.id !== 'full') {
      const moved = [];
      if (!w.clubs.includes(s.club)) { s.club = w.id === 'pitch' ? 'SW' : 'PW'; moved.push(`switched to the ${clubById(s.club).name.toLowerCase()}`); }
      if (!PART_TERRAINS.includes(s.terrain)) { s.terrain = 'fairway'; moved.push('moved to the fairway'); }
      swingMoved = moved.length ? { key: s.swing + s.club + s.terrain, text: `${w.name}: ${moved.join(' and ')}.` } : null;
    }
    changed();
  })));
  $('#swingNote').textContent = (swingMoved && swingMoved.key === s.swing + s.club + s.terrain ? swingMoved.text + ' ' : '') + (part.blurb || 'The stock shot: a full turn and the full distance for the club.');
  // shot shape and trajectory: full swings only; the trajectory options depend on the club
  const can = shapingAllowed(s), tf = can && trajFor(club);
  $('#shapeGroup').hidden = !can; $('#trajGroup').hidden = !tf;
  if (tf && !tf.opts.some(o => o.id === s.traj)) s.traj = 'normal';
  const shc = $('#shapeChips'); shc.textContent = '';
  SHAPES.forEach(x => shc.append(chip(x.name, null, x.id === s.shape, () => { s.shape = x.id; changed(); })));
  const shp = SHAPES.find(x => x.id === s.shape) || SHAPES[0];
  $('#shapeNote').textContent = shp.how || 'Face square to the target and a neutral path. Pick a shape to see how to curve it on purpose.';
  if (tf) {
    $('#trajTitle').textContent = tf.label;
    const trc = $('#trajChips'); trc.textContent = '';
    tf.opts.forEach(o => trc.append(chip(o.name, null, o.id === s.traj, () => { s.traj = o.id; changed(); })));
    const tr = tf.opts.find(o => o.id === s.traj); $('#trajNote').textContent = (tr && tr.how ? tr.how + ' ' : '') + tf.note;
  }
  $('#watchBtn').onclick = () => go('golf-swing');
}
function changed() { syncCarry(); store.set('sf.setup', S.setup); buildSetupUI(); loadGolf(false); golf.update(0); updateSetupHud(); render(); }
function loadGolf(force) {
  const k = setupKey(); if (!force && S.loadedKey === k) return;
  golf.load(S.setup); S.loadedKey = k; vctx.onGolfLoad && vctx.onGolfLoad();
  clock.setRange(0, golf.duration);
  updateSetupHud();
}
function updateSetupHud() {
  const lay = golf.lay, h = $('#setupHud'); if (!lay) return;
  const P = golf.sw.P;
  const dist = swingFor(S.setup).id === 'chip' ? `Pin ${Math.round(lay.pin / YD)} yd, green starts 2 yd away` : lay.kind === 'fairway' ? `Fairway target ${Math.round(lay.pin / YD)} yd` : `Pin ${Math.round(lay.pin / YD)} yd`;
  h.innerHTML = ''; h.append(el('b', null, setupLabel())); h.append(el('div', null, dist + (Math.abs(Math.tan(P.bodyAim * Math.PI / 180) * lay.pin / YD) >= 0.5 ? ` · body aimed ${Math.abs(Math.round(Math.tan(P.bodyAim * Math.PI / 180) * lay.pin / YD))} yd ${P.bodyAim > 0 ? 'right' : 'left'}` : '')));
}

// ---------- camera + overlay buttons ----------
const CAM_LABEL = { auto: 'Auto', face: 'Face-on', dtl: 'Down the line', target: 'From target', overhead: 'Overhead', impact: 'Impact cam', side: 'Left side', right: 'Right side', front: 'Front', behind: 'Behind', best: 'Best angle' };
function camRow(host, names, withAuto, onChange) {
  host.textContent = '';
  const btns = [];
  const sync = () => btns.forEach(([n, b]) => b.setAttribute('aria-pressed', String(n === 'auto' ? golf.camMode === 'auto' && active === 'golf' : curCam === n && !(active === 'golf' && golf.camMode === 'auto'))));
  (withAuto ? ['auto', ...names] : names).forEach(n => {
    const b = el('button', null, CAM_LABEL[n]); b.type = 'button';
    b.onclick = () => { if (n === 'auto') { golf.camMode = 'auto'; } else { if (active === 'golf') golf.camMode = 'fixed'; curCam = n; stage.goTo(n); } sync(); onChange && onChange(n); };
    btns.push([n, b]); host.append(b);
  });
  host._sync = sync; sync();
}
let curCam = null;
golf.onCamMode = () => { curCam = null; document.querySelectorAll('.camrow').forEach(h => h._sync && h._sync()); };
function overlayRow() {
  const host = $('#ovRow'); host.textContent = '';
  [['plane', 'Swing plane'], ['trail', 'Club path'], ['tracer', 'Ball tracer'], ['aim', 'Alignment']].forEach(([k, lab]) => {
    const b = el('button', null, lab); b.type = 'button'; b.setAttribute('aria-pressed', String(golf.overlays[k]));
    b.onclick = () => { golf.overlays[k] = !golf.overlays[k]; b.setAttribute('aria-pressed', String(golf.overlays[k])); golf.update(clock.t); };
    host.append(b);
  });
}

// ---------- golf swing screen ----------
const POS_CAM = { P1: 'face', P2: 'dtl', P3: 'face', P4: 'dtl', P5: 'face', P6: 'dtl', P7: 'face', P8: 'dtl', P9: 'face', P10: 'target', top: 'dtl' };
let swingEntered = null;
function showSwing(pos) {
  useScene('golf'); mountStage('swing'); $('#barSlot').append(bar.el);
  const fresh = S.loadedKey !== setupKey();
  loadGolf(false);
  bar.clock.setRange(0, golf.duration);
  bar.setWarp(golf.warp()); bar.setMarks(golf.marks());
  camRow($('#swingCams'), ['face', 'dtl', 'target', 'overhead', 'impact'], true);
  overlayRow();
  const m = pos && golf.marks().find(x => x.id === pos); // a position this swing does not have (P3 of a chip) shows the swing instead
  if (m) {
    clock.pause(); clock.seek(m.t);
    golf.camMode = 'fixed'; curCam = POS_CAM[pos] || 'face'; stage.goTo(curCam);
    $('#swingCams')._sync();
    renderPosition(pos);
  } else {
    if (fresh || swingEntered !== S.loadedKey) { golf.camMode = 'auto'; golf.snapCam = true; clock.seek(0); clock.setSpeed(1); clock.play(); swingEntered = S.loadedKey; $('#swingCams')._sync(); }
    renderSwingPanel();
  }
  const hint = $('#dragHint'); hint.style.opacity = hinted ? 0 : 1; if (!hinted) setTimeout(() => hint.style.opacity = 0, 1200); hinted = true; // shown once, and gone before the club moves far: on a phone it sits over the golfer
}
function renderSwingPanel() {
  const p = $('#swingPanel'); p.textContent = '';
  const head = el('div'); head.append(el('span', 'eyebrow', 'The ideal swing for'), el('h2', null, setupLabel())); p.append(head);
  const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
  const body = el('div'); body.id = 'tabBody';
  [['setup', 'Setup'], ['positions', 'Positions'], ['shot', 'Shot'], ['ask', 'Ask Claude']].forEach(([id, lab]) => {
    const b = el('button', null, lab); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.tab === id));
    b.onclick = () => { S.tab = id; renderSwingPanel(); }; tabs.append(b);
  });
  p.append(tabs, body);
  if (S.tab === 'setup') renderSetupTab(body);
  if (S.tab === 'positions') renderPositionsTab(body);
  if (S.tab === 'shot') renderShotTab(body);
  if (S.tab === 'ask') { const c = golfChat(); c.setKey(setupKey()); body.append(c.el); }
  const row = el('div', 'btnrow');
  const again = el('button', 'btn cta'); again.type = 'button'; again.innerHTML = icon('M12 5a7 7 0 1 1-6.6 4.7') + 'Watch again';
  again.onclick = () => { swingEntered = null; showSwing(null); };
  const change = el('button', 'btn'); change.type = 'button'; change.textContent = 'Change setup'; change.onclick = () => go('golf');
  row.append(again, change); p.append(row);
}
function setupItems() {
  const s = S.setup, P = golf.sw.P, club = P.club, part = P.part, fam = part ? { ...CLUB_SETUP[club.type], ...part.setup } : CLUB_SETUP[club.type], ter = P.ter, ts = ter.setup || {};
  const items = [];
  const add = (k, v, why) => items.push({ k, v, why });
  const bp = P.ballPos * 39.37;
  const bpTxt = Math.abs(bp) < 0.4 ? 'Centre of the stance' : `${Math.abs(bp).toFixed(1)} in ${bp > 0 ? 'forward of' : 'behind'} centre`;
  const bpWhy = [ts.ballPosAdd ? (ts.ballPosAdd > 0 ? 'Moved forward for this lie.' : ter.fx?.attackAdd > 0 ? `Moved back a touch so the club meets the ball before the ${ter.id === 'fwbunker' ? 'sand' : 'ground'}.` : 'Moved back for a cleaner, descending strike.') : '', s.slope === 'up' ? 'Slightly forward on an upslope.' : s.slope === 'down' ? (s.terrain === 'gsbunker' ? 'A little less so on a downslope, so the club still enters the sand behind the ball.' : 'Back on a downslope so you catch the ball first.') : ''].filter(Boolean).join(' ');
  add('Ball', Math.abs(bp) < 0.4 && /^Centre of the stance/.test(fam.ball) ? `${fam.ball}.` : `${fam.ball}. Here: ${bpTxt[0].toLowerCase() + bpTxt.slice(1)}.`, bpWhy); // do not say centre twice
  add('Stance', `${fam.stance} (${Math.round(P.stance * 39.37)} in between the heels)${P.stanceOpen + (P.feetOpen || 0) ? `, ${P.feetOpen ? 'feet ' : ''}open about ${P.stanceOpen + (P.feetOpen || 0)}° to the target` : ''}.`, s.slope === 'below' ? 'Wider for balance with the ball below your feet.' : ts.dig ? 'Wiggle the feet into the sand for a stable base.' : '');
  add('Weight', ts.weightLead ? `${Math.round(ts.weightLead * 100)}% on the lead foot, and keep it there.` : part && s.slope !== 'up' ? fam.weight + '.' : s.slope === 'up' ? 'More on the trail (downhill) foot, matching the slope.' : s.slope === 'down' ? 'More on the lead (downhill) foot.' : fam.weight, ts.weightLead || s.slope === 'up' ? 'Changed for this lie.' : s.slope === 'down' ? (part ? 'The downslope adds to it.' : 'Changed for this lie.') : '');
  add('Posture', `${fam.posture}. Spine tilted about ${Math.round(P.tau)}° forward.`, s.slope === 'above' ? 'Stand taller: the ball is closer to your hands.' : s.slope === 'below' ? 'Bend more from the hips and knees to get down to the ball.' : s.slope === 'up' || s.slope === 'down' ? 'Shoulders tilted to match the slope.' : '');
  const choke = P.gripDown > 0.004;
  add('Grip', choke ? (/^Choke down an inch /.test(ts.grip || '') ? `Choke down about ${(P.gripDown / IN).toFixed(1)} in ${ts.grip.replace(/^Choke down an inch /, '')}` : `Choke down about ${(P.gripDown / IN).toFixed(1)} in.${ts.grip ? ' ' + ts.grip : ''}`) : ts.grip || 'Neutral grip, light-to-medium pressure.', choke ? (part && !ter.setup?.gripDown ? 'A shorter club is easier to control on a short swing.' : ter.setup?.gripDown ? 'Shortens the club to match the lie.' : 'Changed for the trajectory you picked.') : '');
  { const a = clubAt('P1'); if (a) add('Hands', `${Math.abs(a.ahead) < 0.3 ? 'Level with the ball' : `${Math.abs(a.ahead).toFixed(1)} in ${a.ahead > 0 ? 'ahead of' : 'behind'} the ball`}, ${a.high < a.hip - 3.5 ? 'in front of the thighs' : 'in front of the belt'}. ${Math.abs(a.lean) < 0.8 ? 'The shaft does not lean either way.' : `The shaft leans ${Math.round(Math.abs(a.lean))}° ${a.lean > 0 ? 'toward' : 'away from'} the target.`}`, ''); }
  const ydAt = d => Math.abs(Math.tan(d * Math.PI / 180) * golf.lay.pin / YD).toFixed(0), sideOf = d => d > 0 ? 'right' : 'left';
  const slopeWhy = s.slope === 'flat' ? '' : `The ${s.slope === 'above' ? 'face points left with the ball above your feet' : s.slope === 'below' ? 'face points right with the ball below your feet' : 'slope pushes the ball off line'}.`;
  if (shapingAllowed(s) && s.shape !== 'straight') { // body along the swing path, face between the body line and the pin
    const between = P.faceAim * P.bodyAim > 0 && Math.abs(P.faceAim) < Math.abs(P.bodyAim), pin = golf.lay.kind === 'fairway' ? 'target' : 'pin';
    add('Aim', `Feet, hips and shoulders about ${ydAt(P.bodyAim)} yd ${sideOf(P.bodyAim)} of the ${pin} (the white stick shows your body line). Clubface about ${ydAt(P.faceAim)} yd ${sideOf(P.faceAim)} of the ${pin}${between ? `, between your body line and the ${pin}` : ''}.`, (`The ball starts close to where the face points and curves back toward the ${pin}. ` + slopeWhy).trim());
  } else if (+ydAt(P.aim) >= 1) add('Aim', `About ${ydAt(P.aim)} yd ${sideOf(P.aim)} of the pin (the white stick shows your body line).`, slopeWhy);
  else add('Aim', part && P.feetOpen ? 'Feet a little open to the target line (white stick). Shoulders, swing and clubface stay square to it (yellow stick). The open feet make room for the arms to swing through.' : P.stanceOpen ? 'Body open to the left, clubface open to the right. The face sends the ball at the pin.' : 'Feet, hips and shoulders parallel to the target line (yellow stick).', '');
  const lowTraj = shapingAllowed(s) && ((trajFor(club) || { opts: [] }).opts.find(o => o.id === s.traj) || {}).swingLen < 1, punch = ts.finishLen < 1, lenLie = ((ts.swingLen || 1) < 1 && !punch) || s.slope !== 'flat';
  const lenWhy = [lenLie ? 'for balance' : '', punch ? 'to punch the ball out' : lowTraj ? 'to keep the flight down' : ''].filter(Boolean).join(' and ') || 'for balance'; // why the swing is shorter: balance on the lie, a punch out of a divot, a low shot, or two of them
  add('Swing', part ? fam.thought + '.' + (ts.swing ? ' From this lie: ' + ts.swing : '') : ts.swing || fam.thought + '.', [ts.steep ? 'Steeper swing.' : '', P.swingLen < 0.97 ? `About ${Math.round(P.swingLen * 100)}% length ${lenWhy}.` : ''].filter(Boolean).join(' '));
  add('Tempo', part ? `Shorter and smoother than a full swing: back ${golf.sw.Tb.toFixed(2)} s, down ${golf.sw.Td.toFixed(2)} s (${(golf.sw.Tb / golf.sw.Td).toFixed(1)}:1). Never slow down into the ball.` : `3:1 tempo, back to down. Backswing ${golf.sw.Tb.toFixed(2)} s, downswing ${golf.sw.Td.toFixed(2)} s.`, part ? 'Short-game tempo is nearer 2:1 than the 3:1 of a full swing.' : '');
  if (part) { try { const e = expected(s); add('Distance', part.id === 'chip' ? `Carries about ${Math.max(1, Math.round(e.carry / YD))} yd, then rolls the rest of the ${Math.round(e.total / YD)} yd to the hole. Less loft means less air and more roll.` : `Carries about ${Math.round(e.carry / YD)} yd and finishes about ${Math.round(e.total / YD)} yd away${part.id === 'half' ? `, roughly ${Math.round(100 * part.carryFrac)}% of the full ${club.name.toLowerCase()}` : ''}.`, 'From the launch model for this club and swing length.'); } catch {} }
  if (s.terrain === 'gsbunker' || s.terrain === 'fwbunker') add('Rule', 'Hover the club above the sand at address: touching the sand in a bunker before the stroke is a penalty (Rule 12.2b).', '');
  if (club.type === 'driver' && fam.tee) { const lowTee = shapingAllowed(s) && s.traj === 'low'; add('Tee', lowTee ? 'About half an inch lower than usual, so less of the ball sits above the crown.' : fam.tee + '.', lowTee ? 'Changed for the trajectory you picked.' : ''); }
  if (shapingAllowed(s)) {
    const shp = SHAPES.find(x => x.id === s.shape) || SHAPES[0], tf = trajFor(club), tr = tf && tf.opts.find(o => o.id === s.traj);
    const mine = (() => { try { return expected({ ...s, aim: P.aim }); } catch { return null; } })();
    if (shp.id !== 'straight') add('Shape', shp.how + (mine ? ` Starts about ${Math.abs(Math.round(Math.tan(mine.launch.dir * Math.PI / 180) * mine.carry / YD))} yd ${mine.launch.dir > 0 ? 'right' : 'left'} of the target line and curves back.` : ''), 'Changed for the shape you picked.');
    // say what the carry does and what the total does: a low shot carries shorter but can finish level or longer
    const refOf = st => { try { return reference(st); } catch { return null; } }, rm = refOf(s), rs = refOf({ ...s, shape: 'straight', traj: 'normal' }); // the same numbers the Shot tab shows
    const dCar = rm && rs ? (rm.carry - rs.carry) / YD : 0, dRun = rm && rs ? (rm.total - rs.total) / YD : 0, far = d => `${Math.round(Math.abs(d))} yd ${d < 0 ? 'shorter' : 'longer'}`;
    const dist = Math.abs(dCar) >= 3 ? ` Carries about ${far(dCar)} than the stock shot` + (Math.abs(dRun - dCar) < 3 ? '.' : Math.abs(dRun) < 3 ? ', then runs out to about the same total.' : `, then runs out to finish about ${far(dRun)}.`) : Math.abs(dRun) >= 3 ? ` Finishes about ${far(dRun)} than the stock shot.` : '';
    if (tr && tr.id !== 'normal') add(tf.label, tr.how + dist, 'Changed for the trajectory you picked.');
  }
  if (s.terrain !== 'gsbunker' && (s.slope === 'up' || s.slope === 'down' || ter.fx?.speedMul < 0.98 || ter.fx?.launchAdd)) {
    try {
      // the pin sits where a clean strike from this lie finishes, so its distance against the flat-fairway total is how the lie plays
      const flat = { ...s, slope: 'flat', terrain: s.terrain === 'tee' ? 'tee' : 'fairway' }, here = golf.lay.pin, ref = layout(flat).pin, dy = (here - ref) / YD;
      // off a downslope or out of a divot the ball flies shorter and then runs past the flat-lie spot: say both, as the Shot tab gives the carry
      const dc = (reference(s).carry - reference(flat).carry) / YD, far = d => `${Math.round(Math.abs(d))} yd ${d < 0 ? 'shorter' : 'longer'}`;
      if (Math.abs(dy) >= 4) { const n = Math.abs(dy) / 11; add('Distance', `${Math.abs(dc) >= 3 && dc * dy < 0 ? `Carries about ${far(dc)} than from a flat fairway lie, then runs out to finish about ${far(dy)}` : `Plays about ${far(dy)} than from a flat fairway lie`}: ${n < 0.75 ? `half a club ${dy < 0 ? 'more' : 'less'}` : `take ${Math.round(n)} club${Math.round(n) > 1 ? 's' : ''} ${dy < 0 ? 'more' : 'less'}`}.`, 'From the launch model for this lie.'); }
    } catch (e) { /* model unavailable */ }
  }
  const sl = SLOPE_SETUP[s.slope];
  if (sl) add('Expect', sl.flight, '');
  else if (ter.id === 'firstcut' || ter.id === 'rough') add('Expect', 'Less spin than from the fairway, because grass gets between the face and the ball. It stops less quickly when it lands.', '');
  else if (ter.id === 'divot') add('Expect', 'Lower flight with less spin and more run.', '');
  return items;
}
function renderSetupTab(body) {
  const ul = el('ul', 'check');
  const items = setupItems();
  items.forEach(it => { const li = el('li', it.why ? 'adj' : ''); li.append(el('b', null, it.k)); const d = el('div', null, it.v); if (it.why) d.append(el('span', 'why', it.why)); li.append(d); ul.append(li); });
  body.append(ul);
  if (items.some(it => it.why)) body.append(el('p', 'note', 'Highlighted rows change because of the lie or the shot you picked.'));
}
function renderPositionsTab(body) {
  const ul = el('ul', 'pos');
  golf.marks().filter(m => m.id && m.id !== 'land' && m.id !== 'rest').forEach(m => {
    const li = el('li'); const b = el('button'); b.type = 'button';
    b.append(el('span', 'pid', m.id === 'top' ? 'Top' : m.id), el('span', 'pn', m.label), el('span', 'muted', `${m.t.toFixed(2)}s`));
    b.onclick = () => go('golf-pos-' + m.id); li.append(b); ul.append(li);
  });
  body.append(ul);
  body.append(el('p', 'note', 'Open a position to freeze it and see the numbers. Shift + arrow keys also jump between positions.'));
}
function measures(t, id) {
  const s = golf.sw.sample(t); const o = [], c = clubAt(id), P = golf.sw.P;
  if (c) {
    const top = id === 'P4' || id === 'top', near = id === 'P1' || id === 'P7', ball = ['P1', 'P6', 'P7', 'P8'].includes(id) || (id === 'top' && Math.abs(c.ahead) < 9);
    o.push(['Hands', handsHigh(c) + (ball ? `, ${Math.abs(c.ahead) < 0.3 ? 'level with the ball' : `${Math.abs(c.ahead).toFixed(1)} in ${c.ahead > 0 ? 'ahead of' : 'behind'} the ball`}` : top && c.overTrail > 2 ? `, about ${Math.round(c.overTrail)} in above the trail shoulder` : '')]);
    const toward = Math.abs(c.point) < 90;
    o.push(['Shaft', near ? (Math.abs(c.lean) < 0.8 ? 'Upright seen from the front: no lean' : `Leans ${Math.round(Math.abs(c.lean))}° ${c.lean > 0 ? 'toward' : 'away from'} the target`)
      : Math.abs(c.up) <= 7 ? `Parallel to the ground, pointing ${toward ? 'toward' : 'away from'} the target`
      : c.up > 0 ? (top && toward ? `${Math.round(c.up)}° short of parallel` : `Points up, ${Math.round(c.up)}° above level`) : `Points down, ${Math.round(-c.up)}° below level`]);
    if (id !== 'P9' && id !== 'P10') o.push(['Wrists', `${Math.round(c.armShaft / 5) * 5}° between the lead arm and the shaft${c.armShaft > 150 ? ' (nearly in line)' : c.armShaft < 100 ? ' (fully hinged)' : ''}`]);
    const fo = `${Math.abs(P.faceOpen).toFixed(1).replace('.0', '')}° ${P.faceOpen > 0 ? 'open' : 'closed'}`, set = !P.faceOpen ? '' : ` Set ${fo} for this shot.`;
    let face;
    if (near) { const r = id === 'P7' ? plan() : null, aim = lineOff(), f = r ? r.face + aim : P.bodyAim - P.stanceOpen + P.faceOpen, pth = r ? r.path + aim : P.bodyAim - P.stanceOpen;
      const ftp = f - pth, to = id === 'P7' ? 'the swing path' : 'your body line';
      face = (Math.abs(f) < 0.5 ? 'Square to the target line' : `Points ${Math.abs(f).toFixed(1)}° ${f > 0 ? 'right' : 'left'} of the target`) + (Math.abs(ftp) < 0.5 ? '' : `, ${Math.abs(ftp).toFixed(1)}° ${ftp > 0 ? 'open' : 'closed'} to ${to}`) + '.'
        + (id === 'P1' && P.ter.id === 'rough' && P.faceOpen > 0 ? ' Opened a touch because the grass will shut it on the way through.' : ''); }
    else if (id === 'P10') face = '';
    else if (!top && Math.abs(c.up) <= 12) face = `Toe ${c.toeUp > 0 ? 'up' : 'down'}${Math.abs(c.toeUp) < 75 ? `, tipped about ${Math.round((90 - Math.abs(c.toeUp)) / 5) * 5}° from vertical` : ''}: flat to the back of the lead hand.` + set;
    else face = `Tilted about ${Math.round(Math.abs(c.faceUp) / 5) * 5}° toward the ${c.faceUp > 0 ? 'sky' : 'ground'}, flat to the back of the lead hand and forearm.` + set;
    if (face) o.push(['Clubface', face]);
  }
  o.push(['Shoulder turn', `${Math.round(Math.abs(s.chest))}° ${s.chest < -1 ? 'away from' : s.chest > 1 ? 'toward' : 'square to'} target`]); o.push(['Hip turn', `${Math.round(Math.abs(s.hip))}° ${s.hip < -1 ? 'closed' : s.hip > 1 ? 'open' : 'square'}`]); // the rows are measured along the slope; at address say what the slope itself does to the weight
    const low = P.rigTilt > 0 ? 'trail' : 'lead', onSlope = id === 'P1' && P.rigTilt;
    o.push(['Weight shift', Math.abs(s.sway) < 0.005 ? 'Centred' + (onSlope ? ` between the feet, which on this slope puts more weight on the ${low} (downhill) foot` : '')
      : `${(Math.abs(s.sway) * 39.37).toFixed(1)} in ${s.sway > 0 ? 'toward' : 'away from'} the target` + (!onSlope ? '' : (s.sway > 0) === (P.rigTilt < 0) ? ', and the slope adds to it' : `, though the slope still leaves more weight on the ${low} (downhill) foot`)]);
  const ti = golf.trailTimes; const i = Math.round((t - ti[0]) * 240); // the trail is sampled 240 times a second
  if (i > 1 && i < ti.length - 1) { const pts = golf.trail.geometry.attributes.position; const a = new THREE.Vector3().fromBufferAttribute(pts, i - 1), b = new THREE.Vector3().fromBufferAttribute(pts, i + 1); const mph = a.distanceTo(b) / (ti[i + 1] - ti[i - 1]) / 0.44704; const k = golf.animSpeed > 1 ? plan().cs / golf.animSpeed : 1; o.push(['Clubhead speed', mph * k < 5 ? 'Nearly still (changing direction)' : `${Math.round(mph * k)} mph`]); } // the animation's speed profile, scaled so impact reads the club speed of a clean strike
  return o;
}
function renderPosition(id) {
  const p = $('#swingPanel'); p.textContent = '';
  const ms = golf.marks().filter(m => m.id && m.id !== 'land' && m.id !== 'rest');
  const i = ms.findIndex(m => m.id === id), m = ms[i];
  const head = el('div'); head.append(el('span', 'eyebrow', setupLabel()), el('h2', null, `${id === 'top' ? '' : id + ' '}${m.label}`)); p.append(head);
  p.append(el('p', null, m.note || ''));
  const extra = positionExtra(id); if (extra) p.append(el('p', 'note', extra));
  const ul = el('ul', 'check'); measures(m.t, id).forEach(([k, v]) => { const li = el('li'); li.append(el('b', null, k), el('div', null, v)); ul.append(li); }); p.append(ul);
  const row = el('div', 'btnrow');
  const prev = el('button', 'btn'); prev.type = 'button'; prev.innerHTML = icon('M15 18l-6-6 6-6') + 'Previous'; prev.disabled = i <= 0; prev.onclick = () => go('golf-pos-' + ms[i - 1].id);
  const next = el('button', 'btn'); next.type = 'button'; next.innerHTML = 'Next' + icon('M9 6l6 6-6 6'); next.disabled = i >= ms.length - 1; next.onclick = () => go('golf-pos-' + ms[i + 1].id);
  const play = el('button', 'btn cta'); play.type = 'button'; play.textContent = 'Play from here'; play.onclick = () => { clock.setSpeed(0.25); clock.play(); };
  row.append(prev, next, play); p.append(row);
  p.append(el('p', 'kbd', 'Back returns to the full swing. Drag the 3D view to see this position from any side.'));
  const c = golfChat(); c.setKey(setupKey()); p.append(c.el);
}
function positionExtra(id) {
  const P = golf.sw.P, c = P.club;
  if (id === 'P1') return `With the ${c.name.toLowerCase()}, the golfer stands ${Math.round(golf.sw.dz * 39.37)} in from the ball line with the spine tilted ${Math.round(P.tau)}°.`;
  if (id === 'P4') { // say what the picture shows: a shortened swing or a shorter club stops short of parallel
    const c4 = clubAt('P4'), full = c4 && Math.abs(c4.up) <= 7, kind = { driver: 'the driver', wood: 'a fairway wood', hybrid: 'a hybrid' }[c.type];
    if (full) return `With ${kind || 'this club'} the shaft reaches about parallel to the ground and points at the target.`;
    if (P.swingLen < 0.97) return 'This setup shortens the swing, so the shaft stops well short of parallel.';
    return c.type === 'wedge' ? 'Wedges stop short of parallel: control matters more than speed.' : c.type === 'iron' ? 'Irons stop a little short of parallel.' : `With ${kind || 'this club'} the shaft stops a little short of parallel.`;
  }
  if (id === 'P7' && S.setup.terrain === 'gsbunker') return 'The club enters the sand an inch or two behind the ball and keeps moving under it. The low point is under the ball, not in front of it, and the face never touches the ball.';
  if (id === 'P7' && P.part) return `The club is still travelling down at about ${Math.round(Math.abs(plan().attack))}° when it meets the ball, so the low point is just in front of it.` + slopeAttackNote(' Here the angle is measured along the %s.');
  if (id === 'P7') { const a = plan().attack, dn = `${Math.abs(a).toFixed(1)}° ${a < 0 ? 'down' : 'up'}`, stock = Math.abs(a - c.tour[4]) < 0.05, lie = (terrainById(S.setup.terrain).fx || {}).attackAdd || 0;
    return c.type === 'driver' ? (a > 0.3 ? `Teed forward, the driver meets the ball just after the low point, travelling ${dn}.` : `The driver sweeps the ball off the tee with a nearly level strike, ${dn} here.`) + (stock ? ' That is the Tour average.' : ` The Tour average for a stock drive is ${Math.abs(c.tour[4])}° down.`)
      : `The club is still travelling ${dn} when it meets the ball, so the low point is in front of it.` + (stock ? ' That is the Tour average with this club.'
        : lie ? ` That is about ${Math.abs(lie)}° ${lie < 0 ? 'steeper' : 'shallower'} than the Tour average for a stock shot with this club (${Math.abs(c.tour[4])}° down): from this lie ${lie < 0 ? 'the club has to get down to the ball before the ground or the grass gets in the way' : 'the ball is picked clean off the surface'}.`
          : ` The Tour average for a stock shot with this club is ${Math.abs(c.tour[4])}° down.`) + slopeAttackNote(' Here the angle is measured along the %s.'); }
  return '';
}
// On an uphill or downhill lie the swing follows the ground, so the attack angle is given along the slope. A launch
// monitor measures from level, so its reading differs by up to the angle of the slope.
function slopeAttackNote(lead) {
  const sl = S.setup.slope, up = sl === 'up'; if (!up && sl !== 'down') return '';
  const deg = (SEVERITY.find(v => v.id === S.setup.sev) || SEVERITY[1]).deg;
  return lead.replace('%s', `${deg}° ${up ? 'upslope' : 'downslope'}`) + ` A launch monitor measures from level, so on this lie it reads more ${up ? 'upward' : 'downward'}, by up to ${deg}°.`;
}
function fmtYd(m) { return `${Math.round(m / YD)}`; }
function renderShotTab(body) {
  const sh = golf.shot, P = golf.sw.P, lay = golf.lay;
  const wrap = el('div', 'shot'); body.append(wrap);
  const sec = (...kids) => { const s = el('div', 'sec'); s.append(...kids); wrap.append(s); return s; };
  const short = ['pitch', 'chip'].includes(swingFor(S.setup).id);
  // the ideal shot for this setup: where it finishes, then the four headline numbers
  const outcome = el('div', 'result'), fin = el('div');
  fin.append(el('span', 'lab', 'Finishes'), el('span', 'pill good', lay.kind === 'fairway' ? 'In the fairway, at the marker' : 'On the green, beside the hole')); outcome.append(fin);
  const big = el('div', 'big');
  const cell = (v, l) => { const d = el('div'); d.append(el('b', null, v), el('span', 'lab', l)); return d; };
  const cv = sh.curve / YD;
  big.append(cell(fmtYd(sh.carry), 'carry yd'), cell(fmtYd(sh.total), 'total yd'), cell(`${Math.round(sh.apex / 0.3048)}`, 'peak ft'), cell(Math.abs(cv) < 0.5 ? '0' : `${Math.round(Math.abs(cv))}${cv > 0 ? 'R' : 'L'}`, 'curve yd'));
  sec(outcome, big, el('p', 'note', 'The ideal shot for this setup. Every swing in the lab goes to plan, so the same setup always plays the same shot.'));
  // strike: where on the face the ball meets the club
  const sand = lay.kind === 'bunker', type = P.club.type;
  const card = el('div', 'strike'), txt = el('div', 'txt'), keys = el('div', 'keys');
  const key = (cls, label) => { const k = el('span'); k.append(el('i', cls), document.createTextNode(label)); keys.append(k); };
  key('k-sweet', 'Sweet spot'); if (sand) key('k-sand', 'Sand');
  txt.append(el('span', 'lab', 'Strike on the clubface'), el('b', null, sand ? 'Sand first' : 'Middle of the face'), el('p', null, strikeNote(sand, specialShot(S.setup), terrainById(S.setup.terrain).fx)), keys);
  card.append(clubface(type, sand), txt);
  wrap.append(card);
  const x = sh.shot, aim = lineOff(); // face and path are reported from the target line, as a launch monitor does
  const side = (v, pos = 'right', neg = 'left') => Math.abs(v) < 0.05 ? '0°' : `${Math.abs(v).toFixed(1)}° ${v > 0 ? pos : neg}`;
  // clubface at impact: where the face points, where the club travels, and what the ball does with the difference
  const face = x.face + aim, path = x.path + aim, ftp = x.face - x.path, start = x.dir;
  const dcard = el('div', 'strike'), dtxt = el('div', 'txt'), dkeys = el('div', 'keys');
  [['k-path', 'Club path'], ['k-face', 'Clubface'], ['k-flight', 'Ball flight']].forEach(([c, l]) => { const k = el('span'); k.append(el('i', c), document.createTextNode(l)); dkeys.append(k); });
  dtxt.append(el('span', 'lab', 'Clubface at impact'), el('b', null, Math.abs(ftp) < 0.75 ? 'Square to the swing path' : `${Math.abs(ftp).toFixed(1)}° ${ftp > 0 ? 'open' : 'closed'} to the swing path`),
    el('p', null, sand ? 'The club swings left along the open stance with the face open to it. The sand throws the ball out between the two, close to the target line.' : `The ball starts ${Math.abs(start) < 0.5 ? 'at the target' : side(start) + ' of the target'}, ${Math.abs(ftp) < 0.05 ? 'where the face points, and flies straight' : Math.abs(ftp) < 0.75 ? 'where the face points, and flies nearly straight' : `between the face and the path but nearer the face, then curves ${ftp > 0 ? 'right' : 'left'}`}.`), dkeys);
  dcard.append(delivery(face, path, start, Math.atan2(sh.offline, Math.max(1, sh.total)) * 180 / Math.PI), dtxt);
  const s1 = sec(dcard, cmpTable([['Face angle', side(face)], ['Club path', side(path)], ['Face to path', side(ftp, 'open', 'closed')], ['Attack angle', side(x.attack, 'up', 'down')]]));
  s1.append(el('p', 'note', 'Right and left are measured from the target line, the way a launch monitor reports them. A path to the right is in-to-out.' + slopeAttackNote(' The attack angle here is measured along the %s.')));
  // hands: where they are when the club meets the ball, against where they started
  const a1 = clubAt('P1'), a7 = clubAt('P7');
  if (a1 && a7) {
    const ahead = v => Math.abs(v) < 0.3 ? 'Level with it' : `${Math.abs(v).toFixed(1)} in ${v > 0 ? 'ahead' : 'behind'}`, lean = v => Math.abs(v) < 0.8 ? 'None' : `${Math.round(Math.abs(v))}° ${v > 0 ? 'toward' : 'away from'} target`, dh = a7.high - a1.high;
    const hh = el('h3', null, 'Hands at impact');
    sec(hh, cmpTable([['Hands to the ball', ahead(a1.ahead), ahead(a7.ahead)], ['Shaft lean', lean(a1.lean), lean(a7.lean)], ['Hands height', handsHigh(a1), Math.abs(dh) < 0.4 ? 'Same' : `${Math.abs(dh).toFixed(1)} in ${dh > 0 ? 'higher' : 'lower'}`]], ['Address', 'Impact']),
      el('p', 'note', sand ? 'Less forward lean than the same wedge from grass, so the club keeps its loft and bounce and slides through the sand under the ball.' : a7.lean > 5 ? 'The hands lead the clubhead into the ball. That takes loft off the face and puts the low point of the swing in front of the ball.' : 'The hands are only just ahead of the clubhead, so the club sweeps the ball away with its full loft.'));
  }
  // launch and flight numbers to practise toward with a shot tracker
  const th = el('h3', null, 'Numbers for a shot tracker'), ft = m => `${Math.round(m / 0.3048)} ft`, rpm = v => `${(Math.round(v / 10) * 10).toLocaleString()} rpm`;
  const s2 = sec(th, cmpTable([
    ['Club speed', `${Math.round(x.cs)} mph`], ['Ball speed', `${Math.round(x.ball)} mph`], ...(sand ? [] : [['Smash factor', (x.ball / x.cs).toFixed(2)]]), ['Launch angle', `${x.launch.toFixed(1)}°`],
    ['Spin', rpm(x.spin)], ['Carry', `${fmtYd(sh.carry)} yd`], ['Total', `${fmtYd(sh.total)} yd`], ['Peak height', ft(sh.apex)], ['Landing angle', `${Math.round(sh.landAngle)}°`],
  ]));
  s2.append(el('p', 'note', `What this setup produces when the swing goes to plan${S.setup.carry && !short && !sand ? `, scaled to your ${S.setup.carry} yd ${P.club.name.toLowerCase()}` : ''}. Compare the numbers with your own readings.` + (lay.carryRef && !short ? (() => { const diff = (sh.carry - lay.carryRef) / YD, dr = Math.round(diff) || 0; const dt = Math.round((sh.total - layout({ ...S.setup, slope: 'flat', terrain: S.setup.terrain === 'tee' ? 'tee' : 'fairway' }).pin) / YD) || 0; return Math.abs(dr) < 2 ? '' : ` From this lie it carries ${Math.abs(dr)} yd ${dr < 0 ? 'less' : 'more'} than from a flat fairway${dr * dt < 0 && Math.abs(dt) >= 4 ? `, then runs out to finish ${Math.abs(dt)} yd ${dt < 0 ? 'shorter' : 'longer'}` : ''}.${dr < -6 && S.setup.slope === 'up' ? ' That is why you take more club on an upslope.' : ''}`; })() : '')));
}
// The launch numbers for the loaded setup (sims/golf/physics.js reference), and how far the target line is from the
// line the launch model measures face and path from: the golfer's aim plus the turn an up or downslope gives both.
function plan() { if (S.planKey !== S.loadedKey || !S.plan) { S.plan = reference({ ...S.setup, aim: golf.sw.P.aim }); S.planKey = S.loadedKey; } return S.plan; }
function lineOff() { return golf.lay.kind === 'bunker' ? 0 : golf.sw.P.aim + (plan().dir || 0); }
// A table of numbers: one value a row, or two side by side under headings (address and impact).
function cmpTable(rows, heads) {
  const t = el('div', heads ? 'cmp' : 'cmp one');
  if (heads) { const h = el('div', 'head'); h.append(el('span'), el('span', 'lab', heads[0]), el('span', 'lab', heads[1])); t.append(h); }
  rows.forEach(([k, a, b]) => { const r = el('div'); r.append(el('span', null, k), el('b', null, a)); if (heads) r.append(el('b', null, b)); t.append(r); });
  return t;
}
// Hands, shaft and clubface of the 3D golfer at a named position, as plain numbers (inches and degrees).
// ahead: hands toward the target from the ball. lean: shaft toward the target seen face-on. up: clubhead above the hands.
// point: where the shaft points seen from above (0 = at the target). faceUp / toeUp: tilt of the face and of the toe.
function clubAt(id) {
  const c = golf.posData && golf.posData[id]; if (!c) return null;
  const D = 180 / Math.PI, arm = c.hands.clone().sub(c.shL).normalize(), toe = c.cd.clone().cross(c.f);
  return { ahead: c.hands.x / IN, high: c.hands.y / IN, hip: c.hip.y / IN, sho: (c.shL.y + c.shR.y) / 2 / IN, top: c.top.y / IN, overTrail: (c.hands.y - c.shR.y) / IN,
    lean: Math.atan2(-c.cd.x, -c.cd.y) * D, up: Math.asin(c.cd.y) * D, point: Math.atan2(c.cd.z, c.cd.x) * D, armShaft: 180 - Math.acos(arm.dot(c.cd)) * D, faceUp: Math.asin(c.f.y) * D, toeUp: Math.asin(toe.y) * D };
}
function handsHigh(c) { const y = c.high; return y > c.top + 11 ? 'Above the head' : y >= c.top + 1 ? 'Head high' : y >= c.sho - 2 ? 'Shoulder high' : y >= c.hip + 5 ? 'Chest high' : y >= c.hip - 3.5 ? 'Hip high' : y >= c.hip - 10 ? 'Thigh high' : 'Knee high'; }
// Club delivery seen from above, target at the top: the club's path through the ball, the face, and the ball's flight.
// Real angles are a few degrees, so they are drawn larger (the caption says by how much).
function delivery(face, path, start, end) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), fig = el('figure', 'deliv');
  const add = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
  const k = Math.max(1, Math.min(5, Math.floor(36 / Math.max(1, Math.abs(face), Math.abs(path), Math.abs(start), Math.abs(end))))), bx = 90, by = 118;
  const at = (deg, len) => { const a = deg * k * Math.PI / 180; return [bx + Math.sin(a) * len, by - Math.cos(a) * len]; }, pt = p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  svg.setAttribute('viewBox', '0 0 180 150'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Seen from above with the target at the top: the club travels ${Math.abs(path).toFixed(1)}° ${path >= 0 ? 'right' : 'left'} of the target line, the face points ${Math.abs(face).toFixed(1)}° ${face >= 0 ? 'right' : 'left'} of it.`);
  add('line', { x1: bx, y1: 146, x2: bx, y2: 16, stroke: 'var(--muted)', 'stroke-width': 1.2, 'stroke-dasharray': '3 4' });
  const tg = add('text', { x: bx, y: 10, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 10, 'font-weight': 600, 'letter-spacing': '.08em', style: 'font-family:var(--f-label)' }); tg.textContent = 'TARGET';
  const p0 = at(path + 180 / k, 30), p1 = at(path, 34);
  add('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: 'var(--click)', 'stroke-width': 2.5, 'stroke-linecap': 'round' });
  { const a = path * k * Math.PI / 180, w = 5.5, l = 9, tx = Math.sin(a), ty = -Math.cos(a); add('path', { d: `M${pt(p1)}L${(p1[0] - tx * l - ty * w).toFixed(1)} ${(p1[1] - ty * l + tx * w).toFixed(1)}M${pt(p1)}L${(p1[0] - tx * l + ty * w).toFixed(1)} ${(p1[1] - ty * l - tx * w).toFixed(1)}`, stroke: 'var(--click)', 'stroke-width': 2.5, 'stroke-linecap': 'round', fill: 'none' }); }
  add('path', { d: `M${bx} ${by}Q${pt(at(start, 62))} ${pt(at(end, 100))}`, stroke: 'var(--cta)', 'stroke-width': 2.5, 'stroke-linecap': 'round', fill: 'none' });
  { const a = face * k * Math.PI / 180, nx = Math.sin(a), ny = -Math.cos(a), cx = bx - nx * 9, cy = by - ny * 9; add('line', { x1: cx - ny * 17, y1: cy + nx * 17, x2: cx + ny * 17, y2: cy - nx * 17, stroke: 'var(--ink)', 'stroke-width': 4.5, 'stroke-linecap': 'round' }); }
  add('circle', { cx: bx, cy: by, r: 5, fill: '#fff', stroke: 'var(--muted)', 'stroke-width': 1.2 });
  fig.append(svg, el('figcaption', 'note', k > 1 ? `From above. Angles drawn ${k}× larger.` : 'From above.'));
  return fig;
}
// A shaped or flighted shot is still struck in the middle of the face: what changes is how the face arrives.
// Returns the sentences that replace the stock "spin its loft is built for" line, or '' for the stock shot.
function specialShot(s) {
  if (!shapingAllowed(s)) return '';
  const shp = SHAPES.find(x => x.id === s.shape), tf = trajFor(clubById(s.club)), tr = tf && s.traj !== 'normal' && tf.opts.find(o => o.id === s.traj);
  let out = '';
  if (shp && shp.id !== 'straight') {
    const left = shp.face < shp.path, side = left ? 'left' : 'right', d = Math.abs(shp.face - shp.path);
    out += ` A ${shp.name.toLowerCase()} is not struck off-centre. The curve comes from the face pointing about ${d % 1 ? d.toFixed(1) : d}° ${side} of the swing path at impact, which tilts the ball's spin so it bends ${side}.`;
    if (shp.id === 'hook' && !tr) out += ' The closed face also takes loft off, so it flies lower with less backspin.';
    if (shp.id === 'slice' && !tr) out += ' The open face also adds loft, so it flies higher with more backspin and a little less speed.';
  }
  if (tr) {
    const up = (tr.launch || 0) > 0, sp = tr.spin || 1, spin = sp > 1.02 ? 'more spin' : sp < 0.98 ? 'less spin' : 'about the same spin';
    out += ` ${out ? 'The' : 'The middle is still the target for this shot: the'} ${up ? 'higher' : 'lower'} flight comes from how the club arrives (ball position, hands and angle of attack deliver ${up ? 'more' : 'less'} loft), so it launches ${up ? 'higher' : 'lower'} with ${spin}${(tr.ball || 1) < 0.99 ? ' and a little less speed' : ''}.`;
  }
  return out;
}
function strikeNote(sand, special, fx = {}) {
  // from grass, sand or a divot the same strike leaves with less spin: do not promise the fairway's numbers
  const lie = (fx.spinMul || 1) < 0.95 ? ` From this lie it leaves with less spin${(fx.speedMul || 1) < 0.98 ? ' and a little less speed' : ''} than the same strike from the fairway.` : '';
  return sand ? 'Sand first, on purpose. The club enters the sand behind the ball and the sand throws the ball out, so the face never touches it.'
    : 'The ball meets the sweet spot.' + (special || (lie ? ' It is still the strike you want.' : ' It gets all of the speed the club has to give and the spin its loft is built for.')) + lie;
}
// The clubface as the ball sees it (right-handed: toe on the left, heel and shaft on the right), with the sweet
// spot ringed. From greenside sand the face is drawn with the sand that sits between it and the ball.
function clubface(type, sand) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  const add = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const kind = type === 'driver' || type === 'wood' || type === 'hybrid' ? 'wood' : 'iron';
  const G = {
    iron: { face: 'M40 114C23 114 13 102 15 85L20 46C22 30 35 23 50 27L139 51C150 54 157 62 157 73L157 97C157 107 149 114 139 114Z', neck: 'M140 60L150 5L167 8L157 96Z', sweet: [88, 83] },
    wood: { face: 'M32 104C13 98 11 62 30 46C54 27 122 26 147 42C164 53 166 86 151 100C140 109 54 111 32 104Z', neck: 'M143 56L154 5L170 8L160 74Z', sweet: [88, 68] },
  }[kind];
  svg.setAttribute('viewBox', '0 0 180 132'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `The clubface seen from the ball, toe on the left. The sweet spot is in the middle of the face.${sand ? ' From sand the club hits the sand, not the ball.' : ' The ball is struck there.'}`);
  add('path', { d: G.face }, add('clipPath', { id: 'cfClip' }));
  add('path', { d: G.neck, fill: 'var(--line)', stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  add('path', { d: G.face, fill: 'var(--panel2)', stroke: 'var(--muted)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  const [sx, sy] = G.sweet;
  if (kind === 'iron') for (let y = 62; y <= 104; y += 7) add('line', { x1: 44, x2: 132, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1.5 });
  if (kind === 'wood') for (let y = 52; y <= 84; y += 8) { add('line', { x1: 34, x2: 62, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1.5 }); add('line', { x1: 114, x2: 142, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1.5 }); }
  if (sand) { // sand between the face and the ball
    const clip = add('g', { 'clip-path': 'url(#cfClip)' });
    add('rect', { x: 0, y: 58, width: 180, height: 132, fill: 'var(--warn)', opacity: 0.28 }, clip);
    for (let i = 0; i < 46; i++) add('circle', { cx: 18 + (i * 37) % 140, cy: 64 + (i * 23) % 54, r: 1.2, fill: 'var(--warn)', opacity: 0.75 }, clip);
  }
  add('circle', { cx: sx, cy: sy, r: 14, fill: 'none', stroke: 'var(--good)', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' });
  if (sand) add('circle', { cx: sx, cy: sy, r: 1.8, fill: 'var(--good)' });
  else add('circle', { cx: sx, cy: sy, r: 9.5, fill: 'var(--click)', opacity: 0.85, stroke: 'var(--panel)', 'stroke-width': 1.5 }); // the ball mark, on the sweet spot
  const tag = (x, anchor, t) => { const e = add('text', { x, y: 128, 'text-anchor': anchor, fill: 'var(--muted)', 'font-size': 10, 'font-weight': 600, 'letter-spacing': '.08em', style: 'font-family:var(--f-label)' }); e.textContent = t; };
  tag(14, 'start', 'TOE'); tag(166, 'end', 'HEEL');
  return svg;
}
// A marked position is a single instant. Once the motion has left address, the top or impact (which can be a long
// stretch on a chip, which marks only those), and once the golfer has finished and the ball is still in the air or rolling,
// the label names what is happening instead of the position already passed.
const BETWEEN = { P1: ['Backswing', 'Back', 0.04], P4: ['Downswing', 'Down', 0.04], top: ['Downswing', 'Down', 0.04], P7: ['Follow-through', 'Through', 0.04], P10: ['Ball in flight', 'In flight', 0.2], land: ['Ball rolling', 'Rolling', 0.3] };
function between(t, m) { const b = m && BETWEEN[m.id]; return b && active === 'golf' && t > m.t + b[2] ? b : null; }
function speedName() { return clock.speed === 1 ? 'Real speed' : ({ 0.5: '½×', 0.25: '¼×', 0.1: '⅒×' }[clock.speed] || clock.speed + '×') + ' speed'; }
clock.on(() => onTime(clock.t)); // speed changes while paused still update the HUD
function onTime(t) {
  if (active === 'golf' && golf.setup && route.startsWith('golf-')) {
    const h = $('#swingHud'); const m = bar.currentMark();
    h.textContent = ''; h.append(el('b', null, between(t, m) ? between(t, m)[0] : m ? m.label : 'Address'));
    const speeds = speedName();
    h.append(el('div', null, speeds + (t > golf.impactT ? ` · ball ${Math.round(golf.shot.shot.ball)} mph` : '')));
  }
  if (active === 'video') vid.onTime(t);
  if (active === 'mvideo' && mv) mv.onTime(t);
  if (active === 'spec' && (route.startsWith('sim-') || route.startsWith('premier-'))) {
    const h = $('#simHud'); const m = bar.currentMark(); h.textContent = ''; h.append(el('b', null, m ? m.label : spec.spec.title)); h.append(el('div', null, speedName()));
  }
}

// ---------- build with Claude ----------
let samplePromise = null, abortCtl = null;
function sampler() { if (!samplePromise) samplePromise = (window.claude && window.claude.use) ? window.claude.use('sample').catch(() => null) : Promise.resolve(null); return samplePromise; }
// Example requests: none repeats a premier sim, and several are everyday jobs rather than sports.
const EXAMPLES = [['🏈', 'Quarterback throwing a football, three-step drop and a 20-yard pass'], ['🏊', 'Freestyle swimming stroke, one full cycle'], ['⚽', 'Soccer penalty kick, right-footed, placed low left'], ['🏐', 'Volleyball spike approach and hit'], ['🏃', 'Sprint start out of the blocks'],
  ['📦', 'Lifting a heavy box from the floor with a safe back'], ['❄️', 'Shoveling snow without straining the back'], ['🖌️', 'Rolling paint onto a wall with a long-handled roller']];
function showBuild() {
  clock.pause(); useScene('spec');
  const ex = $('#askEx'); ex.textContent = '';
  EXAMPLES.forEach(([icon, t]) => { const b = chip('', null, false, () => { $('#ask').value = t; $('#ask').focus(); }); b.classList.add('ex'); const i = el('span', 'ico', icon); i.setAttribute('aria-hidden', 'true'); b.append(i, t); ex.append(b); });
  renderSimList();
  sampler().then(s => { $('#askAvail').textContent = s ? `Claude is available here. Building uses your own Claude usage, with ${prefsLabel()}. Change that under Claude settings at the foot of the home page.` : 'Claude is not reachable from this view (it needs the page open in claude.ai). You can still play the built-in sims.'; $('#askBtn').disabled = !s; if (!s) $('#askStatus').textContent = 'Building needs Claude, which isn\'t reachable from this view. Open the page in claude.ai to build new sims.'; });
}
function renderSimList() {
  const l = $('#simList'); l.textContent = '';
  S.sims.forEach((s, i) => { const b = el('button'); b.type = 'button'; b.append(el('span', 'pid', s.sport || 'Sim'), el('span', 'pn', s.title), el('span', 'muted', i === 0 ? 'Example, built with Claude' : (simMeta(i) && simMeta(i).importedAt ? 'Imported' : 'Built with Claude') + (versionsOf(rawSim(i)).length > 1 ? ` · ${versionsOf(rawSim(i)).length} versions` : ''))); b.onclick = () => go('sim-' + i); const li = el('li'); li.append(b); l.append(li); });
}
let lastFail = null; // the last build that gave no usable sim, kept so its raw answer can be copied for debugging
/**
 * Ask Claude for a sim and store it, reporting progress in `st`. Resolves to {index} of the sim, or {fail} (a failed-build
 * export, or null) when nothing usable came back. A request that already has a sim gets a new version of that sim, not a
 * second copy: `into` names the sim being rebuilt, otherwise the one with the same request is found.
 */
async function buildSim(q, st, { into = null, how = 'again' } = {}) {
  const sample = await sampler(); if (!sample) { st.className = 'status'; st.textContent = 'Claude is not reachable from this view.'; return { fail: null }; }
  abortCtl = new AbortController();
  st.className = 'status'; st.textContent = 'Thinking… Claude is working out the biomechanics.';
  const prompt = specPrompt(q), asked = claudeAsk(); let reply = '', raw, result = null;
  try {
    // a plain sample call, not sample.json: only its result says which model answered
    result = await sample(prompt, { ...modelOptions(asked), cache: false, signal: abortCtl.signal, onText: ({ text }) => { reply = text; st.textContent = `Writing the keyframes… ${text.length.toLocaleString()} characters so far.`; } });
    reply = (result && result.text) || reply;
    if (result && result.truncated) throw { code: 'invalid_json', message: 'The answer was cut short.', text: reply };
    raw = parseReply(reply);
    const clean = sanitizeSpec(raw);
    raw._meta = buildMeta({ request: q, prompt, asked, result, replyChars: reply.length });
    const key = simKey(raw); let i = into != null && S.sims[into] ? into : S.rawSims.findIndex(r => key != null && simKey(r) === key) + 1;
    if (i > 0) { S.rawSims[i - 1] = withVersion(S.rawSims[i - 1], raw, how); S.sims[i] = clean; }
    else { raw._meta.v = 1; raw._meta.how = 'build'; S.rawSims.push(raw); S.sims.push(clean); i = S.sims.length - 1; }
    saveSims(); const vs = versionsOf(rawSim(i)); st.textContent = `Built "${clean.title}"${vs.length > 1 ? `, version ${vs.find(x => x.current).v} of this sim` : ''}.`;
    renderSimList(); return { index: i };
  } catch (e) {
    st.className = e && e.code === 'refused' ? 'status' : 'status err';
    st.textContent = e && e.code === 'not_granted' ? 'Claude was not allowed for this page, so nothing was built.' : e && e.code === 'cancelled' ? 'Stopped.' : e && e.code === 'rate_limited' ? 'Claude is busy. Wait a minute and try again.' : e && e.code === 'invalid_json' ? 'Claude\'s answer was not a usable sim. Try again, or describe the motion more simply.' : (e && e.message) || 'Something went wrong building the sim.';
    const text = (e && typeof e.text === 'string' && e.text) || reply;
    return { fail: (text || raw !== undefined) && !(e && ['refused', 'cancelled', 'not_granted', 'rate_limited'].includes(e.code)) ? packFailure({ request: q, prompt, asked, result, error: st.textContent, reply: text, raw }) : null };
  }
}
$('#askBtn').onclick = async () => {
  const q = $('#ask').value.trim(); const st = $('#askStatus');
  if (!q) { st.textContent = 'Describe a motion first, or tap an example.'; return; }
  $('#askBtn').disabled = true; $('#stopBtn').hidden = false; $('#askDebug').hidden = true; lastFail = null;
  const r = await buildSim(q, st);
  $('#askBtn').disabled = false; $('#stopBtn').hidden = true;
  if (r.index != null) go('sim-' + r.index);
  else if (r.fail) { lastFail = r.fail; $('#askDebug').hidden = false; $('#askRawBtn').textContent = 'Copy what Claude wrote'; }
};
$('#askRawBtn').onclick = async () => { if (!lastFail) return; $('#askRawBtn').textContent = (await copyText(JSON.stringify(lastFail, null, 1))) ? 'Copied' : 'Copying is blocked in this view'; };
$('#stopBtn').onclick = () => abortCtl && abortCtl.abort();

// ---------- premier sims: the same tabbed panel as the Golf Swing Lab ----------
// A premier entry's `panel` (see lib/panel.js) supplies the Setup checklist, the Positions and the
// detail tab. Without one, the spec's own summary and moments fill Setup and Positions.
const premierEntry = id => PREMIER.find(p => p.id === id);
function premierPositions(id) {
  const e = premierEntry(id), s = PREMIER_SPECS[id];
  const own = e && e.panel && e.panel.positions;
  return own && own.length ? own : s.moments.map(m => ({ t: m.t, name: m.label, note: m.note, measures: [] }));
}
function cutTo(cam) { // a preset name, or a close-up {pos, target}
  if (!cam) return;
  if (typeof cam === 'string') { if (stage.presets[cam]) { curCam = cam; stage.goTo(cam); } }
  else if (Array.isArray(cam.pos) && Array.isArray(cam.target)) { stage.presets._cut = { label: 'Close-up', pos: cam.pos, target: cam.target }; curCam = null; stage.goTo('_cut'); }
  $('#simCams')._sync && $('#simCams')._sync();
}
let premierEntered = null;
const premierCam = s => stage.presets.best ? 'best' : s.camera.view; // a sim can name its own opening angle
function showPremier(id, pos) {
  const s = PREMIER_SPECS[id];
  useScene('spec'); mountStage('sim'); $('#barSlot2').append(bar.el);
  if (spec.spec !== s) spec.load(s);
  clock.setRange(0, s.duration); bar.setWarp(spec.warp());
  bar.setMarks(premierPositions(id).map(p => ({ t: p.t, label: p.name, kind: 'major', note: p.note, key: spec.keyMoment(p.t) })));
  camRow($('#simCams'), [...(stage.presets.best ? ['best'] : []), 'side', 'right', 'front', 'behind', 'overhead'], false);
  if (premierEntered !== id) { // first time in: play from the top at real speed. Tabs and positions keep the clock where it is.
    premierEntered = id; S.ptab = 'setup';
    curCam = premierCam(s); stage.goTo(curCam, { instant: true });
    if (pos == null) { clock.seek(0); clock.setSpeed(1); clock.play(); }
  }
  $('#simCams')._sync();
  if (pos != null) {
    const p = premierPositions(id)[pos];
    clock.pause(); clock.seek(p.t); cutTo(p.cam);
    renderPremierPosition(id, pos);
  } else renderPremierPanel(id);
}
function renderPremierPanel(id) {
  const s = PREMIER_SPECS[id], e = premierEntry(id), panel = e.panel || {};
  const p = $('#simPanel'); p.textContent = '';
  const head = el('div'); head.append(el('span', 'eyebrow', `${s.sport} · Premier`), el('h2', null, s.title)); p.append(head);
  const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
  const body = el('div'); body.id = 'ptabBody';
  const list = [['setup', 'Setup'], ['positions', 'Positions'], ...(panel.detail ? [['detail', panel.detail.label || 'Detail']] : []), ['ask', 'Ask Claude']];
  if (!list.some(([k]) => k === S.ptab)) S.ptab = 'setup';
  list.forEach(([k, lab]) => {
    const b = el('button', null, lab); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.ptab === k));
    b.onclick = () => { S.ptab = k; renderPremierPanel(id); $('#simPanel').scrollTop = 0; }; tabs.append(b);
  });
  p.append(tabs, body);
  if (S.ptab === 'setup') {
    if (s.summary) body.append(el('p', null, s.summary));
    if (panel.setup && panel.setup.length) body.append(renderRows(panel.setup));
    if (panel.sources && panel.sources.length) body.append(renderSources(panel.sources));
    else if (s.sources.length) body.append(el('p', 'note', 'Based on: ' + s.sources.join('; ')));
    if (panel.assumptions) body.append(el('p', 'note', panel.assumptions));
    body.append(el('p', 'note', 'Premier example: hand-checked against the sources above. You can ask Claude anything about it; the sim itself stays as it is and nothing you ask is saved.'));
    body.style.cssText = 'display:flex;flex-direction:column;gap:12px';
  } else if (S.ptab === 'positions') {
    body.append(renderPositions(premierPositions(id), i => go(`premier-${id}-pos-${i + 1}`)));
    body.append(el('p', 'note', 'Open a position to freeze it and see the numbers. Shift + arrow keys also jump between positions.'));
  } else if (S.ptab === 'detail') {
    renderBlocks(body, panel.detail.blocks, { seek: (t, cam) => { clock.pause(); clock.seek(t); cutTo(cam); } });
  } else { const c = premierChat(); c.setKey('premier-' + id); body.append(c.el); }
  const row = el('div', 'btnrow');
  const again = el('button', 'btn cta'); again.type = 'button'; again.innerHTML = icon('M12 5a7 7 0 1 1-6.6 4.7') + 'Play from the start';
  again.onclick = () => { curCam = premierCam(s); stage.goTo(curCam); $('#simCams')._sync(); clock.seek(0); clock.setSpeed(1); clock.play(); };
  const slow = el('button', 'btn'); slow.type = 'button'; slow.textContent = 'Watch at ¼ speed'; slow.onclick = () => { clock.seek(0); clock.setSpeed(0.25); clock.play(); };
  row.append(again, slow); p.append(row);
  p.append(videoBox('premier-' + id));
}
function renderPremierPosition(id, i) {
  const s = PREMIER_SPECS[id], ps = premierPositions(id), m = ps[i];
  const p = $('#simPanel'); p.textContent = ''; p.scrollTop = 0;
  const head = el('div'); head.append(el('span', 'eyebrow', s.title), el('h2', null, `${i + 1}. ${m.name}`)); p.append(head);
  if (m.note) p.append(el('p', null, m.note));
  if (m.measures && m.measures.length) p.append(renderRows(m.measures.map(([k, v]) => ({ k, v }))));
  const row = el('div', 'btnrow');
  const prev = el('button', 'btn'); prev.type = 'button'; prev.innerHTML = icon('M15 18l-6-6 6-6') + 'Previous'; prev.disabled = i <= 0; prev.onclick = () => go(`premier-${id}-pos-${i}`);
  const next = el('button', 'btn'); next.type = 'button'; next.innerHTML = 'Next' + icon('M9 6l6 6-6 6'); next.disabled = i >= ps.length - 1; next.onclick = () => go(`premier-${id}-pos-${i + 2}`);
  const play = el('button', 'btn cta'); play.type = 'button'; play.textContent = 'Play from here'; play.onclick = () => { clock.setSpeed(0.25); clock.play(); };
  row.append(prev, next, play); p.append(row);
  p.append(el('p', 'kbd', 'Back returns to the full motion. Drag the 3D view to see this position from any side.'));
  const c = premierChat(); c.setKey('premier-' + id); p.append(c.el);
}
function showSim(i) {
  const s = S.sims[i];
  useScene('spec'); mountStage('sim'); $('#barSlot2').append(bar.el);
  if (spec.spec !== s) spec.load(s);
  clock.setRange(0, s.duration); bar.setWarp(spec.warp()); bar.setMarks(spec.marks());
  const best = stage.presets.best ? ['best'] : []; // a sim can name its own opening angle
  camRow($('#simCams'), [...best, 'side', 'right', 'front', 'behind', 'overhead'], false);
  curCam = best[0] || openSide(s); stage.goTo(curCam, { instant: true }); $('#simCams')._sync(); // a Claude-built side view opens on the athlete's chest side
  clock.seek(0); clock.setSpeed(1); clock.play();
  if (S.openView) { applyView(S.openView); S.openView = null; }
  const p = $('#simPanel'); p.textContent = '';
  const here = $('#crumbs .here'); if (here && route === 'sim-' + i) here.textContent = s.title; // a chat rebuild or its undo re-renders in place, so the breadcrumb follows the new title
  const head = el('div'); head.append(el('span', 'eyebrow', s.sport || 'Sim'), el('h2', null, s.title)); p.append(head);
  if (s.summary) p.append(el('p', null, s.summary));
  const ul = el('ul', 'pos');
  s.moments.forEach(m => { const li = el('li'); const b = el('button'); b.type = 'button'; b.append(el('span', 'pid', `${m.t.toFixed(2)}s`), el('span', 'pn', m.label), el('span')); const note = el('p', 'note', m.note); b.onclick = () => { clock.pause(); clock.seek(m.t); }; li.append(b, note); ul.append(li); });
  if (s.moments.length) { p.append(el('h3', null, 'Key moments')); p.append(ul); }
  if (s.sources.length) p.append(s.sources.some(x => x.length > 80) ? renderSources(s.sources.map(cite => ({ cite }))) : el('p', 'note', 'Based on: ' + s.sources.join('; '))); // full references (after a research rebuild) get the numbered list
  p.append(el('p', 'note', (i === 0 ? 'This example is one unedited Build with Claude answer, so it shows what you can expect. ' : '') + 'Built by Claude from its own knowledge. Treat the numbers as a well-informed sketch, not measured data. Enhance this sim has Claude research how the motion is really performed, fix what is off and rebuild it.'));
  p.append(videoBox('sim-' + i));
  const exp = exportBox(i); p.append(exp);
  const c = simChat(); c.setKey('sim-' + i); p.insertBefore(c.el, p.children[s.summary ? 2 : 1] || null);
  const vall = i > 0 ? versionsOf(rawSim(i)) : [], latest = !vall.length || vall[vall.length - 1].current;
  const again = i > 0 && latest ? againBox(i) : null; // the example is fixed; a stored sim built with older instructions can be built again (offered on its latest version only)
  if (again) p.insertBefore(again, p.children[1] || null); // say so up front: what looks wrong may already be fixed
  const vers = i > 0 ? versionBox(i) : null; if (vers) p.insertBefore(vers, p.children[1] || null);
  p.append(simActions(exp));
}
/**
 * The two things to do with a Claude-built sim stay pinned under its panel while the rest scrolls, like the
 * golf setup's actions. Enhance runs the Ask Claude research rebuild; Export opens the export section.
 */
let _enhanceBtn = null, _noClaude = false;
function syncEnhance() {
  const b = _enhanceBtn; if (!b) return; const busy = !!(_simChat && _simChat.busy);
  b.disabled = busy || _noClaude; b.lastChild.textContent = busy ? 'Claude is working…' : 'Enhance this sim';
  b.title = _noClaude ? 'Needs Claude, which isn\'t reachable from this view' : 'Claude researches how this motion is really performed, fixes what is off and rebuilds the sim';
}
function simActions(exp) {
  const row = el('div', 'setup-actions row');
  const enh = _enhanceBtn = el('button', 'btn cta'); enh.type = 'button'; enh.innerHTML = icon('M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z'); enh.append('Enhance this sim');
  enh.onclick = () => { const c = simChat(); c.research(); c.el.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  const ex = el('button', 'btn', 'Export'); ex.type = 'button'; ex.setAttribute('aria-expanded', 'false');
  ex.onclick = () => { exp.open = !exp.open; ex.setAttribute('aria-expanded', String(exp.open)); if (exp.open) exp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  sampler().then(sm => { _noClaude = !sm; syncEnhance(); });
  row.append(enh, ex); syncEnhance();
  return row;
}
/**
 * A stored sim never picks up later improvements to the build instructions, so when it was built with
 * instructions that differ from today's (or has no record of them) offer to build its request again.
 * The new answer becomes the sim's next version and the old one stays in its version list. Returns null for an up-to-date sim.
 */
function againBox(i) {
  const m = simMeta(i) || {}, q = (typeof m.request === 'string' && m.request.trim()) || S.sims[i].title;
  const stale = typeof m.prompt !== 'string' ? 'none' : m.prompt !== specPrompt(q) ? 'old' : null;
  if (!stale || m.chatEdits) return null; // a sim Claude has since rebuilt from chat was rewritten under today's format
  const box = el('div', 'again stale');
  box.append(el('p', 'note', stale === 'old' ? 'This sim was built with older build instructions. They have been improved since, so building it again may fix what looks wrong.'
    : 'There is no record of the build instructions behind this sim, so it may predate improvements. Building it again uses the latest ones.'));
  const b = el('button', 'btn', 'Rebuild with the latest instructions'), stop = el('button', 'btn', 'Stop'); b.type = stop.type = 'button'; stop.hidden = true;
  const st = el('div', 'status'); st.setAttribute('aria-live', 'polite');
  const row = el('div', 'btnrow'); row.append(b, stop);
  box.append(row, el('p', 'note', `Request: "${q}". The rebuild becomes the next version of this sim, and this one stays under Versions so you can switch back.`), st);
  sampler().then(sm => { if (!sm) { b.disabled = true; st.textContent = 'Building needs Claude, which isn\'t reachable from this view.'; } });
  b.onclick = async () => {
    b.disabled = true; stop.hidden = false;
    const r = await buildSim(q, st, { into: i, how: 'rebuild' });
    b.disabled = false; stop.hidden = true;
    if (r.index != null && route === 'sim-' + i) showSim(i); // if the viewer has moved on, the new version just waits in the sim
  };
  stop.onclick = () => abortCtl && abortCtl.abort();
  return box;
}
/**
 * The versions of a sim: every rebuild, enhancement and chat change is kept, newest first, with when and how it
 * was made and which model wrote it. Any version can be shown again; none is lost by switching. Null for a sim
 * that has only ever had one version.
 */
let _versOpen = null; // the sim whose version list the viewer opened, so it stays open while they flip between versions
const whenText = at => { const d = new Date(at); return at && !isNaN(d) ? d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
function versionBox(i) {
  const all = versionsOf(rawSim(i)); if (all.length < 2) return null;
  const cur = all.find(x => x.current), d = el('details', 'vers'); d.open = _versOpen === i;
  d.addEventListener('toggle', () => { _versOpen = d.open ? i : _versOpen === i ? null : _versOpen; });
  const sum = el('summary'); sum.append(el('span', 'vn', `Version ${cur.v}`), el('span', 'muted', ` of ${all.length}${cur.v === all[all.length - 1].v ? ', the latest' : ''}. ${HOW[cur.how]}${whenText(cur.at) ? ', ' + whenText(cur.at) : ''}.`)); d.append(sum);
  const ul = el('ul', 'verlist');
  for (const x of [...all].reverse()) {
    const b = el('button'); b.type = 'button'; if (x.current) { b.className = 'on'; b.setAttribute('aria-current', 'true'); }
    b.append(el('span', 'pid', 'v' + x.v), el('span', 'pn', HOW[x.how]), el('span', 'muted', [whenText(x.at), versionModel(x.meta), x.current ? 'showing' : ''].filter(Boolean).join(' · ')));
    b.onclick = () => {
      if (x.current) return; const next = showVersion(rawSim(i), x.v); if (!next) return;
      let clean; try { clean = sanitizeSpec(next); } catch { b.lastChild.textContent = 'This version can no longer be played.'; return; }
      S.rawSims[i - 1] = next; S.sims[i] = clean; saveSims(); _versOpen = i; renderSimList(); showSim(i);
    };
    const li = el('li'); li.append(b); ul.append(li);
  }
  d.append(ul, el('p', 'note', 'Each rebuild, enhancement or chat change adds a version here. Pick one to show it; the others stay.'));
  return d;
}

// ---------- export / import (debugging a sim that looks wrong) ----------
async function copyText(text, ta) {
  try { await navigator.clipboard.writeText(text); return true; } catch { }
  try { // sandboxed frames often block the async clipboard; the old selection copy still works there
    const t = ta || Object.assign(el('textarea'), { value: text }); if (!ta) { t.style.cssText = 'position:fixed;opacity:0;pointer-events:none'; document.body.append(t); }
    t.focus(); t.select(); const ok = document.execCommand('copy'); if (!ta) t.remove(); return ok;
  } catch { return false; }
}
// Saving a file from inside claude.ai goes through the page's "downloads" capability; a plain page uses a normal browser download.
const hosted = !!(window.claude && window.claude.use); let downloads; // undefined = not asked yet, null = unavailable here
const downloader = () => downloads !== undefined ? Promise.resolve(downloads) : (hosted ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null)).then(d => (downloads = d || null));
async function saveFile(filename, text) {
  if (downloads) { await downloads.save({ filename, data: text }); return; }
  if (hosted) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
  const a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const r3 = v => v.toArray().map(n => +n.toFixed(3));
/** Where the viewer is right now, so whoever opens the export sees the same instant from the same angle. */
function viewNow() { const m = bar.currentMark(); return { time: +clock.t.toFixed(3), speed: clock.speed, moment: m ? m.label : null, camera: curCam, cameraPos: r3(stage.camera.position), cameraTarget: r3(stage.controls.target) }; }
function applyView(v) {
  const t = Number(v.time); if (Number.isFinite(t)) { clock.pause(); clock.seek(Math.min(Math.max(0, t), spec.duration)); }
  const ok = a => Array.isArray(a) && a.length === 3 && a.every(n => Number.isFinite(n) && Math.abs(n) < 1e4);
  if (ok(v.cameraPos) && ok(v.cameraTarget)) { stage.goTo({ pos: v.cameraPos, target: v.cameraTarget }, { instant: true }); curCam = typeof v.camera === 'string' && stage.presets[v.camera] && String(v.cameraPos) === String(stage.presets[v.camera].pos.map(n => +n.toFixed(3))) ? v.camera : null; $('#simCams')._sync(); }
}
function exportBox(i) {
  const d = el('details', 'io pinned'); d.append(el('summary', null, 'Export this sim')); // opened by the pinned Export button; the summary is hidden
  const note = el('p', 'note', 'For debugging a sim that looks wrong. The export is the JSON Claude wrote, unedited, with the request and the full prompt that produced it, plus the moment and camera angle you are on now. It also records the model and effort the page asked for and whether that model answered.');
  const ta = el('textarea'); ta.readOnly = true; ta.rows = 7; ta.spellcheck = false; ta.setAttribute('aria-label', 'Sim export, JSON');
  const st = el('div', 'status'); st.setAttribute('aria-live', 'polite');
  const fill = () => (ta.value = JSON.stringify(packSim(rawSim(i), { view: viewNow(), meta: simMeta(i) }), null, 1));
  const copy = el('button', 'btn', 'Copy JSON'), save = el('button', 'btn', 'Download .json'); copy.type = save.type = 'button'; save.hidden = hosted;
  downloader().then(dl => { save.hidden = hosted && !dl; });
  copy.onclick = async () => { const t = fill(); if (await copyText(t, ta)) st.textContent = `Copied ${t.length.toLocaleString()} characters. Paste it wherever you report the problem.`; else { ta.focus(); ta.select(); st.textContent = 'Copying is blocked in this view. The text below is selected: press Ctrl+C (or ⌘C) to copy it.'; } };
  save.onclick = async () => { const t = fill(); try { await saveFile(exportName(S.sims[i].title), t); st.textContent = 'Saved.'; } catch (e) { st.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Saving a file is not available in this view. Use Copy JSON instead.'; } };
  d.addEventListener('toggle', () => { if (d.open) fill(); });
  const row = el('div', 'btnrow'); row.append(copy, save);
  const body = el('div', 'iobody'); body.append(el('h3', null, 'Export this sim'), note, row, st, ta); d.append(body);
  return d;
}
function importSim(text) {
  const st = $('#impStatus');
  try {
    const { raw, view } = unpackSim(text); const clean = sanitizeSpec(raw);
    S.rawSims.push(raw); saveSims(); S.sims.push(clean);
    st.className = 'status'; st.textContent = `Loaded "${clean.title}".`; $('#impText').value = '';
    renderSimList(); S.openView = view; go('sim-' + (S.sims.length - 1));
  } catch (e) { st.className = 'status err'; st.textContent = e.code === 'refused' ? 'That file holds a declined request, not a sim.' : e.message; }
}
$('#impBtn').onclick = () => importSim($('#impText').value);
$('#impFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 1e6) { $('#impStatus').className = 'status err'; $('#impStatus').textContent = 'That file is too large to be a sim export.'; return; } importSim(await f.text()); };

// ---------- Ask Claude chat (one per scene type; history resets when the scene changes) ----------
let _golfChat = null, _simChat = null;
const lines = rows => rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
function golfNow() {
  const t = clock.t, m = bar.currentMark();
  return `${t.toFixed(2)} s, ${m ? m.label : 'address'}${t < golf.impactT ? '' : t < golf.impactT + golf.shot.restT ? ' (ball in flight)' : ' (ball has stopped)'}. Measurements here:\n${lines(measures(Math.min(t, golf.sw.swingEnd)))}`;
}
function golfContext() {
  const sh = golf.shot;
  const res = `Shot result (the ideal shot for this setup; nothing is random, so the same setup always plays the same shot): face ${(sh.shot.face + lineOff()).toFixed(1)}° and path ${(sh.shot.path + lineOff()).toFixed(1)}° from the target line (+ right), carry ${fmtYd(sh.carry)} yd, total ${fmtYd(sh.total)} yd, curves ${Math.abs(Math.round(sh.curve / YD))} yd ${sh.curve > 0 ? 'right' : 'left'} in the air, finishes on the target line on ${sh.surface}, ${Math.round(sh.toPin / 0.3048)} ft short of the ${golf.lay.kind === 'fairway' ? 'marker' : 'hole'}.`;
  return `Golf Swing Lab: the ideal swing for ${setupLabel()}.
${S.setup.carry ? `Distances are the viewer's, not tour distances: a full swing with this club carries ${S.setup.carry} yd (${S.own[S.setup.club] > 0 ? 'the number they entered' : 'the lab\'s default for a typical club golfer; they can enter their own on the setup screen'}).\n` : ''}Setup checklist shown to the viewer:
${setupItems().map(it => `- ${it.k}: ${it.v}${it.why ? ' (' + it.why + ')' : ''}`).join('\n')}
Timeline: ${golf.sw.P.part ? 'part swing, short-game tempo' : '3:1 backswing to downswing tempo'}, backswing ${golf.sw.Tb.toFixed(2)} s, downswing ${golf.sw.Td.toFixed(2)} s; impact at ${golf.impactT.toFixed(2)} s. Positions ${golf.sw.P.part ? 'address, top, impact and finish' : 'P1-P10'} are marked.
${impactLine()}
${res}
Current moment: ${golfNow()}
Model notes: swing-plane model with IK arms and legs, ball flight with drag and lift fitted to tour launch monitor averages; the figure has no fingers.
Sources behind the numbers (cite these when asked where a number comes from, and say plainly when something is the lab's own estimate):
${SOURCES.map(x => `[${x.id}] ${x.cite} Used for: ${x.use}`).join('\n')}`;
}
// The planned delivery for this setup, for Claude's answers: the same numbers the Shot tab shows.
function impactLine() {
  try {
    const r = plan(), aim = lineOff(), a1 = clubAt('P1'), a7 = clubAt('P7'), d = v => `${Math.abs(v).toFixed(1)}° ${v >= 0 ? 'right' : 'left'}`;
    return `Planned impact: face ${d(r.face + aim)} of the target line, club path ${d(r.path + aim)}, attack angle ${r.attack.toFixed(1)}°, club speed ${Math.round(r.cs)} mph, ball speed ${Math.round(r.ball)} mph, launch ${r.launch.toFixed(1)}°, spin ${Math.round(r.spin / 10) * 10} rpm, carry ${fmtYd(r.carry)} yd, total ${fmtYd(r.total)} yd.` + (a1 && a7 ? ` Hands on the 3D golfer: ${a1.ahead.toFixed(1)} in ahead of the ball at address and ${a7.ahead.toFixed(1)} in at impact (negative = behind); shaft lean ${Math.round(a1.lean)}° at address and ${Math.round(a7.lean)}° at impact (positive = toward the target). Away from impact the clubface stays flat to the back of the lead hand: toe up when the shaft is level, about 35-45° to the sky at the top.` : '');
  } catch { return ''; }
}
function golfChat() {
  if (!_golfChat) _golfChat = new SimChat({ sampler, canEdit: () => false, context: golfContext, now: golfNow,
    suggestions: () => ['Why is the ball there in my stance?', 'What starts the downswing?', 'How does this lie change my swing?', 'What should I feel at the top?'] });
  return _golfChat;
}
const curSim = () => { const i = +(route.match(/^sim-(\d+)$/) || [])[1]; return Number.isFinite(i) ? i : null; };
const rawSim = i => i === 0 ? EXAMPLE : S.rawSims[i - 1];
const EXAMPLE_META = { request: EXAMPLE_REQUEST, note: 'Built-in example: one unedited Build with Claude answer to this request.' };
const simMeta = i => i === 0 ? EXAMPLE_META : (rawSim(i) && rawSim(i)._meta) || null;
function simNow() { const m = bar.currentMark(); return `${clock.t.toFixed(2)} s${m ? `, at or after "${m.label}"` : ''}`; }
function simContext() {
  const i = curSim(), s = S.sims[i];
  return `A sim built by Claude: "${s.title}" (${s.sport || 'sport'}). Duration ${s.duration} s. The viewer is at ${simNow()}.
CURRENT SIM JSON:
${JSON.stringify(bareSpec(rawSim(i)))}`;
}
function setSim(i, raw) {
  const clean = sanitizeSpec(raw);
  if (i === 0) { S.rawSims.push(raw); S.sims.push(clean); i = S.sims.length - 1; }
  else { S.rawSims[i - 1] = raw; S.sims[i] = clean; }
  saveSims(); renderSimList();
  return i;
}
function simChat() {
  if (!_simChat) _simChat = new SimChat({ sampler, canEdit: () => true, context: simContext, now: simNow, format: () => SPEC_FORMAT,
    suggestions: () => ['What should I notice at this moment?', RESEARCH_CHIP, 'Show it in slower, more detailed steps'],
    onBusy: () => syncEnhance(),
    onSim: (raw, how) => {
      const i = curSim(); if (i == null) return { ok: false, error: 'no sim open' };
      const prev = rawSim(i), pm = simMeta(i);
      if (raw && typeof raw === 'object') raw._meta = { ...(pm || {}), chatEdits: ((pm && pm.chatEdits) || 0) + 1, editedAt: new Date().toISOString(), ...(how ? { lastEdit: modelRecord(how, how) } : {}) }; // keep how it was built, and say chat has changed it since
      if (raw && typeof raw === 'object' && i > 0) raw = withVersion(prev, raw, how && how.deep ? 'enhance' : 'chat'); // a chat rebuild is the sim's next version; the one it replaced stays in the version list
      else if (raw && typeof raw === 'object') Object.assign(raw._meta, { v: 1, how: how && how.deep ? 'enhance' : 'chat' }); // made from the built-in example: a sim of its own
      let ni; try { ni = setSim(i, raw); } catch (e) { return { ok: false, error: e.message }; }
      _simChat.key = 'sim-' + ni; // keep the conversation going on the rebuilt sim
      if (ni !== i) go('sim-' + ni); else showSim(i);
      return { ok: true, undo: ni === i ? () => { setSim(i, prev); _simChat.key = 'sim-' + i; showSim(i); } : () => { S.rawSims.pop(); S.sims.pop(); saveSims(); renderSimList(); _simChat.key = 'sim-0'; go('sim-0'); } };
    } });
  return _simChat;
}

// Premier specs: questions only. No onSim, canEdit is false, and nothing is written to storage.
let _premChat = null;
const curPremier = () => (route.match(/^premier-([\w-]+?)(?:-pos-\d+)?$/) || [])[1] || null;
function premierChat() {
  if (!_premChat) _premChat = new SimChat({ sampler, canEdit: () => false, now: simNow,
    readOnlyNote: 'This is a curated, researched example and cannot be changed from chat. If the viewer wants a different version of the motion, tell them to go back to the hub and use "Build a sim with Claude".',
    context: () => { const id = curPremier(), p = PREMIER.find(x => x.id === id), s = PREMIER_SPECS[id];
      return `A premier (hand-researched, read-only) sim: "${s.title}" (${s.sport}). Duration ${s.duration} s. The viewer is at ${simNow()}.\nSources it was checked against: ${s.sources.join('; ')}\nWHAT THE SIDE PANEL TELLS THE VIEWER\n${panelText(p.panel) || '(summary and key moments only)'}\nSIM JSON (joint angles in degrees, positions in metres):\n${JSON.stringify(p.spec)}`; },
    suggestions: () => ['What should I notice at this moment?', 'Where does the power come from?', 'What do most amateurs get wrong here?'] });
  return _premChat;
}

// ---------- fix my swing (video -> 3D) ----------
const vctx = {
  $, el, chip, go, stage, golf, clock, bar, camRow, mountStage, store, sampler, useScene,
  invalidate: () => { S.loadedKey = null; },
  curCam: () => curCam, setCam: n => { curCam = n; document.querySelectorAll('.camrow').forEach(h => h._sync && h._sync()); },
  route: () => route, leaveVideo: () => {},
};
// ---------- fix my motion (video -> 3D) for premier sims and sims built with Claude ----------
const mvctx = {
  $, el, chip, go, stage, spec, clock, bar, camRow, mountStage, store, sampler, useScene,
  curCam: () => curCam, setCam: n => { curCam = n; document.querySelectorAll('.camrow').forEach(h => h._sync && h._sync()); },
  route: () => route,
};

render();
