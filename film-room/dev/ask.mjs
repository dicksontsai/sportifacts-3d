// Tests the drawing instructions with real answers.
//
//   node film-room/dev/ask.mjs prompt <sport> <know> <level index> "<question>" > q.txt
//     prints exactly what the page sends for a first question: the
//     instructions for that sport and viewer, then the viewer's message.
//     know is kid, new, fan or played. Give q.txt to a fresh Claude as one
//     message and save the reply, unedited, as a text file.
//
//   node film-room/dev/ask.mjs check <sport> <answer.txt> [more.txt ...]
//     reads each reply the way the page does, runs the diagram checker on
//     it, and writes <answer>.board.json for dev/sheet.mjs to draw.
//
// Never fix an answer by hand: a bad answer is a finding about the
// instructions or the engine.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { loadEngine, checkBoard } from './board-check.mjs';

const [mode, sport, ...rest] = process.argv.slice(2);
const eng = loadEngine();
const S = eng.SPORT[sport];
if (!S || !['prompt', 'check'].includes(mode)) {
  console.error('usage: ask.mjs prompt <sport> <know> <level index> "<question>"\n       ask.mjs check <sport> <answer.txt> ...\nsports: ' + Object.keys(eng.SPORT).join(', '));
  process.exit(1);
}

if (mode === 'prompt') {
  const [know, level, question] = rest;
  const st = { sport, know, lens: 'Fan', level: S.levels[+level], knows: '', metric: false };
  process.stdout.write(eng.instructions(st) + '\n\n' + `${question}\n\n<diagram_on_screen>\nnull\n</diagram_on_screen>\n`);
} else {
  let bad = 0;
  for (const file of rest) {
    const text = readFileSync(file, 'utf8');
    const sp = eng.splitAnswer(text), block = eng.parseBlock(sp.json);
    const out = [];
    const say = (level, msg) => out.push({ level, msg });
    if (!sp.json) say('error', sp.drawing ? 'the board block never closes' : 'no board block');
    else if (!block) say('error', 'the board block is not valid JSON');
    const words = sp.prose.trim().split(/\s+/).length;
    if (words < 60 || words > 260) say('warn', `the explanation is ${words} words`);
    if (/^#+\s/m.test(sp.prose)) say('warn', 'the explanation uses headings');
    const fu = block && Array.isArray(block.followups) ? block.followups : [];
    if (fu.length < 2 || fu.length > 3) say('warn', `${fu.length} follow-up questions (2 or 3 wanted)`);
    fu.forEach(q => { if (String(q).length > 70) say('warn', `follow-up is ${String(q).length} characters (70 fit)`); });
    const board = block && block.board;
    if (block && !board) say('info', 'no diagram (board is null)');
    if (board) {
      checkBoard(sport, board, eng, sp.prose).forEach(f => say(f.level, f.msg));
      const body = board.visual === 'body' || !S.field;
      const b = body ? eng.buildBody(board, sport) : eng.buildBoard(board, sport);
      say('info', body ? `body diagram, ${b.figures.length} figure(s), ${b.steps.length} steps` : `field diagram, ${b.players.length} players, ${b.steps.length} steps, ${b.steps.reduce((n, s) => n + s.moves.length, 0)} moves`);
      writeFileSync(file.replace(/\.txt$/, '') + '.board.json', JSON.stringify({ sport, title: basename(file).replace(/\.txt$/, ''), board }, null, 1));
    }
    const errors = out.filter(f => f.level === 'error').length, warns = out.filter(f => f.level === 'warn').length;
    if (errors) bad++;
    console.log(`\n${basename(file)}: ${words} words, ${errors} errors, ${warns} warnings`);
    out.forEach(f => console.log(`  ${f.level.padEnd(5)} ${f.msg}`));
  }
  if (bad) process.exitCode = 1;
}
