import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw=JSON.parse(fs.readFileSync('data/master-2026-27.json','utf8'));
const master=JSON.parse(fs.readFileSync('dist/data/master-2026-27.json','utf8'));
const audit=JSON.parse(fs.readFileSync('dist/data/source-audit-2026-27.json','utf8'));
const packs=fs.readdirSync('data').filter(n=>/^roster-reconciliation-.*\.json$/.test(n)).map(n=>JSON.parse(fs.readFileSync('data/'+n,'utf8')));
const seen=new Set();
for(const pack of packs){
 assert.equal(pack.season,'2026/27');
 assert.equal(pack.entries.length+pack.flags.length,pack.summary.reviewed);
 assert.equal(pack.entries.filter(e=>e.kind==='official').length,pack.summary.official);
 assert.equal(pack.entries.filter(e=>e.kind==='independent').length,pack.summary.independent);
 assert.equal(pack.flags.filter(e=>e.kind==='shirt').length,pack.summary.shirtFlags);
 assert.equal(pack.flags.filter(e=>e.kind==='membership').length,pack.summary.membershipFlags);
 for(const e of [...pack.entries,...pack.flags]){
  const k=e.clubId+'|'+e.player;
  assert.ok(!seen.has(k));seen.add(k);
  const before=raw.clubs.find(c=>c.clubId===e.clubId).players.find(p=>p.player===e.player);
  const after=master.clubs.find(c=>c.clubId===e.clubId).players.find(p=>p.player===e.player);
  const row=audit.players.find(p=>p.clubId===e.clubId&&p.player===e.player);
  for(const f of ['shirt','nationality','position','marketValueM'])assert.equal(after[f],before[f],k+' changed '+f);
  if(e.kind==='official'){
   assert.equal(row.officialClubSourceUrl,e.sourceUrl);assert.equal(row.officialClubShirtNumber,e.shirt);assert.equal(row.officialClubSourceDate,e.sourceDate);
  }else if(e.kind==='independent'){
   assert.equal(row.independentSeasonRosterUrl,e.sourceUrl);assert.equal(row.independentSeasonRosterNumber,e.shirt);assert.equal(row.officialClubSourceUrl,null);
  }else{
   assert.equal(row.squadSourceUrl,null);assert.equal(row.researchPriority,'URGENT');
   const discrepancies=e.kind==='shirt'?audit.valuationReviewFlags:audit.membershipReviewFlags;
   assert.ok(discrepancies.some(f=>f.clubId===e.clubId&&f.player===e.player&&f.sourceUrl===e.sourceUrl));
  }
 }
}
assert.equal(audit.summary.players,1472);
assert.equal(audit.summary.priced,1234);
console.log('Supplemental roster evidence validated: '+seen.size+' reviewed slots; no gameplay fields overwritten.');
import './test-database-evidence-2026-12-15.mjs';
