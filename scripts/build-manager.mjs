import {reconcile,compareRole,calibrate,headings,evidenceCells,currentRoster,rosterFiles} from './manager-evidence.mjs';
import fs from 'node:fs';
const audit=JSON.parse(fs.readFileSync('dist/data/source-audit-2026-27.json','utf8'));
const master=JSON.parse(fs.readFileSync('data/master-2026-27.json','utf8'));
const ages=new Map(master.clubs.flatMap(c=>c.players.map(p=>[c.clubId+'|'+p.player,p.age])));
const data={season:'2026/27',clubs:audit.clubs.map(c=>({id:c.clubId,name:c.club,division:c.division,players:audit.players.filter(p=>p.clubId===c.clubId).map(p=>({name:p.player,shirt:p.shirt,nationality:p.nationality,position:p.position,value:p.marketValueM,sourceLinked:!!p.squadSourceUrl,age:ages.get(c.clubId+'|'+p.player)??null}))}))};
if(data.clubs.length!==92||data.clubs.some(c=>c.players.length!==16)||data.clubs.flatMap(c=>c.players).filter(p=>p.value===null).length!==audit.players.filter(p=>p.marketValueM===null).length)throw Error('Manager dataset failed integrity check');
fs.mkdirSync('dist/manager',{recursive:true});
const roles=JSON.parse(fs.readFileSync('data/manager-positions-2026-12-15.json'));
const prices=JSON.parse(fs.readFileSync('data/manager-etv-2026-12-15.json'));
const kits=JSON.parse(fs.readFileSync('data/kit-research-2026-27.json'));
data.checked=prices.checkedAt;
const csv=[['Club','Division','Shirt','Player','Nationality','Stored role','Published position','ETV EUR','ETV and position source','Checked','Previous GBP millions','Earlier value source','Squad evidence','Registration review','Home shirt','Shorts','Socks','Shirt source','Shorts source','Socks source','Model rating','Passing','Finishing','Defending','Keeping','FootballSquads role','Football nation code','Role source','Role checked','Position comparison',...headings]];
for(const c of data.clubs){
 const comparison=roles.clubs.find(t=>t.id===c.id);
 if(comparison){
  if(!comparison.url.startsWith('https://www.footballsquads.co.uk/eng/2026-2027/')||new Set(comparison.players.map(r=>r[0])).size!==comparison.players.length)throw Error('Invalid season evidence '+c.id);
  for(const [name,shirt,nat,role] of comparison.players)if(!c.players.some(p=>p.name===name&&p.shirt===shirt)||!/^[A-Z]{3}$/.test(nat)||!/^[GDMF]$/.test(role))throw Error('Evidence requires reconciliation '+name);
  c.roleUrl=comparison.url;
 }
 const team=prices.clubs.find(t=>t.clubId===c.id),kit=kits.clubs.find(t=>t.clubId===c.id);
 if(!team||!team.url.startsWith('https://www.footballtransfers.com/en/teams/')||new Set(team.players.map(p=>p[0])).size!==team.players.length)throw Error('Invalid ETV club '+c.id);
 const colour=n=>kits.swosPalette.find(p=>p.id===n)?.name??'Unconfirmed';
 c.kit={shirt:kit.description,shorts:colour(kit.home.shorts),socks:colour(kit.home.socks),url:kit.sourceUrl,components:kit.componentSources||{},complete:kit.fullComponentsSourced};
 c.priceUrl=team.url;
 for(const p of c.players){
  const a=audit.players.find(x=>x.clubId===c.id&&x.player===p.name);
  const old=reconcile(c,p,a,master.clubs.find(x=>x.clubId===c.id).players.find(x=>x.player===p.name));
  const secondary=comparison?.players.find(r=>r[0]===p.name&&r[1]===p.shirt);
  p.seasonRole=secondary?.[3]??null;p.nationCode=secondary?.[2]??null;
  const quote=team.players.find(x=>x[0]===p.name);
  const replacementQuote=p.replacementEvidence?.etv;
  p.etv=replacementQuote?.amount??quote?.[3]??null;p.publishedPosition=replacementQuote?.role??quote?.[2]??null;
  if(replacementQuote){
   if(replacementQuote.url!==team.url)throw Error('Recheck incoming estimate club '+p.name);
   p.etvEvidence=replacementQuote;
  }

  p.label=['GK','RB','LB','CB','RW/RM','LW/LM','CM','ST'][p.position];
  const allowed=['G','D','D','D','MF','MF','M','F'][p.position];
  const published=(p.publishedPosition||'').split(/[, ]+/).map(v=>({GK:'G',D:'D',M:'M',AM:'M',DM:'M',F:'F'})[v]).filter(Boolean);
  const mismatch=(p.seasonRole&&!allowed.includes(p.seasonRole))||(published.length&&!published.some(v=>allowed.includes(v)));
  p.roleStatus=mismatch?'Check role':(!published.length&&!p.seasonRole?'No source':'Compatible');
  compareRole(p,allowed,published);
  // Fixed gameplay conversion only. Keep both published currencies intact.
  const tier=['Premier League','Championship','League One','League Two'].indexOf(c.division);
  const price=p.etv!==null?p.etv*.846328/1e6:p.value;
  const mins=Number.isFinite(old.minutes)?Math.min(1,old.minutes/3000):.5;
  const scoring=old.minutes>=450&&old.goals!=null?Math.min(5,old.goals*540/old.minutes):0;
  const bound=n=>Math.max(1,Math.min(96,Math.round(n)));
  const rating=bound((price==null?[66,58,50,44][tier]:[61,54,47,42][tier]+Math.log10(1+price)*13)+4*(mins-.5));
  const role=p.position===0?0:p.position<=3?1:p.position===6?2:3;
  p.profile={rating,passing:bound(rating+[-16,-4,6,0][role]),finishing:bound(rating+[-40,-19,-6,3][role]+scoring),defending:bound(rating+[-12,6,-4,-23][role]),keeping:bound(role===0?rating:rating*.18)};
  // Broad position evidence can refine the game model without overwriting stored positions.
  if(!p.positionEvidence&&(!p.matchReview||p.matchReview.previousRoleStatus==='Compatible')&&!['Check role','No source'].includes(p.roleStatus)&&role!==0){
   const first=published[0]||p.seasonRole,position=p.publishedPosition||'';
   const wide=/[(][CLR]*[LR][CLR]*[)]/.test(position);
   const adjust=(key,delta)=>p.profile[key]=bound(p.profile[key]+delta);
   if(first==='M'){adjust('passing',3);adjust('defending',position.startsWith('DM')?7:2)}
   if(first==='F'){adjust('finishing',wide?1:3);adjust('passing',wide?4:0)}
   if(first==='D'){adjust('passing',wide?5:1);adjust('defending',wide?0:3)}
  }
  calibrate(c,p);
  csv.push([c.name,c.division,p.shirt,p.name,p.nationality,p.label,p.publishedPosition,p.etv,replacementQuote?.url??(quote?team.url:''),replacementQuote?.checkedAt??(quote?data.checked:''),p.value,p.previousName?null:a.valueSourceUrl,p.squadUrl,p.review,c.kit.shirt,c.kit.shorts,c.kit.socks,kit.sourceUrl,kit.componentSources?.shorts,kit.componentSources?.socks,...Object.values(p.profile),p.seasonRole,p.nationCode,secondary?comparison.url:'',secondary?roles.checked:'',p.roleStatus,...evidenceCells(p)]);
 }
}
// Guard against duplicate incoming identities across all selected clubs, including paired transfers.
for(const r of currentRoster.replacements){
 const players=data.clubs.flatMap(c=>c.players.map(p=>({...p,clubId:c.id})));
 if(players.filter(p=>p.name===r.incoming.name).length!==1||!players.some(p=>p.clubId===r.clubId&&p.name===r.incoming.name&&p.previousName===r.outgoing.name))throw Error('Incoming selection not unique '+r.incoming.name);
}
fs.writeFileSync('dist/manager/research.csv','\ufeff'+csv.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'));
// Server-side launcher and test adapter are not part of the public web build.
fs.rmSync('dist/manager/bridge',{recursive:true,force:true});
fs.rmSync('dist/scripts/fixtures/manager-test-adapter.mjs',{force:true});
for(const f of ['index.html','style.css','app.mjs','engine.mjs','save.mjs','external.mjs','match.mjs','match-worker.mjs','season-run.mjs'])fs.copyFileSync('manager/'+f,'dist/manager/'+f);
fs.writeFileSync('dist/manager/data.json',JSON.stringify(data));
for(const file of rosterFiles)fs.copyFileSync('data/'+file+'.json','dist/data/'+file+'.json');
console.log('Touchline Manager: separate game compiled using 92 clubs, 1,472 players, '+data.clubs.flatMap(c=>c.players).filter(p=>p.value===null).length+' unknown valuations retained.');
