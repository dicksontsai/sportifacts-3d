// Builds the single-file Film Room page.
//   node film-room/build.mjs [out.html]
// The page is one classic script: the files in src/ are fragments of a single
// function body, joined in name order, with the starter lessons from content/
// placed after 60-data.js as `const CONTENT`. The shared clock and playback
// bar from ../lib go in before 50-player.js. The page asks Claude nothing; the
// one thing it asks of its host is to save an exported play as a file.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(join(here, ...p), 'utf8');

export function loadContent() {
  const out = {};
  for (const f of readdirSync(join(here, 'content')).filter(f => f.endsWith('.json')).sort()) {
    const data = JSON.parse(read('content', f));
    // each sport names its own levels of play, lesson lists (tabs: key, title, one line of text) and a line about each level
    const own = {};
    for (const k of ['levels', 'levelNotes']) if (Array.isArray(data[k])) own[k] = data[k];
    if (Array.isArray(data.tabs)) own.tabs = data.tabs.map(t => ({ key: t.key, title: t.title, text: t.text || '' }));
    // older lessons carry follow-up questions for a chat the page no longer has: they are not shipped
    const topics = {};
    for (const [k, list] of Object.entries(data.topics || {})) topics[k] = (list || []).map(t => t && t.lesson ? { ...t, lesson: { ...t.lesson, followups: undefined } } : t);
    out[f.replace(/\.json$/, '')] = { ...own, topics };
  }
  return out;
}

export function sourceParts() {
  return readdirSync(join(here, 'src')).filter(f => f.endsWith('.js')).sort();
}

// "<" is escaped so no lesson text can close the script element.
export const contentLine = content =>
  'const CONTENT = ' + JSON.stringify(content).replace(/</g, '\\u003c') + ';';

// Code shared with the other pages lives in ../lib as modules. The page is a
// classic script, so each one is wrapped in a function that hands back its
// exports; nothing else it declares leaks into the page.
const SHARED = {
  'timeline.js': ['Clock'], 'playback.js': ['PlaybackBar'],
};
export function sharedPart() {
  return Object.entries(SHARED).map(([file, names]) => {
    const code = readFileSync(join(here, '..', 'lib', file), 'utf8');
    if (/^import\s/m.test(code)) throw new Error(`lib/${file} imports something: add it to SHARED first`);
    return `const { ${names.join(', ')} } = (() => {\n${code.replace(/^export\s+/gm, '').replace(/\n$/, '')}\nreturn { ${names.join(', ')} };\n})();`;
  }).join('\n');
}

export function scriptBody(content = loadContent()) {
  const parts = [];
  for (const f of sourceParts()) {
    if (f === '50-player.js') parts.push(sharedPart());
    parts.push(read('src', f).replace(/\n$/, ''));
    if (f === '60-data.js') parts.push(contentLine(content));
  }
  return parts.join('\n');
}

export function buildPage() {
  const script = '(() => {\n"use strict";\n' + scriptBody() + '\n})();';
  // function replacements, so "$" in the sources is never read as a pattern
  return read('page.html')
    .replace('/*{{STYLE}}*/', () => read('style.css').replace(/\n$/, ''))
    .replace('/*{{SCRIPT}}*/', () => script);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = process.argv[2] || join(here, 'dist', 'film-room.html');
  mkdirSync(dirname(out), { recursive: true });
  const html = buildPage();
  writeFileSync(out, html);
  console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
}
