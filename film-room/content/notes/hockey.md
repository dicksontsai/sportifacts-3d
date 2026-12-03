# Hockey lessons: notes

Rework of December 2026. 48 lessons. Every list shows 4 lessons at every level.
Of the 16 lessons a regular viewer sees at a level (everything except "How the game works"), 15 are youth-only, 11 are college-only and 11 are pro-only.

## Lists (needs an app change)

Hockey uses its own lists instead of formations, plays, roles and rules. They are in the file as a top-level `lists` array, in display order:

- `basics`: How the game works
- `systems`: Systems. The team shape: forechecks, the neutral zone, your own end. This replaces both "formations" and "positions", because in hockey a position's job is its spot in the system.
- `special_teams`: Power plays and penalty kills. 5-on-4, 6-on-5, delayed penalties, 3-on-3 overtime.
- `plays`: Plays. Breakouts, rushes, entries, start to finish.
- `rules`: Rules. The lines and zones calls depend on, and where officials stand.

The page needs to read a sport's `lists` when present. Asked of "Build the next Film Room".

## Levels

The level labels are right for hockey, except that the pro level must be labelled "Pro" without the league name (project naming rule). The youth lessons follow the national youth body, mostly 10U to 14U, with one 8U lesson. Youth really differs: no body checking before 14U, immediate offside, no-touch icing, no shorthanded icing at 14U and under, minors scaled to period length, a two-official system, and cross-ice games at 8U. College differs from pro hockey in rules more than in tactics, so its lessons lean on those rules: the new men's Division I trapezoid, over the glass is not a penalty, video review of every major, 3-on-3 then a tie, a linesperson at the center faceoff, and delayed offside shots.

### Youth (level 0)

| List | Lessons |
|---|---|
| How the game works | Two blue lines split the rink into three zones (`zones`, shared)<br>Lines change on the fly, every minute or less (`shifts`, shared)<br>Shorter games, shorter penalties (`y_penalties`)<br>8U: three small games on one rink (`y_cross_ice`) |
| Systems | Spread out: three lanes beat the beehive (`y_lanes`)<br>In your own end, every skater has a spot (`y_dzone`)<br>Angling: steer the puck carrier to the boards (`y_angling`)<br>Forecheck: the first one in takes half the ice (`y_forecheck`) |
| Power plays and penalty kills | Penalty kill: a box that guards the slot (`y_pk_box`)<br>Shorthanded? You still can’t ice it (`y_pk_no_icing`)<br>Power play: one pass across beats the box (`y_pp_cross`)<br>Delayed penalty: the goalie races to the bench (`delayed_pen`, shared) |
| Plays | Breakout: up the wall, then out (`y_breakout_wall`)<br>Two-on-one: make the defender choose (`y_2on1`)<br>The cycle: work the puck low along the boards (`y_cycle`)<br>Regroup: go back to go forward (`y_regroup`) |
| Rules | Offside: whistled the moment you’re early (`y_offside`)<br>Icing: the whistle blows at the goal line (`y_icing`)<br>Two officials: one deep, one on the blue line (`y_officials`)<br>Body checking starts at 14U, not before (`y_checking`) |

### College (level 1)

| List | Lessons |
|---|---|
| How the game works | Two blue lines split the rink into three zones (`zones`, shared)<br>Lines change on the fly, every minute or less (`shifts`, shared)<br>Power play: five skaters against four (`pp_basics`, shared)<br>Most goals come from screens, tips and rebounds (`goals`, shared) |
| Systems | 1-2-2: one forechecker, four waiting (`f122`, shared)<br>The 2-1-2 forecheck: two hunters in deep (`forecheck_212`, shared)<br>1-3-1 trap: clog the middle and wait (`c_trap131`)<br>1-1-3: three across your own blue line (`c_113`) |
| Power plays and penalty kills | Delayed penalty: the goalie races to the bench (`delayed_pen`, shared)<br>The 1-3-1 power play: one-timers from the flank (`pp_131`, shared)<br>Overtime: five minutes of 3-on-3, then a tie (`c_ot`)<br>A five-minute major: the box can’t relax (`c_major5`) |
| Plays | The breakout: D-to-D and up the weak side (`breakout`, shared)<br>Dump and chase: chip it where goalies can’t go (`c_dump_chase`)<br>Three-on-two: drive the middle, hit the trailer (`c_3on2`)<br>The pinch: a defenseman gambles to keep it in (`c_pinch`) |
| Rules | The trapezoid: where the goalie may play it (`c_trapezoid`)<br>Over the glass: no penalty, but no change (`c_over_glass`)<br>Delayed offside: shoot now and it won’t count (`c_delayed_offside`)<br>Four officials: lead, trail and two linespersons (`c_officials`) |

### Pro (level 2)

