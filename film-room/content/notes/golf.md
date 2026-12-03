# Golf lessons: notes for the rework (December 2026)

## Levels

Kept as they are: Weekend golfer, College, Tour. They are not school levels and each is a different game: handicaps, scrambles and casual local rules; five-play-four-count team golf with coaches allowed to advise and no caddies; 72 holes with a cut, caddies, tournament local rules and officials. No youth level: junior golf is played under the same Rules and formats.

`levelNotes` in golf.json says this in one line per level.

## Tabs

golf.json carries a top-level `tabs` list with golf titles for the four solo keys (basics, strategy, technique, rules): "How golf works", "Playing the hole", "The swing and short game", "Rules and relief". If the page ignores `tabs`, the default solo titles still work. The old fifth list, "read" (watching tour coverage), is gone: its useful lessons moved into strategy and technique.

## The board

Golf now has a top-down hole (separate commit on this branch, "a top-down golf hole board"): yards, drawn tee to green left to right, with hole presets (par4, dogleg_left, par5, par3, flat) and any part overridable per board, shots that bend, a relief-area zone cut off nearer the hole, and a guide-line zone. Strategy and rules lessons are drawn on it. Swing mechanics stay on the stick figures (`"visual": "body"`). Putting and ball flight (slice, fade, flyer, breaking putt) are drawn from above because the point is the line the ball takes.

## Lessons listed at each level

### basics

| Lesson | Weekend golfer | College | Tour | Board |
|---|---|---|---|---|
| Tee to green: how one hole is played (`hole_layout`) | yes | yes | yes | hole from above |
| Who plays next: farthest from the hole (`who_plays_next`) | yes | yes | yes | hole from above |
| Match play: win the hole, not the total (`match_play_basics`) | yes | yes | yes | hole from above |
| The scramble: everyone plays the best shot (`scramble`) | yes |  |  | hole from above |
| College golf: five play, four count (`college_team`) |  | yes |  | text only |
| Four rounds and a cut: a tournament week (`tour_week`) |  |  | yes | text only |

### strategy

| Lesson | Weekend golfer | College | Tour | Board |
|---|---|---|---|---|
| Aim at the middle of the green, not the flag (`middle_of_green`) | yes |  |  | hole from above |
| Out of bounds on the right: aim down the left (`trouble_off_tee`) | yes |  |  | hole from above |
| In the trees: chip back to the fairway (`punch_out`) | yes |  |  | hole from above |
| A creek across the fairway: lay up short of it (`layup_creek`) | yes |  |  | hole from above |
| Match play: your opponent is close, so attack (`match_attack`) |  | yes |  | hole from above |
| Where the fairway pinches: driver or 3-wood? (`fairway_pinch`) |  | yes |  | hole from above |
| Cutting the corner of a dogleg (`dogleg_corner`) |  | yes |  | hole from above |
| Short-sided: missing on the wrong side (`short_side`) |  |  | yes | hole from above |
| Driver anyway: why pros take the long club (`driver_anyway`) |  |  | yes | hole from above |
| Going for a par 5 in two (`par5_in_two`) |  |  | yes | hole from above |
| Two-shot lead on the last hole (`lead_last_hole`) |  |  | yes | hole from above |

### technique

| Lesson | Weekend golfer | College | Tour | Board |
|---|---|---|---|---|
| Why the ball slices: face open to the path (`slice_from_above`) | yes |  |  | hole from above |
| The chip: a putting stroke with a lofted club (`chip_basic`) | yes |  |  | stick figures |
| Out of the bunker: hit the sand, not the ball (`bunker_splash`) | yes |  |  | stick figures |
| Long putts: speed first, then line (`lag_putt`) | yes |  |  | hole from above |
| Speed comes from the ground up, in order (`speed_from_ground`) |  | yes |  | stick figures |
| Wedge distances by the clock (`wedge_clock`) |  | yes |  | stick figures |
| A fade on purpose: one shape, one miss (`shape_on_purpose`) |  | yes |  | hole from above |
| Flyers: why shots from light rough run long (`flyer`) |  | yes |  | hole from above |
| Hands ahead at impact: hitting down on irons (`shaft_lean`) |  |  | yes | stick figures |
| The knockdown: flighting it under the wind (`knockdown`) |  |  | yes | stick figures |
| Hitting up on the driver (`driver_up`) |  |  | yes | stick figures |
| Reading a breaking putt: aim above the hole (`breaking_putt`) |  |  | yes | hole from above |

