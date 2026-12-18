import * as T from '../site/lib/three.module.js'
import {createLand} from '../site/js/land.js'
import {place,city} from '../site/js/capital.js'
import {temple,createPalace} from '../site/js/palace.js'
import {createMarket} from '../site/js/market.js'
import {createWaters} from '../site/js/waters.js'
import {createLife} from '../site/js/life.js'
import {daylight} from '../site/js/daylight.js'
import {pose} from '../site/js/route.js'
import {river,width} from '../site/js/world.js'
import fs from 'node:fs'
export function world(){
 T.TextureLoader.prototype.load=function(){return new T.Texture()}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(51,16/9,.145,27000)
 const t=[]
 place();t.push(createLand(scene))
 city(scene);t.push(createMarket(scene));t.push(createPalace(scene))
 for(let [x,y,z,r] of [[-2140,1360,-2860,239],[2090,1430,-3550,297],[-1360,1220,-1930,113]]) temple(scene,x,y,z,r*.56,r<241?'tower':'hall',r)
 const sun=new T.Vector3(...daylight.direction).normalize()
 const water=createWaters(scene,cam,{U:{sun:{value:sun},noises:{value:null}},raw:{texture:null}},2)
 t.push(createLife(scene))
 scene.updateMatrixWorld(true)
 return {scene,cam,t,water}
}
export function names(m){let l=[m.name],p=m.parent;while(p&&!p.isScene){if(p.name)l.unshift(p.name);p=p.parent}return l.join('/')}
export function audit(scene){
 const seen=new Set(),sum={},arr=[]
 let total=0,verts=0
 scene.traverseVisible(m=>{
  if(!m.isMesh)return
  let g=m.geometry,p=g.attributes.position,idx=g.index
  let mat=m.material.name||m.name.split(' / ').pop()
  let k=names(m)
  let bucket=(sum[mat]??=[0,0,0])
  if(!seen.has(p)||m.isInstancedMesh){
    let n=p.count*(m.count||1)
    seen.add(p);verts+=n;bucket[0]+=n
  }
  let faces=(idx?.count||p.count)*(m.count||1)/3
  bucket[1]+=faces;total+=faces;bucket[2]++
  arr.push([k,m.material.name,m.material.type,p.count,m.count||1,faces,m.matrixWorld.elements.slice(12,15).map(a=>+a.toFixed(3))])
 })
 console.log(total,verts,Object.keys(sum).length)
 console.log(Object.entries(sum).sort((a,b)=>b[1][1]-a[1][1]).slice(0,30))
 fs.writeFileSync('gi/list.json',JSON.stringify(arr))
}
if(process.argv[2]==='inspect')audit(world().scene)