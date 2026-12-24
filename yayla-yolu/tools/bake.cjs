const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [,,three,ez,out]=process.argv;
const R={'/three/':three,'/ez/':ez};
const s=http.createServer((q,r)=>{let u=decodeURI(q.url.split('?')[0]),f=u==='/'?path.join(__dirname,'bake.html'):null;for(const k in R)if(u.startsWith(k))f=path.join(R[k],u.slice(k.length));
 if(!f||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
 const b=await chromium.launch(),p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('http://localhost:'+s.address().port);await p.waitForFunction(()=>window.out,null,{timeout:90000});
 const o=await p.evaluate(()=>window.out);console.log(o.info.join('\n'));fs.writeFileSync(out,JSON.stringify({glb:o.b64}));await b.close();s.close()});
