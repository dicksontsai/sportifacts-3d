// Video -> 3D pose track, all in the browser. Runs the MediaPipe Pose
// Landmarker on every frame of an uploaded clip and returns, per frame, the 33
// image landmarks (normalised x,y in the frame) and the 33 world landmarks
// (metres, origin at the hip centre). Nothing leaves the page.
//
// The model and runtime are self-hosted next to the page (artifact sandboxes
// block CDN fetches at runtime): lib/vendor/mediapipe/vision_bundle.mjs,
// wasm/vision_wasm_internal.{js,wasm}, models/pose_landmarker_full.b64.txt
// (base64 because artifacts only serve web file types).
//
//   const track = await trackVideo(videoEl, {fps: 30, onProgress, signal})
//   track = {fps, w, h, duration, frames: [{t, img: [[x,y,z,vis]x33] | null, world: [[x,y,z,vis]x33] | null}]}

export const LM = {
  nose: 0, earL: 7, earR: 8, shoulderL: 11, shoulderR: 12, elbowL: 13, elbowR: 14, wristL: 15, wristR: 16,
  pinkyL: 17, pinkyR: 18, indexL: 19, indexR: 20, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26,
  ankleL: 27, ankleR: 28, heelL: 29, heelR: 30, toeL: 31, toeR: 32
};
// MediaPipe "left" is the person's left. Mirroring a clip swaps these pairs.
export const LR_PAIRS = [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]];

const base = new URL('./vendor/mediapipe/', import.meta.url);
let loading = null;

