import fs from 'node:fs';
const read=file=>JSON.parse(fs.readFileSync('data/'+file+'.json','utf8'));
const pack=read('manager-squads-2026-12-16');
const stats=read('manager-performance-2026-12-16');
export const rosterFiles=['database-evidence-2026-12-16-batch-l','database-evidence-2026-12-17-batch-m','database-evidence-2026-12-17-batch-n','database-evidence-2026-12-18-batch-o','database-evidence-2026-12-20-batch-p','database-evidence-2026-12-21-batch-s','database-evidence-2026-12-22-batch-t','database-evidence-2026-12-22-batch-u'];
export const rosterPacks=rosterFiles.map(read);
export const currentRoster={replacements:rosterPacks.flatMap(p=>p.replacements)};
const observations=read('valuation-observations-2026-12-15');
const followups=read('roster-cross-checks-2026-12-15');
const key=(id,name)=>id+'|'+name;
const targets=new Map();
const snapshots=new Map();
for(const club of pack.clubs){
 for(const [player,name,shirt,role,country] of club.rows){
  const id=key(club.id,player);
  if(targets.has(id)||!Number.isInteger(shirt)||!/^[GDMF]$/.test(role)||!club.url.startsWith('https://'))throw Error('Invalid club evidence '+id);
  targets.set(id,{name,shirt,role,country,url:club.url,checked:pack.checkedAt});
 }
}
// Current roster evidence is independent of the historical squad snapshot.
const replacements=new Map();
const numberCorrections=new Map();
const roleObservations=new Map();
const countryCorrections=new Map();
const positionReviews=new Map();
const matchReviews=new Map();
for(const batch of rosterPacks){
const sourceOK=s=>s&&typeof s.url==='string'&&new URL(s.url).protocol==='https:'&&(s.date===null||(/^\d{4}-\d{2}-\d{2}$/.test(s.date)&&s.date<=batch.checkedAt));
if(batch.season!=='2026/27'||batch.schemaVersion!==1)throw Error('Current roster evidence schema');
for(const entry of batch.replacements){
 const {clubId,outgoing,incoming,squad,countryRole,datedMembership,departure,crossChecks,etv}=entry;
 const k=key(clubId,outgoing.name),target=key(clubId,incoming.name);
 const role=entry.officialGroup??['G','D','D','D','M','M','M','F'][incoming.position];
 const allowed=['G','D','D','D','MF','MF','M','F'][incoming.position];
 if(replacements.has(k)||targets.has(target)||(!outgoing.review&&!(entry.discoveredDeparture===true&&outgoing.review===null&&departure.date))||incoming.name===outgoing.name||!/^[GDMF]$/.test(role)||!allowed?.includes(role)||
  !Number.isInteger(incoming.shirt)||incoming.shirt<1||incoming.shirt>99||typeof incoming.nationality!=='string'||!incoming.nationality||
  !(incoming.age===null||Number.isInteger(incoming.age)&&incoming.age>=16&&incoming.age<=45)||
  ![squad,countryRole,datedMembership,departure,...crossChecks].every(sourceOK)||!datedMembership.date||
  etv.provider!=='FootballTransfers'||etv.currency!=='EUR'||etv.classification!=='model_estimate'||!Number.isFinite(etv.amount)||etv.amount<=0||
  !etv.url.startsWith('https://www.footballtransfers.com/en/teams/')||etv.checkedAt!==batch.checkedAt||
  (etv.providerDate!==null&&(!etv.dateSource||!sourceOK({url:etv.dateSource,date:etv.providerDate}))))throw Error('Invalid current roster evidence '+k);
 const corroborated=entry.classification==='corroborated_match_replacement';
 if(corroborated&&(!Array.isArray(entry.numberSources)||entry.numberSources.length<2||new Set(entry.numberSources.map(q=>q.url)).size!==entry.numberSources.length||!entry.numberSources.every(q=>q.kind==='independent'&&q.date&&sourceOK(q))||squad.kind!=='club'||departure.kind!=='club'))throw Error('Invalid corroborated replacement '+k);
 replacements.set(k,entry);
 if(!corroborated)targets.set(target,{name:incoming.name,shirt:incoming.shirt,role,country:incoming.nationality,url:squad.url,checked:batch.checkedAt});
}
for(const entry of batch.shirtCorrections){
 const {clubId,player,from,to,role,sheet,roleEvidence,crossChecks}=entry;
 const k=key(clubId,player);
 if(targets.has(k)||!Number.isInteger(from)||!Number.isInteger(to)||from===to||to<1||to>99||!/^[GDMF]$/.test(role)||!sheet.date||!roleEvidence.date||![sheet,roleEvidence,...crossChecks].every(sourceOK))throw Error('Invalid current shirt evidence '+k);
 numberCorrections.set(k,entry);
 targets.set(k,{name:player,shirt:to,role,country:null,url:sheet.url,checked:batch.checkedAt});
}
for(const entry of batch.roleObservations??[]){
 const {clubId,player,publishedName,shirt,role,country,squad,roleEvidence,datedMembership,crossChecks}=entry;
 const k=key(clubId,player);
 if(targets.has(k)||!publishedName||!Number.isInteger(shirt)||shirt<1||shirt>99||!/^[GDMF]$/.test(role)||!(country===null||typeof country==='string')||!datedMembership.date||![squad,roleEvidence,datedMembership,...crossChecks].every(sourceOK))throw Error('Invalid broad role evidence '+k);
 roleObservations.set(k,entry);
 targets.set(k,{name:publishedName,shirt,role,country,url:squad.url,checked:batch.checkedAt});
}
for(const entry of batch.countryCorrections??[]){
 const k=key(entry.clubId,entry.player);
 if(countryCorrections.has(k)||entry.from===entry.to||targets.get(k)?.country!==entry.to||!entry.source.date||![entry.source,...entry.crossChecks].every(sourceOK))throw Error('Invalid affiliation evidence '+k);
 countryCorrections.set(k,entry);
}
for(const e of batch.corroboratedMatchReviews??[]){
 const k=key(e.clubId,e.player),allowed=['G','D','D','D','MF','MF','M','F'][e.position];
 const existing=targets.get(k);
 const confirmedDirectoryMismatch=e.previousOfficial&&existing&&JSON.stringify(e.previousOfficial)===JSON.stringify(existing)&&existing.shirt!==e.toShirt&&e.fromShirt===e.toShirt;
 if(matchReviews.has(k)||(existing&&!confirmedDirectoryMismatch)||(!existing&&e.previousOfficial)||!allowed?.includes(e.group)||!/^[GDMF]$/.test(e.group)||
    ![e.fromShirt,e.toShirt].every(n=>Number.isInteger(n)&&n>=1&&n<=99)||e.firstParty.kind!=='club'||!e.firstParty.date||
    e.numberSources.length<2||new Set(e.numberSources.map(q=>q.url)).size!==e.numberSources.length||!e.numberSources.some(q=>q.kind==='independent'&&q.date)||!e.note||
    (e.fromPosition!==undefined&&(!Number.isInteger(e.fromPosition)||e.fromPosition<0||e.fromPosition>7||e.fromPosition===e.position))||
    ![e.firstParty,e.roleSource,...e.numberSources].every(sourceOK))throw Error('Invalid corroborated match evidence '+k);
 matchReviews.set(k,{...e,checkedAt:batch.checkedAt});
}
for(const e of batch.positionReviews??[]){
 const k=key(e.clubId,e.player),official=targets.get(k),allowed=['G','D','D','D','MF','MF','M','F'][e.toPosition];
 if(positionReviews.has(k)||!official||official.shirt!==e.shirt||official.role!==e.previousOfficialGroup||
    !Number.isInteger(e.fromPosition)||e.fromPosition<0||e.fromPosition>7||!Number.isInteger(e.toPosition)||!/^[GDMF]$/.test(e.verifiedGroup)||!allowed?.includes(e.verifiedGroup)||
    e.source.kind!=='club'||![e.source,...e.crossChecks].every(sourceOK)||!e.note)throw Error('Invalid detailed position evidence '+k);
 positionReviews.set(k,{...e,checkedAt:batch.checkedAt});
}
}
for(const [id,name,source,publishedName,sample,value] of stats.rows){
 const ref=stats.sources.find(x=>x.id===source);
 if(!ref||!Number.isFinite(value)||value<0)throw Error('Invalid performance '+name);
 const k=key(id,name),rows=snapshots.get(k)||[];
 if(rows.some(r=>r.metric===ref.metric))throw Error('Duplicate metric '+k);
 rows.push({...ref,publishedName,sample,value});
 snapshots.set(k,rows);
}

