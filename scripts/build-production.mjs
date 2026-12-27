import {mkdirSync, copyFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const steps = [
  "scripts/test-research-safety.mjs",
  "patch-v133.mjs",
  "patch-v1331.mjs",
  "patch-v134.mjs",
  "scripts/build-master-tracker.mjs",
  "scripts/build-kit-guide.mjs",
  "scripts/test-kit-component-evidence.mjs",
  "scripts/test-kit-component-evidence-b.mjs",
  "scripts/test-kit-component-evidence-c.mjs",
  "scripts/test-kit-component-evidence-d.mjs",
  "scripts/test-kit-component-evidence-e.mjs",
  "scripts/test-kit-component-evidence-f.mjs",
  "scripts/test-kit-component-evidence-g.mjs",
  "scripts/test-kit-component-evidence-h.mjs",
  "scripts/build-kit-filters.mjs",
  "scripts/test-kit-filters.mjs",
  "scripts/build-gap-review.mjs",
  "scripts/build-source-audit.mjs",
  "scripts/test-source-audit.mjs",
  "scripts/test-championship-reconciliation-u.mjs",
  "scripts/test-championship-reconciliation-v.mjs",
  "scripts/test-supplemental-roster.mjs",
  "scripts/build-research-queue.mjs",
  "scripts/test-research-queue.mjs",
  "scripts/build-valuation-review.mjs",
  "scripts/test-valuation-review.mjs",
  "scripts/build-install-rehearsal.mjs",
  "scripts/test-install-rehearsal.mjs",
  "scripts/build-gameplay-rebuild.mjs",
  "scripts/test-gameplay-rebuild.mjs",
  "scripts/build-test-pack.mjs",
  "scripts/test-test-pack.mjs",
  "scripts/build-development-status.mjs",
  "scripts/build-ideas-hub.mjs",
  "scripts/build-club-dossier.mjs",
  "scripts/test-club-dossier.mjs",
  "scripts/test-development-status.mjs",
  "scripts/build-game-qa.mjs",
  "scripts/test-game-qa.mjs",
  "scripts/test-championship-corrections.mjs",
  "scripts/apply-championship-corrections.mjs",
  "scripts/build-modern-database.mjs",
  "scripts/test-modern-database.mjs",
  "scripts/build-web-analytics.mjs",
  "scripts/test-web-analytics.mjs"
];
for (const file of steps) {
 console.log('[SWOS build] '+file);
 const run=spawnSync(process.execPath,[file],{stdio:'inherit',env:process.env});
 if (run.error) {console.error(run.error);process.exit(1);}
 if (run.status!==0) {console.error('[SWOS build failed] '+file);process.exit(run.status||1);}
}
console.log('[SWOS build] All '+steps.length+' steps completed.');

mkdirSync('dist', {recursive: true});
copyFileSync('season-export.html', 'dist/season-export.html');
console.log('[SWOS build] Season exporter copied to dist.');
