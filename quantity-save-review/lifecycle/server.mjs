import http from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('./',import.meta.url),expected='7c05002081c8c1622cf3e4ad15d361abe860822584e9c5d4a723cd579ed6bcba';
let source=readFileSync(new URL('cart.js',base));
if(createHash('sha256').update(source).digest('hex')!==expected && createHash('sha256').update(source.subarray(0,-1)).digest('hex')===expected){source=source.subarray(0,-1);writeFileSync(new URL('cart.js',base),source);}
if(createHash('sha256').update(source).digest('hex')!==expected)throw new Error('Pinned source hash mismatch');
const needle='    if (CartItems.failedQuantitySaves !== failedSaves) return;';
if(source.toString().split(needle).length!==2)throw new Error('Mutation target not unique');
const mutant=source.toString().replace(needle,'    if (!this.isConnected) return;\n'+needle);
const held=new Map(),log=[];
const record=(x)=>{log.push({at:new Date().toISOString(),...x});writeFileSync(new URL('server-events.json',base),JSON.stringify(log,null,2)+'\n');};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/cart-change' && req.method==='POST'){
  const id=u.searchParams.get('case');let body='';for await(const chunk of req)body+=chunk;
  if(held.has(id)){res.writeHead(409);res.end('Duplicate case');return;}
  record({type:'save_received',case:id,body:JSON.parse(body)});held.set(id,res);
  res.on('close',()=>record({type:'response_closed',case:id,completed:res.writableEnded}));return;
 }
 if(u.pathname==='/control/release' && req.method==='POST'){
  const id=u.searchParams.get('case'),save=held.get(id);if(!save){res.writeHead(409);res.end('No held request');return;}
  const rejected=u.searchParams.get('status')==='reject';record({type:'release',case:id,status:rejected?422:200});
  save.writeHead(rejected?422:200,{'Content-Type':'application/json'});save.end(JSON.stringify(rejected?{errors:'Controlled fixture rejection'}:{items:[{quantity:2}],item_count:2,sections:{}}));held.delete(id);res.end('released');return;
 }
 if(u.pathname==='/control/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({held:[...held.keys()],log}));return;}
 const file=u.pathname==='/'?'fixture.html':u.pathname.slice(1);
 if(file==='cart.js'){res.setHeader('Content-Type','text/javascript');res.end(u.searchParams.get('mutant')==='1'?mutant:source);return;}
 if(['fixture.html','fixture.js'].includes(file)){res.setHeader('Content-Type',file.endsWith('.html')?'text/html':'text/javascript');res.end(readFileSync(new URL(file,base)));return;}
 res.writeHead(404);res.end('Not found');
});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({port:server.address().port,pid:process.pid,source_sha256:expected})));
