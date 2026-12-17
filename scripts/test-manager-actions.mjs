// Headless controller harness. Exercise the actual click/change handlers without a browser.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {play} from '../manager/match.mjs';
import {createCareer} from '../manager/engine.mjs';
import {saveCareer,loadCareer} from '../manager/save.mjs';
const data=JSON.parse(fs.readFileSync('dist/manager/data.json'));
const events={},map=new Map();
const root={innerHTML:'',querySelectorAll:()=>[],addEventListener:(name,handler)=>events[name]=handler};
globalThis.document={querySelector:name=>name==='#app'?root:null};
globalThis.localStorage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
globalThis.fetch=async()=>({ok:true,json:async()=>data});
globalThis.location={protocol:'https:',hostname:'preview.invalid'};
globalThis.Worker=class{
 postMessage(req){setImmediate(()=>this.onmessage({data:play(req)}))}
 terminate(){}
};
const c=saveCareer(localStorage,createCareer(data,'arsenal','QA',721));
const click=(action,id)=>events.click({target:{closest:()=>({dataset:{action,id}})}});
await import('../manager/app.mjs');
await new Promise(r=>setImmediate(r));
assert.match(root.innerHTML,/Browse 92 clubs/);
click('research');
assert.match(root.innerHTML,/research.csv/);
for(const club of data.clubs){
 await events.change({target:{id:'researchClub',value:club.id}});
 assert.equal((root.innerHTML.match(/<tr>/g)||[]).length,17);
}
await events.change({target:{id:'researchFilter',value:'prices'}});
assert.ok(root.innerHTML.includes(data.clubs.flatMap(t=>t.players).filter(p=>p.etv==null&&p.value==null).length+' across 92 clubs'));
for(const [filter,count] of Object.entries({official:903,performance:409,membership:15,countries:2,observations:79,roles:64})){
 await events.change({target:{id:'researchFilter',value:filter}});
 assert.ok(root.innerHTML.includes(count+' across 92 clubs'),filter);
}
await events.change({target:{id:'researchFilter',value:'all'}});
await events.change({target:{id:'researchClub',value:'tranmere-rovers'}});
assert.match(root.innerHTML,/Coniah Boyce-Clarke/);
assert.match(root.innerHTML,/125,000/);
assert.match(root.innerHTML,/Replaced Joe Murphy/);
click('home');click('load',c.careerId);
click('runfive');
assert.match(root.innerHTML,/Stop after this week/);
click('stoprun');
await new Promise(r=>setImmediate(r));
assert.equal(loadCareer(localStorage,c.careerId).round,1);
click('runfive');
for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));
assert.equal(loadCareer(localStorage,c.careerId).round,6);
assert.match(root.innerHTML,/points from 6 matches/);
assert.match(root.innerHTML,/Match timeline/);
assert.doesNotMatch(root.innerHTML,/role="alert"/);
console.log('Manager controller: 92 data views, filters, auto-play, stop, resume and match timeline passed.');
