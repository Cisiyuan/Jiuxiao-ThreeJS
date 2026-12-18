import {sourceTime} from './edit.js'
import {procession} from './pilots.js'
import * as T from 'three'
import * as terrain from './land.js'
import {place,city} from './capital.js'
import {temple,createPalace} from './palace.js'
import {createMarket} from './market.js'
import {createWaters} from './waters.js'
import {ageScene} from './patina.js'
import {opticsRig} from './lens.js'
import {closeView} from './close.js'
import {relief,giveWind} from './hero.js'
import {attachIndirect} from './indirect.js'
import {createLife} from './life.js'
const canvas=document.querySelector('canvas'),q=2,test=false,delay=(ms=0)=>new Promise(res=>setTimeout(res,ms))
const {width:W,height:H,samples:baseSamples,lights:L,mirror:M,layers:layers,key}=window.config
let N=baseSamples
const O=2560,P=1440,stage=async()=>{},data={errors:[]}
const fp=new Uint8Array(4*O*P),sent=new Uint32Array(fp.buffer)
let renderer,camera,scene,rig,water,ticks=[],gl,aborted=false
T.DefaultLoadingManager.onError=(file)=>{data.errors.push(file);console.error('Failed to load '+file)}
canvas.addEventListener('webglcontextlost',()=>{aborted=true;console.error('GPU context lost')})
async function setup(){
  renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:test,powerPreference:'high-performance'})
 if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('需要支持浮点 HDR 的 WebGL 2 环境，请在浏览器里打开硬件加速。')
 gl=renderer.getContext();gl.disable(gl.DITHER)
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 if(!/NVIDIA/.test(gpu)||!renderer.extensions.has('OES_texture_float_linear'))throw Error('Missing float32 or hardware acceleration '+gpu)
 console.info('GPU '+gpu)
 renderer.info.autoReset=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 camera=new T.PerspectiveCamera(51,W/H,.5,27000)
 scene=new T.Scene()
 rig=await opticsRig(renderer,scene,camera,q);renderer.setSize(W,H,false);rig.resize(W,H);rig.U.layers.value=layers
  const ready=new Set()
 await stage('勾勒云岭与青崖',23)
 place()
 if(terrain.createLand)ticks.push(terrain.createLand(scene))
 await stage('搭建街坊与码头',43)
 city(scene);ticks.push(createMarket(scene))
 await stage('升起云上宫阙',64)
 ticks.push(createPalace(scene))
 for(let [x,y,z,r] of [[-2140,1360,-2860,239],[2090,1430,-3550,297],[-1360,1220,-1930,113]])temple(scene,x,y,z,r*.56,r<241?'tower':'hall',r)
 await stage('汇聚悬河与飞瀑',78)
 water=createWaters(scene,camera,rig,q);ticks.push(createLife(scene))
 ticks=ticks.filter(v=>typeof v==='function')
 await stage('调校镜头与反射',91)
 
 scene.traverse(o=>{if(!o.material)return;for(let m of [].concat(o.material))for(let s of ['map','bumpMap','normalMap','roughnessMap','aoMap'])if(m[s]&&!m[s].image)ready.add(m[s])})
 let start=performance.now();while([...ready].some(m=>!m.image)&&performance.now()-start<30000)await delay(50)
 await stage('载入间接光与天空遮挡',94)
 data.irradiance=await attachIndirect(scene,T)
 relief(scene);ticks.push(procession(scene));ageScene(scene,rig,T);terrain.groundSupports(scene);ticks.push(giveWind(scene))
 if([...ready].some(m=>!m.image)||data.errors.length)throw Error('Missing mapped assets')
 console.info('Scene ready '+W+'x'+H+' '+N+' subframes. GI '+JSON.stringify(data.irradiance).slice(0,350))
 return true
}
function halton(i,b){let r=0,f=1;while(i){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
function sampleView(t,j,sample,sampleShot){
 renderer.info.reset()
 const {ix,focus:subject,aperture}=closeView(t,camera,sampleShot)
  const h=camera.position.y
 camera.near=camera.userData.cutIndex===6?.172:h>280?.834:h>45?.55:.114
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
    // A 36 mm gate, aperture f/4.5. Same entrance pupil centre and focus target.
   const k=Math.tan(camera.fov*Math.PI/360),h0=k*camera.aspect
   const radius=(.036/(2.*h0))*.5/(aperture||4.5)
   const focus=subject||[875,12,158,330,430,1030][ix]
   const radial=Math.sqrt(((j*5)%N+.5)/N)*radius,angle=j*2.39996323+1.14
   const a=radial*Math.cos(angle),b=radial*Math.sin(angle)
   camera.translateX(a);camera.translateY(b)
   camera.projectionMatrix.elements[8]=(2*halton(j,2)-1)/canvas.width-a/(focus*h0)
   camera.projectionMatrix.elements[9]=(2*halton(j,3)-1)/canvas.height-b/(focus*k)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   camera.updateMatrixWorld()
 for(const tick of ticks)tick(t,camera)
 water.update(t,camera)
 rig.light(ix,false,false,1+Math.floor(sample*L/N))
 if(sample%(N/M)===0)water.updateRef(renderer)
 rig.render(t,ix,true,water.over,sample,sample===N-1)
 return ix
}
async function finishBatch(){
 if(aborted||gl.isContextLost())throw Error('Context lost')
 const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(!f)throw Error('No sync object')
 gl.flush()
 const start=performance.now()
 for(;;){
  const s=gl.clientWaitSync(f,0,0)
  if(s===gl.CONDITION_SATISFIED||s===gl.ALREADY_SIGNALED)break
  if(s===gl.WAIT_FAILED||aborted||performance.now()-start>125000)throw Error('GPU sync timeout')
  await delay(3)
 }
 gl.deleteSync(f)
 const error=gl.getError()
 if(error!==gl.NO_ERROR)throw Error('WebGL failure '+error)
}
let nf=0
async function renderFrame(frame){
 const start=performance.now()
 // More pupil samples for the shallow-focus shot, all in a single exposure.
 N=window.currentN=frame>=126&&frame<234?baseSamples*2:baseSamples
 let ix=0
 for(let i=0;i<N;i++){
  // Exposure is centred inside the frame. Stratified shutter, Halton pixel and lens locations.
  let f=frame+.5+((i+.5)/N-.5)*(frame>=126&&frame<234?.334:frame>=126?.416:.294)
  const t=sourceTime(f)
  ix=sampleView(t,i+1,i,f)
  if(i%8===7||i===N-1||(nf===0&&i===0))await finishBatch()
  if(nf===0&&[0,7,31,63,95,127].includes(i))console.info('Sampling '+frame+' #'+(i+1)+' '+((performance.now()-start)/1000).toFixed(2)+'s')
 }
 const draw=performance.now()
 renderer.readRenderTargetPixels(rig.master,0,0,O,P,fp)
 if(gl.getError()||aborted||(sent[0]>>>30)!==3)throw Error('10-bit read failure')
 let total=0,bright=0,dark=0
 for(let k=0;k<sent.length;k++){
   let g=(sent[k]>>>10)&1023
   total+=g
   if(g===1023)bright++
   if(!g)dark++
 }
 const mean=total/(O*P*1023)
 if(!(mean>.015&&mean<.999)||data.errors.length)throw Error('Exposure or texture check failed '+mean)
 const res=await fetch('/film/'+frame,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Film-Key':key},body:new Blob([sent.buffer],{type:'application/octet-stream'})})
 if(!res.ok || (await res.text())!=='ok')throw Error('Storage failed '+res.status)
 nf++
 return {f:frame,shot:camera.userData.cutIndex+1,N,ms:Math.round(performance.now()-start),draw:Math.round(draw-start),mean:+mean.toFixed(6),bright,dark,tri:renderer.info.render.triangles}
}
window.renderFrame=renderFrame
window.ready=setup().catch(e=>{window.failure=String(e.stack);console.error(e.stack);return false})
