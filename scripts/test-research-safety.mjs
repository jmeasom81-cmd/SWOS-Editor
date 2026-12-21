import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Regression test: missing football evidence must never become numeric zero.
// This intentionally checks the actual functions embedded in the published editor.
const html = fs.readFileSync('index.html', 'utf8');
function functionSource(name) {
  const label = 'function ' + name + '(';
  const i = html.indexOf(label);
  assert.ok(i >= 0, 'Missing editor helper: ' + name);
  const start = html.indexOf('{', i + label.length);
  assert.ok(start >= 0, 'Unclosed helper: ' + name);
  let depth = 0, quote = null, escape = false;
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (quote) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return html.slice(i, j + 1);
  }
  throw new Error('Cannot extract ' + name);
}
const names = ['evidenceNumberPresent', 'ageBandFromAge', 'inferTierFromEvidence', 'blend07', 'evidenceTo07', 'clamp07'];
const source = names.map(functionSource).join('\n') + '\n';
const run = expression => vm.runInNewContext(source + '\n(' + expression + ')', Object.create(null), {timeout: 1500});

assert.equal(run('evidenceNumberPresent(null)'), false);
assert.equal(run('evidenceNumberPresent(undefined)'), false);
assert.equal(run('evidenceNumberPresent("")'), false);
assert.equal(run('evidenceNumberPresent(" ")'), false);
assert.equal(run('evidenceNumberPresent(0)'), true);
assert.equal(run('evidenceNumberPresent(0.25)'), true);
assert.equal(run('evidenceNumberPresent("n/a")'), false);
assert.equal(run('blend07(5, null, 0.8)'), 5, 'Blank skills must preserve the baseline');
assert.equal(run('blend07(5, undefined, 0.8)'), 5);
assert.equal(run('blend07(5, 0, 0.8)'), 1, 'Real zero is a valid skill observation');
assert.equal(run('ageBandFromAge(null)'), 'unknown');
assert.equal(run('ageBandFromAge(0)'), 'unknown');
assert.equal(run('ageBandFromAge(19)'), 'u21');
assert.equal(run('inferTierFromEvidence({marketValueM:null, importance:null})'), 'starter');
assert.equal(run('inferTierFromEvidence({marketValueM:null, importance:80})'), 'strong');
assert.equal(run('inferTierFromEvidence({marketValueM:0, importance:80})'), 'fringe');

const critical = [
  'const filled=keys.filter(k=>evidenceNumberPresent(e?.[k])).length;',
  'const hasMarket=evidenceNumberPresent(e?.marketValueM);',
  'if(!evidenceNumberPresent(raw.marketValueM)){missingValues++;clubResult.valueMissing++}',
  'if(evidenceNumberPresent(raw.marketValueM)){after[o+P.value]=nearestValueIndexFromMillions(raw.marketValueM);valuesWritten++}',
  'if(evidenceNumberPresent(r.raw.marketValueM)){after[o+P.value]=nearestValueIndexFromMillions(r.raw.marketValueM);valuesWritten++}',
  'const shirt=evidenceNumberPresent(raw.shirt)?Number(raw.shirt):null;',
  'const shirt=evidenceNumberPresent(r.ident.shirt)?Number(r.ident.shirt):null;'
];
for (const fragment of critical) assert.ok(html.includes(fragment), 'Missing safe preview guard: ' + fragment);

const master = JSON.parse(fs.readFileSync('data/master-2026-27.json','utf8'));
assert.equal(master.clubs.length, 92);
assert.equal(new Set(master.clubs.map(c=>c.clubId)).size, 92);
assert.equal(master.clubs.reduce((n,c)=>n+c.players.length,0), 1472);
for (const [division,size] of Object.entries({'Premier League':20,Championship:24,'League One':24,'League Two':24}))
  assert.equal(master.clubs.filter(c=>c.division===division).length,size,'Division size: '+division);
// Parse the actual client-side application so a malformed review panel cannot ship.
const scripts = html.split('<script>').slice(1).map(part=>part.split('</script>')[0])
  .filter(part=>part.includes('const TEAM_RECORD_SIZE='));
assert.equal(scripts.length, 1, 'Exactly one SWOS application script should be present');
assert.doesNotThrow(()=>new vm.Script(scripts[0], {filename:'index.html script'}), 'Editor must be syntactically valid JavaScript');

const expectedNewValues = {
  'sheffield-wednesday': {
    'Joe Lumley':400, 'Max Lowe':1800, 'Ricardo Santos':350,
    'Liam Palmer':100, 'Liam Cooper':200, 'Sean Fusire':900,
    'Callum Slattery':700, 'Barry Bannan':200, 'Louie Barry':2500, 'Jamal Lowe':500
  },
  'wigan-athletic': {'Joe Walsh':1500}
};
for (const [clubId, records] of Object.entries(expectedNewValues)) {
  const club = master.clubs.find(c=>c.clubId===clubId);
  assert.ok(club, 'Missing verified club: '+clubId);
  for (const [name, euroThousands] of Object.entries(records)) {
    const player = club.players.find(p=>p.player===name);
    assert.ok(player, 'Missing researched player: '+name);
    assert.equal(player.marketValueM, Math.round(euroThousands*0.846328)/1000, 'Wrong GBP market value: '+name);
    assert.equal(player.marketValueSourceEuroK,euroThousands);
    assert.equal(player.marketValueFxRate,0.846328);
    assert.ok(player.marketValueSourceUrl?.includes('transfermarkt.'), 'No source URL for '+name);
    if (!(clubId==='sheffield-wednesday' && name==='Joe Lumley')) assert.ok(player.seasonSquadSourceUrl, 'No squad link for '+name);
    else assert.ok(!player.seasonSquadSourceUrl, 'Current profile cannot certify the season-specific squad for '+name);
  }
}
const batchD = JSON.parse(fs.readFileSync('data/league-one-squad-review-batch-d-2026-10-09.json','utf8'));
const reviewCount = batchD.clubs.reduce((n,c)=>n+c.squadReviews.length,0);
assert.equal(reviewCount,8);
assert.ok(html.includes('2026/27 squad number and membership reviews'));
assert.ok(html.includes('data-master-review-club'));
for (const reviewed of batchD.clubs) assert.ok(html.includes(reviewed.id));
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238,'Unexpected valuations tally');
const l2batch=JSON.parse(fs.readFileSync('data/league-two-verified-values-batch-a-2026-10-09.json','utf8'));
assert.equal(l2batch.clubs.length,3);
assert.equal(l2batch.clubs.reduce((n,c)=>n+c.players.length,0),32);
assert.equal(l2batch.clubs.reduce((n,c)=>n+c.squadReviews.length,0),9);
for(const c of l2batch.clubs){const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club);for(const r of c.players){const p=club.players.find(x=>x.player===r.name);assert.ok(p,'No L2 record '+r.name);assert.equal(p.marketValueSourceEuroK,r.eurThousands);assert.equal(p.marketValueM,Math.round(r.eurThousands*l2batch.referenceFxRateEurGbp)/1000);assert.ok(p.seasonSquadSourceUrl);}}
assert.ok(html.includes('Oliver Smith and Cole Stockton'));
console.log('Research safety: verified 92 clubs, 1,472 players, 11 sourced additions, eight reviews and editor syntax.');

