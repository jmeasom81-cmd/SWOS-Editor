import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// Read the same verified packs SWOS Studio actually uses. Never fabricate missing values.
const ROOT = 'dist';
const MASTER_PATH = 'data/master-2026-27.json';
const OUTPUT = path.join(ROOT, 'downloads');
const html = fs.readFileSync('index.html', 'utf8');
const baseline = JSON.parse(fs.readFileSync(MASTER_PATH, 'utf8'));
const kitResearch = JSON.parse(fs.readFileSync('data/kit-research-2026-27.json','utf8'));
if (kitResearch.season !== baseline.season || kitResearch.swosPalette.length !== 10 || kitResearch.swosPatterns.length !== 4) throw new Error('Invalid research kit palette or season.');
const kitById = new Map();
for (const kit of kitResearch.clubs) {
  if (kitById.has(kit.clubId) || !baseline.clubs.some(club => club.clubId === kit.clubId)) throw new Error('Invalid or repeated kit club: '+kit.clubId);
  const h=kit.home;
  if (!Number.isInteger(h.type)||h.type<0||h.type>3 || !Number.isInteger(h.shirt1)||h.shirt1<0||h.shirt1>9 || !Number.isInteger(h.shirt2)||h.shirt2<0||h.shirt2>9 || [h.shorts,h.socks].some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>9))) throw new Error('Invalid SWOS kit code for '+kit.clubId);
  if (!kit.sourceUrl || !/^https:\/\//.test(kit.sourceUrl)) throw new Error('Missing official kit source for '+kit.clubId);
  kitById.set(kit.clubId,kit);
}

const manifests = ['PL_2627_RESEARCH_PACKS','CHAMPIONSHIP_2627_RESEARCH_PACKS','LEAGUE_ONE_2627_RESEARCH_PACKS','LEAGUE_TWO_2627_RESEARCH_PACKS'];

