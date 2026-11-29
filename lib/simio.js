// Export and import of sim specs, so a sim that looks wrong can be saved, shared and loaded back
// in for debugging. An export is plain JSON: the spec exactly as Claude wrote it, plus how it was
// built (the request, the full prompt, the model and effort) and where the viewer was looking.
// It also keeps the versions of a sim: a rebuild or an enhancement is a new version, not another copy.
// Nothing here runs a spec; the caller passes an imported spec through sanitizeSpec as usual.

export const EXPORT_KIND = 'sportifacts-sim';
export const FAILED_KIND = 'sportifacts-failed-build';
const MAX_IMPORT = 1e6; // characters

/**
 * Which model wrote an answer, as far as the page can know. `asked` = {model, modelTier, effort} sent with the
 * call; `result` = what the sample call resolved with (modelApplied is present only when the named model answered).
 * `model` is the id that answered, or null when a fallback from the tier answered and the page was not told which.
 */
export function modelRecord(asked, result) {
  const a = asked || {}, r = result || {}, model = typeof r.modelApplied === 'string' && r.modelApplied ? r.modelApplied : null;
  const rec = { model, modelRequested: a.model || null, modelTier: a.modelTier || 'default', modelTierApplied: typeof r.modelTierApplied === 'string' ? r.modelTierApplied : null, effort: a.effort || null };
  if (!model) rec.modelNote = a.model ? 'The requested model did not answer, or this app does not report it. A model from the tier in modelTierApplied answered and the page was not told which one.' : 'No model was named, so the page was only told the tier that answered.';
  return rec;
}

/**
 * Read Claude's reply as one JSON value: the whole reply, else the body of one code fence, else the text from
 * the first { or [ to the last } or ]. Throws {code: 'invalid_json', text} when nothing parses.
 */
export function parseReply(text) {
  const t = String(text == null ? '' : text).trim(), tries = [t];
  const f = t.match(/```[a-zA-Z]*\s*([\s\S]*?)```/); if (f) tries.push(f[1].trim());
  const a = t.search(/[{[]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); if (a >= 0 && b > a) tries.push(t.slice(a, b + 1));
  for (const s of tries) { try { return JSON.parse(s); } catch { } }
  throw { code: 'invalid_json', message: 'The reply held no JSON value.', text: t };
}

/** Build details kept beside a stored spec under `_meta` (sanitizeSpec ignores it). `asked` and `result` as in modelRecord. */
export function buildMeta({ request, prompt, asked, result, replyChars }) {
  return { request, prompt, ...modelRecord(asked, result), truncated: !!(result && result.truncated), replyChars: replyChars || null, builtAt: new Date().toISOString() };
}

/** The spec without its build details or its other versions: what the player and the chat should see. */
export function bareSpec(raw) { if (!raw || typeof raw !== 'object') return raw; const { _meta, _history, ...spec } = raw; return spec; }

// ---------- versions ----------
// A rebuild, an enhancement or a chat change makes a new VERSION of the same sim instead of another copy.
// A stored sim is its current version (the spec with `_meta`) plus `_history`: its other versions, each a
// spec with its own `_meta`. Every version's `_meta` carries `v` (1, 2, 3 in the order they were made)
// and `how` (see HOW). An older page that knows nothing of this still plays the current version.
export const MAX_VERSIONS = 6;
export const HOW = { build: 'Built', again: 'Built again', rebuild: 'Rebuilt with newer instructions', enhance: 'Enhanced with research', chat: 'Changed in chat', import: 'Imported' };
const one = raw => { const { _history, ...v } = raw; return v; }; // a single version, without the others
const metaOf = raw => (raw && raw._meta && typeof raw._meta === 'object' ? raw._meta : {});
const when = m => m.editedAt || m.builtAt || m.importedAt || '';
const tag = (raw, v, how) => ({ ...raw, _meta: { ...metaOf(raw), v, how: metaOf(raw).how || how } });

/** Every version of a stored sim, oldest first: [{v, how, at, meta, raw, current}]. A sim never rebuilt has one. */
export function versionsOf(stored) {
  if (!stored || typeof stored !== 'object') return [];
  const hist = (Array.isArray(stored._history) ? stored._history : []).filter(h => h && typeof h === 'object' && Array.isArray(h.keyframes));
  const all = [...hist.map(raw => ({ raw: one(raw), current: false })), { raw: one(stored), current: true }];
  all.forEach((x, i) => { const m = metaOf(x.raw); x.v = Number.isInteger(m.v) && m.v > 0 ? m.v : i + 1; x.how = HOW[m.how] ? m.how : m.importedAt ? 'import' : 'build'; x.at = when(m); x.meta = m; });
  return all.sort((a, b) => a.v - b.v);
}

/** The stored sim with `next` (a spec with `_meta`) as its new current version; the old ones move to the history, the oldest dropped past MAX_VERSIONS. */
export function withVersion(stored, next, how) {
  const old = versionsOf(stored), v = old.reduce((m, x) => Math.max(m, x.v), 0) + 1;
  return { ...tag(one(next), v, null), _meta: { ...metaOf(next), v, how }, _history: old.map(x => tag(x.raw, x.v, x.how)).slice(-(MAX_VERSIONS - 1)) };
}

/** The stored sim showing version `v` instead; null when there is no such version. Nothing is lost: the rest stay in the history. */
export function showVersion(stored, v) {
  const all = versionsOf(stored), pick = all.find(x => x.v === v); if (!pick) return null;
  return { ...tag(pick.raw, pick.v, pick.how), _history: all.filter(x => x !== pick).map(x => tag(x.raw, x.v, x.how)) };
}

/** What makes two builds the same sim: the request they answer (or the title, for a sim with no record). Imports stand alone. */
export function simKey(raw) {
  const m = metaOf(raw); if (m.importedAt) return null;
  const k = (typeof m.request === 'string' && m.request.trim()) || (raw && typeof raw.title === 'string' && raw.title.trim()) || '';
  return k ? k.toLowerCase().replace(/\s+/g, ' ') : null;
}

/**
 * Fold separate copies of the same request into one sim with versions (copies made before versions existed).
 * The newest becomes the current version. Returns {sims, merged}: the list in its old order, each group at
 * the place of its first copy, and how many copies were folded away.
 */
export function groupSims(list) {
  const out = [], at = new Map(); let merged = 0;
  for (const raw of Array.isArray(list) ? list : []) {
    const k = raw && typeof raw === 'object' ? simKey(raw) : null;
    if (k == null || !at.has(k)) { if (k != null) at.set(k, out.length); out.push(raw); continue; }
    const i = at.get(k), all = [...versionsOf(out[i]), ...versionsOf(raw)].map((x, n) => ({ ...x, n })).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.n - b.n));
    const vs = all.slice(-MAX_VERSIONS).map((x, n) => ({ ...x.raw, _meta: { ...x.meta, v: n + 1, how: x.meta.how || (n ? 'again' : 'build') } }));
    out[i] = { ...vs[vs.length - 1], _history: vs.slice(0, -1) }; merged++;
  }
  return { sims: out, merged };
}

