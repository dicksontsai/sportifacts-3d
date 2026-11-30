# Film Room starter content brief

Film Room is a claude.ai artifact that teaches sports to TV viewers. A viewer picks a sport, says how well they know it, picks a goal, then picks a topic. The topic opens a lesson: a short written explanation on the left and an animated diagram on the right (top-down field board for team/court sports, or a stick-figure "body" diagram for technique). Viewers can also pick a point of view (fan/player/coach/ref) and a level (3 levels per sport). The pre-written lessons you write are shown as-is to a viewer who "watches a lot" with the Fan view; other personas get Claude rewriting your lesson live from your diagram. So your lesson is the canonical version.

Feedback so far (follow it):
- A casual viewer must not get lost. Plain, concrete language. No jargon without a quick definition.
- A viewer who "watches a lot" must NOT be taught basics (downs and distance, how scoring works).
- Content must make sense for the level. Example of a mistake: "Beating a 2-3 zone" shown at NBA level. Zone is a change-up in the NBA; that's a high school/college topic.
- Headlines should say directly what teams/players do, not be meta. Bad: "Why zones are rare in the pros". Good: "How NBA teams guard the pick-and-roll", "Drop coverage: daring the big man's man to shoot".
- Diagrams should show a real game moment with 2-4 animated steps where players actually move, zoomed in on the action. A static single step is a last resort.

## Your job
Research (use web search to verify rules and current practice, especially anything that differs by level or changed recently) and write the starter topics for ONE sport. Write the result to film-room/content/<sport>.json and run the checker until it reports no errors and no new warnings:

    node film-room/test/content.test.js

Read film-room/src/70-prompt.js and film-room/src/10-fields.js first. They hold the drawing instructions the live page gives Claude for each sport: the board JSON (coordinates, presets, zones, steps, move kinds) and the body JSON. Your boards must follow them exactly. Study the lessons already in film-room/content/ for tone, length and board style. To look at your diagrams, draw contact sheets:

    NODE_PATH=$(npm root -g) node film-room/dev/sheet.mjs <outdir> <sport>

## Output format
{
  "sport": "<key>",
  "topics": {
    "basics":   [topic, ...],   // "How the game works" for BRAND-NEW viewers: fundamentals
    "read":     [topic, ...],   // "Reading the game" for viewers who watch a lot: what most viewers miss
    "roles":    [topic, ...],   // team sports: "Positions and roles"   (solo sports use "technique" instead: how the movement works, step by step)
    "strategy": [topic, ...],   // "Plays and strategy" (solo: "Strategy")
    "rules":    [topic, ...]    // "Rules and refs/officials"
  }
}
topic = {
  "id": "short_snake_id",               // unique within the file
  "title": "≤48 chars, direct headline",
  "desc": "≤80 chars, one-line hook",
  "levels": [0,1,2],                     // which levels this topic shows at (indices into the sport's level list). Omit for all levels.
  "lesson": {
    "text": "80-200 words of markdown: short paragraphs or a tight list, **bold** key terms, no headings. Reference players on the board as [[ID]] (only ids that exist on your board).",
    "board": { ...board JSON per the spec... },   // null only if a picture truly adds nothing (rare)
    "followups": ["2-3 short next questions, under 70 chars each"]
  }
}
Rules for lists: at EVERY level index 0, 1 and 2, each goal list must show 3 or 4 topics (4 preferred). Use "levels" to swap in level-specific topics (e.g. a high school version and an NBA version) rather than showing a topic where it doesn't apply. Write for the level(s) the topic shows at, and when it shows at several levels mention briefly where rules differ.

Quality bar: correct (verify rules with sources), specific (real terminology, real alignments and coordinates that mirror how it's actually played), and interesting to a TV viewer. Keep the diagram consistent with the text: if the text says the safety rotates down, the board shows that in a step. Captions ≤90 chars tell the story of each step.

Only write your own sport's file. When done, report: the topic titles per list, any facts you were unsure of (add them to facts-to-check.md), and the checker's final output.
