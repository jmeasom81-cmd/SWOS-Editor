import fs from 'node:fs';
const audit=JSON.parse(fs.readFileSync('dist/data/source-audit-2026-27.json','utf8'));
const master=JSON.parse(fs.readFileSync('data/master-2026-27.json','utf8'));
const ages=new Map(master.clubs.flatMap(c=>c.players.map(p=>[c.clubId+'|'+p.player,p.age])));
const data={season:'2026/27',clubs:audit.clubs.map(c=>({id:c.clubId,name:c.club,division:c.division,players:audit.players.filter(p=>p.clubId===c.clubId).map(p=>({name:p.player,shirt:p.shirt,nationality:p.nationality,position:p.position,value:p.marketValueM,sourceLinked:!!p.squadSourceUrl,age:ages.get(c.clubId+'|'+p.player)??null}))}))};
if(data.clubs.length!==92||data.clubs.some(c=>c.players.length!==16)||data.clubs.flatMap(c=>c.players).filter(p=>p.value===null).length!==audit.players.filter(p=>p.marketValueM===null).length)throw Error('Manager dataset failed integrity check');
fs.mkdirSync('dist/manager',{recursive:true});
// Server-side launcher and test adapter are not part of the public web build.
fs.rmSync('dist/manager/bridge',{recursive:true,force:true});
fs.rmSync('dist/scripts/fixtures/manager-test-adapter.mjs',{force:true});
for(const f of ['index.html','style.css','app.mjs','engine.mjs','save.mjs','external.mjs'])fs.copyFileSync('manager/'+f,'dist/manager/'+f);
fs.writeFileSync('dist/manager/data.json',JSON.stringify(data));
console.log('Touchline Manager: separate game compiled using 92 clubs, 1,472 players, '+data.clubs.flatMap(c=>c.players).filter(p=>p.value===null).length+' unknown valuations retained.');
