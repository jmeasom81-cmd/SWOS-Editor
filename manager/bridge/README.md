# External match engine companion (release gate)

This is original interoperability plumbing, not a SWOS engine, emulator,
game-file patcher or bundled match game. A trusted, compatible adapter for the
user's actual legally obtained game version is required.

## Local setup and safety

1. Use a disposable copy of the game installation and test files; leave the
   original installation and saves untouched. Export the existing Touchline
   career via Saves > Download career JSON. Browser storage is per origin, so
   the hosted and local companion pages do not share save slots automatically.
2. From the repository, run `node scripts/build-production.mjs`.
3. Start the companion without an adapter to see its disconnected state:
   `node manager/bridge/server.mjs`. Open http://127.0.0.1:8765/manager/.
4. To connect a **real compatible adapter** start with its verified executable
   path, adapter ID and any fixed local arguments:
   `node manager/bridge/server.mjs --engine-command /absolute/path/to/adapter --engine-id actual-adapter-id`.
   Repeat `--engine-arg VALUE` if needed; `--timeout 300000` sets a five-minute
   match deadline. Do not supply untrusted scripts. The executable is not
   sandboxed: its own code must respect the copy-only safety rule.
5. Import the exported backup into the local app, open the career, check the
   connection, then choose **Play via external engine**. The adapter must launch
   the correct match and return its actual final score; no manual transcription.
   Keep the companion running until the result returns. On errors the career
   does not advance; reconnect or retry. A successful same-request retry is
   cached while the companion process lives (up to 256 results). A restart may
   rerun an unrecorded fixture, but cannot apply a result to a different fixture.
6. Export the locally updated save for backup/transfer. Import into another
   browser creates a separate slot; the previous career is retained.

The companion binds only 127.0.0.1, restricts HTTP Host and Origin, serves the
manager itself at the same origin, accepts a per-process request token, and
has no hosted remote-command endpoint or CORS permission. The hosted Vercel
preview correctly shows that the local companion is required. Never expose
the companion on a public or LAN network. No analytics requests from the
local companion page.

## Match exchange (protocol 1)

The companion sends one UTF-8 JSON object followed by a newline to the
configured executable on stdin, then closes stdin. The adapter must emit
exactly one result JSON object to stdout and exit zero. Diagnostics go to
stderr, not stdout. Request/result cap: 100,000 bytes. Default deadline: 120
seconds, configurable up to 600 seconds. No command, filename, or game path
comes from the browser.

Request fields: `protocol:1`, `requestId` (careerId:season:zero-based round:save
revision), `careerId`, `revision`, `season`, `round`, `division`,
`managedClubId`, `home`, `away`. Each side contains `id`, `name`,
`formation`, `style` and `lineup` (11 distinct players with `id`, `name`,
`role`, `slot`, `ability`, `fitness`). The roles and slot assignments are
GK/DF/MF/FW. The actual adapter must intentionally map these original model
values to an independently documented interface for the target game version.

Return these fields:

```json
{
  "protocol": 1,
  "requestId": "<echo requestId>",
  "careerId": "<echo careerId>",
  "season": 2026,
  "round": 0,
  "home": "<echo home.id>",
  "away": "<echo away.id>",
  "engine": "actual-adapter-id",
  "hg": 2,
  "ag": 1
}
```

The result must be for the exact dispatched fixture, match the configured
adapter ID, and contain integer scores 0 through 30. A mismatch or invalid
result is rejected rather than substituting a simulated or manual score. Only
the managed club's match uses the external engine; other matches remain
simulated. Automatic score validation is not evidence that an adapter
actually ran SWOS; the real engine acceptance procedure below is required.

## Acceptance for actual SWOS/Magic DOSBox

- Identify the precise target engine/version and runtime (Android Magic DOSBox,
  desktop DOSBox, or other supported interface); obtain its independently
  documented launch, lineup/fixture and result-return interface or a trusted
  existing adapter. The companion does not itself create that interface.
- On a copy only, launch a specific match with the expected teams and selected
  lineup/tactics; observe actual game output and automatic result arrival.
- Verify both home and away assignments, final whistle, draw/win/loss, timeout
  and aborted game, replay after connection interruption, correct standings,
  save/reload, and original installation file checksums unchanged.
- If using Android, confirm a supported local companion runtime and the
  required app-to-app/file permissions. Do not assume desktop process launch
  works inside Magic DOSBox.
- Complete genuine on-device end-to-end testing and obtain recorded production
  approval. Until then, the release is blocked.

Regression: `node scripts/test-manager-external.mjs` runs a clearly labelled
test-only executable over the real process and HTTP boundary. It does not run
SWOS or prove SWOS match compatibility.

## Original Touchline 90 adapter
After building, run from repository root on a POSIX system with Node installed.

```sh
node manager/bridge/server.mjs --engine-command "$(command -v node)" --engine-id touchline-90-v1 --engine-arg "$PWD/manager/bridge/touchline.mjs"
```

Play via external engine sends the selected match to that independent local process. Play automatic match runs Touchline 90 in a browser worker and includes the event report. Neither option launches SWOS. A real game adapter remains required for that release test.

## 16 December 2026 — adapter batches

The local companion offers up to five calendar weeks after connection.
Each managed fixture uses protocol 1 with the current XI and tactics.
A break advances without dispatch. Stop takes effect after the current
week. Each result is validated and saved before the next dispatch. A
failed week remains outstanding. The previous completed weeks stay saved.
No simulator supplies a replacement score, and no scorers are inferred.

The tests use an explicitly labelled test process. Neither the desktop
DOSBox command line (https://www.dosbox.com/DOSBoxManual.html) nor the
Magic DOSBox launcher discussion
(https://magicbox.imejl.sk/forums/topic/launch-a-magic-dosbox-game-with-arc-browser-or-any-other-app/)
establishes a fixture, lineup and final-score exchange for the user's
game. A compatible local adapter, confirmed version and copy-only device
test are still required. Touchline 90 remains a separate simulation.
