import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCareer,validateCareer} from '../manager/engine.mjs';
import {saveCareer,loadCareer} from '../manager/save.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const file='data/database-evidence-2026-12-22-batch-u.json',pack=read(file),data=read('dist/manager/data.json'),archive=read('data/master-2026-27.json');
assert.deepEqual(read('dist/'+file),pack);
const all=data.clubs.flatMap(c=>c.players);
const find=(id,n)=>data.clubs.find(c=>c.id===id).players.find(p=>p.name===n);
const raw=(id,n)=>archive.clubs.find(c=>c.clubId===id).players.find(p=>p.player===n);
const lines=fs.readFileSync('dist/manager/research.csv','utf8').replace(/^\ufeff/,'').split('\r\n');
const fields=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
const headers=fields(lines[0]),rows=lines.slice(1).map(fields);
const row=(id,name)=>rows.find(r=>r[headers.indexOf('Club')]===data.clubs.find(c=>c.id===id).name&&r[headers.indexOf('Player')]===name);
function source(s){assert.equal(new URL(s.url).protocol,'https:');assert.ok(s.date===null||s.date<=pack.checkedAt);}
const before=structuredClone(data);
assert.equal(pack.replacements.length,2);
assert.deepEqual(pack.replacements.map(e=>[e.outgoing.name,e.incoming.name,e.incoming.shirt]),[['Kieran Wilson','Danny Rose',32],['Greg Docherty','Oliver Skipp',34]]);
for(const e of pack.replacements){
 const {clubId,outgoing:o,incoming:i}=e,p=find(clubId,i.name),a=raw(clubId,o.name),r=row(clubId,i.name);
 assert.equal(find(clubId,o.name),undefined);assert.equal(all.filter(q=>q.name===i.name).length,1);
 assert.deepEqual(p.replacementEvidence,e);assert.equal(p.previousName,o.name);assert.equal(p.previousShirt,o.shirt);assert.equal(p.previousValue,a.marketValueM);assert.equal(p.previousNationality,a.nationality);
 for(const k of ['name','shirt','position','nationality','age'])assert.equal(p[k],i[k]);
 assert.equal(p.value,null);assert.equal(p.review,'');assert.equal(p.sourceLinked,true);assert.equal(p.etv,e.etv.amount);assert.deepEqual(p.etvEvidence,e.etv);
 assert.equal(e.etv.classification,'model_estimate');assert.equal(e.etv.currency,'EUR');assert.ok(e.etv.providerDate);
 assert.ok(!p.performance&&!p.estimates);assert.equal(p.departureUrl,e.departure.url);
 if(e.classification==='corroborated_match_replacement'){assert.equal(p.official,null);assert.equal(p.roleStatus,'Corroborated match role');assert.equal(e.numberSources.length,2);}
 else {assert.equal(p.official.shirt,i.shirt);assert.equal(p.official.url,e.squad.url);assert.equal(p.roleStatus,'Club group matches');}
 for(const s of [e.squad,e.countryRole,e.datedMembership,e.departure,...e.crossChecks,...(e.numberSources??[])])source(s);
 assert.deepEqual(JSON.parse(r[headers.indexOf('Replacement or number evidence JSON')]),e);assert.equal(r[headers.indexOf('Previous GBP millions')],'');assert.equal(r[headers.indexOf('ETV classification')],'model_estimate');
 const old=before.clubs.find(c=>c.id===clubId).players.find(p=>p.name===i.name);
 Object.assign(old,{name:o.name,shirt:o.shirt,nationality:o.nationality,position:o.position,age:a.age??null,value:o.gbpMillions,etv:null});delete old.profile;
}
assert.equal(pack.corroboratedMatchReviews.length,7);
assert.equal(pack.corroboratedMatchReviews.filter(e=>e.fromPosition!==undefined).length,2);
for(const e of pack.corroboratedMatchReviews){
 const p=find(e.clubId,e.player),a=raw(e.clubId,e.player),r=row(e.clubId,e.player);
 assert.equal(p.shirt,e.toShirt);assert.equal(p.shirt,a.shirt);
 assert.equal(p.position,e.position);assert.equal(p.previousPosition??p.position,a.position);
 assert.equal(p.nationality,a.nationality);assert.equal(p.value,a.marketValueM);
 assert.equal(p.review,'');assert.equal(p.roleStatus,'Corroborated match role');assert.deepEqual(p.official,e.previousOfficial??null);
 assert.deepEqual(p.matchReview,{...e,checkedAt:pack.checkedAt});
 assert.deepEqual(JSON.parse(r[headers.indexOf('Corroborated match evidence JSON')]),p.matchReview);
 for(const s of [e.firstParty,e.roleSource,...e.numberSources])source(s);
 const old=before.clubs.find(c=>c.id===e.clubId).players.find(p=>p.name===e.player);old.position=e.fromPosition??e.position;
}
assert.equal(data.clubs.length,92);assert.equal(all.length,1472);assert.ok(data.clubs.every(c=>c.players.length===16));
assert.equal(all.filter(p=>p.official).length,924);assert.equal(all.filter(p=>p.matchReview).length,15);
assert.equal(all.filter(p=>p.sourceLinked).length,1471);assert.equal(all.filter(p=>p.review).length,3);
assert.equal(all.filter(p=>['Check role','No source'].includes(p.roleStatus)).length,8);
assert.equal(all.filter(p=>p.value==null).length,258);assert.equal(all.filter(p=>p.performance?.some(r=>r.bonus)).length,149);
assert.equal(all.filter(p=>p.value==null&&p.etv==null&&!p.estimates?.length).length,2);
for(const e of pack.pendingReviews){const p=find(e.clubId,e.player);assert.ok(p);assert.ok(p.review||['Check role','No source'].includes(p.roleStatus));for(const s of e.sources)source(s);}
for(const e of pack.kitReviews){assert.equal(data.clubs.find(c=>c.id===e.clubId).kit.socks,'Unconfirmed');source(e.source);}
const map=new Map([['real-save-sentinel','preserved']]),storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const old=saveCareer(storage,createCareer(before,'charlton-athletic','U old roster',2101)),current=saveCareer(storage,createCareer(data,'charlton-athletic','U new roster',2102));
validateCareer(current);assert.deepEqual(loadCareer(storage,old.careerId),old);assert.equal(map.get('real-save-sentinel'),'preserved');
for(const e of pack.replacements){assert.ok(old.players.some(p=>p.name===e.outgoing.name&&p.clubId===e.clubId));assert.ok(current.players.some(p=>p.name===e.incoming.name&&p.clubId===e.clubId&&p.sourceValue===null));}
console.log('Batch U: two club-confirmed departures/replacements, five role decisions, two match-number retentions, evidence exported, no price promotion, 92x16 and old-save isolation verified.');