const batchB=JSON.parse(fs.readFileSync('data/league-two-verified-values-batch-b-2026-10-09.json','utf8'));
assert.equal(batchB.clubs.length,15,'Batch B should cover 15 unique League Two clubs');
assert.equal(new Set(batchB.clubs.map(c=>c.id)).size,15,'No duplicate source clubs');
assert.equal(batchB.clubs.reduce((n,c)=>n+c.players.length,0),122,'Batch B source value count');
for(const c of batchB.clubs){const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club);for(const v of c.players){const p=club.players.find(p=>p.player===v.name);assert.ok(p,'Missing player '+v.name);assert.equal(p.marketValueSourceEuroK,v.eurThousands);assert.equal(p.marketValueM,Math.round(v.eurThousands*batchB.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,c.sourceUrl);assert.ok(p.seasonSquadSourceUrl,'Newer squad evidence may replace the original valuation squad source '+v.name);}}
assert.ok(html.includes('William Boyle as Will Boyle'),'Review notes must be visible');
console.log('League Two batch B: 15 clubs, 122 individually sourced values, review safeguards checked.');

const officialRochdale=JSON.parse(fs.readFileSync('data/league-two-rochdale-official-numbers-2026-10-09.json','utf8'));
const rochdaleClub=master.clubs.find(c=>c.clubId==='rochdale');
assert.equal(Object.keys(officialRochdale.officialShirts).length,14,'Official Rochdale source should confirm 14 shirts');
for(const [name,shirt] of Object.entries(officialRochdale.officialShirts)){const p=rochdaleClub.players.find(p=>p.player===name);assert.ok(p);assert.equal(p.shirt,shirt,'Official shirt differs '+name);assert.equal(p.shirtEvidenceUrl,officialRochdale.clubs[0].sourceUrl);assert.equal(p.seasonSquadSourceUrl,officialRochdale.clubs[0].sourceUrl);}
const latestRochdale=JSON.parse(fs.readFileSync('data/rochdale-first-team-current-2026-10-19.json','utf8'));
assert.equal(latestRochdale.season,'2026/27');
assert.equal(latestRochdale.confirmedShirts.length,2);
assert.deepEqual(latestRochdale.confirmedShirts.map(p=>p.player).sort(),officialRochdale.notConfirmed.slice().sort());
for(const record of latestRochdale.confirmedShirts){
 const p=rochdaleClub.players.find(p=>p.player===record.player);
 assert.ok(p,'Previously unconfirmed player in current roster');
 assert.equal(p.shirt,record.shirt,'Official October 19 number must match selected SWOS record');
 assert.equal(p.shirtEvidenceUrl,latestRochdale.sourceUrl);
 assert.equal(p.seasonSquadSourceUrl,latestRochdale.sourceUrl);
 assert.equal(p.shirtCheckedAt,latestRochdale.checkedAt);
 assert.equal(p.seasonSquadCheckedAt,latestRochdale.checkedAt);
}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238,'Current missing valuation tally after subsequent sourced batches');
console.log('Rochdale: 14 original official shirt numbers + 2 current first-team entries now linked (16/16).');

// Batch C: each market value is tied to a named season-squad source, not a guessed valuation.
const batchC=JSON.parse(fs.readFileSync('data/league-two-verified-values-batch-c-2026-10-09.json','utf8'));
assert.equal(batchC.clubs.length,6);
assert.equal(new Set(batchC.clubs.map(c=>c.id)).size,6);
assert.equal(batchC.clubs.reduce((n,c)=>n+c.players.length,0),42);
assert.equal(batchC.clubs.reduce((n,c)=>n+c.squadReviews.length,0),13);
for(const c of batchC.clubs){const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club,'Missing source club');for(const r of c.players){const p=club.players.find(x=>x.player===r.name);assert.ok(p,'Missing source player '+r.name);assert.equal(p.marketValueSourceEuroK,r.eurThousands);assert.equal(p.marketValueM,Math.round(r.eurThousands*batchC.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,c.sourceUrl);assert.ok(p.seasonSquadSourceUrl,'Separate valuation and current squad provenance for '+r.name);}}
for(const [clubId,name] of [['oldham-athletic','Emmanuel Monthe'],['tranmere-rovers','Joe Murphy'],['walsall','Lewis Simper'],['york-city','Ollie Pearce'],['rochdale','Mani Dieseruvwe']]){const p=master.clubs.find(c=>c.clubId===clubId).players.find(p=>p.player===name);assert.ok(p);assert.equal(p.marketValueM,null,'Unverified missing valuation must remain blank: '+name);}
assert.ok(html.includes('Matt Smith in the SWOS pack'));
console.log('League Two batch C: 42 season-linked values across six clubs; aliases and missing estimates preserved.');

