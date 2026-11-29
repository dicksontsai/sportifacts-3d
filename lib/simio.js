// Export and import of sim specs, so a sim that looks wrong can be saved, shared and loaded back
// in for debugging. An export is plain JSON: the spec exactly as Claude wrote it, plus how it was
// built (the request, the full prompt, the model and effort) and where the viewer was looking.
// Nothing here runs a spec; the caller passes an imported spec through sanitizeSpec as usual.

export const EXPORT_KIND = 'sportifacts-sim';
export const FAILED_KIND = 'sportifacts-failed-build';
const MAX_IMPORT = 1e6; // characters

/**
 * What Build with Claude asks for. The page names the model and the effort itself: only then does Claude
 * report whether that exact model answered, so an export can say which model wrote a sim. `modelTier` is
 * the family that answers when the named model cannot.
 */
export const BUILD_MODEL = { model: 'claude-sonnet-5-5', modelTier: 'default', effort: 'high' };

/** The options for a sample call from an `asked` record such as BUILD_MODEL. */
export const modelOptions = asked => { const o = { modelTier: asked.modelTier }; if (asked.model) o.model = asked.model; if (asked.effort) o.effort = asked.effort; return o; };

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

/** The spec without its build details: what the player and the chat should see. */
export function bareSpec(raw) { if (!raw || typeof raw !== 'object') return raw; const { _meta, ...spec } = raw; return spec; }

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
