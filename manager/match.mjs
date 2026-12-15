// Independent event simulation. Identical lineup, fixture and tactics give the same replay.
import {validateRequest} from './external.mjs';
export const ENGINE='touchline-90-v1';
export function play(r){
 validateRequest(r);
 const {protocol,requestId,careerId,season,round,home,away}=r;
 let seed=2166136261;
 for(const c of JSON.stringify([careerId,season,round,home,away]))seed=Math.imul(seed^c.charCodeAt(0),16777619);
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
 const teams=[home,away].map((t,i)=>{
  const intent={Aggressive:1,Balanced:0,Cautious:-1}[t.style];
  const xi=t.lineup.map(p=>({...p,strength:p.ability*(.6+.004*p.fitness)*(p.slot===p.role?1:.73)}));
  const line=(role,count)=>{
   const group=xi.filter(p=>p.slot===role);
   return group.reduce((n,p)=>n+p.strength,0)/group.length+3*(group.length-count);
  };
  return {xi,intent,attack:line('FW',2)+4*intent,mid:line('MF',4)+(i?0:3),defence:line('DF',4)-5*intent,keeper:line('GK',1),shots:0,onTarget:0,goals:0,ball:0};
 });
 const events=[];
 for(let minute=1;minute<=90;minute++){
  const i=random()<limit(.5+(teams[0].mid-teams[1].mid)/155,.25,.75)?0:1;
  const a=teams[i],b=teams[1-i];a.ball++;
  const press=a.intent*minute/90;
  if(random()>limit(.255+(a.mid-b.mid)/480+(a.attack-b.defence)/450-.014*press,.09,.47))continue;
  const options=a.xi.filter(p=>p.slot!=='GK');
  const weights=options.map(p=>({DF:1,MF:4,FW:10}[p.slot])*p.strength);
  let choice=random()*weights.reduce((a,b)=>a+b);
  const shooter=options.find((p,j)=>(choice-=weights[j])<=0)||options.at(-1);
  a.shots++;
  const aim=random()<limit(.37+(shooter.strength-b.defence)/300,.17,.65);
  const goal=aim&&random()<limit(.31+(shooter.strength-b.keeper)/265,.08,.62)&&a.goals<30;
  if(aim)a.onTarget++;
  if(goal)a.goals++;
  events.push({minute,side:i,playerId:shooter.id,player:shooter.name,outcome:goal?'Goal':aim?'Saved':'Wide'});
 }
 const result={protocol,requestId,careerId,season,round,home:home.id,away:away.id,engine:ENGINE,hg:teams[0].goals,ag:teams[1].goals};
 return {result,events,stats:teams.map(({shots,onTarget,ball})=>({shots,onTarget,ball}))};
}
