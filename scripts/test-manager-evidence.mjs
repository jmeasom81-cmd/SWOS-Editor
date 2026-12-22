import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCareer,validateCareer} from '../manager/engine.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const data=read('dist/manager/data.json');
const audit=read('dist/data/source-audit-2026-27.json');
const pack=read('data/manager-squads-2026-12-16.json');
const stats=read('data/manager-performance-2026-12-16.json');
const kits=read('data/kit-component-evidence-2026-12-16-batch-i.json');
const db=data.clubs.flatMap(c=>c.players);
const norm=s=>s.normalize('NFD').toLowerCase().replaceAll('ı','i').replaceAll('ø','o').replaceAll('ß','ss').replace(/[^a-z0-9]/g,'');
const find=(id,name)=>data.clubs.find(c=>c.id===id).players.find(p=>p.name===name);
const link=url=>assert.equal(new URL(url).protocol,'https:');
for(const k of kits.entries){
 const c=data.clubs.find(c=>c.id===k.clubId);
 assert.equal(c.kit.complete,true);
 assert.deepEqual(c.kit.components,k.componentSources);
 for(const url of [...Object.values(k.componentSources),...k.corroboration])link(url);
}
assert.ok(data.clubs.filter(c=>c.kit.complete).length>=81);
assert.equal(pack.clubs.length,59);
assert.equal(db.filter(p=>p.official).length,924);
for(const c of pack.clubs){
 link(c.url);
 for(const [player,name,shirt,role,country] of c.rows){
  const p=find(c.id,player);
  assert.deepEqual(p.official,{name,role,shirt,country,url:c.url,checked:pack.checkedAt});
  if(norm(player)!==norm(name))link(pack.aliases.find(a=>a[0]===player)[1]);
  if(p.shirt!==shirt)assert.ok(p.review.startsWith('Check number')||(p.matchReview?.previousOfficial?.shirt===shirt&&p.matchReview.toShirt===p.shirt));
 }
}
const career=createCareer(data,'tranmere-rovers','Evidence QA',17);
validateCareer(career);
for(const c of data.clubs){
 const rows=audit.players.filter(p=>p.clubId===c.id);
 assert.equal(c.players.length,16);
 for(const [i,p] of c.players.entries()){
  const old=rows[i];
  assert.equal(p.previousName??p.name,old.player);
  assert.equal(p.previousPosition??p.position,old.position);
  assert.equal(p.previousShirt??p.shirt,old.shirt);
  if(p.replacementEvidence){assert.equal(p.previousValue,old.marketValueM);assert.equal(p.value,null)}else assert.equal(p.value,old.marketValueM);
  if(!p.previousName)assert.equal(p.countryEvidence?.from??p.nationality,old.nationality);
  if(p.previousShirt||p.previousName){
   assert.equal(c.players.filter(t=>t.shirt===p.shirt).length,1);
   if(p.matchReview){assert.equal(p.shirt,p.matchReview.toShirt);assert.equal(p.squadUrl,p.matchReview.firstParty.url);assert.equal(p.official,null);}
   else if(p.replacementEvidence?.classification==='corroborated_match_replacement'){assert.equal(p.official,null);assert.equal(p.shirt,p.replacementEvidence.incoming.shirt);assert.equal(p.squadUrl,p.replacementEvidence.squad.url);}
   else {assert.equal(p.shirt,p.official.shirt);assert.equal(p.squadUrl,p.official.url);}
   link(p.changeUrl);
  }
  if(p.previousPosition!==undefined&&!p.positionEvidence&&!p.matchReview)assert.equal(p.official.role,'M');
  if(p.estimates)for(const e of p.estimates){assert.equal(p.value,null);assert.equal(p.etv,null);assert.ok(e.eur>0);link(e.url)}
 }
}
assert.equal(db.filter(p=>p.previousShirt).length,29);
assert.equal(db.filter(p=>p.previousPosition!==undefined).length,27);
assert.deepEqual(db.filter(p=>p.countryReview).map(p=>p.name).sort(),['Chuba Akpom']);
assert.equal(db.filter(p=>p.review).length,3);
assert.equal(db.filter(p=>p.roleStatus==='No source').length,3);
assert.equal(db.filter(p=>p.roleStatus==='Check role').length,5);
assert.equal(db.filter(p=>p.estimates?.length).length,77);
assert.deepEqual(db.filter(p=>p.value==null&&p.etv==null&&!p.estimates?.length).map(p=>p.name).sort(),['George Williams','Jay Snook']);
const keeper=find('tranmere-rovers','Coniah Boyce-Clarke');
assert.equal(keeper.previousName,'Joe Murphy');
assert.equal(keeper.position,0);assert.equal(keeper.age,null);
assert.equal(keeper.estimates[0].eur,125000);
assert.equal(career.players.find(p=>p.name===keeper.name).fee,80000);
assert.equal(career.players.filter(p=>p.name===keeper.name).length,1);
assert.ok(!career.players.some(p=>p.name==='Joe Murphy'));
assert.equal(stats.rows.length,686);
const counts=new Map();
for(const p of db)counts.set(norm(p.name),(counts.get(norm(p.name))||0)+1);
for(const [id,name,code,reported,sample,value] of stats.rows){
 const source=stats.sources.find(s=>s.id===code);
 link(source.url);
 assert.equal(new URL(source.url).hostname,'www.fotmob.com');
 const p=find(id,name);
 assert.equal(norm(reported),norm(name));
 assert.equal(counts.get(norm(name)),1);
 assert.ok(!p.review);
 const row=p.performance.find(r=>r.url===source.url);
 assert.equal(row.value,value);assert.equal(row.sample,sample);
 assert.ok(Number.isInteger(row.bonus)&&row.bonus>=0&&row.bonus<=2);
 if(code!=='3g')assert.equal(p.shirt,p.official.shirt);
}
assert.equal(db.filter(p=>p.performance).length,409);
assert.equal(db.filter(p=>p.performance?.some(r=>r.bonus)).length,149);
assert.equal(find('man-city','Erling Haaland').profile.finishing,96);
assert.equal(find('man-city','Erling Haaland').performance.find(r=>r.metric==='goals90').bonus,0);
assert.equal(find('crystal-palace','Jean-Philippe Mateta').performance.find(r=>r.metric==='goals90').bonus,2);
assert.equal(find('brentford','Callum Wilson').performance.find(r=>r.metric==='goals90').bonus,0);
console.log('Manager evidence checked across 92 clubs, 924 official rows, 686 observations, 149 model adjustments and no value promotions.');
