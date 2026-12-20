# Modern database routing (20 December 2026)

The home screen now separates 2026/27 scouting and squad browsing from the local-file editor and local-file scout. The old Global Scout reads device TEAM files and caches them under global-scout-v1; refreshing it cannot update those game files. The modern page instead fetches the correction preview from the same production deployment with cache:no-store, validates season/division totals and all 1,472 slots, and fails closed if unavailable. It does not access device files or IndexedDB.

The modern page reads the separate output of apply-championship-corrections.mjs. It includes 6 shirt corrections and 8 replacements, with 1,458 unchanged records, and preserves the master and archive. Unknown market values are not converted to zero. The preview is not a certificate of comprehensive roster or individual skill accuracy.

The local-file team editor, career tools and game-copy installation gate remain separate. The existing gameplay rebuild is a copy-only candidate profile builder; the external Magic DOSBox engine reads its installed files. No in-game execution or installation is implied. An original web match engine, if added separately, should use catalog().clubs and squad() from the modern catalog rather than the local scout cache. No game files or saved careers are changed by this routing fix.

Production runs the correction tests and export, modern routing build and tests, then analytics across all pages. Verify live root links, modern counts, Leicester search, refresh, and explicit local-file labels after deployment.
