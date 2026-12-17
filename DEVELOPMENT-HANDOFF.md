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

## 6 December 2026 — separate Manager Game release candidate
Mission Control's independent Manager Game route had no implemented game; the
November editor baseline on main and Vercel passed all 37 steps. A separate
Touchline Manager browser application is being developed on the
`manager-first-release` preview branch, with its own original simulation and
isolated career-save namespace. The app reads the project's generated football
research snapshot, preserves null source valuations, and does not interact with
original game files. See `manager/README.md` for milestone logs, test coverage,
release gates, and explicit first-release limitations. The production editor
and all original save files remain unchanged.

## 6 December 2026 — autonomous database completion, roster W and kit G
- Reviewed all 64 stored slots for Blackburn Rovers, Burnley, Charlton and Derby. Added 50 named squad evidence links (25 dated club-issued announcements, 25 independent season roster matches); 918/1,472 linked, 554 remaining. Six conflicting shirt numbers and eight departure/loan slots are explicitly urgent in the audit, worklist and Excel quality checks. Dated shirt evidence is not proof of current registration.
- The supplemental evidence pipeline now accepts new dated roster packs matching data/roster-reconciliation-*.json, rejects duplicate identities, evidence overwrites and shirt mismatches, and tests exact per-batch counts. Preserve source provenance and review flags when resolving them in a future intentionally tested change.
- Barnet (black shorts/socks) and Luton (existing navy shorts, white socks) sourced from a dated official match programme and club product listing respectively. 71/92 complete home component references; 21 outstanding. Only general colour descriptions are recorded; no proprietary artwork copied.
- Valuations are unchanged: 1,234 recorded, 238 unknown, 599 direct individual value links, 635 recorded values without individual links. All skill profiles remain provisional model output, not scouting verification. No original game binary or saved player data changed; installer remains locked.
- Production build completed all 39 steps locally. Future milestones: continue large roster/kit batches, independently verify and reconcile active players (including newly flagged departures and numbers), link and validate published market estimates, then improve original evidence-based skill calibration. Keep unknown published market prices distinct from original gameplay estimates. Re-run all regressions and verify deployment commit each time.

## 6 December 2026 — automatic match-engine gate retained
The user confirmed that the independent manager fallback alone is insufficient
for release. The manager preview now includes a local-only external adapter
companion, versioned fixture/lineup and score protocol, automatic validated
result recording and failure-safe career handling. Subprocess test adapter
coverage is included in the combined build; existing editor and save
namespaces remain intact. Real SWOS/Magic DOSBox adapter identification and
copy-only end-to-end game verification remain required, so the manager is
not approved for production. See manager/bridge/README.md and milestone 8.

## 15 December 2026 — preview milestone 9
- On manager-first-release, the 43-step build checks a 46-game automatic season using an original standalone Touchline 90 process with save/reload after each result. The browser uses the same logic in a module worker. Quick sim remains available. SWOS / Magic DOSBox automatic launch and actual score capture remain unverified, so keep the preview separate from production.
- 517 extra independent shirt and squad matches, one new number mismatch and nine departure flags. 1,435 linked, 37 unresolved. Check Joseph Opoku against club evidence and prioritise current registration before changing any slots. 74 complete home kits. For three more, see the Leyton Orient previews dated 27 November. Preserve earlier evidence in the dated files.
- The manager data view and manager/research.csv include 1,270 exact club and normalised player-name matches from FootballTransfers squad pages with position and positive ETV in EUR. Snapshot date records access, not underlying appraisal date. Verify registration, position disagreements and homonyms separately. Keep master GBP values untouched. 157 of 238 GBP blanks have secondary EUR evidence, 81 lack both. Game conversion uses existing fixed factor 0.846328. Model ratings use tier, value and available minutes, with scoring and role offsets for attributes. These are provisional and not scout-verified. New careers use updated ratings and fees. Old saves are unchanged.
- Run node scripts/build-production.mjs and check the preview deployment after changes. Prioritise club sources for the remaining registrations, update transfers only after checking duplicates and positions, investigate unpublished values and kit components, and calibrate the profiles against observable individual performance.

