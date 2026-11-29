// What the upload box shows before and after a clip is chosen, shared by every
// "Fix my ..." screen. A file name alone does not say "that worked, now press
// Rebuild in 3D", so a chosen clip gets a tick, the words "Video ready" and the
// next step, the box turns solid, and "Choose a video" steps back to a plain
// "Choose a different video" so Rebuild is the one highlighted button.

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/**
 * Draw the box for the current state. drop: the box; hint: its empty-state text;
 * info: the line under the button; choose: the "Choose a video" label (its words
 * sit in a .lbl span). file: the chosen File or null. emptyHint: the empty-state
 * words. found: what the page looks for, e.g. "a golf swing". shown: the clip is
 * already playing in the box (it was found), so only its name is listed.
 */
export function showPicked({ drop, hint, info, choose, file, emptyHint, found, shown = false }) {
  drop.classList.toggle('ready', !!file && !shown);
  choose.classList.toggle('cta', !file);
  choose.querySelector('.lbl').textContent = file ? 'Choose a different video' : 'Choose a video';
  info.textContent = '';
  if (!file) { hint.hidden = false; hint.textContent = emptyHint; return; }
  const name = `${file.name} · ${(file.size / 1e6).toFixed(1)} MB`;
  hint.hidden = true;
  if (shown) { info.append(el('div', 'filename', name)); return; }
  const head = el('div', 'ready-head'); head.append(el('span', 'tick', '✓'), el('b', null, 'Video ready'));
  info.append(head, el('div', 'filename', name), el('div', 'ready-next', `Press Rebuild in 3D to start. The clip shows here once ${found} is found in it.`));
}

/** Say it where the button is, and bring the button into view (on a phone it sits below the filming tips). */
export function pointToRebuild({ go, status }) {
  status.className = 'status ready'; status.textContent = 'Video ready. Press Rebuild in 3D.';
  const r = go.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight) go.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
