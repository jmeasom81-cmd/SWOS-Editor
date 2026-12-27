# SWOS Studio - development handover

This is the permanent starting point for future development chats, particularly after older chats are deleted. Read this file, then inspect GitHub main and the actual Vercel production commit. Do not assume that earlier chat updates match the live deployment.

## Project links
- Source: https://github.com/jmeasom81-cmd/SWOS-Editor
- Live app: https://swos-editor.vercel.app
- 2026/27 Excel: https://swos-editor.vercel.app/downloads/SWOS_Master_2026-27.xlsx
- Squad and source audit: https://swos-editor.vercel.app/source-audit-2026-27.html
- Research worklist: https://swos-editor.vercel.app/research-queue.html
- Development progress: https://swos-editor.vercel.app/development-status.html (once deployed)

## User priorities
Make a stable browser-based SWOS/SWAS editor and a trustworthy 2026/27 English football update. Exactly 92 clubs across Premier League (20), Championship (24), League One (24), League Two (24); 16 players per club = 1,472 SWOS player slots. Essential player research: shirt number, position, nationality, valuation; plus correct club colours and eventually appropriate SWOS skills. Missing/unknown data must stand out. Maintain filterable Excel/CSV outputs. Do NOT spend time on ages or assists just to fill an arbitrary template. Never include the same club in two divisions.

## Build architecture
- GitHub main source index.html must NOT be replaced by generated dist/index.html.
- The ordered Node build/tests are in scripts/build-production.mjs. Vercel and GitHub Actions both invoke it and publish the generated dist folder.
- Versioned master research baseline: data/master-2026-27.json. scripts/build-master-tracker.mjs combines it with the researched team packs embedded in index.html.
- Kit research: data/kit-research-2026-27.json. A sourced jersey is NOT necessarily a fully sourced kit; shorts/socks need evidence.
- Squad and evidence audit: scripts/build-source-audit.mjs; the dedicated read-only research worklist: scripts/build-research-queue.mjs.
- Gameplay-model candidate: scripts/build-gameplay-rebuild.mjs. Skills remain *provisional gameplay profiles*, not verified scouting.
- Copy-only Magic DOSBox trial pack and independent checksum checker: scripts/build-test-pack.mjs. Direct installation is LOCKED.
- Permanent auto-generated progress dashboard: scripts/build-development-status.mjs and development-status-template.html. Regression test: scripts/test-development-status.mjs. Its counts come from the generated source audit (no hard-coded gap totals).

## Safety requirements
1. Preserve the existing SWOS player and career editors and all original game files. A generated candidate is a copy only, never an overwrite of source data.
2. A missing published market valuation stays null/unknown, never numeric zero. In-game placeholder values must be separately marked provisional.
3. An individual source URL does not by itself prove permanent 2026/27 squad membership. Distinguish official club source, independent season roster and match-sheet evidence, and keep discrepancies for manual review.
4. Do not silently change conflicting squad numbers, duplicate names or unconfirmed transfers.
5. Maintain exact division and club counts and the 16-player SWOS format.
6. Real Magic DOSBox testing and six in-game QA steps are required before any consideration of unlocking direct installation.
7. Production Vercel may lag GitHub main when quota or build failures occur; only claim deployment when the matching commit is READY.
8. Update checks/test assertions when a genuinely sourced change alters known counts; never weaken safety assertions merely to force a green build.

## Visitor analytics (pending Vercel dashboard activation)
- The production pipeline now injects Vercel's cookie-free Web Analytics script into every generated HTML page and tests that it is present once.
- Enable the standard **Web Analytics** feature in Vercel's SWOS project dashboard, then redeploy after enabling. This requires project-owner action; the available connector cannot toggle the project-level Analytics service.
- See WEB-ANALYTICS-SETUP.md for exact activation and verification instructions. Do not claim recorded visitors until the Vercel analytics API returns real counts.
- Historical visitors from before activation are not recoverable.

## November 2026 club dossiers
- Generated read-only `club-dossier.html` uses `dist/data/source-audit-2026-27.json` as its sole data source and displays all 92 clubs / 16 player slots each, per-player evidence, prioritised actions, kit evidence, CSV export, and a print/PDF layout. The page is linked from the editor, progress dashboard, and research worklist.
- This is not evidence that football research is fully current; linked sources still require review. No editor binary, career save, installation, or original TEAM data was changed.
- The dossier is built and regression tested during the ordinary production build, before Web Analytics injection.

