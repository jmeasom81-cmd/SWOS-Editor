import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync('SWOS-IDEAS-HUB.md','utf8');
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ids=new Set();
const statuses=new Set(['IDEA','RESEARCH','STATIC','PARTIAL','VERIFIED']);
let priority='',body='';
for(const line of source.split(/\r?\n/)){
 if(!line.trim())continue;
 if(line.startsWith('# '))body+='<h1>'+esc(line.slice(2))+'</h1>';
 else if(line.startsWith('## ')){priority=/^## (P[0-3])\b/.exec(line)?.[1]||'';body+='<h2>'+esc(line.slice(3))+'</h2>';}
 else if(/^\- [A-Z]+-\d+ \| /.test(line)){
  const [id,status,...rest]=line.slice(2).split(' | ');
  assert.ok(priority&&statuses.has(status)&&!ids.has(id)&&rest.length&&rest.join(' | ').includes('Acceptance:'),'Invalid idea '+id);
  ids.add(id);const [description,...acceptance]=rest.join(' | ').split('Acceptance:');
  body+='<article id="'+id+'" class="idea"><div class="meta">'+id+' · '+priority+' · '+status+'</div><p>'+esc(description.trim())+'</p><small><b>Acceptance:</b> '+esc(acceptance.join('Acceptance:').trim())+'</small></article>';
 }else body+='<p>'+esc(line)+'</p>';
}
assert.ok(ids.size>=25,'Missing ideas');
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SWOS Extended Edition | Ideas Hub</title><style>:root{color-scheme:dark;font-family:system-ui,sans-serif}body{margin:0;background:#091624;color:#f4f8ff}main{max-width:880px;margin:auto;padding:24px 16px 60px}nav{display:flex;flex-wrap:wrap;gap:12px}a{color:#9ce7b6}h1{font-size:clamp(27px,5vw,42px)}h2{margin:32px 0 12px;border-bottom:1px solid #37536a;padding-bottom:8px}p{line-height:1.55}.idea{background:#14283c;border:1px solid #37536a;border-radius:10px;padding:14px;margin:10px 0}.idea p{margin:8px 0}.meta{color:#9ce7b6;font-weight:bold;font-size:12px}small{color:#c0d0df;line-height:1.5}</style></head><body><main><nav><a href="/">Editor</a><a href="/development-status.html">Development progress</a><a href="https://github.com/jmeasom81-cmd/SWOS-Editor/blob/main/SWOS-IDEAS-HUB.md">Shared source register</a></nav>'+body+'</main></body></html>';
fs.writeFileSync('dist/ideas-hub.html',html);
const anchor='<a class="btn btn-blue big section-gap" href="/development-status.html">SWOS Development Progress</a>';
const app=fs.readFileSync('dist/index.html','utf8');
assert.equal(app.split(anchor).length,2);
assert.ok(!app.includes('href="/ideas-hub.html"'));
fs.writeFileSync('dist/index.html',app.replace(anchor,anchor+'<a class="btn btn-blue big section-gap" href="/ideas-hub.html">SWOS Extended Edition Ideas Hub</a>'));
const progress=fs.readFileSync('dist/development-status.html','utf8');
assert.equal(progress.split('</nav>').length,2);
fs.writeFileSync('dist/development-status.html',progress.replace('</nav>','<a href="/ideas-hub.html">Ideas hub</a></nav>'));
console.log('Shared ideas hub: '+ids.size+' unique ideas, acceptance criteria and editor links verified.');