## 15 December 2026 — preview milestone 10
- Touchline 90 can now play up to five weeks or finish the season, with one atomic save per completed calendar week, a stop-after-week button, squad rotation after the selected XI plays and automatic calendar breaks. Season totals only count games with event summaries. No manual or quick-sim scorers are invented. Browser auto-play remains separate from the external SWOS requirement.
- Added FootballSquads position and football nation observations for 1,082 player, club and shirt matches from 72 clubs. 146 previously lacked sourced position data. 1,416 now have at least one published role, 36 need conflict review and 56 have no independent role source. Check the starting database filters and research.csv. Nation codes describe football affiliation and do not overwrite citizenship. Skills use role adjustments in new careers, preserved as offsets to allow ageing. Existing saves without offsets keep their original ability. Estimates are provisional.
- Regression scripts cover both season lengths, score events, stop/resume, failures, legacy saves, and controller actions with a simulated DOM and worker. Browser acceptance on the protected preview and a real external match remain outstanding. The master GBP valuation series is unchanged.

## 16 December 2026 — preview database and external adapter batch

- Rebuilt from 4ddb7c2. The historical editor audit has 1,441 squad links and 31 open slots. Keep that source history. Kit pack I takes the shared references to 79/92. AFC Wimbledon wear navy (blue approximation). West Brom's standard white shorts are documented alongside the navy option.
- New careers only. See scripts/manager-evidence.mjs and data/manager-squads-2026-12-16.json. The manager has 1,446 linked slots after four shirt corrections at Blackburn and Derby and the selection of current Tranmere number 13 Coniah Boyce-Clarke in retired Joe Murphy's slot. Will Vaulks and Alex Pattison use midfield positions. Original master, old careers and save schema unchanged.
- 888 official player observations from 20 league squad pages and 38 club lists. The 30 registration checks include 26 previously unlinked slots and four new number differences (Small, Freestone, Phillips, Ferizaj). Require dated confirmation, especially where a club page repeats a number. The existing Birmingham and Bolton shirt collisions still need attention. 37 lack role evidence and 40 require comparison. Check Rico Henry and Chuba Akpom separately for football country versus stored nationality.
- Manager research.csv has 1,472 data rows. All 238 prior GBP gaps stay null. Of 81 without a GBP figure or FootballTransfers estimate, 79 now have review observations. George Williams and Jay Snook lack usable figures. Name variants, competing estimates and loans require review. Provider dates are distinct from access dates. No price promotion.
- The performance file covers 686 FotMob league observations on 409 selections from 49 clubs. Published leaderboards are incomplete. Join by unique normalised name, division and official shirt match, or explicit League Two player and club. Confirm provider IDs and minutes before expanding calibration. 149 players receive bounded model bonuses, not verified ratings. Thresholds are in calibrate(). The previous overall ratings model remains provisional.
- Run node scripts/build-production.mjs. The manager regressions cover evidence matching, career isolation, filters, local protocol 1 five-week batches, stop and retry after a partial failure. No supported SWOS lineup and result adapter tested on a device. Browser controller tests use a simulated DOM. Keep production separate.

