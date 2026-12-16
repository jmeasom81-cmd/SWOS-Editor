import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Read-only historical evidence. Never use these rows to set membership, shirt,
// nationality, valuation or attributes in a new career or in an existing save.
const source = 'data/efl-registration-evidence-2026-09-08.json';
const pack = JSON.parse(fs.readFileSync(source, 'utf8'));
const output = 'dist';
const statuses = {
  same_club: 'Same-club name match',
  possible_name_variant: 'Possible name variant',
  other_club_candidate: 'Other-club candidate',
  no_exact_match: 'No exact match',
  ambiguous_same_club: 'Ambiguous same-club match',
};
const norm = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss').match(/[\p{L}\p{N}]+/gu) || [];
const https = url => assert.equal(new URL(url).protocol, 'https:');
assert.equal(pack.schemaVersion, 1);
assert.equal(pack.season, '2026/27');
assert.equal(pack.sourceDate, '2026-09-08');
assert.equal(pack.sourcePages, 146);
https(pack.sourceUrl);
https(pack.announcementUrl);
assert.equal(pack.clubs.length, 72);
const clubNames = new Set(pack.clubs.map(c => c.club));
assert.equal(clubNames.size, 72);
assert.equal(new Set(pack.clubs.map(c => c.clubId)).size, 72);
const counts = Object.fromEntries(Object.keys(statuses).map(s => [s, 0]));
const all = [];
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
// Protect CSV consumers against formula evaluation. Quotes also preserve commas in legal names.
const csvCell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"','""') + '"'; };
const csvRow = cells => cells.map(csvCell).join(',');
const pdfLink = page => pack.sourceUrl + '#page=' + page;
const csv = [csvRow(['club_id','club','selected_name','snapshot_shirt_not_pdf','existing_review_at_snapshot','status','listed_club','list_section','listed_name','pdf_page','source_date','checked_at','source_url','selection_commit'])];
const tables = [];
for (const c of pack.clubs) {
  assert.equal(c.rows.length, 16);
  assert.equal(new Set(c.rows.map(r => r[0])).size, 16);
  let matched = 0;
  const items = [];
  for (const row of c.rows) {
    assert.equal(row.length, 5);
    const [name, shirt, review, status, matches] = row;
    assert.ok(typeof name === 'string' && name.length > 0);
    assert.ok(Number.isInteger(shirt) && shirt >= 1 && shirt <= 99);
    assert.equal(typeof review, 'boolean');
    assert.ok(Object.hasOwn(statuses, status));
    assert.ok(Array.isArray(matches));
    if (status === 'no_exact_match') assert.equal(matches.length, 0);
    else if (status === 'same_club' || status === 'possible_name_variant') assert.equal(matches.length, 1);
    else if (status === 'ambiguous_same_club') assert.ok(matches.length > 1);
    else assert.ok(matches.length);
    for (const m of matches) {
      assert.equal(m.length, 4);
      const [club, section, listedName, page] = m;
      assert.ok(clubNames.has(club));
      assert.ok(['senior','u21'].includes(section));
      assert.ok(Number.isInteger(page) && page >= 2 && page < pack.sourcePages);
      assert.ok(listedName.includes(','));
      assert.equal(club === c.club, status !== 'other_club_candidate');
      if (status !== 'possible_name_variant') {
        const tokens = norm(name);
        assert.ok(tokens.length >= 2 && tokens.every(t => norm(listedName).includes(t)));
      } else {
        const [given, ...surname] = norm(name);
        const [last, first] = listedName.split(',');
        assert.ok(surname.length && surname.every(t => norm(last).includes(t)));
        assert.ok(given.length >= 2 && (norm(first).some(t => t.startsWith(given) || given.startsWith(t)) || (given === 'jack' && norm(first).includes('john'))));
      }
    }
    counts[status]++;
    if (status === 'same_club') matched++;
    all.push({ clubId:c.clubId, name, review, status, matches });
    // One CSV row per selection; multi-candidate fields use a JSON-like separator and
    // retain all source-page links. The JSON is the canonical machine-readable input.
    const fields = [0,1,2,3].map(i => matches.map(m => m[i]).join(' | '));
    csv.push(csvRow([c.clubId,c.club,name,shirt,review,status,...fields,pack.sourceDate,pack.checkedAt,matches.length?matches.map(m=>pdfLink(m[3])).join(' | '):pack.sourceUrl,pack.selectionCommit]));
    const listed = matches.map(([club,section,listedName,page]) => `<a href="${esc(pdfLink(page))}">${esc(listedName)} — p. ${page}</a><small>${esc(club)} · ${section === 'senior' ? 'In squad list' : 'U21 contract list'}</small>`).join('') || '—';
    items.push(`<tr><td>${esc(name)}<small>Snapshot #${shirt}${review?' · Existing review':''}</small></td><td>${esc(statuses[status])}</td><td>${listed}</td></tr>`);
  }
  tables.push(`<details><summary>${esc(c.club)} <span>${matched}/16 name matches</span></summary><div class="scroll"><table><thead><tr><th>Selection</th><th>September evidence</th><th>Listed player / page</th></tr></thead><tbody>${items.join('')}</tbody></table></div></details>`);
}
assert.equal(all.length, 1152);
const followUpRows = pack.followUps.map(f => {
  assert.ok(all.some(r => r.clubId === f.clubId && r.name === f.player));
  assert.ok(f.sources.length);
  f.sources.forEach(s => { https(s.url); assert.ok(s.date === null || (Number.isFinite(Date.parse(s.date)) && s.date <= pack.checkedAt)); });
  return `<article><h3>${esc(f.player)} · ${esc(pack.clubs.find(c => c.clubId === f.clubId).club)}</h3><p>${esc(f.note)}</p><ul>${f.sources.map(s => `<li><a href="${esc(s.url)}">${esc(new URL(s.url).hostname)} · ${esc(s.date || 'Undated squad page, checked '+pack.checkedAt)}</a></li>`).join('')}</ul></article>`;
});
const reviewed = all.filter(r => r.review).length;
const stats = Object.entries(counts).filter(([,n])=>n).map(([s,n])=>`<div class="stat"><strong>${n.toLocaleString('en-GB')}</strong><span>${esc(statuses[s])}</span></div>`).join('');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EFL squad registration evidence | SWOS Studio</title>
<style>
:root{color-scheme:dark;--bg:#101922;--surface:#172532;--line:#304354;--text:#edf4fb;--muted:#a7bccd;--link:#91c8ff}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:28px 18px 50px}a{color:var(--link)}nav{display:flex;gap:18px;flex-wrap:wrap}h1{font-size:clamp(25px,4vw,38px);margin:24px 0 8px}h2{margin:32px 0 12px}h3{margin:0 0 6px;font-size:17px}p{margin:8px 0 14px}.muted,small{color:var(--muted)}small{display:block;font-size:13px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin:20px 0}.stat,article,details,.notice{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:14px}.stat strong{display:block;font-size:27px}.stat span{font-size:13px;color:var(--muted)}article{margin:9px 0}article ul{margin:4px 0;padding-left:20px}.notice ul{margin:8px 0;padding-left:20px}.downloads{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.downloads a{border:1px solid #597b9a;padding:8px 13px;border-radius:6px;text-decoration:none}details{margin:8px 0;padding:0}summary{padding:13px;cursor:pointer;font-weight:650}summary span{float:right;color:var(--muted);font-weight:400;font-size:14px}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:10px;text-align:left;border-top:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-size:13px}.scroll{overflow:auto}td{min-width:124px}a:focus-visible,summary:focus-visible{outline:2px solid #f9ce67;outline-offset:3px}@media(max-width:520px){summary span{float:none;display:block;margin-left:17px}}
</style></head><body><main>
<nav aria-label="Research navigation"><a href="/">Editor</a><a href="/research-queue.html">Research worklist</a><a href="/source-audit-2026-27.html">Squad &amp; source audit</a></nav>
<h1>2026/27 EFL squad registration evidence</h1>
<p class="muted">September list published ${pack.sourceDate} · Checked ${pack.checkedAt} · Pinned manager selection: ${esc(pack.selectionCommit.slice(0,8))}</p>
<p>All 72 EFL clubs, 1,152 selected players. Compare the season-opening registration list against the pinned 16-player selections. ${reviewed} existing roster reviews are preserved.</p>
<div class="stats">${stats}</div>
<div class="notice"><strong>Scope and limits</strong><ul>${pack.policy.map(p=>`<li>${esc(p)}</li>`).join('')}</ul> <a href="${esc(pack.announcementUrl)}">EFL announcement</a> · <a href="${esc(pack.sourceUrl)}">Official PDF (146 pages)</a> · <a href="${esc(pdfLink(146))}">Eligibility rules</a></div>
<div class="downloads"><a href="/downloads/SWOS_EFL_Registration_2026-09-08.csv" download>Download 1,152-row CSV</a><a href="/data/efl-registration-evidence-2026-09-08.json" download>Download evidence JSON</a></div>
<h2>Club-source follow-ups</h2><p>Separate dated evidence; no automatic roster changes. Links retain their original dates or indicate an undated page.</p>${followUpRows.join('')}
<h2>Club comparisons</h2><p class="muted">Expand any club for its 16 rows. Page links jump to the relevant EFL list.</p>${tables.join('')}
</main></body></html>`;
fs.mkdirSync(path.join(output,'data'),{recursive:true});
fs.mkdirSync(path.join(output,'downloads'),{recursive:true});
fs.copyFileSync(source,path.join(output,source));
fs.writeFileSync(path.join(output,'downloads/SWOS_EFL_Registration_2026-09-08.csv'),csv.join('\r\n')+'\r\n');
fs.writeFileSync(path.join(output,'efl-registration-evidence.html'),html);
const queuePath=path.join(output,'research-queue.html');
let queue=fs.readFileSync(queuePath,'utf8');
const link='<section id="efl-registration-evidence" style="margin:18px 0"><h2>September EFL registration evidence</h2><p>72 clubs · 1,152 selections · '+counts.same_club+' same-club name matches. Historic evidence, not a current registration decision.</p><p><a href="/efl-registration-evidence.html">Review the 2026/27 EFL list and club-source follow-ups ↗</a> · <a href="/downloads/SWOS_EFL_Registration_2026-09-08.csv">Download CSV</a></p></section>';
assert.ok(queue.includes('</main>'),'Expected research queue main section');
if(!queue.includes('id="efl-registration-evidence"')) fs.writeFileSync(queuePath,queue.replace('</main>',link+'</main>'));
console.log('EFL historical registration evidence: '+all.length+' selections, '+counts.same_club+' name matches, '+counts.possible_name_variant+' possible variants, '+counts.other_club_candidate+' other-club candidates, '+counts.no_exact_match+' without exact match; all underlying roster fields untouched.');
