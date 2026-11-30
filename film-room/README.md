# Film Room

A single-page lesson viewer: pick a sport, say how well you know it, pick a topic, and read a short lesson beside an animated top-down diagram (or a stick-figure diagram for technique).

## Layout

- `page.html` is the markup, `style.css` the styles.
- `src/` holds the script as fragments of one function body, joined in name order.
- `content/<sport>.json` holds the starter lessons, one file per sport. `content/BRIEF.md` is the brief for writing them.
- The clock and the playback bar come from `../lib/timeline.js` and `../lib/playback.js`, the same ones the other pages use; `build.mjs` wraps them so the classic script can use them.
- `build.mjs` joins everything into one page: `node film-room/build.mjs [out.html]` (default `film-room/dist/film-room.html`).

## Checks

- `node film-room/test/build.test.js` builds the page and checks the script parses.
- `node film-room/test/content.test.js` runs `dev/board-check.mjs` over every starter lesson. It fails on any error and on any warning not listed in `test/known-warnings.json`. Add `--all` to print the notes too.
- `NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]` draws contact sheets: every diagram at its start and at the end of each step, to look at by eye. `PHONE=1` for phone width.

- `NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]` walks the page as a first-time viewer on a desktop and a phone: every sport, every list, every lesson, with one lesson per list watched at real speed.
- `node film-room/dev/ask.mjs` tests the drawing instructions with real answers: `prompt` prints exactly what the page sends for a question, `check` reads a saved reply the way the page does and runs the diagram checker on it. Never fix an answer by hand.

Both tests run with `npm test`.