// The archival editor data remains intact. Only the starting database for new careers changes.
export function reconcile(c,p,a,old){
 const r=pack.replacement;
 if(c.id===r.id&&p.name===r.out){
  if(p.shirt!==r.shirt||p.position!==0||p.value!==null||!a.membershipReviewStatus)throw Error('Recheck retired keeper');
  Object.assign(p,{previousName:p.name,name:r.in,nationality:'Jamaica',age:null,value:null,changeUrl:r.profile,departureUrl:r.departure});
  old={}; // never carry across minutes, age or scoring from a departed player
 }
 const replacement=replacements.get(key(c.id,p.name));
 if(replacement){
  const o=replacement.outgoing,i=replacement.incoming;
  if(p.name!==o.name||p.shirt!==o.shirt||p.position!==o.position||p.nationality!==o.nationality||p.value!==o.gbpMillions||(a.membershipReviewStatus??null)!==o.review||
     c.players.some(q=>q!==p&&(q.name===i.name||q.shirt===i.shirt)))throw Error('Recheck replacement '+key(c.id,p.name));
  const previous={previousName:p.name,previousValue:p.value,previousNationality:p.nationality};
  if(p.shirt!==i.shirt)previous.previousShirt=p.shirt;
  if(p.position!==i.position)previous.previousPosition=p.position;
  Object.assign(p,previous,i,{value:null,changeUrl:replacement.squad.url,departureUrl:replacement.departure.url,replacementEvidence:replacement});
  old={}; // never carry across outgoing player's value, age, minutes, goals or estimates
 }
 const number=numberCorrections.get(key(c.id,p.name));
 if(number){
  if(p.shirt!==number.from||c.players.some(q=>q!==p&&q.shirt===number.to))throw Error('Recheck current match shirt '+p.name);
  p.previousShirt=p.shirt;p.shirt=number.to;p.changeUrl=number.sheet.url;p.numberEvidence=number;
 }
 const k=key(c.id,p.name),official=targets.get(k);
 const edit=(list,field)=>{
  const entry=list.find(([id,name])=>id===c.id&&name===p.name);
  if(!entry)return;
  const [,,from,to,url]=entry;
  if(!official||p[field]!==from||(field==='shirt'?(official.shirt!==to||c.players.some(q=>q.shirt===to)):official.role!=='M'))throw Error('Review change '+k);
  p[field==='shirt'?'previousShirt':'previousPosition']=from;
  p[field]=to;p.changeUrl=url;
 };
 edit(pack.shirtChanges,'shirt');
 edit(pack.roleChanges,'position');
 p.official=official||null;
 const change=p.previousName||p.previousShirt;
 const follow=followups.entries.find(e=>e.clubId===c.id&&e.player===p.name);
 p.followUp=replacement?{sourceUrl:replacement.datedMembership.url,evidenceDate:replacement.datedMembership.date,note:replacement.note}:number?{sourceUrl:number.roleEvidence.url,evidenceDate:number.roleEvidence.date,note:number.note}:change?null:follow||null;
 p.squadUrl=change?(replacement?.squad.url??official.url):a.squadSourceUrl;
 p.sourceLinked=!!p.squadUrl;
 p.review=change?'':a.membershipReviewStatus||(!a.squadSourceUrl?'Check squad or number':'');
 if(official&&official.shirt!==p.shirt)p.review='Check number '+p.shirt+' / '+official.shirt;
 const roleObs=roleObservations.get(k);
 if(roleObs){
  if(p.shirt!==roleObs.shirt||a.membershipReviewStatus||!a.squadSourceUrl||(roleObs.country&&p.nationality!==roleObs.country))throw Error('Recheck broad role '+k);
  p.roleEvidence=roleObs;p.squadUrl=roleObs.squad.url;
  p.followUp={sourceUrl:roleObs.datedMembership.url,evidenceDate:roleObs.datedMembership.date,note:roleObs.note};
 }
 const country=countryCorrections.get(k);
 if(country){
  if(p.nationality!==country.from||a.nationality!==country.from||official?.country!==country.to)throw Error('Recheck affiliation '+k);
  p.countryEvidence=country;p.nationality=country.to;
 }
 const pos=positionReviews.get(k);
 if(pos){
  if(p.position!==pos.fromPosition||a.position!==pos.fromPosition||p.shirt!==pos.shirt||p.review||p.previousPosition!==undefined)throw Error('Recheck detailed position '+k);
  p.positionEvidence=pos;
  if(pos.fromPosition!==pos.toPosition){p.previousPosition=p.position;p.position=pos.toPosition;p.changeUrl=pos.source.url;}
 }
 const match=matchReviews.get(k);
 if(match){
  if(JSON.stringify(p.official)!==JSON.stringify(match.previousOfficial??null)||p.previousName||p.previousShirt||p.position!==(match.fromPosition??match.position)||p.shirt!==match.fromShirt||
     p.review!==match.previousReview||c.players.some(q=>q!==p&&(matchReviews.get(key(c.id,q.name))?.toShirt??q.shirt)===match.toShirt))throw Error('Recheck corroborated match '+k);
  if(match.fromShirt!==match.toShirt){p.previousShirt=p.shirt;p.shirt=match.toShirt;p.changeUrl=match.numberSources[0].url;}
  if(match.fromPosition!==undefined){if(a.position!==match.fromPosition||p.previousPosition!==undefined)throw Error('Recheck match position '+k);p.previousPosition=p.position;p.position=match.position;p.changeUrl=match.roleSource.url;}
  p.matchReview=match;p.sourceLinked=true;p.review='';p.squadUrl=match.firstParty.url;
  p.followUp={sourceUrl:match.firstParty.url,evidenceDate:match.firstParty.date,note:match.note};
 }
 p.countryReview=!!official?.country&&official.country.replaceAll('’',"'").replace(' & ','-')!==p.nationality;
 const obs=observations.entries.find(e=>e.clubId===c.id&&e.player===p.name);
 if(!replacement&&(p.previousName||obs)){
  p.estimates=p.previousName?[r.estimate]:obs.estimates;
  p.estimateStatus=p.previousName?'estimate_only':obs.status;
  p.estimateChecked=p.previousName?pack.checkedAt:observations.checkedAt;
  p.estimateNote=obs?.note||'';
 }
 return old;
}