/** Load (once) the pose model. GPU first, CPU if the GPU delegate fails. */
export function loadPoseModel(onStatus = () => {}) {
  if (loading) return loading;
  loading = (async () => {
    onStatus('Loading the pose model (about 15 MB, first time only)…');
    const { PoseLandmarker } = await import(new URL('vision_bundle.mjs', base).href);
    const fileset = { wasmLoaderPath: new URL('wasm/vision_wasm_internal.js', base).href, wasmBinaryPath: new URL('wasm/vision_wasm_internal.wasm', base).href };
    const res = await fetch(new URL('models/pose_landmarker_full.b64.txt', base));
    if (!res.ok) throw new Error('pose model download failed: ' + res.status);
    const b64 = await res.text();
    const bin = atob(b64.trim()), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const opts = d => ({ baseOptions: { modelAssetBuffer: buf, delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
    try { return await PoseLandmarker.createFromOptions(fileset, opts('GPU')); }
    catch (e) { console.warn('GPU delegate failed, using CPU', e); return await PoseLandmarker.createFromOptions(fileset, opts('CPU')); }
  })();
  // a failed download is not the video's fault: say so, and let the next press try again
  loading = loading.catch(e => { loading = null; console.error(e); throw Object.assign(new Error('The pose model could not be loaded. Check your connection, then press Rebuild in 3D again.'), { code: 'model' }); });
  return loading;
}

function seek(video, t) {
  return new Promise((res, rej) => {
    if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) { res(); return; }
    const done = () => { video.removeEventListener('seeked', done); video.removeEventListener('error', fail); res(); };
    const fail = () => { video.removeEventListener('seeked', done); rej(new Error('The video could not be read.')); };
    video.addEventListener('seeked', done); video.addEventListener('error', fail);
    video.currentTime = t;
  });
}

/** Wait until a <video> has metadata and a first frame. */
export function videoReady(video) {
  return new Promise((res, rej) => {
    if (video.readyState >= 2 && video.videoWidth) { res(); return; }
    const ok = () => { cleanup(); res(); }, bad = () => { cleanup(); rej(Object.assign(new Error('This video format is not supported by the browser. Try an MP4 (H.264) or WebM file.'), { code: 'format' })); };
    const cleanup = () => { video.removeEventListener('loadeddata', ok); video.removeEventListener('error', bad); };
    video.addEventListener('loadeddata', ok); video.addEventListener('error', bad);
  });
}

const r4 = n => Math.round(n * 1e4) / 1e4;
const pack = lms => lms ? lms.map(p => [r4(p.x), r4(p.y), r4(p.z), Math.round((p.visibility ?? 1) * 100) / 100]) : null;

/** Track every frame of [t0, t1] at `fps`. Seeks frame by frame, so it is exact and repeatable. */
export async function trackVideo(video, { fps = 30, t0 = 0, t1 = null, onProgress = () => {}, signal } = {}) {
  await videoReady(video);
  const lm = await loadPoseModel(onProgress);
  const end = Math.min(t1 ?? video.duration, video.duration - 1e-3);
  const n = Math.max(1, Math.floor((end - t0) * fps) + 1);
  const frames = [];
  video.pause();
  // Copy each decoded frame to a canvas first: some browsers hand the GPU a stale
  // texture for a paused, seeked <video>, but a 2D canvas always holds the new frame.
  const sc = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
  const cv = document.createElement('canvas'); cv.width = Math.round(video.videoWidth * sc); cv.height = Math.round(video.videoHeight * sc);
  const ctx = cv.getContext('2d', { willReadFrequently: false });
  let ts = (performance.now() | 0) + 1; // VIDEO mode needs strictly increasing timestamps
  for (let i = 0; i < n; i++) {
    if (signal && signal.aborted) throw Object.assign(new Error('Stopped.'), { code: 'cancelled' });
    const t = t0 + i / fps;
    await seek(video, t);
    let res = null;
    ctx.drawImage(video, 0, 0, cv.width, cv.height);
    try { res = lm.detectForVideo(cv, ts); } catch (e) { console.warn(e); }
    ts += Math.round(1000 / fps);
    frames.push({ t: r4(t - t0), img: pack(res?.landmarks?.[0]), world: pack(res?.worldLandmarks?.[0]) });
    if (i % 3 === 0 || i === n - 1) onProgress(`Tracking your body: frame ${i + 1} of ${n}`, (i + 1) / n);
    if (i % 6 === 5) await new Promise(r => setTimeout(r, 0)); // let the page paint
  }
  return { v: 1, fps, w: video.videoWidth, h: video.videoHeight, t0, duration: (n - 1) / fps, frames };
}

/** Fill gaps (no detection) by linear interpolation and smooth with a centred window. */
export function cleanTrack(track, { win = 2 } = {}) {
  const F = track.frames, n = F.length;
  const ok = F.map(f => !!(f.img && f.world));
  const good = ok.filter(Boolean).length;
  if (good < Math.max(8, n * 0.4)) throw new Error(`Only ${good} of ${n} frames found a person. Film the whole body, side-on light, and keep the camera still.`);
  const fill = key => {
    const out = F.map(f => f[key] && f[key].map(p => p.slice()));
    let last = -1;
    for (let i = 0; i < n; i++) {
      if (!ok[i]) continue;
      if (last < 0) for (let k = 0; k < i; k++) out[k] = out[i].map(p => p.slice());
      else if (i - last > 1) for (let k = last + 1; k < i; k++) { const f = (k - last) / (i - last); out[k] = out[last].map((p, j) => p.map((v, c) => v + (out[i][j][c] - v) * f)); }
      last = i;
    }
    for (let k = last + 1; k < n; k++) out[k] = out[last].map(p => p.slice());
    // smoothing (visibility left alone)
    const sm = out.map((fr, i) => fr.map((p, j) => {
      const o = p.slice();
      for (let c = 0; c < 3; c++) { let s = 0, w = 0; for (let k = -win; k <= win; k++) { const q = out[i + k]; if (!q) continue; const wt = win + 1 - Math.abs(k); s += q[j][c] * wt; w += wt; } o[c] = s / w; }
      return o;
    }));
    return sm;
  };
  const img = fill('img'), world = fill('world');
  return { ...track, found: good, frames: F.map((f, i) => ({ t: f.t, img: img[i], world: world[i], detected: ok[i] })) };
}