## November 2026 real-game QA workspace
- Published `/game-qa.html` accepts the existing test ZIP or manifest, checks both ZIP TEAM hashes, verifies the chosen duplicate-game TEAM file by SHA-256 and binary league counts, and stores six user-observed Magic DOSBox checks locally per candidate SHA. It exports a report and never uploads any game file or unlocks installation.
- ZIP identity checks **do not** establish that the game runs, that a career can be saved, or that roster research is accurate. Only actual game observation can answer those questions. All manual checks remain unverified until performed by the user.
- Production build includes `scripts/test-game-qa.mjs` with negative tests for unsafe/invalid packs and incorrectly reported success.

## 10 November 2026 — verified home-kit components
- Three additional 2026/27 kits now have shorts and socks evidence: Arsenal, Fulham and Manchester City. 31 of 92 have complete home-kit colour evidence, 61 outstanding.
- Official manufacturer/club links and current-season independent corroboration are recorded in `data/kit-component-evidence-2026-11-10.json`. Distinct component sources are visible in the kit guide and CSV.
- SWOS palette approximations are not faithful reproductions; the original game TEAM files remain untouched.

## 10 November 2026 — additional verified 2026/27 kit components (batch B)
- Eight additional full home-kit references checked against 2026/27 club, manufacturer and independent release coverage: Manchester United, Everton, Bournemouth, Leeds, Sunderland, Brighton, Crystal Palace and Burnley.
- Home kits with sourced shorts and socks increased from 31 to **39 of 92**, leaving 53 without complete component evidence. Stored in `data/kit-component-evidence-2026-11-10-batch-b.json`; the kit guide and CSV use the existing source URL columns.
- Diagonal sashes, tonal patterns, hooped socks and multi-colour trim remain SWOS palette approximations; availability of an alternative kit colour does not replace the chosen standard home pairing.
- `scripts/test-kit-component-evidence-b.mjs` runs in production before the later full editor, checksum and installation-lock safety checks. No TEAM game files, careers or player lists were changed.

## 10 November 2026 — kit research batch C
- Completed eight further 2026/27 home-kit shorts/socks references from club product listings and season-specific kit coverage: Norwich, Charlton, Stoke, Leicester, Blackburn Rovers, QPR, Middlesbrough and Hull.
- Total sourced full home kit pairings now 47/92, leaving 45. Source URLs and SWOS approximations recorded in `data/kit-component-evidence-2026-11-10-batch-c.json`. Existing shorts values for Charlton and QPR were preserved.
- Regression tests for earlier batches now validate their own evidence while computing page totals from the live master, rather than requiring repeated hard-coded global totals.
- Hull's amber/black hooped socks are approximated with SWOS Orange (single colour); this is a limitation, not an assertion that the real socks are plain orange.
- No original SWOS files, game saves or direct-installer permissions have been modified.

## 18 November 2026 — kit research batch D
- Six further full home kits sourced: Cardiff, Sheffield United, Southampton, Swansea, West Ham and Wrexham. 53/92 complete, 39 pending.
- Evidence stored in `data/kit-component-evidence-2026-11-18-batch-d.json`; added batch D guide and CSV regression checks to production. Existing shirt palette choices, player data and original TEAM files are unchanged.
- West Brom and Wolves have competing shorts options; retain their unresolved status rather than infer a unique choice. Birmingham, Lincoln and Bristol City still need clearer component evidence.

## 18 November 2026 — larger kit batch E and filtered worklist
- Eleven more completed references: Cambridge, Grimsby, Wigan, Shrewsbury, Huddersfield, Sheffield Wednesday, MK Dons, Newport, Exeter, Peterborough and Rochdale. Full home references now 64/92; 28 pending.
- Dated sources are in `data/kit-component-evidence-2026-11-18-batch-e.json`. Huddersfield's former missing shorts assertion is replaced with the documented white shorts; earlier black socks remain unchanged. Grimsby socks are white in the current Lotto kit, not assumed from last season.
- The generated kit guide now supports club search, division and research-status filters; a separate pending-only CSV lists the remaining component gaps. Both features have build-time tests.
- No game binaries, player values, saves or direct installation permissions changed. Existing player evidence gaps remain.

## 18 November 2026 — kit batch F
- Five further complete references (Wolves, Tranmere, Northampton, Accrington, Chesterfield), giving 69/92, plus Luton shorts and Barnsley socks sourced separately. 23 full kits still pending.
- Bromley shirt identification conflicts across season references; existing shirt codes remain flagged for review instead of being certified by guesswork.
- Eleven further official product leads are exposed in the kit guide and pending-only CSV for follow-up. These are not verified colour evidence.
- Sources and distinctions are stored in `data/kit-component-evidence-2026-11-18-batch-f.json`; new regression checks run at build time. Original TEAM files, player information and installation lock unchanged.

