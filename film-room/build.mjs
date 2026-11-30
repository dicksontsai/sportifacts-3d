// Builds the single-file Film Room page.
//   node film-room/build.mjs [out.html]
// The page is one classic script: the files in src/ are fragments of a single
// function body, joined in name order, with the starter lessons from content/
// placed between 60-data.js and 65-content-index.js as `const CONTENT`.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(join(here, ...p), 'utf8');

export function loadContent() {
  const out = {};
  for (const f of readdirSync(join(here, 'content')).filter(f => f.endsWith('.json')).sort()) {
    const data = JSON.parse(read('content', f));
    out[f.replace(/\.json$/, '')] = { topics: data.topics };
  }
  return out;
}

export function sourceParts() {
  return readdirSync(join(here, 'src')).filter(f => f.endsWith('.js')).sort();
}

// "<" is escaped so no lesson text can close the script element.
export const contentLine = content =>
  'const CONTENT = ' + JSON.stringify(content).replace(/</g, '\\u003c') + ';';

export function scriptBody(content = loadContent()) {
  const parts = [];
  for (const f of sourceParts()) {
    if (f === '65-content-index.js') parts.push(contentLine(content));
    parts.push(read('src', f).replace(/\n$/, ''));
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