### rules

| Lesson | Weekend golfer | College | Tour | Board |
|---|---|---|---|---|
| Into the water: red and yellow options (`penalty_area_relief`) | yes | yes | yes | hole from above |
| Unplayable: three ways out for one stroke (`unplayable`) | yes | yes | yes | hole from above |
| Lost or out of bounds: a fairway drop for two (`e5_drop`) | yes |  |  | hole from above |
| On the cart path: free relief, nearest point (`cart_path_relief`) | yes |  |  | hole from above |
| Hit a provisional: saving the walk back (`provisional`) |  | yes |  | hole from above |
| The coach on the course: who can give advice (`coach_advice`) |  | yes |  | text only |
| A grandstand in the way: line-of-sight relief (`grandstand_relief`) |  |  | yes | hole from above |
| Calling an official: how a ruling happens (`rules_official`) |  |  | yes | hole from above |

Per level, outside basics: 12 lessons, 10 listed at that level only (the two shared ones are the penalty-area and unplayable procedures, identical at every level).

## Dropped or reframed (one line each)

- Kept with the same id but rewritten for one level and redrawn: punch_out, wedge_clock, driver_up, flyer, unplayable, coach_advice.

- scoring, hole_flow, clubs (basics, stick figures): merged into `hole_layout`, drawn on the hole; a swing figure added nothing to par and scoring.
- match_play (weekend only): now `match_play_basics` for every level, drawn as a hole won and lost.
- college_scoring, tour_event: rewritten as `college_team` and `tour_week` with the current championship format and cut rule.
- flyer, green_read, divot, wind, low_shot, strokes_gained (old "read" list): flyer and green reading now drawn from above (`flyer`, `breaking_putt`); divot became `shaft_lean`; low_shot became `knockdown`; strokes gained is the reason inside `driver_anyway`; wind dropped as its own lesson.
- golfswing (five positions): dropped; the level-specific swing lessons cover the same positions with a point per level.
- putting stroke: replaced by `lag_putt` (weekend) and `breaking_putt` (tour), both from above.
- ground_force: now `speed_from_ground` (college only).
- miss_side, layup, punch_out, club_up, bomb_gouge, college_match, alt_shot (strategy, all on stick figures): redrawn on the hole as `short_side`, `layup_creek`, `punch_out`, `driver_anyway`, `match_attack`; foursomes and club-up dropped.
- ob, penalty_area, unplayable, bunker_rule, anchoring, coach_advice, caddie_line (rules on stick figures): penalty areas, unplayable, out of bounds and relief are now drawn where they happen (`penalty_area_relief`, `unplayable`, `e5_drop`, `provisional`, `cart_path_relief`, `grandstand_relief`, `rules_official`); anchoring, bunker touching and the caddie alignment rule depend on bodies and hands, so they were dropped.
- Old lessons that compared levels in their text were all rewritten for one level.

## Text only

- `college_team` (basics, College): a scoring format, nothing to draw from above.
- `tour_week` (basics, Tour): same reason.
- `coach_advice` (rules, College): who may speak to the player, not where anyone stands.

## Unconfirmed (left out of the lessons)

- A percentage of recreational golfers who slice: no primary source. Shot-tracking data shows misses split about evenly left and right up to a 20 handicap. Lessons say the average path is out-to-in (governing-body launch data) instead.
- College driving distances and greens-in-regulation rates: no published field averages found.
- Whether final-round hole locations are harder on average: widely said, not confirmed; `lead_last_hole` says "usually set in tougher spots", soften if wanted.
- Tour sand-save and scrambling averages, up-and-down rates from the short side against the long side.
- Whether the main tour's 2026 rules card still has the one-ball rule and green-reading-book limits.

## Hub play

Golf is not a hub card today. If it becomes one, `driver_anyway` or `short_side` read best as a still.

## Sources

Rules from the governing bodies' Rules of Golf (2023 edition, still in force; the next edition is due 1 January 2028) and Committee Procedures (Model Local Rules E-5, F-23); college format and advice rules from the college rules 2025-26 Division I documents; launch data from the governing bodies; strategy numbers from published strokes-gained research and the tour's statistics pages.

The lessons are generated from a script; a copy is in the project files under film-room/content-rework/golf/.
