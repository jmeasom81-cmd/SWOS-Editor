// TEST ONLY: exercises the real subprocess boundary; not the user's SWOS engine.
let input='';
for await(const chunk of process.stdin)input+=chunk;
const r=JSON.parse(input),mode=process.argv[2]||'ok';
if(mode==='crash')process.exit(1);
if(mode==='timeout')await new Promise(r=>setTimeout(r,2000));
if(mode==='slow')await new Promise(r=>setTimeout(r,250));
if(mode==='invalid'){console.log('invalid JSON');process.exit(0)}
if(mode==='oversize'){console.log('x'.repeat(110000));process.exit(0)}
console.log(JSON.stringify({protocol:1,requestId:mode==='wrong-request'?'wrong':r.requestId,careerId:r.careerId,season:r.season,round:r.round,home:r.home.id,away:mode==='wrong-fixture'?'wrong':r.away.id,engine:mode==='wrong-engine'?'unknown':'test-only',hg:mode==='wrong-score'?31:4,ag:1}));