// Market-value evidence must never replace stronger official shirt or squad membership evidence.
const cian=rochdaleClub.players.find(p=>p.player==='Cian Hayes');
assert.equal(cian.marketValueSourceUrl,batchC.clubs.find(c=>c.id==='rochdale').sourceUrl);
assert.equal(cian.shirtEvidenceUrl,officialRochdale.clubs[0].sourceUrl);
assert.equal(cian.seasonSquadSourceUrl,officialRochdale.clubs[0].sourceUrl);
assert.equal((html.match(/\"Cian Hayes\":\{/g)||[]).length>=1,true);
console.log('Evidence priority: official Rochdale shirt source retained independently of market valuation.');

// Batch D: exact values, no partial alias matches or made-up zeros.
const batchD2627=JSON.parse(fs.readFileSync('data/league-two-verified-values-batch-d-2026-10-10.json','utf8'));
assert.equal(batchD2627.clubs.length,8);assert.equal(new Set(batchD2627.clubs.map(c=>c.id)).size,8);
assert.equal(batchD2627.clubs.reduce((n,c)=>n+c.players.length,0),31);
for(const c of batchD2627.clubs){const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club);for(const r of c.players){const p=club.players.find(x=>x.player===r.name);assert.ok(p,'Missing researched player '+r.name);assert.equal(p.marketValueSourceEuroK,r.eurThousands);assert.equal(p.marketValueM,Math.round(r.eurThousands*batchD2627.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,c.sourceUrl);assert.ok(p.seasonSquadSourceUrl);}}
for(const [id,name] of [['crawley-town','Vito Mannone'],['crewe-alexandra','Lewis Billington'],['gillingham','Taite Holtam']]){const club=master.clubs.find(c=>c.clubId===id);const player=club.players.find(p=>p.player===name);assert.ok(player);assert.equal(player.marketValueM,null,'Unverified or missing valuation must stay blank: '+name);}
assert.ok(html.includes('Conor McCarthy: season source shirt #3'));
console.log('League Two batch D: 31 sourced values across eight clubs; unknowns, shirts and prior evidence preserved.');

// Batch E adds only exact matches, and records missing-value reasons for two clubs.
const batchE2627=JSON.parse(fs.readFileSync('data/league-two-verified-values-and-gap-review-batch-e-2026-10-10.json','utf8'));
assert.equal(batchE2627.clubs.length,7);assert.equal(new Set(batchE2627.clubs.map(c=>c.id)).size,7);
assert.equal(batchE2627.clubs.reduce((n,c)=>n+c.players.length,0),13);
assert.equal(batchE2627.clubs.filter(c=>c.players.length===0).length,2);
for(const c of batchE2627.clubs){const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club);for(const v of c.players){const p=club.players.find(x=>x.player===v.name);assert.ok(p,'Player missing '+v.name);assert.equal(p.marketValueSourceEuroK,v.eurThousands);assert.equal(p.marketValueM,Math.round(v.eurThousands*batchE2627.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,c.sourceUrl);assert.ok(p.seasonSquadSourceUrl);}}
for(const [id,name] of [['accrington-stanley','Louie Moulden'],['accrington-stanley','Stefan Mols'],['cheltenham-town','Andreas Weimann'],['exeter-city','Gwion Edwards'],['shrewsbury-town','Jack Price']]){const p=master.clubs.find(c=>c.clubId===id).players.find(p=>p.player===name);assert.ok(p);assert.equal(p.marketValueM,null,'Unconfirmed market value must stay unknown: '+name);}
assert.ok(html.includes('Accrington review: Louie Moulden'));
console.log('League Two batch E: 13 more sourced valuations across five clubs, plus seven-club review queue.');

// Batch F: independently verify Premier League shirt and nationality evidence.
const batchF=JSON.parse(fs.readFileSync('data/premier-league-values-and-official-squad-batch-f-2026-10-10.json','utf8'));
assert.equal(batchF.clubs.length,6);
assert.equal(batchF.clubs.reduce((n,c)=>n+c.players.length,0),52);
for(const c of batchF.clubs){const stored=master.clubs.find(x=>x.clubId===c.id);assert.ok(stored);for(const v of c.players){const p=stored.players.find(p=>p.player===v.name);assert.ok(p,'Missing valuation '+v.name);assert.equal(p.marketValueSourceEuroK,v.eurThousands);assert.equal(p.marketValueM,Math.round(v.eurThousands*batchF.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,v.valueSourceUrl);assert.equal(p.seasonSquadSourceUrl,p.officialClubSourceUrl||v.squadEvidenceUrl,'Official club roster may supersede an older commercial roster');}for(const [name,fields] of Object.entries(c.officialPlayers)){const p=stored.players.find(p=>p.player===name);assert.ok(p);assert.equal(p.shirt,fields[0]);assert.equal(p.shirtEvidenceUrl,c.squadSourceUrl);if(fields[1])assert.equal(p.nationality,fields[1]);}}
for(const id of ['chelsea','brentford','bournemouth','nottingham-forest']){const c=master.clubs.find(c=>c.clubId===id);assert.ok(c.players.every(p=>p.marketValueM!=null&&p.shirt!=null&&p.nationality),'Premier club must have essential SWOS data: '+id);assert.equal(new Set(c.players.map(p=>p.shirt)).size,16,'Duplicate shirt '+id);}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM==null).length,238);
assert.equal(master.clubs.find(c=>c.clubId==='rochdale').players.find(p=>p.player==='Laurence Maguire').shirtEvidenceUrl,'https://rochdaleafc.co.uk/2026-27-squad-numbers-confirmed/');
console.log('Batch F: 52 market values, 32 official shirts, 16 nationalities; official squad evidence retained.');

// Batch G is exact-match research: missing data never implies a £0 valuation.
const plBatchG=JSON.parse(fs.readFileSync('data/premier-league-values-batch-g-2026-10-10.json','utf8'));
assert.equal(plBatchG.clubs.length,5);assert.equal(new Set(plBatchG.clubs.map(c=>c.id)).size,5);
assert.equal(plBatchG.clubs.reduce((n,c)=>n+c.players.length,0),61);
for(const record of plBatchG.clubs){const club=master.clubs.find(c=>c.clubId===record.id);assert.ok(club);for(const r of record.players){const p=club.players.find(p=>p.player===r.name);assert.ok(p,'Player missing '+record.id+'/'+r.name);assert.equal(p.marketValueSourceEuroK,r.eurThousands);assert.equal(p.marketValueM,Math.round(r.eurThousands*plBatchG.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,record.sourceUrl);assert.equal(p.seasonSquadSourceUrl,record.sourceUrl);}}
for(const [id,name] of [['coventry','Ben Wilson'],['fulham','Hugo Larsson'],['crystal-palace','Axel Disasi'],['sunderland','Kevin Danso']]){const p=master.clubs.find(c=>c.clubId===id).players.find(p=>p.player===name);assert.ok(p);assert.equal(p.marketValueM,null,'Uncertain value must remain unknown: '+name);}
assert.equal(master.clubs.find(c=>c.clubId==='brighton').players.filter(p=>p.marketValueM!=null).length,16);
assert.ok(html.includes('Ben Wilson shares a name'));
console.log('Premier League batch G: 61 sourced valuations across 5 clubs; unknowns and identity conflicts preserved.');

// Research batch H: no values may be inserted by a fuzzy or cross-club name match.
const plBatchH=JSON.parse(fs.readFileSync('data/premier-league-values-batch-h-2026-10-10.json','utf8'));
assert.equal(plBatchH.clubs.length,3);assert.equal(new Set(plBatchH.clubs.map(c=>c.id)).size,3);
assert.equal(plBatchH.clubs.reduce((n,c)=>n+c.players.length,0),34);
for(const record of plBatchH.clubs){const club=master.clubs.find(c=>c.clubId===record.id);assert.ok(club);for(const r of record.players){const p=club.players.find(p=>p.player===r.name);assert.ok(p,'Player absent '+record.id+'/'+r.name);assert.equal(p.marketValueSourceEuroK,r.eurThousands);assert.equal(p.marketValueM,Math.round(r.eurThousands*plBatchH.referenceFxRateEurGbp)/1000);assert.equal(p.marketValueSourceUrl,record.sourceUrl);assert.equal(p.seasonSquadSourceUrl,record.sourceUrl);}}
for(const [id,name] of [['leeds','James Trafford'],['hull','Konstantinos Tzolakis'],['ipswich','Exequiel Palacios']]){const p=master.clubs.find(c=>c.clubId===id).players.find(p=>p.player===name);assert.ok(p);assert.equal(p.marketValueM,null,'No guessed valuation '+id+'/'+name);}
assert.ok(html.includes('not independently matched in the cited Ipswich'));
console.log('Premier League batch H: 34 sourced valuations across three clubs; disputed members remain in research queue.');
const officialI=JSON.parse(fs.readFileSync('data/premier-league-official-numbers-batch-i-2026-10-10.json','utf8'));
assert.equal(officialI.clubs.length,10);
assert.equal(officialI.clubs.reduce((n,c)=>n+c.verifiedAgainstOfficialList,0),160);
for(const c of officialI.clubs){const masterClub=master.clubs.find(x=>x.clubId===c.clubId);assert.ok(masterClub);for(const item of c.changes){const p=masterClub.players.find(p=>p.player===item.name);assert.ok(p);assert.equal(p.shirt,item.officialShirt);assert.equal(p.shirtEvidenceUrl,officialI.sourceUrl);}}
const joe=master.clubs.find(c=>c.clubId==='hull').players.find(p=>p.player==='Joe Gelhardt');
assert.equal(joe.marketValueM,11.849);assert.equal(joe.marketValueSourceEuroK,14000);assert.equal(joe.shirt,11);
console.log('Official 2026/27 Premier League batch I: '+officialI.clubs.reduce((n,c)=>n+c.changes.length,0)+' shirt updates; Joe Gelhardt sourced valuation.');

// 2026/27 official shirt reference never automatically changes SWOS binary-team data.
const kitResearch=JSON.parse(fs.readFileSync('data/kit-research-2026-27.json','utf8'));
assert.equal(kitResearch.season,'2026/27');
assert.ok(kitResearch.clubs.length===92,'Sourced kit reference coverage must not shrink');
assert.equal(new Set(kitResearch.clubs.map(c=>c.clubId)).size,kitResearch.clubs.length,'Kit clubs must be unique');
assert.equal(kitResearch.swosPalette.length,10);
assert.equal(kitResearch.swosPatterns.length,4);
assert.ok(kitResearch.clubs.filter(c=>c.fullComponentsSourced).length >=47,'At least 47 full home-kit component references required');
for(const c of kitResearch.clubs){const stored=master.clubs.find(x=>x.clubId===c.clubId);assert.ok(stored,'Kit research refers to unknown club '+c.clubId);assert.equal(c.homeShirtSourced,true);assert.ok(c.sourceUrl.startsWith('https://'));const h=c.home;assert.ok(Number.isInteger(h.type)&&h.type>=0&&h.type<=3);for(const n of ['shirt1','shirt2'])assert.ok(Number.isInteger(h[n])&&h[n]>=0&&h[n]<=9);for(const n of ['shorts','socks'])assert.ok(h[n]===null||(Number.isInteger(h[n])&&h[n]>=0&&h[n]<=9));assert.equal(c.fullComponentsSourced,h.shorts!==null&&h.socks!==null);}
const checkKit=id=>kitResearch.clubs.find(c=>c.clubId===id).home;
assert.equal(checkKit('newcastle').type,2);assert.equal(checkKit('brentford').type,2);
assert.equal(checkKit('brighton').type,0,'Thin pinstripes cannot become heavy SWOS stripes');
assert.equal(checkKit('arsenal').shorts,1,'Sourced standard Arsenal white shorts');
assert.equal(checkKit('arsenal').socks,4,'Sourced Arsenal red socks');
assert.equal(checkKit('fulham').shorts,2,'Fulham official black shorts');
assert.equal(checkKit('fulham').socks,1,'Fulham official white socks');
assert.equal(checkKit('man-city').shorts,7,'PUMA icy-blue home shorts approx SWOS light blue');
assert.equal(checkKit('man-city').socks,7,'PUMA icy-blue home socks approx SWOS light blue');
for(const id of ['arsenal','fulham','man-city']){
 const k=kitResearch.clubs.find(c=>c.clubId===id);
 assert.equal(k.checkedAt,'2026-11-10');
 assert.ok(k.fullComponentsSourced&&k.componentSources?.shorts?.startsWith('https://')&&k.componentSources?.socks?.startsWith('https://'),'Kit completion requires dated component evidence: '+id);
}
assert.ok(!master.clubs[0].homeKit,'Research references must never auto-edit the binary game record');
assert.ok(master.clubs.filter(c=>c.division==='Premier League').every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'All 20 Premier League clubs must now have verified home shirts');
assert.ok(master.clubs.filter(c=>c.division==='Championship').every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'All 24 Championship clubs must now have sourced home shirts');
assert.equal(checkKit('watford').socks,9,'Official Watford yellow socks');
assert.equal(checkKit('portsmouth').shorts,1,'Official Portsmouth white shorts');
assert.equal(checkKit('west-bromwich-albion').shorts,1,'Standard white shorts with navy alternative');
const wba=kitResearch.clubs.find(c=>c.clubId==='west-bromwich-albion');
assert.match(wba.note,/also offers navy shorts/);
assert.match(wba.componentSources.shorts,/^https:\/\/shop\.wba\.co\.uk\//);
assert.equal(checkKit('afc-wimbledon').shorts,5);
assert.equal(checkKit('afc-wimbledon').socks,5);
assert.ok(master.clubs.filter(c=>c.division==='League One').slice(0,15).every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'First 15 League One clubs must have sourced 2026/27 home shirts');
assert.equal(checkKit('bradford-city').shorts,2,'Bradford City official black shorts');
assert.equal(checkKit('blackpool').socks,3,'Blackpool official tangerine socks');
assert.equal(checkKit('burton-albion').type,2,'2026/27 Burton has returned to amber-black stripes');
assert.equal(checkKit('burton-albion').socks,3,'Admiral verifies Burton orange socks');
assert.equal(checkKit('huddersfield-town').shorts,1,'2026/27 Castore full-strip report documents white shorts');
assert.equal(checkKit('cambridge-united').type,0,'2026/27 Cambridge home shirt is plain amber, not 2025/26 stripes');
assert.ok(master.clubs.filter(c=>c.division==='League One').every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'All League One clubs need sourced 2026/27 shirts');
assert.ok(master.clubs.filter(c=>c.division==='League Two').slice(0,6).every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'First six League Two clubs need sourced 2026/27 shirt references');
assert.equal(checkKit('oxford-united').shorts,2,'Oxford Macron launch explicitly lists navy shorts');
assert.equal(checkKit('plymouth-argyle').socks,1,'Plymouth official white socks');
assert.equal(checkKit('reading').type,3,'Reading home design is blue-and-white hoops');
assert.equal(checkKit('wycombe-wanderers').shorts,2,'Wycombe navy shorts approximate black in SWOS');
assert.equal(checkKit('accrington-stanley').type,1,'Accrington retained red shirt with white sleeves');
assert.equal(checkKit('bristol-rovers').type,0,'SWOS has no blue-white quarter pattern; do not pretend this is a striped shirt');
assert.equal(checkKit('stevenage').type,0,'Stevenage white kit with red trim is not white-red full sleeves');
for (const k of kitResearch.clubs) if(k.secondarySourceUrl) assert.ok(/^https:\/\//.test(k.secondarySourceUrl),'Secondary evidence must link to a valid https source');
assert.ok(master.clubs.filter(c=>c.division==='League Two').slice(0,21).every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'21 League Two home shirts must have a sourced reference');
assert.equal(checkKit('salford-city').shirt1,3,'Salford is orange in 2026/27, not historic red');
assert.equal(checkKit('port-vale').type,0,'Do not represent Port Vale diagonal halves as stripes');
assert.equal(checkKit('shrewsbury-town').shirt1,5,'Shrewsbury uses navy blue anniversary shirt');
assert.equal(checkKit('rotherham-united').socks,4,'Rotherham official matchday kit has red socks');
assert.equal(checkKit('crewe-alexandra').shorts,1,'Crewe club confirms white shorts');
assert.equal(checkKit('rochdale').shirt1,5,'Rochdale current home is blue, not the pink away strip');
assert.ok(master.clubs.every(c=>kitResearch.clubs.some(k=>k.clubId===c.clubId)),'All 92 clubs must have season-matched researched home shirt colours');
assert.equal(checkKit('tranmere-rovers').shirt1,1,'Tranmere official 2026/27 jersey is white');
assert.equal(checkKit('walsall').type,1,'Walsall 2026/27 kit has red body and black sleeves');
assert.equal(checkKit('york-city').shirt1,4,'York 2026/27 home remains red, not yellow away');
assert.equal(checkKit('walsall').shorts,1,'Current official adult home shorts photograph confirms white');
assert.equal(checkKit('walsall').socks,null,'Do not infer home socks from shorts or product existence');
assert.equal(checkKit('crystal-palace').type,0,'Diagonal sash unavailable in SWOS');
assert.equal(checkKit('ipswich').shorts,1,'Official Ipswich white shorts');
assert.equal(checkKit('coventry').socks,5,'Official Coventry royal blue socks');
console.log('Kit research: '+kitResearch.clubs.length+' sourced 2026/27 home shirts, '+kitResearch.clubs.filter(c=>c.fullComponentsSourced).length+' full component references, SWOS approximations safeguarded.');

// 2026/27 essential fields evidence batch J: no invented shirt assignments or nationalities.
const essentialJ=JSON.parse(fs.readFileSync('data/essential-evidence-batch-j-2026-10-10.json','utf8'));
assert.equal(essentialJ.season,'2026/27');
assert.equal(essentialJ.changes.length,11);
for(const item of essentialJ.changes){
 const club=master.clubs.find(c=>c.clubId===item.clubId);
 assert.ok(club,'Essential evidence club missing '+item.clubId);
 const p=club.players.find(p=>p.player===item.player);
 assert.ok(p,'Essential evidence player missing '+item.clubId+'/'+item.player);
 assert.equal(p[item.field],item.verifiedValue,'Essential field conflict '+item.player);
 if(item.field==='shirt'&&item.clubId==='leicester-city'){
  assert.ok(p.officialClubSourceUrl?.startsWith('https://www.lcfc.com/'),'Newer official Leicester source should supersede older evidence '+item.player);
  assert.equal(p.shirtEvidenceUrl,p.officialClubSourceUrl);
  assert.equal(p.shirtCheckedAt,'2026-10-20');
 }else{
  assert.equal(p[item.field==='shirt'?'shirtEvidenceUrl':'nationalityEvidenceUrl'],item.sourceUrl,'Evidence URL must be retained '+item.player);
  assert.equal(p[item.field==='shirt'?'shirtCheckedAt':'nationalityCheckedAt'],essentialJ.checkedAt,'Evidence date must be retained '+item.player);
 }
}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.nationality===null).length,0,'All 1,472 researched players now have nationality');
assert.equal(master.clubs.find(c=>c.clubId==='west-bromwich-albion').players.find(p=>p.player==='Jimmy Morgan').shirt,11,'Batch N verified West Brom shirt with 2026/27 evidence');
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.shirt===null).length,0,'Batch N resolved the last previously unconfirmed shirt number');
console.log('Essential batch J: 5 nationalities + 6 shirts researched; final unconfirmed shirt sourced in batch N.');

// Batch K: name+club matched 2026/27 valuations, never treat blank values as zero.
const batchK=JSON.parse(fs.readFileSync('data/valuations-batch-k-2026-10-10.json','utf8'));
assert.equal(batchK.season,'2026/27');
assert.equal(batchK.clubs.length,7);
assert.equal(batchK.clubs.reduce((n,c)=>n+c.players.length,0),18);
for(const c of batchK.clubs){
 const club=master.clubs.find(x=>x.clubId===c.id);assert.ok(club,'Unknown sourced club '+c.id);
 for(const item of c.players){
  const p=club.players.find(p=>p.player===item.name);assert.ok(p,'Missing named player '+c.id+'/'+item.name);
  assert.equal(p.marketValueSourceUrl,c.sourceUrl,'Club-specific value source must be retained');
  assert.equal(p.marketValueSourceEuroK,item.eurThousands);
  assert.equal(p.marketValueM,Math.round(item.eurThousands*batchK.referenceFxRateEurGbp)/1000);
 }
}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238,'Batch K valuation count');
assert.equal(master.clubs.find(c=>c.clubId==='burton-albion').players.find(p=>p.player==='Kamil Dudek').marketValueM,null,'Unpublished market value must remain blank');
assert.equal(master.clubs.find(c=>c.clubId==='west-bromwich-albion').players.find(p=>p.player==='Jimmy Morgan').shirtEvidenceUrl,'https://www.goal.com/en-gb/team/west-bromwich-albion/squad/d1lhefp805y0rcbjqkpu4fq0n','Last formerly unconfirmed shirt now requires season evidence');
console.log('Batch K source values preserved; 238 still blank after batch O source checks.');

