// "Fix my swing": upload a swing video, rebuild it in 3D on the Swing Lab
// figure, play it beside the ideal swing on the shared playback bar, measure
// the classic faults and ask Claude to explain them.
// Routes: golf-video (upload) > golf-video-play (3D comparison) > golf-video-pos-<id>.
import { THREE, mat } from './lib/stage.js';
import { Figure } from './lib/figure.js';
import { trackVideo, cleanTrack, videoReady, loadPoseModel } from './lib/posevideo.js';
import { toScene, framesAt, Retargeter } from './lib/retarget.js';
import { termsAgreed, agreeTerms, withTerms, showTerms } from './lib/videoterms.js';
import { claudeAsk, modelOptions } from './lib/claudeprefs.js';
import { VIEWS, VIDEO_SPEEDS, COMPARE_CLUBS, KEY_POSITIONS, detectPhases, checkGolfSwing, measure, fmtMetric, fmtRange, poseNumbers, figureLandmarks, claudeBrief, keyFrameNumbers, claudePrompt, sanitizeReview } from './sims/golf/video.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STORE_KEY = 'sf.video.v1';
const VIDEO_MAX_MB = 150; // bigger clips are not kept on the device

// The last video, kept on this device only (IndexedDB), so it is still there on a revisit.
const vidDB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('sf-video', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async run(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('clips', mode); const r = fn(tx.objectStore('clips')); tx.oncomplete = () => { db.close(); res(r && r.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; }); },
  put(v) { return this.run('readwrite', st => st.put(v, 'last')); },
  get() { return this.run('readonly', st => st.get('last')); },
  del() { return this.run('readwrite', st => st.delete('last')); },
};

// Short, rule-based explanations so the page is useful before (or without) Claude.
const WHY = {
  sway: ['Your hips slide away from the target instead of turning. You then have to slide back to find the ball, so the low point moves around: fat and thin shots, and blocks.', 'Turn your trail hip back, as if into a wall just outside your trail foot. Feel pressure on the inside of the trail foot.'],
  headLat: ['Your head drifts toward the target in the backswing, which usually means your weight went the wrong way. You fall back through impact: weak slices and thin shots.', 'Let your head and chest stay over or slightly behind the ball as you turn back.'],
  tiltTop: ['At the top your upper body leans toward the target (a reverse pivot). From there the club comes down steep and you fall back: pulls, slices and fat shots.', 'Feel your trail shoulder go back and up while your sternum stays behind the ball.'],
  slide: ['At impact your hips have not moved toward the target, so your weight is still back. The club bottoms out early: fat or thin shots, and a flip with the hands.', 'Start the downswing by shifting pressure into your lead foot before you turn.'],
  earlyExt: ['Your hips push toward the ball in the downswing, so you stand up and lose room for your arms. The club flips or gets stuck: blocks, hooks and thin shots.', 'Keep your backside on an imaginary wall behind you all the way to impact.'],
  spineLoss: ['You lose the forward bend you set at address, standing up before impact. That lifts the club: thin and topped shots, and blocks.', 'Keep your chest pointing at the ball until after impact. Feel your trail hip turn back, not forward.'],
  ott: ['From the top your hands move out toward the ball instead of dropping down. The club comes across the ball from outside to in: slices and pulls.', 'Start down by letting your trail elbow drop toward your trail hip before you turn hard.'],
  headY: ['Your head moves up or down a lot by impact, which changes how far you are from the ball: fat and thin contact.', 'Keep your head height steady until the ball is gone.'],
  leadArmTop: ['Your lead arm bends a lot at the top, which shortens the swing arc and makes the strike less consistent.', 'Make a slightly shorter backswing with a straighter (not locked) lead arm.'],
  chicken: ['Your lead elbow bends and pulls in just after impact (a chicken wing). The face often stays open: weak fades and slices.', 'Let both arms extend toward the target after impact, with the lead forearm rotating over.'],
  trailKnee: ['Your trail leg straightens in the backswing, so the hips over-turn and you lose the posture you set up.', 'Keep a little flex in the trail knee until the top.'],
  tempo: ['Your downswing starts in a rush compared with the backswing. That usually throws the club outside and steals lag.', 'Count "one-two-three" back and "four" down; the Tour average is about 3 : 1.'],
};