## 16 December 2026 — preview database batch J
- Continued from 5467ff6 without changing engine, controller, original master, TEAM files or career saves. 81/92 full home references (up from 79): Birmingham City official white adult home shorts, plus Bristol Rovers blue shorts and blue socks from Rotherham's 4 December match guide. The Rotherham body contains a November typo; the dated publication and 5 December fixture corroborate the intended match. Existing palette approximations retained. Eleven complete kits remain.
- Birmingham club-hosted 9 September and 12 December match-centre sheets confirm Bradley Mayo 48→30, Carlos Vicente 23→7 and August Priske 29→9. New careers only. Birmingham no longer has duplicate selected shirt numbers; Bolton Rodrigues/Stephenson remains. All three retain original identities, values, nationality and position. Manager 1,449/1,472 squad links, 891 named official observations, 27 registration/number reviews; 35 lack role evidence and 40 have role disagreements. Dated match sheets establish match participation and numbering, not permanent registration.
- Reusable pack data/database-evidence-2026-12-16-batch-j.json records dates, official and independent URLs, three corrections, eight still-pending shirt reviews, and three additional replacement/loan/value identity leads. Current match sheets support the stored Small, Freestone, Phillips and Ferizaj numbers over inconsistent club lists; leave flags open. Rodrigues, Bell, Edwards and Knibbs have corroborated independent numbers but still need first-party numbered evidence. Patterson is a Wrexham keeper replacement candidate. Shrewsbury's Nuneaton loan announcement for Snook and a 11 December Newcastle Town match sheet need current loan confirmation; Exeter scholar Williams is not the senior Hednesford namesake. No published GBP valuation is promoted and no estimate passed off as a verified figure; 238 GBP gaps and two entirely unpriced identities remain.
- Run node scripts/build-production.mjs. The new Batch J test checks kit guide, CSV, new-career data, archival shirt/position/nationality/valuation invariants, retained flags and all 92×16 selections. All 686 earlier performance observations, 149 model bonuses, and preview-only external adapter are unchanged. Real external-engine device/input/result validation remains outstanding.

## 16 December 2026 — preview database batch K: league registration evidence
- Started at 2dced33. Added a separately importable and read-only EFL registration audit (data/efl-registration-evidence-2026-09-08.json), generated HTML from the research worklist and 1,152-row SWOS_EFL_Registration_2026-09-08.csv. Official announcement https://www.efl.com/news/2026/september/08/efl-squad-list--season-2026-27/ ; 146-page source PDF https://images.gc.eflservices.co.uk/c0eadad0-aba0-11f1-ab8f-c3717d4e1e2b.pdf ; each matched row retains page, club and list type.
- Compared the 72 EFL clubs' 16 selections against the September list: 811 unique same-club name-token matches (740 senior, 71 U21), 112 possible same-club name variants, five cross-club candidates and 224 without an exact match. This is a historical name audit, not verified December registration. PDF list numbers are not shirts; U21s may be loaned out and League One/Two goalkeepers and U21s may be exempt. No exact match is not proof of absence. All 27 existing review flags remain, as do the 320 Premier League selections outside this pack.
- First-party follow-ups substantiate two permanent departures (Derby's Liam Thompson to Mansfield, West Brom's Alex Mowatt to Derby) and two loans (Portsmouth's Hayden Matthews at Bradford, Wrexham's Arthur Okonkwo at Charlton). Thompson and Matthews already occupy destination slots; don't duplicate them. Mowatt's fee undisclosed. Mansfield's senior goalkeeper Liam Roberts is not the Fleetwood U21 listed with the same shortened name. A Tottenham-hosted dated match sheet establishes Charlton Harvey Knibbs wore #8 on 26 August, and dated Bolton/Wrexham articles establish Ruben Rodrigues's role and participation, not his shirt. All seven cases retain URLs, dates, proposed next actions, and original flags/data. Choose valid current replacements and resolve identity/number/role/valuation evidence before changing player slots. The other 224 no-exact-match cases require variant, loan, exemption and dated club checks.
- Run node scripts/build-production.mjs (48 steps). The two new registration steps validate all rows, dates, pages, counts, duplicate handling, exports, deterministic regeneration and unchanged master, manager data and CSV. No changes to manager engine, source master, kits, values, performance ratings, external adapter or saves. Eleven kits remain incomplete, 238 archived GBP gaps (two identities entirely unpriced), 27 current roster/number reviews, 35 missing role evidence, 40 role conflicts, and actual external-engine input/result device verification remains blocked.