// Research review L: source review records are deliberately not valuations.
const researchReviewL=JSON.parse(fs.readFileSync('data/gap-research-review-2026-10-10.json','utf8'));
assert.equal(researchReviewL.season,'2026/27');
assert.equal(researchReviewL.reviews.length,31);
const priorReviews=new Set();
for(const r of researchReviewL.reviews){
 const id=r.clubId+'|'+r.player;
 assert.ok(!priorReviews.has(id),'Repeated player review '+id);
 priorReviews.add(id);
 assert.ok(['value_unpublished','membership_check','membership_source_matched'].includes(r.status));
 assert.ok(r.sourceUrl.startsWith('https://'));
 const player=master.clubs.find(c=>c.clubId===r.clubId)?.players.find(p=>p.player===r.player);
 assert.ok(player,'Unknown review player '+id);
 assert.equal(player.marketValueM,null,'Unpublished value must remain null '+id);
}
assert.equal(researchReviewL.reviews.filter(r=>r.status==='membership_check').length,0);
assert.equal(researchReviewL.reviews.filter(r=>r.status==='membership_source_matched').length,2);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
console.log('SWOS research review: 31 source-reviewed missing valuations (including five current-season dash entries).');

// Batch M: official 2026/27 Premier League shirt numbers are matched independently of market valuations.
const officialM=JSON.parse(fs.readFileSync('data/premier-league-official-verification-batch-m-2026-10-10.json','utf8'));
assert.equal(officialM.newlyVerified.length,10);
assert.equal(officialM.newlyVerified.reduce((n,c)=>n+c.players.length,0),160);
for(const batch of officialM.newlyVerified){const club=master.clubs.find(c=>c.clubId===batch.clubId);assert.ok(club);for(const r of batch.players){const p=club.players.find(p=>p.player===r.player);assert.ok(p);assert.equal(p.shirt,r.shirt);assert.equal(p.officialPLRosterUrl,officialM.sourceUrl);}}
assert.equal(master.clubs.filter(c=>c.division==='Premier League').flatMap(c=>c.players).filter(p=>p.officialPLRosterUrl===officialM.sourceUrl).length,320);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238,'Official source checks must not create values');
console.log('Premier League official batch M: 160 newly compared and 160 previously verified shirt numbers linked.');

