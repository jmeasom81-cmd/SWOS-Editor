import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const path='data/kit-component-evidence-2026-12-21-batch-r.json';
const r=read(path), k=read('data/kit-research-2026-27.json'), m=read('dist/manager/data.json');
assert.deepEqual(read('dist/'+path),r);
assert.deepEqual(read('dist/data/kit-research-2026-27.json'),k);
assert.equal(r.previousFullKits,86);assert.equal(r.newFullKits,88);
assert.equal(r.entries.length,6);assert.equal(r.pending.length,4);
assert.equal(k.clubs.length,92);assert.equal(m.clubs.length,92);assert.ok(m.clubs.every(c=>c.players.length===16));
assert.equal(k.clubs.filter(c=>c.fullComponentsSourced).length,88);
assert.equal(m.clubs.filter(c=>c.kit.complete).length,88);
const expected={'bromley':[1,null],'cheltenham-town':[1,4],'crawley-town':[4,null],'salford-city':[3,3],'walsall':[1,null],'york-city':[5,null]};
const csv=fs.readFileSync('dist/downloads/SWOS_Kits_2026-27.csv','utf8'), pending=fs.readFileSync('dist/downloads/SWOS_Kits_Pending_2026-27.csv','utf8'), guide=fs.readFileSync('dist/kit-guide-2026-27.html','utf8');
let filled=0;
for(const e of r.entries){
 const c=k.clubs.find(x=>x.clubId===e.clubId), b=m.clubs.find(x=>x.id===e.clubId);
 assert.deepEqual([e.home.shorts,e.home.socks],expected[e.clubId]);
 assert.deepEqual(c.home,e.home);assert.deepEqual(c.componentSources,e.componentSources);
 assert.deepEqual(b.kit.components,e.componentSources);assert.equal(c.fullComponentsSourced,e.complete);assert.equal(b.kit.complete,e.complete);
 assert.equal(c.checkedAt,r.checkedAt);assert.equal(e.coverageDate,null);assert.ok(e.corroborationDate<=r.checkedAt);
 for(const key of ['shorts','socks']){
  if(e.previousHome[key]===null&&e.home[key]!==null)filled++;
  if(e.home[key]===null){assert.equal(e.componentSources[key],undefined);assert.ok(pending.includes(c.sourceUrl));continue;}
  assert.equal(new URL(e.componentSources[key]).protocol,'https:');assert.ok(csv.includes(e.componentSources[key]));assert.ok(guide.includes(e.componentSources[key].replaceAll('&','&amp;')));
  assert.equal(b.kit[key],k.swosPalette.find(p=>p.id===e.home[key]).name);
 }
 for(const url of [e.shirtSource,...e.corroboration])assert.equal(new URL(url).protocol,'https:');
 if(e.clubId==='bromley'){assert.deepEqual([e.previousHome.type,e.previousHome.shirt1,e.previousHome.shirt2],[2,4,2]);assert.deepEqual([e.home.type,e.home.shirt1,e.home.shirt2],[0,1,1]);assert.ok(e.previousNote.startsWith('REVIEW:'));assert.equal(c.sourceUrl,e.shirtSource);}
 else for(const key of ['type','shirt1','shirt2'])assert.equal(e.previousHome[key],e.home[key]);
}
assert.equal(filled,7);
assert.deepEqual(r.pending.map(e=>e.clubId).sort(),['bromley','crawley-town','walsall','york-city']);
assert.ok(r.pending.every(e=>e.unknownComponents.length===1&&e.unknownComponents[0]==='socks'));
console.log('Batch R: seven new components, Bromley shirt corrected, 88/92 full kits, four sock gaps preserved; all evidence/export checks passed.');
