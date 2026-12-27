# SWOS 2026/27 — Extended Edition Ideas Hub

James & Damon · 27 December 2026 · Living shared backlog

## How we use this hub

This is the permanent idea register. Add new ideas here with a stable ID, priority, status and acceptance test. Keep technical evidence in DEVELOPMENT-HANDOFF.md. Do not remove deferred ideas; record decisions and blockers. A feature is runtime verified only after DOSBox executes it and evidence is retained. Original game and NEWCARR must never be modified. No direct installer until release gates pass.

Status: IDEA = not implemented; RESEARCH = investigation started; STATIC = binary/code evidence only; PARTIAL = limited game evidence; VERIFIED = stated acceptance test passed. Priorities P0 (safety/foundation), P1 (next development), P2 (expansion), P3 (ambitious research). Priorities below are proposed, not deadlines.

## P0 — Foundation and safety

- QA-01 | PARTIAL | Restore and retain offline DOSBox, screenshot/input controller and repeatable regression suite. Acceptance: clean offline launch plus archived logs and screenshots. Offline launch verified; batch 06 screenshot-state automation completed all four fresh qualification career saves without manual input; full unattended match/rollover tests outstanding.
- QA-02 | PARTIAL | Existing and fresh careers, on-pitch matches, save/reload, season rollover, promotion/relegation. Acceptance: independent save verification and completed fixtures across seasons. Existing career simulated result/save/reload passed; fresh initialisation/save passed. Batch 07: two fresh combined-patch careers loaded, simulated a league match, saved and reloaded with identical fixture screen crops and valid binary entrant tables. Other clubs, full on-pitch match and season rollover outstanding.
- QA-03 | RESEARCH | Preserve original game and NEWCARR; investigate seven reassigned club IDs; reversible patches, versioned backups, Android/DOSBox compatibility. Acceptance: source hashes unchanged, save compatibility tested, release gates passed.
- DATA-01 | RESEARCH | All 92 English clubs and worldwide databases, accurate squads, shirt numbers, nationalities, appearances, positions, evidence-linked individual skills and valuations. Acceptance: complete source audit and in-game spot checks; 1,472 English slots present, not all sourced.

## P1 — Visible improvements and core football accuracy

