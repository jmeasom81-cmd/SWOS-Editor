// Versioned original match-adapter exchange, independent of any legacy format.
import * as E from './engine.mjs';
export const PROTOCOL=1;
const keys=(obj,allowed)=>obj&&Object.keys(obj).length===allowed.length&&allowed.every(k=>Object.hasOwn(obj,k));
const str=(v,max=150)=>typeof v==='string'&&v.length>0&&v.length<=max;
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const id=v=>str(v,150)&&/^[a-zA-Z0-9_:. -]+$/.test(v);
const safeId=v=>str(v,220)&&/^[a-zA-Z0-9_:.\-]+$/.test(v);
export function validEngine(v){return str(v,80)&&/^[a-zA-Z0-9_.-]+$/.test(v)}
function sideValid(t){
 return keys(t,['id','name','formation','style','lineup'])&&id(t.id)&&str(t.name)&&Object.hasOwn(E.FORMATIONS,t.formation)&&E.STYLES.includes(t.style)&&Array.isArray(t.lineup)&&t.lineup.length===11&&new Set(t.lineup.map(p=>p?.id)).size===11&&t.lineup.every(p=>keys(p,['id','name','role','slot','ability','fitness'])&&id(p.id)&&str(p.name)&&E.ROLES.includes(p.role)&&E.ROLES.includes(p.slot)&&int(p.ability,1,100)&&int(p.fitness,0,100))&&E.ROLES.every((r,i)=>t.lineup.filter(p=>p.slot===r).length===E.FORMATIONS[t.formation][i]);
}
export function validateRequest(r){
 if(!keys(r,['protocol','requestId','careerId','revision','season','round','division','managedClubId','home','away'])||r.protocol!==PROTOCOL||!safeId(r.requestId)||!safeId(r.careerId)||!int(r.revision,0,Number.MAX_SAFE_INTEGER)||!int(r.season,2026,2200)||!int(r.round,0,45)||!E.DIVISIONS.includes(r.division)||!sideValid(r.home)||!sideValid(r.away)||r.home.id===r.away.id||![r.home.id,r.away.id].includes(r.managedClubId)||r.requestId!==[r.careerId,r.season,r.round,r.revision].join(':'))throw Error('Invalid match request');
 if(new Set([...r.home.lineup,...r.away.lineup].map(p=>p.id)).size!==22)throw Error('Duplicate match players');
 return r;
}
// Apply the selected slot's skill adjustment before dispatch. Protocol 1 stays unchanged.
// Legacy careers with no offsets keep their saved ability.
export function matchAbility(p,slot){
 const index=E.ROLES.indexOf(slot);
 return Math.max(1,Math.min(100,Math.round(p.ability+.55*(p.skills?.[index]??0))));
}
export function matchRequest(s){
 const fixture=E.nextFixture(s);
 if(!fixture)throw Error('No fixture to send to an external engine');
 const side=clubId=>{
  const club=s.clubs.find(c=>c.id===clubId),own=clubId===s.clubId;
  const formation=own?s.formation:'4-4-2',style=own?s.style:'Balanced';
  const ids=own?s.lineup:E.autoLineup(s,clubId,formation);
  return {id:club.id,name:club.name,formation,style,lineup:E.formationSlots(ids.map(id=>s.players.find(p=>p.id===id)),formation).map(({role:slot,player:p})=>({id:p.id,name:p.name,role:p.role,slot,ability:matchAbility(p,slot),fitness:p.fitness}))};
 };
 return validateRequest({protocol:PROTOCOL,requestId:[s.careerId,s.season,s.round,s.updatedAt].join(':'),careerId:s.careerId,revision:s.updatedAt,season:s.season,round:s.round,division:fixture.division,managedClubId:s.clubId,home:side(fixture.home),away:side(fixture.away)});
}
export function validateResult(req,r){
 validateRequest(req);
 if(!r||r.protocol!==PROTOCOL||r.requestId!==req.requestId||r.careerId!==req.careerId||r.season!==req.season||r.round!==req.round||r.home!==req.home.id||r.away!==req.away.id||!validEngine(r.engine)||!int(r.hg,0,30)||!int(r.ag,0,30))throw Error('External result does not match the requested fixture or has invalid scores');
 return {protocol:r.protocol,requestId:r.requestId,careerId:r.careerId,season:r.season,round:r.round,home:r.home,away:r.away,engine:r.engine,hg:r.hg,ag:r.ag};
}
export function applyExternalResult(s,req,result){
 const r=validateResult(req,result);
 // No stale or altered squad/tactics, even if another caller kept the same revision.
 if(JSON.stringify(matchRequest(s))!==JSON.stringify(req))throw Error('Career or match setup changed while the external match was running');
 E.advance(s,{hg:r.hg,ag:r.ag});
 const own=s.results.find(m=>m.round===r.round&&m.home===r.home&&m.away===r.away);
 own.method='external-automatic';own.engine=r.engine;own.requestId=r.requestId;
 return E.validateCareer(s);
}

// Local adapter only. No fallback result, simulator or generated event data.
export async function runAdapterWeeks({initial,weeks,engine,dispatch,save,stop=()=>false,onWeek=()=>{}}){
 if(!validEngine(engine)||!Number.isSafeInteger(weeks)||weeks<1||weeks>5)throw Error('Invalid adapter batch');
 let current=initial,played=0;
 const end=Math.min(46,initial.round+weeks);
 while(current.round<end&&!stop()){
  const next=structuredClone(current);
  if(E.nextFixture(next)){
   const request=matchRequest(next);
   const result=await dispatch(structuredClone(request));
   if(result?.engine!==engine)throw Error('External adapter identity changed');
   applyExternalResult(next,request,result);
   played++;
  }else E.advance(next);
  current=await save(next);
  onWeek(current,played);
 }
 return current;
}
