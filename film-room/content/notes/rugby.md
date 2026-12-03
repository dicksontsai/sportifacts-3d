# Rugby lessons: notes

Levels (declared in rugby.json): 0 = Youth, 1 = Fifteens, 2 = Sevens. Lists (declared as "tabs"): basics ("How the game works"), setpieces ("Set pieces"), attack ("Attack"), defence ("Defence"), rules ("Laws and officials").

## Lessons listed at each level

| List | Youth | Fifteens | Sevens |
|---|---|---|---|
| basics | scoring, pass_back, tackle_ruck, grows | scoring, pass_back, tackle_ruck, restarts | pass_back, tackle_ruck, sevens_space, scoring_7s |
| setpieces | kickoff, scrum_youth, scrum_shrink, lineout_youth | lineout, scrum, kickoff, short_lineout | scrum_7s, kickoff_7s, lineout_7s |
| attack | draw_pass, shape_242, tap_go | pods, maul_5m, box_kick, chip_rush | tap_go, beat_sweeper, edge_overlap |
| defence | ruck_guards, up_out, scrum_def | drift, rush, ruck_guards, backfield | sweeper, man_down_7s, restart_receive |
| rules | ruck_offside, ten_metre, penalty_options | ruck_offside, fifty22, kick_in_22, officials | ruck_offside, held_up_7s, officials_7s |

Of the lessons a regular viewer sees (every list but basics): Youth 13 lessons, 9 only at Youth; Fifteens 15, 13 only at Fifteens; Sevens 12, 10 only at Sevens. Shared: kickoff (Youth, Fifteens), ruck_guards (Youth, Fifteens), tap_go (Youth, Sevens), ruck_offside (all three). Every sentence and step of those is true at each level they are listed at.

## Why these levels

- College is dropped: it plays the same laws and formats as club fifteens or sevens, so a College film room would repeat Fifteens.
- Club and pro share Fifteens. What separates them (community tackle height, the 20-minute red card replacement in elite rugby, shot clocks, a TMO) is not visible from above. The officials lesson names the difference in one sentence.
- Youth is its own level: under-19 scrums (3-4-1, 1.5 m push, 45-degree wheel, ball must come out), scrums shrinking to match, small-sided pitches, uncontested lineouts at younger ages, and simpler shapes (2-4-2, up-and-out defence).
- Sevens is its own level: seven a side, 7-minute halves, three-player scrums, drop-kick conversions, the scoring team kicks off, 2-minute yellow cards, a 5 m scrum after a held-up try, in-goal judges.

## Why these lists

There is no Formations or Positions list: in rugby the set piece is the formation (scrum, lineout, kick-off), and a position's job is taught inside Attack and Defence (scrum-half at the ruck, back three under kicks, sweeper, back row at a scrum).

## What changed from the old lessons (one line each)

- scoring: kept, rewritten; listed at Youth and Fifteens (sevens conversions differ, so Sevens gets scoring_7s).
- pass_back: kept; now says the referee judges the passer's arms (the law's definition) and uses the new term "knock forward".
- phases: renamed tackle_ruck, board kept.
- setpieces: renamed restarts (Fifteens basics), board kept.
- sevens (basics): rewritten as sevens_space; no longer compares sevens with fifteens.
- breakdown (jackal vs cleaners): dropped. The contest over the ball is contact; replaced by ruck_offside (the lines) and ruck_guards (who stands where).
- territory: replaced by box_kick, fifty22 and kick_in_22, which each show a line or zone the kick depends on.
- count (spot the overlap): folded into edge_overlap (Sevens) and drift (Fifteens).
- advantage: dropped. Advantage is a referee's judgment over time, not a position; nothing on the board would show it.
- sevens_kickoff: rewritten as kickoff_7s (kicking side) and restart_receive (receiving side).
- scrum_half, fly_half, fullback, fwds_backs, sweeper (roles): the Positions list is gone. Their content moved to ruck_offside and scrum (scrum-half), pods and chip_rush (fly-half), backfield and kick_in_22 (full back), sweeper (Sevens defence).
- lineout_play: replaced by lineout (geometry), short_lineout and lineout_youth / lineout_7s.
- maul: rewritten as maul_5m, with the maul offside line and use-it law.
- drift: now Fifteens only; Youth gets up_out instead.
- rush: kept, Fifteens only, with the rush-and-fold idea.
- ruck_rules: rewritten as ruck_offside (the line through the hindmost point, joining from behind).
- knock_on: dropped as its own lesson. A knock forward or forward pass depends on hands and arms, which the board can't show; the definition sits in pass_back and restarts.
- tackle_height and high_tackle: dropped. Both are about bodies and contact. (Fact for later: The international body lowered the community tackle height to the waist or the base of the sternum from 1 July 2026; elite rugby keeps the shoulder line.)
- scrum_rules: replaced by scrum (Fifteens) and scrum_youth (Youth), both about the 5 m offside lines rather than collapses.
- sevens_rules: split into scoring_7s, kickoff_7s, man_down_7s and held_up_7s.

## Text-only lessons

None. Every lesson has a top-down board.

## Unconfirmed (left out of the lessons)

- The exact age at which each union starts tackling, contested scrums, lifting and contested lineouts. The English union's flyer lists the stages but its columns did not extract cleanly, so lessons give the order, not the ages, and tell parents to check their union.
- Whether the 50:22 applies in sevens: the sevens variation shows that row struck through, which suggests it does not. No sevens lesson mentions it.
- The scrum zone's distance from touch and the try line in the current law text (the old law said 5 m). Boards keep scrums well away from both.
- Whether assistant referees formally stand on the ruck offside line. The officials lesson only uses the lineout and scrum positions from the international body's assistant referee course.
- Typical pod widths and depths in metres, sevens spacing and sweeper depth in metres. Boards use realistic spacing but the text gives no numbers.

## Hub play

Keep `pods` (Fifteens attack).

## For the integrating thread

- rugby.json declares top-level "levels" and "tabs"; SPORTS in src/60-data.js still has the old rugby levels and the old basics list in 60-data.js (READ_GAME and GOALS text) mentions the old topics.
- test/known-warnings.json still lists rugby/rules/scrum_rules (overlap), which no longer exists. Remove that entry.
- Lessons are generated by a script so boards stay consistent: /mnt/project-files/film-room/content-rework/rugby/gen/ (node build.mjs writes content/rugby.json).
