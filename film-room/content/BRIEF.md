# Film Room lesson brief (rework of December 2026)

Film Room teaches sports to people watching them. A viewer picks a sport, says who they are (kid, brand new, watches a lot, has played), picks a level (three per sport) and opens a lesson: an animated diagram with a short explanation beside it. This brief is for a thread that owns ONE sport's lessons.

## Why the lessons are being reworked

The owner's feedback on the current lessons, in his words:

- "High school, college, and pro content isn't sufficiently differentiated."
- "If you cover differences between the levels in each level, wouldn't the content be redundant?"
- "Using the playbook schematic to explain pass interference doesn't make sense. You should be using it for formations, ineligible downfield, intentional grounding, defensive holding / illegal contact that depends on when the ball is tipped, etc. Meaning, explain concepts that are best illustrated in 2D vs 3D."
- He asked for subagents to do more research. Use them for the research step.

Today 146 of 294 lessons name two or more levels in their text, and about half are listed at every level.

## Where things are

- Source of truth: repository `dicksontsai/sportifacts-3d`, branch `claude/project-thread-u2zvy7`, file `film-room/content/<sport>.json`. The folder `film-room/` is NOT on main yet. Copies under `/mnt/project-files/film-room/content/` are old: do not use them. The old `validate.js` is gone; the checker is `node film-room/test/content.test.js`.
- Start: `git fetch origin claude/project-thread-u2zvy7`, then start your own branch from `FETCH_HEAD`.
- You may change only `film-room/content/<sport>.json` and `film-room/content/notes/<sport>.md`. Not `src/`, `dev/`, `test/`, the page, other sports, or this brief. If the board cannot draw something you need, message the thread "Build the next Film Room" with the exact need.
- Hand back: commit on your own branch, push it, and message the thread "Build the next Film Room" with the branch name. No pull request, no merge, no publishing. That thread integrates every sport and publishes.
- Before your last check, fetch `claude/project-thread-u2zvy7` again and merge it: the checker is gaining rules for this rework (a lesson that names another level, lists that are too alike).
- A compact listing of your sport's current lessons: `/mnt/project-files/film-room/content-rework/digests/digest-<sport>.md`.

## Rule 1: every level is its own film room

- The three levels of your sport are in `film-room/src/60-data.js` (`SPORTS`, field `levels`). Do not change them; if a label is wrong for the sport, say so in your notes.
- A lesson is written for the level it is listed at. Its text never compares levels and never names another level ("in college it is 3 yards, in the pros 1" is out). Teach the rule or the habit as it is at this level, once.
- Where a rule or number differs by level, write one lesson per level, each with its own diagram drawn to that level's rule (its own distances, lines, counts of officials, clocks).
- A lesson may be listed at more than one level only if every sentence and every step of its diagram is true at each of them. Then it names no level.
- At each level, each list shows 4 lessons (3 at the very least; solo sports may show up to 5). Of the lessons a regular viewer sees at a level (every list other than `basics`), aim for at least half listed at that level only. `basics` (for brand-new viewers) may be shared where the game really is the same.
- Do not invent differences. Where the rules are the same at two levels, differentiate by what is really typical there: what teams actually run, the speed and spacing, the usual mistakes, how the event is officiated. Back that with a source too.
- Add a top-level `"levelNotes": ["...", "...", "..."]` to your file: one sentence per level, at most 110 characters, saying what marks the game at that level. Each describes only its own level. The page shows it under the level picker.

## Rule 2: a lesson fits exactly one tab

The old tabs "Reading the game" and "Plays and strategy" overlapped, and the owner could not tell them apart. They are gone. The lists are now the ones under Format below, and each has one test:

- `formations`: the picture before anything moves. If you froze the lesson at its first step, the point would already be made.
- `plays`: the point is in the movement. It needs its steps.
- `roles`: follows one position.
- `rules`: a call an official makes, shown by the line, zone or count it depends on.
- solo sports: `technique` is how one athlete moves, `strategy` is a choice an athlete or coach makes, `rules` as above.

Move each old "read" lesson to the list it fits, or drop it. The owner may still choose a different split (offense and defense); lessons would then be regrouped by the integrating thread, so write each lesson to stand on its own.

## Rule 3: the board only for what reads best from above

Ask of every lesson: would a coach draw this on a whiteboard from above? Use the top-down board when the point is where people are and when they move:

- formations and whether they are legal; who is eligible, onside, in or out of a zone
- lines and areas that rules hang on (a neutral zone, a restricted arc, an exchange zone, a tackle box, a crease)
- spacing, rotations, coverage shapes, pursuit and passing angles, who goes where in what order
- where officials stand and what each one watches
- rules that depend on where the ball or a player was when something happened (behind or beyond a line, before or after the ball was touched)

