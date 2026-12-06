# Touchline Manager — first independent playable release candidate

This separate browser management game follows the Manager Game plan in SWOS
Mission Control. It does not read, write, distribute, recreate, or require
the existing football game, its assets, or its proprietary career files.
It imports the project's researched 2026/27 real-world football dataset from the
generated audit. Ratings, wages, fees, club finances and simulated results
are explicitly game models; missing source valuations remain null.

## Milestone 1 — world, calendar and save model (2026-12-06)
- 92 clubs, 1,472 named players; four English divisions with exact league sizes.
- 2,036 generated double round-robin fixtures, 46 calendar weeks; top division
  finishes after 38 games. All clubs play their division each active week.
- New careers, browser-local save slots, export/import; atomically retained
  previous save; recover into a separate slot, and reject stale-tab writes.
- Tests for roster size, fixture uniqueness, goalkeeper availability, corrupted
  imports, duplicate imports, storage-quota failures and legacy-key preservation.

## Milestone 2 — playable season (2026-12-06)
- Starting XI, four formations, three tactical styles, fatigue, appearances.
- Original deterministic score simulator and optional manual external score.
- Tables, form, fixtures, recent results, board confidence, season history.
- Automatic three-up/three-down movements; three consecutive full seasons tested.
- No proprietary match engine implementation or automatic external engine bridge.

## Milestone 3 — transfer and club management (2026-12-06)
- Summer/winter windows, buying and selling with fee, wages, minimum squad,
  goalkeeper, maximum roster and affordability guards; contract renewals.
- Game-model sponsor income, ticket revenue, payroll, board targets and ledger.
- Full end-to-end season regression plus transfer, finance, and contract cases.

## Release gates (updated following user's decision, 2026-12-06)
- **Mandatory:** a verified automatic handoff into the user's actual external SWOS
  match engine and automatic result return using a disposable installation copy.
  The hosted fallback simulator and manual scores do not satisfy this gate.
- Build + all automated checks green.
- Preview browser smoke test (create career, match, tactics, transfer, save/reload,
  next season), then user approval of preview before production, as recorded in
  Mission Control.
- Existing editor production, research sources, and original career files unchanged.

## Deliberate first-release boundaries
- League-only, simplified straight promotion instead of playoffs, fixed generated
  calendar; no cups. Existing research still has unverified squad and valuation
  fields. Modelled ratings are not scouting grades.
- Explicit contract renewals; expiration extends at the current wage to avoid
  deleting players. Real SWOS/DOSBox compatibility remains a mandatory unresolved
  gate; youth academy and board dismissals remain outside the first-release scope.
  Seasonal loans use instant simulated agreements.
- Current research/editor release pipeline remains separate and installation locked.
- In-game money is a simulated GBP economy, not a published market value conversion.
- Browser storage is device-local, so export JSON for durable cross-device backups.

Build with `node scripts/build-production.mjs`; serve `dist/` and open
`/manager/`. Node-only manager tests: `node scripts/test-manager.mjs` after build.

## Milestone 4 — living world and seasonal loans (2026-12-06)
- Seasonal incoming/outgoing loans; ownership and wages retained, fee booked,
  loaned players cannot be sold/renewed, return automatically at season rollover.
- Minimum permanent squad and goalkeeper safeguards; roster limits account for
  returning loans. Rejected deals leave the state unchanged.
- Seeded AI club-to-club transfers and loans during each window; world news feed,
  modest age/appearance-based player development between seasons.
- Additive migration accepts initial candidate saves without loan/news fields.
- Loan return, ownership, fees and determinism validated; no new data or
  legacy editor modification. Youth academy and dismissal remain future scope.