export function compareRole(p,allowed,published){
 if(p.matchReview){
  const oldAllowed=['G','D','D','D','MF','MF','M','F'][p.matchReview.fromPosition??p.position];
  const oldMismatch=(p.seasonRole&&!oldAllowed.includes(p.seasonRole))||(published.length&&!published.some(v=>oldAllowed.includes(v)));
  const prior=oldMismatch?'Check role':(!published.length&&!p.seasonRole?'No source':'Compatible');
  if(prior!==p.matchReview.previousRoleStatus||p.seasonRole!==p.matchReview.previousSeasonRole||p.publishedPosition!==p.matchReview.previousProviderPosition||!allowed.includes(p.matchReview.group))throw Error('Recheck corroborated role '+p.name);
  p.roleStatus='Corroborated match role';return;
 }
 if(p.replacementEvidence?.classification==='corroborated_match_replacement'){if(!published.some(v=>allowed.includes(v)))throw Error('Recheck corroborated replacement role '+p.name);p.roleStatus='Corroborated match role';return;}
 if(!p.official||p.review)return;
 if(p.positionEvidence){
  if(p.seasonRole!==p.positionEvidence.previousSeasonRole||p.publishedPosition!==p.positionEvidence.previousProviderPosition||!allowed.includes(p.positionEvidence.verifiedGroup))throw Error('Recheck prior position sources '+p.name);
  p.roleStatus='Role evidence resolved';return;
 }
 const compatible=allowed.includes(p.official.role);
 // A club group and a second source must agree to settle a broad position.
 if(!compatible)p.roleStatus='Check role';
 else if(p.roleStatus==='No source'||published.includes(p.official.role)||p.seasonRole===p.official.role)p.roleStatus='Club group matches';
}

