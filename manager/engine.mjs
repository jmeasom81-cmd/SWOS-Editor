// Original management simulation. No game binary I/O or legacy save access.
export const DIVISIONS = ['Premier League','Championship','League One','League Two'];
export const FORMATIONS = {'4-4-2':[1,4,4,2],'4-3-3':[1,4,3,3],'3-5-2':[1,3,5,2],'4-5-1':[1,4,5,1]};
export const STYLES = ['Balanced','Aggressive','Cautious'];
export const ROLES = ['GK','DF','MF','FW'];
export const SCHEMA = 1;
const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const money = n=>Math.round(n);
const role = p=>p===0?'GK':p<=3?'DF':p===6?'MF':'FW';
const hash = str=>{let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const avg = a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
const clubOf=(s,id)=>s.clubs.find(c=>c.id===id);
const playerOf=(s,id)=>s.players.find(p=>p.id===id);
export const squad=(s,id=s.clubId)=>s.players.filter(p=>p.clubId===id);
export function fixturesFor(clubs){
  const rounds=Array.from({length:46},()=>[]);
  for(const division of DIVISIONS){
    const ids=clubs.filter(c=>c.division===division).map(c=>c.id);
    if(ids.length!==(division===DIVISIONS[0]?20:24))throw Error('Invalid division size');
    const ring=[...ids], half=ids.length-1;
    for(let w=0;w<half;w++){
      for(let i=0;i<ring.length/2;i++){
        let a=ring[i],b=ring[ring.length-1-i];if((w+i)%2===1)[a,b]=[b,a];
        rounds[w].push({division,home:a,away:b});
        rounds[w+half].push({division,home:b,away:a});
      }
      ring.splice(1,0,ring.pop());
    }
  }
  return rounds;
}
export function createCareer(data,clubId,managerName='Manager',seed=Date.now()>>>0){
  if(!data||!Array.isArray(data.clubs)||data.clubs.length!==92||!data.clubs.some(c=>c.id===clubId))throw Error('Select a valid club');
  const clubs=data.clubs.map(c=>{
    const tier=DIVISIONS.indexOf(c.division),fund=[30e6,8e6,2e6,750000][tier];
    return {id:c.id,name:c.name,division:c.division,balance:fund,openingBalance:fund,board:70,sponsor:[160000,85000,30000,15000][tier],target:Math.ceil((tier===0?20:24)*.6)};
  });
  const players=data.clubs.flatMap(c=>c.players.map((p,i)=>{
    const tier=DIVISIONS.indexOf(c.division), r=random(hash(p.name+c.id));
    const base=p.value===null?[66,58,50,44][tier]:[60,53,46,42][tier]+Math.log10(1+p.value)*12;
    const ability=p.profile?.rating??clamp(Math.round(base+(r()-.5)*10),30,94);
    const fee=money(clamp((p.etv!=null?p.etv*.846328:p.value===null?[3e6,900000,250000,80000][tier]:p.value*850000),20000,100e6));
    return {id:c.id+':'+i,clubId:c.id,name:p.name,shirt:p.shirt,nationality:p.nationality,role:role(p.position),sourcePosition:p.position,sourceValue:p.value,sourceLinked:p.sourceLinked,...(p.profile?{skills:[p.profile.keeping,p.profile.defending,p.profile.passing,p.profile.finishing].map(x=>x-p.profile.rating)}:{}),ability,fee,wage:money(Math.max(250,fee*.0014)),contract:2+Math.floor(r()*3),loanFrom:null,loanEnd:null,fitness:100,age:p.age??null,apps:0};
  }));
  // Model revenue from each club's starting wage obligations, with league-specific headroom.
  for(const c of clubs){
    const payroll=players.filter(p=>p.clubId===c.id).reduce((n,p)=>n+p.wage,0);
    c.sponsor=Math.max(c.sponsor,money(payroll*.68));
  }
  const state={schema:SCHEMA,careerId:'career-'+seed.toString(36)+'-'+hash(clubId+managerName).toString(36),seed,managerName:String(managerName).trim().slice(0,60)||'Manager',clubId,season:2026,round:0,clubs,players,results:[],history:[],transactions:[],formation:'4-4-2',style:'Balanced',lineup:[],notice:'Welcome to your new club.',worldNews:[],updatedAt:Date.now()};
  state.lineup=autoLineup(state); validateCareer(state);return state;
}
export function formationSlots(people,formation){
  const remaining=[...people], slots=ROLES.flatMap((r,i)=>Array.from({length:FORMATIONS[formation][i]},()=>({role:r,player:null})));
  // Reserve natural positions before making any out-of-position assignment.
  for(const slot of slots){const i=remaining.findIndex(p=>p.role===slot.role);if(i>=0)slot.player=remaining.splice(i,1)[0]}
  for(const slot of slots)if(!slot.player&&remaining.length)slot.player=remaining.shift();
  return slots;
}
export function autoLineup(s,id=s.clubId,formation=s.formation){
  const pool=[...squad(s,id)].sort((a,b)=>(b.ability+b.fitness/10)-(a.ability+a.fitness/10)||a.id.localeCompare(b.id));
  return formationSlots(pool,formation).filter(slot=>slot.player).map(slot=>slot.player.id);
}
export function chooseLineup(s,ids){
  if(!Array.isArray(ids)||ids.length!==11||new Set(ids).size!==11||ids.some(id=>!squad(s).some(p=>p.id===id)))throw Error('Select exactly 11 different players from your squad');
  if(!ids.some(id=>playerOf(s,id).role==='GK'))throw Error('Choose at least one goalkeeper');
  s.lineup=[...ids];return s;
}
export function changeTactics(s,formation,style){
  if(!FORMATIONS[formation]||!STYLES.includes(style))throw Error('Invalid tactics');
  s.formation=formation;s.style=style;s.lineup=autoLineup(s);return s;
}
export function table(s,division){
  const rows=s.clubs.filter(c=>c.division===division).map(c=>({id:c.id,name:c.name,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,form:[]}));
  const map=new Map(rows.map(r=>[r.id,r]));
  for(const r of s.results.filter(r=>r.division===division)){
    const a=map.get(r.home),b=map.get(r.away);if(!a||!b)throw Error('Invalid result division');
    a.p++;b.p++;a.gf+=r.hg;a.ga+=r.ag;b.gf+=r.ag;b.ga+=r.hg;
    if(r.hg>r.ag){a.w++;b.l++;a.pts+=3;a.form.push('W');b.form.push('L')}
    else if(r.hg<r.ag){a.l++;b.w++;b.pts+=3;a.form.push('L');b.form.push('W')}
    else {a.d++;b.d++;a.pts++;b.pts++;a.form.push('D');b.form.push('D')}
  }
  return rows.sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name)).map((r,i)=>({...r,pos:i+1,gd:r.gf-r.ga,form:r.form.slice(-5)}));
}
export function nextFixture(s){return fixturesFor(s.clubs)[s.round]?.find(f=>f.home===s.clubId||f.away===s.clubId)??null}
export function transferWindow(s){return s.round<6||s.round>=21&&s.round<26}
export function wageBill(s,id=s.clubId){return squad(s,id).reduce((n,p)=>n+p.wage,0)}
const ownedCount=(s,id)=>s.players.filter(p=>(p.loanFrom??p.clubId)===id).length;
const permanentSquad=(s,id)=>squad(s,id).filter(p=>!p.loanFrom);
export function transferQuote(s,playerId,toClubId=s.clubId){
  const p=playerOf(s,playerId),to=clubOf(s,toClubId);
  if(!p||!to||p.clubId===toClubId||p.loanFrom)throw Error('Invalid transfer or player already on loan');
  return {fee:money(p.fee*(p.contract===1?.75:1.05)),wage:money(p.wage*1.12),years:3};
}
function post(s,t){s.transactions.unshift({season:s.season,round:s.round,...t});}
function feasible(s,p,from,to,q){
  if(permanentSquad(s,from.id).length<=13)throw Error('Seller needs at least 13 permanent players');
  if(p.role==='GK'&&permanentSquad(s,from.id).filter(x=>x.role==='GK').length<2)throw Error('Seller needs at least one permanent goalkeeper');
  if(squad(s,to.id).length>=25||ownedCount(s,to.id)>=25)throw Error('Buyer squad is full (25, including returning loans)');
  if(to.balance<q.fee||to.balance-q.fee<q.wage*4)throw Error('Buyer cannot afford fee and wage reserve');
  if(wageBill(s,to.id)+q.wage>to.sponsor*4)throw Error('Wage budget exceeded');
}
function news(s,description){
  s.worldNews.unshift({season:s.season,round:s.round,description});
  if(s.worldNews.length>80)s.worldNews.length=80;
}
function deal(s,playerId,toClubId,kind,controlled){
  if(!transferWindow(s))throw Error('Transfer window is closed');
  const p=playerOf(s,playerId);if(!p)throw Error('Unknown player');
  if(p.loanFrom)throw Error('Player is already on loan');
  if(controlled&&p.clubId!==s.clubId&&toClubId!==s.clubId)throw Error('Only your club can negotiate a transfer');
  const from=clubOf(s,p.clubId),to=clubOf(s,toClubId);
  const q=kind==='Loan'?loanQuote(s,playerId,toClubId):transferQuote(s,playerId,toClubId);
  feasible(s,p,from,to,q);
  from.balance+=q.fee;to.balance-=q.fee;p.clubId=to.id;
  if(kind==='Loan'){p.loanFrom=from.id;p.loanEnd=s.season}
  else{p.wage=q.wage;p.contract=q.years}
  const desc=p.name+(kind==='Loan'?' loaned to ':' joined ')+to.name+' from '+from.name;
  news(s,desc);
  if(controlled){post(s,{type:kind,player:p.name,from:from.id,to:to.id,amount:q.fee,description:desc});s.lineup=autoLineup(s);s.notice=desc}
  return s;
}
export function transfer(s,playerId,toClubId=s.clubId){return deal(s,playerId,toClubId,'Transfer',true)}
export function loanQuote(s,playerId,toClubId=s.clubId){
  const p=playerOf(s,playerId),q=transferQuote(s,playerId,toClubId);
  return {...q,fee:money(q.fee*.10),wage:p.wage,until:s.season};
}
export function loan(s,playerId,toClubId=s.clubId){return deal(s,playerId,toClubId,'Loan',true)}
function aiDeals(s){
  if(s.round!==2&&s.round!==23)return;
  const r=random(hash('ai|'+s.seed+'|'+s.season+'|'+s.round));
  const clubs=s.clubs.filter(c=>c.id!==s.clubId);
  for(let i=0;i<12;i++){
    const a=clubs[Math.floor(r()*clubs.length)],b=clubs[Math.floor(r()*clubs.length)];
    if(a.id===b.id||a.division!==b.division)continue;
    const p=permanentSquad(s,a.id).filter(p=>p.role!=='GK').sort((a,b)=>a.fee-b.fee)[0];
    if(!p)continue;
    try{deal(s,p.id,b.id,r()<.4?'Loan':'Transfer',false)}catch{ /* rejected simulated negotiations do not change state */ }
  }
}
export function renew(s,id,years=3){
  if(!integer(years,1,4))throw Error('Contract length must be 1–4 years');
  const p=playerOf(s,id),c=clubOf(s,s.clubId);if(!p||p.clubId!==s.clubId||p.loanFrom)throw Error('Player is not yours to renew');
  const wage=money(p.wage*1.08);
  if(wageBill(s)-p.wage+wage>c.sponsor*4)throw Error('Wage budget exceeded');
  if(c.balance<wage*4)throw Error('Insufficient wage reserve');
  p.wage=wage;p.contract=years;s.notice=p.name+' signed a '+years+'-season contract';return s;
}
function power(s,id,ids,formation,style){
  const people=ids.map(x=>playerOf(s,x));
  const ratings=people.map(p=>p.ability*(.76+.24*p.fitness/100));
  const imbalance=formationSlots(people,formation).filter(slot=>slot.player?.role!==slot.role).length;
  const overall=avg(ratings)-4*imbalance;
  return {attack:overall+(style==='Aggressive'?5:style==='Cautious'?-5:0),defence:overall+(style==='Cautious'?5:style==='Aggressive'?-5:0)};
}
function goals(lambda,r){let p=1,k=0,limit=Math.exp(-clamp(lambda,.15,4.5));do{k++;p*=r()}while(p>limit&&k<12);return k-1}
function sim(s,f){
  const r=random(hash([s.seed,s.season,s.round,f.home,f.away].join('|')));
  const home=f.home===s.clubId?s.lineup:autoLineup(s,f.home,'4-4-2');
  const away=f.away===s.clubId?s.lineup:autoLineup(s,f.away,'4-4-2');
  const tactic=id=>id===s.clubId?[s.formation,s.style]:['4-4-2','Balanced'];
  const a=power(s,f.home,home,...tactic(f.home)),b=power(s,f.away,away,...tactic(f.away));
  return {hg:goals(1.35+(a.attack-b.defence)/20+.25,r),ag:goals(1.15+(b.attack-a.defence)/20,r),home,away};
}
export function advance(s,external=null){
  if(s.round>=46)throw Error('Season complete. Start the next season.');
  chooseLineup(s,s.lineup);
  const my=nextFixture(s);
  if(external!==null&&(!my||!integer(external.hg,0,30)||!integer(external.ag,0,30)))throw Error('Enter a valid score for the current fixture');
  const week=fixturesFor(s.clubs)[s.round], played=new Set();
  for(const f of week){
    const simulated=sim(s,f),own=f.home===s.clubId||f.away===s.clubId;
    const score=own&&external!==null?external:simulated;
    s.results.push({...f,round:s.round,hg:score.hg,ag:score.ag,method:own&&external!==null?'external':'simulated'});
    for(const id of [...simulated.home,...simulated.away]){played.add(id);playerOf(s,id).apps++}
  }
  for(const p of s.players)p.fitness=clamp(p.fitness+(played.has(p.id)?-7:12),55,100);
  for(const c of s.clubs){
    const f=week.find(x=>x.home===c.id||x.away===c.id);
    if(!f)continue;
    const wages=wageBill(s,c.id),ticket=f.home===c.id?money(c.sponsor*1.5):0;
    c.balance+=c.sponsor+ticket-wages;
    if(c.id===s.clubId){
      const rr=s.results[s.results.findLastIndex(x=>x.round===s.round&&(x.home===c.id||x.away===c.id))];
      const gd=rr.home===c.id?rr.hg-rr.ag:rr.ag-rr.hg;
      c.board=clamp(c.board+(gd>0?3:gd<0?-3:0)+(c.balance<0?-2:0),0,100);
      post(s,{type:'Match week',amount:c.sponsor+ticket-wages,description:'Sponsor '+c.sponsor+' · gate '+ticket+' · wages '+wages});
      s.notice=clubOf(s,rr.home).name+' '+rr.hg+'–'+rr.ag+' '+clubOf(s,rr.away).name;
    }
  }
  aiDeals(s);
  s.round++;if(!my)s.notice='League break — the other divisions have played.';
  return s;
}
export function nextSeason(s){
  if(s.round!==46)throw Error('Complete all 46 calendar rounds first');
  if(s.season>=2200)throw Error('Career has reached its maximum season');
  const tables=DIVISIONS.map(d=>table(s,d)),own=clubOf(s,s.clubId),oldDivision=own.division,rank=tables[DIVISIONS.indexOf(oldDivision)].find(r=>r.id===s.clubId);
  const movements=[];
  for(let i=0;i<3;i++){
    for(const row of tables[i].slice(-3))movements.push({id:row.id,to:DIVISIONS[i+1]});
    for(const row of tables[i+1].slice(0,3))movements.push({id:row.id,to:DIVISIONS[i]});
  }
  s.history.unshift({season:s.season,clubId:s.clubId,division:oldDivision,position:rank.pos,points:rank.pts,champions:tables.map(t=>t[0].name),balance:own.balance});
  own.board=clamp(own.board+(rank.pos<=own.target?10:-10),0,100);
  for(const m of movements)clubOf(s,m.id).division=m.to;
  for(const c of s.clubs){
    const tier=DIVISIONS.indexOf(c.division);
    c.sponsor=Math.max([160000,85000,30000,15000][tier],money(wageBill(s,c.id)*.68));
    c.target=Math.ceil((tier===0?20:24)*.6);
    c.balance+=[8e6,2e6,500000,150000][tier];
    c.openingBalance=c.balance;
  }
  // Return seasonal loans before allocating the new season's lineups.
  for(const p of s.players.filter(p=>p.loanFrom)){
    const old=p.clubId;
    p.clubId=p.loanFrom;p.loanFrom=null;p.loanEnd=null;
    news(s,p.name+' returned from loan at '+clubOf(s,old).name);
  }
  // The first release renews expiring NPC and user contracts automatically at existing wages.
  // This avoids silently deleting any player; explicit renewals remain available.
  for(const p of s.players){p.contract=Math.max(1,p.contract-1);if(p.age!==null){p.age++;p.ability=clamp(p.ability+(p.age<=23&&p.apps>=20?1:p.age>=34?-1:0),30,94)}p.fitness=100;p.apps=0}
  s.season++;s.round=0;s.results=[];
  const grant=[8e6,2e6,500000,150000][DIVISIONS.indexOf(own.division)];
  post(s,{type:'Season grant',amount:grant,description:'New season club funding'});
  s.lineup=autoLineup(s);s.notice='New season: '+own.division+'. Last season: '+rank.pos+'.';return s;
}
export function validateCareer(s){
  if(!s||s.schema!==SCHEMA||typeof s.careerId!=='string'||!/^career-[a-z0-9-]+$/.test(s.careerId)||!integer(s.seed,0,4294967295)||!integer(s.season,2026,2200)||!integer(s.round,0,46)||typeof s.managerName!=='string'||s.managerName.length>60||!Array.isArray(s.clubs)||s.clubs.length!==92||!Array.isArray(s.players)||s.players.length!==1472||!Array.isArray(s.results)||!Array.isArray(s.history)||s.history.length>174||!Array.isArray(s.transactions)||s.transactions.length>30000||!integer(s.updatedAt,0,Number.MAX_SAFE_INTEGER)||!FORMATIONS[s.formation]||!STYLES.includes(s.style))throw Error('Unsupported or corrupt career');
  // Migration for initial candidate snapshots: new fields are additive.
  if(s.worldNews===undefined)s.worldNews=[];
  for(const p of s.players){if(p.loanFrom===undefined)p.loanFrom=null;if(p.loanEnd===undefined)p.loanEnd=null;}
  const ids=new Set(s.clubs.map(c=>c.id)),players=new Set(s.players.map(p=>p.id));
  if(ids.size!==92||players.size!==1472||!ids.has(s.clubId))throw Error('Duplicate or missing identities');
  const validText=x=>typeof x==='string'&&x.length>0&&x.length<=150;
  if(s.clubs.some(c=>!validText(c.id)||!validText(c.name)||!DIVISIONS.includes(c.division)||!Number.isSafeInteger(c.balance)||!Number.isSafeInteger(c.openingBalance)||!integer(c.sponsor,1,1e8)||!integer(c.board,0,100)||!integer(c.target,1,24)))throw Error('Invalid club state');
  if(s.players.some(p=>p.skills!==undefined&&(!Array.isArray(p.skills)||p.skills.length!==4||!p.skills.every(d=>integer(d,-95,95)))))throw Error('Invalid player skill profile');
  if(s.players.some(p=>!validText(p.id)||!validText(p.name)||!ids.has(p.clubId)||!ROLES.includes(p.role)||!(p.sourcePosition===undefined||integer(p.sourcePosition,0,7)&&role(p.sourcePosition)===p.role)||!(p.loanFrom===null&&p.loanEnd===null||ids.has(p.loanFrom)&&p.loanFrom!==p.clubId&&p.loanEnd===s.season)||!integer(p.ability,1,100)||!integer(p.fitness,0,100)||!integer(p.fee,0,1e9)||!integer(p.wage,0,1e7)||!integer(p.contract,1,4)||!integer(p.apps,0,46)||!(p.age===null||integer(p.age,0,250))||typeof p.sourceLinked!=='boolean'||!(p.sourceValue===null||typeof p.sourceValue==='number'&&Number.isFinite(p.sourceValue)&&p.sourceValue>=0)))throw Error('Invalid player state');
  if(s.clubs.some(c=>permanentSquad(s,c.id).length<13||squad(s,c.id).length>25||ownedCount(s,c.id)>25||!permanentSquad(s,c.id).some(p=>p.role==='GK')))throw Error('Invalid squad size or goalkeeper');
  const expected=fixturesFor(s.clubs).slice(0,s.round).flatMap((r,i)=>r.map(f=>i+'|'+f.home+'|'+f.away+'|'+f.division));
  const expectedSet=new Set(expected);
  const actual=s.results.map(r=>r.round+'|'+r.home+'|'+r.away+'|'+r.division);
  if(expected.length!==actual.length||new Set(actual).size!==actual.length||actual.some(x=>!expectedSet.has(x))||s.results.some(r=>!integer(r.hg,0,30)||!integer(r.ag,0,30)||!['simulated','external','external-automatic'].includes(r.method)||r.method==='external-automatic'&&(!(r.home===s.clubId||r.away===s.clubId)||typeof r.engine!=='string'||!/^[a-zA-Z0-9_.-]+$/.test(r.engine)||r.engine.length>80||!(/^[a-zA-Z0-9_:.\-]{1,220}$/).test(r.requestId??''))))throw Error('Invalid match history');
  if(s.history.some(h=>!h||!integer(h.season,2026,s.season-1)||h.clubId!==s.clubId||!DIVISIONS.includes(h.division)||!integer(h.position,1,24)||!integer(h.points,0,138)||!Array.isArray(h.champions)||h.champions.length!==4||h.champions.some(x=>!validText(x))||!Number.isSafeInteger(h.balance)))throw Error('Invalid career history');
  if(s.history.length!==s.season-2026||new Set(s.history.map(h=>h.season)).size!==s.history.length)throw Error('Missing historical seasons');
  if(s.transactions.some(t=>!t||!integer(t.season,2026,s.season)||!integer(t.round,0,45)||!['Transfer','Loan','Match week','Season grant'].includes(t.type)||!validText(t.description)||!Number.isSafeInteger(t.amount)||(['Transfer','Loan'].includes(t.type)&&(!ids.has(t.from)||!ids.has(t.to)||t.from===t.to||t.amount<0))))throw Error('Invalid transaction history');
  if(!Array.isArray(s.worldNews)||s.worldNews.length>80||s.worldNews.some(n=>!n||!integer(n.season,2026,s.season)||!integer(n.round,0,46)||!validText(n.description)))throw Error('Invalid world news');
  chooseLineup(s,s.lineup);return s;
}