function sourceObject(name) {
  const match = new RegExp('\\bconst\\s+' + name + '\\s*=\\s*\\{', 'm').exec(html);
  if (!match) throw new Error('Master tracker: missing source object ' + name);
  const start = match.index + match[0].lastIndexOf('{');
  let quote = '', escaped = false, depth = 0;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error('Master tracker: unclosed source object ' + name);
}
function parseLiteral(text) {
  return vm.runInNewContext('(' + text + ')', Object.create(null), {timeout: 2500});
}
const byId = new Map();
for (const name of manifests) {
  const manifestText = sourceObject(name).replace(/\bdata\s*:\s*([A-Za-z_$][\w$]*)/g, (_, id) => 'data:' + JSON.stringify(id));
  for (const [id, item] of Object.entries(parseLiteral(manifestText))) {
    if (byId.has(id)) throw new Error('Master tracker: duplicate club id ' + id);
    byId.set(id, item);
  }
}
if (byId.size !== 92 || baseline.clubs.length !== 92) throw new Error('Master tracker: expected exactly 92 unique clubs.');
let nameChanges = 0;
for (const club of baseline.clubs) {
  const meta = byId.get(club.clubId);
  if (!meta) throw new Error('Master tracker: no research pack for ' + club.club);
  const raw = parseLiteral(sourceObject(meta.data));
  const old = new Map(club.players.map(p => [p.player, p]));
  const names = Object.keys(raw);
  if (names.length !== 16 || new Set(names).size !== names.length) throw new Error('Master tracker: expected 16 unique players for ' + club.club);
  const currentNames = new Set(names);
  nameChanges += club.players.filter(p => !currentNames.has(p.player)).length;
  club.players = Object.entries(raw).map(([player, p]) => {
    const previous = old.get(player) || {};
    const field = name => Object.prototype.hasOwnProperty.call(p,name) ? p[name] : (previous[name] ?? null);
    return {
      player, shirt: field('shirt'), nationality: field('nationality'), nationalityEvidenceUrl: field('nationalityEvidenceUrl'), nationalityCheckedAt: field('nationalityCheckedAt'),
      group: field('group'), position: field('position'), age: field('age'),
      marketValueM: field('marketValueM'), officialPLRosterUrl: field('officialPLRosterUrl'), officialPLRosterCheckedAt: field('officialPLRosterCheckedAt'), officialPLSquadNumber: field('officialPLSquadNumber'), officialClubSourceUrl: field('officialClubSourceUrl'), officialClubShirtNumber: field('officialClubShirtNumber'), officialClubSourceDate: field('officialClubSourceDate'), officialClubCheckedAt: field('officialClubCheckedAt'), officialClubSourceKind: field('officialClubSourceKind'), independentSeasonRosterUrl: field('independentSeasonRosterUrl'), independentSeasonRosterNumber: field('independentSeasonRosterNumber'), independentSeasonRosterCheckedAt: field('independentSeasonRosterCheckedAt'), independentSeasonRosterSourceName: field('independentSeasonRosterSourceName'), independentSeasonRosterClassification: field('independentSeasonRosterClassification'), seasonRosterCrossCheckUrl: field('seasonRosterCrossCheckUrl'), seasonRosterCrossCheckType: field('seasonRosterCrossCheckType'), matchLineupSourceUrl: field('matchLineupSourceUrl'), matchLineupSourceDate: field('matchLineupSourceDate'), matchLineupShirtNumber: field('matchLineupShirtNumber'), matchLineupCheckedAt: field('matchLineupCheckedAt'), matchLineupSourceName: field('matchLineupSourceName'), matchLineupRole: field('matchLineupRole'), marketValueSourceUrl: field('marketValueSourceUrl'), marketValueCheckedAt: field('marketValueCheckedAt'), marketValueSourceEuroK: field('marketValueSourceEuroK'), marketValueFxRate: field('marketValueFxRate'), seasonSquadSourceUrl: field('seasonSquadSourceUrl'), seasonSquadCheckedAt: field('seasonSquadCheckedAt'), seasonSquadSourceName: field('seasonSquadSourceName'), shirtEvidenceUrl: field('shirtEvidenceUrl'), shirtCheckedAt: field('shirtCheckedAt'), minutes: field('minutes'),
      goals: field('goals'), assists: field('assists'),
      ...(previous.identitySource ? {identitySource: previous.identitySource} : {})
    };
  });
  club.source = meta.source || club.source;
  club.snapshot = meta.snapshot || club.snapshot;
  club.kind = meta.kind || club.kind;
}
// Integration U: evidence-only supplemental pack; no stored shirts, skills or values are overwritten.
const rosterU=JSON.parse(fs.readFileSync('data/championship-reconciliation-u-2026-11-18.json','utf8'));
if(rosterU.season!==baseline.season)throw Error('Roster U season mismatch');
let addedRosterU=0;
for(const c of rosterU.clubs){
 const club=baseline.clubs.find(x=>x.clubId===c.clubId);if(!club)throw Error('Roster U club missing '+c.clubId);
 for(const e of c.players){
  const p=club.players.find(x=>x.player===e.player);if(!p||p.shirt!==e.shirt)throw Error('Roster U identity/number mismatch '+e.player);
  const source=p.officialPLRosterUrl||p.officialClubSourceUrl||p.matchLineupSourceUrl||p.independentSeasonRosterUrl||p.seasonSquadSourceUrl;
  if(e.alreadyLinked){if(!source)throw Error('Roster U would erase existing evidence '+e.player);continue;}
  if(source)throw Error('Roster U expected a previously unlinked player '+e.player);
  Object.assign(p,{independentSeasonRosterUrl:c.sourceUrl,independentSeasonRosterNumber:e.shirt,independentSeasonRosterCheckedAt:rosterU.checkedAt,independentSeasonRosterSourceName:'Sport on Earth (ESPN mirror)',independentSeasonRosterClassification:c.classification});
  addedRosterU++;
 }
}
if(addedRosterU!==rosterU.summary.newLinks)throw Error('Roster U link count mismatch');
// Integration V: add evidence only; current gameplay fields stay unchanged.
const rosterV=JSON.parse(fs.readFileSync('data/championship-reconciliation-v-2026-11-19.json','utf8'));
if(rosterV.season!==baseline.season)throw Error('Roster V season mismatch');
const rosterVSeen=new Set();
for(const e of rosterV.entries){
 const key=e.clubId+'|'+e.player;
 const p=baseline.clubs.find(c=>c.clubId===e.clubId)?.players.find(p=>p.player===e.player);
 if(!p||p.shirt!==e.shirt||rosterVSeen.has(key)||!e.sourceUrl.startsWith('https://'))throw Error('Roster V invalid identity '+key);
 rosterVSeen.add(key);
 if(p.officialPLRosterUrl||p.officialClubSourceUrl||p.matchLineupSourceUrl||p.independentSeasonRosterUrl||p.seasonSquadSourceUrl)throw Error('Roster V would overwrite existing evidence '+key);
 if(e.kind==='official')Object.assign(p,{officialClubSourceUrl:e.sourceUrl,officialClubShirtNumber:e.shirt,officialClubSourceDate:e.sourceDate,officialClubCheckedAt:rosterV.checkedAt,officialClubSourceKind:e.classification});
 else if(e.kind==='independent')Object.assign(p,{independentSeasonRosterUrl:e.sourceUrl,independentSeasonRosterNumber:e.shirt,independentSeasonRosterCheckedAt:rosterV.checkedAt,independentSeasonRosterSourceName:e.sourceName,independentSeasonRosterClassification:e.classification});
 else throw Error('Roster V unknown source class '+key);
}
if(rosterVSeen.size!==rosterV.summary.newLinks)throw Error('Roster V link count mismatch');
// Further dated evidence-only batches: preserve base gameplay fields and reject duplicate identities.
const supplementalRosterPacks=fs.readdirSync('data').filter(n=>/^roster-reconciliation-.*\.json$/.test(n)).sort().map(n=>JSON.parse(fs.readFileSync('data/'+n,'utf8')));
const supplementalSeen=new Set();
for(const pack of supplementalRosterPacks){
 if(pack.season!==baseline.season||pack.entries.length!==pack.summary.newLinks||pack.entries.length+pack.flags.length!==pack.summary.reviewed)throw Error('Invalid supplemental roster pack');
 for(const e of [...pack.entries,...pack.flags]){
  const key=e.clubId+'|'+e.player;
  const p=baseline.clubs.find(c=>c.clubId===e.clubId)?.players.find(p=>p.player===e.player);
  if(!p||p.shirt!==e.shirt||supplementalSeen.has(key)||!e.sourceUrl?.startsWith('https://'))throw Error('Supplemental roster identity or evidence invalid '+key);
  supplementalSeen.add(key);
  if(p.officialPLRosterUrl||p.officialClubSourceUrl||p.matchLineupSourceUrl||p.independentSeasonRosterUrl||p.seasonSquadSourceUrl)throw Error('Supplemental roster would overwrite existing evidence '+key);
  if(e.kind==='official'){
   if(!e.sourceDate)throw Error('Official roster missing publication date '+key);
   Object.assign(p,{officialClubSourceUrl:e.sourceUrl,officialClubShirtNumber:e.shirt,officialClubSourceDate:e.sourceDate,officialClubCheckedAt:pack.checkedAt,officialClubSourceKind:e.classification});
  }else if(e.kind==='independent')Object.assign(p,{independentSeasonRosterUrl:e.sourceUrl,independentSeasonRosterNumber:e.shirt,independentSeasonRosterCheckedAt:pack.checkedAt,independentSeasonRosterSourceName:e.sourceName,independentSeasonRosterClassification:e.classification});
  else if(e.kind!=='shirt'&&e.kind!=='membership')throw Error('Unknown supplemental roster class '+key);
  if(e.matchUrl){
   if(e.kind!=='independent'||p.seasonRosterCrossCheckUrl||!e.matchUrl.startsWith('https://')||!e.matchDate||e.matchDate>pack.checkedAt)throw Error('Invalid match cross-check '+key);
   p.seasonRosterCrossCheckUrl=e.matchUrl;
   p.seasonRosterCrossCheckType='Independent match sheet '+e.matchDate;
  }
 }
}
baseline.clubCount = baseline.clubs.length;
baseline.playerCount = baseline.clubs.reduce((n, c) => n + c.players.length, 0);
baseline.generatedAt = new Date().toISOString().slice(0, 10);
if (baseline.playerCount !== 1472) throw new Error('Master tracker: expected 1,472 players.');
fs.mkdirSync(path.join(ROOT, 'data'), {recursive:true});
fs.mkdirSync(OUTPUT, {recursive:true});
fs.writeFileSync(path.join(ROOT, MASTER_PATH), JSON.stringify(baseline, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'data/master-2026-27.ndjson'),
  [JSON.stringify({schemaVersion:baseline.schemaVersion,season:baseline.season,generatedAt:baseline.generatedAt,clubCount:baseline.clubCount,playerCount:baseline.playerCount}),...baseline.clubs.map(c => JSON.stringify(c))].join('\n') + '\n');

