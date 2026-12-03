# Volleyball lessons: notes for the rework

## What changed and why

- **Four levels instead of three:** Youth club, High school, College, International. Each one really differs.
  - Youth club: lower nets by age, front-row setters (4-2) or two setters (6-2), five-passer receive, points decided by serves, tips and free balls, teams referee each other.
  - High school: one setter or two, up to 18 subs, strict net rule, 5-second serve with a re-serve.
  - College: two liberos, 15 subs, slides and back-row attacks, video challenge.
  - International: since 2025 only the receiving team must be in rotation order; the libero never serves; 6 subs; two challenges a set.
- The JSON carries a top-level `levels` array with those four names and four `levelNotes`. **The app needs** `SPORTS.volleyball.levels` set to the four names, and `dev/board-check.mjs` must accept level index 3 and count four levels for volleyball (two lines: the `lv < 3` loop in `checkAll` and the `[0, 1, 2]` list in `checkTopicText`). With those two lines changed in a scratch copy, `node film-room/test/content.test.js` shows no volleyball errors or warnings. Without them, every lesson listed at International fails the level check.
- **Tabs:** `basics` (How the game works), `receive` (Serve and receive), `attack` (Attack), `defense` (Defense), `rules` (Rules). There is no positions tab: the five jobs are one basics lesson (`b_positions`), and each job shows up where it acts. Tests for the tabs: receive = the picture at the moment of the serve (who stands where, where the server aims); attack = what the team with the ball does after the pass; defense = block and dig shapes, and calls like "Free!" and "Down!"; rules = lines, counts and officials.
- **Board use:** every board is a top-down moment about where people stand and move. No lesson is about hand or body contact. The old net-touch lesson is gone; the net rule now sits inside the high school officials lesson, shown by who watches the net from where.
- **No comparisons between levels inside a lesson.** Shared lessons (all levels or several) were checked sentence by sentence to be true at each level they are listed at.
- **College** lessons follow the college rules women's rules where men's and women's rules differ, since that is most college volleyball on TV. No sentence is false for the men's game except where a lesson says "women's" or "Division I women's".

## Lessons at each level

### Youth club

- **basics**: Pass, set, spike: the three touches (`b_three_touches`, shared); Every rally is a point, first to 25 wins (`b_scoring`, shared); Why players rotate around the court (`b_rotation`, shared); Who's who: setter, hitters, middles, libero (`b_positions`, shared)
- **receive**: Five passers in a W cover the whole court (`yc_w_receive`); 4-2: the setter sets from the front row (`yc_42`); Short serves beat a team that sits deep (`yc_short_serve`); 6-2: the back-row setter runs to the net (`yc_62`)
- **attack**: Pass, then a high ball to the left side (`yc_high_outside`); "Free!": step back and attack an easy ball (`yc_free_ball`); Bad pass: set it high to the outside (`yc_out_of_system`); Cover the hitter: a ring ready for the block (`yc_coverage`)
- **defense**: Middle-up defense: one player guards the tips (`yc_middle_up`); "Down!": defenders step in for a weak swing (`yc_down_ball`); After the serve, switch to your spot (`yc_switch`)
- **rules**: Stand in rotation order when the serve is hit (`ru_overlap`, shared); Back-row hitters take off behind the 3 m line (`ru_backrow`, shared); Teams referee each other in club volleyball (`yc_officials`); Lower nets for younger players (`yc_net`)

### High school

- **basics**: Pass, set, spike: the three touches (`b_three_touches`, shared); Every rally is a point, first to 25 wins (`b_scoring`, shared); Why players rotate around the court (`b_rotation`, shared); Who's who: setter, hitters, middles, libero (`b_positions`, shared)
- **receive**: The libero and two outsides take every serve (`hs_three_passers`); Setter in front: a long run along the net (`hs_s4`); Serving the seam between two passers (`hs_serve_seam`)
- **attack**: The quick set freezes the middle blocker (`hs_quick`); Dig, then sprint: the setter after defense (`hs_transition`); The tip: a soft shot over the block (`hs_tip`)
- **defense**: Perimeter defense: diggers around the block (`hs_perimeter`); The middle slides out to close the block (`hs_double_block`); Commit block: the middle jumps with the quick (`hs_commit`)
- **rules**: Stand in rotation order when the serve is hit (`ru_overlap`, shared); Back-row hitters take off behind the 3 m line (`ru_backrow`, shared); The libero: free swaps and one serving turn (`ru_libero`, shared); Two referees, line judges and a libero tracker (`hs_officials`)

### College

