// Local-only trusted-adapter companion. No SWOS files or engine executable included.
import http from 'node:http';
import {spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateRequest,validateResult,validEngine} from '../external.mjs';

const LIMIT=100000;
const MAX_CACHE=256;
const rootDefault=fileURLToPath(new URL('../../dist/manager/',import.meta.url));
const files=new Map([['','text/html'],['index.html','text/html'],['style.css','text/css'],['app.mjs','text/javascript'],['engine.mjs','text/javascript'],['save.mjs','text/javascript'],['external.mjs','text/javascript'],['match.mjs','text/javascript'],['match-worker.mjs','text/javascript'],['season-run.mjs','text/javascript'],['research.csv','text/csv'],['data.json','application/json']]);
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))}
async function readBody(req){
 let size=0,chunks=[];
 for await (const chunk of req){size+=chunk.length;if(size>LIMIT)throw Error('Request too large');chunks.push(chunk)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function execute(command,args,req,timeout){
 const cwd=await mkdtemp(join(tmpdir(),'touchline-match-'));
 try{
  return await new Promise((resolve,reject)=>{
   const child=spawn(command,args,{cwd,shell:false,stdio:['pipe','pipe','pipe'],windowsHide:true,env:{...process.env}});
   let chunks=[],size=0,done=false;
   const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(value)};
   const abort=msg=>{child.kill('SIGKILL');finish(Error(msg))};
   const timer=setTimeout(()=>abort('External engine timed out'),timeout);
   child.on('error',()=>finish(Error('External adapter could not be started')));
   child.stdin.on('error',()=>{});child.stderr.resume();
   child.stdout.on('data',chunk=>{size+=chunk.length;if(size>LIMIT)abort('External result too large');else chunks.push(chunk)});
   child.on('close',code=>{
    if(done)return;
    if(code!==0){finish(Error('External adapter exited without a result'));return}
    try{finish(null,JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{finish(Error('External adapter returned invalid JSON'))}
   });
   child.stdin.end(JSON.stringify(req)+'\n');
  });
 }finally{await rm(cwd,{recursive:true,force:true})}
}
export function makeServer({command=null,args=[],engine=null,root=rootDefault,timeout=120000}={}){
 if(command&&(!isAbsolute(command)||!validEngine(engine)))throw Error('Use an absolute adapter executable path and a valid adapter ID');
 if(!Number.isSafeInteger(timeout)||timeout<100||timeout>600000)throw Error('Invalid adapter timeout');
 const token=randomBytes(32).toString('hex'),cache=new Map();
 let active=null;
 const server=http.createServer(async(req,res)=>{
  const port=server.address()?.port,origin='http://127.0.0.1:'+port;
  if(req.headers.host!=='127.0.0.1:'+port){json(res,403,{error:'Loopback host required'});return}
  if(req.headers.origin&&req.headers.origin!==origin){json(res,403,{error:'Same-origin requests required'});return}
  const path=req.url.split('?')[0];
  if(req.method==='GET'&&path==='/manager/api/engine/status'){
   json(res,200,{protocol:1,connected:!!command,engine:command?engine:null,token,timeout});return;
  }
  if(req.method==='POST'&&path==='/manager/api/engine/match'){
   if(req.headers.origin!==origin||req.headers['x-match-token']!==token){json(res,403,{error:'Invalid local session'});return}
   if(req.headers['content-type']!=='application/json'){json(res,415,{error:'JSON required'});return}
   if(!command){json(res,503,{error:'No external adapter configured'});return}
   let r;try{r=validateRequest(await readBody(req))}catch(e){json(res,400,{error:e.message});return}
   const hash=createHash('sha256').update(JSON.stringify(r)).digest('hex');
   const prior=cache.get(r.requestId);
   if(prior){if(prior.hash!==hash){json(res,409,{error:'Conflicting request identity'});return}json(res,200,prior.result);return}
   if(active){json(res,409,{error:'Another external match is in progress. Wait and retry.'});return}
   active=r.requestId;
   try{
    const result=validateResult(r,await execute(command,args,r,timeout));
    if(result.engine!==engine)throw Error('Unexpected external adapter identity');
    cache.set(r.requestId,{hash,result});
    if(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);
    json(res,200,result);
   }catch(e){json(res,502,{error:e.message})}finally{active=null}
   return;
  }
  if(req.method==='GET'&&path==='/'){res.writeHead(302,{Location:'/manager/'});res.end();return}
  if(req.method==='GET'&&path.startsWith('/manager/')&&files.has(path.slice(9))){
   const name=path.slice(9);
   try{
    let content=await readFile(join(root,name||'index.html'));
    // The local companion never enables hosted analytics or contacts Vercel.
    if(!name||name==='index.html')content=content.toString('utf8').replace(/<script>window\.va=window\.va\|\|function\(\)\{\(window\.vaq=window\.vaq\|\|\[\]\)\.push\(arguments\);\};<\/script>\s*/g,'').replace(/<script defer src="\/_vercel\/insights\/script\.js"><\/script>\s*/g,'');
    res.writeHead(200,{'Content-Type':files.get(name)+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});res.end(content);
   }catch{json(res,404,{error:'Manager build missing. Run node scripts/build-production.mjs'})}
   return;
  }
  json(res,404,{error:'Not found'});
 });
 server.requestTimeout=timeout+10000;
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const config={args:[]};let port=8765;
 const argv=process.argv.slice(2);
 for(let i=0;i<argv.length;i++){
  const flag=argv[i];
  if(!['--engine-command','--engine-arg','--engine-id','--port','--timeout'].includes(flag)||i+1>=argv.length)throw Error('Unknown or missing option: '+flag);
  const value=argv[++i];
  if(flag==='--engine-command')config.command=value;
  if(flag==='--engine-arg')config.args.push(value);
  if(flag==='--engine-id')config.engine=value;
  if(flag==='--port')port=Number(value);
  if(flag==='--timeout')config.timeout=Number(value);
 }
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local port');
 const server=makeServer(config);server.listen(port,'127.0.0.1',()=>console.log('Manager companion: http://127.0.0.1:'+port+'/manager/ — '+(config.command?'adapter '+config.engine:'no adapter configured')));
}
