# Film Room

A single page that works like a coaching clipboard, with two levels. The hub is a grid of sports, each shown by a still of one of its own plays. A sport opens on its board with a play already on it: the play is mounted in the middle, its timeline sits under it, and a side list holds what can be loaded into the board (the starter lessons, the line-ups, the viewer's own plays) and the words of the play that is loaded. Any play drawn from above can be changed on the board: drag the players, draw their moves, pass the ball, add labels and zones, and set the timing on the timeline. A stick-figure diagram, a track diagram or a lesson told in words only plays. A changed starter lesson is kept only when the viewer presses Save; their own plays are kept in the browser as they go and can be exported as a file or as text and opened again anywhere. On a phone the board stays at the top while the timeline and the list scroll under it. Back always goes up one level. There is no level picker: every lesson of a list is shown, and one that only holds at some levels of play says so on its row and is drawn with that level's lines. The page is complete as written: it asks Claude nothing. The only thing it asks of its host is to save an exported file (the `downloads` capability); without that, the same play can be copied as text.

A play is only watched until the viewer presses Edit in the ribbon (`state.edit`, `setEdit` in `src/85-maker.js`): until then there are no tools, no player tracks, no Save or Export and no Line-ups tab, and a drag on the board moves nobody. With the editor out, a line over the board says what is being edited (the set-up, or a step) and what a drag does there, with Undo and Redo beside it; the set-up sits ahead of the steps on the timeline. Done puts the editor away and leaves the play as it is. Going back to the hub puts it away too.

The page stands alone: it links to no other page of ours, and its only outside links are the sources under each lesson. It carries the team sports only (football, soccer, basketball, baseball, hockey, volleyball, rugby). The lessons for tennis, golf, track and swimming are kept in `content/shelved/`, where the build and the checks do not read them; their boards are still drawn by `src/10-fields.js` and `src/30-draw.js`. A sport comes back by moving its file up into `content/` and adding its row to `SPORTS` and `HUB_PLAY` in `src/60-data.js`.

The stills on cards and rows are not artwork: the board's own drawing code makes each one and the result is copied into the card (`makeThumb` in `src/80-app.js`), a few at a time between frames.

## Layout

- `page.html` is the markup, `style.css` the styles.
- `src/` holds the script as fragments of one function body, joined in name order.
- `content/<sport>.json` holds one sport: its levels of play, a line about each level, its lesson lists (tabs) and the lessons, each listed at the levels it is true for. Nothing about levels or lists is shared between sports. `content/BRIEF.md` is the brief for writing lessons; `content/notes/<sport>.md` records what each sport's lessons cover and what could not be confirmed.
- Boards are drawn with the lines of the level their lesson is listed at (`linesFor` in `src/10-fields.js`): hash marks, the basketball lane and arcs, the hockey trapezoid, the pool. A board can also ask for a whole basketball court, a 60-ft diamond or a small-sided soccer pitch.
- The clock and the playback bar come from `../lib/timeline.js` and `../lib/playback.js`, the same ones the other pages use; `build.mjs` wraps them so the classic script can use them.
- The viewer's plays: `src/84-made.js` keeps them (in this browser, under `filmroom.made`), writes any board out in full (`explicitBoard`: every player with a spot, no preset names) and reads and writes the text a play is exported as. `src/85-maker.js` is the editor. It is not a second board: it works on the one board, and a starter lesson drawn from above is loaded into it as an unsaved copy (`loadLesson` in `src/80-app.js`). Every field sport except the track can be changed.
- `src/86-timeline.js` is the timeline under the board (a ruler to scrub, one clip per step, a track for the ball and for each player who moves) and Save and Export in the ribbon (Open a file is under My plays). A move takes the part of its step from `delay` to `end` (fractions of the step; the whole step by default), which is what a player's bar on the timeline shows and changes.
- `build.mjs` joins everything into one page: `node film-room/build.mjs [out.html]` (default `film-room/dist/film-room.html`).

## Checks

- `node film-room/test/build.test.js` builds the page and checks the script parses.
- `node film-room/test/content.test.js` runs `dev/board-check.mjs` over every starter lesson. It fails on any error and on any warning not listed in `test/known-warnings.json`. Add `--all` to print the notes too.
- `NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> [sport[/list[/id]] ...]` draws contact sheets: every diagram at its start and at the end of each step, to look at by eye. `PHONE=1` for phone width.

- `NODE_PATH=$(npm root -g) node film-room/dev/tour.mjs [outdir] [sport ...]` walks the page as a first-time viewer on a desktop and a phone: every sport, every list, every lesson loaded into the board, with one lesson per list watched at real speed.
- `node film-room/test/maker.test.js` checks that every starter board comes out of `explicitBoard` unchanged (so loading a lesson into the editor changes nothing), that each sport starts with players on the field, that a play survives being exported and opened, and that a move's timing is kept.
- `NODE_PATH=$(npm root -g) node film-room/dev/maker-walk.mjs [outdir]` uses the board as a first-time viewer would, on a desktop with a mouse and a phone with real touches: a new play, drags, steps, passes, labels, zones, undo, the timeline (stretching a step, a player's timing, the pass, scrubbing), the words, saving, exporting, opening and removing.
- `node film-room/dev/ask.mjs` is for writing lessons: `prompt` prints the board format for a sport and level (`dev/board-format.js`, which is not part of the page), `check` reads a draft and runs the diagram checker on it.

All three tests run with `npm test`.
