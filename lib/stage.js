// 3D stage shared by every Sportifacts sim: renderer, sky, sun with shadows,
// orbit camera you can drag to any angle, named camera presets with smooth
// moves, and a frame loop. Sims add their own ground and props.
//
// Drawing on demand (opts.onDemand): the frame loop always runs the frame
// functions, but the scene is only drawn when the stage is on screen and
// something changed: invalidate() was called (the clock moved, a setting
// changed), the viewer pressed or typed something, or the camera moved. A
// paused sim, a stage scrolled out of view and the hub therefore cost no GPU
// work. A redraw at least once a second covers anything that forgot to call
// invalidate().
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export { THREE };

export class Stage {
  constructor(host, opts = {}) {
    this.host = host;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opts.preserve });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.domElement.className = 'stage-canvas';
    r.domElement.setAttribute('aria-label', opts.label || '3D view. Drag to orbit, scroll or pinch to zoom.');
    r.domElement.setAttribute('role', 'img');
    host.append(r.domElement);

    const s = this.scene = new THREE.Scene();
    this.setSky(opts.sky || { top: 0x5b8fd6, horizon: 0xcfe3f2, ground: 0x7a9a5a });
    s.fog = new THREE.Fog(opts.fog || 0xcfe3f2, 120, 900);

    const cam = this.camera = new THREE.PerspectiveCamera(opts.fov || 38, 1, 0.05, 3000);
    cam.position.set(0, 1.4, 5);
    const ctl = this.controls = new OrbitControls(cam, r.domElement);
    ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.target.set(0, 1, 0);
    ctl.minDistance = 0.4; ctl.maxDistance = 600; ctl.maxPolarAngle = Math.PI * 0.495;
    ctl.addEventListener('start', () => { this.userMoved = true; this.anim = null; this.onUserOrbit && this.onUserOrbit(); });

    const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a6a35, 0.9); s.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
    sun.position.set(-6, 12, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 40;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    s.add(sun); s.add(sun.target);

    this.presets = {};
    this.frameFns = new Set();
    this.last = performance.now();
    this.onDemand = !!opts.onDemand; this.visible = !this.onDemand; this.need = 2; this.drawn = 0; // drawn: frames drawn so far (for checks)
    const seenPos = new THREE.Vector3(NaN), seenTarget = new THREE.Vector3(); let seenAt = 0;
    if (this.onDemand) {
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) this.invalidate(); }).observe(host);
      else this.visible = true;
      // anything the viewer does may change the scene; what follows from it (camera moves, the clock) keeps itself drawn
      const wake = () => this.invalidate(3);
      ['pointerdown', 'pointerup', 'keydown', 'keyup', 'input', 'change'].forEach(ev => document.addEventListener(ev, wake, { capture: true, passive: true }));
      ['hashchange', 'resize', 'focus', 'pageshow'].forEach(ev => window.addEventListener(ev, wake));
      document.addEventListener('visibilitychange', wake);
    }
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.resize();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
      this.frameFns.forEach(fn => fn(dt));
      this.stepAnim(dt);
      ctl.update();
      if (this.onDemand) {
        if (!this.visible) return;
        const moved = !(cam.position.distanceToSquared(seenPos) < 1e-8) || ctl.target.distanceToSquared(seenTarget) > 1e-8; // a tenth of a millimetre
        if (!moved && this.need <= 0 && now - seenAt < 1000) return;
        if (this.need > 0) this.need--;
        seenPos.copy(cam.position); seenTarget.copy(ctl.target); seenAt = now;
      }
      r.render(s, cam); this.drawn++;
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** Ask for the scene to be drawn on the next frame(s). Call after changing anything in the scene outside a frame function. */
  invalidate(frames = 2) { if (frames > this.need) this.need = frames; }
  /** The stage was just put on screen: draw straight away, without waiting to be told it is in view. */
  show() { if (this.onDemand) this.visible = true; this.invalidate(); }
  setSky({ top, horizon, ground }) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 256);
    const hex = v => '#' + new THREE.Color(v).getHexString();
    grd.addColorStop(0, hex(top)); grd.addColorStop(0.48, hex(horizon)); grd.addColorStop(0.52, hex(horizon)); grd.addColorStop(1, hex(ground));
    g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.mapping = THREE.EquirectangularReflectionMapping;
    this.scene.background = tex;
  }
  /** Keep the shadow box centred on what matters (e.g. the athlete). */
  shadowFocus(v, size = 5) {
    this.sun.target.position.copy(v); this.sun.position.copy(v).add(new THREE.Vector3(-6, 12, 8));
    const sc = this.sun.shadow.camera; sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.updateProjectionMatrix();
  }
  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.invalidate();
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
  }
  onFrame(fn) { this.frameFns.add(fn); return () => this.frameFns.delete(fn); }
  /** presets: {name: {pos:[x,y,z], target:[x,y,z], label}} */
  setPresets(p) { this.presets = p; }
  goTo(name, { instant = false, dur = 0.9 } = {}) {
    const p = typeof name === 'string' ? this.presets[name] : name; if (!p) return;
    const to = { pos: new THREE.Vector3(...p.pos), target: new THREE.Vector3(...p.target) };
    this.userMoved = false;
    if (instant) { this.camera.position.copy(to.pos); this.controls.target.copy(to.target); this.anim = null; return; }
    this.anim = { from: { pos: this.camera.position.clone(), target: this.controls.target.clone() }, to, t: 0, dur };
  }
  /** Set camera directly this frame (follow cams); cancels a preset move. */
  place(pos, target, lerp = 1) {
    this.camera.position.lerp(pos, lerp); this.controls.target.lerp(target, lerp); this.anim = null;
  }
  stepAnim(dt) {
    const a = this.anim; if (!a) return;
    a.t = Math.min(1, a.t + dt / a.dur); const e = a.t < .5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2;
    this.camera.position.lerpVectors(a.from.pos, a.to.pos, e); this.controls.target.lerpVectors(a.from.target, a.to.target, e);
    if (a.t >= 1) this.anim = null;
  }
  snapshot() { this.renderer.render(this.scene, this.camera); return this.renderer.domElement.toDataURL('image/png'); }
}

/** Small helpers for building props. */
export function mat(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0, ...opts.extra }); }
export function mesh(geo, material, { cast = true, receive = false } = {}) { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive; return m; }

/** A striped grass texture (mowing lines) drawn on a canvas. */
export function grassTexture(a = '#5f9a3e', b = '#558f37', stripes = 8, noise = 0.06) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < stripes; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 256 / stripes, 256, 256 / stripes); }
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 255 * noise; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n * 0.5; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
