import assert from 'node:assert/strict';
import fs from 'node:fs';
const research=JSON.parse(fs.readFileSync('data/kit-research-2026-27.json','utf8'));
const batch=JSON.parse(fs.readFileSync('data/kit-component-evidence-2026-11-18-batch-f.json','utf8'));
const complete=research.clubs.filter(c=>c.fullComponentsSourced).length;
assert.equal(research.season,'2026/27');
assert.equal(research.clubs.length,92);
assert.equal(new Set(research.clubs.map(c=>c.clubId)).size,92);
assert.equal(batch.previousComplete,64);
assert.equal(batch.newComplete,69);
assert.equal(batch.newlyComplete,5);
assert.equal(batch.entries.length,5);
assert.equal(new Set(batch.entries.map(e=>e.clubId)).size,5);
assert.ok(complete>=batch.newComplete);
for(const item of batch.entries){
 const club=research.clubs.find(c=>c.clubId===item.clubId);
 assert.ok(club&&club.fullComponentsSourced,'Missing researched club '+item.clubId);
 assert.equal(club.home.shorts,item.homeShorts,'Shorts mismatch '+item.clubId);
 assert.equal(club.home.socks,item.homeSocks,'Socks mismatch '+item.clubId);
 assert.equal(club.checkedAt,batch.checkedAt);
 assert.deepEqual(club.componentSources,item.componentSources);
 assert.ok(item.note.length>70&&item.sourceClassification.length>20);
 for(const uri of Object.values(item.componentSources))assert.match(uri,/^https:\/\/[^/\s]+\//);
 if(item.secondarySourceUrl)assert.match(item.secondarySourceUrl,/^https:\/\//);
}
for(const c of research.clubs)assert.equal(c.fullComponentsSourced,c.home.shorts!==null&&c.home.socks!==null,'Inconsistent full-kit status for '+c.clubId);
const guide=fs.readFileSync('dist/kit-guide-2026-27.html','utf8');
assert.ok(guide.includes(complete+'</strong><span>Full home component refs'));
assert.ok(guide.includes((92-complete)+'</strong><span>Full kits needing sources'));
for(const e of batch.entries){
 assert.ok(guide.includes('id="'+e.clubId+'"'),'Missing guide card '+e.clubId);
 assert.ok(guide.includes('href="'+e.componentSources.shorts+'"'),'Shorts evidence link missing '+e.clubId);
 assert.ok(guide.includes('href="'+e.componentSources.socks+'"'),'Socks evidence link missing '+e.clubId);
}
const csv=fs.readFileSync('dist/downloads/SWOS_Kits_2026-27.csv','utf8');
assert.ok(csv.includes('Shorts evidence URL')&&csv.includes('Socks evidence URL'));
console.log('SWOS kit evidence F: 5 2026/27 home kits source-checked; '+complete+' complete / '+(92-complete)+' pending.');

for(const p of batch.partial){const c=research.clubs.find(x=>x.clubId===p.clubId);assert.equal(c.home[p.component],p.value);assert.equal(c.componentSources[p.component],p.url);assert.equal(c.fullComponentsSourced,c.home.shorts!==null&&c.home.socks!==null);}
for(const p of batch.leads){const c=research.clubs.find(x=>x.clubId===p.clubId);assert.equal(c.componentResearchLead??c.previousResearchLead,p.url);if(c.fullComponentsSourced){assert.ok(c.checkedAt>batch.checkedAt);assert.ok(c.componentSources.shorts&&c.componentSources.socks)}else assert.ok(c.home.shorts===null||c.home.socks===null);}
const resolved=JSON.parse(fs.readFileSync('data/kit-component-evidence-2026-12-21-batch-r.json','utf8')).entries.find(e=>e.clubId===batch.conflict.clubId);
assert.ok(resolved.previousNote.startsWith('REVIEW:'));
assert.deepEqual(research.clubs.find(c=>c.clubId===batch.conflict.clubId).home,resolved.home);
assert.equal(research.clubs.find(c=>c.clubId===batch.conflict.clubId).fullComponentsSourced,false);
