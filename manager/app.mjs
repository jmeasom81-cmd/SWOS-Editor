import {runWeeks,seasonStats} from './season-run.mjs';
import * as E from './engine.mjs';
import * as S from './save.mjs';
import * as X from './external.mjs';
const root=document.querySelector('#app');
const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(n);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n>=1e6?'£'+(n/1e6).toFixed(2)+'m':fmt(n);
let data, state=null, page='Overview', error='', filter='', searchDivision='', draft=[], tableDivision='', marketRole='', sellClub='';
let connection=null, engineBusy=false, engineChecking=false, engineNote='';
const localCompanion=location.protocol==='http:'&&location.hostname==='127.0.0.1';
async function checkEngine(){
 if(engineBusy||engineChecking)return;
 engineChecking=true;render();
 try{
  if(!localCompanion)throw Error('Automatic external matches require the local companion. This hosted preview cannot launch your engine.');
  const r=await fetch('./api/engine/status',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error('Local companion not available');
  const status=await r.json();
  if(status.protocol!==X.PROTOCOL||typeof status.token!=='string'||!Number.isSafeInteger(status.timeout)||status.timeout<100||status.timeout>600000)throw Error('Unsupported companion protocol');
  connection=status.connected&&X.validEngine(status.engine)?status:null;
  engineNote=connection?'Adapter configured: '+connection.engine+'. Actual compatibility depends on the adapter.':'No adapter configured in the local companion.';
 }catch(e){connection=null;engineNote=e.message}
 finally{engineChecking=false;render()}
}
async function playExternal(weeks=1){
 if(engineBusy||engineChecking||!connection||!localCompanion)return;
 const adapter=connection,start=state.round;
 engineBusy=true;stopRun=false;runningBatch=weeks>1;error='';runNote='';
 engineNote='Waiting for the external adapter. Your career has not advanced.';render();
 const dispatch=async request=>{
  const response=await fetch('./api/engine/match',{method:'POST',headers:{'Content-Type':'application/json','X-Match-Token':adapter.token},body:JSON.stringify(request),signal:AbortSignal.timeout(adapter.timeout+15000)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'External match failed');
  return result;
 };
 try{
  await X.runAdapterWeeks({initial:state,weeks,engine:adapter.engine,dispatch,stop:()=>stopRun,
   save:s=>S.saveCareer(localStorage,s),
   onWeek:(s,count)=>{
    state=s;draft=[...s.lineup];
    engineNote='Saved through week '+s.round+' · '+count+' adapter results from '+adapter.engine+'.';
    if(runningBatch)render();
   }});
  if(weeks===1)engineNote='External result recorded automatically from '+adapter.engine+'.';
  if(stopRun)engineNote+=' Stopped.';
 }catch(e){
  error=e.message+(start===state.round?' — career not advanced by this request.':' — saved through week '+state.round+'. No score substituted.');
  engineNote='Check the connection before retrying the outstanding match.';
 }finally{engineBusy=false;runningBatch=false;render()}
}
function enginePanel(){
 const note=engineNote||(localCompanion?'Check the local companion to connect your configured adapter.':'Touchline 90 runs here. Connecting a separate game requires the local companion and a compatible adapter.');
 return '<section class="engine-panel"><h3>External match engine</h3><p role="status">'+esc(note)+'</p><div class="row">'+button(engineBusy?'External match running…':'Play via external engine','engineplay','class="primary"',!connection||engineBusy||engineChecking||!E.nextFixture(state))+(connection?button('Adapter · up to 5 weeks','enginefive','',engineBusy||engineChecking):'')+button(engineChecking?'Checking…':'Check connection','enginecheck','',engineBusy||engineChecking)+'</div><small>Adapter batches keep your XI and tactics, save each week and skip breaks. Other fixtures are simulated. Original SWOS compatibility remains unverified.</small></section>';
}
const club=id=>state.clubs.find(c=>c.id===id);
const own=()=>club(state.clubId);
const player=id=>state.players.find(p=>p.id===id);
const selected=(a,b)=>a===b?' selected':'';
const button=(name,action,extra='',disabled=false)=>'<button data-action="'+action+'" '+extra+(disabled?' disabled':'')+'>'+esc(name)+'</button>';
const opt=(value,label,sel)=>'<option value="'+esc(value)+'"'+selected(value,sel)+'>'+esc(label)+'</option>';
function message(e){error=e instanceof Error?e.message:String(e);render()}
function commit(fn){runNote='';try{const copy=structuredClone(state);fn(copy);state=S.saveCareer(localStorage,copy);error='';draft=[...state.lineup];render()}catch(e){message(e)}}
function download(name,json){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
let runningBatch=false,stopRun=false,runNote='';
async function playAutomatic(weeks=1){
 if(engineBusy||engineChecking)return;
 let worker,timer;
 const start=state.round,end=Math.min(46,start+weeks);
 engineBusy=true;runningBatch=weeks>1;stopRun=false;error='';runNote='';render();
 const status=document.querySelector('#runStatus');
 if(status)status.textContent='Playing week '+(start+1)+' of '+end;
 try{
  worker=new Worker(new URL('./match-worker.mjs',import.meta.url),{type:'module'});
  const simulate=req=>new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('Timed out waiting for match')),15000);
   worker.onerror=()=>reject(Error('Match worker unavailable'));
   worker.onmessage=({data})=>{clearTimeout(timer);data.error?reject(Error(data.error)):resolve(data)};
   worker.postMessage(req);
  });
  await runWeeks({initial:state,weeks,simulate,stop:()=>stopRun,save:s=>S.saveCareer(localStorage,s),
   onWeek:s=>{
    state=s;draft=[...s.lineup];
    if(status)status.textContent='Saved week '+s.round+' of '+end+' · '+s.notice;
   }});
  if(weeks>1)runNote=(stopRun?'Stopped. ':'')+'Saved '+(state.round-start)+' calendar weeks. '+state.notice;
 }catch(e){error=e.message+' — saved through calendar week '+state.round+'.'}
 finally{clearTimeout(timer);worker?.terminate();engineBusy=false;runningBatch=false;render()}
}
function batchPanel(){
 return '<section class="engine-panel"><h3>Touchline 90 · Auto-play</h3><p>Start with your selected XI. After the first week the assistant rotates players for fitness, keeping your tactics. Each week saves automatically, including transfer windows and league breaks.</p><div class="row">'+button('Play up to 5 weeks','runfive','',engineChecking)+button('Finish season','runall','',engineChecking)+'</div><p role="status" id="runStatus">'+esc(runNote)+'</p>'+(runningBatch?button('Stop after this week','stoprun'):'')+'</section>';
}
function statsPanel(){
 const x=seasonStats(state);
 if(!x.games)return '';
 return '<section class="card report"><div class="eyebrow">Touchline 90 · This season</div><h2>'+x.points+' points from '+x.games+' matches</h2><p>'+x.goals+' scored · '+x.conceded+' conceded · '+x.cleanSheets+' clean sheets</p><p>'+x.onTarget+' on target from '+x.shots+' shots</p><h3>Goalscorers</h3>'+x.scorers.map(([name,n])=>'<div class="row spaced"><span>'+esc(name)+'</span><b>'+n+'</b></div>').join('')+'<small>Includes only automatic matches with event reports.</small></section>';
}
function reportPanel(last){
 const r=state.lastReport;
 if(!r?.result||r.result.season!==state.season||!last||last.requestId!==r.result.requestId||!Array.isArray(r.stats)||r.stats.length!==2||!r.stats.every(Boolean)||!Array.isArray(r.events))return '';
 const [h,a]=r.stats,names=[club(last.home).name,club(last.away).name];
 const ball=Math.round(Number(h.ball)*100/90);
 return '<section class="card report"><div class="eyebrow">Full time · Touchline 90</div><h2>'+esc(names[0])+' '+last.hg+' – '+last.ag+' '+esc(names[1])+'</h2>'+
 [[ball+'%','Possession',100-ball+'%'],[h.shots,'Shots',a.shots],[h.onTarget,'On target',a.onTarget]].map(([l,k,v])=>'<div class="score"><b>'+esc(l)+'</b><small>'+k+'</small><b>'+esc(v)+'</b></div>').join('')+
 '<details><summary>Match timeline</summary>'+r.events.filter(Boolean).slice(0,90).map(e=>'<p><b>'+esc(e.minute)+'′ · '+esc(e.outcome)+'</b> '+esc(e.player)+' · '+esc(names[Number(e.side)])+'</p>').join('')+'</details></section>';
}
let researchClub='',researchFilter='all';
function researchPanel(){
 const c=data.clubs.find(c=>c.id===researchClub)||data.clubs[0],k=c.kit;
 const link=(url,t)=>url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':'Check';
 const filters={all:()=>true,roles:p=>['No source','Check role'].includes(p.roleStatus),prices:p=>p.etv==null&&p.value==null,
  membership:p=>!!p.review,countries:p=>p.countryReview,observations:p=>p.estimates?.length,performance:p=>p.performance?.length,official:p=>p.official};
 const filter=filters[researchFilter]||filters.all;
 const evidence=p=>{
  const o=p.official;
  const items=[];
  if(o)items.push(link(o.url,'Official list')+' · '+esc(o.name)+' #'+o.shirt+' · '+o.role+' '+esc(o.country||'')+' · '+o.checked);
  if(p.countryReview)items.push('Football country differs from stored nationality. Check before editing.');
  if(p.changeUrl)items.push(link(p.changeUrl,'Selection evidence')+(p.previousShirt?' · was #'+p.previousShirt:'')+(p.previousName?' · '+link(p.departureUrl,'Replaced '+p.previousName):''));
  if(p.followUp)items.push(link(p.followUp.sourceUrl,p.followUp.evidenceDate)+' · '+esc(p.followUp.note));
  if(p.estimateStatus)items.push('Review only · '+esc(p.estimateStatus.replaceAll('_',' '))+' · checked '+p.estimateChecked+' '+esc(p.estimateNote));
  for(const e of p.estimates||[])items.push(link(e.url,e.provider)+' · '+esc(e.sourceName)+' · '+amount(e.eur)+' · '+(e.lastChange||'date unknown'));
  const labels={goals90:'Goals / 90',passes90:'Accurate passes / 90',tackles90:'Tackles / 90',savePct:'Save %',goals:'League goals'};
  for(const e of p.performance||[])items.push(link(e.url,labels[e.metric])+' · '+e.value+(e.bonus?' · model +'+e.bonus+' '+e.skill:''));
  return items.length?'<details><summary>Sources ('+items.length+')</summary>'+items.map(v=>'<p>'+v+'</p>').join('')+'</details>':'—';
 };
 const filtered=c.players.filter(filter);
 const all=data.clubs.flatMap(t=>t.players).filter(filter).length;
 const amount=v=>v==null?'—':'€'+v.toLocaleString('en-GB');
 return '<section class="card report"><div class="eyebrow">2026/27 · Starting database</div><div class="row spaced"><h2>'+esc(c.name)+'</h2>'+button('Back to careers','home')+'</div><div class="row"><select aria-label="Research club" id="researchClub">'+[...data.clubs].sort((a,b)=>a.name.localeCompare(b.name)).map(x=>opt(x.id,x.name,c.id)).join('')+'</select><select id="researchFilter" aria-label="Evidence filter">'+[['all','All players'],['roles','Check positions'],['prices','No value in either source'],['membership','Check registration'],['countries','Country differences'],['official','Official lists'],['observations','Other estimates'],['performance','Performance data']].map(([id,label])=>opt(id,label,researchFilter)).join('')+'</select><a href="./research.csv"  download>Download all 92 clubs (CSV)</a></div><p>'+link(k.url,'Home kit')+' · '+esc(k.shirt)+'<br>Shorts · '+(k.components.shorts?link(k.components.shorts,k.shorts):esc(k.shorts))+' &nbsp; Socks · '+(k.components.socks?link(k.components.socks,k.socks):esc(k.socks))+' (game palette)</p><p>'+link(c.priceUrl,'FootballTransfers')+' positions and estimated transfer values in euros · checked '+esc(data.checked)+'. Older sterling figures are separate. A dash means unknown. Other estimates are for review only. FotMob league observations checked 16 December 2026 inform provisional skills. Football country does not establish citizenship.</p><p>'+(c.roleUrl?link(c.roleUrl,'FootballSquads')+' · G keeper, D defender, M midfield, F forward. Football nation may differ from citizenship.':'')+'</p><b>'+filtered.length+' here · '+all+' across 92 clubs</b><div class="scroll"><table><thead><tr><th>No.</th><th>Player</th><th>Game</th><th>ETV role</th><th>Season role</th><th>Review</th><th>ETV</th><th>Prior £m</th><th>Rating</th><th>Squad</th><th>Evidence</th></tr></thead><tbody>'+filtered.map(p=>'<tr><td>'+esc(p.shirt)+'</td><td>'+esc(p.name)+'<br><small>'+esc(p.nationality)+'</small></td><td>'+p.label+'</td><td>'+esc(p.publishedPosition||'—')+'</td><td>'+esc(p.seasonRole||'—')+' '+esc(p.nationCode||'')+'</td><td>'+esc(p.roleStatus)+'</td><td>'+amount(p.etv)+'</td><td>'+esc(p.value??'—')+'</td><td><details><summary>'+p.profile.rating+'</summary>Pass '+p.profile.passing+' · Finish '+p.profile.finishing+' · Defend '+p.profile.defending+' · GK '+p.profile.keeping+'</details></td><td>'+ (p.review?esc(p.review):link(p.squadUrl,'Evidence'))+'</td><td>'+evidence(p)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function home(){
 if(researchClub)return researchPanel();
  let list=[];try{list=S.listCareers(localStorage)}catch(e){error='Local save storage is unavailable. '+e.message}
  return '<div class="hero"><div class="eyebrow">Start your story</div><h1>Every decision counts.</h1><p>Pick a club. Build a squad. Take charge of 92 clubs across four English divisions in your own evolving career.</p><p>Real-world starting roster research; fictional ratings, financial rules and match results. Unknown researched values remain unknown.</p>'+button('Browse 92 clubs & player data','research')+'</div><div class="split"><section class="card"><h2>New career</h2><form id="newcareer"><label for="managerName">Manager name<input id="managerName" name="manager" maxlength="60" placeholder="Your name" required></label><label for="clubSelect" style="margin-top:12px">Club<select id="clubSelect" name="club" required><option value="">Choose your club</option>'+E.DIVISIONS.map(d=>'<optgroup label="'+esc(d)+'">'+data.clubs.filter(c=>c.division===d).map(c=>opt(c.id,c.name)).join('')+'</optgroup>').join('')+'</select></label><br><button class="primary" type="submit">Begin career</button></form></section><section class="card"><h2>Saved careers</h2><p>Saved on this browser. Export a JSON backup to move devices.</p><div class="careerlist">'+(list.length?list.map(s=>'<div class="careeritem"><div><b>'+esc(s.clubs.find(c=>c.id===s.clubId).name)+'</b><br><small>'+esc(s.managerName)+' · '+s.season+'/'+String(s.season+1).slice(-2)+' · Week '+s.round+'</small></div><div class="row">'+button('Resume','load','data-id="'+esc(s.careerId)+'" class="primary small"')+button('Recover previous','recover','data-id="'+esc(s.careerId)+'" class="small"')+'</div></div>').join(''):'<p>No careers saved yet.</p>')+'</div><label class="file" style="margin-top:14px">Import backup <input type="file" id="import" accept=".json,application/json"></label></section></div><section class="card"><h2>What is included?</h2><p>Club selection, league calendar, starting XI, tactical styles, original match simulation, external match adapter support and manual score entry, promotion and relegation, transfer windows, loans, contracts, finances and career history. League fixtures are generated, not real-world schedules. Automatic external integration remains a release requirement; no legacy career files are accessed.</p></section>';
}
function top(){
 const c=own(),row=E.table(state,c.division).find(r=>r.id===c.id);
 return '<div class="row spaced"><div><div class="eyebrow">'+esc(c.division)+' · '+state.season+'/'+String(state.season+1).slice(-2)+'</div><h1>'+esc(c.name)+'</h1><p>'+esc(state.managerName)+' · Calendar week '+state.round+' / 46</p></div>'+button('Careers','home')+'</div><div class="deck"><div class="card"><small>League position</small><div class="big">'+row.pos+' / '+E.table(state,c.division).length+'</div><small>'+row.pts+' points</small></div><div class="card"><small>Club balance</small><div class="big metric '+(c.balance<0?'bad':'')+'">'+money(c.balance)+'</div><small>Simulated pounds</small></div><div class="card"><small>Board confidence</small><div class="big">'+c.board+'%</div><small>Target top '+c.target+'</small></div></div><nav aria-label="Career sections">'+['Overview','Squad','League','Transfers','Club','Saves'].map(v=>button(v,'nav','data-page="'+v+'" class="'+(page===v?'active':'')+'" aria-pressed="'+(page===v)+'"')).join('')+'</nav>';
}
function overview(){
 const f=E.nextFixture(state),last=state.results.filter(r=>r.home===state.clubId||r.away===state.clubId).slice(-5).reverse(),complete=state.round===46;
 const match=complete?'<div class="eyebrow">Season complete</div><h2>Ready for the next chapter?</h2><p>Final tables determine promotions and relegations. Your career, players and finances carry forward.</p>'+button('Start next season','season','class="primary"'):f?'<div class="eyebrow">Next fixture · '+(state.round+1)+'</div><h2>'+esc(club(f.home).name)+' v '+esc(club(f.away).name)+'</h2><p>'+esc(state.formation)+' · '+esc(state.style)+' · '+state.lineup.length+' selected</p><div class="row">'+button(engineBusy?'Playing…':'Play automatic match','automatic','class="primary"',engineBusy||engineChecking)+button('Quick sim','advance','',engineBusy)+button('Set up squad','nav','data-page="Squad"')+'</div>'+enginePanel()+'<details><summary>Enter a result played elsewhere</summary><form id="external" class="row" style="margin-top:10px"><label>Home goals<input name="hg" type="number" min="0" max="30" value="0" required></label><label>Away goals<input name="ag" type="number" min="0" max="30" value="0" required></label><button type="submit">Record result & advance</button></form><small>Manual result only. No external game connection is claimed.</small></details>':'<div class="eyebrow">Calendar break</div><h2>No league fixture this week</h2><p>Other divisions continue playing. Your squad recovers fitness.</p>'+button('Advance week','advance','class="primary"')+(localCompanion?enginePanel():'');
 return '<section class="hero">'+match+(complete?'':batchPanel())+'</section>'+reportPanel(last[0])+statsPanel()+'<div class="split"><section class="card"><h2>Recent results</h2>'+(last.length?last.map(r=>'<div class="score"><span>'+esc(club(r.home).name)+'</span><span class="number">'+r.hg+'–'+r.ag+'</span><span>'+esc(club(r.away).name)+'</span></div><small>Week '+(r.round+1)+' · '+esc(r.method)+(r.engine?' · '+esc(r.engine):'')+'</small>').join(''):'<p>No matches played. Begin your season!</p>')+'</section><section class="card"><h2>Manager briefing</h2><p>'+esc(state.notice)+'</p><p>Transfer window: <b class="'+(E.transferWindow(state)?'good':'warn')+'">'+(E.transferWindow(state)?'OPEN':'CLOSED')+'</b></p><p>Squad size: '+E.squad(state).length+' · Weekly wages: '+money(E.wageBill(state))+'</p><p>Contract expiries at season end automatically extend at existing wage in this version.</p><p>League format: home and away; three promoted/relegated automatically; no playoffs or cups in this first release.</p></section></div><section class="card"><h2>Football world news</h2>'+((state.worldNews?.length)?state.worldNews.slice(0,8).map(n=>'<p><small>'+n.season+' · '+(n.round===46?'Season end':'Week '+(n.round+1))+'</small><br>'+esc(n.description)+'</p>').join(''):'<p>Other clubs are preparing for the season. Transfer activity appears here.</p>')+'</section>';
}
function squadPage(){
 let picked=draft.map(player).filter(Boolean), slots=E.formationSlots(picked,state.formation);
 let formations=Object.keys(E.FORMATIONS).map(f=>opt(f,f,state.formation)).join('');
 return '<div class="split"><section class="card"><h2>Tactics</h2><form id="tactics" class="row"><label>Formation<select name="formation">'+formations+'</select></label><label>Style<select name="style">'+E.STYLES.map(t=>opt(t,t,state.style)).join('')+'</select></label><button type="submit">Apply</button></form><p style="margin-top:12px">Tactical style changes attacking and defensive strength. Select eleven players and save the lineup. Out-of-position players are highlighted and incur a performance penalty.</p><div class="pitch">'+[...E.ROLES].reverse().map(r=>'<div class="pitchrow">'+slots.filter(slot=>slot.role===r).map(({player:p})=>'<div class="shirt"><b>'+r+(p?' · '+p.ability:'')+'</b>'+(p?esc(p.name)+(p.role!==r?' <span class="warn">('+p.role+' playing '+r+')</span>':''):'Unfilled')+'</div>').join('')+'</div>').join('')+'</div><div class="row spaced" style="margin-top:14px"><b>'+draft.length+' / 11 selected</b>'+button('Auto select','auto')+button('Save XI','lineup','class="primary"',draft.length!==11)+'</div></section><section class="card"><h2>Squad fitness & contracts</h2><p>Ratings and wages are generated gameplay estimates, not scouting or real salaries. Rotation restores fitness.</p><div class="scroll"><table><thead><tr><th>XI</th><th>Player</th><th>Role</th><th>Rating</th><th>Fit</th><th>Contract</th><th>Apps</th></tr></thead><tbody>'+E.squad(state).map(p=>'<tr><td>'+button(draft.includes(p.id)?'✓':'Add','pick','class="small" data-id="'+esc(p.id)+'" aria-pressed="'+draft.includes(p.id)+'"',!draft.includes(p.id)&&draft.length>=11)+'</td><td>'+esc(p.name)+'<br><small>'+money(p.wage)+'/wk</small></td><td>'+p.role+'</td><td>'+p.ability+'</td><td class="'+(p.fitness<75?'warn':'')+'">'+p.fitness+'%</td><td>'+(p.loanFrom?'Loan':' '+p.contract+'y '+button('Renew','renew','class="small" data-id="'+esc(p.id)+'"'))+'</td><td>'+p.apps+'</td></tr>').join('')+'</tbody></table></div></section></div>';
}
function league(){
 const d=tableDivision||own().division;
 const rows=E.table(state,d);
 return '<section class="card"><div class="sectionhead"><h2>League standings</h2><select id="league" aria-label="Division">'+E.DIVISIONS.map(x=>opt(x,x,d)).join('')+'</select></div><div class="scroll"><table><thead><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th></tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.id===state.clubId?'own':'')+'"><td>'+r.pos+'</td><td>'+esc(r.name)+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+r.gf+'</td><td>'+r.ga+'</td><td>'+r.gd+'</td><td><b>'+r.pts+'</b></td><td><div class="form">'+r.form.map(x=>'<span class="'+x+'">'+x+'</span>').join('')+'</div></td></tr>').join('')+'</tbody></table></div></section><section class="card"><h2>Fixtures · your club</h2><div class="scroll"><table><thead><tr><th>Week</th><th>Home</th><th>Score</th><th>Away</th></tr></thead><tbody>'+E.fixturesFor(state.clubs).flatMap((rr,i)=>rr.filter(f=>f.home===state.clubId||f.away===state.clubId).map(f=>{const r=state.results.find(x=>x.round===i&&x.home===f.home&&x.away===f.away);return '<tr><td>'+(i+1)+'</td><td>'+esc(club(f.home).name)+'</td><td>'+(r?r.hg+'–'+r.ag:'—')+'</td><td>'+esc(club(f.away).name)+'</td></tr>'})).join('')+'</tbody></table></div></section>';
}
function transfers(){
 const open=E.transferWindow(state);
 const people=state.players.filter(p=>p.clubId!==state.clubId&&!p.loanFrom&&(!searchDivision||club(p.clubId).division===searchDivision)&&(!marketRole||p.role===marketRole)&&(!filter||p.name.toLowerCase().includes(filter.toLowerCase())||club(p.clubId).name.toLowerCase().includes(filter.toLowerCase()))).sort((a,b)=>a.fee-b.fee);
 const to=sellClub||state.clubs.find(c=>c.id!==state.clubId&&c.division===own().division).id;
 return '<section class="card"><div class="sectionhead"><h2>Transfer market</h2><b class="'+(open?'good':'warn')+'">'+(open?'Window open':'Window closed')+'</b></div><p>Simulated instant club-to-club transfers and season-long loans. Fees, wages and squad-size limits are enforced. Summer weeks 1–6; winter weeks 22–26.</p><div class="filter"><input id="filter" placeholder="Search player or club" value="'+esc(filter)+'" aria-label="Search player or club"><select id="searchDivision" aria-label="Division">'+opt('','All divisions',searchDivision)+E.DIVISIONS.map(x=>opt(x,x,searchDivision)).join('')+'</select><select id="marketRole" aria-label="Position">'+opt('','All positions',marketRole)+E.ROLES.map(x=>opt(x,x,marketRole)).join('')+'</select><button data-action="search">Search</button></div><small>'+people.length+' matches · Showing first 80, sorted by fee</small><div class="scroll"><table><thead><tr><th>Player</th><th>Club</th><th>Role</th><th>Rating</th><th>Transfer fee</th><th>Wage / week</th><th>Evidence value</th><th></th></tr></thead><tbody>'+people.slice(0,80).map(p=>{const q=E.transferQuote(state,p.id);return '<tr><td>'+esc(p.name)+'</td><td>'+esc(club(p.clubId).name)+'</td><td>'+p.role+'</td><td>'+p.ability+'</td><td>'+money(q.fee)+'</td><td>'+money(q.wage)+'</td><td>'+(p.sourceValue===null?'Unknown':esc(p.sourceValue)+'m (recorded)')+'</td><td>'+button('Buy','buy','class="small" data-id="'+esc(p.id)+'"',!open||own().balance<q.fee)+' '+button('Loan','loan','class="small" data-id="'+esc(p.id)+'"',!open||own().balance<E.loanQuote(state,p.id).fee)+'</td></tr>'}).join('')+'</tbody></table></div></section><section class="card"><h2>Sell or loan a player</h2><label>Buying club<select id="sellClub">'+state.clubs.filter(c=>c.id!==state.clubId).map(c=>opt(c.id,c.name,to)).join('')+'</select></label><div class="scroll"><table><thead><tr><th>Player</th><th>Role</th><th>Fee</th><th></th></tr></thead><tbody>'+E.squad(state).filter(p=>!p.loanFrom).map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+p.role+'</td><td>'+money(E.transferQuote(state,p.id,to).fee)+'</td><td>'+button('Sell','sell','class="small" data-id="'+esc(p.id)+'" data-to="'+esc(to)+'"',!open)+' '+button('Loan out','loanout','class="small" data-id="'+esc(p.id)+'" data-to="'+esc(to)+'"',!open)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function finances(){
 const c=own(),w=E.wageBill(state);
 return '<div class="split"><section class="card"><h2>Club finances</h2><p>All figures are game-model values, not real club accounts.</p><div class="row spaced"><span>Cash balance</span><b>'+fmt(c.balance)+'</b></div><div class="row spaced"><span>Opening balance</span><b>'+fmt(c.openingBalance)+'</b></div><div class="row spaced"><span>Weekly sponsorship</span><b>'+fmt(c.sponsor)+'</b></div><div class="row spaced"><span>Home gate revenue</span><b>'+fmt(c.sponsor*1.5)+'</b></div><div class="row spaced"><span>Weekly wages</span><b>'+fmt(w)+'</b></div><div class="row spaced"><span>Wage limit</span><b>'+fmt(c.sponsor*4)+'</b></div></section><section class="card"><h2>Board</h2><div class="big">'+c.board+'%</div><p>Finish in the top '+c.target+'. Wins improve confidence, losses and debt reduce it. No dismissal is enforced in this candidate.</p></section></div><section class="card"><h2>Transaction ledger</h2><div class="scroll"><table><thead><tr><th>Season</th><th>Week</th><th>Type</th><th>Details</th><th>Amount</th></tr></thead><tbody>'+state.transactions.slice(0,100).map(t=>'<tr><td>'+t.season+'</td><td>'+(t.type==='Season grant'?'Start':t.round+1)+'</td><td>'+esc(t.type)+'</td><td>'+esc(t.description)+'</td><td class="'+((['Transfer','Loan'].includes(t.type)&&t.to===state.clubId?-t.amount:t.amount)<0?'bad':'good')+'">'+fmt(['Transfer','Loan'].includes(t.type)&&t.to===state.clubId?-t.amount:t.amount)+'</td></tr>').join('')+'</tbody></table></div></section><section class="card"><h2>Career history</h2>'+(state.history.length?state.history.map(h=>'<p><b>'+h.season+'/'+String(h.season+1).slice(-2)+'</b> · '+esc(h.division)+' · '+h.position+' place · '+h.points+' pts</p>').join(''):'<p>Finish your first season to create a career record.</p>')+'</section>';
}
function saves(){return '<section class="card"><h2>Career backups</h2><p>Every confirmed change saves only this independent career to the browser. The previous version is retained in a separate backup. An import or recovery creates a new career slot instead of overwriting the existing one.</p><div class="row">'+button('Download career JSON','export','class="primary"')+button('Recover previous version','recover','data-id="'+esc(state.careerId)+'"')+button('Return to careers','home')+'</div><p style="margin-top:14px">Last saved: '+esc(new Date(state.updatedAt).toLocaleString('en-GB'))+'</p><p>Browser storage is device-specific and can be cleared by browser settings. Download backups regularly.</p></section>'}
function render(){
 if(!data)return;
 root.innerHTML=(error?'<div role="alert" class="notice error">'+esc(error)+'</div>':'')+(!state?home():top()+({Overview:overview,Squad:squadPage,League:league,Transfers:transfers,Club:finances,Saves:saves}[page]||overview)());
 if(engineBusy)for(const control of root.querySelectorAll('button,input,select'))control.disabled=control.dataset.action!=='stoprun';
}
function openCareer(s){runNote='';state=s;page='Overview';error='';draft=[...state.lineup];tableDivision='';filter='';marketRole='';searchDivision='';sellClub='';render()}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(b?.dataset.action==='stoprun'){stopRun=true;b.disabled=true;b.textContent='Stopping…';return}if(!b||b.disabled||engineBusy)return;const a=b.dataset.action,id=b.dataset.id;
 try{
  if(a==='home'){researchClub='';state=null;error='';render()}
  else if(a==='research'){researchClub=data.clubs[0].id;render()}
  else if(a==='runfive')playAutomatic(5);
  else if(a==='runall'){if(confirm('Play every remaining week with automatic saves? This can skip transfer windows.'))playAutomatic(46)}
  else if(a==='automatic')playAutomatic();
  else if(a==='load')openCareer(S.loadCareer(localStorage,id));
  else if(a==='recover'){if(confirm('Recover the previous version into a new career slot? Your current save stays untouched.'))openCareer(S.recoverCareer(localStorage,id))}
  else if(a==='nav'){page=b.dataset.page;error='';if(page==='Squad')draft=[...state.lineup];render()}
  else if(a==='enginecheck')checkEngine();
  else if(a==='engineplay')playExternal();
  else if(a==='enginefive')playExternal(5);
  else if(a==='advance')commit(s=>E.advance(s));
  else if(a==='season')commit(s=>E.nextSeason(s));
  else if(a==='auto'){draft=E.autoLineup(state);render()}
  else if(a==='pick'){draft=draft.includes(id)?draft.filter(x=>x!==id):[...draft,id];render()}
  else if(a==='lineup')commit(s=>E.chooseLineup(s,draft));
  else if(a==='renew'){if(confirm('Offer '+player(id).name+' a new 3-season contract with an 8% wage increase?'))commit(s=>E.renew(s,id))}
  else if(a==='search'){filter=document.querySelector('#filter').value;searchDivision=document.querySelector('#searchDivision').value;marketRole=document.querySelector('#marketRole').value;render()}
  else if(a==='buy'){const q=E.transferQuote(state,id);if(confirm('Sign '+player(id).name+' for '+fmt(q.fee)+' plus '+fmt(q.wage)+'/week?'))commit(s=>E.transfer(s,id))}
  else if(a==='loan'||a==='loanout'){const to=a==='loan'?state.clubId:b.dataset.to,q=E.loanQuote(state,id,to);if(confirm('Loan '+player(id).name+' to '+club(to).name+' until season end: fee '+fmt(q.fee)+', wages '+fmt(q.wage)+'/week?'))commit(s=>E.loan(s,id,to))}
  else if(a==='sell'){const q=E.transferQuote(state,id,b.dataset.to);if(confirm('Sell '+player(id).name+' to '+club(b.dataset.to).name+' for '+fmt(q.fee)+'?'))commit(s=>E.transfer(s,id,b.dataset.to))}
  else if(a==='export')download(state.careerId+'.json',S.exportCareer(state));
 }catch(err){message(err)}
});
root.addEventListener('submit',e=>{e.preventDefault();if(engineBusy)return;const f=new FormData(e.target);
 try{
  if(e.target.id==='newcareer'){let s=E.createCareer(data,f.get('club'),f.get('manager'));openCareer(S.importCareer(localStorage,S.exportCareer(s)))}
  else if(e.target.id==='tactics')commit(s=>E.changeTactics(s,f.get('formation'),f.get('style')));
  else if(e.target.id==='external')commit(s=>E.advance(s,{hg:Number(f.get('hg')),ag:Number(f.get('ag'))}));
 }catch(err){message(err)}
});
root.addEventListener('change',async e=>{
 if(engineBusy)return;const t=e.target;
 if(t.id==='researchFilter'){researchFilter=t.value;render()}
 else if(t.id==='researchClub'){researchClub=t.value;render()}
 else if(t.id==='league'){tableDivision=t.value;render()}
 else if(t.id==='sellClub'){sellClub=t.value;render()}
 else if(t.id==='import'&&t.files.length){try{const f=t.files[0];if(f.size>6e6)throw Error('File is too large');openCareer(S.importCareer(localStorage,await f.text()))}catch(err){message(err)}}
});
fetch('./data.json').then(r=>{if(!r.ok)throw Error('Dataset unavailable');return r.json()}).then(d=>{data=d;render();if(localCompanion)checkEngine()}).catch(e=>{root.textContent='Unable to load the football world: '+e.message});
