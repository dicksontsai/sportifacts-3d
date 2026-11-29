// Startup stays light: checks that index.html preloads exactly the modules app.js imports at startup
// (so they download in parallel), and that the video screens (golf's and the shared one) and the pose tracker stay out of that set.
import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const seen = new Set();
(function walk(file) {
  if (seen.has(file)) return; seen.add(file);
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  for (const m of src.matchAll(/^\s*(?:import|export)\b[^'"\n]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
    const spec = m[1] || m[2]; if (spec.startsWith('.')) walk(path.posix.join(path.posix.dirname(file), spec));
  }
})('app.js');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const pre = new Set([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]));
const missing = [...seen].filter(f => !pre.has(f)), extra = [...pre].filter(f => !seen.has(f));
const lazy = ['video-screen.js', 'motion-video.js', 'lib/motionmatch.js', 'lib/videoterms.js', 'lib/videopick.js', 'lib/posevideo.js', 'lib/retarget.js', 'sims/golf/video.js'].filter(f => seen.has(f));
let bad = 0;
if (missing.length) { bad++; console.error('index.html is missing <link rel="modulepreload"> for:', missing.join(', ')); }
if (extra.length) { bad++; console.error('index.html preloads modules app.js does not import at startup:', extra.join(', ')); }
if (lazy.length) { bad++; console.error('these must load on demand, not at startup:', lazy.join(', ')); }
if (/<section data-screen="hub" hidden/.test(html)) { bad++; console.error('the hub must be visible in the HTML so it paints before the scripts load'); }
if (bad) process.exit(1);
console.log(`preloads ok: ${seen.size} startup modules, the video screens and the pose tracker load on demand`);