## 17 December 2026 — preview database batch L: confirmed current selections
- Started at f1132011. New careers only: seven reviewed departures replaced by current players with first-party squad/number and dated participation evidence: Derby Liam Thompson → Alex Mowatt #20; West Brom Alex Mowatt → Harry Whitwell #29 and Josh Maja → Barney Stewart #9; Portsmouth Josef Bursik → Ben Killip #30, Hayden Matthews → Madiodio Dia #55, Luke Le Roux → Iyad Mohamed #37; Wrexham Arthur Okonkwo → Anthony Patterson #22. Charlton Harvey Knibbs #41 → #8 from the dated Tottenham-hosted team sheet and later independent match corroboration. Thompson and Matthews remain in their already-selected destination slots; the paired Mowatt change prevents duplication. Current football affiliation is not proof of citizenship.
- Reusable data/database-evidence-2026-12-16-batch-l.json holds original and incoming identities, role/country evidence, departure and number links, dates, notes and independent checks. The WBA August team sheet has an inconsistent printed weekday; the December opponent match and independent match numbers corroborate the current selections. Unknown ages are left null. No incoming player inherits the outgoing player's age, price, performance statistics or model skill adjustment.
- New career audit now 1,457/1,472 linked, 899 official observations, 19 roster/number reviews (was 27), 28 missing role evidence (was 35), 40 role disagreements unchanged. Original master/history unchanged. All seven outgoing GBP figures are archived separately rather than carried to incoming identities. Current-career null GBP values 245 (historical master remains 238); seven incoming provider EUR model estimates are separately identified, one provider date confirmed (Mowatt, 1 December), six unknown provider dates explicitly null. Two players completely unpriced remain George Williams and Jay Snook. These are not verified transfers or appraisals. Research CSV includes outgoing fields, evidence JSON, estimate classification and provider date.
- Patterson's official profile supplies a separate source snapshot (18 appearances, 1,620 minutes, 49 saves from 70 shots, 70% save rate); competition scope/date not explicitly established, so do not calibrate from this snapshot. Existing 686 performance observations and 149 bounded model adjustments remain unchanged. 81/92 full kits remain documented. Crawley's special 12 December anniversary strip must not be mistaken for the usual home combination.
- Run node scripts/build-production.mjs (49 steps). Batch L test covers exact identities, role/number/date/URL evidence, uniqueness, outgoing archive, new estimates, no inherited attributes, all 92×16 selections, historical supersession and unchanged existing careers. No manager gameplay code, source master, original game files or production changes. Actual external device/engine lineup and result exchange remains unverified; the subprocess regression uses a test adapter only.

## 17 December 2026 — preview database batch M: Burnley departures and replacements
- Continued from 41f6600 (Batch L, preview READY, production unchanged). Four dated Burnley transfer/loan notices confirm departures: Estève to RB Leipzig, Florentino and Flemming to Ipswich, Foster to Houston until June 2027. Burnley's 6, 9 and 12 December official lineups corroborate current selected replacements: Anel Ahmedhodžić #15 (CB, Bosnia and Herzegovina affiliation); Reo Hatate #5 (CM, Japan); Andréas Hountondji #17 (ST, Benin); Jamie Vardy #9 (ST, England). The old undated squad page and August number release are not treated as December registration proof. Hountondji and Vardy were chosen as two currently appearing centre-forwards, preserving the slot balance. All 16 Burnley shirt numbers unique. Confirmed destinations do not guarantee inclusion in the other club's 16-player selection (Ipswich still needs a separate review).
- Evidence: data/database-evidence-2026-12-17-batch-m.json. Official match sheets https://www.burnleyfootballclub.com/match-centre-lineup?gameId=2647468 and https://www.burnleyfootballclub.com/match-centre-lineup?gameId=2647498 ; FA/JFA/national association sources and four club departure announcements retained by row. Four new EUR model ETVs (6.1m, 6.8m, 3.4m, 0.8m respectively), one provider date confirmed 1 December for Vardy; other dates null rather than reuse inconsistent or stale individual figures. No verified GBP prices added; old values archived. New careers 249 null GBP, historical master still 238; 2 entirely unpriced. No fees or skill ratings falsely certified.
- Combined L/M: 11 replacements, one shirt correction, 1,461/1,472 squad links, 903 official observations, 15 roster/number reviews (27 before L), 24 missing role evidence (35 before L), 40 role conflicts unchanged. Hountondji official profile 14 appearances/667 minutes/2 goals/0 assists has season label but no competition scope, so recorded separately and not calibrated. Existing 686 league observations and 149 bounded model bonuses unchanged.
- Seven refreshed kit research leads in batch M are explicitly unresolved; 81/92 complete home kits. Colchester launch provides component prices, not colours; Crawley's anniversary black components cannot settle the regular home strip. Current shop product names for Fleetwood/Stevenage/Walsall/Notts lack clear colour evidence; Cheltenham third/away socks are irrelevant to standard home socks. No palette changes.
- Run node scripts/build-production.mjs (49 steps). Combined evidence test validates both packs, current and prior careers, unique identity/number, source provenance, archives, currency and unknown dates, uncalibrated snapshots and unresolved kits. All changes confined to previews' new-career database generation, evidence, tests and handover. No manager gameplay or real save files. Real supported external match execution and result/input adapter remain unverified.