const posNames = ['GK','RB','LB','D','RW/RM','LW/LM','M','A'];
const essential = ['shirt','nationality','position','marketValueM'];
const missing = p => essential.filter(k => p[k] === null || p[k] === undefined || p[k] === '');
const rowData = [];
const clubData = [];
const divisionStats = {};
for (const club of baseline.clubs) {
  const gaps = {shirt:0,nationality:0,position:0,marketValueM:0};
  let complete = 0;
  for (const p of club.players) {
    const absent = missing(p);
    for (const k of absent) gaps[k]++;
    if (!absent.length) complete++;
    rowData.push([club.division,club.club,club.clubId,p.player,p.shirt,p.nationality,p.group,p.position === null ? null : posNames[p.position] || 'Unknown',p.position,p.marketValueM,absent.length ? 'NEEDS RESEARCH':'READY',absent.map(k => k === 'marketValueM' ? 'value' : k).join(', '),club.source,club.snapshot,p.marketValueSourceUrl,p.marketValueCheckedAt,p.marketValueSourceEuroK,p.marketValueFxRate,p.shirtEvidenceUrl,p.shirtCheckedAt,p.seasonSquadSourceUrl?'SOURCE MATCHED':'NOT INDIVIDUALLY MATCHED',p.seasonSquadSourceUrl,p.seasonSquadCheckedAt,p.nationalityEvidenceUrl,p.nationalityCheckedAt,p.officialPLRosterUrl,p.officialPLSquadNumber,p.officialPLRosterCheckedAt,p.officialClubSourceUrl,p.officialClubShirtNumber,p.officialClubSourceDate,p.officialClubCheckedAt,p.officialClubSourceKind,p.matchLineupSourceUrl,p.matchLineupSourceDate,p.matchLineupShirtNumber,p.matchLineupCheckedAt,p.matchLineupSourceName,p.matchLineupRole,p.independentSeasonRosterUrl,p.independentSeasonRosterNumber,p.independentSeasonRosterCheckedAt,p.independentSeasonRosterSourceName,p.independentSeasonRosterClassification,p.seasonRosterCrossCheckUrl,p.seasonRosterCrossCheckType]);
  }
  clubData.push([club.division,club.club,club.players.length,complete,club.players.length-complete,gaps.shirt,gaps.nationality,gaps.position,gaps.marketValueM,kitById.has(club.clubId)?(kitById.get(club.clubId).fullComponentsSourced?'HOME KIT DOCUMENTED · SWOS APPROX':'HOME SHIRT SOURCED · SWOS APPROX'):'NOT VERIFIED']);
  const d = divisionStats[club.division] ||= {clubs:0,players:0,ready:0,essentialGaps:0};
  d.clubs++; d.players += club.players.length; d.ready += complete; d.essentialGaps += Object.values(gaps).reduce((a,b) => a+b, 0);
}
// Batch O adds sourced value evidence and unresolved shirt mismatches to the existing Excel quality checks.
const valuationO=JSON.parse(fs.readFileSync('data/valuation-verification-batch-o-2026-10-20.json','utf8'));
if(valuationO.season!==baseline.season)throw new Error('Batch O season mismatch');
// Flag integrity risks without silently rewriting any verified game record.
const batchS=JSON.parse(fs.readFileSync('data/northampton-rotherham-batch-s-2026-10-20.json','utf8'));
if(batchS.season!==baseline.season||batchS.clubs.length!==2)throw new Error('Northampton/Rotherham review season mismatch');
const integrationT=JSON.parse(fs.readFileSync('data/york-crawley-exeter-integration-t-2026-10-20.json','utf8'));
if(integrationT.season!==baseline.season||integrationT.clubs.length!==3)throw new Error('Integration T season mismatch');
const integrity = [];
for(const pack of supplementalRosterPacks)for(const f of pack.flags){
 const c=baseline.clubs.find(c=>c.clubId===f.clubId);
 integrity.push([f.kind==='shirt'?'CONFLICTING SHIRT SOURCES':'SQUAD REVIEW',c.division,c.club,f.player,f.note||f.reason,f.sourceUrl]);
}

