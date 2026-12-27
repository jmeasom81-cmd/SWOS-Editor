import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog,search,squad,loadCatalog,DATA_URL} from './modern-catalog.mjs';
const data=JSON.parse(fs.readFileSync('dist'+DATA_URL,'utf8'));
const before=structuredClone(data),db=catalog(data);
assert.equal(db.clubs.length,92);assert.equal(db.players.length,1472);
assert.equal(search(db,{query:'Red Leicester'}).length,0);
assert.equal(search(db,{query:'Luis Hernandez'}).length,0);
const leicester=db.clubs.find(c=>c.clubId==='leicester-city');
assert.ok(leicester);assert.equal(squad(db,leicester.clubId).length,16);
assert.ok(search(db,{query:'Leicester'}).every(p=>p.clubId===leicester.clubId));
const cb=JSON.parse(fs.readFileSync('data/championship-corrections-2026-12-20.json','utf8'));
for(const e of cb.entries){
  const players=squad(db,e.clubId);
  if(e.operation==='replace'){assert.ok(!players.some(p=>p.player===e.player));assert.ok(players.some(p=>p.player===e.replacement.player&&p.shirt===e.replacement.shirt&&p.marketValueM===null));}
  else assert.ok(players.some(p=>p.player===e.player&&p.shirt===e.newShirt));
}
assert.ok(db.players.some(p=>p.marketValueM==null));
assert.ok(search(db,{min:'0'}).every(p=>p.marketValueM!=null));

// Valuation filter regression: unknowns must never become zero; invalid bounds fail closed.
for(const bounds of [{min:'abc'},{max:'Infinity'},{min:'-1'},{max:'-1'},{min:'10',max:'1'},{min:' '},{max:'\t'},{min:null},{max:false},{min:'0x10'}]){
  assert.deepEqual(search(db,bounds),[],JSON.stringify(bounds));
}
assert.deepEqual(search(db,{min:'',max:''}),db.players);
assert.deepEqual(search(db,{min:'0',max:'0'}),db.players.filter(p=>p.marketValueM===0));
assert.deepEqual(search(db,{min:'0.5',max:'2'}),db.players.filter(p=>p.marketValueM!=null&&p.marketValueM>=0.5&&p.marketValueM<=2));

assert.throws(()=>squad(db,'cheeseboard'));
assert.throws(()=>catalog({...data,season:'1996/97'}));
assert.throws(()=>catalog({...data,clubs:data.clubs.slice(1)}));
assert.deepEqual(data,before);
let calls=0;
const fetcher=async (url,opts)=>{assert.equal(url,DATA_URL);assert.equal(opts.cache,'no-store');calls++;return {ok:true,json:async()=>data};};
assert.deepEqual(await loadCatalog(fetcher),db);assert.deepEqual(await loadCatalog(fetcher),db);assert.equal(calls,2);
await assert.rejects(loadCatalog(async()=>({ok:false,status:503})),/unavailable/);
await assert.rejects(loadCatalog(async()=>({ok:true,json:async()=>({season:'1996/97'})})));
const html=fs.readFileSync('dist/index.html','utf8');
assert.ok(html.includes('Global Scout · 2026/27')&&html.includes('Players & Teams · 2026/27'));
assert.ok(html.includes('LOCAL TEAM FILES · NOT THE 2026/27 RESEARCH DATABASE'));
assert.ok(html.includes('id="rebuildScout">Refresh local TEAM files'));
assert.ok(html.includes('id="simpleScout"')&&html.includes('id="simplePlayers"'));
assert.ok(!html.includes('id="installSeasonUpdate"'));
for(const name of ['modern-database.html','modern-database-client.mjs','modern-catalog.mjs'])assert.ok(fs.existsSync('dist/'+name));
console.log('PASS modern search, 92 squads, 1472 players, all corrections, refreshed source, historical isolation, fail-closed loading and installer lock.');