export function initVideo(ctx) {
  const { $, el, chip, go, stage, golf, clock, bar, camRow, mountStage, store, sampler } = ctx;
  const S = {
    view: 'face', lefty: false, club: '7i', speed: 1, file: null, url: null,
    a: null, tab: 'faults', busy: null, review: null, reviewBusy: null, layout: 'side', paths: true, pip: true,
  };
  Object.assign(S, store.get('sf.video.prefs', {}), { file: null, url: null });
  // saved choices may come from an older version of the page: fall back to the defaults for anything that no longer exists
  if (!VIEWS[S.view]) S.view = 'face';
  if (!COMPARE_CLUBS.some(c => c[0] === S.club)) S.club = '7i';
  if (!VIDEO_SPEEDS.some(v => v[0] === S.speed)) S.speed = 1;
  S.lefty = S.lefty === true;
  if (S.agreed === true) agreeTerms(); // agreed in an older version of the page: carried over, not asked again
  delete S.agreed;
  const vfig = new Figure({ glove: 'L', colors: { shirt: 0xd8692e, pants: 0x2b2f38, cap: 0x15211a } });
  const rt = new Retargeter(vfig);
  let mode = false, savedOverlays = null, ghostOn = false;
  let paths = null;

  // ---------- upload screen ----------
  const preview = $('#vidPreview');
  function savePrefs() { store.set('sf.video.prefs', { view: S.view, lefty: S.lefty, club: S.club, speed: S.speed, layout: S.layout, paths: S.paths, pip: S.pip }); }
  function setFile(file, url) {
    if (S.url && S.url.startsWith('blob:') && S.url !== url) URL.revokeObjectURL(S.url);
    S.file = file; S.url = url;
    // the clip is not shown until a golf swing is found in it (see checkGolfSwing)
    preview.src = url || ''; if (!url) preview.removeAttribute('src');
    preview.hidden = true; $('#vidDropHint').hidden = false;
    $('#vidDropHint').textContent = file ? 'Video chosen. It appears here only after a golf swing is found in it.' : DROP_HINT;
    $('#vidFileName').textContent = file ? `${file.name} · ${(file.size / 1e6).toFixed(1)} MB` : '';
    buildUploadUI();
  }
  const DROP_HINT = $('#vidDropHint').textContent;
  /** forget the chosen clip completely: nothing shown, nothing kept */
  function dropFile() {
    if (S.url && S.url.startsWith('blob:')) URL.revokeObjectURL(S.url);
    S.file = null; S.url = null; $('#vidFile').value = '';
    setFile(null, null); preview.load();
  }
  // the terms come up on the first press of "Choose a video"; agreeing carries straight on to the file picker
  $('#vidFile').addEventListener('click', e => { if (!termsAgreed()) { e.preventDefault(); withTerms(() => $('#vidFile').click()); } });
  $('#vidFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) setFile(f, URL.createObjectURL(f)); });
  const drop = $('#vidDrop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('video/')) withTerms(() => setFile(f, URL.createObjectURL(f))); });

  function buildUploadUI() {
    const vc = $('#vidViewChips'); vc.textContent = '';
    Object.values(VIEWS).forEach(v => vc.append(chip(v.name, v.blurb, S.view === v.id, () => { S.view = v.id; savePrefs(); buildUploadUI(); })));
    $('#vidViewNote').textContent = S.view === 'face' ? 'Face-on shows sway, reverse pivot, hip shift and head movement. Early extension and over the top need a down-the-line video.' : 'Down the line shows early extension, posture loss and an over-the-top move. Sway and reverse pivot need a face-on video.';
    const hc = $('#vidHandChips'); hc.textContent = '';
    [[false, 'Right-handed'], [true, 'Left-handed']].forEach(([v, l]) => hc.append(chip(l, null, S.lefty === v, () => { S.lefty = v; savePrefs(); buildUploadUI(); })));
    const cc = $('#vidClubChips'); cc.textContent = '';
    COMPARE_CLUBS.forEach(([id, l]) => cc.append(chip(l, null, S.club === id, () => { S.club = id; savePrefs(); buildUploadUI(); })));
    const sc = $('#vidSpeedChips'); sc.textContent = '';
    VIDEO_SPEEDS.forEach(([v, l]) => sc.append(chip(l, v === 1 ? 'normal video' : `${v * 30} fps played at 30`, S.speed === v, () => { S.speed = v; savePrefs(); buildUploadUI(); })));
    // always on the page: dimmed with a hint until a video is chosen, never hidden behind the terms
    const gb = $('#vidGo'), why = !S.url && !S.busy ? 'Choose a video first' : '';
    gb.disabled = !!S.busy; gb.setAttribute('aria-disabled', why ? 'true' : 'false'); gb.title = why;
    $('#vidLast').hidden = !restore(true);
  }
  $('#vidTerms').onclick = showTerms;
  $('#vidLast').onclick = () => { if (restore()) go('golf-video-play'); };

  // ---------- analysis ----------
  $('#vidStop').onclick = () => S.busy && S.busy.abort();
  $('#vidGo').onclick = async () => {
    if (S.busy) return;
    const st = $('#vidStatus'), prog = $('#vidProg');
    if (!S.url) { st.className = 'status'; st.textContent = 'Choose a video first.'; return; }
    if (!termsAgreed()) { withTerms(() => $('#vidGo').click()); return; }
    const ctl = S.busy = new AbortController();
    $('#vidGo').disabled = true; $('#vidStop').hidden = false; prog.hidden = false; prog.value = 0; st.className = 'status';
    const say = (msg, p) => { st.textContent = msg; if (p != null) prog.value = p; };
    try {
      await videoReady(preview);
      const dur = preview.duration;
      if (!isFinite(dur) || dur <= 0) throw new Error('The video has no length the browser can read.');
      await loadPoseModel(m => say(m, 0.02));
      // long clips: a quick coarse pass finds the swing, then the full pass covers only that window
      let t0 = 0, t1 = dur;
      const win = [2.6 * S.speed, 2.2 * S.speed];
      if (dur > win[0] + win[1] + 0.5) {
        const coarse = await trackVideo(preview, { fps: 6, signal: ctl.signal, onProgress: (m, p) => say('Finding the swing in the clip…', 0.05 + 0.25 * (p || 0)) });
        const tSw = fastestHands(coarse);
        t0 = Math.max(0, tSw - win[0]); t1 = Math.min(dur, tSw + win[1]);
      }
      const raw = await trackVideo(preview, { fps: 30, t0, t1, signal: ctl.signal, onProgress: (m, p) => say(m, (t0 > 0 || t1 < dur ? 0.3 : 0.05) + 0.65 * (p || 0)) });
      say('Rebuilding your swing in 3D…', 0.97);
      const track = cleanTrack(raw);
      if (S.speed !== 1) { track.frames.forEach(f => { f.t /= S.speed; }); track.fps *= S.speed; track.duration /= S.speed; }
      const a = analyse({ track, view: S.view, lefty: S.lefty, club: S.club, speed: S.speed, videoT0: t0 });
      a.videoUrl = S.url; a.title = S.file ? S.file.name : 'Your swing';
      S.a = a; S.review = null; persist(a); saveVideo(a);
      preview.hidden = false; $('#vidDropHint').hidden = true; // a swing was found: the clip can be shown
      say(''); prog.hidden = true;
      go('golf-video-play');
    } catch (e) {
      st.className = 'status err';
      if (e && e.code === 'cancelled') st.textContent = 'Stopped.';
      else if (e && e.code === 'model') st.textContent = e.message; // the download failed: the video stays chosen for another try
      else {
        // not a readable golf swing: build nothing, show nothing, keep nothing
        dropFile();
        st.textContent = e && e.code === 'format' ? e.message : NO_SWING;
      }
      prog.hidden = true; console.error(e);
    } finally { S.busy = null; $('#vidStop').hidden = true; buildUploadUI(); }
  };
  function fastestHands(tr) {
    let best = 0, bt = 0; const F = tr.frames;
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1].img, b = F[i].img; if (!a || !b) continue;
      const d = Math.hypot((a[15][0] + a[16][0] - b[15][0] - b[16][0]) / 2 * tr.w, (a[15][1] + a[16][1] - b[15][1] - b[16][1]) / 2 * tr.h);
      if (d > best) { best = d; bt = (F[i - 1].t + F[i].t) / 2; }
    }
    return tr.t0 + bt;
  }

  const TERMS_SHORT = 'Everything here is an estimate from one camera, for practice only, not professional coaching or medical advice. You are responsible for the videos you use and for any screenshots or recordings you make of this page.';
  const NO_SWING = 'No golf swing found in this video, so nothing was built and the video has been cleared from this page. Use a clip of one full golf swing with your whole body and the club in view, the camera held still, filmed face-on or down the line.';
  /** Everything derived from a cleaned track: scene points, key positions, metrics, ideal comparison. */
  function analyse(a) {
    const opts = { camAz: VIEWS[a.view].camAz, mirror: a.lefty, autoYaw: 30 };
    let scene = toScene(a.track, opts);
    let ph = detectPhases(scene.frames);
    scene = toScene(a.track, { ...opts, refFrame: ph.i.address }); // square up at address
    ph = detectPhases(scene.frames);
    const gate = checkGolfSwing(scene.frames, ph, { view: a.view });
    if (a.track.found != null && a.track.found < 0.7 * a.track.frames.length) gate.failed.push('person'), gate.ok = false;
    if (!gate.ok) { console.info('not a golf swing:', gate.failed.join(', ')); throw Object.assign(new Error(NO_SWING), { code: 'notgolf', gate }); }
    const metrics = measure(scene.frames, ph, { view: a.view, club: a.club });
    loadIdeal(a.club);
    const ideal = idealTrack();
    const idealMetrics = measure(ideal.frames, ideal.ph, { view: 'ideal', club: a.club });
    return { ...a, scene, ph, metrics, ideal, idealMetrics };
  }
  function idealSetup(club) { return { club, terrain: club === 'D' ? 'tee' : 'fairway', slope: 'flat', sev: 2, player: 'tour', shape: 'straight', traj: 'normal' }; }
  let idealKey = null;
  function loadIdeal(club) {
    const k = 'video:' + club;
    if (idealKey === k && golf.setup && golf.rig) return;
    golf.load(idealSetup(club), 7); idealKey = k; ctx.invalidate();
  }
  ctx.onGolfLoad = () => { idealKey = null; };
  function idealTrack() {
    const sw = golf.sw, mk = id => sw.marks.find(m => m.id === id).t;
    const keyT = { address: mk('P1') - 0.3, takeaway: mk('P1'), p3: mk('P3'), top: mk('P4'), p6: mk('P6'), impact: sw.impactT, finish: mk('P10') };
    const frames = [], inv = new THREE.Matrix4().copy(golf.rig.matrixWorld).invert();
    const cm = golf.camMode; golf.camMode = 'fixed';
    for (let t = keyT.address - 0.2; t <= keyT.finish + 0.3; t += 1 / 120) { golf.update(t); frames.push({ t, P: figureLandmarks(golf.fig, inv) }); }
    golf.camMode = cm;
    const i = {}; for (const k in keyT) i[k] = frames.reduce((b, f, n) => Math.abs(f.t - keyT[k]) < Math.abs(frames[b].t - keyT[k]) ? n : b, 0);
    const t = {}; for (const k in i) t[k] = frames[i[k]].t;
    return { frames, ph: { i, t } };
  }

  // ---------- persistence: numbers in localStorage, the video in IndexedDB ----------
  async function saveVideo(a) {
    a.videoKept = false; a.videoNote = '';
    try {
      if (S.file && S.file.size <= VIDEO_MAX_MB * 1e6) await vidDB.put({ blob: S.file, type: S.file.type, title: a.title });
      else { await vidDB.del(); if (S.file) a.videoNote = `This video is over ${VIDEO_MAX_MB} MB, so it is not kept for your next visit.`; return; }
      a.videoKept = true;
    } catch (e) { console.warn('video not saved', e); a.videoNote = 'This browser would not keep the video for your next visit.'; }
    if (S.a === a && ctx.route().startsWith('golf-video-')) renderSide();
  }
  async function loadSavedVideo(a) {
    try {
      const v = await vidDB.get(); if (!v || S.a !== a) return;
      const blob = v.blob || null;
      if (!blob || S.a !== a) return;
      a.videoUrl = URL.createObjectURL(blob); a.videoKept = true;
      if (ctx.route().startsWith('golf-video-')) { optionRow(); renderSide(); update(clock.t); }
    } catch (e) { console.warn('saved video unavailable', e); }
  }
  async function removeVideo() {
    const a = S.a; try { await vidDB.del(); } catch (e) { /* nothing stored */ }
    if (a && a.videoUrl) { if (a.videoUrl !== S.url) URL.revokeObjectURL(a.videoUrl); a.videoUrl = null; }
    if (a) { a.videoKept = false; a.videoNote = 'Video removed from this device. The 3D swing and numbers stay.'; }
    pip.removeAttribute('src'); pip.load(); optionRow(); renderSide(); update(clock.t);
  }
  /** re-render whichever panel is showing (full swing or a key position) */
  function renderSide() { const m = /^golf-video-pos-(\w+)$/.exec(ctx.route()); if (m) renderPos(m[1]); else renderPanel(); }
  function persist(a) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ track: a.track, view: a.view, lefty: a.lefty, club: a.club, speed: a.speed, videoT0: a.videoT0, title: a.title, review: S.review })); } catch (e) { /* storage full or blocked: fine */ }
  }
  function restore(check) {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { saved = null; }
    if (!saved || !saved.track) return false;
    if (check) return true;
    try { S.a = analyse(saved); S.a.title = saved.title; S.a.videoUrl = null; S.review = saved.review || null; loadSavedVideo(S.a); return true; }
    catch (e) {
      console.warn(e);
      if (e && e.code === 'notgolf') { try { localStorage.removeItem(STORE_KEY); } catch { /* blocked */ } vidDB.del().catch(() => {}); }
      return false;
    }
  }

  // ---------- 3D comparison ----------
  function enter() {
    if (mode) return;
    mode = true; savedOverlays = { ...golf.overlays };
    Object.keys(golf.overlays).forEach(k => golf.overlays[k] = false);
  }
  function leave() {
    if (!mode) return;
    mode = false; if (savedOverlays) Object.assign(golf.overlays, savedOverlays);
    setGhost(false); vfig.root.removeFromParent(); if (paths) { paths.group.removeFromParent(); }
    const pip = $('#vidPip'); pip.pause();
  }
  ctx.leaveVideo = leave;
  function setGhost(on) {
    if (ghostOn === on) return; ghostOn = on;
    const mats = new Set(); golf.fig.root.traverse(o => o.isMesh && mats.add(o.material)); if (golf.club) golf.club.traverse(o => o.isMesh && mats.add(o.material));
    mats.forEach(m => { m.transparent = on; m.opacity = on ? 0.35 : 1; m.depthWrite = !on; m.needsUpdate = true; });
    golf.fig.root.traverse(o => { if (o.isMesh) o.castShadow = !on; });
  }
  /** user clip time -> ideal swing time, matched at the key positions */
  function idealTime(t) {
    const a = S.a, u = ['address', 'takeaway', 'top', 'impact', 'finish'];
    const xs = u.map(k => a.ph.t[k]), ys = u.map(k => a.ideal.ph.t[k]);
    for (let i = 1; i < xs.length; i++) if (xs[i] <= xs[i - 1]) xs[i] = xs[i - 1] + 1e-3;
    if (t <= xs[0]) return Math.max(0, ys[0] + (t - xs[0]));
    for (let i = 1; i < xs.length; i++) if (t <= xs[i]) return ys[i - 1] + (t - xs[i - 1]) / (xs[i] - xs[i - 1]) * (ys[i] - ys[i - 1]);
    return Math.min(golf.duration, ys[ys.length - 1] + (t - xs[xs.length - 1]));
  }
  function sideOffset() {
    if (S.layout !== 'side') return V();
    const cam = ctx.curCam() || (S.a.view === 'dtl' ? 'dtl' : 'face');
    return cam === 'dtl' || cam === 'target' ? V(0, 0, -1.5) : V(-1.75, 0, 0);
  }
  function originFor() {
    const a = S.a; const P = a.scene.frames[a.ph.i.address].P, Q = a.ideal.frames[a.ideal.ph.i.address].P;
    const hu = P[23].clone().add(P[24]).multiplyScalar(0.5), hi = Q[23].clone().add(Q[24]).multiplyScalar(0.5);
    return V(hi.x - hu.x, 0, hi.z - hu.z).add(sideOffset());
  }
  function buildPaths() {
    if (paths) paths.group.removeFromParent();
    const a = S.a, g = new THREE.Group();
    const mk = (pts, color) => { const geo = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false })); l.renderOrder = 5; g.add(l); return l; };
    const o = originFor();
    const uT = a.scene.frames.map(f => f.t), uP = a.scene.frames.map(f => f.P[15].clone().add(f.P[16]).multiplyScalar(0.5).add(o));
    // the user's points are hip-centred + measured shift; the figure is grounded, so match its height
    const dy = groundShift();
    uP.forEach(p => p.y += dy);
    const iT = a.ideal.frames.map(f => f.t), iP = a.ideal.frames.map(f => f.P[15].clone().add(f.P[16]).multiplyScalar(0.5));
    paths = { group: g, user: mk(uP, 0xff8a3d), uT, ideal: mk(iP, 0x5aa9ff), iT, origin: o };
    golf.rig.add(g);
  }
  function groundShift() {
    // vertical offset between scene points and the grounded figure at address
    const a = S.a; rt.apply(a.scene.frames[a.ph.i.address].P, { origin: V() });
    const inv = new THREE.Matrix4().copy(golf.rig.matrixWorld).invert();
    const w = vfig.worldPos('wristL').applyMatrix4(inv).add(vfig.worldPos('wristR').applyMatrix4(inv)).multiplyScalar(0.5);
    const P = a.scene.frames[a.ph.i.address].P; return w.y - (P[15].y + P[16].y) / 2;
  }
  function update(t) {
    const a = S.a; if (!a || !golf.rig) return;
    if (vfig.root.parent !== golf.rig) golf.rig.add(vfig.root);
    const ti = idealTime(t);
    golf.update(ti);
    const o = originFor();
    rt.apply(framesAt(a.scene, t), { origin: o, groundY: 0 });
    if (paths) {
      const n = paths.uT.filter(x => x <= t).length; paths.user.geometry.setDrawRange(0, n);
      const m = paths.iT.filter(x => x <= ti).length; paths.ideal.geometry.setDrawRange(0, m);
      paths.group.visible = S.paths;
      if (paths.origin.distanceTo(o) > 1e-4) buildPaths();
    }
    syncPip(t);
    hud(t);
  }
  ctx.updateVideo = update;

  // picture-in-picture source video, kept in step with the clock
  const pip = $('#vidPip');
  pip.title = 'Your video. Tap to make it bigger or smaller.';
  pip.addEventListener('click', () => pip.classList.toggle('big'));
  function syncPip(t) {
    const a = S.a; const show = !!(a.videoUrl && S.pip);
    pip.hidden = !show; if (!show) return;
    if (pip.getAttribute('src') !== a.videoUrl) pip.src = a.videoUrl;
    const vt = a.videoT0 + t * a.speed;
    if (clock.running) {
      const rate = Math.min(16, clock.speed * a.speed);
      if (Math.abs(pip.playbackRate - rate) > 1e-3) pip.playbackRate = rate;
      if (pip.paused) pip.play().catch(() => {});
      if (Math.abs(pip.currentTime - vt) > 0.12 * a.speed) pip.currentTime = vt;
    } else {
      if (!pip.paused) pip.pause();
      if (Math.abs(pip.currentTime - vt) > 0.01) pip.currentTime = vt;
    }
  }
  function hud(t) {
    const h = $('#vidHud'); const m = bar.currentMark();
    h.textContent = ''; h.append(el('b', null, m ? m.label : 'Address'));
    h.append(el('div', null, `${clock.speed === 1 ? 'Real speed' : ({ 0.5: '½×', 0.25: '¼×', 0.1: '⅒×' }[clock.speed] || clock.speed + '×') + ' speed'} · orange = you, blue = ideal`));
  }

  function faultsList() {
    const a = S.a;
    if (S.review) return S.review.faults.map(f => ({ ...f, source: 'claude', m: a.metrics.find(x => x.id === f.metric) }));
    return a.metrics.filter(m => m.fault).sort((x, y) => (x.fault.sev === 'major' ? 0 : 1) - (y.fault.sev === 'major' ? 0 : 1)).slice(0, 4)
      .map(m => ({ title: m.fault.title, moment: m.at, severity: m.fault.sev, metric: m.id, m, source: 'rules' }));
  }
  function setMarks() {
    const a = S.a;
    const ms = KEY_POSITIONS.map(k => ({ t: a.ph.t[k.id], label: k.name, short: k.short, kind: ['address', 'top', 'impact', 'finish'].includes(k.id) ? 'major' : 'minor', id: k.id }));
    bar.setMarks(ms);
    const t0 = clock.t0, t1 = clock.t1, P = a.ph.t;
    bar.setWarp([[t0, 0], [Math.max(t0 + 1e-3, P.takeaway), 0.1], [P.top, 0.45], [P.impact, 0.72], [Math.max(P.impact + 1e-3, t1), 1]]);
  }

  function showPlay(pos) {
    if (!S.a && !restore()) { go('golf-video'); return; }
    const a = S.a;
    ctx.useScene('video'); enter(); mountStage('vidplay'); $('#barSlot3').append(bar.el);
    loadIdeal(a.club);
    golf.camMode = 'fixed';
    if (vfig.root.parent !== golf.rig) golf.rig.add(vfig.root);
    const F = a.scene.frames;
    clock.setRange(Math.max(F[0].t, a.ph.t.address - 0.35), Math.min(F[F.length - 1].t, a.ph.t.finish + 0.6));
    setMarks();
    setGhost(S.layout === 'overlay');
    buildPaths();
    camRow($('#vidCams'), ['face', 'dtl', 'target', 'overhead'], false, () => { buildPaths(); update(clock.t); placeCam(); });
    optionRow();
    if (pos) {
      clock.pause(); clock.seek(a.ph.t[pos]);
      renderPos(pos);
    } else {
      if (S.entered !== a) { S.entered = a; ctx.setCam(a.view === 'dtl' ? 'dtl' : 'face'); placeCam(true); clock.seek(clock.t0); clock.setSpeed(1); clock.play(); }
      renderPanel();
    }
    update(clock.t);
  }
  /** camera presets around the ideal golfer, widened to fit both golfers side by side */
  function placeCam(instant) {
    golf.setPresets();
    const off = sideOffset(); const P = stage.presets;
    const shift = off.clone().multiplyScalar(0.5).applyMatrix4(new THREE.Matrix4().extractRotation(golf.rig.matrixWorld));
    const np = {};
    for (const k in P) {
      const pos = V(...P[k].pos), tg = V(...P[k].target);
      const back = pos.clone().sub(tg).multiplyScalar(S.layout === 'side' ? 1.4 : 1.05);
      const lift = k === 'overhead' ? V() : V(0, 0.12, 0); // frame both golfers a little lower, clear of the camera chips
      np[k] = { label: P[k].label, pos: tg.clone().add(shift).add(back).add(lift).toArray(), target: tg.clone().add(shift).add(lift).toArray() };
    }
    stage.setPresets(np);
    const c = ctx.curCam(); if (c) stage.goTo(c, { instant: !!instant });
  }
  function optionRow() {
    const host = $('#vidOv'); host.textContent = '';
    const tog = (label, on, fn) => { const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = fn; host.append(b); };
    tog('Side by side', S.layout === 'side', () => { S.layout = 'side'; savePrefs(); setGhost(false); buildPaths(); placeCam(); optionRow(); update(clock.t); });
    tog('Overlay', S.layout === 'overlay', () => { S.layout = 'overlay'; savePrefs(); setGhost(true); buildPaths(); placeCam(); optionRow(); update(clock.t); });
    tog('Hand paths', S.paths, () => { S.paths = !S.paths; savePrefs(); optionRow(); update(clock.t); });
    if (S.a.videoUrl) tog('Your video', S.pip, () => { S.pip = !S.pip; savePrefs(); optionRow(); update(clock.t); });
  }

  // ---------- panel ----------
  function head(p, eyebrow, title) { const h = el('div'); h.append(el('span', 'eyebrow', eyebrow), el('h2', null, title)); p.append(h); }
  function renderPanel() {
    const p = $('#vidPanel'); p.textContent = '';
    const a = S.a;
    head(p, `${VIEWS[a.view].name}${a.lefty ? ' · left-handed (mirrored)' : ''} · vs ideal ${COMPARE_CLUBS.find(c => c[0] === a.club)[1]}`, 'Your swing in 3D');
    const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
    [['faults', 'Faults'], ['positions', 'Positions'], ['numbers', 'Numbers']].forEach(([id, lab]) => {
      const b = el('button', null, lab); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(S.tab === id)); b.onclick = () => { S.tab = id; renderPanel(); }; tabs.append(b);
    });
    const body = el('div', 'vbody'); p.append(tabs, body);
    if (S.tab === 'faults') faultsTab(body);
    if (S.tab === 'positions') positionsTab(body);
    if (S.tab === 'numbers') numbersTab(body);
    const row = el('div', 'btnrow');
    const nv = el('button', 'btn'); nv.type = 'button'; nv.textContent = 'Try another video'; nv.onclick = () => go('golf-video');
    row.append(nv); p.append(row);
    videoNote(p);
  }
  function videoNote(p) {
    const a = S.a, d = el('p', 'note');
    if (a.videoUrl) {
      d.textContent = (a.videoKept ? 'Your video is kept on this device only (never uploaded), so it is here next time. ' : '') + (a.videoNote ? a.videoNote + ' ' : '') + 'It plays in step with the 3D swing; tap it to make it bigger. ';
      if (a.videoKept) { const rm = el('button', 'linkbtn', 'Remove video from this device'); rm.type = 'button'; rm.onclick = removeVideo; d.append(rm); }
    } else d.textContent = a.videoNote || 'The 3D swing and numbers are kept on this device. Upload the clip again to see it alongside.';
    p.append(d, el('p', 'kbd', TERMS_SHORT));
  }
  function momentBtn(id) {
    const k = KEY_POSITIONS.find(x => x.id === id) || KEY_POSITIONS[4];
    const b = el('button', 'mbtn'); b.type = 'button'; b.textContent = `See it at ${k.name.toLowerCase()}`;
    b.onclick = () => go('golf-video-pos-' + k.id); return b;
  }
  function faultsTab(body) {
    const a = S.a, list = faultsList();
    if (S.review && S.review.headline) body.append(el('p', 'lead', S.review.headline));
    else body.append(el('p', 'lead', list.length ? `${list.length === 1 ? 'One thing stands' : list.length + ' things stand'} out in the numbers from this ${VIEWS[a.view].name.toLowerCase()} video.` : 'Nothing measurable stands out from this angle. Nice swing.'));
    // Claude
    const cl = el('div', 'claude');
    if (!S.review) {
      const ask = el('button', 'btn cta'); ask.type = 'button'; ask.textContent = S.reviewBusy ? 'Claude is looking…' : 'Ask Claude why'; ask.disabled = !!S.reviewBusy;
      ask.onclick = askClaude;
      const stop = el('button', 'btn ghost'); stop.type = 'button'; stop.textContent = 'Stop'; stop.hidden = !S.reviewBusy; stop.onclick = () => S.reviewBusy && S.reviewBusy.abort();
      const r = el('div', 'btnrow'); r.append(ask, stop); cl.append(r);
      const st = el('p', 'status'); st.id = 'vidAskStatus'; st.setAttribute('aria-live', 'polite'); st.textContent = S.askMsg || 'Claude gets the six key positions and these measurements (not the video), names the root cause and gives a fix and a drill.'; cl.append(st);
    } else {
      cl.append(el('p', 'note', 'Explained by Claude from the measurements. Single-camera 3D is approximate, so treat it as a coach\'s read, not a lab report.'));
    }
    body.append(cl);
    const ul = el('div', 'faults');
    list.forEach((f, i) => {
      const c = el('article', 'fault ' + (f.severity === 'major' ? 'major' : 'minor'));
      const top = el('div', 'fhead'); top.append(el('span', 'fnum', String(i + 1)), el('h3', null, f.title), el('span', `pill ${f.severity === 'major' ? 'bad' : 'warn'}`, f.severity === 'major' ? 'Main fault' : 'Minor'));
      c.append(top);
      if (f.m) c.append(el('p', 'fnums', `You ${fmtMetric(f.m)} · ideal swing ${fmtMetric(f.m, a.idealMetrics.find(x => x.id === f.m.id).value)} · typical ${fmtRange(f.m)}${f.m.rough ? ' · rough from this angle' : ''}`));
      if (f.source === 'claude') {
        [['What we see', f.what], ['Why it hurts', f.why], ['Fix', f.fix], ['Drill', f.drill]].forEach(([k, v]) => { if (v) { const d = el('p', 'fline'); d.append(el('b', null, k + ' '), document.createTextNode(v)); c.append(d); } });
      } else if (WHY[f.metric]) {
        const [why, fix] = WHY[f.metric];
        const d1 = el('p', 'fline'); d1.append(el('b', null, 'Why it hurts '), document.createTextNode(why)); c.append(d1);
        const d2 = el('p', 'fline'); d2.append(el('b', null, 'Fix '), document.createTextNode(fix)); c.append(d2);
      }
      c.append(momentBtn(f.moment));
      ul.append(c);
    });
    body.append(ul);
    if (S.review && S.review.good.length) { body.append(el('h3', null, 'Done well')); const g = el('ul', 'good'); S.review.good.forEach(x => g.append(el('li', null, x))); body.append(g); }
    const hidden = a.metrics.filter(m => !m.reliable && m.needs !== '3d' && m.needs !== 'turn').map(m => m.name.toLowerCase());
    body.append(el('p', 'note', (S.review && S.review.camera_tip ? S.review.camera_tip + ' ' : '') + `Not measurable from ${VIEWS[a.view].name.toLowerCase()}: ${[...new Set(hidden)].join(', ')}. Film the other angle to check those.`));
  }
  async function askClaude() {
    const a = S.a; const sample = await sampler();
    if (!sample) { S.askMsg = 'Claude is not reachable from this view (it needs the page open in claude.ai). The measured faults above still apply.'; renderPanel(); return; }
    const ctl = S.reviewBusy = new AbortController(); S.askMsg = 'Claude is reading your key positions and numbers…'; renderPanel();
    try {
      const A = a.scene.frames[a.ph.i.address].P;
      const keyFrames = {}; KEY_POSITIONS.forEach(k => { keyFrames[k.id] = keyFrameNumbers(a.scene.frames[a.ph.i[k.id]].P, A); });
      const brief = claudeBrief({ metrics: a.metrics, ideal: a.idealMetrics, ph: a.ph, keyFrames, view: a.view, club: a.club, lefty: a.lefty, speed: a.speed, found: a.track.found, total: a.track.frames.length });
      const raw = await sample.json(claudePrompt(brief), { ...modelOptions(claudeAsk()), signal: ctl.signal, onText: ({ text }) => { const s = document.getElementById('vidAskStatus'); if (s) s.textContent = `Claude is writing… ${text.length.toLocaleString()} characters`; } });
      S.review = sanitizeReview(raw); S.askMsg = ''; persist(a);
      const ms = bar.marks; setMarks(); void ms;
    } catch (e) {
      S.askMsg = e && e.code === 'not_granted' ? 'Claude was not allowed for this page.' : e && e.code === 'cancelled' ? 'Stopped.' : e && e.code === 'rate_limited' ? 'Claude is busy. Wait a minute and try again.' : e && e.code === 'invalid_json' ? 'Claude\'s answer could not be read. Try again.' : (e && e.message) || 'Something went wrong asking Claude.';
    } finally { S.reviewBusy = null; if (ctx.route().startsWith('golf-video-play')) renderPanel(); }
  }
  function positionsTab(body) {
    const a = S.a, ul = el('ul', 'pos');
    KEY_POSITIONS.forEach(k => {
      const li = el('li'), b = el('button'); b.type = 'button';
      b.append(el('span', 'pid', k.short), el('span', 'pn', k.name), el('span', 'muted', `${(a.ph.t[k.id] - a.ph.t.address).toFixed(2)}s`));
      b.onclick = () => go('golf-video-pos-' + k.id); li.append(b); ul.append(li);
    });
    body.append(ul);
    body.append(el('p', 'note', `Found automatically from your hands' path. Tempo ${fmtMetric(a.metrics.find(m => m.id === 'tempo'))} (ideal about 3 : 1). Both golfers hit each position at the same moment on the timeline.`));
  }
  function numbersTab(body) {
    const a = S.a, tb = el('table', 'nums');
    const hr = el('tr'); ['Measure', 'You', 'Ideal swing', 'Typical'].forEach(h => hr.append(el('th', null, h))); tb.append(hr);
    a.metrics.forEach((m, i) => {
      const tr = el('tr', m.fault ? 'flag' : m.rough ? 'rough' : '');
      const n = el('td'); n.append(el('b', null, m.name), el('small', null, m.dir + (m.rough ? ' · rough from this angle' : '')));
      tr.append(n, el('td', null, fmtMetric(m)), el('td', null, fmtMetric(m, a.idealMetrics[i].value)), el('td', null, fmtRange(m)));
      tb.append(tr);
    });
    body.append(tb);
    body.append(el('p', 'note', `Typical ranges are approximate values for good players. ${a.track.found} of ${a.track.frames.length} frames tracked. One camera cannot see depth well, so "rough" rows are estimates.`));
  }
  function renderPos(id) {
    const a = S.a, p = $('#vidPanel'); p.textContent = '';
    const i = KEY_POSITIONS.findIndex(k => k.id === id), k = KEY_POSITIONS[i];
    head(p, 'Your swing vs ideal', k.name);
    const A = a.scene.frames[a.ph.i.address].P, P = a.scene.frames[a.ph.i[id]].P;
    const IA = a.ideal.frames[a.ideal.ph.i.address].P, IP = a.ideal.frames[a.ideal.ph.i[id]].P;
    const yours = poseNumbers(P, A), ideal = poseNumbers(IP, IA);
    const tb = el('table', 'nums'); const hr = el('tr'); ['', 'You', 'Ideal'].forEach(h => hr.append(el('th', null, h))); tb.append(hr);
    yours.forEach(([kname, v], j) => { const tr = el('tr'); tr.append(el('td', null, kname), el('td', null, v), el('td', null, ideal[j][1])); tb.append(tr); });
    p.append(tb);
    const here = faultsList().filter(f => f.moment === id);
    if (here.length) { p.append(el('h3', null, 'Faults at this moment')); here.forEach(f => { const d = el('p', 'fline'); d.append(el('b', null, f.title + '. '), document.createTextNode(f.source === 'claude' ? f.what : (WHY[f.metric] || [''])[0])); p.append(d); }); }
    p.append(el('p', 'note', `Turns and angles come from the 3D pose model; from one camera they are approximate.${a.view === 'face' ? ' "To ball" distances are rough from face-on.' : ' "To target" distances are rough from down the line.'}`));
    const row = el('div', 'btnrow');
    const prev = el('button', 'btn'); prev.type = 'button'; prev.textContent = 'Previous'; prev.disabled = i <= 0; prev.onclick = () => go('golf-video-pos-' + KEY_POSITIONS[i - 1].id);
    const next = el('button', 'btn'); next.type = 'button'; next.textContent = 'Next'; next.disabled = i >= KEY_POSITIONS.length - 1; next.onclick = () => go('golf-video-pos-' + KEY_POSITIONS[i + 1].id);
    const play = el('button', 'btn cta'); play.type = 'button'; play.textContent = 'Play from here'; play.onclick = () => { clock.setSpeed(0.25); clock.play(); };
    row.append(prev, next, play); p.append(row);
    videoNote(p);
    p.append(el('p', 'kbd', 'Back returns to the full swing. Drag the 3D view to see this position from any side.'));
  }

  function showUpload() {
    leave(); clock.pause(); buildUploadUI();
    if (S.url && preview.getAttribute('src') !== S.url) preview.src = S.url;
  }

  return {
    routes(r) {
      if (r === 'golf-video') return { title: 'Fix my swing', parent: 'golf', screen: 'vidup' };
      if (r === 'golf-video-play') return { title: (S.a && S.a.title) ? 'Your swing' : 'Your swing', parent: 'golf-video', screen: 'vidplay' };
      const m = /^golf-video-pos-(\w+)$/.exec(r);
      if (m && KEY_POSITIONS.find(k => k.id === m[1])) return { title: KEY_POSITIONS.find(k => k.id === m[1]).name, parent: 'golf-video-play', screen: 'vidplay', vpos: m[1] };
      return null;
    },
    show(info) { if (info.screen === 'vidup') showUpload(); else showPlay(info.vpos); },
    onTime(t) { if (mode && S.a) hud(t); },
    get active() { return mode; },
  };
}
