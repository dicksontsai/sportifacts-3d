// Keyframe channels and a playback clock shared by every Sportifacts sim.
// Channels use monotone cubic (PCHIP) interpolation: smooth, and it never
// overshoots a keyframe, so a pose never swings past where a coach put it.

/** Build a monotone cubic interpolator from times[] and values[]. */
export function pchip(times, values) {
  const n = times.length;
  if (n === 1) return () => values[0];
  const h = [], d = [];
  for (let i = 0; i < n - 1; i++) { h[i] = times[i + 1] - times[i]; d[i] = (values[i + 1] - values[i]) / h[i]; }
  const m = new Array(n);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return t => {
    if (t <= times[0]) return values[0];
    if (t >= times[n - 1]) return values[n - 1];
    let i = 0; while (i < n - 2 && t > times[i + 1]) i++;
    const s = (t - times[i]) / h[i], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * values[i] + (s3 - 2 * s2 + s) * h[i] * m[i]
      + (-2 * s3 + 3 * s2) * values[i + 1] + (s3 - s2) * h[i] * m[i + 1];
  };
}

/**
 * keys: [{t, ...channels}] sorted by t. Channels missing from a key are
 * interpolated from neighbours that have them. Returns sample(t) -> object.
 */
export function channels(keys) {
  const names = new Set();
  keys.forEach(k => Object.keys(k).forEach(n => n !== 't' && typeof k[n] === 'number' && names.add(n)));
  const fns = {};
  names.forEach(n => {
    const ks = keys.filter(k => typeof k[n] === 'number');
    fns[n] = pchip(ks.map(k => k.t), ks.map(k => k[n]));
  });
  return t => { const o = {}; for (const n in fns) o[n] = fns[n](t); return o; };
}

/** Real-time clock with speed, pause, seek. Drives the playback bar. */
export class Clock {
  constructor() { this.t = 0; this.t0 = 0; this.t1 = 1; this.speed = 1; this.running = false; this.listeners = new Set(); this.loop = false; }
  setRange(t0, t1) { this.t0 = t0; this.t1 = t1; this.t = Math.min(Math.max(this.t, t0), t1); this.emit(); }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { this.listeners.forEach(fn => fn(this)); }
  play() { if (this.t >= this.t1 - 1e-4) this.t = this.t0; this.running = true; this.emit(); }
  pause() { this.running = false; this.emit(); }
  toggle() { this.running ? this.pause() : this.play(); }
  seek(t) { this.t = Math.min(Math.max(t, this.t0), this.t1); this.emit(); }
  setSpeed(s) { this.speed = s; this.emit(); }
  tick(dtReal) {
    if (!this.running) return;
    this.t += dtReal * this.speed;
    if (this.t >= this.t1) { if (this.loop) this.t = this.t0; else { this.t = this.t1; this.running = false; } }
    this.emit();
  }
}
