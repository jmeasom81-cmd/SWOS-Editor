import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const path='data/kit-component-evidence-2026-12-20-batch-q.json';
const batch=read(path), kits=read('data/kit-research-2026-27.json'), data=read('dist/manager/data.json');
assert.deepEqual(read('dist/'+path),batch);
assert.deepEqual(read('dist/data/kit-research-2026-27.json'),kits);
const guide=fs.readFileSync('dist/kit-guide-2026-27.html','utf8'), csv=fs.readFileSync('dist/downloads/SWOS_Kits_2026-27.csv','utf8'), pending=fs.readFileSync('dist/downloads/SWOS_Kits_Pending_2026-27.csv','utf8');
assert.equal(batch.season,kits.season);
assert.equal(batch.previousFullKits,81);
assert.equal(batch.entries.length,5);
assert.equal(batch.newFullKits,86);
const next=read('data/kit-component-evidence-2026-12-21-batch-r.json');
assert.equal(next.previousFullKits,batch.newFullKits);
assert.equal(kits.clubs.filter(c=>c.fullComponentsSourced).length,next.newFullKits);
assert.equal(data.clubs.filter(c=>c.kit.complete).length,next.newFullKits);
assert.equal(kits.clubs.length,92);assert.ok(data.clubs.every(c=>c.players.length===16));
for(const e of batch.entries){
 const k=kits.clubs.find(c=>c.clubId===e.clubId),m=data.clubs.find(c=>c.id===e.clubId);
 assert.equal(k.checkedAt,batch.checkedAt);
 assert.ok(k.fullComponentsSourced&&m.kit.complete);
 assert.deepEqual(k.componentSources,e.componentSources);assert.deepEqual(m.kit.components,e.componentSources);
 assert.equal(e.coverageDate,null);assert.ok(e.corroborationDate<=batch.checkedAt);
 for(const [field,url] of Object.entries(e.componentSources)){
  assert.equal(k.home[field],e[field]);assert.equal(m.kit[field],kits.swosPalette.find(p=>p.id===e[field]).name);
  assert.equal(new URL(url).protocol,'https:');
  assert.ok(csv.includes(url));assert.ok(guide.includes(url.replaceAll('&','&amp;')));
 }
 for(const url of [...e.corroboration,...e.visualSources])assert.equal(new URL(url).protocol,'https:');
}
assert.equal(batch.pending.length,6);
for(const e of batch.pending){
 const k=kits.clubs.find(c=>c.clubId===e.clubId),m=data.clubs.find(c=>c.id===e.clubId);
 const newer=next.entries.find(r=>r.clubId===e.clubId);
 assert.ok(newer);assert.equal(k.fullComponentsSourced,newer.complete);assert.equal(m.kit.complete,newer.complete);
 assert.equal(e.status,'unresolved');assert.ok(e.leadDate<=batch.checkedAt);assert.equal(new URL(e.lead).protocol,'https:');
 if(!newer.complete)assert.ok(pending.includes(k.sourceUrl));
}
console.log('Batch Q: five complete season-labelled club kit references; 86/92 complete; six unresolved leads retained; guide, CSV, manager and downloadable evidence checked.');