Do not use the top-down board when the call depends on bodies, hands, height or the quality of contact: a grab, a push in the back, a hit to the head, whether a catch was controlled, a high stick, a stroke's mechanics. For each such lesson, in this order of preference:

1. Reframe it to the part of the rule that IS about position and timing, if there is a real one (for interference: where it cannot be called, and what changes once the ball is touched).
2. Replace it with a different concept that the board shows well.
3. As a last resort keep it as text only (`"board": null`), at most one per list per level.

The stick-figure visual (`"visual": "body"`) is a side view of up to three figures. Use it only for one athlete's technique that reads in a single plane from the side. It is not a way to show contact between two players. No other visual types exist, with one addition: top-down fields for a running track, a pool and a golf hole are being added now for those three sports. Golf, track and swimming threads: plan your lessons now, and ask "Build the next Film Room" for the field coordinates before you draw those boards.

## Research

- Verify every rule, number and level-specific habit against the current rulebook or the governing body for that level. Rules change yearly; do not trust memory or the existing lessons.
- Record sources on the lesson: `"sources": [{"name": "...", "url": "https://..."}]`, 1 to 3 per lesson, required for any lesson that states a rule or a number. Prefer the rulebook or governing body itself. The page will list them under the lesson.
- Put anything you could not confirm in your notes file under "Unconfirmed", and leave it out of the lesson.

## Naming rule (copyright)

Never name athletes, coaches, teams, clubs, broadcasters, networks, brands or sponsor-named events and tournaments, anywhere: lesson text, captions, titles, sources' display names aside from the governing body, notes, commit messages, branch names. Leagues and governing bodies may be named where the level or the rule needs it. Describe only the play or the motion. Commit messages also carry no session links and no model names.

## Format

```
{
  "sport": "<key>",
  "levelNotes": ["...", "...", "..."],
  "topics": {
    // team sports (football, soccer, basketball, baseball, hockey, volleyball, rugby)
    "basics":     [topic, ...],   // "How the game works", shown to brand-new viewers only
    "formations": [topic, ...],   // "Formations": how teams line up or set up before it starts, and why
    "plays":      [topic, ...],   // "Plays": what happens once it starts, one play or pattern from start to finish
    "roles":      [topic, ...],   // "Positions": one position's job
    "rules":      [topic, ...]    // "Rules": the lines, zones and counts the rules hang on, and where officials stand
    // solo sports (tennis, golf, track, swimming) use instead:
    // "basics", "technique", "strategy", "rules"
  }
}
topic = {
  "id": "short_snake_id",        // unique within the file; you may add, remove, reorder and rename freely
  "title": "at most 48 characters, a direct headline of what players or teams do",
  "desc": "at most 80 characters, a one-line hook",
  "levels": [0],                 // level indices this lesson is listed at; omit only if it is true at all three
  "lesson": {
    "text": "80 to 200 words of markdown: short paragraphs or a tight list, **bold** key terms, no headings. Refer to players on the board as [[ID]], using only ids on your board. No [[ID]] inside the board JSON.",
    "board": { ... },            // per the drawing instructions; null only as described above
    "sources": [{"name": "...", "url": "https://..."}],
    "followups": ["2 or 3 next questions, under 70 characters each"]
  }
}
```

Read `film-room/src/70-prompt.js` and `film-room/src/10-fields.js` before drawing: they hold the coordinates, presets, move kinds and limits for each sport. A diagram shows a real moment with 2 to 4 steps in which players actually move, zoomed in on the action, and matches the text step for step. Captions are at most 90 characters; notes on the board at most 22.

The hub shows one play per sport on its card. Today's ids: football `rpo`, basketball `pnr_basics`, soccer `overlap`, hockey `pp_131`, baseball `hit_and_run`, volleyball `s_slide`, tennis `poach`, rugby `pods`. If you remove or rename yours, name in your notes the id of the best-looking top-down play to use instead.

## Tone

- A casual viewer must not get lost: plain, concrete language, no jargon without a quick definition.
- A viewer who watches a lot is not taught basics outside the `basics` list.
- Headlines say what happens, not what the lesson is about.

## Checks before you hand back

- `node film-room/test/content.test.js` reports no errors and no new warnings for your sport.
- Draw contact sheets and look at every diagram: `NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> <sport>`.
- `film-room/content/notes/<sport>.md` holds: a table of the lessons listed at each level per list; what you dropped or reframed and why (one line each); which lessons are text only; "Unconfirmed" facts; the hub play id.
