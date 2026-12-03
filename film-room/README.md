# Film Room

A single-page lesson viewer with three levels. The hub is a grid of sports, each shown by a still of one of its own plays, with a place to describe a play of your own. A sport's page holds the level of play and its lesson lists. Preferences (who is watching, their point of view, a sport they already know, units) is its own screen, reached from the header; it shapes only what Claude says when asked, never the written lessons. Every lesson has a chat with Claude under it. A play opens with an animated top-down board (or a stick-figure diagram for technique) and a short lesson beside it; on a phone the board stays at the top while the words scroll under it. Back always goes up one level.

The stills on cards and rows are not artwork: the board's own drawing code makes each one and the result is copied into the card (`makeThumb` in `src/80-app.js`), a few at a time between frames.

## Layout

- `page.html` is the markup, `style.css` the styles.
- `src/` holds the script as fragments of one function body, joined in name order.
- `content/<sport>.json` holds one sport: its levels of play, a line about each level, its lesson lists (tabs) and the lessons, each listed at the levels it is true for. Nothing about levels or lists is shared between sports. `content/BRIEF.md` is the brief for writing lessons; `content/notes/<sport>.md` records what each sport's lessons cover and what could not be confirmed.
- Boards are drawn with the lines of the level being viewed (`linesFor` in `src/10-fields.js`): hash marks, the basketball lane and arcs, the hockey trapezoid, the pool. A board can also ask for a whole basketball court, a 60-ft diamond or a small-sided soccer pitch.
- The clock, the playback bar and the Claude setting come from `../lib/timeline.js`, `../lib/playback.js` and `../lib/claudeprefs.js`, the same ones the other pages use; `build.mjs` wraps them so the classic script can use them. Every Claude call on the page takes its model and effort from the footer setting.
- Lessons a viewer makes: `src/84-made.js` keeps them (in this browser, under `filmroom.made`), writes any board out in full (`explicitBoard`: every player with a spot, no preset names) and reads and writes the lesson code people share. `src/85-maker.js` is the maker itself. It is not a second board: it uses the lesson screen and the one board, with a panel in place of the words (the `make` screen in `src/80-app.js`). Every field sport except the track can be made; sports a viewer added cannot.
- `build.mjs` joins everything into one page: `node film-room/build.mjs [out.html]` (default `film-room/dist/film-room.html`).

## Checks

- `node film-room/test/build.test.js` builds the page and checks the script parses.
- `node film-room/test/content.test.js` runs `dev/board-check.mjs` over every starter lesson. It fails on any error and on any warning not listed in `test/known-warnings.json`. Add `--all` to print the notes too.
- `NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]` draws contact sheets: every diagram at its start and at the end of each step, to look at by eye. `PHONE=1` for phone width.

- `NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]` walks the page as a first-time viewer on a desktop and a phone: every sport, every list, every lesson, with one lesson per list watched at real speed.
- `node film-room/test/maker.test.js` checks that every starter board comes out of `explicitBoard` unchanged (so "Edit a copy" changes nothing), that each sport starts with players on the field, and that a lesson code survives the round trip.
- `NODE_PATH=$(npm root -g) node film-room/dev/maker-walk.mjs [outdir]` makes a lesson as a first-time viewer would, on a desktop with a mouse and a phone with real touches: drags, steps, passes, labels, zones, undo, saving, editing, sharing and removing. Claude's help is answered by a stand-in.
- `node film-room/dev/ask.mjs` tests the drawing instructions with real answers: `prompt` prints exactly what the page sends for a question, `check` reads a saved reply the way the page does and runs the diagram checker on it. Never fix an answer by hand.

All three tests run with `npm test`.
