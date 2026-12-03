# Swimming notes

Levels: High school (0), College (1), Olympic (2). There is no youth level for swimming.

## Lists

Swimming uses its own tabs (the `tabs` field in `swimming.json`), not the team-sport or solo-sport layout:

| Key | Tab title | What it holds |
|---|---|---|
| basics | How a race works | Strokes, pools, and how a race is won (new viewers only) |
| racing | In the race | What happens in the water, wall by wall |
| meet | The meet | Lanes, heats, points, and who swims what |
| technique | Strokes and walls | How one swimmer starts, turns and finishes (body view) |
| rules | Rules and officials | What gets a swimmer disqualified, and who is watching |

The pool board is used for lanes, seeding, the 15 m mark, flags, relay takeoffs, pacing gaps and where officials stand. Stroke mechanics, starts and turns use the side-view body visual.

## Lessons at each level

`*` = listed at that level only.

| List | High school | College | Olympic |
|---|---|---|---|
| basics | strokes, race_yards, dual_meet*, medley_orders | strokes, race_yards, college_meets*, medley_orders | strokes, race_50m*, olympic_rounds*, medley_orders |
| racing | walls_hs*, two_hundred, back_flags_yards, five_hundred* | underwater_yards*, two_hundred, back_flags_yards, mile* | long_course*, fifteen_hundred*, semis_ease*, record_line* |
| meet | hs_lanes*, hs_lineup*, hs_relay*, hs_state* | ncaa_dual*, ncaa_bfinal*, ncaa_relay*, ncaa_qualify* | oly_lanes*, oly_heats*, oly_ties*, oly_relay* |
| technique | kick_start, flip_turn, open_turn*, back_start_hs* | kick_start, flip_turn, back_start_ledge, dolphin_kick* | kick_start, back_start_ledge, pullout*, stroke_length* |
| rules | mark_yards, relay_hs*, officials_hs*, distance_hs* | mark_yards, relay_ncaa*, false_start_ncaa*, distance_ncaa* | mark_meters*, relay_oly*, officials_oly*, distance_oly* |

Non-basics lessons listed at one level only: high school 11 of 16, college 10 of 16, Olympic 13 of 16. Technique shares more lessons across levels because the motion itself does not change much; the level-specific parts are the backstroke start (no ledge vs. ledge), the open turn, the dolphin kick and the pullout.

## Dropped or reframed

- yards_meters: dropped; it compared levels, which each level's own pool lessons now cover (race_yards vs. race_50m, mark_yards vs. mark_meters).
- four_strokes: became `strokes` (same idea, rewritten).
- start_finish: its start became `kick_start` (body view); its finish moved into race_yards and race_50m.
- hs_dual, college_season: rewritten as `dual_meet` and `college_meets` on the pool board.
- The old "read" list (underwaters, splits, finish, turns_sc) became the `racing` tab: underwater_yards, two_hundred, walls_hs, long_course and the distance lessons. finish was folded into the race lessons.
- freestyle, butterfly, breaststroke: dropped as stroke-by-stroke drills; a viewer can't use them to read a race. The technique tab keeps the starts, turns and underwater phases that decide races.
- pacing_200, breathing_50: pacing went to two_hundred, five_hundred, mile and fifteen_hundred, each for its own level; breathing_50 dropped (habit, not a rule or a level difference).
- relay_medley: became `medley_orders` (basics) plus the relay lessons in `meet` and `rules`.
- finals_abc, semis_cruise: became ncaa_bfinal (college) and semis_ease (Olympic).
- false_start (body only): reframed to false_start_ncaa on the pool board, about who must see it and what happens after the race.
- breast_dq (body only): reframed to the `pullout` technique lesson; the board now shows the legal pullout.
- fifteen_m: split into mark_yards (16.4 yards) and mark_meters, each on the pool board.
- back_turn (body only): dropped; the flags-to-wall count in back_flags_yards covers what a viewer sees.
- The old hub diving board is gone; swimming has no hub play today.

## Text only

- meet/ncaa_qualify (college): qualifying for the championship is a time list, not a moment in the pool.

## Unconfirmed (left out of the lessons)

- The high school rules lane order for seeding a 6-lane timed final (hs_state only says the fastest is in a middle lane).
- The high school rules rule numbers (no lesson quotes one).
- The high school rules relay takeoff pad tolerance (relay_hs covers only the two-judge rule).
- The college rules dual meets: whether a team's non-scoring fourth swimmer is skipped so the next place gets that place's points. The rulebook says only a team's best three score; ncaa_dual no longer says what happens to the points for that place.
- Exact deck positions of college officials (false_start_ncaa places the starter and referee as in other levels).
- The -0.03 s figure seen in some sources is a device tolerance; the lessons use the college book's -0.09 to +0.09 equipment window and -0.04 as an example.

## Hub play

No swimming play is on the hub today. If one is added, use `basics/race_yards` (a 100 free in a 25-yard pool: clear lanes, a turn at each wall, a close finish). `race_50m` also works but its tokens are small on a phone because the whole 50 m pool is in view.

## For the build thread

- The checker's "fast" notes on swimming are expected: race boards show a length in 2 to 3 s so a whole race fits. Consider skipping that note for the pool.
- The "Olympic" level label stays as it was.
