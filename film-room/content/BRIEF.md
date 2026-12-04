# Film Room lesson brief

Film Room teaches sports to people watching them. A viewer picks a sport and loads a lesson into its board: an animated diagram seen from above, with a short explanation beside it. The page has no level picker: each list shows all its lessons, and a lesson listed at only some levels shows them as a tag on its row. A viewer can also change any diagram drawn from above, so every board should make sense as a starting point for their own play. Every viewer sees the same lessons, and the page answers no questions: what is written here is all a viewer gets. This brief is for whoever writes or changes one sport's lessons.

## What the owner asked for

- Levels have to differ for real. "High school, college, and pro content isn't sufficiently differentiated."
- A level does not explain the other levels. "If you cover differences between the levels in each level, wouldn't the content be redundant?"
- The board is for what reads from above. "Using the playbook schematic to explain pass interference doesn't make sense. You should be using it for formations, ineligible downfield, intentional grounding, defensive holding / illegal contact that depends on when the ball is tipped, etc. Meaning, explain concepts that are best illustrated in 2D vs 3D."
- No one layout for every sport. "Formations and positions are very similar, makes sense for football but not other sports. We shouldn't be so rigid about the layout. Youth doesn't matter for swimming, football or tennis but matters for basketball, soccer and baseball."

## Each sport sets itself up

A sport's file names its own levels, its own lesson lists and a line about each level. Nothing about them is shared between sports.

- `levels`: 3 or 4 labels, youngest first. Add a youth level only where the youth game is really its own game (smaller field, different rules).
- `tabs`: the lesson lists, in the order they show, each `{key, title, text}`. The first is `basics`, written for someone new to the sport; every viewer sees every list. Choose the others so a viewer can tell at a glance which list a lesson is in; if two lists would overlap, merge them.
- `levelNotes`: one line per level, at most 110 characters, saying what marks the game at that level. Each describes only its own level. The page does not show it at present; keep it accurate, because it says what the level's lessons have to be true to.

## Rule 1: every level is its own film room

- A lesson is written for the level it is listed at. Its text never compares levels and never names another level. Teach the rule or the habit as it is at this level, once.
- Where a rule or number differs by level, write one lesson per level, each with its own diagram drawn to that level's rule (its own distances, lines, counts of officials, clocks).
- A lesson may be listed at more than one level only if every sentence and every step of its diagram is true at each of them. Then it names no level.
- At each level, each list shows 3 or 4 lessons. Outside `basics`, aim for most lessons to be listed at one level only.
- Do not invent differences. Where the rules are the same at two levels, differentiate by what is really typical there: what teams actually run, the speed and spacing, the usual mistakes, how the event is officiated. Back that with a source too.

## Rule 2: the board only for what reads best from above

- Good on the board: where people stand and move. Formations and their legality, spacing, routes and runs, zones, the lines and distances a rule depends on, where officials stand and what each watches.
- Not for the board: bodies and timing. Contact, a catch, a tackle, a judgment call. Reframe the lesson to the top-down idea behind it (the line, zone or count the call depends on), replace it, or as a last resort write it in words with `"board": null`. At most one lesson told in words per list per level.
- Technique in solo sports uses the body view (`"visual": "body"`).
- The page draws level-specific lines for you from the level a lesson is listed at: football hash marks, basketball's lane and arcs, the hockey trapezoid, the swimming pool. A board can ask for its own with `"lines": "hs" | "college" | "pro"`. Basketball boards may set `"full": true` for the whole court, baseball `"diamond": 60` for the youth diamond, soccer `"pitch": "7v7" | "9v9"` for small-sided pitches.

## Research

- Verify every rule, number and level-specific habit against the current rulebook for that level. Rules change yearly; do not trust memory or the existing lessons.
- Record sources on the lesson: `"sources": [{"name": "...", "url": "https://..."}]`, 1 to 3 per lesson, required for any lesson that states a rule or a number. The page lists the names under the lesson and links them.
- Put anything you could not confirm in your notes file under "Unconfirmed", and leave it out of the lesson.

## Naming rule (copyright)

Never name athletes, coaches, teams, clubs, leagues, governing bodies, organizations, broadcasters, networks or brands, anywhere: lesson text, captions, titles, level labels, source names, notes, commit messages, branch names. Say "the pro game", "college", "high school", "the international rules". A source's name says what kind of document it is ("College rules: the forward pass", "State association: officials manual"); only its link carries the real address. Describe only the play or the motion.

## Format

```
{
  "sport": "<key>",
  "levels": ["...", "...", "..."],
  "levelNotes": ["...", "...", "..."],
  "tabs": [{"key": "basics", "title": "How the game works", "text": "one line"}, ...],
  "topics": { "<tab key>": [topic, ...], ... }     // the same keys as tabs, in the same order
}
topic = {
  "id": "short_snake_id",        // unique within the file
  "title": "at most 48 characters, a direct headline of what players or teams do",
  "desc": "at most 80 characters, a one-line hook",
  "levels": [0],                 // level indices this lesson is listed at; omit only if it is true at every level
  "lesson": {
    "text": "80 to 200 words of markdown: short paragraphs or a tight list, **bold** key terms, no headings. Refer to players on the board as [[ID]], using only ids on your board. No [[ID]] inside the board JSON.",
    "board": { ... },            // per the drawing instructions; null only as described above
    "sources": [{"name": "...", "url": "https://..."}]
  }
}
```

Older lessons carry a `followups` list; the page no longer shows it and the build leaves it out, so do not write one.

Read `film-room/dev/board-format.js` and `film-room/src/10-fields.js` before drawing: they hold the coordinates, presets, move kinds and limits for each sport. A diagram shows a real moment with 2 to 4 steps in which players actually move, zoomed in on the action, and matches the text step for step. Captions are at most 90 characters; notes on the board at most 14.

The hub shows one play per sport on its card (`HUB_PLAY` in `src/60-data.js`). If you remove or rename yours, name in your notes the id of the best-looking top-down play to use instead.

## Tone

- A casual viewer must not get lost: plain, concrete language, no jargon without a quick definition.
- A viewer who watches a lot is not taught basics outside the `basics` list.
- Headlines say what happens, not what the lesson is about.

## Checks

- `node film-room/test/content.test.js` reports no errors and no new warnings.
- Draw contact sheets and look at every diagram: `NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> <sport>`. Each is drawn at the level its lesson is listed at.
- `film-room/content/notes/<sport>.md` holds: a table of the lessons listed at each level per list; what was dropped or reframed and why; which lessons are told in words; "Unconfirmed" facts; the hub play id.
