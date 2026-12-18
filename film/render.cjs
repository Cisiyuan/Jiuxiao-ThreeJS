'use strict'
const fs=require('fs'),path=require('path'),crypto=require('crypto'),http=require('http'),pw=require('playwright')
const ROOT=path.resolve(__dirname,'../site')
const key=crypto.randomBytes(28).toString('hex')
const lockPose=process.argv[2]==='--compare'
const preview=lockPose||process.argv[2]==='--preview'
if(preview)process.argv.splice(2,1)
const width=preview?1920:+(process.env.W||2560),height=width*9/16,samples=preview?16:+(process.env.N||24),lights=preview?8:+(process.env.L||12),mirror=preview?2:+(process.env.M||6),layers=preview?144:+(process.env.LAYERS||144)
const cfg={width,height,samples,lights,mirror,layers},BYTES=preview?1920*1080*4:2560*1440*4
if(samples%mirror||samples%lights||width%16)throw Error('Bad sampling configuration')
const root=path.resolve(process.env.JIUXIAO_WORK||path.join(__dirname,'build'))
const frames=path.join(root,(lockPose?'compare-':preview?'preview-':'')+[width,samples,lights,mirror,layers].join('-'))
fs.mkdirSync(frames,{recursive:true})
const logname=path.join(frames,'render.log')
function log(x){const line=new Date().toISOString()+' '+x;fs.appendFileSync(logname,line+'\n');console.log(line)}
const output=f=>path.join(frames,String(f).padStart(4,'0')+'.rgb10')
const valid=f=>fs.existsSync(output(f))&&fs.statSync(output(f)).size===BYTES&&fs.existsSync(output(f)+'.ok')
const sequence=process.argv.slice(2).flatMap(arg=>{if(!/^\d+(-\d+)?$/.test(arg))throw Error('Frame range');let [a,b]=arg.split('-').map(Number);return Array.from({length:(b??a)-a+1},(_,i)=>i+a)})
if(!sequence.length||sequence.some(v=>v<0||v>=3240))throw Error('Specify frames 0-3239')
let active=-1,posted=false,server,errors=[],browser
const sceneAssets=new Map(['/index.html','/js/lens.js','/js/export.js'].map(file=>[file,fs.readFileSync(path.join(__dirname,path.basename(file)))]))
// The same lens and simulation drive both stills and production frames.
if(preview){
  const replace=(file,a,b)=>{
    let s=sceneAssets.get(file).toString('utf8')
    if(!s.includes(a))throw Error('Preview dimensions not found in '+file)
    sceneAssets.set(file,Buffer.from(s.replace(a,b)))
  }
  replace('/js/export.js','O=2560,P=1440','O=1920,P=1080')
  if(lockPose){
    // Recreate the three approved contact stills. The lens samples move, the subject does not.
    replace('/js/export.js',"  const h=camera.position.y","  window.cuePose=camera.position.toArray().map(x=>+x.toFixed(3));const h=camera.position.y")
    replace('/js/export.js',"  let f=frame+.5+((i+.5)/N-.5)*(frame>=126&&frame<234?.334:frame>=126?.416:.294)","  let f=frame+.75")
    replace('/js/export.js'," return {f:frame,shot:camera.userData.cutIndex+1,N,ms:Math.round(performance.now()-start),draw:Math.round(draw-start),mean:+mean.toFixed(6),bright,dark,tri:renderer.info.render.triangles}"," return {f:frame,shot:camera.userData.cutIndex+1,N,pose:window.cuePose,lens:+camera.fov.toFixed(3),ms:Math.round(performance.now()-start),draw:Math.round(draw-start),mean:+mean.toFixed(6),bright,dark,tri:renderer.info.render.triangles}")
  }
  replace('/js/lens.js','2560,1440,{type:T.UnsignedByteType','1920,1080,{type:T.UnsignedByteType')
  replace('/js/lens.js','scale=1./(2560.*inv.x)','scale=1./(1920.*inv.x)')
}
if(process.env.JIUXIAO_CHECK_ONLY==='1'){
  for(let [file,b]of sceneAssets)console.log(file,crypto.createHash('sha256').update(b).digest('hex'))
  console.log(cfg,BYTES);process.exit(0)
}
const bytesFor=Object.fromEntries(fs.readdirSync(path.join(ROOT,'data')).filter(n=>/\.(vis|giz|lut)$/.test(n)).map(n=>[n,fs.readFileSync(path.join(ROOT,'data',n)).readUInt32LE(fs.statSync(path.join(ROOT,'data',n)).size-4)]))
sceneAssets.set('/js/indirect.js',Buffer.from(fs.readFileSync(path.join(ROOT,'js/indirect.js'),'utf8')
 .replace("const stream=(await fetch(url)).body.pipeThrough(new DecompressionStream('gzip'))","const rs=await fetch(url);if(!rs.ok)throw Error('Load failure '+name);const gz=await rs.arrayBuffer(); const stream=new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))")
 .replace('return new Response(stream).arrayBuffer()', "const bytes=await new Response(stream).arrayBuffer();if(window.config.bytesFor[name]!==bytes.byteLength)throw Error('Incomplete data '+name);return bytes")))
