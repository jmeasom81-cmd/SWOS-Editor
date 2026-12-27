export const SEASON = '2026/27';
export const DATA_URL = '/downloads/SWOS_Championship_Corrected_Preview_2026-27.json';
const divisions = {'Premier League':20, Championship:24, 'League One':24, 'League Two':24};
export const normalize = text => String(text ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export function catalog(master) {
  if(master?.season!==SEASON || !Array.isArray(master.clubs) || master.clubs.length!==92 || master.clubCount!==92 || master.playerCount!==1472) throw Error('Unexpected modern database');
  const ids=new Set(), counts={}, players=[];
  for(const club of master.clubs){
    if(!club.clubId || !club.club || ids.has(club.clubId) || !Object.hasOwn(divisions,club.division) || !Array.isArray(club.players) || club.players.length!==16) throw Error('Invalid club');
    ids.add(club.clubId); counts[club.division]=(counts[club.division]||0)+1;
    club.players.forEach((p,slot)=>{
      if(!p.player || (p.marketValueM!=null && (!Number.isFinite(p.marketValueM)||p.marketValueM<0))) throw Error('Invalid player');
      players.push({...p,clubId:club.clubId,club:club.club,division:club.division,slot});
    });
  }
  if(players.length!==1472 || Object.entries(divisions).some(([d,n])=>counts[d]!==n)) throw Error('Invalid division totals');
  return {season:master.season,generatedAt:master.generatedAt,clubs:master.clubs,players};
}
export function search(db,{query='',clubId='',division='',position='',min='',max=''}={}){
  const term=normalize(query);
  // Blank bounds mean no filter; malformed or reversed bounds match nothing.
  const parseBound = value => {
    if(value==='') return null;
    if(typeof value==='number') return value;
    if(typeof value!=='string'||!/^\s*(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?\s*$/.test(value)) return NaN;
    return Number(value);
  };
  const lower=parseBound(min), upper=parseBound(max);
  if ([lower,upper].some(v=>v!==null&&(!Number.isFinite(v)||v<0)) ||
      (lower!==null&&upper!==null&&lower>upper)) return [];
  return db.players.filter(p=>(!term||normalize(p.player+' '+p.club).includes(term))&&
    (!clubId||p.clubId===clubId)&&(!division||p.division===division)&&
    (position===''||p.position===Number(position))&&
    (min===''||(p.marketValueM!=null&&p.marketValueM>=lower))&&
    (max===''||(p.marketValueM!=null&&p.marketValueM<=upper)));
}
export function squad(db,clubId){
  const club=db.clubs.find(c=>c.clubId===clubId);
  if(!club)throw Error('Club not in active database');
  return search(db,{clubId});
}
export async function loadCatalog(fetcher=fetch){
  const response=await fetcher(DATA_URL,{cache:'no-store'});
  if(!response.ok)throw Error('Modern database unavailable (HTTP '+response.status+')');
  return catalog(await response.json());
}
