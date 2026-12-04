# Track: lesson notes (rework of December 2026)

Levels stay as in `SPORTS`: High school, College, Olympic. Suggestion only: "Pro and Olympic" would fit the top level better, since several of its lessons are about one-day pro meets (pacers, pacing lights) and the world championships, not only the Olympics. Youth is not added: youth track is not a distinct film room.

`levelNotes` describe each level on its own. Every list shows 4 lessons at every level. Outside `basics`, all 12 lessons a regular viewer sees at a level are listed at that level only.

## Lessons per level


| basics | High school | College | Olympic |
|---|---|---|---|
| 1 | From the 100 to the 3200: one lap is 400 m (`b_events_hs`) | From the 100 to the 10,000 on one 400 m lap (`b_events`) | From the 100 to the 10,000 on one 400 m lap (`b_events`) |
| 2 | Staggered starts: why lane 8 starts ahead (`b_stagger`) | Staggered starts: why lane 8 starts ahead (`b_stagger`) | Staggered starts: why lane 8 starts ahead (`b_stagger`) |
| 3 | Relays: the baton changes hands in a zone (`b_relay`) | Relays: the baton changes hands in a zone (`b_relay`) | Relays: the baton changes hands in a zone (`b_relay`) |
| 4 | Dual meets: points for first, second and third (`b_meet_hs`) | Team titles: points down to eighth place (`b_meet_col`) | Heats, semifinals, final: the road to a medal (`b_meet_oly`) |

| technique | High school | College | Olympic |
|---|---|---|---|
| 1 | Out of the blocks: push long, rise slowly (`t_hs_start`) | 400 m hurdles: holding a stride pattern (`t_col_400h`) | Top speed, one stride at a time (`t_el_maxv`) |
| 2 | 300 m hurdles: eight hurdles, 35 m apart (`t_hs_300h`) | Steeplechase: one foot on the water barrier (`t_col_steeple`) | 110 m hurdles: three steps between barriers (`t_el_hurdles`) |
| 3 | Shot put: 12 pounds from a 7-foot circle (`t_hs_shot`) | The high jump flop: curve, plant, arch, kick (`t_col_flop`) | Pole vault: plant, swing, invert, push (`t_el_vault`) |
| 4 | Long jump: every inch behind the board is lost (`t_hs_long`) | The indoor 60 m: the whole race is the start (`t_col_60`) | The 200 m bend: lean in, steer with the arm (`t_el_bend`) |

| strategy | High school | College | Olympic |
|---|---|---|---|
| 1 | 800 m: two even laps beat one fast one (`s_hs_800`) | Doubling: points versus fresh legs (`s_col_double`) *text only* | Boxed in: the price of the rail (`s_el_box`) |
| 2 | Qualifying for state: fourth is as good as first (`s_hs_qual`) | 1500 m semifinal: five spots on the line (`s_col_semi`) | Record races: pacers and pacing lights (`s_el_pacers`) |
| 3 | Four events: how a coach spends a sprinter (`s_hs_entries`) *text only* | Indoor 400: win the race to the break line (`s_col_in400`) | 1500 m heats: places only, so the pace is slow (`s_el_heat`) |
| 4 | 4x100: the check mark starts the handoff (`s_hs_4x1`) | Distance medley: 1200, 400, 800, 1600 (`s_col_dmr`) | 400 m final: running blind in lane 8 (`s_el_400`) |

| rules | High school | College | Olympic |
|---|---|---|---|
| 1 | Three steps on the line on a bend: out (`u_hs_lane`) | One step on the line is free; the second is out (`u_col_lane`) | False starts: faster than 0.100 s is too fast (`u_el_false`) |
| 2 | 4x100: a late pass past the zone is a DQ (`u_hs_zone`) | 4x400: three turns in lanes, then the break (`u_col_4x4`) | One touch of the line per event, not per race (`u_el_lane`) |
| 3 | 4x400 handoffs: move to meet your runner (`u_hs_4x4`) | Indoor 800: two alleys, break after two turns (`u_col_in800`) | 4x400: the order is fixed 200 m from home (`u_el_4x4`) |
| 4 | False starts: a hand or foot off the mark (`u_hs_false`) | Field finals: the best nine get three more (`u_col_field`) *text only* | Big fields: two groups, outer half to the bend (`u_el_group`) |

## Tabs