// Conservative model bonuses, never changes to underlying valuations or overall ratings.
// Volume matters as well as rate. Missing data and short samples never penalise a player.
export function calibrate(c,p){
 const rows=snapshots.get(key(c.id,p.name));
 if(!rows)return;
 p.performance=[];
 for(const {division,metric,sample,value,url,publishedName} of rows){
  if(c.division!==division||p.review)throw Error('Recheck performance '+p.name);
  let skill,bonus=0;
  if(metric==='goals90'){skill='finishing';if(sample>=5)bonus=value>=.65?2:value>=.35?1:0}
  else if(metric==='goals'){skill='finishing';if(value>=10)bonus=1}
  else if(metric==='passes90'){skill='passing';if(sample>=85&&value>=40)bonus=value>=60&&sample>=90?2:1}
  else if(metric==='tackles90'){skill='defending';if(sample>=20)bonus=value>=3?2:value>=2?1:0}
  else if(metric==='savePct'){skill='keeping';if(sample>=10&&p.position===0)bonus=value>=75?2:value>=70?1:0}
  else throw Error('Unknown performance metric');
  bonus=Math.min(bonus,96-p.profile[skill]);
  p.profile[skill]+=bonus;
  p.performance.push({metric,value,sample,skill,bonus,url,publishedName});
 }
}

