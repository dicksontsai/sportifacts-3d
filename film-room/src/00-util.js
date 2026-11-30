const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const num = (v,d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const str = (v,max) => typeof v === "string" ? v.trim().slice(0,max) : "";
const r2 = n => Math.round(n*100)/100;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function el(tag, attrs, parent){ const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

