# Football lessons: notes (December 2026 rework)

52 lessons. Levels: 0 High school, 1 College, 2 Pro. Tabs: basics (How the game works), formations (Formations and positions), offense, defense, rules (Rules and officials). Each tab shows 4 lessons at each level.

Basics: four lessons shared by all three levels (no `levels` field). They name no level and give no number that differs by level. Outside basics, every lesson is listed at one level only, and no lesson compares levels. Where a rule differs (linemen downfield, grounding, low blocks, officials, kickoffs), each level has its own lesson.

Research digest: `/mnt/project-files/film-room/content-rework/digests/digest-football.md`. Rule sources are cited per lesson: state-association and officials' pages for high school, rule-by-rule pages and the 2026 changes for college, and the video rulebook and glossary pages for pro.

## App changes this file needs (asked of the Film Room thread)

1. **Hash marks per level.** `drawFootball` always draws the pro hashes (x about 23.6 and 29.8). They should follow the viewer's level when a board has no override: high school 17.78 / 35.56 (53 ft 4 in from each sideline), college 20.0 / 33.33 (60 ft), pro 23.58 / 29.75 (70 ft 9 in). The FIELDS `coords` hint should say so too. No board puts the ball on a hash, so nothing moves when this lands.
2. **Hub play.** `HUB_PLAY.football` is `"rpo"`, an id that no longer exists. Use `p_boot` (Pro offense: naked bootleg off outside zone). For a play that every level can see, `c_zone_read` (College) and `hs_triple_option` (High school) are the closest.
3. **Kickoff boards.** `c_kickoff` (view -8 to 47) and `p_kickoff` (view -29 to 46) fit inside `yLim` but draw as a tall, narrow picture with small dots. A landscape view, or a slightly larger dot size for views more than 40 yards tall, would help. Both boards use `ltg: 0` to hide the yellow line and have no presets: the kicking team is team a, the receiving team team b.

## Lessons at each level

(* = shared by all levels)

| List | High school | College | Pro |
|---|---|---|---|
| basics | Four downs to gain 10 yards (`downs`*)<br>How teams score: 6, 3, 2 and 1 (`scoring`*)<br>Seven on the line: who may catch a pass (`line_up`*)<br>One play, from the snap to the whistle (`one_play`*) | same four | same four |
| formations | Flexbone: four backs who can all carry it (`hs_flexbone`)<br>Wing-T: three backs that all look the same (`hs_wing_t`)<br>Number 77 on the end: still can't catch it (`hs_numbers`)<br>Leave the line in motion: be 5 yards deep (`hs_motion`) | Spread: four wide to empty the box (`c_spread`)<br>The 4-2-5: built to face the spread (`c_425`)<br>Punt formation: who may go out for a pass (`c_punt_numbers`)<br>Kickoff: from the 35, fair catch to the 25 (`c_kickoff`) | Personnel: what '12' means (`p_personnel`)<br>A tackle who reports can catch a pass (`p_report`)<br>Motion: one player, never toward the line (`p_motion`)<br>The kickoff: cover team waits at the 40 (`p_kickoff`) |
| offense | Triple option: two reads, three runners (`hs_triple_option`)<br>Buck sweep: both guards pull to the wing (`hs_buck_sweep`)<br>Jet sweep: the handoff at full speed (`hs_jet_sweep`)<br>Slant-flat: two routes, one defender to read (`hs_slant_flat`) | Zone read: block ten, read the eleventh (`c_zone_read`)<br>RPO: run or throw, decided after the snap (`c_rpo`)<br>Mesh: two crossing routes that rub (`c_mesh`)<br>Counter: fake one way, pull two blockers (`c_counter`) | Bootleg: fake the run, roll the other way (`p_boot`)<br>Y-cross: the tight end runs across the field (`p_y_cross`)<br>Screen: let the rush in, then throw over it (`p_screen`)<br>Late in the half: get out of bounds (`p_sideline`) |
| defense | Cover 3: three deep, four underneath (`hs_cover3`)<br>Stopping the option: one man for each runner (`hs_option_rules`)<br>3-3 stack: a linebacker behind each lineman (`hs_33_stack`)<br>Man-free: one safety deep, everyone else a man (`hs_man_free`) | Tite front: close the middle (`c_tite`)<br>Quarters: four deep, safeties read the slots (`c_quarters`)<br>Scrape exchange: trading jobs against the read (`c_scrape`)<br>Fire zone: five rush, six drop (`c_fire_zone`) | Match Cover 3: zone that turns into man (`p_match3`)<br>Simulated pressure: a blitz look, four rush (`p_sim`)<br>Disguise: two deep before, one deep after (`p_rotate`)<br>Bracket: two defenders on the best receiver (`p_bracket`) |
| rules | On a pass, linemen stop 2 yards downfield (`hs_ineligible`)<br>Grounding: get outside the zone first (`hs_grounding`)<br>Low blocks happen only in the box (`hs_fbz`)<br>Five officials: where each one stands (`hs_crew5`) | On a pass, linemen stop 3 yards downfield (`c_ineligible`)<br>Grounding: the tackle box sets the line (`c_grounding`)<br>Low blocks: only inside the box, from the front (`c_bbw`)<br>Receivers: hands off once they're even (`c_contact`) | Five yards to jam, then hands off (`p_illegal_contact`)<br>On a pass, linemen stop 1 yard downfield (`p_ineligible`)<br>Grounding: out of the pocket, past the line (`p_grounding`)<br>Seven officials: who watches what (`p_crew7`) |

