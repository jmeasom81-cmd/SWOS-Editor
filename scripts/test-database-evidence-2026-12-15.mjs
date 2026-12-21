import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const audit = read('dist/data/source-audit-2026-27.json');
const key = p => p.clubId + '|' + p.player;
const players = new Map(audit.players.map(p => [key(p),p]));
const rows = (name, count) => {
  const pack = read('data/' + name + '.json');
  assert.equal(pack.season, '2026/27');
  assert.equal(pack.checkedAt, '2026-12-15');
  assert.equal(pack.entries.length, count);
  assert.equal(new Set(pack.entries.map(key)).size, count);
  return pack.entries;
};
function link(url) {
  assert.equal(new URL(url).protocol, 'https:');
}

const kits = read('data/kit-research-2026-27.json').clubs;
const kitRows = rows('kit-component-evidence-2026-12-15-batch-h',5);
const guide = fs.readFileSync('dist/kit-guide-2026-27.html','utf8');
const csv = fs.readFileSync('dist/downloads/SWOS_Kits_2026-27.csv','utf8');
assert.equal(kitRows.flatMap(r => Object.keys(r.changes)).length,7);
for (const r of kitRows) {
  const c = kits.find(c => c.clubId === r.clubId);
  link(r.sourceUrl);
  for (const [field,value] of Object.entries(r.changes)) {
    assert.ok(['shorts','socks'].includes(field));
    assert.equal(c.home[field],value);
    assert.equal(c.componentSources[field],r.sourceUrl);
    assert.ok(guide.includes(r.sourceUrl) && csv.includes(r.sourceUrl));
  }
  assert.equal(c.fullComponentsSourced,['barnsley','lincoln-city','bristol-city','birmingham-city'].includes(c.clubId)||read('data/kit-component-evidence-2026-12-21-batch-r.json').entries.some(e=>e.clubId===c.clubId&&e.complete));
}

for (const r of rows('roster-reconciliation-y-2026-12-15',6)) {
  const p = players.get(key(r));
  link(r.matchUrl);
  assert.equal(p.squadSourceUrl,r.sourceUrl);
  assert.equal(p.seasonRosterCrossCheckUrl,r.matchUrl);
  assert.equal(p.seasonRosterCrossCheckType,'Independent match sheet '+r.matchDate);
  assert.equal(p.officialClubSourceUrl,null);
}
for (const r of rows('roster-cross-checks-2026-12-15',18)) {
  const p = players.get(key(r));
  assert.equal(p.shirt,r.shirt);
  assert.equal(p.squadSourceUrl,null);
  assert.equal(p.researchPriority,'URGENT');
  assert.ok([...audit.membershipReviewFlags,...audit.valuationReviewFlags].some(f => key(f)===key(r) && f.followUp?.sourceUrl===r.sourceUrl));
  if (r.crossCheck) link(r.crossCheck);
}

const etv = new Set(read('data/manager-etv-2026-12-15.json').clubs.flatMap(c=>c.players.map(([name])=>c.clubId+'|'+name)));
const gaps = audit.players.filter(p => p.marketValueM===null && !etv.has(key(p)));
const values = rows('valuation-observations-2026-12-15',81);
assert.deepEqual(new Set(values.map(key)),new Set(gaps.map(key)));
assert.equal(values.flatMap(r=>r.estimates).length,101);
assert.deepEqual(values.filter(r=>!r.estimates.length).map(r=>r.player).sort(),['George Williams','Jay Snook','Joe Murphy']);
for (const r of values) {
  assert.equal(r.marketValueM,null);
  assert.equal(r.shirt,players.get(key(r)).shirt);
  assert.equal(new Set(r.estimates.map(e=>e.provider)).size,r.estimates.length);
  if (r.contextUrl) link(r.contextUrl);
  for (const e of r.estimates) {
    link(e.url);
    assert.ok(Number.isSafeInteger(e.eur) && e.eur>0);
    const [,amount,unit] = e.display.replace(/[€ ]/g,'').match(/^([\d.]+)([km])$/i);
    assert.equal(e.eur,Math.round(Number(amount)*(unit.toLowerCase()==='m'?1e6:1e3)));
    if (e.lastChange) assert.ok(e.lastChange<='2026-12-15' && Number.isFinite(Date.parse(e.lastChange)));
    if (e.sourceShirt!==null) assert.equal(e.sourceShirt,r.shirt);
    if (e.sourceName!==r.player) assert.equal(e.match,'name_variant');
    if (e.sourceClub) assert.equal(r.status,'review_identity_or_registration');
  }
  if (new Set(r.estimates.map(e=>e.eur)).size>1) assert.equal(r.status,'competing_estimates');
}
console.log('December evidence: 7 kit components, 6 season and match pairs, 18 follow-ups and 101 separate EUR observations checked.');