- VIS-01 | PARTIAL | More pitches: horizontal/vertical stripes, checkerboard, diagonals, circular mowing, worn/muddy, winter and other patterns; target 10–15 if feasible. Acceptance: distinct in-game screenshots, no broken tiles or palette corruption. Batch 01: six tile-pattern candidates built, eight static tests passed. Batch 02: frozen pitch vertical texture actually rendered in DOSBox; exact screenshot tile comparison passed (638 original and 387 modified tile instances in respective runs, zero cross-matches). Batch 03: six pitch-wide patterns across all six layouts (36 DAT candidates, eight tests passed). Checkerboard on pitch3 rendered in DOSBox; all 1,508 exact tile detections match the new map across 11 frames. Batch 04: stronger checker on pitch5 confirmed in 39 DOSBox frames (5,036 exact tiles), match reached minute 18. Strong horizontal and vertical candidates generated. Batch 05: combined checker/blue surroundings rendered on pitch2 through minute 19 (4,751 exact grass detections). Normal-green palette, other patterns and full match remain outstanding.
- VIS-02 | PARTIAL | Stadium variety, not one per club: large modern, traditional English, small lower-league, European, open ground, cup-final venue. Vary stands, crowd colours, advertising and surroundings. Acceptance: two or more visually distinct playable stadiums; investigate safe selection by club or competition. Historical labs recovered and inspected (six shared layouts; name-prefix routing experiment). Batch 04: three separate palette hypotheses across five stadium layouts (15 modified BLKs plus three layout-6 controls); static checks passed, Batch 05: corrected palette hypotheses and built 54 compatible pitch/theme combinations. Blue-white surroundings on pitch2 rendered in DOSBox, 135 exact modified tiles across nine IDs; semantic crowd-only scope and new geometry still unverified.
- VIS-03 | RESEARCH | Finish home kits (72/92 complete at baseline), then away/third kits and visual refinements. Acceptance: source-linked colours and on-pitch checks.
- COMP-01 | PARTIAL | Modern English division labels: Premier League, Championship, League One, League Two; season label 2026/27. Acceptance: correct labels in menus and career without changing valid division membership. Batch 05: modern four English division labels verified in actual SWSEND.EXE career selection screen; six static tests across both executables. Batch 06: combined patch works in four fresh careers; Leicester League One fixture list and competitions screen verified. Batch 07: English League One table heading and Leicester/Arsenal save/reload verified. Playoffs, other tables and true season-year initialization remain outstanding.
- COMP-02 | PARTIAL | Correct Champions League, Europa League, Conference League mapping and qualification; modern names, entrants and subsequent seasons. Acceptance: verify first-season entries for four historical test clubs and at least one rollover; Batch 06: all four first-season cases passed automatically in DOSBox with the combined league-name patch (Leicester none, Arsenal Champions Cup, Bournemouth UEFA Cup, Brighton Cup Winners' Cup); saves independently verified. Batch 07: Arsenal Champions Cup entry retained after league fixture and save/reload; Leicester still has no European entry. Modern competition names/formats, official allocation, actual European fixtures, Bournemouth/Brighton reload and subsequent seasons remain outstanding.
- PLAYER-01 | STATIC | Goalkeeper ability/value encoding, high skill bits, accurate individual outfield skills, positions and valuations. Acceptance: controlled single-variable tests and measured gameplay; zero ordinary keeper baseline integrated, actual ability mechanism unverified.
- PLAYER-02 | IDEA | Green tick/red cross substitution suitability, secondary positions, fatigue/injury impact. Acceptance: controlled position/skill/value comparison on substitution screen.

## P2 — Extended options and career depth

- MENU-01 | IDEA | In-game Extended Options menu accessible from career; return to game safely. Acceptance: working menu entry and exit without corrupting a disposable save. Investigate executable menu hooks; no promise of feasibility.
- MENU-02 | IDEA | Sandbox bank balance add/deduct funds, transfer budget, owner investment; optional unlimited finances. Acceptance: bounded edits, save/reload consistency, reversibility.
- MENU-03 | IDEA | In-game player editor: name, position, secondary position, nationality, appearance, shirt number, individual skills, goalkeeper abilities, valuation. Acceptance: edits persist and remain in legal binary ranges; keeper mechanism must be understood.
- MENU-04 | IDEA | Kit editor and stadium/pitch chooser, difficulty and career rule settings. Acceptance: selected settings take effect without breaking game files.
- TRANS-01 | IDEA | AI clubs buy and sell independently, optional transfer windows, negotiations, counteroffers, transfers between clubs, player exchanges. Acceptance: valid player ownership, squad sizes and financial accounting after simulated transfers.
- TRANS-02 | IDEA | Loans, free agents, transfer requests, contracts and expiry, scouting. Acceptance: reversible state changes and no duplicate players.
- CAREER-01 | IDEA | Realistic club finances: sponsorship, wages, gate receipts, prizes, player fines, financial penalties, investment and financial difficulties. Acceptance: bounded accounting and persistence over seasons.
- CAREER-02 | IDEA | Player and board events: missed training, morale, selection disputes, transfer requests, injuries, suspensions, takeover, manager awards; use existing memo/news screens if possible. Acceptance: optional events with documented causes and effects.
- COMP-03 | IDEA | FA Cup, League Cup, Community Shield, promotion/relegation, playoffs, international tournaments and modern European tournament formats. Acceptance: correct entrants, fixtures and progression; modern formats may need engine redesign.

## P3 — Ambitious extended simulation

- WORLD-01 | IDEA | Youth academy, generated players, retirement, age-based growth/decline and training focus. Acceptance: stable multi-season player pool, no duplicates or invalid records.
- WORLD-02 | IDEA | Dynamic market valuations based on performance and age; player form and morale. Acceptance: bounded, reproducible changes with optional rules.
- WORLD-03 | IDEA | Stadium upgrades and matchday income; weather, night matches, floodlights, crowd sizes and home advantage. Acceptance: graphics and financial behaviour independently verified.
- WORLD-04 | IDEA | Trophy cabinet, manager records, historical league tables, goalscorers and club legends. Acceptance: persistent historical records within safe storage limits.
- WORLD-05 | IDEA | Tactical depth: captain, set-piece specialists, secondary positions and further tactical options. Acceptance: observable in-game behaviour.
- MODE-01 | IDEA | Classic, Realistic and Sandbox modes; optional features, preserve original fast SWOS gameplay. Acceptance: classic baseline unaffected; extended features independently switchable if feasible.

## Next development order

1. VIS-01 and VIS-02: recover stadium labs, expand beyond the verified frozen-pitch texture to normal grass, stronger patterns and stadium graphics.
2. COMP-01: verify safe division and season label edits.
3. QA-02 and COMP-02: actual match completion, fresh save/reload, other European test clubs and rollover.
4. PLAYER-01 and PLAYER-02: controlled goalkeeper, skill-bit and substitution trials.
5. MENU-01 and MENU-02: investigate menu entry and safe finance editing on disposable saves.
6. Expand other ideas only after prerequisite binary and runtime safety tests.

## Decisions and constraints

- Stadium variety is preferred over a requirement for 92 unique grounds.
- Keep original SWOS gameplay and allow optional expanded features where technically feasible.
- No feature is promised until engine limits are understood.
- Never publish proprietary game files or personal saves in the source repository.
- No new gameplay or executable modifications were performed when this hub was created.