## 18 November 2026 — valuation review workspace
- 20 newly located provider estimates for currently unpriced Crystal Palace, Ipswich and Leicester players, kept separate from the confirmed master; three have conflicting estimates and two additional Leicester players lack comparable sources.
- Data: `data/valuation-leads-2026-11-18.json`. New `/valuation-review.html` and CSV show reported EUR estimates, evidence URLs, competing values and identity notes. Provider estimates are not transfer fees and have not been promoted. No gameplay values, kits, or original TEAM files changed.
- Current production tests intentionally retain the 238 unknown master values; future promotions must update the embedded research packs and baseline consistently and retain provenance.

## 18 November 2026 — Championship roster reconciliation U
- Checked 48 selected Birmingham, Bristol City and Lincoln slots against November 16–17 independently published ESPN-derived squad snapshots. Added 42 previously absent named season roster links through the master tracker overlay. One earlier link retained; 43 matching shirt/name records in total.
- Four conflicting shirt numbers remain unchanged: Bradley Mayo 48 vs 30, Carlos Vicente 23 vs 7, August Priske 29 vs 9 and Sam Bell 20 vs 11. Kanya Fujimoto's Tokyo Verdy loan is independently flagged from the official J.League notice. No player is deleted or replaced automatically.
- Audit counts: 806/1472 squad links, 666 unlinked; 117 independent season roster links, 10 urgent review rows. All valuations stay unchanged. The new evidence pack is `data/championship-reconciliation-u-2026-11-18.json`; generated Excel quality checks and the source audit include the discrepancies.
- These are not official club registrations; source confidence is explicitly independent. No game files, original embedded player data or installer changes.

## 19 November 2026 — Championship roster reconciliation V
- 64 Cardiff, Sheffield United, Southampton and Swansea player slots reviewed. 62 new links: 15 from Southampton's official 15 August squad-number announcement and 47 independent season/current profile sources. 868/1472 squad links total, 604 still missing.
- Leo Walta loan indication and Joseph Opoku spelling discrepancy retained as unresolved in the research pack and Excel quality checks. No old shirt conflicts resolved without first-party evidence. No numbers, values, skills or original game files changed.
- Evidence pack: `data/championship-reconciliation-v-2026-11-19.json`; new regression checks, production status to be checked against commit.

## Next useful milestones
- Source-check remaining League One/League Two roster identities and missing player valuation evidence. Determine current outstanding totals from the latest audit rather than this prose.
- Validate 2026/27 shirt numbers and conflicting player identities without guesswork.
- Research the remaining kit components across all 92 clubs, tracking source URLs.
- Carry out and record the six Magic DOSBox copy-only game checks; do not assert game compatibility before actual testing.
- In a later stage, replace purely modelled skill profiles with researched/calibrated SWOS data.

## Workflow
Fetch latest HEAD, tree, source audit scripts, and Vercel production deployment. Build an isolated improvement with tests, commit to main, inspect GitHub Actions, then verify deployment SHA/state. Keep notes in the conversation and this handover as needed. The generated dashboard is the canonical numerical status.

## 6 December 2026 — autonomous database completion, roster W and kit G
- Reviewed all 64 stored slots for Blackburn Rovers, Burnley, Charlton and Derby. Added 50 named squad evidence links (25 dated club-issued announcements, 25 independent season roster matches); 918/1,472 linked, 554 remaining. Six conflicting shirt numbers and eight departure/loan slots are explicitly urgent in the audit, worklist and Excel quality checks. Dated shirt evidence is not proof of current registration.
- The supplemental evidence pipeline now accepts new dated roster packs matching data/roster-reconciliation-*.json, rejects duplicate identities, evidence overwrites and shirt mismatches, and tests exact per-batch counts. Preserve source provenance and review flags when resolving them in a future intentionally tested change.
- Barnet (black shorts/socks) and Luton (existing navy shorts, white socks) sourced from a dated official match programme and club product listing respectively. 71/92 complete home component references; 21 outstanding. Only general colour descriptions are recorded; no proprietary artwork copied.
- Valuations are unchanged: 1,234 recorded, 238 unknown, 599 direct individual value links, 635 recorded values without individual links. All skill profiles remain provisional model output, not scouting verification. No original game binary or saved player data changed; installer remains locked.
- Production build completed all 39 steps locally. Future milestones: continue large roster/kit batches, independently verify and reconcile active players (including newly flagged departures and numbers), link and validate published market estimates, then improve original evidence-based skill calibration. Keep unknown published market prices distinct from original gameplay estimates. Re-run all regressions and verify deployment commit each time.

