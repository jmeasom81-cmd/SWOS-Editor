import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const batch=read('data/database-evidence-2026-12-16-batch-j.json');
const latest=read('data/database-evidence-2026-12-16-batch-l.json');
const kits=read('data/kit-research-2026-27.json');
const manager=read('dist/manager/data.json');
const archive=read('data/master-2026-27.json');
const guide=fs.readFileSync('dist/kit-guide-2026-27.html','utf8');
const csv=fs.readFileSync('dist/downloads/SWOS_Kits_2026-27.csv','utf8');
const pending=fs.readFileSync('dist/downloads/SWOS_Kits_Pending_2026-27.csv','utf8');
const club=id=>manager.clubs.find(c=>c.id===id);
const old=(id,name)=>archive.clubs.find(c=>c.clubId===id).players.find(p=>p.player===name);
const player=(id,name)=>club(id).players.find(p=>p.name===name);
function checkEvidence(e){
 assert.equal(new URL(e.sourceUrl).protocol,'https:');
 for(const url of e.crossChecks)assert.equal(new URL(url).protocol,'https:');
 assert.ok(e.crossChecks.length);
 if(e.sourceDate){assert.ok(e.sourceDate<=batch.checkedAt);assert.ok(Number.isFinite(Date.parse(e.sourceDate)));}
 assert.ok(e.note);
}
assert.equal(batch.season,kits.season);
assert.equal(batch.previousFullKits,79);
assert.equal(batch.newFullKits,81);
assert.equal(batch.kits.length,2);
assert.ok(kits.clubs.filter(c=>c.fullComponentsSourced).length>=batch.newFullKits);
assert.ok(manager.clubs.filter(c=>c.kit.complete).length>=batch.newFullKits);
for(const e of batch.kits){
 checkEvidence(e);
 const c=kits.clubs.find(c=>c.clubId===e.clubId);
 assert.ok(c.fullComponentsSourced);
 assert.ok(club(e.clubId).kit.complete);
 assert.equal(c.checkedAt,batch.checkedAt);
 for(const [field,value] of Object.entries(e.changes)){
  assert.equal(c.home[field],value);
  assert.equal(c.componentSources[field],e.sourceUrl);
  assert.equal(club(e.clubId).kit[field],kits.swosPalette.find(x=>x.id===value).name);
  assert.equal(club(e.clubId).kit.components[field],e.sourceUrl);
 }
 assert.ok(guide.includes(e.sourceUrl)&&csv.includes(e.sourceUrl));
 assert.ok(!pending.includes(e.clubId+','));
}
assert.equal(batch.shirtChanges.length,3);
for(const e of batch.shirtChanges){
 checkEvidence(e);
 const p=player(e.clubId,e.player),a=old(e.clubId,e.player);
 assert.equal(a.shirt,e.storedShirt);
 assert.equal(p.previousShirt,e.storedShirt);
 assert.equal(p.shirt,e.observedShirt);
 assert.equal(p.official.shirt,e.observedShirt);
 assert.equal(p.changeUrl,e.sourceUrl);
 assert.equal(p.value,a.marketValueM);
 assert.equal(p.position,a.position);
 assert.equal(p.nationality,a.nationality);
 assert.ok(p.sourceLinked&&!p.review);
 assert.equal(club(e.clubId).players.filter(x=>x.shirt===p.shirt).length,1);
}
assert.equal(new Set(club('birmingham-city').players.map(p=>p.shirt)).size,16);
assert.equal(batch.shirtReviews.length,8);
for(const e of batch.shirtReviews){
 checkEvidence(e);
 const p=player(e.clubId,e.player);
 const superseded=latest.shirtCorrections.find(r=>r.clubId===e.clubId&&r.player===e.player);
 if(superseded){assert.equal(p.shirt,superseded.to);assert.equal(p.previousShirt,e.storedShirt);assert.ok(!p.review);}
 else if(p.matchReview?.fromShirt===e.storedShirt&&p.matchReview.toShirt!==e.storedShirt){assert.equal(p.shirt,p.matchReview.toShirt);assert.equal(p.previousShirt,e.storedShirt);assert.ok(p.matchReview.previousReview&&!p.review);}
 else {assert.equal(p.shirt,e.storedShirt);assert.ok(p.review||(p.matchReview?.previousOfficial&&p.matchReview.previousReview));assert.equal(p.previousShirt,undefined);}
}
for(const e of batch.otherReviews){
 checkEvidence(e);
 const p=player(e.clubId,e.player);
 if(e.kind==='replacement_candidate'){
  const applied=latest.replacements.find(r=>r.clubId===e.clubId&&r.outgoing.name===e.player);
  if(applied){assert.equal(applied.incoming.name,e.candidate);const next=player(e.clubId,e.candidate);assert.equal(next.previousName,e.player);assert.equal(p,undefined);}
  else {assert.ok(p.review);assert.ok(!manager.clubs.some(c=>c.players.some(x=>x.name===e.candidate)));}
 }else{
  assert.equal(p.value,null);
  assert.equal(p.etv,null);
  assert.ok(!p.estimates?.length);
 }
}
assert.equal(manager.clubs.length,92);
assert.ok(manager.clubs.every(c=>c.players.length===16));
console.log('Batch J: 2 full kits, 3 applied shirt corrections, 8 historical shirt reviews and 3 other leads validated, including later supersession; original master fields intact.');