const batchN=JSON.parse(fs.readFileSync('data/essentials-verification-batch-n-2026-10-20.json','utf8'));
assert.equal(batchN.season,'2026/27');
assert.equal(batchN.verifications.length,4);
for(const e of batchN.verifications){
 const p=master.clubs.find(c=>c.clubId===e.clubId)?.players.find(p=>p.player===e.player);
 assert.ok(p,'Batch N player not present: '+e.player);
 assert.equal(p.shirt,e.shirt);
 assert.equal(p.shirtEvidenceUrl,e.shirtSource||e.squadSource);
 assert.equal(p.seasonSquadSourceUrl,e.shirtSource||e.squadSource);
 assert.equal(p.shirtCheckedAt,batchN.checkedAt);
}
const west=master.clubs.find(c=>c.clubId==='west-bromwich-albion');
const westNumbers=west.players.filter(p=>p.shirt!==null).map(p=>p.shirt);
assert.equal(new Set(westNumbers).size,westNumbers.length,'West Brom #10/#11 must not collide');
for(const name of ['Gabriel Breeze','Callum Perry'])assert.equal(master.clubs.find(c=>c.clubId==='cambridge-united').players.find(p=>p.player===name).marketValueM,null);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.shirt===null).length,0,'No essential shirt number remains missing');
console.log('Batch N: 4 current-season shirts/squad source matches; urgent list cleared, no invented valuations.');