## 27 December 2026 — valuation filter regression candidate
- Baseline c0257fbc17415ac6fe145bec6b339c14c868f84c. Reject whitespace-only, non-string/non-number and hexadecimal valuation bounds rather than coercing them to market values. Keep blank filters unrestricted and unknown values separate from zero.
- 13 isolated synthetic regression cases passed; corresponding assertions added to the production test suite. Full production build and Vercel deployment not verified; local checkout unavailable due to network restrictions. DOSBox unavailable. No game binaries, squads, market estimates, career saves (including NEWCARR), or installer permissions changed.
- Candidate on development/valuation-safety-2026-12-27; main untouched. Next: run full CI, verify deployment before promoting, then use generated audit to select remaining roster and valuation research batches. Existing numerical dashboard totals are unchanged by this patch.

## 27 December 2026 — pre-merge verification
- Previous candidate b93848e had no push workflow runs: existing CI only triggers on main. Added pull_request targeting main to the existing read-only 43-step verification workflow; all build checks, installer lock assertions and artifact archival retained.
- Open a PR from development/valuation-safety-2026-12-27 and inspect its exact head SHA checks. No claim of full build success until CI completes. Main and all game data/saves unchanged. Next priority: obtain fresh generated audit, then roster/valuation evidence and DOSBox QA.

## 27 December 2026 — gameplay binary safety batch
- PR #2 full verification succeeded (Actions run 52118274850); merged to main at e86d134879cb23f4a9525d104ef0cc0f01ad5821. Production deployment not verified.
- Gameplay rebuild candidate now stages skill/value writes until all 1,472 records pass checks, rejects shared backing buffers with original TEAM, incorrect lengths, out-of-bounds records and duplicate physical records. No change to provisional rating formula or roster evidence.
- Exhaustive isolated encode/decode check passed all 2,097,152 combinations of seven 0–7 skill nibbles, preserving upper passing nibble 0xA. This verifies software round trips, not the game engine's interpretation or goalkeeper abilities. Added full-production tests for late rollback, aliasing, length and duplicate physical slots; full CI for this candidate pending.
- Original TEAM files and NEWCARR unchanged, installation remains locked. Next: verify this PR, obtain fresh audit, continue sourced roster/valuation and actual DOSBox tests; goalkeeper encoding still unverified.

## 27 December 2026 — goalkeeper evidence collector
- PR #3 still in progress at start; independent keeper branch based on verified main e86d134. Historical leads: https://sensiblesoccer.de/forum/pc/23804-goalkeeper-value and https://sensiblesoccer.de/forum/bug-and-feature-reports/26827-goalkeeper-teleporting-bug suggest native valuation codes govern keeper ability and values above £4.5m may cause abnormal movement. These are community observations, not executable verification.
- Added read-only tools/audit_goalkeepers.py and synthetic unit tests, wired to CI. Run python3 tools/audit_goalkeepers.py PATH/TEAM.005 to print JSON with source SHA, raw records, skill nibbles, value codes and counts. Use untouched original TEAM files only for baseline; compare with candidate separately. No original file was available to inspect here. No game ability formula or cap has been imposed.
- Next: compare original keeper records and price table, create copy-only one-variable keeper value and skill trials, observe saves/reactions in DOSBox; continue roster evidence independently. No game files, NEWCARR, or ratings changed. CI pending.

## 27 December 2026 — controlled goalkeeper trials
- PR #3 passed Actions 52118413624 and merged at 53445eecb7acb2e2273fd5d0f285f784f549ba7c. PR #4 passed Actions 52118554881 independently, but its handover conflicted after #3 merge; integrated its code and notes onto new main baseline instead of overwriting history.
- Added tools/goalkeeper_trials.py: creates new output directory containing untouched control, individual valuation-code variants and low/high skill variants, preserves undocumented upper passing nibble, records exact changed offsets and SHA-256 per variant. Example: python3 tools/goalkeeper_trials.py /path/TEAM.005 /path/new-trials --team 1 --slot 1 --values 10 20 30 (select actual keeper first using audit). No changes to original game or saves. No valuation cap or keeper formula asserted.
- Added synthetic tests and CI discovery for both keeper tools; new integrated CI pending. No actual TEAM file or DOSBox available; no real-game experiment conducted. Next: verify combined branch then run controlled trials on separate profiles and resume roster evidence research. Production deployment unverified.

