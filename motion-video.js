// "Fix my motion" for every sim played by the spec player (the premier sims and
// sims built with Claude): upload a video of your own attempt, have it checked
// against the sim's motion, rebuilt in 3D beside the model on the shared
// playback bar, measured at the model's key moments and explained by Claude.
// The golf lab has its own version with golf-specific measures (video-screen.js);
// this one is general and reads everything it needs from the sim itself.
// Routes: <sim>-video (upload) > <sim>-video-play (3D comparison) > <sim>-video-pos-<n>.
//
// A sim plugs in by being a spec. Optional extras come from the `subject` the
// page hands over (see mvSubject in app.js): `name` ("serve"), `sides` (what to
// call each arm and leg), `core` (the stretch of the sim a clip must show).
import { THREE } from './lib/stage.js';
import { Figure } from './lib/figure.js';
import { LM, trackVideo, cleanTrack, videoReady, loadPoseModel } from './lib/posevideo.js';
import { framesAt, Retargeter } from './lib/retarget.js';
import { claudeAsk, modelOptions } from './lib/claudeprefs.js';
import { figureLandmarks, fixSwaps, buildIdeal, matchMotion, checkMotion, compare, cameraSide, fmt, atMoment, claudeBrief, claudePrompt, sanitizeReview } from './lib/motionmatch.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STORE_KEY = 'sf.mvideo.v1', PREFS_KEY = 'sf.mvideo.prefs';
const VIDEO_MAX_MB = 150; // bigger clips are not kept on the device
const SPEEDS = [[1, 'Real speed'], [4, 'Slow-mo ¼'], [8, 'Slow-mo ⅛']];
const HANDS = [['auto', 'Work it out'], ['same', 'Same as the model'], ['opp', 'Opposite hand']];
const SOLE = 0.083;

// The last video, kept on this device only (IndexedDB, the same store the golf lab uses, under its own key).
const vidDB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('sf-video', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async run(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('clips', mode); const r = fn(tx.objectStore('clips')); tx.oncomplete = () => { db.close(); res(r && r.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; }); },
  put(v) { return this.run('readwrite', st => st.put(v, 'motion')); },
  get() { return this.run('readonly', st => st.get('motion')); },
  del() { return this.run('readwrite', st => st.delete('motion')); },
};

const SCREENS = `
<section data-screen="mvup" hidden>
  <div class="imm">
    <div class="leftcol">
      <div class="drop" id="mvDrop">
        <video id="mvPreview" controls muted playsinline hidden></video>
        <div class="hint" id="mvDropHint"></div>
        <div class="btnrow" style="justify-content:center">
          <label class="btn cta filebtn"><svg class="i" viewBox="0 0 24 24"><path d="M12 16V4m-5 5 5-5 5 5M5 20h14"/></svg>Choose a video<input type="file" id="mvFile" accept="video/*"></label>
        </div>
        <div class="filename" id="mvFileName"></div>
      </div>
      <div class="panel">
        <h3>Filming tips</h3>
        <ul class="tips" id="mvTips"></ul>
      </div>
    </div>
    <div class="panel">
      <div><span class="eyebrow" id="mvEyebrow"></span><h2 id="mvTitle"></h2></div>
      <p class="note" id="mvModelNote"></p>
      <div class="group"><h3>Which hand</h3><div class="chips" id="mvHandChips" role="group" aria-label="Which hand"></div><p class="note" id="mvHandNote"></p></div>
      <div class="group"><h3>Video speed</h3><div class="chips" id="mvSpeedChips" role="group" aria-label="Video speed"></div></div>
      <div class="terms">
        <h3>Before you start</h3>
        <ul class="tips" id="mvTerms"></ul>
        <label class="agree"><input type="checkbox" id="mvAgree"> I agree to these terms</label>
      </div>
      <div class="btnrow"><button class="btn cta" id="mvGo" type="button" disabled>Rebuild in 3D</button><button class="btn ghost" id="mvStop" type="button" hidden>Stop</button><button class="btn" id="mvLast" type="button" hidden></button></div>
      <progress id="mvProg" max="1" value="0" hidden></progress>
      <div class="status" id="mvStatus" aria-live="polite"></div>
      <p class="note">Tracking takes about 10 to 60 seconds depending on your device.</p>
      <p class="kbd">Pose tracking by <a href="https://github.com/google-ai-edge/mediapipe" target="_blank" rel="noopener">MediaPipe Pose Landmarker</a> © Google LLC, used under the <a href="lib/vendor/MEDIAPIPE-LICENSE.txt" target="_blank" rel="noopener">Apache License 2.0</a> (<a href="lib/vendor/MEDIAPIPE-NOTICE.txt" target="_blank" rel="noopener">notice</a>).</p>
    </div>
  </div>
</section>
<section data-screen="mvplay" hidden>
  <div class="imm">
    <div class="leftcol">
      <div class="stageslot" data-slot="mvplay"><div class="camrow" id="mvCams"></div><video class="pip" id="mvPip" muted playsinline hidden></video><div class="ovrow" id="mvOv"></div><div class="hud" id="mvHud"></div></div>
      <div id="mvBar"></div>
      <div class="legend"><span><i style="background:#d8692e"></i>You (orange) and your hand path</span><span><i style="background:#5aa9ff"></i>The model's hand path</span><span>Pose: <a href="lib/vendor/MEDIAPIPE-NOTICE.txt" target="_blank" rel="noopener">MediaPipe</a>, Apache 2.0</span></div>
    </div>
    <div class="panel" id="mvPanel"></div>
  </div>
</section>`;