Track uses the solo lists `basics`, `technique`, `strategy`, `rules`. The file also has a top-level `tabs` array (same shape as the swimming file) with the titles and one-line text the page could show: "How track works", "Technique", "Race tactics", "Rules and officials". The page can ignore it if it keeps its own titles.

## Dropped or reframed, and why

- `b_start` (basics, body): moved to technique as `t_hs_start`, high school only; a start is one athlete's technique.
- `b_finish` (torso at the line): dropped; a body-only point with no level-specific rule. Basics now teaches the events, staggers, relays and how a meet is won at each level.
- `b_field` (best attempt counts): reframed as the rule lesson `u_col_field` (prelims, top nine, reverse order), college only, text only because the call is a count, not a position.
- `r_drive`, `r_decel`, `r_curve`, `r_board` (old "read" list): the list is gone. Drive phase went into `t_hs_start` and `t_col_60`, the bend into `t_el_bend`, the board into `t_hs_long`. "Nobody speeds up at the end of a 100" dropped (a speed curve, not a top-down or side picture).
- `t_maxv`, `t_hurdle`, `t_flop`, `t_vault`: kept as body lessons but each placed at one level (`t_el_maxv`, `t_el_hurdles`, `t_col_flop`, `t_el_vault`) with level-true numbers (hurdle heights, spacing).
- `s_400`: now `s_el_400` on the top-down track (lane 8 runs blind, the stagger unwinds), Olympic only.
- `s_1500`: split by what is typical at each level: `s_col_semi` (five places on the line), `s_el_heat` (places only, slow pace), `s_el_box` (boxed on the rail).
- `s_relay_order`: replaced by `s_hs_4x1` (check mark and the 30 m zone) and `s_col_dmr`.
- `s_hj_pass`: dropped; passing heights is a count, and the top-down track cannot show a bar.
- `u_false`: split into `u_hs_false` (2024 definition, flinch is not a false start) and `u_el_false` (0.100 s sensors, cards). The old body board is reused.
- `u_lane`: split into three different rules on the board: `u_hs_lane` (three steps on the line), `u_col_lane` (one step free per race), `u_el_lane` (one touch per event across rounds).
- `u_zone`: split into `u_hs_zone` (30 m zone, baton decides), `u_hs_4x4` (no fixed receiver order), `u_col_4x4` (three turns in lanes, order set 100 m out) and `u_el_4x4` (order fixed at 200 m to go).
- `u_qual_hs`, `u_qual_ncaa`, `u_qual_oly`: moved to where they fit: `s_hs_qual` (strategy: fourth is as good as first), `b_meet_col` and `b_meet_oly` (basics: how a title or medal is won).

## Text only

- `s_hs_entries` (high school, strategy): the four-event limit is a coach's choice across a meet schedule, not a position.
- `s_col_double` (college, strategy): doubling is a schedule choice.
- `u_col_field` (college, rules): field-event rounds are a count of attempts.

## Unconfirmed (left out of the lessons)

- Where exactly the cut-in mark for a group start sits (a flag between lanes 4 and 5 is common, but I could not confirm the current rule wording).
- How many runners advance from each indoor 800 semifinal at the college championships.
- Exact placement of recall starters at high school meets.
- The number of hurdles and spacing used for high school 300 m hurdles in every state (the lesson uses the common national spec of 8 hurdles, 45 m to the first, 35 m apart).
- Several research lookups hit rate limits; nothing from them is stated in a lesson.

## Hub play

Track has no hub id today. Best top-down play to use: `b_stagger` (all eight lanes on the full oval, staggered start). Second choice: `b_relay`.

## Board engine changes (outside the content files)

The brief limits this thread to the content and notes files. Like the swimming and golf threads, I had to add the top-down track to draw these lessons. All on branch `claude/project-thread-psjrap`:

- `src/10-fields.js`: `FIELDS.track` (a real 400 m oval and an indoor 200 m oval), presets for the 100, 200, 400, 800 and 4x400 starts, and coordinates text for the prompt.
- `src/20-board.js`: track boards place runners by distance along lane 1 and lane number; moves follow the bends; `oval`, `span` and `marks` options; band-shaped zones.
- `src/30-draw.js`: `drawTrack` (lanes, finish, chute, staggers, relay zones, break line, hurdles, waterfall and group starts).
- `src/50-player.js`, `src/60-data.js` (track `field:true`), `dev/board-format.js` (track coordinates and realism lines), `style.css` (band zones).
- `dev/board-check.mjs`: the off-field checks skip track boards, because the track's coordinates are not x and y on a rectangle.