## 27 December 2026 — kit batch H and DOSBox access check
- PR #5 passed Actions 52118740040 and merged at eee3126478e3e1eab5c9ed988aad7b2358e4f8cd; main push CI 52118848553 passed.
- Gillingham full home combination: blue shirt, white shorts, blue socks. Season-specific release report independently rechecked at https://www.thekitman.co.uk/gillingham-fc-unveils-new-2026-27-home-kit-by-macron/ and club shop range at https://retail.gillinghamfootballclub.com/kit/home-kit/. 72/92 complete references in candidate; 20 pending. Evidence batch H and production regression added. Candidate CI pending.
- Checked current development container: xvfb-run available, dosbox/dosbox-x absent, apt-get install -y dosbox failed (package unavailable in current indexes). No original SWOS files under /mnt/data. No connected DOSBox session. Need an authorized copy of the working game ZIP and an executable emulator or prior test environment to resume real-game checks. NEWCARR and original game unchanged; live deployment unverified. Next: verify kit PR, restore copy-only DOSBox workflow, continue remaining kit and roster research.

## 27 December 2026 — kit regression repair and real game archive
- PR #6 run 52119131932 failed because the historic batch F lead test required Gillingham to remain incomplete. Changed it to permit completion only when batch H records matching colours, component URLs and date. Pending-only kit guide and CSV tests now ignore promoted leads while retaining provenance in the master. Full CI for repair pending.
- SWOS2627.zip and SWOS_keeper_trials_2026-12-27.zip are available in the current session; both ZIP integrity checks passed (1,099 and 7 members respectively). Native Linux DOSBox and Wine absent; Debian DNS lookup and direct package download failed. Windows DOSBox in supplied archive is not runnable natively. No match or career test performed. Do not publish game archive or personal saves in GitHub. Next: inspect exact repair CI, obtain compatible emulator in authorized runtime or run copy-only trials in Magic DOSBox. Original ZIP and NEWCARR unchanged.

## 27 December 2026 — full native binary audit and keeper baseline candidate
- PR #6 passed Actions 52124968906 and merged at 8b263598ec0277797923189f4558dfdeb9c23421. 72/92 complete home kits. Live deployment unverified.
- Read-only local audit of supplied archive and master: each 79 TEAM files, 1,794 teams, 28,704 players, 3,588 keepers, no values outside 0–49, 18,803 records with raw skill nibbles >=8. Each English TEAM.008 has 93 teams (92 league plus one), 186 keepers all with zero ordinary skill nibbles, 243 records with raw skill codes >=8. Globally one nonzero keeper exception per copy (same record). Original archive and NEWCARR hashes match pinned values. Two new local audit unit tests passed. Raw high nibble bit meaning not engine verified; community suggests 0–7 and 8–15 equivalent pairs; do not assume or globally rewrite flags.
- Candidate changes generated goalkeeper ordinary skill template to all zero, independent of age, division or market value; existing value conversion unchanged and unverified as ability. Added 20 keeper profile checks plus full candidate regression. No new individual scouting grades claimed. CI pending. No game binary or save modified.
- Recovered automation sources retained. Host has SDL2 runtime, Node, Chromium; no native DOSBox, DOSBox-X, RetroArch or Wine detected, no cached npm emulator package, SDL2 headers absent. Official sdl12-compat can bridge SDL1.2 to SDL2, but requires compatible library/source and DOSBox executable. js-dos/Node WASM and DOSBox Pure are alternate candidates; no emulator executed. Next: verify PR, acquire authorized pinned emulator or alternative and run controlled tests, investigate high skill bits and source data discrepancies. No gameplay claims.

