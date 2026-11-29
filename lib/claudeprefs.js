// One model and effort setting for every Claude call on the page (Build with Claude, Ask Claude,
// the video feedback), chosen in the footer and kept in this browser. Naming the model is what lets
// an answer say which model wrote it, so exports can record it; when the viewer's plan cannot use the
// named model, a model from its tier answers instead and the answer says so.

export const MODELS = [
  { id: 'claude-haiku-5-5', name: 'Haiku 5.5', tier: 'quick', note: 'lightest' },
  { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', tier: 'default', note: 'balanced' },
  { id: 'claude-opus-5-5', name: 'Opus 5.5', tier: 'complex', note: 'most capable' },
];
export const EFFORTS = [{ id: 'low', name: 'Low' }, { id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }];
/**
 * The setting a new viewer starts on. In test builds of eleven very different motions this one finished soonest
 * (about 45 s a build) and its sims moved as well as those from the slower settings, which took 1.5 to 8 minutes.
 */
export const DEFAULT_PREFS = { model: 'claude-opus-5-5', effort: 'low' };
const KEY = 'sf.claude';

const valid = p => ({ model: MODELS.some(m => m.id === (p && p.model)) ? p.model : DEFAULT_PREFS.model, effort: EFFORTS.some(e => e.id === (p && p.effort)) ? p.effort : DEFAULT_PREFS.effort });

/** The viewer's setting: {model, effort}. */
export function claudePrefs() { try { return valid(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return valid(null); } }
export function setClaudePrefs(p) { const v = valid({ ...claudePrefs(), ...p }); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { } return v; }

/**
 * What to ask Claude for: {model, modelTier, effort}. `modelTier` is the family that answers when the named
 * model cannot. `deep` is the in-depth research rebuild, which always gets the most capable model at high effort.
 */
export function claudeAsk({ deep = false } = {}) {
  const p = deep ? { model: MODELS[MODELS.length - 1].id, effort: 'high' } : claudePrefs(), m = MODELS.find(x => x.id === p.model);
  return { model: m.id, modelTier: m.tier, effort: p.effort };
}

/** The options for a sample call from an `asked` record. */
export const modelOptions = asked => { const o = { modelTier: asked.modelTier }; if (asked.model) o.model = asked.model; if (asked.effort) o.effort = asked.effort; return o; };

/** A short name for the current setting, e.g. "Sonnet 5.5, high effort". */
export function prefsLabel(p = claudePrefs()) { return `${MODELS.find(m => m.id === p.model).name}, ${p.effort} effort`; }
