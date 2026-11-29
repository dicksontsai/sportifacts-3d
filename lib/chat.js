// Ask-Claude chat that sits beside any 3D sim.
//
//   const chat = new SimChat({ sampler, context, canEdit, onSim })
//   panel.append(chat.el)            // re-append after each panel render; history is kept
//   chat.setKey('sim-3')             // a new key starts a fresh conversation
//
// context() returns plain text describing what the viewer is looking at right now
// (setup, the current moment, measurements, and for editable sims the sim JSON).
// When canEdit() is true, Claude may answer with a ```sim block holding a complete
// revised sim; onSim(raw, { model, modelTier, effort, deep, modelTierApplied, modelApplied }) receives it
// with what was asked for and what answered (the caller sanitizes it). Every call uses the viewer's
// model and effort setting (lib/claudeprefs.js).
// Claude can also end a reply with "OFFER: <label>" to propose researching one part
// of the motion in depth; that becomes a one-tap chip.
// suggestions() returns the opening chips: plain question strings, or { label, text, deep }
// when the chip sends more than its label (deep asks for the most capable model).
// RESEARCH_CHIP is the ready-made one for editable sims: Claude works out how the real
// motion goes, lists what the sim gets wrong with what each figure rests on, and rebuilds it.
// chat.research() sends the same request from a button outside the chat; onBusy(busy)
// (optional) tells the caller when Claude starts and stops answering.
// readOnlyNote (optional) replaces the default line telling Claude why a non-editable
// sim cannot be changed from chat.

import { claudeAsk, modelOptions } from './claudeprefs.js';

const CSS = `
.chat{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--line);padding-top:14px}
.chat h3{margin:0}
.chat .log{display:flex;flex-direction:column;gap:10px;max-height:420px;overflow:auto;padding-right:2px}
.chat .log:empty{display:none}
.chat .msg{border-radius:12px;padding:10px 12px;font-size:15px;line-height:1.45;max-width:100%;overflow-wrap:anywhere}
.chat .msg p{margin:0 0 6px}.chat .msg p:last-child{margin:0}
.chat .msg.me{background:var(--chip,rgba(0,0,0,.06));align-self:flex-end;max-width:88%}
.chat .msg.cl{background:transparent;border:1px solid var(--line)}
.chat .msg.err{border-color:var(--bad,#c33);color:var(--bad,#c33)}
.chat .msg .meta{display:block;font-size:12px;color:var(--muted);margin-top:6px}
.chat .chips{display:flex;flex-wrap:wrap;gap:6px}
.chat .chips button{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:7px 12px;font:600 13px/1.2 var(--f-body,system-ui);cursor:pointer;text-align:left}
.chat .chips button.offer{border-color:var(--click);color:var(--click)}
.chat form{display:flex;gap:8px;align-items:flex-end}
.chat textarea{flex:1;min-width:0;resize:vertical;min-height:44px;max-height:160px;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font:15px/1.4 var(--f-body,system-ui);background:var(--bg);color:var(--ink)}
.chat textarea:focus-visible,.chat .chips button:focus-visible,.chat .send:focus-visible{outline:3px solid var(--click);outline-offset:2px}
.chat .send{border:0;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:700;padding:0 16px;height:44px;cursor:pointer}
.chat .send:disabled{opacity:.45;cursor:not-allowed}
.chat .hint{font-size:13px;color:var(--muted);margin:0}
.chat a.undo{color:var(--click);cursor:pointer;text-decoration:underline}
`;
let styled = false;

/** Opening chip for editable sims. The steps Claude follows are in the RESEARCH REQUESTS part of the prompt. */
export const RESEARCH_CHIP = { label: 'Research this and make it more realistic', deep: true,
  text: 'Research how this motion is really performed and make the sim more realistic. Tell me what was off and what each fix rests on, then rebuild the sim with the fixes.' };
const RESEARCHY = /\bresearch|more (realistic|accurate)|\brealism\b/i;

