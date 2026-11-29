// The terms for using a video, shared by every "Fix my ..." flow. They are short
// and they sit in a popup: the action buttons stay on the page, and the first
// press of one that needs a video asks for agreement. Agreement is remembered
// on the device, once for all flows.
//
//   withTerms(() => fileInput.click())   // runs straight away if already agreed, else after "I agree"
//   showTerms()                          // read them again

const KEY = 'sf.video.terms';
export const TERMS = [
  'Use only a video you have the right to use: of yourself, or of someone who agreed. What you film and share is your responsibility.',
  'The video stays on your device. Only measurements go to Claude, and only when you ask.',
  'Results are estimates from one camera, for practice. They are not coaching or medical advice. Stop if anything hurts.',
];

let agreed = false; // also kept in memory, for a browser that blocks storage
export function termsAgreed() {
  if (agreed) return true;
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); agreed = !!v && typeof v === 'object' && v.agreed === true; } catch { /* blocked or damaged: ask again */ }
  return agreed;
}
/** Record agreement (also used to carry over an agreement saved by an older version of the page). */
export function agreeTerms() {
  agreed = true;
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, agreed: true })); } catch { /* remembered for this visit only */ }
}

let dlg = null, onAgree = null;
function build() {
  if (dlg) return dlg;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  dlg = el('dialog', 'termsdlg'); dlg.setAttribute('aria-labelledby', 'termsTitle');
  const h = el('h2', null, 'Before you use a video'); h.id = 'termsTitle';
  const ul = el('ul', 'tips'); TERMS.forEach(t => ul.append(el('li', null, t)));
  const row = el('div', 'btnrow');
  const yes = el('button', 'btn cta', 'I agree'); yes.type = 'button'; yes.id = 'termsAgree';
  const no = el('button', 'btn', 'Cancel'); no.type = 'button'; no.id = 'termsCancel';
  row.append(yes, no);
  dlg.append(h, ul, row);
  // the action runs inside the press itself, so the browser still treats it as the viewer's own (a file picker needs that)
  yes.onclick = () => { const run = onAgree; onAgree = null; agreeTerms(); dlg.close(); if (run) run(); };
  no.onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // a press on the backdrop
  dlg.addEventListener('close', () => { onAgree = null; });
  document.body.append(dlg);
  return dlg;
}
function open(run) {
  const d = build(), seen = termsAgreed() && !run;
  onAgree = run || null;
  d.querySelector('#termsAgree').hidden = seen;
  d.querySelector('#termsCancel').textContent = seen ? 'Close' : 'Cancel';
  if (d.open) return;
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
}

/** Run `fn` now if the viewer has agreed, otherwise show the terms and run it when they press "I agree". */
export function withTerms(fn) { if (termsAgreed()) fn(); else open(fn); }
/** Show the terms to read again. */
export function showTerms() { open(null); }
