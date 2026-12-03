# Baseball lessons: notes (December 2026 rework)

## Levels and lists

baseball.json declares its own `levels`: Youth, High school, College, Pro (indices 0 to 3), and its own `tabs`: basics ("How the game works", brand-new viewers only), defense ("Defense"), offense ("Offense and baserunning"), rules ("Rules and umpires"). There is no positions tab: in baseball a position's job is shown inside defense plays (who covers, who backs up, who cuts), so a separate list would repeat them.

Every Youth board sets `"diamond": 60` and is drawn in real feet on a 60-ft diamond (rubber 46 ft, fence about 200 ft).

| List | Youth | High school | College | Pro |
|---|---|---|---|---|
| basics | yth_innings, yth_runs, yth_count, yth_force | innings_outs, scoring_runs, balls_strikes, force_tag | innings_outs, scoring_runs, balls_strikes, force_tag | innings_outs, scoring_runs, balls_strikes, force_tag |
| defense | yth_backup_first, yth_throw_second, yth_steal_cover, yth_pitcher_home | hs_bunt_d, hs_cut_play, hs_cutoff_right, hs_rundown | col_wheel, col_relay, col_daylight, col_suffocation | pro_of_positioning, pro_no_doubles, pro_infield_in, pro_hold_runner |
| offense | yth_steal, yth_dropped_third, yth_run_through, yth_tag_up | hit_and_run, hs_sac_bunt, squeeze, hs_behind_runner | col_delayed_steal, col_drag_bunt, col_tag_second, col_safety_squeeze | pro_first_to_third, pro_two_out_double, extra_runner, pro_steal_third |
| rules | yth_leave_early, yth_overthrow, yth_pitch_counts, yth_infield_fly | hs_balk, hs_obstruction, hs_two_umps, infield_fly | infield_fly, col_slide, col_double_first, col_clock | shift_rules, pickoff_limit, pro_abs, pro_umps |

Every lesson outside `basics` is listed at one level only, except `infield_fly` (High school and College, same rule and same 90-ft field). The four 90-ft basics are shared by High school, College and Pro and name no level; Youth has its own four on the small field.

## Dropped or reframed from the old file

- count_leverage: dropped. Pitch location and sequencing can't be drawn from above; the count is taught in the basics.
- read_move (stealing second): replaced by one steal per level, each with that level's own timing: yth_steal (go when the pitch reaches the batter), col_delayed_steal, pro_steal_third, and the steal inside pickoff_limit.
- cutoff_relay: split into hs_cutoff_right (single cutoff to third) and col_relay (tandem relay).
- infield_in: now pro_infield_in, written for the late-game decision.
- catcher_role, middle_infield, pitcher_covers, center_field (old positions list): dropped as their own lessons. Their jobs now appear inside plays: the catcher's call in hs_bunt_d and col_relay, the pitcher covering first in pro_hold_runner and home in yth_pitcher_home, center field backing up in yth_steal_cover.
- sac_bunt: now hs_bunt_d (the defense's coverage) and hs_sac_bunt (bunting two runners up toward third).
- first_third: now hs_cut_play (defense); col_suffocation covers the early break.
- of_positioning: now pro_of_positioning.
- dropped_third: now yth_dropped_third (youth catchers drop the most third strikes).
- runners_lane: dropped. College games use a double first base from 2027 (col_double_first replaces it); the pro lane change was not redone.
- umpires_hs and umpires_pro: now hs_two_umps and pro_umps; ball-strike challenges moved to their own text lesson, pro_abs.
- New: everything prefixed yth_, plus hs_rundown, hs_behind_runner, hs_balk, hs_obstruction, col_wheel, col_daylight, col_drag_bunt, col_tag_second, col_safety_squeeze, col_slide, col_double_first, col_clock, pro_no_doubles, pro_hold_runner, pro_first_to_third, pro_two_out_double.

## Text only (no board)

- yth_pitch_counts (youth rules): limits and rest days are numbers, not positions.
- col_clock (college rules): the 20-second clock and its one reset per batter.
- pro_abs (pro rules): ball-strike challenges.

## Unconfirmed, left out of the lessons

- Youth: crew sizes for local games (two-umpire lesson moved to high school), whether the ball is dead on a balk, the regular-season run rule, exactly where an early-leaving runner ends up when the ball is put in play (yth_leave_early teaches only the case where nobody hits the ball).
- High school: whether courtesy runners need state adoption; crew size varies by state (lesson says "many games"); for 2027 schools may use an 18-inch first base instead of the double first base, so no high school double-base lesson.
- College: typical crew size in the top division; how often teams run the wheel or the early break (coaching consensus, no data).
- Pro: 2026 stolen-base totals.

## Naming

The youth level is called "Youth" and its field "a 60-ft youth diamond". No lesson text, note, caption or source label names a youth, school, college or pro organization or league; source URLs are kept as links only.

## Hub play

`hit_and_run` is kept (High school, offense).

## App changes this file relies on (separate commit on the branch)

- `levels`, `tabs` and `levelNotes` read from the content file (build.mjs passes them through; 80-app.js uses them; the checker counts lists at every declared level).
- `"diamond": 60` on a baseball board (10-fields.js `fieldFor`, 20-board.js, 30-draw.js, 50-player.js, board-check.mjs).
- The umpire preset labels are "1B", "2B", "3B", the same as the fielders'. Boards here relabel them U1, U2, U3; changing the preset labels would fix Claude's live answers too.
- levelNotes are in the file but the page does not show them yet.