const mime={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.html':'text/html;charset=UTF-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'}
async function handler(req,res){
 const hn='127.0.0.1:'+server.address().port
 if(req.headers.host!==hn){res.writeHead(403).end();return}
 const file=new URL(req.url,'http://'+hn).pathname
 if(req.method==='POST'){
  if(file!=='/film/'+active||active===-1||posted||req.headers['x-film-key']!==key||+req.headers['content-length']!==BYTES||req.headers.origin!=='http://'+hn){res.writeHead(403).end();return}
  posted=true
  const dest=output(active),chunks=[]
  let bytes=0
  for await(const chunk of req){bytes+=chunk.length;if(bytes>BYTES)throw Error('Frame too large');chunks.push(chunk)}
  if(bytes!==BYTES)throw Error('Incomplete frame '+bytes)
  fs.writeFileSync(dest+'.part',Buffer.concat(chunks),{flush:true});fs.renameSync(dest+'.part',dest)
  res.writeHead(200).end('ok')
  return
 }
 if(req.method!=='GET'||(!sceneAssets.has(file)&&!/^\/(js|lib|data)\/[\w.\/-]+$/.test(file))||file.includes('..')){res.writeHead(404).end();return}
 const payload=sceneAssets.get(file)||fs.readFileSync(path.join(ROOT,file.slice(1)))
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':payload.length,'Cache-Control':'no-store'});res.end(payload)
}
async function launch(){
 errors=[]
 browser=await pw.chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',e=>{log('ERROR '+e.stack);errors.push(e.message)})
 page.on('console',m=>{let t=m.text().slice(0,1600);if(m.type()==='error')errors.push(t);if(!t.includes('GPU stall due to ReadPixels'))log(m.type()+' '+t)})
 page.on('requestfailed',r=>log('REQUEST failed '+r.url()+' '+r.failure()?.errorText))
 await page.addInitScript(c=>{window.config=c},{...cfg,key,bytesFor})
 await page.goto('http://127.0.0.1:'+server.address().port+'/index.html')
 await page.waitForFunction(()=>!!window.ready,null,{timeout:45000})
 const ok=await page.evaluate(()=>window.ready)
 if(!ok||errors.length)throw Error('Cannot boot '+errors.join(','))
 return page
}
async function run(){
 log('Start pid='+process.pid+' '+JSON.stringify(cfg)+' '+sequence.length+' requested, '+sequence.filter(f=>!valid(f)).length+' remain')
 server=http.createServer((req,res)=>handler(req,res).catch(e=>{log('IO error '+e.message);res.writeHead(500).end()}))
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 let page=null,runSinceGC=0
 try{
  for(const i of sequence){
   if(valid(i))continue
   for(let attempt=0;attempt<3;attempt++){
    let timeout
    try{
     if(!page)page=await launch()
     active=i;posted=false
     const info=await Promise.race([page.evaluate(f=>window.renderFrame(f),i),new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('Frame timeout')),240000))])
     if(!posted||errors.length||!fs.existsSync(output(i))||fs.statSync(output(i)).size!==BYTES)throw Error('Frame invalid '+errors.join(','))
     active=-1;info.utc=new Date().toISOString()
     fs.writeFileSync(output(i)+'.ok',JSON.stringify(info))
     fs.appendFileSync(path.join(frames,'metrics.jsonl'),JSON.stringify(info)+'\n')
     log('Frame '+JSON.stringify(info))
     if(++runSinceGC>=16){runSinceGC=0;await page.requestGC()}
     if(fs.existsSync(path.join(frames,'pause.request'))){log('Paused');return}
     break
    }catch(e){
     log('FAIL '+i+' '+e.stack);active=-1
     if(browser)await browser.close().catch(()=>{})
     page=browser=null
     if(attempt===2||errors.length>5)throw e
     await new Promise(r=>setTimeout(r,2600))
    }finally{clearTimeout(timeout)}
   }
  }
  log('Completed '+sequence.length+' frames requested.')
 }finally{
  if(browser)await browser.close().catch(()=>{})
  server.closeAllConnections();server.close()
 }
}
run().catch(e=>{log(e.stack);process.exitCode=1})