| List | Lessons |
|---|---|
| How the game works | Two blue lines split the rink into three zones (`zones`, shared)<br>Lines change on the fly, every minute or less (`shifts`, shared)<br>Power play: five skaters against four (`pp_basics`, shared)<br>Most goals come from screens, tips and rebounds (`goals`, shared) |
| Systems | 1-2-2: one forechecker, four waiting (`f122`, shared)<br>The 2-1-2 forecheck: two hunters in deep (`forecheck_212`, shared)<br>Own end: man coverage up high, zones down low (`n_hybrid`)<br>Last change: the home coach picks the matchup (`n_line_match`) |
| Power plays and penalty kills | Delayed penalty: the goalie races to the bench (`delayed_pen`, shared)<br>The 1-3-1 power play: one-timers from the flank (`pp_131`, shared)<br>Six on five: the open man is at the back post (`n_6on5`)<br>3-on-3 overtime: circle back and keep the puck (`n_ot_regroup`) |
| Plays | The breakout: D-to-D and up the weak side (`breakout`, shared)<br>Carry it in: why teams want the puck at the line (`n_carry_in`)<br>The stretch pass: a forward leaves early (`n_stretch`)<br>Backcheck: turn a 3-on-2 into a 3-on-3 (`n_backcheck`) |
| Rules | Hybrid icing: a race to the faceoff dots (`n_hybrid_icing`)<br>Offside: the skate, the line, the challenge (`n_offside_challenge`)<br>Over the glass from your own end: two minutes (`n_over_glass`)<br>Hand passes: legal only in your own end (`n_hand_pass`) |


## What changed from the old lessons, and why

- Lists "read", "roles" and "strategy" are gone. Every lesson now sits in one of the five lists above.
- `dump_chase` became `c_dump_chase` (college plays), tied to the new college trapezoid.
- `gap_control` was dropped. Its idea lives on in `n_carry_in` (defenders backing off) and `y_regroup`.
- `pull_goalie` became `n_6on5` (pro special teams), now about the back post.
- `line_matching` became `n_line_match` (pro systems), about icing and the last change.
- `cycle` became `y_cycle` (youth plays).
- `center` was dropped. A center's job shows up in `y_dzone` and `n_hybrid`.
- `defensemen` became `c_pinch` (college plays).
- `wingers` became `y_breakout_wall` (youth plays). Its caption no longer says "hit", because there's no checking below 14U.
- `goalie` was dropped. Angles and rebound control are body and positioning moves, and the board can't show them well.
- `breakout`, `forecheck_212` and `pp_131` were kept, shared by college and pro. Their text no longer names a level.
- `pk_box` became `y_pk_box` (youth). It now clears to center instead of icing it.
- `offside` was split into three level lessons: `y_offside` (immediate), `c_delayed_offside` (a shot while the arm is up), and `n_offside_challenge` (the plane and the challenge).
- `icing` was split into `y_icing` (no-touch, two officials) and `n_hybrid_icing` (the race to the dots).
- `penalties` (hooking, tripping, interference) was dropped. Those calls depend on stick and body contact, not on where anyone is.
- `checking_age` became `y_checking`, text only.
- `coach_challenge` was folded into `n_offside_challenge`.
- `overtime_college` became `c_ot` (special teams).
- `zones`, `shifts`, `pp_basics` and `goals` lost their level comparisons. "Goals" lost the 90% save figure.

## Text-only lessons

- `y_checking` (youth rules). The point is a body-contact rule and an age, so a top-down picture adds nothing. Angling, the positional part of it, is drawn in `y_angling`.

## Hub play

`pp_131` is unchanged and stays the hub play.

## Unconfirmed (left out of the lessons or written around)

- The pro rule number for the home team's last change (from memory, Rule 82). The lesson states the practice without a rule number.
- The pro "five feet from the bench" too-many-men distance. The lesson says "right at the bench".
- Typical goalie-pull times, and whether man-to-man defense is a rising pro trend. Sources disagree, so the lessons say neither.
- The year the college rules adopted hybrid icing, and how many college rinks are wider than 85 ft. Not used.
- The exact college trapezoid shape, beyond "6 ft outside each post, 28 ft at the end boards". The board shows the area as a shaded rectangle, because the rink drawing has no trapezoid lines (asked of the main thread).
- The college rules rule 86.4 (a goal on a delayed-offside shot does not count) was read from the rulebook by research. It is worth a second look before publishing.
- The national youth body: exact faceoff location after an immediate offside. The lesson says "a dot just outside the zone".
- The national youth body: whether icing is waved off when the goalie leaves the crease. The high school rules comparison says it is not; the primary rule text could not be read.
- the Canadian youth body: exact checking levels ("U15 in most competitive leagues"), and its fighting and icing text.
- The 1-1-3 and 1-3-1 descriptions come from a coaching explainer, not a governing body.

## Naming

No lesson, title or source name says the pro league's name. Some source URLs point to the pro league's own site, because its rulebook is the primary source; the page should show only the source's display name.
