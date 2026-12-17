import './test-manager-evidence.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../manager/engine.mjs';
import * as S from '../manager/save.mjs';
const data=JSON.parse(fs.readFileSync('dist/manager/data.json'));
const original=JSON.stringify(data);
const counts=E.DIVISIONS.map(d=>data.clubs.filter(c=>c.division===d).length);
assert.deepEqual(counts,[20,24,24,24]);assert.equal(data.clubs.flatMap(c=>c.players).length,1472);
const audit=JSON.parse(fs.readFileSync('dist/data/source-audit-2026-27.json','utf8'));
const archiveUnknown=audit.players.filter(p=>p.marketValueM===null).length;
const newUnknown=data.clubs.flatMap(c=>c.players).filter(p=>p.replacementEvidence&&p.previousValue!==null).length;
assert.equal(newUnknown,14);
const unknown=archiveUnknown+newUnknown;
assert.equal(data.clubs.flatMap(c=>c.players).filter(p=>p.value===null).length,unknown);
assert.equal(data.clubs.flatMap(c=>c.players).filter(p=>p.sourceLinked).length,audit.players.filter(p=>!!p.squadSourceUrl).length+25);
class Store{
  map=new Map();fail=false;get length(){return this.map.size}key(i){return [...this.map.keys()][i]??null}getItem(k){return this.map.get(k)??null}setItem(k,v){if(this.fail)throw Error('Quota exceeded');this.map.set(k,String(v))}
}
const s=E.createCareer(data,'arsenal','James',42);
assert.equal(JSON.stringify(data),original);assert.equal(s.players.filter(p=>p.sourceValue===null).length,unknown);
assert.equal(s.lineup.length,11);assert.equal(new Set(s.lineup).size,11);assert(s.lineup.some(id=>s.players.find(p=>p.id===id).role==='GK'));
for(const c of s.clubs){assert.equal(E.autoLineup(s,c.id).length,11);assert(E.squad(s,c.id).some(p=>p.role==='GK'))}
const wide=s.players.filter(p=>p.sourcePosition===4||p.sourcePosition===5);
assert(wide.length>0&&wide.every(p=>p.role==='FW'));
const testSlots=E.formationSlots(E.autoLineup(s,'arsenal','4-3-3').map(id=>s.players.find(p=>p.id===id)),'4-3-3');
assert.equal(testSlots.length,11);assert.deepEqual(E.ROLES.map(r=>testSlots.filter(x=>x.role===r).length),[1,4,3,3]);
assert(testSlots.every(x=>x.player));assert.equal(testSlots.filter(x=>x.player.role!==x.role).length,0);
const bare=E.formationSlots([s.players.find(p=>p.role==='GK')],'4-4-2');
assert.equal(bare.filter(x=>x.player).length,1);
const schedule=E.fixturesFor(s.clubs);assert.equal(schedule.length,46);
const fixtures=schedule.flat();assert.equal(fixtures.length,2036);
assert.equal(new Set(fixtures.map(f=>f.home+'|'+f.away)).size,2036);
for(const r of schedule){const active=r.flatMap(f=>[f.home,f.away]);assert.equal(active.length,new Set(active).size)}
for(const c of s.clubs){const target=c.division===E.DIVISIONS[0]?19:23;assert.equal(fixtures.filter(f=>f.home===c.id).length,target);assert.equal(fixtures.filter(f=>f.away===c.id).length,target)}
assert.throws(()=>E.chooseLineup(s,[s.lineup[0]]),/11/);
assert.throws(()=>E.chooseLineup(s,Array(11).fill(s.lineup[0])),/11/);
assert.throws(()=>E.changeTactics(s,'invalid','Balanced'),/Invalid tactics/);
E.changeTactics(s,'4-3-3','Aggressive');assert.equal(s.formation,'4-3-3');assert.equal(s.lineup.length,11);
const testTransfer=structuredClone(s);
const signing=testTransfer.players.filter(p=>p.clubId!==testTransfer.clubId&&p.role!=='GK').sort((a,b)=>a.fee-b.fee)[0];
const seller=signing.clubId, q=E.transferQuote(testTransfer,signing.id),buyer=testTransfer.clubs.find(c=>c.id===testTransfer.clubId),sellerClub=testTransfer.clubs.find(c=>c.id===seller);
const before=buyer.balance,beforeSeller=sellerClub.balance;
E.transfer(testTransfer,signing.id);assert.equal(signing.clubId,testTransfer.clubId);assert.equal(buyer.balance,before-q.fee);assert.equal(sellerClub.balance,beforeSeller+q.fee);assert.equal(E.squad(testTransfer).length,17);
assert.equal(signing.sourceValue,s.players.find(p=>p.id===signing.id).sourceValue);
E.renew(testTransfer,signing.id,4);assert.equal(signing.contract,4);
E.transfer(testTransfer,signing.id,seller);assert.equal(signing.clubId,seller);assert.equal(E.squad(testTransfer).length,16);
assert.throws(()=>E.transfer(testTransfer,signing.id,seller),/Only your club/);
testTransfer.round=7;assert.throws(()=>E.transfer(testTransfer,signing.id),/closed/);
testTransfer.round=21;assert(E.transferWindow(testTransfer));testTransfer.round=26;assert(!E.transferWindow(testTransfer));
// Additive migration preserves old saved states; loans lock ownership and return.
const oldCandidate=structuredClone(s);delete oldCandidate.worldNews;for(const p of oldCandidate.players){delete p.loanFrom;delete p.loanEnd;delete p.sourcePosition}
const legacyWide=oldCandidate.players.find(p=>p.role==='FW');legacyWide.role='MF';E.validateCareer(oldCandidate);assert.equal(legacyWide.role,'MF');assert.deepEqual(oldCandidate.worldNews,[]);assert(oldCandidate.players.every(p=>p.loanFrom===null));
const borrowing=structuredClone(s);
const loaned=borrowing.players.find(p=>p.id===signing.id);const origin=loaned.clubId,originalWage=loaned.wage,originalContract=loaned.contract;
const loanFee=E.loanQuote(borrowing,loaned.id).fee;
const wallet=borrowing.clubs.find(c=>c.id===borrowing.clubId).balance;
E.loan(borrowing,loaned.id);assert.equal(loaned.loanFrom,origin);assert.equal(loaned.clubId,borrowing.clubId);assert.equal(loaned.wage,originalWage);
assert.equal(borrowing.clubs.find(c=>c.id===borrowing.clubId).balance,wallet-loanFee);
assert.throws(()=>E.transfer(borrowing,loaned.id,origin),/already on loan/);
assert.throws(()=>E.renew(borrowing,loaned.id),/not yours/);
E.validateCareer(borrowing);
const borrowedCopy=structuredClone(borrowing);
for(let i=0;i<46;i++){E.advance(borrowing);E.advance(borrowedCopy)}
assert.deepEqual(borrowing.results,borrowedCopy.results);
assert.deepEqual(borrowing.worldNews,borrowedCopy.worldNews);
assert(borrowing.worldNews.some(n=>n.description.includes('joined')||n.description.includes('loaned')));
E.nextSeason(borrowing);E.validateCareer(borrowing);
assert.equal(loaned.clubId,origin);assert.equal(loaned.loanFrom,null);assert.equal(loaned.contract,Math.max(1,originalContract-1));
assert(borrowing.players.every(p=>p.loanFrom===null));
const poor=structuredClone(s);poor.clubs.find(c=>c.id===poor.clubId).balance=0;assert.throws(()=>E.transfer(poor,signing.id),/afford/);
assert.throws(()=>E.advance(s,{hg:-1,ag:2}),/valid score/);assert.equal(s.round,0);
const same=structuredClone(s);E.advance(s);E.advance(same);assert.deepEqual(s.results,same.results);
assert.equal(s.round,1);assert.equal(s.results.length,46);assert(E.squad(s).some(p=>p.fitness===93));assert.equal(E.table(s,'Premier League').reduce((a,r)=>a+r.p,0),20);
const fixture=E.nextFixture(s);E.advance(s,{hg:7,ag:3});
const r=s.results.find(x=>x.home===fixture.home&&x.away===fixture.away&&x.round===1);assert.equal(r.method,'external');assert.deepEqual([r.hg,r.ag],[7,3]);assert.equal(s.results.filter(x=>x.method==='external').length,1);
const store=new Store();store.setItem('legacy-swos-career','DO NOT MODIFY');let saved=S.saveCareer(store,s);const stale=structuredClone(saved);
E.advance(saved);saved=S.saveCareer(store,saved);assert.equal(S.loadCareer(store,saved.careerId).round,3);
assert.throws(()=>S.saveCareer(store,stale),/Another tab/);
const backup=S.recoverCareer(store,saved.careerId);assert.equal(backup.round,2);assert.notEqual(backup.careerId,saved.careerId);assert.equal(S.loadCareer(store,saved.careerId).round,3);
const imported=S.importCareer(store,S.exportCareer(saved));assert.notEqual(imported.careerId,saved.careerId);assert.equal(S.listCareers(store).length,3);
const oldStorage=JSON.stringify([...store.map]);store.fail=true;E.advance(saved);assert.throws(()=>S.saveCareer(store,saved),/Quota/);assert.equal(JSON.stringify([...store.map]),oldStorage);store.fail=false;
const corrupt=structuredClone(saved);corrupt.results[0].hg=100;assert.throws(()=>S.importCareer(store,JSON.stringify(corrupt)),/Invalid match history/);
const bad=structuredClone(saved);bad.players[0].clubId='not-a-club';assert.throws(()=>S.importCareer(store,JSON.stringify(bad)),/Invalid player state/);
assert.equal(store.getItem('legacy-swos-career'),'DO NOT MODIFY');
let world=E.createCareer(data,'arsenal','James',12);
for(let season=0;season<3;season++){
  for(let i=0;i<46;i++){E.advance(world);if(i%7===0)E.validateCareer(world)}
  E.validateCareer(world);
  assert.equal(world.results.length,2036);
  for(const d of E.DIVISIONS){
    const t=E.table(world,d);assert.equal(t.reduce((a,r)=>a+r.gf,0),t.reduce((a,r)=>a+r.ga,0));
    assert(t.every(r=>r.p===(d===E.DIVISIONS[0]?38:46)&&r.p===r.w+r.d+r.l&&r.pts===r.w*3+r.d));
  }
  const beforeDiv=E.DIVISIONS.map(d=>E.table(world,d));
  const clubCount=world.clubs.length;E.nextSeason(world);E.validateCareer(world);
  assert.equal(world.clubs.length,clubCount);assert.equal(world.results.length,0);assert.equal(world.round,0);
  assert.equal(world.history.length,season+1);assert.equal(world.transactions[0].type,'Season grant');assert.equal(world.transactions[0].amount,world.clubs.find(c=>c.id===world.clubId).balance-world.history[0].balance);assert.deepEqual(E.DIVISIONS.map(d=>world.clubs.filter(c=>c.division===d).length),counts);
  for(let i=0;i<3;i++){for(const rr of beforeDiv[i].slice(-3))assert.equal(world.clubs.find(c=>c.id===rr.id).division,E.DIVISIONS[i+1]);for(const rr of beforeDiv[i+1].slice(0,3))assert.equal(world.clubs.find(c=>c.id===rr.id).division,E.DIVISIONS[i]);}
}
assert.equal(world.players.length,1472);assert.equal(JSON.stringify(data),original);
const html=fs.readFileSync('dist/manager/index.html','utf8');
assert(html.includes('Touchline Manager'));assert(html.includes('./app.mjs'));assert(!html.includes('installSeasonUpdate'));
console.log('Touchline Manager: 92 clubs, 1,472 players, 2,036 fixtures/season; lineup and tactics, deterministic simulation, external result, transfers/renewals/finance, three full seasons, promotion/relegation, loan returns, AI deals, migrated saves, protected saves, stale-tab and quota errors verified.');