// Batch O: compare precisely sourced 2026/27 market prices, never infer absent numeric values.
const batchO=JSON.parse(fs.readFileSync('data/valuation-verification-batch-o-2026-10-20.json','utf8'));
assert.equal(batchO.season,'2026/27');
assert.equal(batchO.valued.length,5);
assert.equal(batchO.noPublishedValue.length,5);
assert.equal(batchO.discrepancyFlags.length,3);
for(const v of batchO.valued){
 const p=master.clubs.find(c=>c.clubId===v.clubId)?.players.find(p=>p.player===v.player);
 assert.ok(p,'Unknown Batch O player '+v.player);
 assert.equal(p.marketValueSourceUrl,v.sourceUrl);
 assert.equal(p.marketValueSourceEuroK,v.sourceEuroK);
 assert.equal(p.marketValueFxRate,batchO.referenceFxRateEurGbp);
 assert.equal(p.marketValueM,Math.round(v.sourceEuroK*batchO.referenceFxRateEurGbp)/1000);
 if(v.clubId==='leicester-city')assert.equal(p.seasonSquadSourceUrl,p.officialClubSourceUrl,'Newer official club evidence should supersede commercial squad evidence');
 else assert.equal(p.seasonSquadSourceUrl,v.sourceUrl);
}
for(const v of batchO.noPublishedValue){
 const p=master.clubs.find(c=>c.clubId===v.clubId)?.players.find(p=>p.player===v.player);
 assert.ok(p&&p.marketValueM===null&&p.seasonSquadSourceUrl,'Unpublished market values stay null even when newer squad evidence is linked');
 assert.ok(researchReviewL.reviews.some(r=>r.clubId===v.clubId&&r.player===v.player&&r.status==='value_unpublished'));
}
for(const issue of batchO.discrepancyFlags){
 const p=master.clubs.find(c=>c.clubId===issue.clubId)?.players.find(p=>p.player===issue.player);
 assert.equal(p.shirt,issue.stored,'A researched number dispute must not auto-change game data');
}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
console.log('Batch O: 5 individually sourced market values, 5 unpublished values documented, 3 shirt disputes preserved for review.');

