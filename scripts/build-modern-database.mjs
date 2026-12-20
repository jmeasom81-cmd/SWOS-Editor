import fs from 'node:fs';
import {catalog,DATA_URL} from './modern-catalog.mjs';
const data=JSON.parse(fs.readFileSync('dist'+DATA_URL,'utf8'));
const db=catalog(data);
const path='dist/index.html';
const old=fs.readFileSync(path,'utf8');
const legacy='id="simpleScout"';
const players='id="simplePlayers"';
export function routeModern(html){
  function once(a,b){if(html.split(a).length!==2)throw Error('Modern route anchor not unique: '+a);html=html.replace(a,b);}
  once('<strong>Global Scout</strong><span>Search every SWOS database player by value, position and abilities.</span>','<strong>Local-file Scout</strong><span>Search connected TEAM files only (may contain historical squads).</span>');
  once('<strong>Players & Teams</strong><span>Edit the starting SWOS database.</span>','<strong>Local-file editor</strong><span>Edit your connected game database, not the modern research master.</span>');
  once('      <button class="studio-tile" '+legacy,'      <a class="studio-tile" style="text-decoration:none" href="/modern-database.html"><span class="ico">🔎</span><strong>Global Scout · 2026/27</strong><span>Search modern players and select squads · 92 clubs, 1,472 players.</span></a>\n      <button class="studio-tile" '+legacy);
  once('      <button class="studio-tile" '+players,'      <a class="studio-tile" style="text-decoration:none" href="/modern-database.html"><span class="ico">👥</span><strong>Players & Teams · 2026/27</strong><span>Browse the active modern English football database.</span></a>\n      <button class="studio-tile" '+players);
  // Give the historical screen a persistent source label even after cached refresh.
  once('<span class="scope-kicker">EVERY PLAYER IN THE SWOS TEAM DATABASES</span>','<span class="scope-kicker">LOCAL TEAM FILES · NOT THE 2026/27 RESEARCH DATABASE</span><a href="/modern-database.html">Open modern 2026/27 scout</a>');
  once('id="rebuildScout">Refresh from SWOS databases','id="rebuildScout">Refresh local TEAM files');
  return html;
}
const updated=routeModern(old);
fs.writeFileSync(path,updated);
for(const name of ['modern-database.html','modern-database-client.mjs','modern-catalog.mjs'])fs.copyFileSync('scripts/'+name,'dist/'+name);
console.log('Modern 2026/27 routes: '+db.clubs.length+' clubs / '+db.players.length+' players, isolated from local TEAM files.');