## 27 December 2026 — DOSBox restored, live Leicester career regression
- PR #7 merged at 54563bc2e8492cce2e9bd689b13e13e311ba0006; main push CI 52128896330 passed. User supplied verified offline runtime (six pinned Debian packages and compiled original headless library). DOSBox 0.74-3 runs workspace-locally with SDL dummy drivers; no internet/system installation required. Keep offline runtime ZIP in shared project storage, not game binaries in source repo.
- Fresh Leicester SWSEND.EXE with Europe_Test_01 patch: reached club selection, chairman memo, management and competitions; generated LCTEST.CAR, workbench PASS for club 0800 and patched competition tables, no first-season European entry for Leicester. Original runner timed out at memo; separate brightness-normalized wrapper plus one screenshot-guided Enter after fade advanced. Semi-automated, not unattended. Fresh match/reload and Arsenal/Bournemouth/Brighton cases outstanding. Uses pinned supplied TEAM database, not latest editor candidate.
- T01 existing career: original executable and disposable copy of NEWCARR loaded; screenshot-confirmed squad, bank GBP 1,107,000, league 13th with zero games. View Result simulated competitive Huddersfield 1–2 Leicester, league 2nd, played 1, 3 points. Saved as NCTEST.CAR and reloaded, result and next Burton fixture retained. Binary check PASS against original European tables, club 0800, 149189 bytes, 613 differing bytes from original. No on-pitch match executed. Filename navigation also overwrote the disposable NEWCARR copy; original archive and embedded original save independently checksum-verified unchanged. No game/save binaries uploaded to repo.
- Both careers show 2016/17 season label and Division Two; native Leicester division byte 2. Intended 2026/27/Division One not verified. Investigate mapping and season header before changing data. New evidence backup SWOS_live_career_batch_2026-12-27_1547.zip in chat contains screenshots, scripts, commands, logs, verified test saves and SHA manifest. Original automation unchanged; startup/reload recognition attempts failed before screenshot-guided recovery. All emulator processes closed. Next: robust state-based controller, fresh match/reload, other European cases, actual pitch/substitution tests, modern editor candidate runtime. Long-term/season rollover unverified.

## 27 December 2026 — division naming and career ID compatibility audit
- Read-only pinned archive audit: active English TEAM.008 has division bytes 0/1/2/3 with 20/24/24/24 clubs, plus Forest Green byte 4. Both executables contain legacy labels at 0x14bb6a onward: Premier League, Division One, Division Two, Division Three. Modern project mapping is Premier League, Championship, League One, League Two. Leicester 0800 is byte 2 in active data, matching editor master League One; original backup has byte 0. Do not alter division byte just to change displayed label. 2016/17 label remains unresolved (no literal ASCII date in either executable). No executable changes.
- 93 IDs shared between current and master backup; 56 division changes, seven IDs reassigned to different club names (0822,0834,0837,0842,0851,0852,085c). Potential save-version compatibility hazard, not proven corruption. No automatic save migration. Three local audit tests passed; source and NEWCARR SHA-256 verified unchanged. Audit scripts, JSON and logs packaged in SWOS_division_audit_2026-12-27.zip. Offline DOSBox launcher -version succeeds (0.74-3); interactive terminal session unavailable in this batch, no new gameplay execution. Previous runtime results retained. Next: fresh fixture/reload, other three Europe cases, real pitch/substitution tests, editor candidate runtime, season label research and evidence-led skill/valuation/kit improvements. Installation gate remains locked; deployment unverified.

## 27 December 2026 — Extended Edition ideas hub
- Permanent shared register: [SWOS-IDEAS-HUB.md](SWOS-IDEAS-HUB.md). Add every new idea with stable ID, priority, status and acceptance criterion; update it alongside this handover every batch. Do not delete deferred ideas. Current priority is pitch/stadium visual variety, safe division names, career/Europe and skill tests; extended in-game menus, finances, transfers and world simulation remain proposals.
- Production build generates /ideas-hub.html from the single Markdown source and links it from editor and development progress. Candidate CI and deployment pending. No game or career changes or new runtime tests in this planning batch.

## 27 December 2026 — pitch development batch 01 (VIS-01 / VIS-02)
- Ideas Hub PR #8 passed Actions 52139108292 and merged at bb21d0a3850fa78df57d9fabadb3a5d5bf030f43. Live deployment not verified.
- Inspected recovered stadium Labs 01–03; six shared pitch layouts, shared 16-entry lookup, historical Leicester name-prefix hook (not numeric ID; do not combine Lab 02 and Lab 03 patches). Generated six new .blk variants horizontal, vertical, checker, diagonal, crosshatch, diamond from pinned originals; 3,137 changed bytes total, lengths unchanged, only 0/9 to 7 in pure 0/7/9 tiles, no maps/executable changes. Eight local regression tests passed. Tile-local patterns, not guaranteed pitch-wide appearance.
- Four disposable DOSBox runs using LCTEST only; startup/menu navigation failed three times, fourth reached unintended Colombia v United States lineup, read modified pitch1.blk and pitch1.dat (atime sentinels and hash verified). Timeout before on-pitch image; no visual comparison or match completed. No emulator process remains. No claim of visual or career acceptance. Original archive and embedded NEWCARR hashes unchanged. Versioned local backup SWOS_pitch_development_batch_01.zip (64 entries, checksum manifest verified) contains patterns, scripts, evidence and logs; no original saves or executables. Next: assert screen states before input, matched control/theme pitch images and full match; then stadium variants and correct league labels. VIS-01/02 remain RESEARCH.

