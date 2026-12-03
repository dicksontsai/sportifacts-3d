# Basketball lessons: notes (December 2026 rework)

79 lessons. Levels: 0 Youth, 1 High school, 2 College, 3 Pro. Tabs: basics (brand-new viewers), offense, defense, roles (Positions), rules (Rules and refs). Each tab shows 4 lessons at each level.

Outside basics, every lesson is listed at one level only, except `post_up` (High school and College; its text names no level and uses no line that differs between them). Basics: each level has its own four (scoring, one possession, how teams guard, fouls and the free-throw line-up), written with that level's own numbers: the length of the game, the three-point distance, the shot clock and the count to cross half court, the foul limits, and who stands where on the lane. They replaced four lessons that high school, college and pro shared and that gave no numbers.

Research behind the lessons (sourced, with what could not be confirmed): `/mnt/project-files/film-room/content-rework/basketball/research/` (youth, high-school, college, pro). A second, independent research pass on high school, college and pro, used for the level basics, is in `/mnt/project-files/film-room/content-rework/basketball/research-second-pass/`, with a spare set of 48 drafted lessons for those three levels in `spare-lessons/` beside it (older format; see its README).

## App changes this file needs (asked of the Film Room thread)

1. `levels` (4 entries) and `tabs` (keys basics, offense, defense, roles, rules, each with title and text) are top-level fields of this file. Lesson `levels` use 0-3; the checker's 0-2 rule and its 3-level loop reject index 3 until changed.
2. Court lines per level, drawn from the viewer's level when a board has no `court` field: pro = today's drawing; college = 22.15 ft arc (21.65 ft corners), 12 ft lane, 4 ft arc; high school and youth = 19.75 ft arc, 12 ft lane, no restricted arc. Coordinates at youth, high school and college already assume a 12 ft lane (blocks near x ±6.5), so on today's pro drawing those players look inside the lane.
3. `"full": true` boards: whole court, y -1.5 to 95.5, half-court line y 47, far basket (0, 88.75), offense still attacking toward y 0. Used by `hs_221`, `c_diamond`, `p_take_clear`. Until it exists the checker reports them as off the field and stacked (they are clamped onto the half court).

## Lessons at each level

(* = listed at more than one level; only `post_up` is)

| List | Youth | High school | College | Pro |
|---|---|---|---|---|
| basics | Kids' baskets count 2, free throws count 1 (`y_scoring`)<br>Players run to the spots coaches call out (`y_spots`)<br>Defenders stay between their player and the hoop (`y_man_basic`)<br>One trip down the floor: bring, pass, shoot (`y_possession`) | Two points or three: it depends on the feet (`hs_scoring`)<br>Ten seconds to cross, then no hurry (`hs_possession`)<br>Man or zone: watch the cutter (`hs_man_zone`)<br>Fouls: five and out, five and they shoot (`hs_fouls`) | Two points or three: it depends on the feet (`c_scoring`)<br>30 seconds to shoot (`c_possession`)<br>Help defense: one on the ball, four ready (`c_help`)<br>Fouls: five and out, seven and the bonus (`c_fouls`) | Two points or three: it depends on the feet (`p_scoring`)<br>24 seconds to shoot (`p_possession`)<br>Man-to-man: every defender has a player (`p_man`)<br>Fouls: six and out, five and they shoot (`p_fouls`) |
| offense | Spread a lane-width apart so the drive is open (`y_spacing`)<br>Pass, then cut to the hoop: the give-and-go (`y_give_go`)<br>Fill the empty spot after a teammate cuts (`y_fill`)<br>On an inbound, cut toward the ball to get it (`y_inbound`) | Flex: cut off the baseline screen, then repeat (`hs_flex`)<br>Hold the ball when there's no shot clock (`hs_hold`)<br>Beat the 2-3 zone with a flash to the middle (`hs_beat_23`)<br>Run the box from the end-line throw-in spot (`hs_blob`) | Blocker-mover: two screen, three cut (`c_blocker_mover`)<br>Horns: one big rolls, the other pops (`c_horns`)<br>Beating the 1-3-1 from the short corner (`c_beat_131`)<br>Two-for-one: shoot early, get the last shot (`c_two_for_one`) | High pick-and-roll: roll, pop or pull up (`pnr_basics`)<br>Drive and kick to the 22-foot corner three (`p_drive_kick`)<br>Back screen the roller's defender, then pop (`p_back_screen`)<br>Hunt the switch onto the ball handler (`p_hunt`) |
| defense | Defenders shift on every pass: ball, you, player (`y_triangle`)<br>After a pass, the defender jumps toward the ball (`y_jump_to_ball`)<br>Stop the drive, then get back to your player (`y_help_recover`)<br>On a shot, find your player, then the ball (`y_boxout`) | Slide the 2-3 zone as the ball moves (`hs_23`)<br>Trap the wing with the 1-3-1 (`hs_131`)<br>Box-and-one: four in a box, one on the star (`hs_box1`)<br>Press with the 2-2-1, then trap at half court (`hs_221`) | Pack line: four helpers inside the arc (`c_packline`)<br>Matchup zone: zone shape, man rules (`c_matchup`)<br>Drop coverage: the big waits in the lane (`c_drop_paint`)<br>Diamond press: trap the first catch (`c_diamond`) | Drop coverage: dare the guard to pull up (`pnr`)<br>Switch the screen, then scram the mismatch (`p_switch_scram`)<br>ICE: force the side pick-and-roll baseline (`ice`)<br>Blitz the ball, then rotate behind the trap (`p_blitz_tag`) |
| roles | Every kid plays every spot in a motion offense (`y_every_spot`)<br>The ball handler brings it up and stays back (`y_point`)<br>The post player gets to the block first (`y_post`)<br>Who crashes the rim and who gets back (`y_rebound`) | Point guard: call the set and start it on time (`hs_point_guard`)<br>The tail in a 1-3-1: one defender, two corners (`hs_tail`)<br>Shooters vs. a zone: stand in the gap (`hs_zone_shooter`)<br>The post player: seal, target, read the angle (`post_up`*) | The post player: seal, target, read the angle (`post_up`*)<br>The middle of the 2-3: flash and short corner (`c_zone_middle`)<br>Stretch four: drag the big out of the lane (`c_stretch_four`)<br>The mover: curl or flare off the screen (`c_mover`) | The low man: tag the roll, then get back out (`low_man`)<br>3-and-D wing: chase the star, wait in the corner (`three_and_d`)<br>Rim protector: guard the paint, don't park in it (`rim_protector`)<br>Point center: run the offense from the elbow (`point_center`) |
| rules | Ages 7-11 play man-to-man: one defender each (`y_no_zone`)<br>Ages 9-11 may press only in the 4th quarter (`y_press_window`)<br>Line up for a free throw: three and three (`y_free_throw`)<br>Far ahead? Many leagues make the leader back off (`y_lead_rules`) | Take a charge anywhere, even under the rim (`hs_no_arc`)<br>Move the ball before the 5-second count (`hs_closely_guarded`)<br>Take the throw-in from one of four spots (`hs_throw_in_spots`)<br>Lead and Trail: two officials cover the floor (`hs_two_crew`) | Help defenders can't take a charge in the arc (`c_arc`)<br>30 seconds to shoot, and the reset to 20 (`c_reset20`)<br>Late timeout: throw in from the 28-foot mark (`c_advance`)<br>Three officials rotate with the ball (`c_crew3`) | Defensive three seconds: no parking in the lane (`def3`)<br>Restricted arc: where help can't draw a charge (`p_restricted`)<br>Take foul or clear path: is anyone ahead? (`p_take_clear`)<br>24 and 14: when the shot clock resets (`p_reset14`) |

