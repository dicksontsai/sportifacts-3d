// The page builds from its parts into one valid script.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { buildPage, scriptBody, loadContent, sourceParts } from '../build.mjs';

const content = loadContent();
assert.equal(Object.keys(content).length, 7, 'seven team sports of starter lessons');
assert.ok(!/claude\.ai\/artifact/.test(buildPage()), 'the page links to no other page of ours');
for (const [sport, c] of Object.entries(content)) assert.ok(c.topics && Object.keys(c.topics).length >= 4, `${sport} has its topic lists`);

const body = scriptBody(content);
assert.doesNotThrow(() => new vm.Script('(() => {\n"use strict";\n' + body + '\n})', { filename: 'film-room.js' }), 'the joined script parses');
assert.ok(!/<\/script/i.test(body), 'nothing in the script can close the script element');

const html = buildPage();
assert.ok(!html.includes('{{STYLE}}') && !html.includes('{{SCRIPT}}'), 'both placeholders are filled');
assert.equal((html.match(/<script>/g) || []).length, 1, 'one script element');
assert.ok(html.length < 2_000_000, `page is ${(html.length / 1024).toFixed(0)} KB`);
console.log(`film room build: ${sourceParts().length} source parts, ${(html.length / 1024).toFixed(0)} KB`);
