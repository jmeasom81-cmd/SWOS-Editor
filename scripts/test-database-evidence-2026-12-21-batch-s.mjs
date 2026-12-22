import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCareer,validateCareer} from '../manager/engine.mjs';
import {saveCareer,loadCareer} from '../manager/save.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const file='data/database-evidence-2026-12-21-batch-s.json',batch=read(file),data=read('dist/manager/data.json'),archive=read('data/master-2026-27.json');
assert.deepEqual(read('dist/'+file),batch);
const find=(id,name)=>data.clubs.find(c=>c.id===id).players.find(p=>p.name===name);
const oldData=structuredClone(data),career=createCareer(data,'luton-town','S role QA',1231);
validateCareer(career);
const csv=fs.readFileSync('dist/manager/research.csv','utf8').replace(/^\ufeff/,'').split('\r\n');
const fields=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
const header=fields(csv[0]),rows=csv.slice(1).map(fields);
assert.equal(batch.positionReviews.length,17);
assert.equal(batch.positionReviews.filter(e=>e.fromPosition!==e.toPosition).length,16);
for(const e of batch.positionReviews){
 const p=find(e.clubId,e.player),raw=archive.clubs.find(c=>c.clubId===e.clubId).players.find(p=>p.player===e.player);
 assert.equal(p.shirt,raw.shirt);assert.equal(p.shirt,e.shirt);
 assert.equal(p.nationality,raw.nationality);assert.equal(p.value,raw.marketValueM);
 assert.equal(raw.position,e.fromPosition);assert.equal(p.position,e.toPosition);
 assert.equal(p.previousPosition??p.position,e.fromPosition);
 assert.equal(p.official.role,e.previousOfficialGroup);
 assert.equal(p.seasonRole,e.previousSeasonRole);assert.equal(p.publishedPosition,e.previousProviderPosition);
 assert.equal(p.roleStatus,'Role evidence resolved');assert.equal(p.review,'');
 assert.deepEqual(p.positionEvidence,{...e,checkedAt:batch.checkedAt});
 const club=data.clubs.find(c=>c.id===e.clubId).name;
 const r=rows.find(r=>r[header.indexOf('Club')]===club&&r[header.indexOf('Player')]===e.player);
 assert.deepEqual(JSON.parse(r[header.indexOf('Detailed position evidence JSON')]),p.positionEvidence);
 assert.equal(r.length,header.length);
 for(const s of [e.source,...e.crossChecks]){assert.equal(new URL(s.url).protocol,'https:');assert.ok(s.date===null||s.date<=batch.checkedAt);}
 const old=oldData.clubs.find(c=>c.id===e.clubId).players.find(q=>q.name===e.player);old.position=e.fromPosition;delete old.profile;
 assert.equal(career.players.find(q=>q.clubId===e.clubId&&q.name===e.player).sourcePosition,e.toPosition);
}
assert.equal(batch.roleObservations.length,4);
for(const e of batch.roleObservations){
 const p=find(e.clubId,e.player);
 assert.deepEqual(p.roleEvidence,e);
 assert.equal(p.official.name,e.publishedName);
 assert.equal(p.official.role,e.role);assert.equal(p.official.shirt,e.shirt);
 assert.equal(p.official.country,null);
 assert.equal(p.official.checked,batch.checkedAt);
 for(const src of [e.squad,e.roleEvidence,e.datedMembership,...e.crossChecks]){
  assert.equal(new URL(src.url).protocol,'https:');assert.ok(src.date===null||src.date<=batch.checkedAt);
 }
 const r=rows.find(r=>r[header.indexOf('Club')]===data.clubs.find(c=>c.id===e.clubId).name&&r[header.indexOf('Player')]===e.player);
 assert.ok(r.includes(JSON.stringify(e)));
}
assert.equal(batch.pendingReviews.length,7);
for(const e of batch.pendingReviews){
 const p=find(e.clubId,e.player);
 const replacement=data.clubs.find(c=>c.id===e.clubId).players.find(p=>p.previousName===e.player);
 assert.ok(p||replacement?.replacementEvidence);
 if(e.status==='retain_review')assert.ok(p?.review||replacement?.replacementEvidence);
 if(e.status==='investigate_departure')assert.ok(replacement?.replacementEvidence||p);
 if(e.status==='retain_country_review')assert.ok(p.countryReview);
 if(e.status==='numbered_role_needed')assert.ok(['No source','Check role'].includes(p.roleStatus)||p.matchReview?.player===e.player);
 if(e.status==='retain_role_review')assert.equal(p.roleStatus,'Check role');
 for(const src of e.sources){assert.equal(new URL(src.url).protocol,'https:');assert.ok(src.date===null||src.date<=batch.checkedAt);}
}
const all=data.clubs.flatMap(c=>c.players);
assert.equal(data.clubs.length,92);assert.equal(all.length,1472);
assert.equal(all.filter(p=>p.official).length,924);
assert.equal(all.filter(p=>p.roleStatus==='Check role').length,5);
assert.equal(all.filter(p=>p.roleStatus==='No source').length,3);
assert.equal(all.filter(p=>p.review).length,3);
assert.equal(all.filter(p=>p.countryReview).length,1);
assert.equal(all.filter(p=>p.value==null).length,258);
assert.equal(all.filter(p=>p.value==null&&p.etv==null&&!p.estimates?.length).length,2);
assert.ok(data.clubs.every(c=>c.players.length===16));
const map=new Map([['swos-real-save-sentinel','unchanged']]),storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const old=saveCareer(storage,createCareer(oldData,'luton-town','S legacy QA',1230));const bytes=JSON.stringify([...map]);
assert.equal(JSON.stringify([...map]),bytes);saveCareer(storage,career);
assert.deepEqual(loadCareer(storage,old.careerId),old);
assert.equal(storage.getItem('swos-real-save-sentinel'),'unchanged');
for(const e of batch.positionReviews){
 assert.equal(loadCareer(storage,old.careerId).players.find(q=>q.clubId===e.clubId&&q.name===e.player).sourcePosition,e.fromPosition);
 assert.equal(loadCareer(storage,career.careerId).players.find(q=>q.clubId===e.clubId&&q.name===e.player).sourcePosition,e.toPosition);
}
console.log('Batch S: 17 detailed position decisions, 16 corrected game slots, 4 numbered official observations, seven pending reviews, archive and values unchanged, CSV provenance, 92x16, old/new save isolation verified.');
