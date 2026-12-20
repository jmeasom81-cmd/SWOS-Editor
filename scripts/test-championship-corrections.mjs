import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyCorrectionBatch} from './apply-championship-corrections.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const master=read(process.argv[2]??(fs.existsSync('dist/data/master-2026-27.json')?'dist/data/master-2026-27.json':'data/master-2026-27.json'));
const batch=read('data/championship-corrections-2026-12-20.json');
const source=read(batch.sourcePack);
const before=structuredClone(master);
const {corrected,archive}=applyCorrectionBatch(master,batch,source);
assert.deepEqual(master,before);
assert.equal(archive.length,14);
let unchanged=0;
for(const c of master.clubs){
  const next=corrected.clubs.find(x=>x.clubId===c.clubId);
  for(let i=0;i<c.players.length;i++){
    const p=c.players[i], actual=next.players[i];
    const a=archive.find(a=>a.clubId===c.clubId&&a.slotIndex===i);
    if(!a){assert.deepEqual(actual,p);unchanged++;continue;}
    assert.deepEqual(a.before,p);assert.deepEqual(a.after,actual);
    if(a.operation==='shirt'){
      const {shirt,correctionEvidenceUrls,correctionCheckedAt,...rest}=actual;
      const {shirt:old,...original}=p;
      assert.deepEqual(rest,original);assert.notEqual(shirt,old);
    }else{assert.equal(actual.marketValueM,null);assert.equal(actual.minutes,null);}
  }
}
assert.equal(unchanged,1458);
const mutated = fn=>{const b=structuredClone(batch);fn(b);return b;};
const fail = (b,m=master)=>assert.throws(()=>applyCorrectionBatch(m,b,source));
fail(mutated(b=>b.entries[0].expectedShirt=99));
fail(mutated(b=>b.entries[0].newShirt=1));
fail(mutated(b=>b.entries[1]=b.entries[0]));
fail(mutated(b=>b.entries[0].evidenceUrls=['http://invalid','https://example.org']));
fail(mutated(b=>b.entries.find(e=>e.operation==='replace').replacement.marketValueM=1));
fail(mutated(b=>b.entries.find(e=>e.operation==='replace').replacement.player='Todd Cantwell'));
fail(mutated(b=>b.entries.find(e=>e.operation==='replace').replacement.shirt=1));
const verified=structuredClone(master);verified.clubs.find(c=>c.clubId===batch.entries[0].clubId).players.find(p=>p.player===batch.entries[0].player).officialClubSourceUrl='https://example.org';
fail(batch,verified);
fail(batch,corrected);
assert.deepEqual(applyCorrectionBatch(master,batch,source),{corrected,archive});
console.log('PASS: 14 corrections, 1458 unchanged records, exact historical archive, null unknown statistics, nine fail-closed checks.');
