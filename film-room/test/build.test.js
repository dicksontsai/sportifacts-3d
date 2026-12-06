// The page builds from its parts into one valid script.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { buildPage, scriptBody, loadContent, sourceParts } from '../build.mjs';

const content = loadContent();
assert.equal(Object.keys(content).length, 11, 'eleven team sports of preset plays');
assert.ok(!/claude\.ai\/artifact/.test(buildPage()), 'the page links to no other page of ours');
for (const [sport, c] of Object.entries(content)) {
  const all = Object.values(c.topics || {}).flat();
  assert.ok(Object.keys(c.topics || {}).length >= 2 && all.length >= 12, `${sport} has its lists of presets`);
  // a preset is a name, one line and its step captions: no long text, no outside links
  for (const t of all) assert.ok(t.title && t.desc && t.lesson && t.lesson.board && !t.lesson.text && !t.lesson.sources, `${sport}/${t.id} is a bare preset`);
}
assert.ok(!/href="https?:/.test(buildPage().replace(/<link[^>]*>/g, '')), 'the page links nowhere outside itself');

const body = scriptBody(content);
assert.doesNotThrow(() => new vm.Script('(() => {\n"use strict";\n' + body + '\n})', { filename: 'film-room.js' }), 'the joined script parses');
assert.ok(!/<\/script/i.test(body), 'nothing in the script can close the script element');

const html = buildPage();
assert.ok(!html.includes('{{STYLE}}') && !html.includes('{{SCRIPT}}'), 'both placeholders are filled');
assert.equal((html.match(/<script>/g) || []).length, 1, 'one script element');
assert.ok(html.length < 2_000_000, `page is ${(html.length / 1024).toFixed(0)} KB`);
// every action is a button: the page has no class for an action drawn as underlined text
assert.ok(!/mk-link/.test(html), 'no link-style actions');
// the file format and the text for Claude are copied, never saved: only a play or a playbook is saved as a file
assert.equal((html.match(/saver\.save\(/g) || []).length, 1, 'one place saves a file');
// the ribbon offers the viewer's own plays on every screen: create one, open one, the playbooks
for (const id of ['createBtn', 'openBtn', 'booksBtn']) assert.ok(new RegExp(`<nav class="ribbon-nav"[^]*id="${id}"[^]*</nav>`).test(html), `the ribbon has #${id}`);
assert.ok(!/Open a file/.test(html), 'a play is opened with "Open a play"');
console.log(`film room build: ${sourceParts().length} source parts, ${(html.length / 1024).toFixed(0)} KB`);
// no Edit or Save button in the top bar: a preset is saved to a playbook, and a play of the viewer's own has a switch between Watch and Edit over its board
assert.ok(!/id="(editBtn|saveBtn)"/.test(html) && /id="keepBtn"/.test(html), 'a preset has "Save to my playbook"');
assert.ok(/id="viewSw"[^]*id="viewWatch"[^]*id="viewEdit"/.test(html), 'a play of the viewer\'s own has the Watch and Edit switch');
// the playbooks are a page of their own, and the page has no footer
assert.ok(/<section class="screen" id="scrBooks"/.test(html), 'My playbooks is a screen');
assert.ok(!/<footer/.test(html) && !/Built by/.test(html), 'no footer');
// a box over the page has a layer behind it that takes the taps
assert.ok(/id="ioBack"/.test(html) && /aria-modal="true"/.test(html), 'the box over the page is modal');
// the hub shows a play in action in a stage of its own (the one board sits there while the hub is up)
assert.ok(/id="heroStage"/.test(html) && /id="heroOpen"/.test(html), 'the hub has the play carousel');
