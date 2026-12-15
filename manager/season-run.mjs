import * as E from './engine.mjs';
import * as X from './external.mjs';
import {ENGINE} from './match.mjs';

// Build one candidate at a time. Only a successful atomic save publishes a week.
export async function runWeeks({initial,weeks,simulate,save,onWeek=()=>{},stop=()=>false}){
 if(!Number.isInteger(weeks)||weeks<1||weeks>46)throw Error('Invalid number of weeks');
 let current=initial;
 const end=Math.min(46,initial.round+weeks);
 while(current.round<end&&!stop()){
  const copy=structuredClone(current);
  if(E.nextFixture(copy)){
   if(copy.round!==initial.round){
    const players=E.squad(copy).sort((a,b)=>b.ability*(60+b.fitness)-a.ability*(60+a.fitness));
    E.chooseLineup(copy,E.formationSlots(players,copy.formation).map(x=>x.player.id));
   }
   const req=X.matchRequest(copy),report=await simulate(req);
   if(report?.result?.engine!==ENGINE)throw Error('Unexpected simulation engine');
   X.validateResult(req,report.result);
   const scores=[0,0],attempts=[0,0],target=[0,0];
   let previous=0;
   for(const e of report.events){
    const side=[req.home,req.away][e.side];
    if(![0,1].includes(e.side)||!Number.isInteger(e.minute)||e.minute<=previous||e.minute>90||!['Wide','Saved','Goal'].includes(e.outcome)||!side.lineup.some(p=>p.id===e.playerId&&p.name===e.player))throw Error('Invalid match event');
    previous=e.minute;attempts[e.side]++;
    if(e.outcome!=='Wide')target[e.side]++;
    if(e.outcome==='Goal')scores[e.side]++;
   }
   if(scores[0]!==report.result.hg||scores[1]!==report.result.ag||report.stats.length!==2||report.stats.some((v,i)=>v.shots!==attempts[i]||v.onTarget!==target[i]||!Number.isInteger(v.ball)||v.ball<0)||report.stats[0].ball+report.stats[1].ball!==90)throw Error('Inconsistent match report');
   X.applyExternalResult(copy,req,report.result);
   const m=copy.results.find(x=>x.requestId===req.requestId);
   m.method='simulated';
   m.summary={stats:report.stats,goals:report.events.filter(e=>e.outcome==='Goal').map(e=>[e.minute,e.side,e.playerId])};
   copy.lastReport=report;
  }else E.advance(copy);
  current=save(copy);
  onWeek(current);
 }
 return current;
}
export function seasonStats(s){
 const games=s.results.filter(x=>x.engine===ENGINE&&Array.isArray(x.summary?.goals)&&Array.isArray(x.summary?.stats)&&x.summary.stats.length===2&&(x.home===s.clubId||x.away===s.clubId));
 const scorers=new Map(),totals={games:games.length,shots:0,onTarget:0,cleanSheets:0,goals:0,conceded:0,points:0};
 for(const m of games){
  const side=m.home===s.clubId?0:1,own=m.summary.stats[side],gf=side?m.ag:m.hg,ga=side?m.hg:m.ag;
  totals.goals+=gf;totals.conceded+=ga;totals.points+=gf>ga?3:gf===ga?1:0;
  if(!ga)totals.cleanSheets++;
  totals.shots+=Number(own?.shots)||0;totals.onTarget+=Number(own?.onTarget)||0;
  for(const g of m.summary.goals)if(g?.[1]===side)scorers.set(g[2],(scorers.get(g[2])||0)+1);
 }
 return {...totals,scorers:[...scorers].sort((a,b)=>b[1]-a[1]).map(([id,n])=>[s.players.find(p=>p.id===id)?.name||'Unknown player',n])};
}
