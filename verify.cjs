// Validate the standalone page offline. Does not call draw(), render(), or frame().
const pw=require('playwright'),fs=require('node:fs'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const b=await pw.chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--use-angle=d3d11']})
 try{
 const p=await b.newPage({viewport:{width:1056,height:594},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',x=>{if(x.type()==='error')errors.push(x.text().slice(0,150))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,128))})
 const src=process.argv[2]||'打开漫游.html'
 await p.goto(pathToFileURL(path.resolve(src)).href+'?test&q=0')
 await p.waitForFunction(()=>window.sceneFailed||window.world?.scene,null,{timeout:150000})
 const v=await p.evaluate(()=>{
  if(window.sceneFailed)throw Error(window.sceneFailed)
  const {scene,renderer,activate,jump,keys,advance}=window.world
  const nav=document.querySelectorAll('#chapters button')
  if(window.stats().at!==19||window.stats().edit!==6)throw Error('opening cue')
  const cluster=[...document.querySelectorAll('#views button')]
  const times=[19,22.75,55.75]
  if(cluster.length!==3)throw Error('Three scenes required')
  for(let i=0;i<3;i++){
    cluster[i].click()
    if(window.stats().at!==times[i]||cluster[i].getAttribute('aria-pressed')!=='true')throw Error('Galaxy control')
    const k=(i+1)%3
    window.dispatchEvent(new KeyboardEvent('keydown',{code:['KeyZ','KeyX','KeyC'][k]}))
    if(window.stats().at!==times[k])throw Error('Galaxy shortcut')
  }
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'Home'}))
  if(window.stats().at!==0)throw Error('Intro')
  if(!window.world.rig.U.fluxAtlas?.value?.isTexture)throw Error('No starlight')
  if(!scene.getObjectByName('璇玑 · 悬空阵台'))throw Error('No sky port')
  for(let n of ['御风 · 仙鹤','臂翼 · 迎风缘','云梦 · 天河灵鲸','伏渊 · 蛟首','凝睇 · 竖瞳']) {
    if(!scene.getObjectByName(n))throw Error('Missing '+n)
  }
  jump(22.75,true)
  document.getElementById('reprise').click()
  advance(3.77)
  if(Math.abs(window.stats().at-21.27)>.01||window.stats().edit!==7)throw Error('Chapter loop')
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}))
  if(document.getElementById('reprise').getAttribute('aria-pressed')!=='false')throw Error('Release loop')
  if(nav.length!==22)throw Error('Expected 22 jump targets')
  let at=[]
  for(let i=0;i<nav.length;i++){
    nav[i].dispatchEvent(new MouseEvent('click',{shiftKey:true}))
    at.push(window.stats().at)
    if(window.stats().edit!==i+1)throw Error('Jump '+(i+1))
  }
  activate(true);keys.add('KeyW');advance(.21);keys.clear()
  if(window.stats().travel<=0)throw Error('Movement')
  activate(false);jump(89.92);advance(.15)
  if(window.stats().at>.1)throw Error('90s loop')
  if(at.join(',')!=='1.75,5,8.5,12,15.25,19,22.75,26.25,29.5,33.25,37.25,41.25,46,51.25,55.75,60,64.5,69,73.5,77.5,82,87.25')throw Error('Marker mismatch '+at)
  if(window.stats().irradiance.unmatched)throw Error('GI')
  console.log(at)
  jump(32);window.dispatchEvent(new KeyboardEvent('keydown',{code:'BracketRight',shiftKey:true}));if(window.stats().edit!==11)throw Error('Next shortcut')
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'BracketLeft',shiftKey:true}));if(window.stats().edit!==10)throw Error('Previous shortcut')
  const check=[],unique=new Set()
  scene.traverse(o=>{
    const p=o.geometry?.attributes?.position
    if(!p||unique.has(p)||!o.userData.strata)return
    const n=o.geometry.attributes.normal
    let corrupt=0
    for(let j=0;j<p.count;j++){
       const r=n.getX(j)**2+n.getY(j)**2+n.getZ(j)**2
       if(!(r>.998&&r<1.002))corrupt++
    }
    
    let maxY=0,stretch=0,all=0
    scene.traverse(b=>{
      if(b.geometry?.attributes?.position!==p)return
      const I=b.geometry.index.array,v=p.array
      for(let j=0;j<I.length;j+=3){
        let a=v[I[j]*3+1],b=v[I[j+1]*3+1],c=v[I[j+2]*3+1]
        const dy=Math.max(a,b,c)-Math.min(a,b,c)
        if(dy>maxY)maxY=dy
        if(dy>100&&Math.max(a,b,c)>750)stretch++
        all++
      }
    })
    check.push({name:o.name,corrupt,over100m:stretch,maxY,maxDiff:o.userData.delta,all,...o.userData.strata})
    unique.add(p)
    if(corrupt)throw Error(o.name+' damaged normals '+corrupt)
  })
  if(check.length!==3)throw Error('Expected three rock sets '+check.length)
  if(!scene.getObjectByName('凌霄 · 六翼古云舸'))throw Error('Missing vessel')
  if(!scene.userData.pavingAccess?.image?.width)throw Error('Missing contact shadow')
  const vals=new Set(),imgs=new Set(),bad=[],geos=new Set()
  let count=0,nums=0
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    count++
    if(!o.matrixWorld.elements.every(Number.isFinite))bad.push([o.name,'transform'])
    if(o.isInstancedMesh&&!o.instanceMatrix.array.every(Number.isFinite))bad.push([o.name,'matrix'])
    if(o.geometry&&!geos.has(o.geometry)){
      geos.add(o.geometry)
      for(const a of Object.values(o.geometry.attributes)){
        const buf=a.array
        if(!buf||vals.has(buf))continue
        vals.add(buf);nums+=buf.length
        if(!(buf instanceof Float32Array))continue
        for(let k=0;k<buf.length;k++)if(!Number.isFinite(buf[k])){bad.push([o.name,'nonfinite',k]);break}
      }
      const idx=o.geometry.index?.array,n=o.geometry.attributes.position.count
      if(idx)for(let k=0;k<idx.length;k++)if(idx[k]>=n){bad.push([o.name,'invalid index',idx[k],n]);break}
    }
    if(o.material)for(const m of [].concat(o.material))for(const key of ['map','roughnessMap','bumpMap','normalMap']){
      if(m[key]){imgs.add(m[key]);if(!m[key].image?.width)bad.push([o.name,'texture',key])}
    }
  })
  return {check,times:at,gi:window.stats().irradiance.groups,objects:count,geometries:geos.size,attributes:nums,textures:imgs.size,pack:Object.keys(window.__packed).length,renderCalls:renderer.info.render.calls,ready:typeof window.setTime==='function'&&typeof window.frame==='function',sceneErrors:window.stats().errors,bad}
 })
 console.log(v);console.log("errors",errors)
 assert(v.ready&&v.pack===58&&v.renderCalls===0&&!v.bad.length&&!errors.length&&!v.sceneErrors.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})