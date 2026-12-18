import {registerHooks} from 'node:module'
import * as T from './site/lib/three.module.js'
registerHooks({resolve(specifier,ctx,next){
  if(specifier==='three')return {url:new URL('./site/lib/three.module.js',import.meta.url).href,shortCircuit:true}
  return next(specifier,ctx)
}})
const {closeView}=await import('./site/js/close.js')
import {sourceTime,cutAt,shots} from './site/js/edit.js'
import assert from 'node:assert/strict'
const cam=new T.PerspectiveCamera(51,16/9,.5,27000)
const motion=shots.map(([name,scale,from,to])=>({name,scale,from,to,frames:0,linear:0,angular:0,fov:[180,0]}))
let prev=null
for(let i=0;i<3240;i++) {
 const f=i+.5,t=f/36,k=cutAt(t),r=motion[k]
 assert(Number.isFinite(sourceTime(f)) && sourceTime(f)>=0)
 if(i && prev?.k===k) assert(sourceTime(f)>sourceTime(f-1))
 const a=closeView(sourceTime(f),cam,f)
 assert.equal(a.ix,[0,1,1,1,1,5,2,2,2,3,3,3,3,3,3,3,4,4,4,4,4,4][k])
 if(a.focus!=null)assert(a.focus>0 && Number.isFinite(a.focus))
 assert.equal(cam.userData.cutIndex,k)
 assert(Math.abs(cam.userData.flightTime-t)<1e-6)
 assert(cam.position.toArray().every(Number.isFinite))
 assert(cam.quaternion.toArray().every(Number.isFinite))
 if(prev&&prev.k===k) {
   const distance=prev.p.distanceTo(cam.position), angle=prev.q.angleTo(cam.quaternion)*180/Math.PI
   assert(distance>1.e-7)
   assert(angle<2)
   r.linear=Math.max(r.linear,distance)
   r.angular=Math.max(r.angular,angle)
 }
 r.fov=[Math.min(r.fov[0],cam.fov),Math.max(r.fov[1],cam.fov)]
 r.frames++
 prev={k,p:cam.position.clone(),q:cam.quaternion.clone()}
}
for(let m of motion) {
  assert.equal((m.to-m.from)*36,m.frames)
  for(let k of ['linear','angular'])m[k]=+m[k].toFixed(5)
  m.fov=m.fov.map(a=>+a.toFixed(2))
}
console.table(motion)
