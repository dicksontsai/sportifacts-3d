const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
/* the most steps a play holds: enough for any real play, and still a strip that can be scrolled and read */
const MAX_STEPS = 20;
const num = (v,d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
/* short text for the board (captions, labels, notes): player tags written as [[ID]] become plain ids, and text that is too long
   is cut at a word, not mid-word */
const str = (v,max) => {
  if (typeof v !== "string") return "";
  const t = v.replace(/\[\[([^\[\]]{1,12})\]\]/g, "$1").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max), sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 && t[max] !== " " ? cut.slice(0, sp) : cut).replace(/[\s,;:=+&(\-]+$/, "");
};
const r2 = n => Math.round(n*100)/100;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(tag, attrs, parent){ const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

