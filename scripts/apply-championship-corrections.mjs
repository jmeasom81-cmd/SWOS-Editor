import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const key = (c,p) => c+'|'+p;
const normalized = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const secure = u => { try { return new URL(u).protocol==='https:'; } catch {return false;} };
const evidenceFields=['officialPLRosterUrl','officialClubSourceUrl','matchLineupSourceUrl','independentSeasonRosterUrl','seasonSquadSourceUrl'];
export function applyCorrectionBatch(master,batch,originalPack){
  assert.equal(master.season,batch.season);
  assert.equal(batch.schemaVersion,1);
  assert.equal(originalPack.season,batch.season);
  assert.equal(batch.entries.length,14);
  assert.equal(originalPack.flags.length,14);
  assert.equal(batch.entries.filter(e=>e.operation==='shirt').length,6);
  assert.equal(batch.entries.filter(e=>e.operation==='replace').length,8);
  assert.equal(master.clubs.length,92);
  assert.equal(new Set(master.clubs.map(c=>c.clubId)).size,92);
  assert.ok(master.clubs.every(c=>c.players.length===16));
  const corrected=structuredClone(master);
  const archive=[];
  const seen=new Set(), newNames=new Set();
  const guardedFields=['player','shirt','nationality','group','position','age','marketValueM','minutes','goals','assists'];
  for(const e of batch.entries){
    const id=key(e.clubId,e.player);
    assert.ok(!seen.has(id),'Duplicate correction '+id); seen.add(id);
    const flag=originalPack.flags.find(f=>key(f.clubId,f.player)===id);
    assert.deepEqual(e.originalFlag,flag,'Historical flag changed '+id);
    assert.equal(e.expectedShirt,flag.shirt);
    assert.ok(e.evidenceUrls.length>=2 && e.evidenceUrls.every(secure) && new Set(e.evidenceUrls).size===e.evidenceUrls.length,'Invalid source list '+id);
    const club=corrected.clubs.find(c=>c.clubId===e.clubId);
    assert.ok(club,id);
    const matches=club.players.map((p,i)=>p.player===e.player?i:-1).filter(i=>i>=0);
    assert.equal(matches.length,1,'Missing or ambiguous identity '+id);
    const i=matches[0], before=club.players[i];
    assert.equal(before.shirt,e.expectedShirt,'Stale shirt '+id);
    assert.ok(!evidenceFields.some(f=>before[f]),'Would overwrite verified squad evidence '+id);
    if(e.operation==='shirt'){
      assert.equal(flag.kind,'shirt');
      assert.equal(e.newShirt,flag.sourceValue);
      assert.ok(Number.isInteger(e.newShirt)&&e.newShirt>0&&e.newShirt<=99&&e.newShirt!==before.shirt);
      club.players[i]={...before,shirt:e.newShirt,correctionEvidenceUrls:e.evidenceUrls,correctionCheckedAt:batch.checkedAt};
    }else{
      assert.equal(e.operation,'replace');assert.equal(flag.kind,'membership');
      assert.ok(secure(e.departureSource)&&e.destination&&['permanent','loan','released_then_signed'].includes(e.departureType));
      const p=e.replacement;
      assert.deepEqual(Object.keys(p).sort(),guardedFields.slice().sort(),'Unexpected replacement field '+id);
      assert.ok(p.player&&p.nationality&&['Defender','Midfielder','Forward','Goalkeeper'].includes(p.group));
      assert.ok(Number.isInteger(p.position)&&p.position>=0&&p.position<=7);
      assert.ok(Number.isInteger(p.shirt)&&p.shirt>0&&p.shirt<=99);
      assert.ok(Number.isInteger(p.age)&&p.age>=16&&p.age<=50);
      for(const f of ['marketValueM','minutes','goals','assists'])assert.equal(p[f],null,'Unsourced replacement number '+id);
      const name=normalized(p.player);
      assert.ok(!newNames.has(name)&&!master.clubs.some(c=>c.players.some(x=>normalized(x.player)===name)),'Replacement already exists '+p.player);
      newNames.add(name);
      club.players[i]={...p,correctionEvidenceUrls:e.evidenceUrls,correctionCheckedAt:batch.checkedAt,positionReviewStatus:'provisional_role_mapping'};
    }
    archive.push({clubId:e.clubId,slotIndex:i,operation:e.operation,before:structuredClone(before),after:structuredClone(club.players[i]),originalFlag:flag,evidenceUrls:e.evidenceUrls,departureSource:e.departureSource??null,destination:e.destination??null,departureType:e.departureType??null,qualification:e.qualification});
  }
  for(const c of corrected.clubs.filter(c=>batch.entries.some(e=>e.clubId===c.clubId))){
    assert.equal(new Set(c.players.map(p=>p.shirt)).size,16,'Duplicate shirt '+c.clubId);
    assert.equal(new Set(c.players.map(p=>normalized(p.player))).size,16,'Duplicate player '+c.clubId);
  }
  assert.equal(corrected.clubs.reduce((n,c)=>n+c.players.length,0),1472);
  return {corrected,archive};
}

if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const input=process.argv[2]??(fs.existsSync('dist/data/master-2026-27.json')?'dist/data/master-2026-27.json':'data/master-2026-27.json');
  const output=process.argv[3]??'dist/downloads';
  const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
  const batch=read('data/championship-corrections-2026-12-20.json');
  const sourcePack=read(batch.sourcePack);
  const {corrected,archive}=applyCorrectionBatch(read(input),batch,sourcePack);
  fs.mkdirSync(output,{recursive:true});
  const write=(name,data)=>fs.writeFileSync(path.join(output,name),JSON.stringify(data,null,2)+'\n');
  write('SWOS_Championship_Corrected_Preview_2026-27.json',corrected);
  write('SWOS_Championship_Correction_Archive_2026-27.json',{season:batch.season,checkedAt:batch.checkedAt,baseCommit:batch.baseCommit,archive});
  console.log('Correction preview: 6 shirts and 8 replacements; 92 clubs / 1472 slots. Historical master unchanged.');
}