## Dropped or reframed from the old file

The old file had four tabs (read, roles, strategy, rules) and no levels. The new tabs are basics, formations, offense, defense and rules, each split by level.

- `downs`, `scoring`, `one_play`: kept as shared basics, rewritten with boards. `punt` (fourth down: punt, kick or go for it) was folded into `downs`, which now lists the three fourth-down choices. Kicking is taught where its rules differ (`c_punt_numbers`, `c_kickoff`, `p_kickoff`). `line_up` is new.
- Read tab: `motion` became `hs_motion` and `p_motion` (the rules differ). `play_action` now runs through `p_boot`, `p_report` and the ineligible-downfield lessons. `pulling_guard` became `hs_buck_sweep` and `c_counter`. `read_option` became `c_zone_read`, with `c_scrape` as the defensive answer. `shell` became `p_rotate`. `sim_pressure` became `p_sim`.
- Roles tab dropped as a tab. Position content now sits in the lessons that use it: `tackle` in `p_report`, `safeties_corners` in `c_quarters` and `p_bracket`, `linebackers` in `c_scrape` and `hs_33_stack`, `qb_presnap` in `p_motion` and `p_rotate`, `nickel` in `c_425`, `rb_protect` in `p_screen` and `p_sim`.
- Strategy tab: `zone` (inside zone) became `c_zone_read`, with `c_tite` showing the front built to stop it. Outside zone appears in `p_boot`. `cover2` was dropped for room: two-deep shells appear in `c_quarters` and `p_rotate`. `cover3` became `hs_cover3` and `p_match3`. `rpo` became `c_rpo`, so the id changed (see the hub play below). `boot` became `p_boot`.
- Rules tab: `refs` and `refs_hs` became `p_crew7` and `hs_crew5`. `refs_college` (eight officials with a center judge) was dropped. College's fourth rules lesson is `c_contact` instead, and the eight-person crew was not re-checked. `catch` was dropped: a catch depends on control and feet, which a top-down board can't show. `pi` was dropped as its own lesson: interference is a judgment of contact, not a place. Its enforcement (spot foul, 15-yard cap in college, the 1-yard line in pro) is given in the text of `c_contact` and `p_illegal_contact`, whose boards show where contact is allowed. `holding` (offensive holding) was dropped: hand placement can't be shown from above.

## Text only

None. Every lesson has a top-down board.

## Hub play

`p_boot` (Pro offense). See app change 2.

## Unconfirmed (kept out of the lesson text)

- High school: kickoff alignment, touchback spot and fair-catch rules (no high school kickoff lesson was written). The yardage for an ineligible player downfield (the text gives none). Overtime formats, which vary by state (left out).
- College: the exact wording of the 2026 scrimmage-kick numbering change. The text says the snapper and the two linemen on each side of him are ineligible by position, from the 2026 changes summary, not the rulebook text. Whether a lineman who makes contact within a yard of the line and drives a defender is excused from the 3-yard limit (the board avoids it: the flagged guard makes no contact).
- Pro: whether defensive holding carries an automatic first down (fairly confident; the text gives no yardage). Whether illegal-contact restrictions end when the quarterback leaves the pocket (the text says the rule applies while he is in the pocket with the ball). The detail that at least five setup-zone players stand on the 35 (secondary sources only; the text says only "at least nine in the setup zone"). Whether the 2026 rules let a team declare an onside kick at any time (left out). The grounding rule's "any part of his body or the ball outside the pocket" comes from a news report of the current rulebook wording, not from the rulebook text itself. The referee's start on the quarterback's throwing-arm side comes from general officiating practice, not a cited page.
- Coaching numbers (overhang depth in the 4-2-5, Y-cross depth, mesh depth) are typical values from coaching sources, not rules.