## 27 December 2026 — pitch runtime retry 02 (VIS-01 / QA-02)
- Real DOSBox 0.74-3 on-pitch friendly, Germany and Georgia (computer-controlled), frozen pitch; both original and modified pitch2.blk loaded and rendered, DAT unchanged. Control reached 66 minutes, modified at least 29 minutes. No full match verified; no career loaded/saved in successful runs. Initial navigation retry failed, reference-image replay partly automated but stopped on differing tactics team and required screenshot-guided confirmation. No synchronized comparison or on-pitch human input claimed.
- Exact native 16x16 tile comparison on 2x screenshots: five control frames 638 matches of original tiles 35/63 and zero modified, three experimental frames 387 modified matches and zero original. Frozen palette 0=(146,146,97), 7=(130,146,97), 9=(113,146,97). Candidate 358 changed bytes, all asset hashes matched. Pitch lines, sprites and goals visible. Subtle vertical tile texture, not yet a pitch-wide stripe design. Other five variants and stadium geometry not verified.
- Original archive and NEWCARR SHA-256 match; all DOSBox processes closed. Local evidence backup SWOS_pitch_runtime_batch_02.zip (69 entries, checksum manifest verified) includes screenshot pair, exact render analysis, scripts, logs, configuration, no game/save files. VIS-01 now PARTIAL. Next: more pronounced map-aware patterns on normal grass, other variants, stadium graphics and full match; continue league labels and Europe. No live installation/deployment verified.

## 27 December 2026 — pitch development batch 03 (VIS-01)
- Recovered 42x55 DAT layout, 2,310 four-byte cells; low word plus observed separate high word 0/256, inferred tile index checked against BLK count. All high words preserved. Six field-scale grass layouts (horizontal, vertical, checkerboard, diagonal, diamond, wide horizontal) across all six pitch slots: 36 candidate DAT files, eight static tests passed including every output. Only approved native grass-only IDs in conservative field bounds exchanged; BLK, mixed line tiles, stadium structures and executable unchanged. Preview schematic, not engine screenshot.
- Fresh control and first checker runs timed out at opening animation; second checker stopped on Georgia tactics mismatch; third retry accepted previously verified Germany/Georgia tactics references and reached actual computer-controlled friendly kickoff in DOSBox. Loaded modified pitch3.dat and original pitch3.blk verified via access sentinel and SHA. Eleven grass-bearing screenshots match all 1,508 native tile instances to new pitch3 map at consistent per-frame viewport offsets; best original pitch3 map fits only 409. Historical pitch2 control separately matched its own map; no fresh matched pitch3 control. Match reached at least 1 minute, not full time; frozen palette, subtle broad checks. Other five patterns, normal grass and stadium geometry remain unverified. All batch emulator processes closed. Original SWOS archive and embedded NEWCARR hashes unchanged; no saves in runtime copies.
- Versioned local backup SWOS_pitch_development_batch_03.zip (121 entries, manifest verified) contains candidate maps, scripts, tests, screenshots and logs. No game executable or career data included. VIS-01 remains PARTIAL. Next: normal green palette and stronger continuous mowing patterns, stadium/crowd visuals, full match and league labels/Europe. Deployment and live installation unverified.

## 27 December 2026 — visual development batch 04 (VIS-01 / VIS-02)
- Three stronger native-shade grass patterns (checker, horizontal, vertical), six layouts each: 18 DAT and 18 BLK replacements. Only two approved pure-grass tiles per BLK recoloured; existing map bounds/flags and mixed marking tiles preserved. Eight static regression tests passed. Separate crowd theme hypotheses using historical Lab 01 first-24-tile bounds: 15 changed BLKs and three unchanged layout-6 controls. Proposed palette mappings, not verified crowd colours; do not overwrite grass BLK with crowd BLK. No geometry/advertising edits.
- Actual offline DOSBox friendly replay Germany/Georgia reached minute 18 with stronger checker on pitch5, frozen palette. Candidate DAT/BLK access and hashes confirmed. 39 of 40 captured frames contain 5,036 exact grass tile matches to new map; best original map using new BLK matches 1,994. No fresh synchronized control, full time or human play verified. No manual intervention during replay, but permissive tactics/lineup threshold not universal. Weather probe changed substitute count instead of pitch type, normal green remains unverified. All emulator processes closed, no CAR saves in test copies; original archive and embedded NEWCARR hashes match pinned values.
- Backup SWOS_visual_development_batch_04.zip (141 verified entries) includes candidates, source scripts, static test log, runtime evidence and checksum manifest. VIS-01 PARTIAL, VIS-02 RESEARCH. Next: reliable normal grass selection, verify crowd pixel locations/colours, stadium designs, league labels, European qualification and full match. Live installation/deployment unverified.