## Dropped or reframed from the old file

- `zone23` (Beating a 2-3 zone): replaced by `hs_beat_23` (high school) and `c_beat_131`; zones are a real tactic at those levels.
- `backdoor`, `drive_kick`, `mismatch_hunt`, `pindown`: folded into level lessons (`y_give_go`, `p_drive_kick`, `p_hunt`, `c_mover`); the pin-down was cut for room.
- `positions` (the five positions) and the old pro lineup lesson: replaced by level-specific Positions lessons; youth teaches spots instead of positions, as the national youth guidelines say not to assign positions.
- `point_guard`: now `y_point` and `hs_point_guard`.
- `pnr_coverages`: split into `pnr` (drop), `ice`, `p_switch_scram`, `p_blitz_tag`.
- `five_out`: its point lives in `y_fill` and `p_drive_kick`.
- `horns`, `blob`, `packline`: now `c_horns`, `hs_blob`, `c_packline`, each at one level.
- `charge_block`: reframed by level as position-and-timing rules: `hs_no_arc` (no arc), `c_arc` (help defender and the 4 ft arc; women's area under the rim), `p_restricted` (secondary defender, lower defensive box).
- `goaltending`: dropped. It depends on the height and flight of the ball, which a top-down board cannot show.
- `bonus`: dropped as a rules lesson (a count, not a place on the floor). Each level's count is now in its own basics lesson (`hs_fouls`, `c_fouls`, `p_fouls`), drawn as the free-throw line-up for that level: four defenders and two teammates on the lane in high school and college, three defenders and two teammates in the pro game.
- `scoring`, `possession_flow`, `defense_types`, `fouls_basics` (shared by three levels): replaced by the twelve level basics above.
- `ref_crew`: now `hs_two_crew` (two officials) and `c_crew3` (three officials and the rotation).

## Text only

None. Every lesson has a top-down board.

## Hub play

`pnr_basics` (Pro offense; the id is unchanged). It is now listed at Pro only; if the hub needs a play visible at every level, none of the offense lessons qualifies; `hs_flex` is a good non-pro candidate.

## Unconfirmed (kept out of the lesson text)

- Youth: number of officials in youth games; middle-school quarter length; three-second rule at youth; whether gyms mark a 14 ft free-throw line; which lane spaces each team takes on a youth free throw (boards put defenders nearest the basket; the text makes no claim).
- High school: the exact list of shot-clock states for 2026-27 (text says the clock is a state choice); whether the closely guarded count restarts when a player switches between holding and dribbling; how many states use two- versus three-person varsity crews.
- College: two-for-one timing with a 30 s clock (`c_two_for_one` says "about 0:35 to 0:40", plain arithmetic, no analytics source); three-official positions come from state three-person manuals, as the college manual is not public; matchup-zone cutter rules from one coaching source.
- Pro: play-type points per possession and how often the pick-and-roll is run (left out); the lower defensive box is read as 3 ft outside each lane line out to the bottom of the circle, 13 ft from the end line; corner-three shooting percentages are quoted without a season.
- Basics: how many states use the high school shot clock (`hs_possession` says "most states"; the last official count found was 32 in some form at the start of 2025-26). The women's college numbers in `c_possession` and `c_fouls` (four 10-minute quarters, two shots from the 5th foul of a quarter) come from the rules differences chart, not the women's rule book itself.