// Batch P: dated club sources supersede old pre-transfer squad number snapshots.
const officialLeicester=JSON.parse(fs.readFileSync('data/leicester-official-16-player-audit-2026-10-20.json','utf8'));
assert.equal(officialLeicester.season,'2026/27');
assert.equal(officialLeicester.players.length,16);
const leicester=master.clubs.find(c=>c.clubId===officialLeicester.clubId);
assert.ok(leicester);
assert.equal(leicester.players.length,16);
assert.equal(new Set(leicester.players.map(p=>p.shirt)).size,16);
assert.equal(new Set(leicester.players.map(p=>p.player)).size,16);
assert.equal(leicester.players.filter(p=>p.officialClubSourceUrl).length,16);
assert.ok(!leicester.players.some(p=>p.player==='Tom Watson'||p.shirt===20));
for(const x of officialLeicester.players){
 const p=leicester.players.find(p=>p.player===x.player);
 assert.ok(p,'Unmatched Leicester official player '+x.player);
 assert.equal(p.shirt,x.shirt,'Club shirt number mismatch '+x.player);
 assert.equal(p.officialClubSourceUrl,x.sourceUrl);
 assert.equal(p.officialClubShirtNumber,x.shirt);
 assert.equal(p.officialClubSourceDate,x.sourceDate);
 assert.equal(p.officialClubSourceKind,x.sourceKind);
 assert.equal(p.seasonSquadSourceUrl,x.sourceUrl);
 assert.equal(p.shirtEvidenceUrl,x.sourceUrl);
}
assert.equal(leicester.players.find(p=>p.player==='Tommy Watson').shirt,23);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238,'Verification must not invent valuations');
console.log('Leicester official squad audit: 16/16 independently evidenced, Watson name and number resolved; no fake fees.');

// Batch Q: dated independent lineups, no market fees inferred.
const q=JSON.parse(fs.readFileSync('data/barnsley-lineup-verification-batch-q-2026-10-20.json','utf8'));
assert.equal(q.season,'2026/27');
assert.equal(q.players.length,16);
const barn=master.clubs.find(c=>c.clubId==='barnsley');
assert.equal(barn.players.length,16);
assert.equal(new Set(barn.players.map(p=>p.player)).size,16);
assert.equal(new Set(barn.players.map(p=>p.shirt)).size,16);
assert.equal(barn.players.filter(p=>p.matchLineupSourceUrl).length,16);
for(const e of q.players){
 const p=barn.players.find(p=>p.player===e.player);
 assert.ok(p,'Missing Barnsley player '+e.player);
 assert.equal(p.shirt,e.shirt);
 assert.equal(p.matchLineupSourceUrl,e.sourceUrl);
 assert.equal(p.matchLineupSourceDate,e.matchDate);
 assert.equal(p.matchLineupShirtNumber,e.shirt);
 assert.equal(p.matchLineupRole,e.lineupRole);
 assert.equal(p.seasonSquadSourceUrl,e.sourceUrl);
 assert.equal(p.officialClubSourceUrl??null,null);
}
assert.equal(barn.players.filter(p=>p.marketValueM===null).length,8,'No market values invented');
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
console.log('Barnsley independent lineup evidence: 16 numbered players matched to dated 2026/27 matches.');

