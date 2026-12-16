import fs from 'node:fs';
const read=file=>JSON.parse(fs.readFileSync('data/'+file+'.json','utf8'));
const pack=read('manager-squads-2026-12-16');
const stats=read('manager-performance-2026-12-16');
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
 p.followUp=change?null:follow||null;
 p.squadUrl=change?official.url:a.squadSourceUrl;
 p.sourceLinked=!!p.squadUrl;
 p.review=change?'':a.membershipReviewStatus||(!a.squadSourceUrl?'Check squad or number':'');
 if(official&&official.shirt!==p.shirt)p.review='Check number '+p.shirt+' / '+official.shirt;
 p.countryReview=!!official?.country&&official.country.replaceAll('’',"'").replace(' & ','-')!==p.nationality;
 const obs=observations.entries.find(e=>e.clubId===c.id&&e.player===p.name);
 if(p.previousName||obs){
  p.estimates=p.previousName?[r.estimate]:obs.estimates;
  p.estimateStatus=p.previousName?'estimate_only':obs.status;
  p.estimateChecked=p.previousName?pack.checkedAt:observations.checkedAt;
  p.estimateNote=obs?.note||'';
 }
 return old;
}

export function compareRole(p,allowed,published){
 if(!p.official||p.review)return;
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

export const headings=['Official list','Listed as','Listed shirt','Listed group','Football country','List checked','Country review','Previous player','Previous shirt','Previous position code','Change evidence','Departure evidence','Follow-up evidence','Follow-up date','Estimate review','Estimates checked','Estimate sources (EUR, provider date if published)','Performance checked','Performance observations and model bonuses'];
export function evidenceCells(p){
 const o=p.official;
 return [o?.url,o?.name,o?.shirt,o?.role,o?.country,o?.checked,p.countryReview?'Review':'',p.previousName,p.previousShirt,p.previousPosition,p.changeUrl,p.departureUrl,p.followUp?.sourceUrl,p.followUp?.evidenceDate,p.estimateStatus,p.estimateChecked,
  p.estimates?.map(e=>[e.provider,e.sourceName,e.eur,e.lastChange||'undated',e.url].join(' ')).join(' | '),
  p.performance?stats.checkedAt:'',p.performance?.map(e=>[e.metric,e.value,e.skill,'+'+e.bonus,e.url].join(' ')).join(' | ')];
}
