import {validateCareer} from './engine.mjs';
// One atomic localStorage write for current and previous versions.
// A different namespace protects all legacy editor and unrelated app data.
const PREFIX='touchline-manager:v1:';
const key=id=>PREFIX+id;
const read=(storage,id)=>{
  const raw=storage.getItem(key(id));if(raw===null)throw Error('Career not found');
  const envelope=JSON.parse(raw);
  if(!envelope||envelope.version!==1||!envelope.current)throw Error('Unsupported save format');
  return envelope;
};
export function listCareers(storage){
  const out=[];
  for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(PREFIX))continue;try{const s=loadCareer(storage,k.slice(PREFIX.length));out.push(s)}catch{ /* preserve unreadable entries */ }}
  return out.sort((a,b)=>b.updatedAt-a.updatedAt);
}
export function loadCareer(storage,id){
  const s=validateCareer(read(storage,id).current);if(s.careerId!==id)throw Error('Save identity mismatch');return s;
}
export function saveCareer(storage,state){
  const s=validateCareer(structuredClone(state));
  const k=key(s.careerId),old=storage.getItem(k);
  let previous=null;
  if(old!==null){
    previous=loadCareer(storage,s.careerId);
    if(previous.updatedAt!==s.updatedAt)throw Error('Another tab updated this career. Reopen it before saving.');
  }
  s.updatedAt=Math.max(Date.now(),s.updatedAt+1);
  storage.setItem(k,JSON.stringify({version:1,current:s,previous}));
  return s;
}
export function recoverCareer(storage,id){
  const previous=read(storage,id).previous;if(!previous)throw Error('No previous save available');
  const s=validateCareer(previous);if(s.careerId!==id)throw Error('Backup identity mismatch');
  return importCareer(storage,JSON.stringify(s));
}
export function importCareer(storage,json){
  if(typeof json!=='string'||json.length>6e6)throw Error('Save is too large');
  const s=validateCareer(JSON.parse(json));
  let n=0,original=s.careerId;
  while(storage.getItem(key(s.careerId))!==null)s.careerId=original+'-copy'+(++n);
  return saveCareer(storage,s);
}
export const exportCareer=state=>JSON.stringify(validateCareer(structuredClone(state)),null,2);