// Batch R: 2026-27 Bromley club roster and Wigan heritage season squad evidence.
const batchR=JSON.parse(fs.readFileSync('data/bromley-wigan-squad-evidence-batch-r-2026-10-20.json','utf8'));
assert.equal(batchR.season,'2026/27');
assert.equal(batchR.clubs.length,2);
assert.equal(batchR.clubs.reduce((n,c)=>n+c.players.length,0),32);
let firstPartyCount=0,externalCount=0,merchCount=0;
for(const c of batchR.clubs){
 const actual=master.clubs.find(x=>x.clubId===c.clubId);
 assert.ok(actual);
 assert.equal(actual.players.length,16);
 assert.equal(new Set(actual.players.map(p=>p.shirt)).size,16);
 assert.equal(new Set(actual.players.map(p=>p.player)).size,16);
 for(const v of c.players){
  const p=actual.players.find(x=>x.player===v.player);
  assert.ok(p,'Unmatched 2026/27 squad member '+c.clubId+' '+v.player);
  assert.equal(p.shirt,v.shirt);
  assert.equal(p.seasonSquadSourceUrl,c.sourceUrl);
  assert.equal(p.seasonSquadCheckedAt,batchR.checkedAt);
  if(c.classification==='official_current_club_first_team_page'){
   firstPartyCount++;
   assert.equal(p.officialClubSourceUrl,c.sourceUrl);
   assert.equal(p.officialClubShirtNumber,v.shirt);
   assert.equal(p.officialClubSourceKind,c.classification);
   assert.equal(p.independentSeasonRosterUrl??null,null);
  }else{
   externalCount++;
   assert.equal(p.independentSeasonRosterUrl,c.sourceUrl);
   assert.equal(p.independentSeasonRosterNumber,v.shirt);
   assert.equal(p.independentSeasonRosterClassification,c.classification);
   assert.equal(p.officialClubSourceUrl??null,v.officialShirtSourceUrl||null);
   if(v.officialShirtSourceUrl){merchCount++;assert.equal(p.shirtEvidenceUrl,v.officialShirtSourceUrl);}
  }
 }
}
assert.equal(firstPartyCount,16);
assert.equal(externalCount,16);
assert.equal(merchCount,2);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM==null).length,238,'Verifying club membership cannot manufacture valuations');
console.log('Batch R safety: 32 season-player references, 16 first-party; 2 genuine club merchandise references.');

// Batch S: preserve player identities and prior market evidence while linking 32 independent 2026/27 rosters.
const batchS=JSON.parse(fs.readFileSync('data/northampton-rotherham-batch-s-2026-10-20.json','utf8'));
assert.equal(batchS.season,'2026/27');
assert.equal(batchS.checkedAt,'2026-10-20');
assert.equal(batchS.clubs.length,2);
assert.equal(batchS.clubs.reduce((n,c)=>n+c.players.length,0),32);
const sourceCounts={newlySeasonLinked:0,stillMissing:0};
for(const researched of batchS.clubs){
 const existing=master.clubs.find(c=>c.clubId===researched.clubId);
 assert.ok(existing);
 assert.equal(existing.players.length,16);
 assert.equal(new Set(existing.players.map(p=>p.player)).size,16);
 assert.equal(new Set(existing.players.map(p=>p.shirt)).size,16);
 for(const evidence of researched.players){
  const p=existing.players.find(x=>x.player===evidence.player);
  assert.ok(p,'Batch S exact player not found '+evidence.player);
  assert.equal(p.shirt,evidence.shirt);
  assert.equal(p.nationality,evidence.nationality);
  assert.equal(p.position,evidence.swosPosition);
  assert.equal(p.independentSeasonRosterUrl,researched.sourceUrl);
  assert.equal(p.independentSeasonRosterCheckedAt,batchS.checkedAt);
  assert.equal(p.independentSeasonRosterNumber,evidence.shirt);
  assert.equal(p.seasonRosterCrossCheckUrl,evidence.corroboratingSourceUrl);
  assert.equal(p.seasonRosterCrossCheckType,evidence.crossCheckType);
  if(!p.seasonSquadSourceUrl)sourceCounts.stillMissing++;
 }
}
assert.equal(sourceCounts.stillMissing,0);
const north=master.clubs.find(c=>c.clubId==='northampton-town');
assert.equal(north.players.find(p=>p.player==='Joseph O\'Brien-Whitmarsh').nationality,'Republic of Ireland');
assert.equal(north.players.find(p=>p.player==='Tyrese Fornah').nationality,'Sierra Leone');
const disputed=batchS.discrepancyFlags.find(x=>x.player==='Klaidi Lolos');
assert.ok(disputed);
assert.equal(master.clubs.find(c=>c.clubId==='rotherham-united').players.find(p=>p.player==='Klaidi Lolos').shirt,20);
assert.equal(disputed.sourceNumber,25);
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
console.log('Batch S research safety: 32 individual roster entries, 0 made-up prices or silent shirt changes.');

// Integration T: do not overwrite separately deployed Northampton and Rotherham verifications.
const integrationT=JSON.parse(fs.readFileSync('data/york-crawley-exeter-integration-t-2026-10-20.json','utf8'));
assert.equal(integrationT.clubs.length,3);
assert.equal(integrationT.summary.sourceMatched,43);
assert.equal(integrationT.summary.officialClubMatched,16);
assert.equal(integrationT.summary.independentSourceMatched,27);
assert.equal(integrationT.summary.needsClubMembershipCheck,5);
for(const c of integrationT.clubs){
 const local=master.clubs.find(x=>x.clubId===c.clubId);
 assert.ok(local);
 assert.equal(local.players.length,16);
 assert.equal(c.players.length+c.flags.length,16);
 for(const v of c.players){
  const p=local.players.find(p=>p.player===v.player);
  assert.ok(p,'Missing researched 2026/27 player '+v.player);
  assert.equal(p.shirt,v.shirt);
  assert.equal(p.seasonSquadSourceUrl,c.sourceUrl);
  assert.equal(p.shirtEvidenceUrl,c.sourceUrl);
  if(c.classification==='official_current_club_first_team_page')assert.equal(p.officialClubSourceUrl,c.sourceUrl);
  else assert.equal(p.independentSeasonRosterUrl,c.sourceUrl);
 }
 for(const f of c.flags){const p=local.players.find(p=>p.player===f.player);assert.ok(p);assert.equal(p.shirt,f.shirt);assert.equal(p.seasonSquadSourceUrl??null,null);}
}
assert.equal(master.clubs.flatMap(c=>c.players).filter(p=>p.marketValueM===null).length,238);
assert.equal(master.clubs.find(c=>c.clubId==='rotherham-united').players.find(p=>p.player==='Klaidi Lolos').shirt,20);
console.log('Integration T: 43 York Crawley Exeter source matches, 5 pending Exeter membership checks; parallel Rotherham number dispute retained.');