export class SimChat {
  constructor(opts) {
    this.o = opts; this.key = null; this.history = []; this.busy = false; this.abort = null;
    if (!styled) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styled = true; }
    const el = this.el = document.createElement('section'); el.className = 'chat'; el.setAttribute('aria-label', 'Ask Claude about this motion');
    el.innerHTML = `<h3>Ask Claude</h3><p class="hint"></p><div class="log" aria-live="polite"></div><div class="chips"></div>
      <form><textarea rows="1" placeholder="Ask about the motion"></textarea><button class="send" type="submit">Send</button></form>`;
    this.hint = el.querySelector('.hint'); this.log = el.querySelector('.log'); this.chips = el.querySelector('.chips');
    this.ta = el.querySelector('textarea'); this.btn = el.querySelector('.send');
    el.querySelector('form').onsubmit = e => { e.preventDefault(); this.send(this.ta.value); };
    this.ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(this.ta.value); } });
    this.o.sampler().then(s => { this.sample = s; this.refresh(); });
  }
  setKey(k) {
    if (k === this.key) return;
    this.key = k; this.history = []; this.log.textContent = ''; if (this.abort) this.abort.abort();
    this.refresh();
  }
  refresh() {
    const edit = this.o.canEdit();
    this.hint.textContent = this.sample === null ? 'Chat needs Claude, which isn\'t reachable from this view. Open the page in claude.ai to ask questions.'
      : edit ? 'Ask why the body moves the way it does, or ask Claude to fix something you see. Claude can rebuild this sim.'
        : 'Ask why the body moves the way it does at any moment. Claude sees the setup and where you are on the timeline.';
    this.ta.placeholder = edit ? 'Ask about the motion, or ask for a change' : 'Ask about the motion';
    this.ta.disabled = this.btn.disabled = this.sample === null || this.busy;
    if (!this.history.length) this.setChips((this.o.suggestions && this.o.suggestions()) || []);
    if (this.o.onBusy) this.o.onBusy(this.busy);
  }
  /** Ask for the research rebuild, as the chip does. For a button outside the chat. */
  research() { return this.send(RESEARCH_CHIP.text, { label: RESEARCH_CHIP.label, deep: true }); }
  setChips(list, offer) {
    this.chips.textContent = '';
    if (offer) { const b = document.createElement('button'); b.type = 'button'; b.className = 'offer'; b.textContent = 'Yes, ' + offer.charAt(0).toLowerCase() + offer.slice(1); b.onclick = () => this.send(`Yes, please ${offer.charAt(0).toLowerCase() + offer.slice(1)}. Research that part in depth (real coaching cues and biomechanics numbers), then rebuild the sim with it.`, { label: b.textContent, deep: true }); this.chips.append(b); }
    for (const q of list) { const o = typeof q === 'string' ? { label: q, text: q } : q; const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.onclick = () => this.send(o.text || o.label, { label: o.label, deep: o.deep }); this.chips.append(b); }
  }
  bubble(cls, text) {
    const d = document.createElement('div'); d.className = 'msg ' + cls; this.fill(d, text); this.log.append(d); this.log.scrollTop = this.log.scrollHeight; return d;
  }
  fill(d, text) {
    d.textContent = '';
    for (const para of String(text).replace(/\*\*(.+?)\*\*/g, '$1').split(/\n{2,}/)) { if (!para.trim()) continue; const p = document.createElement('p'); p.textContent = para.trim(); p.style.whiteSpace = 'pre-line'; d.append(p); }
  }
  prompt() {
    const edit = this.o.canEdit();
    return `You are a coach and sports biomechanist built into a 3D sports-motion viewer. The viewer can orbit around a 3D athlete and scrub a timeline. Answer their questions about the motion they are looking at.

WHAT THE VIEWER SEES RIGHT NOW
${this.o.context()}

HOW TO ANSWER
- Plain conversational prose, short paragraphs, under 150 words unless they ask for depth. No markdown headings or tables.
- Use real coaching cues and real numbers (angles, timings, distances). Say when something is debated or varies by player.
- Never name a specific real athlete, and never say the motion is modelled on, copied from or matched to a particular player. Describe the motion itself: positions, angles, timing and sequencing. Refer to research by group ("elite servers", "tour averages"), not by person. The same goes for moves and techniques named after a person: say what the body does (a back-first high jump) and leave the name out. If the viewer brings up a named player, answer about the technique without naming or profiling that person.
- Stay on the motion, the sport or task, training and this 3D model. If the viewer asks for sexual, gory, violent, hateful or otherwise inappropriate content, or asks you to turn the sim into something like that, decline in one short polite sentence, never include a sim block for it, and invite a question about the motion instead.
- Be honest about the 3D model: it is a simplified figure (no fingers, rigid hands). If the viewer spots something that looks wrong, say whether it is a real technique point or a limitation or error of this model.
${edit ? `- You CAN change this sim. If the viewer asks for a change or a fix, reply with one or two sentences on what you changed and why, then a fenced block that starts with \`\`\`sim containing the COMPLETE revised sim JSON (every field, not a diff) in the format below. Keep everything that was right. Only include a sim block when you change the motion.
- If a question touches a detail the current sim only sketches or gets wrong (a hand position, a joint angle, timing, sequencing), answer it, then offer to research that part in depth and rebuild it: end your reply with a final line "OFFER: <what you would research, 3-8 words, starting with a verb>", e.g. "OFFER: Research the guide hand placement". At most one offer, and none when you just rebuilt the sim.

RESEARCH REQUESTS
When the viewer asks you to research the motion (all of it or one part), to make it more realistic, or accepts an offer to research something:
1. Work out how the real motion goes at a high level of skill, at real speed: its phases and how long each lasts, the order the body segments fire in, the joint angles at the key positions, where the feet are and when they leave or meet the ground, the path and speed of the ball or implement, and the real equipment and court sizes.
2. Check the current sim JSON against that, keyframe by keyframe, and pick the differences a coach would see first (usually 3 to 6). Leave alone what is already right.
3. Reply with one short line per fix: what was off, the real figure, and what that figure rests on. Then the sim block: the complete rebuilt sim with those fixes in the keyframes, ball keys, contacts and plants, the moments' notes brought in line with the corrected numbers, and "sources" rewritten as the references you relied on.
This reply may run to 250 words before the sim block. If the sim already matches what you know, say so and name the one or two things still worth refining instead of changing numbers for the sake of it.
Sources: you cannot look anything up from here, so this rests on what you already know; say that in a few words. Name only references you are sure exist, written out properly: a published study or textbook as authors, year, title and journal or publisher; a rulebook or coaching manual by its issuing body and full title. No web addresses. Never invent or half-remember a reference: where a number is common coaching convention or your own estimate, say so in the line and leave it out of "sources". The naming rule above holds here too: no reference whose title names a player, and no brands or teams. Each "sources" entry is one reference, at most 220 characters, at most 8 entries.

SIM FORMAT (for sim blocks)
${this.o.format ? this.o.format() : ''}` : this.o.readOnlyNote ? `- ${this.o.readOnlyNote}` : `- This model is a calibrated golf simulation and cannot be rebuilt from chat. If the viewer wants something different, tell them which setup options to choose (club, your carry, terrain, lie and slope, swing length, shot shape, trajectory) or which position to open.`}`;
  }
  async send(text, meta = {}) {
    text = (text || '').trim(); if (!text || this.busy) return;
    if (!this.sample) { this.refresh(); return; }
    this.ta.value = ''; this.setChips([]);
    this.bubble('me', meta.label || text);
    this.history.push({ role: 'user', content: text });
    const msgs = this.history.map((m, i) => i === 0 ? { role: 'user', content: this.prompt() + '\n\nVIEWER: ' + m.content } : m);
    // the context changes as the viewer scrubs: refresh it on the latest question too
    if (msgs.length > 1) msgs[msgs.length - 1] = { role: 'user', content: `(Viewer is now at: ${this.o.now ? this.o.now() : ''})\n${text}` };
    const deep = !!meta.deep || (this.o.canEdit() && RESEARCHY.test(text)); // a typed research request gets the same treatment as the chip
    const wait = deep ? 'Researching the real motion…' : 'Thinking…';
    const out = this.bubble('cl', wait);
    this.busy = true; this.refresh(); this.abort = new AbortController();
    let full = '';
    try {
      const asked = claudeAsk({ deep }); // the footer setting; in-depth research always gets the most capable model
      const r = await this.sample(msgs, { ...modelOptions(asked), cache: false, signal: this.abort.signal,
        onText: ({ text }) => { full = text; const vis = visible(text); this.fill(out, vis || (text.includes('```sim') ? 'Rebuilding the sim…' : wait)); if (text.includes('```sim')) out.append(note(`Writing the new keyframes… ${text.length.toLocaleString()} characters`)); this.log.scrollTop = this.log.scrollHeight; } });
      full = (r && r.text) || full;
      this.history.push({ role: 'assistant', content: full.replace(/```sim[\s\S]*?(```|$)/, '[revised sim JSON]') });
      const offer = (full.match(/^\s*OFFER:\s*(.+)$/m) || [])[1];
      this.fill(out, visible(full) || 'Done.');
      const m = full.match(/```sim\s*([\s\S]*?)```/);
      if (m) {
        let raw = null; try { raw = JSON.parse(m[1]); } catch { }
        if (!raw) out.append(note(r && r.truncated ? 'The rebuilt sim was cut off before it finished, so nothing changed. Ask again, maybe for a smaller change.' : 'The rebuilt sim could not be read, so nothing changed. Ask again.'));
        else {
          const res = this.o.onSim(raw, { ...asked, deep, modelTierApplied: r && r.modelTierApplied, modelApplied: r && r.modelApplied }); // { ok, undo?, error? }
          if (res && res.ok) { const n = note('The 3D sim is updated. '); if (res.undo) { const a = document.createElement('a'); a.className = 'undo'; a.textContent = 'Undo'; a.onclick = () => { res.undo(); a.replaceWith(document.createTextNode('Undone.')); }; n.append(a); } out.append(n); }
          else out.append(note('The rebuilt sim was not usable (' + ((res && res.error) || 'invalid') + '), so nothing changed.'));
        }
      }
      this.setChips([], offer && this.o.canEdit() ? offer.trim().replace(/[.]$/, '') : null);
    } catch (e) {
      out.className = 'msg err';
      this.fill(out, e && e.code === 'not_granted' ? 'Claude was not allowed for this page.' : e && (e.code === 'cancelled' || e.name === 'AbortError') ? 'Stopped.' : e && e.code === 'rate_limited' ? 'Claude is busy. Wait a minute and ask again.' : (e && e.message) || 'Something went wrong.');
      this.history.pop();
    } finally { this.busy = false; this.refresh(); }
  }
}

function visible(text) { return text.replace(/```sim[\s\S]*?(```|$)/, '').replace(/^\s*OFFER:.*$/m, '').trim(); }
function note(t) { const s = document.createElement('span'); s.className = 'meta'; s.textContent = t; return s; }