export const headings=['Official list','Listed as','Listed shirt','Listed group','Football country','List checked','Country review','Previous player','Previous shirt','Previous position code','Change evidence','Departure evidence','Follow-up evidence','Follow-up date','Estimate review','Estimates checked','Estimate sources (EUR, provider date if published)','Performance checked','Performance observations and model bonuses','Archived outgoing GBP millions','Outgoing nationality','Replacement or number evidence JSON','ETV provider date (if confirmed)','ETV classification','Broad role evidence JSON','Football affiliation correction evidence JSON','Detailed position evidence JSON','Corroborated match evidence JSON'];
export function evidenceCells(p){
 const o=p.official;
 return [o?.url,o?.name,o?.shirt,o?.role,o?.country,o?.checked,p.countryReview?'Review':'',p.previousName,p.previousShirt,p.previousPosition,p.changeUrl,p.departureUrl,p.followUp?.sourceUrl,p.followUp?.evidenceDate,p.estimateStatus,p.estimateChecked,
  p.estimates?.map(e=>[e.provider,e.sourceName,e.eur,e.lastChange||'undated',e.url].join(' ')).join(' | '),
  p.performance?stats.checkedAt:'',p.performance?.map(e=>[e.metric,e.value,e.skill,'+'+e.bonus,e.url].join(' ')).join(' | '),p.previousValue,p.previousNationality,p.replacementEvidence?JSON.stringify(p.replacementEvidence):p.numberEvidence?JSON.stringify(p.numberEvidence):'',p.replacementEvidence?.etv.providerDate,p.etv!=null?'model_estimate':'',p.roleEvidence?JSON.stringify(p.roleEvidence):'',p.countryEvidence?JSON.stringify(p.countryEvidence):'',p.positionEvidence?JSON.stringify(p.positionEvidence):'',p.matchReview?JSON.stringify(p.matchReview):''];
}
