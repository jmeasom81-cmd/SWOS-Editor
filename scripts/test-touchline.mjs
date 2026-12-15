import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {play,ENGINE} from '../manager/match.mjs';
import * as E from '../manager/engine.mjs';
import * as X from '../manager/external.mjs';
import * as S from '../manager/save.mjs';
import {makeServer} from '../manager/bridge/server.mjs';
const data=JSON.parse(fs.readFileSync('dist/manager/data.json'));
const players=data.clubs.flatMap(c=>c.players);
assert.equal(players.length,1472);
assert.ok(players.filter(p=>p.squadUrl).length>=1435);
assert.ok(players.filter(p=>p.etv).length>=1270);
assert.ok(players.filter(p=>!p.etv&&!p.value).length<=81);
assert.ok(data.clubs.filter(c=>c.kit.complete).length>=74);
for(const p of players){
 assert.ok(Object.values(p.profile).every(x=>Number.isInteger(x)&&x>0&&x<100));
 if(p.etv!==null)assert.ok(Number.isInteger(p.etv)&&p.etv>0&&p.publishedPosition);
}
assert.equal(fs.readFileSync('dist/manager/research.csv','utf8').split('\r\n').length,1473);
const slots=new Map(),storage={getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v)};
let s=S.saveCareer(storage,E.createCareer(data,'port-vale','QA',17));
const server=makeServer({command:process.execPath,args:[resolve('manager/bridge/touchline.mjs')],engine:ENGINE});
await new Promise(res=>server.listen(0,'127.0.0.1',res));
try{
 const base='http://127.0.0.1:'+server.address().port,api=base+'/manager/api/engine/';
 const status=await fetch(api+'status').then(r=>r.json());
 for(const file of ['match.mjs','match-worker.mjs','research.csv'])assert.equal((await fetch(base+'/manager/'+file)).status,200);
 for(let week=0;week<46;week++){
  const req=X.matchRequest(s),report=play(req),{stats,events,result}=report;
  assert.deepEqual(play(req),report);
  assert.equal(stats[0].ball+stats[1].ball,90);
  for(const i of [0,1]){
   const chances=events.filter(e=>e.side===i);
   assert.equal(chances.length,stats[i].shots);
   assert.equal(chances.filter(e=>e.outcome==='Goal').length,i?result.ag:result.hg);
  }
  const response=await fetch(api+'match',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Match-Token':status.token},body:JSON.stringify(req)});
  assert.equal(response.status,200);
  const returned=await response.json();assert.deepEqual(returned,result);
  X.applyExternalResult(s,req,returned);s.lastReport=report;
  S.saveCareer(storage,s);s=S.loadCareer(storage,s.careerId);
  assert.equal(s.round,week+1);assert.deepEqual(s.lastReport,report);
  assert.throws(()=>X.applyExternalResult(s,req,returned));
 }
 assert.equal(s.results.length,2036);assert.equal(s.results.filter(x=>x.engine===ENGINE).length,46);
}finally{server.closeAllConnections();server.close()}
console.log('Touchline 90: 46 automatic process matches, event totals, reloads, duplicate rejection, CSV and club data passed.');
