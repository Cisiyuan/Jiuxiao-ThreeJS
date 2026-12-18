import {registerHooks} from 'node:module'
import * as T from './site/lib/three.module.js'
import assert from 'node:assert/strict'
import {sourceTime} from './site/js/edit.js'
registerHooks({resolve(id,ctx,next){
 if(id==='three')return {url:new URL('./site/lib/three.module.js',import.meta.url).href,shortCircuit:true}
 return next(id,ctx)
}})
const {closeView}=await import('./site/js/close.js')
const cam=new T.PerspectiveCamera(51,16/9,.5,27000)
const {whiteDragon}=await import('./site/js/dragon.js')
const {herons}=await import('./site/js/cranes.js')
const {trace}=await import('./site/js/pilots.js')
const {whale}=await import('./site/js/leviathan.js')

function inspect(root){
 let triangles=0,vertices=0,meshes=0
 const bones=new Set()
 root.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,p=g.attributes.position
   for(let [key,v]of Object.entries(g.attributes)){
     assert.ok(v.array.every(Number.isFinite),o.name+' '+key)
     assert.equal(v.count,p.count)
   }
   if(o.isSkinnedMesh){
     for(let b of o.skeleton.bones)bones.add(b)
     const a=g.attributes.skinWeight
     for(let i=0;i<a.count;i++)assert.ok(Math.abs(a.getX(i)+a.getY(i)+a.getZ(i)+a.getW(i)-1)<.001,o.name)
     assert.ok(g.attributes.skinIndex.array.every(i=>i<o.skeleton.bones.length))
   }
   if(g.index)assert.ok(g.index.array.every(i=>i<p.count))
   triangles+=(g.index?.count??p.count)/3
   vertices+=p.count
   meshes++
 })
 assert.ok(triangles>0&&Number.isInteger(triangles))
 console.log(root.name,{triangles,vertices,meshes,bones:bones.size})
 return {triangles,bones:bones.size}
}
function finite(root){
 root.updateMatrixWorld(true)
 root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
}
{
 const scene=new T.Scene(),walk=whiteDragon(scene)
 const root=scene.getObjectByName('行云 · 白龙')
 const info=inspect(root)
 assert.equal(info.bones,151)
 for(let i=612;i<756;i++){
   const f=i+.5
   closeView(sourceTime(f),cam,f)
   walk(sourceTime(f),f/36,cam.position)
   finite(root)
   for(let j=1;j<151;j++)assert.ok(Math.abs(root.children[j].position.distanceTo(root.children[j-1].position)-6)<.0001)
 }
}
{
 const scene=new T.Scene(),ticks=[],flock=herons(scene,ticks)
 assert.equal(flock.children.length,6)
 const hero=flock.children[0]
 inspect(hero)
 const bounds=new T.Box2(),point=new T.Vector3(),p2=new T.Vector2()
 for(let i=756;i<882;i++){
   const f=i+.5,t=f/36,[x,y,z,h]=trace('B',t)
   flock.position.set(x,y,z)
   flock.rotation.y=h
   closeView(sourceTime(f),cam,f)
   for(let fn of ticks)fn(t,cam)
   finite(flock)
   hero.traverse(o=>{
     if(!o.isMesh)return
     const p=o.geometry.attributes.position
     for(let j=0;j<p.count;j+=61){
       point.fromBufferAttribute(p,j)
       if(o.isSkinnedMesh)o.applyBoneTransform(j,point)
       point.applyMatrix4(o.matrixWorld).project(cam)
       assert.ok(Number.isFinite(point.x+point.y+point.z))
       bounds.expandByPoint(p2.set((1+point.x)*1280,(1-point.y)*720))
     }
   })
 }
 console.log('Lead crane projected bounds (sampled, pixels)',bounds.min.toArray(),bounds.max.toArray())
}
{
 const scene=new T.Scene(),ticks=[],animal=whale(scene,ticks)
 inspect(animal)
 for(let i=1746;i<2070;i++){
   closeView(sourceTime(i+.5),cam,i+.5)
   for(const fn of ticks)fn((i+.5)/36,cam)
   finite(animal)
 }
}
console.log('Verified all three creatures')