## 27 December 2026 — Extended Edition batch 05 (COMP-01 / VIS-01 / VIS-02)
- Modern English league names: pinned original executables, fixed offsets, 35 changed bytes each; six binary tests passed, fully reversible. DOSBox 0.74-3 SWSEND.EXE England career team selection visibly displays Premier League, Championship, League One, League Two. Other executable static only; career tables, playoffs, season/year and coexistence with Europe patch not yet tested. No division data changes; no save created. COMP-01 PARTIAL.
- Corrected speculative stadium colours via historical frozen-palette analysis (6,457 exact native tiles including 114 in first-24 region); earlier red/amber assumptions incorrect. New blue/orange/yellow candidates combined with checker/horizontal/vertical across six layouts: 54 paired BLK/DAT candidates; five tests passed, overlap and length mismatch rejected. Layout 6 keeps original surroundings. No new stadium geometry.
- Fresh CPU-friendly Germany/Georgia reached minute 19 on frozen pitch2 with combined checker/blue-white graphics; 4,751 exact grass matches across 39 frames, 135 exact modified surroundings tiles across nine IDs, 2,255 changed pixel instances, zero original equivalents for those surroundings matches. Crowd-end screenshot shows blue detail; first-24 region not exclusively crowd-certified; other combinations, normal green grass and full match unverified. No synchronized control. VIS-01 and VIS-02 PARTIAL. All DOSBox processes closed; original archive and embedded NEWCARR SHA-256 unchanged. Local backup SWOS_extended_development_batch_05.zip (195 checksum-verified entries) contains candidates, scripts, evidence and logs, no executables or saves. Next: career league labels and Europe coexistence, season label, full match, green grass, distinct stadium geometry/advertising. No live installation/deployment verified.

## 27 December 2026 — Extended Edition batch 06 (COMP-01 / COMP-02 / QA-01)
- Combined pinned modern English league labels and recovered Europe Test 01 patches on both executables: exactly 38 changed bytes each (35 labels + 3 qualification), disjoint edits, either order byte-identical, full rollback, eight static tests passed; 80 distinct entrants resolved (16 champions, 32 cup winners, 32 UEFA). No division or TEAM data changes. Candidate SWSEND.EXE SHA-256 97cdee451042de1990044ed9f432e1861e3e2d481b98df801760776b5a35d90e.
- First two DOSBox runs reached correct careers after one manually confirmed memo Enter each, but old OCR runner timed out before saving. Replaced recognition with screenshot templates and fully illuminated memo gate. Four subsequent fresh runs completed automatically using SWSEND.EXE: Leicester 0800 none; Arsenal 084b Champions Cup; Bournemouth 082e UEFA Cup; Brighton 0830 Cup Winners' Cup. All four competitions screens visually confirmed, all four generated saves independently reread and passed exact club/table checks; both executable hashes verified in each isolated copy. Leicester career fixture list and competitions menu display League One / English League One. Arsenal fixture list includes European Cup vs Juventus. Existing legacy European titles/formats retained, test entrants are experimental not official modern allocations. No match/reload/season rollover tested this batch, other executable static only, year still 2016/17; pinned game database not latest editor export. Additional generic division, playoff, European title and season formatting strings located read-only; no further edits.
- Original SWOS ZIP SHA-256 c79f85a755a8452bf4b00c6f2c246e8a051f7c0af263ff5ae9f98c097dd91cba and embedded NEWCARR SHA-256 cafcb4532a4f9d98cbb5e2e89421868366ddc7c4e9301428f7dca04852de4271 rechecked unchanged; all batch emulator processes exited. Four generated saves stay in isolated local workspaces. Versioned SWOS_extended_development_batch_06.zip (127 checksum-verified entries) includes patch source, eight-test log, all runtime reports and screenshot references, failure evidence and reproduction instructions; no game executables or career saves. COMP-01/02 and QA-01 remain PARTIAL overall. Next: combined career reload and match progression, year initialization, playoffs and modern European rules, editor candidate, normal-green pitch and stadium variations. No new graphics/runtime tests in this batch; installation and deployment unverified.