## Milestone 5 — preview QA and formation fixes (2026-12-06)
- Vercel protected preview branch was READY at commit ed5e990bda9efa16ebcf7a254ee88060b2b48b0c.
- Cloud browser test: began a new isolated Arsenal QA career; applied 4-3-3
  aggressive, played a simulated match, recorded an external 5–2, switched
  Premier League/League Two tables, bought a player, loaned a second player,
  checked the 18-player squad and both signed ledger debit entries, refreshed,
  and resumed the exact same week, tactics, finances, results, and roster.
- Fixed asymmetric left/right wing mapping for new careers. Natural positions
  are reserved first; formation cards now show assigned slots, empty slots and
  out-of-position warnings. Earlier saves retain their existing roles and
  player identity rather than being silently regenerated.
- Corrected ledger and calendar week numbering, explicit form label association,
  and missing-backup feedback. Extended regression tests for these role/slot
  invariants, legacy save compatibility and schedule integrity.
- The local headless Chromium binary was unavailable; browser QA was performed
  on the deployed preview instead. The Node regression exercises three complete
  seasons, loan returns, data validation and save recovery. Mobile layout has
  responsive CSS but dedicated mobile-browser QA is not yet recorded.

## Milestone 6 — end-to-end season acceptance (2026-12-06)
- Preview commit 5ab0d914b0b054929e0626551ac8969a1329102c was READY.
- Reopened the previous preview's QA Tester save after the deployment,
  preserving its two matches, a permanent signing and a loan.
- A separate new QA career confirmed 4-3-3 natural formation slots including
  two wide forwards and one centre forward, with zero positional warnings.
- Advanced the first test career through all 46 calendar rounds, including
  the Premier League's eight-week breaks. Browser displayed 38 games completed
  and a final 16th-place, 44-point finish. Started 2027/28, checked the club
  balance, board, historical record, 17 permanent squad members and the return
  of the loaned player. Reloaded and resumed the second season successfully.
- Final polish records new season grants in the financial ledger and labels
  rollover news as season end rather than week 47. Grant reconciles to prior
  season balance in regression tests. No original game data was changed.
- At that milestone the independent fallback remained playable, but release
  approval was pending. The subsequent user decision makes real automatic
  external integration mandatory for release; see Milestone 8.

## Milestone 7 — concurrent research synchronization (2026-12-06)
- Main advanced independently to 78fff0205a3fe25f886b61f1b1c407d537c145ae
  (50 additional roster evidence links and two home-kit references).
- The preview branch merges that checkpoint; both handover records and both
  sets of tests are preserved. New careers use the current audit snapshot;
  existing career saves retain their own world state and player identities.
- The manager's valuation and evidence-count checks now derive from the actual
  audit rather than hard-coding a particular research-gap count.

## Milestone 8 — automatic external match handoff (2026-12-06)
- User retained automatic external match-engine integration as a release gate.
- Versioned request includes current fixture, save revision, home and away
  XI (positions, assignments, ratings and fitness), formations and tactical styles.
  Validated results must echo career, fixture, request, season and round.
- Local loopback companion launches only a locally configured, trusted adapter
  executable with fixed arguments, exchanges JSON via stdin/stdout, isolates
  working-directory output, bounds payloads and execution time, and refuses
  cross-origin, unconfigured, invalid, conflicting and concurrent requests.
  It provides in-process cached successful retries. No browser-provided command.
- The application uses a distinct automatic result label with adapter identity,
  locks controls while running and commits exactly one week only after validation
  and a successful atomic save. Manual and simulated results remain available
  as labelled development fallbacks, not release acceptance.
- No proprietary SWOS files copied, touched or distributed. Existing manager
  backups and legacy editor keys are preserved. Test-only subprocess adapter
  validated all 92 club requests, HTTP handshake, score import, retries, failures,
  timeout, stale result, safe persistence and recovery.
- Actual SWOS/DOSBox version, adapter or supported result export is not available
  here. The test adapter is not a SWOS engine. The live external gate is **open**;
  no production release authorized.

See [external engine companion instructions](bridge/README.md) for the
protocol and safe real-engine acceptance checklist.
