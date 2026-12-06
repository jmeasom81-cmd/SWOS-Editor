import assert from 'node:assert/strict';
import fs from 'node:fs';
const r=JSON.parse(fs.readFileSync('data/kit-research-2026-27.json'));
const b=JSON.parse(fs.readFileSync('data/kit-component-evidence-2026-12-06-batch-g.json'));
const page=fs.readFileSync('dist/kit-guide-2026-27.html','utf8');
assert.equal(b.season,r.season);assert.equal(b.newlyComplete,2);assert.equal(b.entries.length,2);
assert.equal(b.previousComplete+b.newlyComplete,b.newComplete);
assert.equal(new Set(b.entries.map(e=>e.clubId)).size,2);
const complete=r.clubs.filter(c=>c.fullComponentsSourced).length;
assert.ok(complete>=b.newComplete);
for(const e of b.entries){
 const c=r.clubs.find(c=>c.clubId===e.clubId);
 assert.ok(c.fullComponentsSourced);
 assert.equal(c.home.shorts,e.homeShorts);assert.equal(c.home.socks,e.homeSocks);
 assert.deepEqual(c.componentSources,e.componentSources);
 assert.equal(c.checkedAt,b.checkedAt);
 for(const u of Object.values(e.componentSources)){assert.match(u,/^https:\/\//);assert.ok(page.includes('href="'+u+'"'));}
}
assert.ok(page.includes(complete+'</strong><span>Full home component refs'));
console.log('Kit batch G validated: 2 further full home-kit references, '+complete+' total.');