## 17 December 2026 — preview database batch N: Birmingham, Blackburn and Port Vale
- Started at d9b83f1 (M, preview READY). Five reviewed departures replaced in new careers only: Birmingham Kanya Fujimoto → Max Bird #18 (CM, England); Blackburn Sidnei Tavares → Sam Morsy #8 (CM, Egypt) and Axel Henriksson → Kristi Montgomery #31 (CM, Scotland); Port Vale Mason Terry → Marko Marosi #20 (GK, Slovakia) and Tyreece Simpson → Keyrol Figueroa #24 (ST, Honduras). Membership evidence includes December club/opponent match sheets and dated club loan, transfer and international notices. Figueroa's senior affiliation is Honduras, after USA youth appearances. Loaned-out players are not declared permanently transferred. First-party DOB or dated age verified for Morsy and Figueroa; other ages unknown.
- Reusable data/database-evidence-2026-12-17-batch-n.json contains all five identities, source dates, links and previous fields. https://web-new-bir-fa.yinzcam.com/match-centre?gameId=2647495 ; https://www.rovers.co.uk/teams/first-team ; https://www.rovers.co.uk/news/2026/november/23/loan-rovers--houghton-nets-his-first-senior-goal-/ ; https://shrewsburytown.com/matches/first-team/fixtures/shrewsbury-town-vs-port-vale-2026-12-12 ; https://www.whufc.com/en/news/terry-joins-yeovil-town-on-loan ; https://www.liverpoolfc.com/teams/academy/keyrol-figueroa . Five newly observed FootballTransfers EUR model estimates (€1.8m, €400k, €1.3m, €100k, €600k respectively); provider dates unknown. No verified GBP prices or transfer fees added. Three known archival outgoing GBP figures preserved; nulls retained for two outgoing players. New careers 252 null GBP prices vs 238 historical, two entirely unpriced; estimates not price verification.
- 1,466/1,472 linked, 908 named official observations, 10 roster/number reviews (15 before N), 19 missing role evidence (24 before N), 40 role conflicts unchanged, 77 estimate review observations (two departed selections replaced by independent provider estimates). All 92×16; all five replacements have unique names and shirt numbers within their clubs, no inherited performance/age/value. Historical league registration and master unchanged. Four retained research rows: Small's #11 confirmed in Burnley's December match sheet but conflicting undated #26 and role remain to review; confirmed Docherty/Mendez-Laing departures and Walta's loan with candidates/links, but no fully verified replacement yet.
- Five separate Opta Analyst 2026/27 league snapshots recorded with source links and as-of-match context; three have inconsistent header/narrative totals, Marosi's is older than current match confirmation, Morsy has coherent minutes/appearances but no compatible leaderboard metric. No new calibrated bonuses; existing 686 observations/149 bounded model adjustments unchanged. Eleven home kits still incomplete (81/92).
- Run node scripts/build-production.mjs (49 steps). Combined L/M/N regression checks 16 identity replacements, one shirt correction, separate EUR estimates, archival values, unknown dates/ages, five uncalibrated observations, retained flags and synthetic old/new career isolation. No gameplay, actual external engine adapter, original TEAM files, master, production or real saves edited. Supported external device/input/result integration still not verified. Next batch: remaining ten reviews, 19 missing role evidence and 40 role conflicts; especially Charlton and MK Dons selection candidates and Swansea loan return after December; kit component evidence and current dated values.
