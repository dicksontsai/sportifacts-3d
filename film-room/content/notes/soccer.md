# Soccer lessons: notes (December 2026 rework)

## Structure
- **Levels (4):** Youth, High school, College, Pro. Dickson picked "Add a fourth level" on the soccer levels card (2026-12-03). The file carries `"levels"` with these labels; the page and checker need to accept index 3.
- **Youth** means the small-sided game (4v4, 7v7, 9v9; about ages 6 to 12). The 11v11 youth game (13+) is close to high school and pro, so it is not taught separately.
- **Tabs (soccer's own, declared in `"tabs"`):** `basics` How the game works; `shape` Team shape (the picture, including what each position does; replaces formations and roles, which overlap in soccer); `plays` Moves (the point is in the movement); `setpieces` Set pieces (the ball is dead and placed); `rules` Rules and officials.
- **Youth boards** use `"pitch": "7v7"` or `"9v9"` with coordinates on that field (7v7: 36 x 55 m, build-out lines at y 19.25 and 35.75; 9v9: 46 x 69 m). They need the page to draw the small pitch. A suggested patch: `/mnt/project-files/film-room/content-rework/soccer/small-pitch-suggestion.patch` (used only for local contact sheets, not committed).
- Officials are players with `"team": "ref"` (REF, AR1, AR2, R1, R2); the high school sub waits off the field at x -2.5.

## Lessons listed at each level
`*` = listed at more than one level (every sentence and step true at each).

| Tab | Level | Count | Lessons |
|---|---|---|---|
| How the game works | Youth | 3 | youth_match, youth_restarts, youth_fouls |
| How the game works | High school | 4 | match_basics*, offside*, restarts*, fouls_cards* |
| How the game works | College | 4 | match_basics*, offside*, restarts*, fouls_cards* |
| How the game works | Pro | 4 | match_basics*, offside*, restarts*, fouls_cards* |
| Team shape | Youth | 4 | y_shape_7v7, y_shape_9v9, y_spread, y_goal_side |
| Team shape | High school | 3 | hs_positions, hs_sweeper, dm_six* |
| Team shape | College | 4 | dm_six*, c_press_shape, c_midblock, low_block* |
| Team shape | Pro | 4 | low_block*, p_325, rest_defense, p_lanes |
| Moves | Youth | 4 | y_give_go, y_switch, y_playout, y_counter |
| Moves | High school | 4 | hs_long_second, hs_over_top, overlap*, hs_cutback |
| Moves | College | 4 | overlap*, press_trap*, c_switch, c_counter |
| Moves | Pro | 4 | press_trap*, third_man, counter_press, p_through_press |
| Set pieces | Youth | 3 | y_corner, y_throwin, y_free_kick |
| Set pieces | High school | 4 | penalty_kick*, long_throw*, hs_corner_man, hs_wall |
| Set pieces | College | 4 | penalty_kick*, long_throw*, c_short_corner, c_corner_crowd |
| Set pieces | Pro | 4 | penalty_kick*, p_corner_block, p_corner_zonal, p_wall |
| Rules and officials | Youth | 4 | youth_offside, buildout_keeper, youth_heading, youth_playing_time |
| Rules and officials | High school | 4 | hs_dual, hs_subs, hs_clock, keeper_8s* |
| Rules and officials | College | 4 | keeper_8s*, c_clock, c_challenge, officials_diag* |
| Rules and officials | Pro | 4 | keeper_8s*, officials_diag*, var_offside, dogso |

Level-only share of the non-basics lessons: Youth 15/15, High school 10/15, College 8/16, Pro 11/16.

## Dropped, merged or reframed (one line each)
- `support` dropped: became `y_spread` (youth triangles), the only level where it is a lesson on its own.
- `playout` moved to Pro as `p_through_press`; youth gets its own `y_playout` built on the build-out line.
- `counter` moved to College as `c_counter`; youth `y_counter`; pro gets `counter_press` instead.
- `press` renamed `press_trap` (College, Pro); College adds `c_press_shape` for the setup picture.
- `second_balls` moved to High school as `hs_long_second` (direct play is the high school habit).
- `positions_7v7` replaced by `y_shape_7v7`: The national youth body's recommended 7v7 shape is 1-3-2-1, not 2-3-1.
- `winger` dropped: a one-on-one dribble is a body moment the board can't show; replaced by `hs_cutback`.
- `keeper` dropped: the keeper's passing is covered in `p_through_press` and `buildout_keeper`.
- `cb_pair` and `false9` dropped for room (4 per list per level).
- `inverted_fb` merged into `p_325` (the inverted full-back is how 4-3-3 becomes 3-2-5).
- `corners` renamed `p_corner_block`; the "legal block" caption is gone: standing in a path is fine, arms are a foul.
- `compact` replaced by `y_goal_side` (youth) and `c_midblock` (college).
- `buildout_line` split into `buildout_keeper` (retreat and no punts) and `youth_offside` (offside only past the line).
- `advantage` dropped: it is a referee's judgment, not a line or a count.
- `ncaa_clock` became text-only `c_clock` (no stoppage time; ties allowed since 2022).
- `video_challenge` reframed as `c_challenge`: two challenges, shown by the call the board can show (foul inside or outside the box).
- `keeper_8s` now listed at High school, College and Pro: all three moved to 8 seconds and a corner kick (the international body 2025/26, the college rules 2026, the high school rules 2026-27).
- `dogso` reframed to the four positional tests (distance, direction, defenders, control) and inside versus outside the box.
- `var` reframed as `var_offside` (lines at the pass; arms don't count).
- `fouls_cards` reframed around where the foul happened (free kick versus penalty).
- Every lesson that named another level was rewritten for one level.

## Text only (board null)
- Youth, rules: `youth_playing_time` (subs and playing time are who and when, not where).
- High school, rules: `hs_clock`.
- College, rules: `c_clock`.

## Unconfirmed (left out of lesson text)
- 7v7 and 9v9 marking sizes (penalty area, goal area, circle, penalty mark at 10 yd) come from a state appendix; the pitch numbers sent to the app use them.
- 7v7 and 9v9 free-kick and corner distances: standards say the Laws apply unchanged (implies 10 yd); no number given in lessons.
- Heading penalty details differ between the small-sided standards (any header) and the national youth body Rule 305 (deliberate only, moved outside the penalty area). The lesson says some leagues only punish a deliberate header.
- The college rules: which corner the 8-second corner is taken from, whether a successful challenge is kept, and whether the college rules has the 1-yard wall rule (no college wall lesson).
- High school formation frequency (4-4-2 "many teams") and the sweeper come from coaching guidance, not a survey.
- College pressing as a habit is inferred from the college rule-makers' substitution data and points of emphasis.
- High school: when a cautioned player may return (next legal sub opportunity, per a state exam question).

## Hub play
`overlap` is kept (listed at High school and College). If the hub needs a Pro play, `p_325` or `third_man` read well.

## Sources
Research notes with every URL: `/mnt/project-files/film-room/content-rework/soccer/research/`. Generator scripts: `/mnt/project-files/film-room/content-rework/soccer/*.py`.
