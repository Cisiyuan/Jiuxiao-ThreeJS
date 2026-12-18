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
import {shots,reviewPos,cutAt,sourceTime} from './edit.js'
import {attachIndirect} from './indirect.js'
import {createLife} from './life.js'

const query=new URLSearchParams(location.search),test=query.has('test'),ui=id=>document.getElementById(id),canvas=ui('screen')
const V=(...a)=>new T.Vector3(...a),keys=new Set(),speed=V(),rot=new T.Euler(0,0,0,'YXZ')
const body=document.body
if(test)body.classList.add('clean')
if(window.__packed)T.DefaultLoadingManager.setURLModifier(url=>window.__packed[decodeURIComponent(url.split('/').pop())]||url)
const delay=(n=0)=>new Promise(r=>setTimeout(r,n))
const stage=async(s,p)=>{ui('status').textContent=s;ui('progress').style.width=p+'%';if(test)console.info(s,Math.round(performance.now()));await delay(16)}
let lastCut=-1,scene,camera,renderer,rig,water,ticks=[],t=Math.min(89.99,Math.max(0,Number(query.get('t')??19)||0)),free=false,play=query.has("play")&&!query.has("still"),ix=0,grab=null,lastAction=Date.now(),show=true,dirty=true,q=/^[012]$/.test(query.get('q'))?Number(query.get('q')):1,fps=0,walk=0,frameNo=0,booted=false,tide=0
const data={errors:[]}
T.DefaultLoadingManager.onError=s=>{data.errors.push(s.slice(0,90));console.error('texture',s.slice(0,90))}
function scale(){
 const limit=[1152,1600,2432][q],factor=test?1:Math.min(devicePixelRatio,limit/innerWidth,Math.max(.68,limit/1.75/innerHeight))
 let w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor)
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);let ms=q===2?4:q===1?2:0;if(ms!==rig.raw.samples){rig.raw.dispose();rig.raw.samples=ms}rig.resize(w,h)
 ui('quality').textContent=['流畅','高清','极清'][q];rig.U.layers.value=[18,36,56][q];dirty=true
}
let resolved=0
function halton(i,b){let r=0,f=1;while(i){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
function draw(frozen=false,sample=0){
 resolved=sample+1
 renderer.info.reset()
 const cut=cutAt(t)
  const f=t*36
  const subject=free?null:closeView(sourceTime(f),camera,f)
  if(!free){ix=subject.ix;if(lastCut!==cut)dirty=true;lastCut=cut}
  
 const h=camera.position.y
 camera.near=free?.11:cut===6?.172:h>280?.834:h>45?.55:.114
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const origin=camera.position.clone()
 if(sample>0){
   // A 36 mm gate, aperture f/4.5. Same entrance pupil centre and focus target.
   const k=Math.tan(camera.fov*Math.PI/360),h0=k*camera.aspect
   const radius=(.036/(2.*h0))*.5/(subject?.aperture||4.5)
   const focus=subject?.focus||[875,12,158,330,430,1030][ix]
   const radial=Math.sqrt(halton(sample,5))*radius,angle=halton(sample,7)*2*Math.PI
   const a=radial*Math.cos(angle),b=radial*Math.sin(angle)
   camera.translateX(a);camera.translateY(b)
   camera.projectionMatrix.elements[8]=(2*halton(sample,2)-1)/canvas.width-a/(focus*h0)
   camera.projectionMatrix.elements[9]=(2*halton(sample,3)-1)/canvas.height-b/(focus*k)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   camera.updateMatrixWorld()
 }
 let now=sourceTime(f)+tide
 camera.userData.flightTime=t+tide
 for(const tick of ticks)tick(now,camera)
 water.update(now,camera);rig.light(ix,free,dirty,sample)
 rig.U.dissolve.value=0
 if(!sample)water.updateRef(renderer)
 rig.U.layers.value=sample>0?[47,112,144][q]:[28,48,74][q]
 rig.render(now,ix,dirty||frozen,water.over,sample)
 if(sample){camera.position.copy(origin);camera.updateProjectionMatrix();camera.updateMatrixWorld()}

 dirty=false
}
let repeating=-1
function toggleRepeat(){
 repeating=repeating>=0?-1:cutAt(t)
 ui('reprise').setAttribute('aria-pressed',String(repeating>=0))
 if(repeating>=0)jump(shots[repeating][2]+.00001)
}
function jump(v,stop=false){
 if(repeating>=0 && cutAt(v)!==repeating){repeating=-1;ui('reprise').setAttribute('aria-pressed','false')}
 t=T.MathUtils.clamp(v,0,89.99);tide=0;lastCut=-1;free=false;dirty=true;play=!stop;speed.set(0,0,0);sync()
}
function activate(state){
 if(state===free)return
 free=state;lastCut=-1;dirty=true;speed.set(0,0,0)
 if(free){rot.setFromQuaternion(camera.quaternion,'YXZ');rot.z=0;play=false}
 else play=true
 sync()
}
function advance(dt){
 if(play&&!free){t+=dt;if(repeating>=0&&t>=shots[repeating][3]){
    const [, ,lo,hi]=shots[repeating];t=lo+(t-hi)%(hi-lo);tide=0;dirty=true;lastCut=-1
  }if(t>=90){t-=90;tide=0}}
 else if(free){
  tide+=dt
  const dir=V(+(keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft')), +keys.has('KeyE')-keys.has('KeyQ'),+(keys.has('KeyS')||keys.has('ArrowDown'))-(keys.has('KeyW')||keys.has('ArrowUp')))
  camera.quaternion.setFromEuler(rot)
  const rate=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.7:1)*T.MathUtils.clamp(4.4+.19*Math.max(0,camera.position.y-4),4,121)
  dir.normalize().applyQuaternion(camera.quaternion).multiplyScalar(rate)
  speed.lerp(dir,1-Math.exp(-8*dt))
  camera.position.addScaledVector(speed,dt);walk+=dt*speed.length()
  const pos=camera.position;pos.x=T.MathUtils.clamp(pos.x,-6600,6600);pos.z=T.MathUtils.clamp(pos.z,-7200,4700)
  pos.y=Math.max(terrain.ground(pos.x,pos.z)+1.64,pos.z>1800?-380:1.14,Math.min(4900,pos.y))
 }
}
const pad=i=>('0'+i).slice(-2)
const scenes=[5,6,14],viewKeys=["KeyZ","KeyX","KeyC"]
let lastUI=''
function sync(){
 const i=cutAt(t)
 ui('clock').innerHTML=pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+(!play&&!free?(t%1).toFixed(2).slice(1):'')+'<span>　/　01:30</span>'
 ui('scrub').value=t;ui('scrub').style.setProperty('--at',t/90*100+'%')
 let key=''+i+free+play
 if(key===lastUI)return
 lastUI=key
 for(const b of ui('views').children)b.setAttribute('aria-pressed',String(!free&&scenes[Number(b.dataset.key)]===i))
 ui('place').textContent=free?'自在游':shots[i][0];ui('sceneNo').textContent=pad(i+1)+'　/　'+shots[i][1]
 ;[...ui('chapters').children].forEach((b,k)=>{
   b.classList.toggle('on',k===i&&!free)
   if(k===i&&!free){
     b.setAttribute('aria-current','step')
     const nav=b.parentElement,rect=b.getBoundingClientRect(),box=nav.getBoundingClientRect()
     if(rect.left<box.left||rect.right>box.right)nav.scrollLeft+=rect.left-box.left-(box.width-rect.width)/2
   }else b.removeAttribute('aria-current')
 })
 ui('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(play?'M5 3h5v18H5zM14 3h5v18h-5z':'M5 3v18l16-9Z')+'"/></svg>'
 ui('free').classList.toggle('on',free);ui('free').lastChild.textContent=free?'回到漫游':'自由飞行'
}

function cue(n,review){jump(review?reviewPos[n]:shots[n][2]+.05,!!review)}
function bind(){
 shots.forEach(([label,,st],i)=>{let b=document.createElement('button');b.innerHTML='<small>'+pad(i+1)+'</small>'+label;b.title='Shift + 单击定位到镜头中点';b.onclick=e=>cue(i,e.shiftKey);ui('chapters').append(b)})
 ui('chapters').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();ui('chapters').scrollLeft+=e.deltaY}},{passive:false})
 for(const b of ui('views').children)b.onclick=()=>cue(scenes[Number(b.dataset.key)],true)
 ui('scrub').oninput=e=>jump(+e.target.value,true)
 ui('reprise').onclick=toggleRepeat
 ui('free').onclick=()=>activate(!free)
 ui('quality').onclick=()=>{q=(q+1)%3;scale()}
 ui('help').onclick=()=>{ui('guide').hidden=!ui('guide').hidden}
 ui('play').onclick=()=>{if(free)activate(false);else{play=!play;dirty=true}sync()}
 ui('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 function reveal(){lastAction=Date.now();if(show)body.classList.remove('hidden')}
 canvas.onpointerdown=e=>{reveal();canvas.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY]}
 canvas.onpointerup=canvas.onpointercancel=()=>grab=null
 window.onpointermove=e=>{reveal();if(!grab)return;let dx=e.clientX-grab[0],dy=e.clientY-grab[1];if(!free&&Math.hypot(dx,dy)<2)return;activate(true);rot.y-=dx*.0028;rot.x=T.MathUtils.clamp(rot.x-dy*.0028,-1.49,1.49);grab=[e.clientX,e.clientY]}
 canvas.onwheel=e=>{e.preventDefault();activate(true);speed.addScaledVector(camera.getWorldDirection(V()),-Math.sign(e.deltaY)*Math.max(8,camera.position.y*.45))}
 window.onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;reveal()
  let c=e.code
  if(e.target===ui('scrub')&&/^Arrow/.test(c))return
  if(c==='Home'){e.preventDefault();jump(0);return}
  const sceneIndex=viewKeys.indexOf(c)
  if(sceneIndex!==-1){cue(scenes[sceneIndex],true);return}
  if(c==='Space'||c.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  keys.add(c)
  if(/^Key[WASDEQ]$|^Arrow/.test(c))activate(true)
  if(c==='KeyR')toggleRepeat()
   if(c==='KeyF')activate(!free)
  if(c==='Escape'){ui('guide').hidden=true;if(free)activate(false);show=true;reveal()}
  if(c==='Space')ui('play').click()
  if(c==='KeyH'){show=!show;ui('guide').hidden=true;body.classList.toggle('hidden',!show)}
  if(c==='KeyP'){if(dirty||!resolved)draw(true,0);else rig.present();let a=document.createElement('a');a.download='九霄云阙-'+t.toFixed(2)+'.png';a.href=canvas.toDataURL();a.click()}
  if(c==='BracketLeft'||c==='BracketRight'){const i=cutAt(t),dir=c==='BracketLeft'?-1:1;cue((i+dir+shots.length)%shots.length,e.shiftKey)}
  if(/^Digit[1-9]$/.test(c))cue(Number(c.at(-1))-1,e.shiftKey)
 }
 window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear()
 window.onresize=scale;sync()
}
let then=0,average=0
function loop(ms){
 const dt=Math.max(.0001,(ms-then)*.001);then=ms
 if(!play&&!free&&!dirty){
   const max=[4,12,24][q]*(cutAt(t)===1?2:1)
   if(resolved<max){
      draw(true,resolved)
      ui('perf').textContent=resolved+' / '+max+' 次采样   ·   '+canvas.width+' × '+canvas.height+'   ·   sRGB'
   }
   requestAnimationFrame(loop);return
 }
 if(dt<1)advance(Math.min(dt,.22))
 draw();frameNo++;average+=dt
 if(frameNo>8||average>.85){fps=Math.round(frameNo/average);frameNo=0;average=0;ui('perf').textContent=fps+' fps   ·   '+canvas.width+' × '+canvas.height+'   ·   sRGB / GI'}
 if(!body.classList.contains('hidden'))sync()
 if(Date.now()-lastAction>4700&&ui('guide').hidden&&!document.querySelector('button:hover')&&play)body.classList.add('hidden')
 requestAnimationFrame(loop)
}
async function begin(){
 await stage('校准晨光与云层',7)
 renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:test,powerPreference:'high-performance'})
 if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('需要支持浮点 HDR 的 WebGL 2 环境，请在浏览器里打开硬件加速。')
 renderer.info.autoReset=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 camera=new T.PerspectiveCamera(51,1,.5,27000)
 scene=new T.Scene()
 rig=await opticsRig(renderer,scene,camera,q);scale()
 const ready=new Set()
 await stage('勾勒云岭与青崖',23)
 place()
 if(terrain.createLand)ticks.push(terrain.createLand(scene))
 await stage('搭建街坊与码头',43)
 city(scene);ticks.push(createMarket(scene))
 await stage('升起云上宫阙',64)
 ticks.push(createPalace(scene))
 for(let [x,y,z,r] of [[-2140,1360,-2860,239],[2090,1430,-3550,297],[-1360,1220,-1930,113]])temple(scene,x,y,z,r*.56,r<241?'tower':'hall',r)
 await stage('点亮银心与飞舟',78)
 water=createWaters(scene,camera,rig,q);ticks.push(createLife(scene))
 ticks=ticks.filter(v=>typeof v==='function')
 await stage('调校镜头与反射',91)
 
 scene.traverse(o=>{if(!o.material)return;for(let m of [].concat(o.material))for(let s of ['map','bumpMap','normalMap','roughnessMap','aoMap'])if(m[s]&&!m[s].image)ready.add(m[s])})
 let start=performance.now();while([...ready].some(m=>!m.image)&&performance.now()-start<30000)await delay(50)
 await stage('载入间接光与天空遮挡',94)
 data.irradiance=await attachIndirect(scene,T)
 relief(scene);ticks.push(procession(scene));ageScene(scene,rig,T);terrain.groundSupports(scene);ticks.push(giveWind(scene))
 bind()
 window.stats=()=>({...data,at:t,edit:cutAt(t)+1,angle:camera.fov,pose:camera.position.toArray().map(a=>+a.toFixed(2)),travel:+walk.toFixed(2),free,fps,resolved,draws:renderer.info.render.calls,tris:renderer.info.render.triangles})
 if(!test||query.has('live')){draw(true);lastAction=Date.now();then=performance.now();requestAnimationFrame(loop)}
 window.setTime=at=>{jump(at,true);draw(true);return t}
 window.frame=async(at,samples=16)=>{const st=performance.now();window.setTime(at);for(let i=1;i<samples;i++){draw(true,i);if(i%4===0)await delay(2)}let a=canvas.toDataURL();console.log('ms',Math.round(performance.now()-st));return a}
 window.world={scene,rig,renderer,camera,water,redraw:draw,advance,jump,keys,activate}
 ui('progress').style.width='100%';body.classList.add('ready');booted=true
}
begin().catch(e=>{console.error(e.stack);ui('status').textContent='场景加载失败　'+e.message;window.sceneFailed=e.message})
