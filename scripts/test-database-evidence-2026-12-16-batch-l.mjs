import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCareer,validateCareer} from '../manager/engine.mjs';
import {saveCareer,loadCareer} from '../manager/save.mjs';

const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const file='data/database-evidence-2026-12-16-batch-l.json';
const batch=read(file);
const nextFile='data/database-evidence-2026-12-17-batch-m.json';
const next=read(nextFile);
const thirdFile='data/database-evidence-2026-12-17-batch-n.json';
const third=read(thirdFile);
const fourthFile="data/database-evidence-2026-12-18-batch-o.json";
const fourth=read(fourthFile);
const kitQ=read('data/kit-component-evidence-2026-12-20-batch-q.json');
const kitR=read('data/kit-component-evidence-2026-12-21-batch-r.json');
const kitResolved=id=>kitQ.entries.some(e=>e.clubId===id)||kitR.entries.some(e=>e.clubId===id&&e.complete);
const archive=read('data/master-2026-27.json');
const audit=read('dist/data/source-audit-2026-27.json');
const data=read('dist/manager/data.json');
const roster=data.clubs.flatMap(c=>c.players.map(p=>({...p,clubId:c.id})));
const find=(id,name)=>data.clubs.find(c=>c.id===id).players.find(p=>p.name===name);
const before=structuredClone(data);
const career=createCareer(data,'wrexham','New selection QA',214);
validateCareer(career);
assert.equal(batch.replacements.length,7);
assert.equal(batch.shirtCorrections.length,1);
assert.equal(batch.performanceObservations.length,1);
assert.deepEqual(read('dist/'+file),batch);
assert.deepEqual(read('dist/'+nextFile),next);
assert.equal(next.replacements.length,4);
assert.deepEqual(read('dist/'+thirdFile),third);
assert.equal(third.replacements.length,5);
assert.equal(third.shirtCorrections.length,0);
assert.equal(third.pendingReviews.length,4);
assert.equal(third.performanceObservations.length,5);
assert.equal(third.performanceObservations.filter(o=>o.alternateNarrativeTotals).length,3);
for(const o of third.performanceObservations){
 assert.equal(o.season,'2026/27');
 assert.ok(['Championship','League Two'].includes(o.competitionScope));
 assert.equal(new URL(o.source.url).hostname,'theanalyst.com');
 assert.ok(o.lastMatchMentioned<=third.checkedAt);
 assert.equal(o.calibrationEligible,false);
 assert.ok(!find(o.clubId,o.player).performance);
}
for(const r of third.pendingReviews){
 assert.equal(r.status,'retain_review');
 const superseded=[...fourth.replacements,...read('data/database-evidence-2026-12-22-batch-u.json').replacements].find(e=>e.clubId===r.clubId&&e.outgoing.name===r.player);
 if(superseded){assert.ok(!find(r.clubId,r.player));assert.ok(find(r.clubId,superseded.incoming.name));}else {const player=find(r.clubId,r.player);assert.ok(player.review||player.matchReview?.previousReview);}
 for(const source of r.sources){
  assert.equal(new URL(source.url).protocol,'https:');
  assert.ok(source.date===null||source.date<=third.checkedAt);
 }
}
assert.equal(next.shirtCorrections.length,0);
assert.equal(next.kitReviews.length,7);
for(const r of next.kitReviews){
 assert.equal(r.status,'unresolved');
 assert.equal(new URL(r.url).protocol,'https:');
 if(r.crossCheck)assert.equal(new URL(r.crossCheck).protocol,'https:');
 assert.equal(data.clubs.find(c=>c.id===r.clubId).kit.complete,kitResolved(r.clubId));
}
assert.equal(archive.clubs.length,92);
assert.equal(data.clubs.length,92);
assert.ok(data.clubs.every(c=>c.players.length===16));
const csv=fs.readFileSync('dist/manager/research.csv','utf8').replace(/^\ufeff/,'').split('\r\n');
assert.equal(csv.length,1473);
const fields=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
const header=fields(csv[0]);
for(const pack of [batch,next,third,fourth])for(const e of pack.replacements){
 const {clubId,outgoing:o,incoming:i,etv}=e;
 const a=audit.players.find(p=>p.clubId===clubId&&p.player===o.name);
 const raw=archive.clubs.find(c=>c.clubId===clubId).players.find(p=>p.player===o.name);
 assert.equal(a.marketValueM,o.gbpMillions);
 assert.equal(raw.marketValueM,o.gbpMillions);
 assert.equal(a.shirt,o.shirt);
 assert.equal(a.position,o.position);
 assert.equal(a.nationality,o.nationality);
 assert.equal(a.membershipReviewStatus??null,o.review);
 assert.ok(!find(clubId,o.name),'Old identity remains in same club');
 const p=find(clubId,i.name);
 assert.equal(roster.filter(q=>q.name===i.name).length,1);
 assert.equal(data.clubs.find(c=>c.id===clubId).players.filter(q=>q.shirt===i.shirt).length,1);
 assert.deepEqual(p.replacementEvidence,e);
 assert.equal(p.previousValue,o.gbpMillions);
 assert.equal(p.previousName,o.name);
 assert.equal(p.previousNationality,o.nationality);
 assert.equal(p.previousShirt??p.shirt,o.shirt);
 for(const k of ['name','shirt','position','nationality','age'])assert.equal(p[k],i[k]);
 assert.equal(p.value,null);
 assert.equal(p.etv,etv.amount);
 assert.equal(p.etvEvidence.classification,'model_estimate');
 assert.equal(p.etvEvidence.currency,'EUR');
 assert.equal(p.etvEvidence.providerDate,etv.providerDate);
 assert.equal(p.estimateStatus,undefined);
 assert.ok(!p.performance&&!p.estimates);
 assert.equal(p.seasonRole,null);
 assert.equal(p.nationCode,null);
 assert.equal(p.review,'');
 assert.equal(p.sourceLinked,true);
 assert.equal(p.roleStatus,'Club group matches');
 assert.equal(p.official.shirt,i.shirt);
 assert.equal(p.squadUrl,e.squad.url);
 assert.equal(p.departureUrl,e.departure.url);
 assert.equal(p.followUp.sourceUrl,e.datedMembership.url);
 assert.ok(e.datedMembership.date<=pack.checkedAt);
 const selected=career.players.find(q=>q.clubId===clubId&&q.name===i.name);
 assert.ok(selected);
 assert.equal(selected.sourceValue,null);
 assert.equal(selected.fee,Math.round(etv.amount*.846328)); // existing game conversion, not a published fee
 assert.equal(selected.age,i.age);
 assert.equal(selected.nationality,i.nationality);
 const r=csv.slice(1).map(fields).find(row=>row[header.indexOf('Club')]===data.clubs.find(c=>c.id===clubId).name&&row[header.indexOf('Player')]===i.name);
 assert.ok(r);
 assert.equal(r.length,header.length);
 assert.equal(r[header.indexOf('Previous GBP millions')],'');
 assert.equal(r[header.indexOf('Archived outgoing GBP millions')],o.gbpMillions==null?'':String(o.gbpMillions));
 assert.equal(r[header.indexOf('ETV EUR')],String(etv.amount));
 assert.equal(r[header.indexOf('Checked')],etv.checkedAt);
 assert.equal(r[header.indexOf('ETV provider date (if confirmed)')],etv.providerDate??'');
 assert.equal(r[header.indexOf('ETV classification')],'model_estimate');
 assert.deepEqual(JSON.parse(r[header.indexOf('Replacement or number evidence JSON')]),e);
 // Restore outgoing record in a synthetic pre-batch career fixture. This exercises
 // the actual persistence API without touching the user's localStorage.
 const q=before.clubs.find(c=>c.id===clubId).players.find(q=>q.name===i.name);
 Object.assign(q,{name:o.name,shirt:o.shirt,nationality:o.nationality,position:o.position,age:raw.age??null,value:o.gbpMillions,etv:null,sourceLinked:false});
 delete q.profile;
}
for(const e of batch.shirtCorrections){
 const p=find(e.clubId,e.player);
 assert.equal(p.previousShirt,e.from);
 assert.equal(p.shirt,e.to);
 assert.equal(p.numberEvidence.sheet.url,e.sheet.url);
 assert.equal(p.followUp.sourceUrl,e.roleEvidence.url);
 assert.equal(p.official.country,null);
 assert.equal(p.review,'');
 const a=archive.clubs.find(c=>c.clubId===e.clubId).players.find(p=>p.player===e.player);
 assert.equal(a.shirt,e.from);
 assert.equal(p.value,a.marketValueM);
 assert.equal(p.nationality,a.nationality);
 before.clubs.find(c=>c.id===e.clubId).players.find(p=>p.name===e.player).shirt=e.from;
}
assert.equal(roster.filter(p=>p.review).length,3);
assert.equal(roster.filter(p=>p.official).length,924);
assert.equal(roster.filter(p=>p.sourceLinked).length,1471);
assert.equal(roster.filter(p=>p.value===null).length,258);
assert.equal(archive.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
assert.equal(find('derby-county','Alex Mowatt').etvEvidence.providerDate,'2026-12-01');
assert.equal(find('west-bromwich-albion','Barney Stewart').nationality,'Scotland');
assert.equal(batch.performanceObservations[0].savePct,70);
assert.ok(!find('wrexham','Anthony Patterson').performance,'Unscoped club stats must not be calibrated');
// Burnley's dated first-party match evidence is newer than its stale list.
assert.equal(find('burnley','Anel Ahmedhodžić').shirt,15);
assert.equal(find('burnley','Reo Hatate').shirt,5);
assert.equal(find('burnley','Andréas Hountondji').shirt,17);
assert.equal(find('burnley','Jamie Vardy').shirt,9);
assert.equal(find('burnley','Jamie Vardy').etvEvidence.providerDate,'2026-12-01');
assert.equal(find('burnley','Reo Hatate').age,29);
assert.equal(next.performanceObservations[0].minutes,667);
assert.equal(next.performanceObservations[0].competitionScope,null);
assert.ok(!find('burnley','Andréas Hountondji').performance,'Unscoped club stats must not be calibrated');
assert.equal(new Set(data.clubs.find(c=>c.id==='burnley').players.map(p=>p.shirt)).size,16);
assert.deepEqual(read('dist/'+fourthFile),fourth);
assert.equal(fourth.replacements.length,4);
assert.equal(fourth.replacements.filter(e=>e.discoveredDeparture).length,3);
assert.equal(fourth.replacements.filter(e=>e.etv.providerDate).length,3);
assert.equal(fourth.roleObservations.length,7);
for(const e of fourth.roleObservations){
 const p=find(e.clubId,e.player), a=audit.players.find(q=>q.clubId===e.clubId&&q.player===e.player);
 assert.deepEqual(p.roleEvidence,e);
 assert.equal(p.official.name,e.publishedName);
 assert.equal(p.official.role,e.role);
 assert.equal(p.shirt,a.shirt);assert.equal(p.position,a.position);
 assert.equal(p.nationality,a.nationality);assert.equal(p.value,a.marketValueM);
 assert.equal(p.roleStatus,'Club group matches');
 assert.equal(p.followUp.evidenceDate,e.datedMembership.date);
 const r=csv.slice(1).map(fields).find(row=>row[header.indexOf('Club')]===data.clubs.find(c=>c.id===e.clubId).name&&row[header.indexOf('Player')]===e.player);
 assert.deepEqual(JSON.parse(r[header.indexOf('Broad role evidence JSON')]),e);
}
assert.equal(fourth.countryCorrections.length,1);
for(const e of fourth.countryCorrections){
 const p=find(e.clubId,e.player),a=audit.players.find(q=>q.clubId===e.clubId&&q.player===e.player);
 assert.equal(a.nationality,e.from);assert.equal(p.nationality,e.to);
 assert.deepEqual(p.countryEvidence,e);assert.equal(p.countryReview,false);
 before.clubs.find(c=>c.id===e.clubId).players.find(q=>q.name===e.player).nationality=e.from;
 const r=csv.slice(1).map(fields).find(row=>row[header.indexOf('Club')]===data.clubs.find(c=>c.id===e.clubId).name&&row[header.indexOf('Player')]===e.player);
 assert.deepEqual(JSON.parse(r[header.indexOf('Football affiliation correction evidence JSON')]),e);
}
assert.equal(fourth.pendingReviews.length,6);
for(const e of fourth.pendingReviews){
 const c=data.clubs.find(c=>c.id===e.clubId);assert.ok(c);
 for(const source of e.sources){assert.equal(new URL(source.url).protocol,'https:');assert.ok(source.date===null||source.date<=fourth.checkedAt);}
 if(e.status==='kit_unresolved')assert.equal(c.kit.complete,kitResolved(e.clubId));
 else if(e.status==='retain_review'){const p=find(e.clubId,e.player);assert.ok(p?.review||p?.countryReview||c.players.some(p=>p.previousName===e.player&&p.replacementEvidence));}
 else {assert.equal(e.status,'investigate_departure');assert.ok(find(e.clubId,e.player)||data.clubs.find(c=>c.id===e.clubId).players.some(p=>p.previousName===e.player&&p.replacementEvidence));}
}
assert.equal(fourth.performanceObservations.length,2);
for(const e of fourth.performanceObservations){assert.equal(e.calibrationEligible,false);assert.ok(!find(e.clubId,e.player).performance);}
const map=new Map([['swos-real-save-sentinel','unchanged']]);
const storage={get length(){return map.size},key(i){return [...map.keys()][i]},getItem(k){return map.get(k)??null},setItem(k,v){map.set(k,v)}};
const old=saveCareer(storage,createCareer(before,'wrexham','Older selection QA',213));
const bytes=JSON.stringify([...map]);
assert.ok(old.players.some(p=>p.clubId==='wrexham'&&p.name==='Arthur Okonkwo'));
assert.ok(old.players.some(p=>p.clubId==='burnley'&&p.name==='Lyle Foster'));
assert.ok(career.players.some(p=>p.clubId==='burnley'&&p.name==='Jamie Vardy'));
assert.ok(old.players.some(p=>p.clubId==='port-vale'&&p.name==='Mason Terry'));
assert.ok(career.players.some(p=>p.clubId==='port-vale'&&p.name==='Marko Marosi'));
assert.ok(career.players.some(p=>p.clubId==='blackburn-rovers'&&p.name==='Sam Morsy'));
assert.deepEqual(loadCareer(storage,old.careerId),old);
assert.equal(JSON.stringify([...map]),bytes);
saveCareer(storage,career);
assert.deepEqual(loadCareer(storage,old.careerId),old);
assert.equal(storage.getItem('swos-real-save-sentinel'),'unchanged');
assert.equal(loadCareer(storage,old.careerId).players.find(p=>p.name==='Rico Henry').nationality,'England');
assert.equal(loadCareer(storage,career.careerId).players.find(p=>p.name==='Rico Henry').nationality,'Jamaica');
assert.ok(loadCareer(storage,career.careerId).players.some(p=>p.clubId==='wrexham'&&p.name==='Anthony Patterson'));
console.log('Batches L/M/N/O: 20 replacement identities, 1 corrected shirt, 7 broad roles, 1 affiliation change, 20 separate EUR model estimates, all 92x16 selections, old-career isolation, archival values and complete evidence URLs verified.');
