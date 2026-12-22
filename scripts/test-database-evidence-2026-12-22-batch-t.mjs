import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCareer,validateCareer} from '../manager/engine.mjs';
import {saveCareer,loadCareer} from '../manager/save.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const path='data/database-evidence-2026-12-22-batch-t.json',pack=read(path),data=read('dist/manager/data.json'),archive=read('data/master-2026-27.json');
assert.deepEqual(read('dist/'+path),pack);
assert.equal(pack.corroboratedMatchReviews.length,8);
const changed=pack.corroboratedMatchReviews.filter(e=>e.fromShirt!==e.toShirt);
assert.deepEqual(changed.map(e=>[e.player,e.fromShirt,e.toShirt]),[['Ruben Rodrigues',27,20],['Sam Bell',20,11],['Josh Edwards',16,3]]);
const all=data.clubs.flatMap(c=>c.players),find=(id,n)=>data.clubs.find(c=>c.id===id).players.find(p=>p.name===n);
const oldData=structuredClone(data);
const lines=fs.readFileSync('dist/manager/research.csv','utf8').replace(/^\ufeff/,'').split('\r\n');
const fields=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
const header=fields(lines[0]),rows=lines.slice(1).map(fields);
for(const e of pack.corroboratedMatchReviews){
 const p=find(e.clubId,e.player),raw=archive.clubs.find(c=>c.clubId===e.clubId).players.find(q=>q.player===e.player);
 assert.equal(raw.shirt,e.fromShirt);assert.equal(p.shirt,e.toShirt);assert.equal(p.previousShirt??p.shirt,e.fromShirt);
 assert.equal(p.position,raw.position);assert.equal(p.position,e.position);
 assert.equal(p.nationality,raw.nationality);assert.equal(p.value,raw.marketValueM);
 assert.equal(p.roleStatus,'Corroborated match role');assert.equal(p.review,'');assert.equal(p.official,null);
 assert.equal(p.squadUrl,e.firstParty.url);assert.equal(p.sourceLinked,true);
 assert.deepEqual(p.matchReview,{...e,checkedAt:pack.checkedAt});
 assert.equal(e.firstParty.kind,'club');assert.ok(e.firstParty.date);assert.ok(e.numberSources.length>=2);
 for(const src of [e.firstParty,e.roleSource,...e.numberSources]){assert.equal(new URL(src.url).protocol,'https:');assert.ok(src.date===null||src.date<=pack.checkedAt);}
 const c=data.clubs.find(c=>c.id===e.clubId);assert.equal(c.players.filter(q=>q.shirt===e.toShirt).length,1);
 const r=rows.find(r=>r[header.indexOf('Club')]===c.name&&r[header.indexOf('Player')]===e.player);
 assert.deepEqual(JSON.parse(r[header.indexOf('Corroborated match evidence JSON')]),p.matchReview);
 assert.equal(r.length,header.length);
 const old=oldData.clubs.find(q=>q.id===e.clubId).players.find(q=>q.name===e.player);old.shirt=e.fromShirt;
}
assert.equal(pack.pendingReviews.length,4);
for(const e of pack.pendingReviews){const prior=find(e.clubId,e.player);const next=data.clubs.find(c=>c.id===e.clubId).players.find(p=>p.previousName===e.player);assert.ok(prior?.review||prior?.matchReview?.previousReview||next?.replacementEvidence);for(const s of e.sources){assert.equal(new URL(s.url).protocol,'https:');assert.ok(s.date===null||s.date<=pack.checkedAt);}}
assert.equal(pack.kitReviews.length,4);
for(const e of pack.kitReviews){const c=data.clubs.find(c=>c.id===e.clubId);assert.equal(c.kit.complete,false);assert.equal(c.kit.socks,'Unconfirmed');assert.equal(new URL(e.source.url).protocol,'https:');}
assert.equal(data.clubs.length,92);assert.ok(data.clubs.every(c=>c.players.length===16));assert.equal(all.length,1472);
assert.equal(all.filter(p=>p.official).length,924);assert.equal(all.filter(p=>p.matchReview).length,15);
assert.equal(all.filter(p=>p.sourceLinked).length,1471);assert.equal(all.filter(p=>p.review).length,3);
assert.equal(all.filter(p=>['Check role','No source'].includes(p.roleStatus)).length,8);
assert.equal(all.filter(p=>p.value==null).length,258);assert.equal(all.filter(p=>p.performance?.some(r=>r.bonus)).length,149);
const map=new Map([['real-save-sentinel','preserved']]),storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const before=saveCareer(storage,createCareer(oldData,'bolton-wanderers','T old',1421));
const current=saveCareer(storage,createCareer(data,'bolton-wanderers','T new',1422));validateCareer(current);
assert.deepEqual(loadCareer(storage,before.careerId),before);assert.equal(map.get('real-save-sentinel'),'preserved');
console.log('Batch T: 3 corroborated shirt corrections, 8 role confirmations (6 prior reviews), separately classified evidence, archive and saves preserved; CSV and 92x16 passed.');
