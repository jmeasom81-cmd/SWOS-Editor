import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import * as E from '../manager/engine.mjs';
import * as X from '../manager/external.mjs';
import * as S from '../manager/save.mjs';
import {makeServer} from '../manager/bridge/server.mjs';
const data=JSON.parse(fs.readFileSync('dist/manager/data.json'));
class Store{map=new Map();get length(){return this.map.size}key(i){return [...this.map.keys()][i]??null}getItem(k){return this.map.get(k)??null}setItem(k,v){this.map.set(k,String(v))}}
const storage=new Store();
storage.setItem('legacy-game-save','untouched');
let s=S.saveCareer(storage,E.createCareer(data,'arsenal','Bridge QA',42));
const req=X.matchRequest(s),before=JSON.stringify(s);
for(const club of data.clubs)X.matchRequest(E.createCareer(data,club.id,'Club QA',14));
assert.equal(req.home.lineup.length,11);assert.equal(req.away.lineup.length,11);
const fixture=resolve('scripts/fixtures/manager-test-adapter.mjs');
async function withBridge(mode,fn){
 const server=makeServer(mode==='disconnected'?{}:{command:process.execPath,args:[fixture,mode],engine:'test-only',timeout:mode==='timeout'?100:3000});
 await new Promise((res,rej)=>{server.on('error',rej);server.listen(0,'127.0.0.1',res)});
 const base='http://127.0.0.1:'+server.address().port,api=base+'/manager/api/engine/';
 try{
  const status=await fetch(api+'status').then(r=>r.json());
  const send=(body=req,overrides={})=>fetch(api+'match',{method:'POST',headers:{'Content-Type':'application/json','Origin':base,'X-Match-Token':status.token,...overrides},body:JSON.stringify(body)});
  await fn({server,status,send,base,api});
 }finally{server.closeAllConnections();await new Promise(res=>server.close(res))}
}
await withBridge('ok',async({status,send,base,api})=>{
 assert.equal(status.connected,true);assert.equal(status.engine,'test-only');
 const html=await fetch(base+'/manager/');assert.equal(html.status,200);assert(!(await html.text()).includes('/_vercel/insights/script.js'));
 assert.equal((await fetch(base+'/manager/external.mjs')).status,200);
 assert.equal((await fetch(base+'/manager/bridge/server.mjs')).status,404);
 assert.equal((await fetch(api+'status',{headers:{Origin:'https://not-local.invalid'}})).status,403);
 assert.equal((await send(req,{'X-Match-Token':'wrong'})).status,403);
 assert.equal((await send(req,{Origin:'https://not-local.invalid'})).status,403);
 assert.equal((await send({...req,round:99})).status,400);
 assert.equal((await send({...req,command:'/arbitrary/path'})).status,400);
 assert.equal((await send(req,{'Content-Type':'text/plain'})).status,415);
 const result=await send();assert.equal(result.status,200);
 const r=await result.json();assert.equal(r.hg,4);assert.equal(r.ag,1);
 assert.deepEqual(await send().then(r=>r.json()),r);
 const changed=structuredClone(req);changed.home.lineup[0].ability=99;assert.equal((await send(changed)).status,409);
 assert.equal(JSON.stringify(s),before);
 const copy=structuredClone(s);X.applyExternalResult(copy,req,r);
 assert.equal(copy.round,1);assert.equal(copy.results.filter(x=>x.method==='external-automatic').length,1);
 const own=copy.results.find(x=>x.method==='external-automatic');assert.equal(own.hg,4);assert.equal(own.ag,1);assert.equal(own.engine,'test-only');
 assert.equal(copy.results.filter(x=>x.method==='simulated').length,45);
 const snapshot=JSON.stringify(copy);assert.throws(()=>X.applyExternalResult(copy,req,r));assert.equal(JSON.stringify(copy),snapshot);
 const stale=structuredClone(s);E.changeTactics(stale,'4-3-3','Aggressive');const snapshot2=JSON.stringify(stale);
 assert.throws(()=>X.applyExternalResult(stale,req,r),/changed/);assert.equal(JSON.stringify(stale),snapshot2);
 s=S.saveCareer(storage,copy);assert.equal(S.loadCareer(storage,s.careerId).results.find(x=>x.method==='external-automatic').hg,4);
 assert.equal(S.recoverCareer(storage,s.careerId).round,0);assert.equal(storage.getItem('legacy-game-save'),'untouched');
});
for(const mode of ['wrong-request','wrong-fixture','wrong-engine','wrong-score','crash','invalid','oversize','timeout']){
 await withBridge(mode,async({send})=>{const r=await send();assert.equal(r.status,502,mode);assert((await r.json()).error)});
}
await withBridge('disconnected',async({status,send})=>{assert.equal(status.connected,false);assert.equal((await send()).status,503)});
await withBridge('slow',async({send})=>{
 const first=send();await new Promise(r=>setTimeout(r,50));const second=await send();assert.equal(second.status,409);assert.equal((await first).status,200);
});
assert.equal(S.loadCareer(storage,s.careerId).round,1);
// Drive the actual UI module and its event handlers across the real HTTP
// boundary. This uses a minimal DOM harness, not a real browser.
const originalFetch=globalThis.fetch;
const waitFor=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,25))}throw Error('UI did not reach expected state')};
let harnessId=0;
async function ui(mode){
 await withBridge(mode,async({base})=>{
  const uiStorage=new Store(),career=S.saveCareer(uiStorage,E.createCareer(data,'arsenal','UI QA',12));
  const callbacks={},root={innerHTML:'',addEventListener:(event,cb)=>callbacks[event]=cb,querySelectorAll:()=>[]};
  globalThis.document={querySelector:()=>root};
  globalThis.location={protocol:'http:',hostname:'127.0.0.1'};
  globalThis.localStorage=uiStorage;
  globalThis.fetch=(url,opts)=>originalFetch(new URL(url,base+'/manager/'),{...opts,headers:{...opts?.headers,...(opts?.method==='POST'?{Origin:base}:{})}});
  const click=(action,id)=>callbacks.click({target:{closest:()=>({disabled:false,dataset:{action,id}})}});
  try{
   await import('../manager/app.mjs?ui='+ ++harnessId);
   await waitFor(()=>root.innerHTML.includes('Saved careers'));
   click('load',career.careerId);
   if(mode==='disconnected'){
    await waitFor(()=>root.innerHTML.includes('No adapter configured'));
    assert.match(root.innerHTML,/data-action="engineplay"[^>]*disabled/);
    assert.equal(S.loadCareer(uiStorage,career.careerId).round,0);
    return;
   }
   await waitFor(()=>root.innerHTML.includes('Adapter configured: test-only'));
   click('engineplay');
   assert(root.innerHTML.includes('Your career has not advanced'));
   click('engineplay'); // guarded while the first match is running
   if(mode==='ok'){
    await waitFor(()=>root.innerHTML.includes('External result recorded automatically'));
    assert(root.innerHTML.includes('external-automatic · test-only'));
    assert.equal(S.loadCareer(uiStorage,career.careerId).round,1);
    click('enginefive');
    click('stoprun');
    await waitFor(()=>root.innerHTML.includes('Stopped.'));
    assert.equal(S.loadCareer(uiStorage,career.careerId).round,2);
    click('enginefive');
    await waitFor(()=>root.innerHTML.includes('Saved through week 7')&&!root.innerHTML.includes('Stop after this week'));
    const saved=S.loadCareer(uiStorage,career.careerId);
    assert.equal(saved.round,7);
    assert.ok(saved.results.filter(m=>m.home===saved.clubId||m.away===saved.clubId).every(m=>m.method==='external-automatic'&&m.engine==='test-only'&&!m.summary));
   }else{
    await waitFor(()=>root.innerHTML.includes('career not advanced by this request'));
    assert.equal(S.loadCareer(uiStorage,career.careerId).round,0);
   }
  }finally{globalThis.fetch=originalFetch;delete globalThis.location;delete globalThis.localStorage;delete globalThis.document}
 });
}
await ui('ok');await ui('wrong-score');await ui('disconnected');
console.log('External bridge: 92 clubs, lineups, real subprocess exchange, cached retry, stale/duplicate refusal, score/identity validation, origin/token isolation, failure/timeout, concurrency, save and recovery passed. Test adapter only — SWOS integration not verified.');

// A later adapter fault must not roll back the completed weeks or simulate the missing result.
await withBridge('ok',async({send})=>{
 const store=new Store();
 const start=S.saveCareer(store,E.createCareer(data,'port-vale','External batch',79));
 const run=(initial,dispatch)=>X.runAdapterWeeks({initial,weeks:5,engine:'test-only',dispatch,save:s=>S.saveCareer(store,s)});
 let n=0;
 await assert.rejects(run(start,async req=>{
  const r=await send(req).then(res=>res.json());
  return ++n===3?{...r,engine:'other'}:r;
 }),/identity changed/);
 assert.equal(start.round,0);
 const mid=S.loadCareer(store,start.careerId);
 assert.equal(mid.round,2);
 assert.equal(mid.results.filter(r=>r.method==='external-automatic').length,2);
 const end=await run(mid,req=>send(req).then(res=>res.json()));
 assert.equal(end.round,7);
 assert.equal(end.results.filter(r=>r.method==='external-automatic').length,7);
 assert.deepEqual(end.lineup,start.lineup);
});