- **basics**: Pass, set, spike: the three touches (`b_three_touches`, shared); Every rally is a point, first to 25 wins (`b_scoring`, shared); Why players rotate around the court (`b_rotation`, shared); Who's who: setter, hitters, middles, libero (`b_positions`, shared)
- **receive**: Serve the outside hitter, not the libero (`col_serve_hitter`); Let the opposite pass so an outside can hit (`col_opp_passes`); A serving specialist takes the middle's turn (`col_serving_sub`)
- **attack**: The slide: the middle runs behind the setter (`s_slide`); The pipe: a spike from the back row (`col_pipe`); A perfect pass lets the setter run anything (`col_in_system`)
- **defense**: Watch the middle blocker read the setter (`col_read_block`); Rotation defense: the right back moves up (`col_rotation_def`); Libero in left back: digs cross, frees the pipe (`col_libero_5`); Swing blocking: run along the net, then jump (`col_swing_block`)
- **rules**: Stand in rotation order when the serve is hit (`ru_overlap`, shared); Back-row hitters take off behind the 3 m line (`ru_backrow`, shared); The libero: free swaps and one serving turn (`ru_libero`, shared); Coaches challenge a call on video (`col_challenge`)

### International

- **basics**: Pass, set, spike: the three touches (`b_three_touches`, shared); Every rally is a point, first to 25 wins (`b_scoring`, shared); Why players rotate around the court (`b_rotation`, shared); Who's who: setter, hitters, middles, libero (`b_positions`, shared)
- **receive**: Jump serves push three passers back (`intl_deep_receive`); A short float serve takes away the quick (`intl_short_float`); Serve into the setter's running lane (`intl_serve_lane`)
- **attack**: First-tempo middle: the quick beats the block (`intl_quick`); Out of system? Set the opposite (`intl_opposite`); Tandem: a second hitter right behind the quick (`s_tandem`)
- **defense**: Bunch block: three in the middle, then a triple (`intl_bunch`); Deep defense against the hardest spikes (`intl_deep_def`); The serving team starts in its defense spots (`intl_serve_def`)
- **rules**: Back-row hitters take off behind the 3 m line (`ru_backrow`, shared); Only the receiving team must be in order (`intl_overlap`); The libero never serves and can't set high (`intl_libero`); Four line judges and two challenges a set (`intl_officials`)

## Dropped or reworked from the old file

- `r_perfect_pass` became `col_in_system` (College only). `r_read_block` became `col_read_block`. `r_serve_hitter` became `col_serve_hitter`. `r_out_of_system` became `yc_out_of_system`. `r_pipe` became `col_pipe`. `s_quick` became `hs_quick`. `s_perimeter` became `hs_perimeter`. `ro_middle` became `hs_double_block`. Their boards are reused; their texts were rewritten for one level.
- `s_slide` and `s_tandem` keep their ids, now College only and International only.
- `b_libero` folded into `b_positions` (its text compared levels on libero serving).
- `ro_setter`, `ro_outside`, `ro_opposite`: dropped with the positions tab; their points live in `b_positions`, `hs_transition`, `intl_opposite` and `col_serve_hitter`.
- `s_51_62`: split into `yc_42` and `yc_62` (the systems youth teams actually move through) and `hs_s4` (what a one-setter team gives up).
- `s_serve_pressure`: replaced by `intl_deep_receive` and `intl_short_float`, which use published serve and side-out numbers.
- `ru_net`: dropped (net touches are body contact). `ru_libero_backrow`: split into `ru_backrow` (all levels) and the libero lessons `ru_libero` (High school, College) and `intl_libero` (International, reuses its board). `ru_officials`: replaced by one officials lesson per level (`yc_officials`, `hs_officials`, `col_challenge`, `intl_officials`).

## Text only

- `yc_net` (Youth club rules): net heights by age group. Heights are not a top-down idea.

## Hub play

`s_slide` (College). If the hub should show a level-free play, `b_three_touches` is the best-looking all-levels board.

## Unconfirmed (left out of the lessons)

- High school: the number of line judges and timeouts per set (the high school book is paywalled). The lesson says "line judges" without a number.
- Whether the international body 2025 and 2026 test rules (receivers judged at the toss or the whistle, double contact on the set allowed) became permanent. Only the rulebook rule is taught, plus "in 2026 test events" wording in `intl_overlap`.
- Current serve-type shares in US youth, high school and college play: no published numbers found, so no lesson gives one.
- Tactics that rest on coaching consensus rather than a number: middle-up defense at youth level, high school perimeter as the default, college serving specialists, the serve into the setter's lane.

## Sources

Every lesson that states a rule or a number lists 1 to 3 sources. Display names are the governing body or a plain description ("Study: ...", "Coaching article: ..."). Some source URLs contain the domain of a coaching website; there is no way to link those without it.

## How the file is made

A generator writes this JSON from lessons keyed by level letter, so a level can be dropped or merged by changing one list. It lives in the project files under `film-room/content-rework/volleyball/` (run `node gen.mjs out.json`, or `LEVELS=H,C,I node gen.mjs out.json` for three levels). It also checks every serve-receive lineup against the overlap rule.
