import {loadCatalog,search,squad} from './modern-catalog.mjs';
const $=id=>document.getElementById(id), fields=['query','club','division','position','min','max'];
let db=null,page=0,request=0;
const positions=['GK','RB','LB','D','RW/RM','LW/LM','M','A'];
const option=(select,value,label)=>select.add(new Option(label,value));
function clubs(){
  const old=$('club').value;
  $('club').replaceChildren(new Option('All clubs',''));
  for(const c of db.clubs.filter(c=>!$('division').value||c.division===$('division').value).sort((a,b)=>a.club.localeCompare(b.club)))option($('club'),c.clubId,c.club);
  $('club').value=[...$('club').options].some(o=>o.value===old)?old:'';
}
function render(){
  if(!db)return;
  const filters=Object.fromEntries(fields.map(id=>[id==='club'?'clubId':id,$(id).value]));
  const matches=filters.clubId && !filters.query && !filters.division && !filters.position && filters.min==='' && filters.max===''?squad(db,filters.clubId):search(db,filters);
  const pages=Math.max(1,Math.ceil(matches.length/40));
  page=Math.max(0,Math.min(page,pages-1));
  $('count').textContent=matches.length+' matching players';$('page').textContent=(page+1)+' / '+pages;
  $('prev').disabled=page===0;$('next').disabled=page>=pages-1;
  const frag=document.createDocumentFragment();
  for(const p of matches.slice(page*40,(page+1)*40)){
    const tr=document.createElement('tr');
    for(const v of [p.player,p.club,p.shirt??'Unknown',positions[p.position]??'Unknown',p.nationality||'Unknown',p.marketValueM==null?'Unknown':'£'+p.marketValueM+'m']){
      const td=document.createElement('td');td.textContent=v;tr.append(td);
    }
    frag.append(tr);
  }
  $('rows').replaceChildren(frag);
}
async function refresh(){
  const id=++request;$('refresh').disabled=true;$('status').className='status';$('status').textContent='Loading modern database…';
  db=null;$('controls').hidden=true;$('resultPanel').hidden=true;$('snapshot').textContent='';
  try{
    const loaded=await loadCatalog();if(id!==request)return;db=loaded;
    const old=$('division').value;$('division').replaceChildren(new Option('All divisions',''));
    for(const d of new Set(db.clubs.map(c=>c.division)))option($('division'),d,d);
    $('division').value=old;clubs();
    $('status').textContent=db.players.length.toLocaleString('en-GB')+' players · '+db.clubs.length+' clubs · 2026/27';
    $('snapshot').textContent='Corrected research preview · master generated '+(db.generatedAt||'unknown');
    $('controls').hidden=false;$('resultPanel').hidden=false;render();
  }catch(e){if(id===request){$('status').className='status error';$('status').textContent='Modern database unavailable: '+e.message+'. Retry refresh. No local or historical fallback.';}}
  finally{if(id===request)$('refresh').disabled=false;}
}
positions.forEach((p,i)=>option($('position'),String(i),p));
for(const field of fields)$(field).addEventListener('input',()=>{if(field==='division')clubs();page=0;render();});
$('reset').onclick=()=>{for(const f of fields)$(f).value='';clubs();page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};$('refresh').onclick=refresh;
refresh();