export function initMotionVideo(ctx) {
  const { $, el, chip, go, stage, spec, clock, bar, camRow, mountStage, store, sampler } = ctx;
  document.querySelector('main').insertAdjacentHTML('beforeend', SCREENS);

  const S = { speed: 1, hand: 'auto', agreed: false, layout: 'side', paths: true, pip: true, file: null, url: null, a: null, sub: null, tab: 'diffs', busy: null, review: null, reviewBusy: null, askMsg: '' };
  { // saved choices may come from an older version of the page: anything that no longer exists falls back to its default
    const p = store.get(PREFS_KEY, {}) || {};
    if (SPEEDS.some(v => v[0] === p.speed)) S.speed = p.speed;
    if (HANDS.some(v => v[0] === p.hand)) S.hand = p.hand;
    S.agreed = p.agreed === true; if (p.layout === 'overlay') S.layout = 'overlay';
    S.paths = p.paths !== false; S.pip = p.pip !== false;
  }
  const savePrefs = () => store.set(PREFS_KEY, { speed: S.speed, hand: S.hand, agreed: !!S.agreed, layout: S.layout, paths: S.paths, pip: S.pip });
  const vfig = new Figure({ cap: false, colors: { shirt: 0xd8692e, pants: 0x2b2f38 } });
  const rt = new Retargeter(vfig);
  let mode = false, ghostOn = false, paths = null, basePresets = null, loadedFor = null;
  const name = () => (S.sub && S.sub.name) || 'motion';
  const Name = () => name()[0].toUpperCase() + name().slice(1);

  // ---------- the model motion of the open sim ----------
  const ideals = new WeakMap();
  function ensureSpec(sub) { if (spec.spec !== sub.spec || loadedFor !== sub.spec) { spec.load(sub.spec); loadedFor = sub.spec; basePresets = JSON.parse(JSON.stringify(stage.presets)); ghostOn = false; } }
  function idealOf(sub) {
    let I = ideals.get(sub.spec); if (I) return I;
    ensureSpec(sub);
    const frames = []; for (let t = 0; t <= sub.spec.duration + 1e-6; t += 1 / 120) { spec.update(t); frames.push({ t, P: figureLandmarks(spec.fig) }); }
    I = buildIdeal(frames, sub.positions, sub.spec.duration, { core: sub.core });
    ideals.set(sub.spec, I); return I;
  }

  // ---------- upload screen ----------
  const preview = $('#mvPreview');
  const noMotion = () => `No ${name()} found in this video, so nothing was built and the video has been cleared from this page. Use a clip of one ${name()} at full effort, with your whole body in view and the camera held still.`;
  const termsShort = 'Everything here is an estimate from one camera, for practice only, not professional coaching or medical advice. You are responsible for the videos you use and for any screenshots or recordings you make of this page.';
  function setFile(file, url) {
    if (S.url && S.url.startsWith('blob:') && S.url !== url) URL.revokeObjectURL(S.url);
    S.file = file; S.url = url;
    // the clip is not shown until the motion is found in it
    preview.src = url || ''; if (!url) preview.removeAttribute('src');
    preview.hidden = true; $('#mvDropHint').hidden = false;
    $('#mvFileName').textContent = file ? `${file.name} · ${(file.size / 1e6).toFixed(1)} MB` : '';
    buildUploadUI();
  }
  /** forget the chosen clip completely: nothing shown, nothing kept */
  function dropFile() {
    if (S.url && S.url.startsWith('blob:')) URL.revokeObjectURL(S.url);
    S.file = null; S.url = null; $('#mvFile').value = '';
    setFile(null, null); preview.load();
  }
  $('#mvFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) setFile(f, URL.createObjectURL(f)); });
  const drop = $('#mvDrop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('video/')) setFile(f, URL.createObjectURL(f)); });

  function buildUploadUI() {
    const sub = S.sub; if (!sub) return;
    const list = (host, items) => { host.textContent = ''; items.forEach(t => host.append(el('li', null, t))); };
    $('#mvEyebrow').textContent = sub.title;
    $('#mvTitle').textContent = `Rebuild your ${name()} in 3D`;
    $('#mvModelNote').textContent = `Your ${name()} is rebuilt on a 3D figure beside this sim's model, lined up at each key moment, and the differences are measured.` + (sub.builtByClaude ? ' The model here was written by Claude from its own knowledge, so read the comparison as a sketch.' : '');
    $('#mvDropHint').textContent = S.file ? `Video chosen. It appears here only after ${a_(name())} is found in it.` : `Drop a video of your ${name()} here, or choose one below. It stays on your device: the pose model runs in this page, and the clip is kept only in this browser so you can watch it beside the 3D version later.`;
    list($('#mvTips'), [
      'Whole body in the frame from start to finish, phone held still (lean it on something), 3 to 5 m away at about hip height.',
      `One ${name()} per clip is best. Trim long clips if you can.`,
      `Best filmed ${bestSide(sub)}, the angle this sim opens on. Other angles work too: the page works out where the camera stood.`,
      'Phone slow-motion works: pick the slow-motion setting so the timing comes out right.',
    ]);
    list($('#mvTerms'), [
      `Only use a video of ${a_(name())} that you have the right to use: yourself, or someone who agreed to be filmed and analysed. You are responsible for what you choose.`,
      `Clips that do not show ${a_(name())} are turned away: nothing is built and the video is cleared from the page.`,
      'The video stays on your device. It is never uploaded; only measurements go to Claude, and only when you ask.',
      'The 3D figure, numbers and notes are estimates from one camera, for practice only, not professional coaching or medical advice. Stop if anything hurts.',
      'Screenshots or recordings you make of this page, and where you share them, are your responsibility.',
    ]);
    const hc = $('#mvHandChips'); hc.textContent = '';
    HANDS.forEach(([v, l]) => hc.append(chip(l, null, S.hand === v, () => { S.hand = v; savePrefs(); buildUploadUI(); })));
    $('#mvHandNote').textContent = S.hand === 'auto' ? 'The page tries both and keeps the better fit. Pick one if it gets it wrong.' : S.hand === 'opp' ? 'Your video is mirrored so it reads like the model.' : '';
    const sc = $('#mvSpeedChips'); sc.textContent = '';
    SPEEDS.forEach(([v, l]) => sc.append(chip(l, v === 1 ? 'normal video' : `${v * 30} fps played at 30`, S.speed === v, () => { S.speed = v; savePrefs(); buildUploadUI(); })));
    $('#mvAgree').checked = !!S.agreed;
    $('#mvGo').disabled = !S.url || !!S.busy || !S.agreed;
    $('#mvLast').textContent = `Open my last ${name()}`;
    $('#mvLast').hidden = !restore(true);
  }
  /** Where to stand to film: the side this sim's opening camera looks from, as the athlete sees it at the start. */
  function bestSide(sub) {
    const I = idealOf(sub), p = basePresets[sub.cam] || basePresets.side, P0 = I.all[0].P;
    const to = V(p.pos[0] - p.target[0], 0, p.pos[2] - p.target[2]);
    const left = V().subVectors(P0[LM.hipL], P0[LM.hipR]).add(V().subVectors(P0[LM.shoulderL], P0[LM.shoulderR])); left.y = 0; left.normalize();
    const fwd = V().crossVectors(left, V(0, 1, 0));
    return cameraSide(Math.atan2(to.dot(left), to.dot(fwd)) * 180 / Math.PI, false);
  }
  const a_ = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
  $('#mvAgree').addEventListener('change', e => { S.agreed = e.target.checked; savePrefs(); buildUploadUI(); });
  $('#mvLast').onclick = () => { if (restore()) go(S.sub.base + '-video-play'); };

  // ---------- analysis ----------
  $('#mvStop').onclick = () => S.busy && S.busy.abort();
  $('#mvGo').onclick = async () => {
    if (!S.url || S.busy || !S.agreed) return;
    const sub = S.sub, st = $('#mvStatus'), prog = $('#mvProg');
    const ctl = S.busy = new AbortController();
    $('#mvGo').disabled = true; $('#mvStop').hidden = false; prog.hidden = false; prog.value = 0; st.className = 'status';
    const say = (msg, p) => { st.textContent = msg; if (p != null) prog.value = p; };
    const prep = raw => cleanTrack(fixSwaps(raw), { win: 1 }); // left/right slips repaired, gaps filled, lightly smoothed
    const real = tr => { if (S.speed !== 1) { tr.frames.forEach(f => { f.t /= S.speed; }); tr.fps *= S.speed; tr.duration /= S.speed; } return tr; };
    try {
      await videoReady(preview);
      const dur = preview.duration;
      if (!isFinite(dur) || dur <= 0) throw new Error('The video has no length the browser can read.');
      await loadPoseModel(m => say(m, 0.02));
      const I = idealOf(sub), need = I.t1 - I.t0;
      // long clips: a quick coarse pass finds the motion, then the full pass covers only that stretch
      let t0 = 0, t1 = dur, coarse = false;
      if (dur / S.speed > need * 2 + 4) {
        const c = real(prep(await trackVideo(preview, { fps: Math.max(1.5, 6 / S.speed), signal: ctl.signal, onProgress: (m, p) => say(`Finding the ${name()} in the clip…`, 0.05 + 0.25 * (p || 0)) })));
        const m = matchMotion(c, I, { mirror: S.hand === 'auto' ? null : S.hand === 'opp' });
        t0 = Math.max(0, (m.t0 - 0.8) * S.speed); t1 = Math.min(dur, (m.t1 + 0.8) * S.speed); coarse = true;
      }
      const fps = S.speed === 1 ? 30 : Math.max(10, 60 / S.speed);
      const raw = await trackVideo(preview, { fps, t0, t1, signal: ctl.signal, onProgress: (m, p) => say(m, (coarse ? 0.3 : 0.05) + 0.65 * (p || 0)) });
      say(`Rebuilding your ${name()} in 3D…`, 0.97);
      const track = real(prep(raw));
      S.lastTrack = track; // for the dev scripts
      const a = analyse({ key: sub.key, track, speed: S.speed, hand: S.hand, videoT0: t0, title: S.file ? S.file.name : `Your ${name()}` }, sub);
      a.videoUrl = S.url;
      S.a = a; S.review = null; S.entered = null; persist(a); saveVideo(a);
      preview.hidden = false; $('#mvDropHint').hidden = true; // the motion was found: the clip can be shown
      say(''); prog.hidden = true;
      go(sub.base + '-video-play');
    } catch (e) {
      st.className = 'status err';
      if (e && e.code === 'cancelled') st.textContent = 'Stopped.';
      else if (e && e.code === 'model') st.textContent = e.message; // the download failed: the video stays chosen for another try
      else {
        // not a readable clip of this motion: build nothing, show nothing, keep nothing
        dropFile();
        st.textContent = e && e.code === 'format' ? e.message : noMotion();
      }
      prog.hidden = true; console.error(e);
    } finally { S.busy = null; $('#mvStop').hidden = true; buildUploadUI(); }
  };

  /** Everything derived from a cleaned track: the fit to the model, the check, and the comparison. Throws when the clip is not this motion. */
  function analyse(a, sub) {
    const ideal = idealOf(sub);
    const match = matchMotion(a.track, ideal, { mirror: a.hand === 'same' ? false : a.hand === 'opp' ? true : null });
    const gate = checkMotion(match, ideal, sub.limits);
    lastGate = { gate, angle: match.angle, mirror: match.mirror, camAz: match.camAz };
    if (!gate.ok) { console.info('not this motion:', gate.failed.join(', '), JSON.stringify(gate.checks)); throw Object.assign(new Error(noMotion()), { code: 'notmotion', gate }); }
    const cmp = compare(match, ideal, { sides: sub.sides });
    return { ...a, ideal, match, cmp };
  }
  let lastGate = null;

  // ---------- persistence: numbers in localStorage, the video in IndexedDB ----------
  async function saveVideo(a) {
    a.videoKept = false; a.videoNote = '';
    try {
      if (S.file && S.file.size <= VIDEO_MAX_MB * 1e6) await vidDB.put({ blob: S.file, type: S.file.type, key: a.key });
      else { await vidDB.del(); if (S.file) a.videoNote = `This video is over ${VIDEO_MAX_MB} MB, so it is not kept for your next visit.`; return; }
      a.videoKept = true;
    } catch (e) { console.warn('video not saved', e); a.videoNote = 'This browser would not keep the video for your next visit.'; }
    if (S.a === a && mode) renderSide();
  }
  async function loadSavedVideo(a) {
    try {
      const v = await vidDB.get(); if (!v || !v.blob || v.key !== a.key || S.a !== a) return;
      a.videoUrl = URL.createObjectURL(v.blob); a.videoKept = true;
      if (mode) { optionRow(); renderSide(); update(clock.t); }
    } catch (e) { console.warn('saved video unavailable', e); }
  }
  async function removeVideo() {
    const a = S.a; try { await vidDB.del(); } catch (e) { /* nothing stored */ }
    if (a && a.videoUrl) { if (a.videoUrl !== S.url) URL.revokeObjectURL(a.videoUrl); a.videoUrl = null; }
    if (a) { a.videoKept = false; a.videoNote = 'Video removed from this device. The 3D figure and numbers stay.'; }
    pip.removeAttribute('src'); pip.load(); optionRow(); renderSide(); update(clock.t);
  }
  function persist(a) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ key: a.key, track: a.track, speed: a.speed, hand: a.hand, videoT0: a.videoT0, title: a.title, review: S.review })); } catch (e) { /* storage full or blocked: fine */ }
  }
  /** The saved analysis for the open sim, if there is one. check = only say whether one exists. */
  function restore(check) {
    const sub = S.sub; let saved = null; try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { saved = null; }
    if (!saved || typeof saved !== 'object' || saved.key !== sub.key || !saved.track || !Array.isArray(saved.track.frames)) return false;
    if (check) return true;
    try {
      const a = analyse({ key: saved.key, track: saved.track, speed: SPEEDS.some(v => v[0] === saved.speed) ? saved.speed : 1, hand: HANDS.some(v => v[0] === saved.hand) ? saved.hand : 'auto', videoT0: Number(saved.videoT0) || 0, title: typeof saved.title === 'string' ? saved.title : '' }, sub);
      a.videoUrl = null; S.a = a; S.entered = null;
      try { S.review = saved.review ? sanitizeReview(saved.review, a.cmp.moments.length) : null; } catch { S.review = null; }
      loadSavedVideo(a); return true;
    } catch (e) {
      // the saved clip no longer reads as this motion (the sim changed, or the data is damaged): forget it
      console.warn(e); try { localStorage.removeItem(STORE_KEY); } catch { /* blocked */ } vidDB.del().catch(() => {});
      return false;
    }
  }

  // ---------- 3D comparison ----------
  function leave() {
    if (!mode) return;
    mode = false; setGhost(false); vfig.root.removeFromParent(); if (paths) paths.group.removeFromParent();
    pip.pause();
    if (basePresets) stage.setPresets(JSON.parse(JSON.stringify(basePresets)));
  }
  function setGhost(on) {
    if (ghostOn === on || !spec.fig) return; ghostOn = on;
    const mats = new Set(); const add = o => o.traverse(x => x.isMesh && mats.add(x.material));
    add(spec.fig.root);
    mats.forEach(m => { m.transparent = on; m.opacity = on ? 0.35 : 1; m.depthWrite = !on; m.needsUpdate = true; });
    spec.fig.root.traverse(o => { if (o.isMesh) o.castShadow = !on; });
  }
  /** clip time -> model time: the two meet at every key moment */
  function anchors() {
    const a = S.a, m = a.match, I = a.ideal;
    const pts = I.moments.map((mo, k) => [m.times[k], mo.t]).sort((p, q) => p[1] - q[1]); // before the first and after the last moment both run at real speed
    const out = []; for (const p of pts) { const l = out[out.length - 1]; if (!l || (p[0] > l[0] + 1e-3 && p[1] > l[1] + 1e-3)) out.push(p); }
    return out;
  }
  function idealTime(t) {
    const A = S.a.anch, n = A.length - 1;
    if (t <= A[0][0]) return Math.max(0, A[0][1] + (t - A[0][0]));
    for (let i = 1; i <= n; i++) if (t <= A[i][0]) return A[i - 1][1] + (t - A[i - 1][0]) / (A[i][0] - A[i - 1][0]) * (A[i][1] - A[i - 1][1]);
    return Math.min(S.a.ideal.duration, A[n][1] + (t - A[n][0]));
  }
  /** Side by side: the clip's figure stands beside the model, across the camera's view, clear of how far the model travels. */
  function sideOffset() {
    if (S.layout !== 'side') return V();
    const a = S.a, p = basePresets[ctx.curCam()] || basePresets[Object.keys(basePresets)[0]];
    const dir = V(p.target[0] - p.pos[0], 0, p.target[2] - p.pos[2]);
    if (dir.lengthSq() < 0.05 && S.off) return S.off.clone(); // looking straight down: keep the last offset
    const right = dir.lengthSq() < 0.05 ? V(1, 0, 0) : V(-dir.z, 0, dir.x).normalize();
    // how far the model's hips travel along that line, and which way
    let lo = 0, hi = 0; const h0 = hip(a.ideal.frames[0].P);
    for (const f of a.ideal.frames) { const d = hip(f.P).sub(h0).dot(right); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const travel = hi - lo, sign = hi > -lo + 0.2 ? -1 : 1; // stand on the side the model moves away from
    return (S.off = right.multiplyScalar(sign * (1.45 + travel)));
  }
  const hip = P => P[LM.hipL].clone().add(P[LM.hipR]).multiplyScalar(0.5);
  function groundY() { const P = S.a.ideal.all[0].P; return Math.max(-0.05, Math.min(P[LM.ankleL].y, P[LM.ankleR].y) - SOLE); }
  function pose(t, origin) { const a = S.a; rt.apply(framesAt({ frames: a.match.frames }, t), { origin, groundY: groundY(), lift: a.match.lift(t) }); }
  /** The path of the busier hand, for the clip (orange) and the model (blue). */
  function buildPaths() {
    if (paths) paths.group.removeFromParent();
    const a = S.a, I = a.ideal, g = new THREE.Group(), ug = new THREE.Group(); g.add(ug);
    const sd = I.range[0] + I.range[1] > I.range[2] + I.range[3] ? 'L' : 'R'; // the arm the model swings through the bigger arc
    const mk = (pts, color, host) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false })); l.renderOrder = 5; host.add(l); return l; };
    if (vfig.root.parent !== spec.root) spec.root.add(vfig.root);
    const uT = [], uP = [];
    for (const f of a.match.frames) { if (f.t < clock.t0 - 1e-6 || f.t > clock.t1 + 1e-6) continue; pose(f.t, V()); uT.push(f.t); uP.push(vfig.worldPos('wrist' + sd)); }
    const iT = [], iP = [];
    for (const f of I.src) { iT.push(f.t); iP.push(f.P[LM['wrist' + sd]].clone()); }
    paths = { group: g, ug, user: mk(uP, 0xff8a3d, ug), uT, ideal: mk(iP, 0x5aa9ff, g), iT };
    spec.root.add(g);
  }
  function update(t) {
    const a = S.a; if (!a || !mode) return;
    if (vfig.root.parent !== spec.root) spec.root.add(vfig.root);
    const ti = idealTime(t);
    spec.update(ti);
    const o = sideOffset();
    pose(t, o);
    if (paths) {
      paths.ug.position.copy(o); paths.group.visible = S.paths;
      paths.user.geometry.setDrawRange(0, paths.uT.filter(x => x <= t).length);
      paths.ideal.geometry.setDrawRange(0, paths.iT.filter(x => x <= ti).length);
    }
    syncPip(t);
    hud();
  }

  // picture-in-picture source video, kept in step with the clock
  const pip = $('#mvPip');
  pip.title = 'Your video. Tap to make it bigger or smaller.';
  pip.addEventListener('click', () => pip.classList.toggle('big'));
  function syncPip(t) {
    const a = S.a; const show = !!(a.videoUrl && S.pip);
    pip.hidden = !show; if (!show) return;
    if (pip.getAttribute('src') !== a.videoUrl) pip.src = a.videoUrl;
    const vt = a.videoT0 + t * a.speed;
    if (clock.running) {
      const rate = Math.min(16, Math.max(0.07, clock.speed * a.speed));
      if (Math.abs(pip.playbackRate - rate) > 1e-3) pip.playbackRate = rate;
      if (pip.paused) pip.play().catch(() => {});
      if (Math.abs(pip.currentTime - vt) > 0.12 * a.speed) pip.currentTime = vt;
    } else {
      if (!pip.paused) pip.pause();
      if (Math.abs(pip.currentTime - vt) > 0.01) pip.currentTime = vt;
    }
  }
  function hud() {
    const h = $('#mvHud'), m = bar.currentMark();
    h.textContent = ''; h.append(el('b', null, m ? m.label : `Your ${name()}`));
    h.append(el('div', null, `${clock.speed === 1 ? 'Real speed' : ({ 0.5: '½×', 0.25: '¼×', 0.1: '⅒×' }[clock.speed] || clock.speed + '×') + ' speed'} · orange = you`));
  }
  function setMarks() {
    const a = S.a, ms = a.cmp.moments;
    bar.setMarks(ms.map(m => ({ t: m.t, label: m.name, short: m.name.length > 12 ? m.name.slice(0, 11) + '…' : m.name, kind: 'major', note: m.note })));
    // moments that crowd together get room on the bar: half their real share, half an equal share
    const t0 = clock.t0, t1 = clock.t1, D = t1 - t0;
    const ts = [t0, ...ms.map(m => m.t).filter(t => t > t0 && t < t1), t1].filter((t, i, arr) => !i || t > arr[i - 1] + 1e-6), n = ts.length - 1;
    if (n < 3 || !ts.some((t, i) => i && (t - ts[i - 1]) / D < 0.03)) { bar.setWarp(null); return; }
    let u = 0; const w = ts.map((t, i) => [t, i ? (u += 0.5 * (t - ts[i - 1]) / D + 0.5 / n) : 0]); w[n][1] = 1; bar.setWarp(w);
  }
  const posRoute = n => `${S.sub.base}-video-pos-${n + 1}`;

  function showPlay(pos) {
    const sub = S.sub;
    if ((!S.a || S.a.key !== sub.key) && !restore()) { go(sub.base + '-video'); return; }
    const a = S.a;
    if (pos != null && !a.cmp.moments[pos]) { go(sub.base + '-video-play'); return; }
    ctx.useScene('mvideo'); mountStage('mvplay'); $('#mvBar').append(bar.el);
    if (!mode) { loadedFor = null; } // coming in fresh: the scene may have been left ghosted or re-angled by another screen
    ensureSpec(sub); mode = true;
    a.anch = anchors();
    const F = a.match.frames;
    clock.setRange(Math.max(F[0].t, a.match.t0 - 0.4), Math.min(F[F.length - 1].t, a.match.t1 + 0.8));
    setMarks();
    spec.root.add(vfig.root);
    const names = [...(basePresets.best ? ['best'] : []), 'side', 'right', 'front', 'behind', 'overhead'];
    if (S.entered !== a || !names.includes(ctx.curCam())) ctx.setCam(names.includes(sub.cam) ? sub.cam : names[0]);
    camRow($('#mvCams'), names, false, () => { placeCam(); update(clock.t); });
    setGhost(S.layout === 'overlay');
    buildPaths();
    optionRow();
    if (pos != null) {
      placeCam(S.entered !== a); S.entered = a;
      clock.pause(); clock.seek(a.cmp.moments[pos].t);
      renderPos(pos);
    } else {
      if (S.entered !== a) { S.entered = a; placeCam(true); clock.seek(clock.t0); clock.setSpeed(1); clock.play(); }
      renderPanel();
    }
    update(clock.t); stage.invalidate();
  }
  /** the sim's camera presets, moved and pulled back to hold both figures */
  function placeCam(instant) {
    const off = sideOffset(), np = {};
    for (const k in basePresets) {
      const P = basePresets[k], pos = V(...P.pos), tg = V(...P.target), half = off.clone().multiplyScalar(0.5);
      const back = pos.clone().sub(tg).multiplyScalar(1 + 0.22 * off.length());
      np[k] = { label: P.label, pos: tg.clone().add(half).add(back).toArray(), target: tg.clone().add(half).toArray() };
    }
    stage.setPresets(np);
    const c = ctx.curCam(); if (c && np[c]) stage.goTo(c, { instant: !!instant });
  }
  function optionRow() {
    const host = $('#mvOv'); host.textContent = '';
    const tog = (label, on, fn) => { const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = fn; host.append(b); };
    const lay = v => () => { S.layout = v; savePrefs(); setGhost(v === 'overlay'); placeCam(); optionRow(); update(clock.t); stage.invalidate(); };
    tog('Side by side', S.layout === 'side', lay('side'));
    tog('Overlay', S.layout === 'overlay', lay('overlay'));
    tog('Hand paths', S.paths, () => { S.paths = !S.paths; savePrefs(); optionRow(); update(clock.t); stage.invalidate(); });
    if (S.a.videoUrl) tog('Your video', S.pip, () => { S.pip = !S.pip; savePrefs(); optionRow(); update(clock.t); });
  }

  // ---------- panel ----------
  function head(p, eyebrow, title) { const h = el('div'); h.append(el('span', 'eyebrow', eyebrow), el('h2', null, title)); p.append(h); }
  const renderSide = () => { const m = /-video-pos-(\d+)$/.exec(ctx.route()); if (m) renderPos(+m[1] - 1); else renderPanel(); };
  function renderPanel() {
    const p = $('#mvPanel'); p.textContent = '';
    const a = S.a, m = a.match;
    head(p, `Filmed ${cameraSide(m.camAz, m.mirror)}${m.mirror ? ' · opposite hand, mirrored' : ''} · against ${S.sub.title}`, `Your ${name()} in 3D`);
    const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
    [['diffs', 'Differences'], ['positions', 'Positions'], ['numbers', 'Numbers']].forEach(([id, lab]) => {
      const b = el('button', null, lab); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.tab === id)); b.onclick = () => { S.tab = id; renderPanel(); }; tabs.append(b);
    });
    const body = el('div', 'vbody'); p.append(tabs, body);
    if (S.tab === 'diffs') diffsTab(body);
    if (S.tab === 'positions') positionsTab(body);
    if (S.tab === 'numbers') numbersTab(body);
    const row = el('div', 'btnrow');
    const nv = el('button', 'btn'); nv.type = 'button'; nv.textContent = 'Try another video'; nv.onclick = () => go(S.sub.base + '-video');
    row.append(nv); p.append(row);
    videoNote(p);
  }
  function videoNote(p) {
    const a = S.a, d = el('p', 'note');
    if (a.videoUrl) {
      d.textContent = (a.videoKept ? 'Your video is kept on this device only (never uploaded), so it is here next time. ' : '') + (a.videoNote ? a.videoNote + ' ' : '') + 'It plays in step with the 3D figure; tap it to make it bigger. ';
      if (a.videoKept) { const rm = el('button', 'linkbtn', 'Remove video from this device'); rm.type = 'button'; rm.onclick = removeVideo; d.append(rm); }
    } else d.textContent = a.videoNote || 'The 3D figure and numbers are kept on this device. Upload the clip again to see it alongside.';
    p.append(d, el('p', 'kbd', termsShort));
  }
  function momentBtn(n) {
    const mo = S.a.cmp.moments[n] || S.a.cmp.moments[0];
    const b = el('button', 'mbtn'); b.type = 'button'; b.textContent = `See it ${atMoment(mo.name)}`;
    b.onclick = () => go(posRoute(mo.n)); return b;
  }
  const measure = id => S.a.cmp.measures.find(x => x.id === id);
  function diffList() {
    const a = S.a;
    if (S.review) return S.review.faults.map(f => ({ ...f, source: 'claude' }));
    return a.cmp.diffs.map(d => ({ title: d.title, moment: d.moment, severity: d.severity, metric: d.measure, line: d.line, source: 'rules' }));
  }
  function diffsTab(body) {
    const a = S.a, list = diffList();
    if (S.review && S.review.headline) body.append(el('p', 'lead', S.review.headline));
    else body.append(el('p', 'lead', list.length ? `${list.length === 1 ? 'One thing differs' : list.length + ' things differ'} most from the model.` : `Nothing measurable stands apart from the model. Nice ${name()}.`));
    const cl = el('div', 'claude');
    if (!S.review) {
      const ask = el('button', 'btn cta'); ask.type = 'button'; ask.textContent = S.reviewBusy ? 'Claude is looking…' : 'Ask Claude why'; ask.disabled = !!S.reviewBusy;
      ask.onclick = askClaude;
      const stop = el('button', 'btn ghost'); stop.type = 'button'; stop.textContent = 'Stop'; stop.hidden = !S.reviewBusy; stop.onclick = () => S.reviewBusy && S.reviewBusy.abort();
      const r = el('div', 'btnrow'); r.append(ask, stop); cl.append(r);
      const st = el('p', 'status'); st.id = 'mvAskStatus'; st.setAttribute('aria-live', 'polite'); st.textContent = S.askMsg || 'Claude gets these measurements at each key moment (not the video), says which differences matter and why, and gives a fix and a drill.'; cl.append(st);
    } else cl.append(el('p', 'note', 'Explained by Claude from the measurements. Single-camera 3D is approximate, so treat it as a coach\'s read, not a lab report.'));
    body.append(cl);
    const ul = el('div', 'faults');
    list.forEach((f, i) => {
      const c = el('article', 'fault ' + (f.severity === 'major' ? 'major' : 'minor'));
      const top = el('div', 'fhead'); top.append(el('span', 'fnum', String(i + 1)), el('h3', null, f.title), el('span', `pill ${f.severity === 'major' ? 'bad' : 'warn'}`, f.severity === 'major' ? 'Big difference' : 'Smaller'));
      c.append(top);
      const mo = a.cmp.moments[f.moment], md = f.metric && measure(f.metric), r = md && mo && mo.rows.find(x => x.id === f.metric);
      if (r) c.append(el('p', 'fnums', `${md.name} ${atMoment(mo.name)}: you ${fmt(md.unit, r.you)} · model ${fmt(md.unit, r.model)}`));
      if (f.source === 'claude') [['What we see', f.what], ['What it costs', f.why], ['Fix', f.fix], ['Drill', f.drill]].forEach(([k, v]) => { if (v) { const d = el('p', 'fline'); d.append(el('b', null, k + ' '), document.createTextNode(v)); c.append(d); } });
      else if (mo && mo.note) { const d = el('p', 'fline'); d.append(el('b', null, 'The model here '), document.createTextNode(mo.note)); c.append(d); }
      c.append(momentBtn(f.moment));
      ul.append(c);
    });
    body.append(ul);
    if (S.review && S.review.good.length) { body.append(el('h3', null, 'Done well')); const g = el('ul', 'good'); S.review.good.forEach(x => g.append(el('li', null, x))); body.append(g); }
    body.append(el('p', 'note', (S.review && S.review.camera_tip ? S.review.camera_tip + ' ' : '') + 'A difference from the model is not always a fault: bodies and styles differ. One camera cannot see depth well, so movement toward or away from the lens is the least certain.'));
  }
  async function askClaude() {
    const a = S.a, sub = S.sub; const sample = await sampler();
    if (!sample) { S.askMsg = 'Claude is not reachable from this view (it needs the page open in claude.ai). The measured differences above still apply.'; renderSide(); return; }
    const ctl = S.reviewBusy = new AbortController(); S.askMsg = 'Claude is reading your key moments and numbers…'; renderSide();
    try {
      const brief = claudeBrief({ title: sub.title, sport: sub.sport, summary: sub.spec.summary, cmp: a.cmp, match: a.match, builtByClaude: sub.builtByClaude });
      const raw = await sample.json(claudePrompt(brief), { ...modelOptions(claudeAsk()), signal: ctl.signal, onText: ({ text }) => { const s = document.getElementById('mvAskStatus'); if (s) s.textContent = `Claude is writing… ${text.length.toLocaleString()} characters`; } });
      S.review = sanitizeReview(raw, a.cmp.moments.length); S.askMsg = ''; persist(a);
    } catch (e) {
      S.askMsg = e && e.code === 'not_granted' ? 'Claude was not allowed for this page.' : e && e.code === 'cancelled' ? 'Stopped.' : e && e.code === 'rate_limited' ? 'Claude is busy. Wait a minute and try again.' : e && e.code === 'invalid_json' ? 'Claude\'s answer could not be read. Try again.' : (e && e.message) || 'Something went wrong asking Claude.';
    } finally { S.reviewBusy = null; if (mode && S.a === a) renderSide(); }
  }
  function positionsTab(body) {
    const a = S.a, ul = el('ul', 'pos'), t0 = a.cmp.moments[0].t;
    a.cmp.moments.forEach(mo => {
      const li = el('li'), b = el('button'); b.type = 'button';
      b.append(el('span', 'pid', String(mo.n + 1)), el('span', 'pn', mo.name), el('span', 'muted', `${(mo.t - t0).toFixed(2)}s`));
      b.onclick = () => go(posRoute(mo.n)); li.append(b); ul.append(li);
    });
    body.append(ul);
    body.append(el('p', 'note', `Found by lining your ${name()} up with the model's, so both figures reach each position at the same point on the timeline. Open one to freeze it and compare the numbers.`));
  }
  function numbersTab(body) {
    const a = S.a, c = a.cmp;
    const tt = el('table', 'nums'); const h1 = el('tr'); ['Timing', 'You', 'Model'].forEach(h => h1.append(el('th', null, h))); tt.append(h1);
    const trow = (k, you, model, flag) => { const tr = el('tr', flag ? 'flag' : ''); tr.append(el('td', null, k), el('td', null, fmt('s', you)), el('td', null, fmt('s', model))); tt.append(tr); };
    trow(`Whole ${name()}`, c.total.you, c.total.model);
    c.timing.forEach(t => trow(t.name, t.you, t.model, t.model > 0.08 && (t.you / t.model > 1.8 || t.you / t.model < 0.55)));
    body.append(tt);
    const tb = el('table', 'nums'); const hr = el('tr'); ['Where you differ most', 'You', 'Model'].forEach(h => hr.append(el('th', null, h))); tb.append(hr);
    c.measures.forEach((md, j) => {
      let top = c.moments[0]; for (const mo of c.moments) if (mo.rows[j].over > top.rows[j].over) top = mo;
      const r = top.rows[j], tr = el('tr', r.hidden ? 'rough' : r.over > 1 ? 'flag' : '');
      const n = el('td'); n.append(el('b', null, md.name), el('small', null, `${atMoment(top.name)}${md.dir ? ' · ' + md.dir : ''}${r.hidden ? ' · hard to see from this camera' : ''}`));
      tr.append(n, el('td', null, fmt(md.unit, r.you)), el('td', null, fmt(md.unit, r.model))); tb.append(tr);
    });
    body.append(tb);
    body.append(el('p', 'note', `${a.match.found} of ${a.match.total} frames tracked. After lining the two up, your body sits within ${Math.round(a.match.angle)}° of the model's on average. Angles come from the 3D pose model and are approximate from one camera; heights are the most reliable.`));
  }
  function renderPos(n) {
    const a = S.a, p = $('#mvPanel'); p.textContent = '';
    const mo = a.cmp.moments[n], N = a.cmp.moments.length;
    head(p, `Your ${name()} against the model`, `${n + 1}. ${mo.name}`);
    if (mo.note) { const d = el('p', 'fline'); d.append(el('b', null, 'The model here '), document.createTextNode(mo.note)); p.append(d); }
    const tb = el('table', 'nums'); const hr = el('tr'); ['', 'You', 'Model'].forEach(h => hr.append(el('th', null, h))); tb.append(hr);
    a.cmp.measures.forEach((md, j) => { const r = mo.rows[j], tr = el('tr', r.hidden ? 'rough' : r.over > 1 ? 'flag' : ''); tr.append(el('td', null, md.name), el('td', null, fmt(md.unit, r.you)), el('td', null, fmt(md.unit, r.model))); tb.append(tr); });
    p.append(tb);
    const here = diffList().filter(f => f.moment === n);
    if (here.length) { p.append(el('h3', null, 'Differences at this moment')); here.forEach(f => { const d = el('p', 'fline'); d.append(el('b', null, f.title + '. '), document.createTextNode(f.source === 'claude' ? f.what : f.line)); p.append(d); }); }
    p.append(el('p', 'note', 'Highlighted rows are further from the model than one camera\'s margin of error. Grey rows point too much toward or away from the lens at this moment to measure from this camera. Angles are approximate; heights are the most reliable.'));
    const row = el('div', 'btnrow');
    const prev = el('button', 'btn'); prev.type = 'button'; prev.textContent = 'Previous'; prev.disabled = n <= 0; prev.onclick = () => go(posRoute(n - 1));
    const next = el('button', 'btn'); next.type = 'button'; next.textContent = 'Next'; next.disabled = n >= N - 1; next.onclick = () => go(posRoute(n + 1));
    const play = el('button', 'btn cta'); play.type = 'button'; play.textContent = 'Play from here'; play.onclick = () => { clock.setSpeed(0.25); clock.play(); };
    row.append(prev, next, play); p.append(row);
    videoNote(p);
    p.append(el('p', 'kbd', `Back returns to the full ${name()}. Drag the 3D view to see this position from any side.`));
  }

  function showUpload() {
    leave(); clock.pause();
    $('#mvStatus').textContent = S.statusFor === S.sub.key ? $('#mvStatus').textContent : ''; S.statusFor = S.sub.key;
    buildUploadUI();
    if (S.url && preview.getAttribute('src') !== S.url) preview.src = S.url;
  }

  return {
    /** tail: '' (upload), '-play' or '-pos-<n>'. sub: the sim, from the page. */
    routes(sub, tail) {
      const base = sub.base, nm = sub.name || 'motion';
      if (!tail) return { title: `Fix my ${nm}`, parent: base, screen: 'mvup', mv: { base } };
      if (tail === '-play') return { title: `Your ${nm}`, parent: base + '-video', screen: 'mvplay', mv: { base } };
      const n = +tail.slice(5) - 1; if (!(n >= 0 && n < 12)) return null;
      const mo = S.a && S.a.key === sub.key && S.a.cmp.moments[n];
      return { title: mo ? mo.name : 'Position', parent: base + '-video-play', screen: 'mvplay', mv: { base, pos: n } };
    },
    show(info, sub) {
      if (S.sub && S.sub.key !== sub.key) { if (S.busy) S.busy.abort(); if (S.url) dropFile(); } // a clip chosen for one sim is not carried into another
      S.sub = sub;
      if (info.screen === 'mvup') showUpload(); else showPlay(info.mv.pos);
    },
    update, leave,
    onTime() { if (mode && S.a) hud(); },
    get active() { return mode; },
    /** for the dev scripts: run a saved track through the fit without a video */
    debug: { analyse: (track, sub, hand = 'auto') => { try { if (track.found == null) track = cleanTrack(fixSwaps(track), { win: 1 }); // a raw track from dev/motion-track.mjs
       const a = analyse({ key: sub.key, track, speed: 1, hand, videoT0: 0, title: '' }, sub); return { ok: true, gate: lastGate, diffs: a.cmp.diffs.map(d => d.title), times: a.match.times, model: a.ideal.moments.map(m => m.t), core: [a.ideal.t0, a.ideal.t1], t0: a.match.t0, t1: a.match.t1 }; } catch (e) { return { ok: false, gate: lastGate, error: e.message }; } }, idealOf, state: S },
  };
}