for(const f of rosterV.unresolved){const club=baseline.clubs.find(c=>c.clubId===f.clubId);if(!club.players.find(p=>p.player===f.player)?.seasonRosterCrossCheckUrl)integrity.push(['SQUAD REVIEW','Championship',club.club,f.player,f.reason,f.sourceUrl]);}
for(const c of rosterU.clubs){for(const f of c.discrepancies)integrity.push(['CONFLICTING SHIRT SOURCES','Championship',c.club,f.player,f.note,'Verify a club-issued 2026/27 squad list; '+f.sourceUrl]);for(const f of c.membership)integrity.push(['CONFIRMED LOAN — REVIEW SWOS SLOT','Championship',c.club,f.player,f.reason,f.sourceUrl]);}
const clubKeys = new Set();
const byPlayerName = new Map();
const expectedDivisions = {'Premier League':20,'Championship':24,'League One':24,'League Two':24};
for (const club of baseline.clubs) {
  if (clubKeys.has(club.clubId)) throw new Error('Duplicate club in master: '+club.clubId);
  clubKeys.add(club.clubId);
  const shirtOwners = new Map();
  for (const p of club.players) {
    if (Number.isInteger(p.shirt)) {
      const owner = shirtOwners.get(p.shirt);
      if (owner) integrity.push(['DUPLICATE SHIRT',club.division,club.club,p.player,'Shirt #'+p.shirt+' also used by '+owner,'Requires official squad-number verification']);
      else shirtOwners.set(p.shirt,p.player);
    }
    if (!Number.isInteger(p.position) || p.position < 0 || p.position > 7)
      integrity.push(['INVALID POSITION',club.division,club.club,p.player,'SWOS position is not a valid code 0-7','Review source']);
    if (p.marketValueM != null && (!Number.isFinite(p.marketValueM) || p.marketValueM < 0))
      integrity.push(['INVALID VALUE',club.division,club.club,p.player,'Value must be non-negative number in GBP millions','Review source']);
    const nameKey = p.player.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'');
    if (!byPlayerName.has(nameKey)) byPlayerName.set(nameKey, []);
    byPlayerName.get(nameKey).push({club:club.club,division:club.division,player:p.player});
  }
}
for (const issue of batchS.discrepancyFlags){
 const club=baseline.clubs.find(c=>c.clubId===issue.clubId);
 const player=club?.players.find(p=>p.player===issue.player);
 if(!player||player[issue.field]!==issue.stored)throw new Error('Batch S shirt-number conflict unexpectedly overwritten: '+issue.player);
 integrity.push(['CONFLICTING SHIRT SOURCES',club.division,club.club,issue.player,issue.note,'Check a dated official club lineup before altering shirt #'+issue.stored]);
}
for (const issue of valuationO.discrepancyFlags){
 const club=baseline.clubs.find(c=>c.clubId===issue.clubId);
 const player=club?.players.find(p=>p.player===issue.player);
 if(!player||player[issue.field]!==issue.stored)throw new Error('Batch O shirt difference drift: '+issue.player);
 integrity.push(['SOURCE SHIRT MISMATCH',club.division,club.club,issue.player,issue.note,'Verify official 2026/27 kit/squad number; do not auto-apply '+issue.sourceValue]);
}
for(const c of integrationT.clubs){
 const local=baseline.clubs.find(x=>x.clubId===c.clubId);
 if(!local)throw new Error('Missing integration club '+c.clubId);
 for(const f of c.flags){
  const p=local.players.find(x=>x.player===f.player);
  if(!p||p.shirt!==f.shirt)throw new Error('Bad Exeter membership flag '+f.player);
  if(!p.seasonRosterCrossCheckUrl)integrity.push(['UNCONFIRMED 2026/27 SQUAD',local.division,local.club,f.player,'Not found in checked independent roster. Source: '+f.sourceUrl,'Confirm with current official club source; do not automatically delete or transfer']);
 }
}
for (const duplicate of byPlayerName.values()) {
  if (duplicate.length <= 1) continue;
  for (const player of duplicate)
    integrity.push(['NAME COLLISION',player.division,player.club,player.player,
      'Same normalised name is listed for '+duplicate.map(p=>p.club).filter(c=>c!==player.club).join(', '),
      'May be different people; compare identities before editing']);
}
for (const [division, expected] of Object.entries(expectedDivisions)) {
  const actual = baseline.clubs.filter(c=>c.division===division).length;
  if (actual !== expected) throw new Error('Wrong 2026/27 division size: '+division+' is '+actual+' expected '+expected);
}
const reviewBatchPaths = [
  'data/league-one-verified-values-batch-c-2026-10-09.json',
  'data/league-one-squad-review-batch-d-2026-10-09.json',
  'data/league-two-verified-values-batch-a-2026-10-09.json',
  'data/league-two-verified-values-batch-b-2026-10-09.json',
  'data/league-two-rochdale-official-numbers-2026-10-09.json',
  'data/rochdale-first-team-current-2026-10-19.json',
  'data/league-two-verified-values-batch-c-2026-10-09.json',
  'data/league-two-verified-values-batch-d-2026-10-10.json',
  'data/league-two-verified-values-and-gap-review-batch-e-2026-10-10.json',
  'data/premier-league-values-and-official-squad-batch-f-2026-10-10.json',
  'data/premier-league-values-batch-g-2026-10-10.json',
  'data/premier-league-values-batch-h-2026-10-10.json'
];
const squadReviewRows = [];
for (const reviewBatchPath of reviewBatchPaths) {
  if (!fs.existsSync(reviewBatchPath)) throw new Error('Missing squad-review research source: '+reviewBatchPath);
  const reviewData = JSON.parse(fs.readFileSync(reviewBatchPath,'utf8'));
  if (reviewData.season !== '2026/27') throw new Error('Wrong squad-review season: '+reviewBatchPath);
  for (const club of reviewData.clubs || []) {
    const match = baseline.clubs.find(c => c.clubId === club.id);
    if (!match) throw new Error('Squad review source club missing: '+club.id);
    for (const note of club.squadReviews || []) {
      squadReviewRows.push(['REVIEW',match.division,match.club,note,club.sourceUrl,reviewData.checkedAt]);
    }
  }
}
const headers = ['Division','Club','Club ID','Player','Shirt #','Nationality','Position group','SWOS position','Position code','Value (£m)','SWOS status','Missing essentials','Research source','Research snapshot','Value evidence URL','Value checked','Reference EUR k','EUR-GBP rate','Shirt evidence URL','Shirt checked','26/27 squad match','Squad source URL','Squad checked','Nationality evidence URL','Nationality checked','Official PL 2026/27 evidence','Official PL shirt #','Official PL checked','Official club match/squad URL','Official club shirt #','Official club source date','Official club checked','Official club source type','Match lineup URL','Match date','Match number','Match evidence checked','Match evidence source','Match role','Season roster evidence URL','Roster shirt number','Roster checked','Roster publisher','Roster confidence class','Roster cross-check URL','Cross-check type'];
const clubHeaders = ['Division','Club','Players','SWOS ready','Players needing work','Missing shirts','Missing nationality','Missing position','Missing value','Kit colours checked'];
const csvCell = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
fs.writeFileSync(path.join(OUTPUT, 'SWOS_Master_2026-27.csv'),
 '\uFEFF' + [headers, ...rowData].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n', 'utf8');
const audit = {
  season:baseline.season, generatedAt:baseline.generatedAt, source:'Live Studio research packs',
  clubs:baseline.clubCount, players:baseline.playerCount, valued:rowData.filter(r=>r[9]!=null).length,
  swosReady:rowData.filter(r=>r[10]==='READY').length, essentialGaps:rowData.reduce((a,r)=>a+(r[11]?r[11].split(', ').length:0),0),
  divisionStats, squadReviewNotes:squadReviewRows.length, nameChangesSincePriorExport:nameChanges, qualityWarnings:integrity.length, qualityByType:integrity.reduce((o,r)=>(o[r[0]]=(o[r[0]]||0)+1,o),{}),
  seasonSquadMatched:baseline.clubs.flatMap(c=>c.players).filter(p=>p.seasonSquadSourceUrl).length,
  kitReview:'Home-shirt research sourced separately; SWOS palette approximations never equal game file edits',
  kitShirtsSourced:kitById.size, kitFullComponentsSourced:[...kitById.values()].filter(k=>k.fullComponentsSourced).length,
  kitClubsOutstanding:baseline.clubs.length-kitById.size
};
fs.writeFileSync(path.join(ROOT, 'data/master-audit-2026-27.json'),JSON.stringify(audit,null,2)+'\n');

// Produce standards-compliant offline XLSX (no CDN and no install dependencies).
const xml = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const col = n => {let out='';for(n++;n;n=Math.floor((n-1)/26))out=String.fromCharCode(65+(n-1)%26)+out;return out;};
const pos = (r,c) => col(c) + String(r);
function worksheet(rows, widths, opts={}) {
  const full = rows.map((values,ri) => {
    const cells = values.map((v,ci) => {
      const ref = pos(ri+1,ci);
      const isGap = ri>0 && opts.missingColumns && opts.missingColumns.includes(ci) && (v === null || v === undefined || v === '');
      const status = ri>0 && opts.statusColumn===ci;
      const style = ri===0 ? 1 : isGap ? 2 : status ? (v==='READY'?3:2) : 0;
      if (v===null || v===undefined || v==='') return '<c r="'+ref+'" s="'+style+'"/>';
      if (typeof v==='number' && Number.isFinite(v)) return '<c r="'+ref+'" s="'+style+'"><v>'+v+'</v></c>';
      return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t>'+xml(v)+'</t></is></c>';
    }).join('');
    return '<row r="'+(ri+1)+'">'+cells+'</row>';
  }).join('');
  const columns = widths.map((width,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join('');
  const end = col(rows[0].length-1)+rows.length;
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
    '<sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="16"/><cols>'+columns+'</cols><sheetData>'+full+'</sheetData>'+
    (opts.filter?'<autoFilter ref="A1:'+end+'"/>':'')+'</worksheet>';
}
const kitRows = baseline.clubs.map(club => {
  const k=kitById.get(club.clubId),h=k?.home;
  const label=i=>i==null?'':kitResearch.swosPalette[i].name;
  return [club.division,club.club,club.clubId,k?(k.fullComponentsSourced?'HOME REFERENCE':'SHIRT REFERENCE'):'NOT RESEARCHED',k?.description||'',h?.type??null,h?kitResearch.swosPatterns[h.type].name:'',h?.shirt1??null,h?label(h.shirt1):'',h?.shirt2??null,h?label(h.shirt2):'',h?.shorts??null,h?label(h.shorts):'',h?.socks??null,h?label(h.socks):'',k?.paletteApproximation?'YES':'',k?.sourceUrl||'',k?.secondarySourceUrl||'',k?.checkedAt||'',k?.note||''];
});

const officialClubRows=baseline.clubs.flatMap(c=>c.players.filter(p=>p.officialClubSourceUrl).map(p=>[c.division,c.club,p.player,p.officialClubShirtNumber,p.officialClubSourceUrl,p.officialClubSourceDate,p.officialClubCheckedAt,p.officialClubSourceKind,'MATCHED TO OFFICIAL CLUB SOURCE']));
const independentMatchRows=baseline.clubs.flatMap(c=>c.players.filter(p=>p.matchLineupSourceUrl).map(p=>[c.division,c.club,p.player,p.matchLineupShirtNumber,p.matchLineupSourceUrl,p.matchLineupSourceDate,p.matchLineupCheckedAt,p.matchLineupRole,p.matchLineupSourceName,'INDEPENDENT MATCH SHEET · NOT OFFICIAL CLUB']));
const independentSeasonRosterRows=baseline.clubs.flatMap(c=>c.players.filter(p=>p.independentSeasonRosterUrl).map(p=>[c.division,c.club,p.player,p.independentSeasonRosterNumber,p.independentSeasonRosterUrl,p.independentSeasonRosterCheckedAt,p.independentSeasonRosterSourceName,p.independentSeasonRosterClassification,p.seasonRosterCrossCheckUrl,p.seasonRosterCrossCheckType,'NAMED SEASON SQUAD SOURCE; NOT CLUB-ISSUED']));
const membershipReviewRowsT=integrationT.clubs.flatMap(c=>c.flags.map(f=>{
 const team=baseline.clubs.find(x=>x.clubId===c.clubId);
 const p=team.players.find(x=>x.player===f.player);
 return [team.division,c.club,f.player,f.shirt,f.sourceUrl,f.checkedAt,f.reviewStatus,p.seasonRosterCrossCheckUrl?'Later independent match sheet: '+p.seasonRosterCrossCheckUrl:'Await club confirmation'];
}));
const checks=JSON.parse(fs.readFileSync('data/roster-cross-checks-2026-12-15.json'));
const snapshots=JSON.parse(fs.readFileSync('data/valuation-observations-2026-12-15.json'));
const estimateRows=snapshots.entries.flatMap(p=>(p.estimates.length?p.estimates:[{}]).map(e=>[
 p.clubId,p.player,p.shirt,p.status,e.provider,e.sourceName,e.sourceClub||p.clubId,e.sourceShirt,e.eur??null,e.lastChange,snapshots.checkedAt,e.url,p.note,p.contextUrl
]));
const sheets = [
  ['Players',[headers,...rowData],[20,27,23,27,10,18,17,16,14,15,19,28,52,18,60,16,16,16,60,16,24,62,17,65,18,65,18,17,70,18,17,17,22,75,17,18,17,35,20,76,19,18,38,37,78,35],{missingColumns:[4,5,7,8,9],statusColumn:10,filter:true}],
  ['Match-sheet checks',[['Division','Club','Player','Shirt #','Match evidence URL','Match date','Evidence checked','Starter/Bench','Evidence publisher','Classification'],...independentMatchRows],[20,30,30,15,80,18,20,19,38,42],{filter:true}],
  ['Season roster checks',[['Division','Club','Player','Shirt number','Research URL','Checked','Research publisher','Confidence class','Cross-check URL','Cross-check category','Meaning'],...independentSeasonRosterRows],[21,30,30,18,82,18,43,43,80,40,52],{filter:true}],
  ['Official club checks',[['Division','Club','Player','Official shirt #','Club evidence URL','Source published','Checked','Evidence type','Status'],...officialClubRows],[20,28,30,18,80,21,21,25,37],{filter:true}],
  ['Clubs',[clubHeaders,...clubData],[20,30,11,14,22,19,22,19,19,24],{filter:true}],
  ['Estimate review',[['Stored club','Player','Shirt','Review only','Provider','Published name','Source club','Source number','Estimate EUR','Provider date','Checked','URL','Context','Context URL'],...estimateRows],[24,30,10,34,26,30,25,16,18,18,18,80,70,80],{filter:true}],
  ['Roster follow-up',[['Club ID','Player','Stored number','Observed number','Evidence date','Observation','Source','Cross-check'],...checks.entries.map(e=>[e.clubId,e.player,e.shirt,e.observedShirt,e.evidenceDate,e.note,e.sourceUrl,e.crossCheck])],[26,30,16,18,18,74,85,85],{filter:true}],
  ['Membership review',[['Division','Club','Player','Researched shirt','Checked squad source','Checked at','Status','Action'],...membershipReviewRowsT],[20,30,29,20,80,18,43,68],{filter:true}],
  ['Quality checks', [['Issue','Division','Club','Player','What needs checking','Next action'],...integrity],[23,20,29,30,80,55],{filter:true}],
  ['Squad reviews', [['Status','Division','Club','Player / issue','2026/27 source URL','Checked'],...squadReviewRows],[16,20,30,80,65,17],{filter:true}],
  ['Kit colours', [['Division','Club','Club ID','Reference status','Official 2026/27 shirt','SWOS pattern code','SWOS pattern','Shirt primary code','Primary palette colour','Shirt second code','Second palette colour','Shorts code','Shorts colour','Socks code','Socks colour','Palette approximate','Kit evidence URL','Design cross-check URL','Checked','Limitations / follow-up'],...kitRows], [20,28,25,22,52,19,21,19,22,19,22,16,21,16,21,19,72,72,17,90], {missingColumns:[5,7,9,11,13],filter:true}],
  ['How to use',[
   ['SWOS 2026/27 MASTER TRACKER','What this workbook means'],
   ['Players','All 92 clubs, exactly 16 researched players per club'],
   ['Filter','Use the filter arrows on Players or Clubs to select division, team, position, missing fields or value'],
   ['Red blank cell','A required SWOS field is missing: shirt number, nationality, position or market value'],
   ['READY','The research pack has the five essential identity/value fields, not a guarantee it has been installed'],
   ['Market value','Values shown in GBP millions as currently recorded in Studio research, not a live valuation feed'],
   ['Estimate review','Independent EUR estimates are review only. Blank dates mean no appraisal date was established. Values do not change GBP research, fees or gameplay.'],
   ['Valuation evidence','For individually researched values see the evidence URL, source amount in EUR thousands, exchange rate and checked date columns. Blank means unverified.'],
   ['Shirt evidence','Blank shirts can mean a squad number is unallocated or disputed. Evidence URL and checked date are recorded when researched; blank is safer than guessing.'],
   ['Valuation caution','Historical 2026/27 packs contain approximate valuations that may not have individual URLs or explicit currency conversion; treat these as unverified reference numbers until checked.'],
   ['Squad match','SOURCE MATCHED means matched by name against an identified 2026/27 squad research source, not proof of game installation. All others need individual verification.'],
   ['Squad reviews','The dedicated Squad reviews tab combines all reviewed research batches and flags squad assignments and shirt numbers needing confirmation before install.'],
   ['Ready status','READY means the four required data fields have values. It does not certify up-to-date squad membership or kit colours.'],
   ['Foreign exchange','October 9, 2026 EUR/GBP reference rate 0.846328; later rates must be recorded explicitly for each future batch.'],
   ['Kit colours','Dedicated Kit colours sheet: 2026/27 sourced shirt descriptions and their closest SWOS palette mappings, with status and source per club. Full kit data only when shorts/socks sourced. No TEAM.* file is changed.'],
   ['Quality checks','This tab flags duplicate shirt numbers, player-name collisions, invalid position or value entries. Name collisions do not automatically imply a player belongs to two clubs.'],
   ['Nationality evidence','The Players sheet records a primary URL and checked date for newly verified nationality fields; do not treat absent evidence as proof.'],
   ['Official PL 2026/27 evidence','Premier League club, player and shirt number matched to the 22 Sep 2026 official list for all 320 selected PL players; does not independently verify valuation or skills.'],
   ['Official club checks','Individual dated club announcements or match lineups verify the selected players and shirt numbers. The Leicester set of 16 is checked; the August list is superseded where newer match lineups identify later signings. A verification is point-in-time, not a permanent guarantee.'],
   ['Independent match sheets','Dated third-party lineup evidence, not official club-issued data. Barnsley has 16 selected players matched to numbered September/October lineups. This is point-in-time squad evidence, not market values.'],
   ['Bromley and Wigan checks','Bromley 16/16 selected players linked to the official first-team page; Wigan 16/16 linked to a separately classified independently maintained 2026/27 season archive. Wigan 2 extra official 26/27 shirt-store cross checks. No valuations changed.'],
   ['York Crawley Exeter review','43 additional named 2026/27 player squad records researched; York first-party, Crawley and Exeter independent. Five October absences now have independent season and match evidence. See Membership review for history.'],
   ['Season roster checks','Independent season-wide roster pages are not official football club sources. Separate sheet, source attribution and snapshot date prevent them being mistaken for club announcements.'],
   ['Northampton & Rotherham 20 Oct','32 more player-and-shirt links, sources and cross-checks, 14 previously unlinked squad records. Existing £ values, nationality, position, game/career files remain unchanged.'],
   ['Klaidi Lolos shirt discrepancy','FootballSquads reports #20; Sporx says #25. Research #20 remains in SWOS until stronger club-issued evidence. Quality checks tab makes this disagreement visible.'],
   ['Leicester Watson correction','Tom Watson #20 (old research) corrected to Tommy Watson #23, as officially shown in October match lineups. Harry Howell wears #20. All player valuations untouched.'],
   ['Age / goals / assists','Not included because SWOS does not need them in the current priority pass'],
   ['Source date','Each player inherits their club source/snapshot; generating the workbook does not reverify football facts'],
   ['Source of truth','Generated automatically from the same embedded research packs used by SWOS Studio'],
   ['20 Oct valuation review','Batch O adds five 2026/27 player valuations linked to individually named squad profiles, five missing numeric values recorded as unpublished, and three number mismatches in Quality checks. Currency uses a 9 Oct comparison rate.'],
   ['20 October verification','West Brom Jimmy Morgan #11 and Mikey Johnston #10; Cambridge Gabriel Breeze #13 and Callum Perry #3. All four have individual source links. Existing market values remain unchanged.'],
   ['Version','2026/27 master; regeneration on each Vercel build']
  ],[35,100],{}]
];
const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
'<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF0B1426"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF9C2424"/><name val="Calibri"/></font></fonts>'+
'<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5D547"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE4E4"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDFF3E7"/><bgColor indexed="64"/></patternFill></fill></fills>'+
'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
'<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1"/></cellXfs>'+
'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
const contents = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
...sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'),'</Types>'].join('');
const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+
sheets.map((s,i)=>'<sheet name="'+xml(s[0])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
const workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+
'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
const files = [
 ['[Content_Types].xml',contents],['_rels/.rels',rels],['xl/workbook.xml',workbook],['xl/_rels/workbook.xml.rels',workbookRels],['xl/styles.xml',styles],
 ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',worksheet(s[1],s[2],s[3])])
];
const crcTable = new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c&1)?0xEDB88320^(c>>>1):c>>>1;crcTable[i]=c>>>0;}
function crc32(bytes){let c=0xFFFFFFFF;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function zip(entries){
 let length=0,centralLength=0;const local=[],central=[];
 for(const [name,text] of entries){
  const n=Buffer.from(name),data=Buffer.from(text,'utf8'),checksum=crc32(data);
  const head=Buffer.alloc(30);head.writeUInt32LE(0x04034b50,0);head.writeUInt16LE(20,4);head.writeUInt16LE(0,6);head.writeUInt16LE(0,8);head.writeUInt32LE(checksum,14);head.writeUInt32LE(data.length,18);head.writeUInt32LE(data.length,22);head.writeUInt16LE(n.length,26);
  const record=Buffer.alloc(46);record.writeUInt32LE(0x02014b50,0);record.writeUInt16LE(20,4);record.writeUInt16LE(20,6);record.writeUInt32LE(checksum,16);record.writeUInt32LE(data.length,20);record.writeUInt32LE(data.length,24);record.writeUInt16LE(n.length,28);record.writeUInt32LE(length,42);
  local.push(head,n,data);central.push(record,n);length+=head.length+n.length+data.length;centralLength+=record.length+n.length;
 }
 const foot=Buffer.alloc(22);foot.writeUInt32LE(0x06054b50,0);foot.writeUInt16LE(entries.length,8);foot.writeUInt16LE(entries.length,10);foot.writeUInt32LE(centralLength,12);foot.writeUInt32LE(length,16);
 return Buffer.concat([...local,...central,foot]);
}
fs.writeFileSync(path.join(OUTPUT,'SWOS_Master_2026-27.xlsx'),zip(files));
const appFile=path.join(ROOT,'index.html');
let live=fs.readFileSync(appFile,'utf8');
const anchor='<button class="btn big section-gap" id="masterCsvAll">Download full 92-club master CSV</button>';
if(!live.includes(anchor))throw new Error('Master tracker: cannot attach download button; existing editor layout changed.');
live=live.replace(anchor,anchor+'<a class="btn btn-green big section-gap" href="/downloads/SWOS_Master_2026-27.xlsx" download>Download formatted Excel workbook (.xlsx)</a>');
fs.writeFileSync(appFile,live,'utf8');
console.log('SWOS master exports: '+baseline.clubCount+' clubs, '+baseline.playerCount+' players, '+audit.valued+' valuations, '+audit.swosReady+' SWOS-ready; '+audit.kitShirtsSourced+' kit shirts sourced. Workbook and CSV generated.');