/** Which model wrote a version, in a few words, from its build details. */
export function versionModel(meta) {
  const m = meta || {}, r = (m.how === 'enhance' || m.how === 'chat') && m.lastEdit ? m.lastEdit : m;
  const name = r.model || (r.modelTierApplied ? `${r.modelTierApplied} tier` : r.modelTier ? `${r.modelTier} tier` : '');
  return name ? name + (r.effort ? `, ${r.effort} effort` : '') : '';
}

/** Wrap a stored raw spec for export. `view` = {time, camera, speed}; `page` = free-form page info. */
export function packSim(raw, { view = null, page = null, meta = null } = {}) {
  const build = meta || (raw && raw._meta) || { note: 'Build details were not recorded for this sim (it was built before exports existed).' };
  return { kind: EXPORT_KIND, version: 1, exportedAt: new Date().toISOString(), build, view, page, spec: bareSpec(raw) };
}

/** Wrap a build that produced no usable sim (bad JSON, too few keyframes), with Claude's raw reply. */
export function packFailure({ request, prompt, asked, result, error, reply, raw }) {
  return { kind: FAILED_KIND, version: 1, exportedAt: new Date().toISOString(), build: { request, prompt, ...modelRecord(asked, result) }, error: String(error || ''), reply: reply == null ? null : String(reply), spec: raw === undefined ? null : raw };
}

/** A safe file name for an export. */
export function exportName(title) {
  const slug = String(title || 'sim').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'sim';
  return `sportifacts-${slug}.json`;
}

/**
 * Read pasted or uploaded text into a raw spec ready for sanitizeSpec. Accepts an export file, a
 * failed-build export that still holds a spec, or a bare spec (also inside a ``` fence or with a
 * sentence around it). Returns {raw, view}; throws an Error with a readable message.
 */
export function unpackSim(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Paste a sim export or choose a .json file first.');
  if (text.length > MAX_IMPORT) throw new Error('That file is too large to be a sim export.');
  let obj;
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  try { obj = JSON.parse(text); } catch {
    if (a < 0 || b <= a) throw new Error('That is not JSON. Paste the whole export, from the first { to the last }.');
    try { obj = JSON.parse(text.slice(a, b + 1)); } catch (e) { throw new Error('The JSON could not be read: ' + e.message); }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('That JSON is not a sim export.');
  const wrapped = (obj.kind === EXPORT_KIND || obj.kind === FAILED_KIND) && obj.spec && typeof obj.spec === 'object';
  const spec = wrapped ? obj.spec : obj;
  if (!Array.isArray(spec.keyframes)) throw new Error(obj.kind === FAILED_KIND ? 'This export is a failed build with no playable sim in it.' : 'That JSON has no "keyframes", so it is not a sim.');
  const prev = wrapped && obj.build && typeof obj.build === 'object' ? obj.build : (spec._meta && typeof spec._meta === 'object' ? spec._meta : {});
  const meta = { ...prev, importedAt: new Date().toISOString() };
  const view = wrapped && obj.view && typeof obj.view === 'object' ? obj.view : null;
  return { raw: { ...bareSpec(spec), _meta: meta }, view };
}
