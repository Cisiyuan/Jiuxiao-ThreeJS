import fs from 'node:fs'
import * as T from '../site/lib/three.module.js'
import {eligible,receiverId} from '../site/js/indirect.js'
import {world,names} from './world.mjs'
import {daylight} from '../site/js/daylight.js'
fs.writeFileSync('gi/daylight.json',JSON.stringify(daylight))
import {river,width} from '../site/js/world.js'
const {scene}=world()
const {min,max,abs,floor}=Math
scene.updateMatrixWorld(true)
const sources=new Map()
scene.traverseVisible(m=>{
 if(!m.isMesh)return
 const mat=m.material,k=names(m)
 if(mat.isShaderMaterial||mat.transparent||!m.geometry.attributes.normal||/翅翼|丹顶|白龙|行者|浑天|羽翼|飞鸟|鹤群/.test(k))return
 // Lamp shells can illuminate nearby rafters but need no irradiance record themselves.
 const id=receiverId(m)
 const list=sources.get(id)||[];list.push(m);sources.set(id,list)
})
const riverMesh=new T.PlaneGeometry(2,2,30,536)
for(let i=0;i<riverMesh.attributes.position.count;i++){
 const x=riverMesh.attributes.position.getX(i),z=riverMesh.attributes.position.getY(i)*1764+29
 riverMesh.attributes.position.setXYZ(i, river(z)+.5*width(z)*x,0,z)
}
riverMesh.computeVertexNormals()
const lake=new T.Mesh(riverMesh,new T.MeshStandardMaterial({color:0x345648}));lake.name='water';sources.set('lake',[lake])
const namesOut=['xyz','norm','colors','faces','instancepos'],bins={},summary=[]
for(let x of namesOut)bins[x]=fs.openSync('gi/'+x+'.bin','w')
let n0=0,n1=0,tot=0,quota=0
const v=new T.Vector3(),n=new T.Vector3(),cov=new T.Color(),M=new T.Matrix4(),M3=new T.Matrix3()
for (let [id,L] of sources){
 const m=L[0],g=m.geometry,p=g.attributes.position,h=g.attributes.normal,c=g.attributes.color
 const inst=m.isInstancedMesh, copies=m.count||1,verts=p.count*copies
 const mat=m.material,visible=eligible(m)&&id!=='lake'
 const name=names(m)
 const isLeaf=/阔叶|spray|巷柳|leaf/.test(name),isRock=/云岭|偏峰|蓬莱|斜岩|南崖/.test(name)
 const lit=mat.isMeshBasicMaterial||/fire|纱灯|坊巷 · 炊灯/.test(name)
 const gain=mat.metalness>.4?.29:isLeaf?.67:mat.map?.isTexture||/elm|hemp|bamboo|tile|旧榆|榉木|潮木|篾编|麻布|河埠砖|旧帆|wet|wall|slate/.test(name)?.742:1.
 // Alpha class indexes the radiance table in bake.py. Paper panels are
 // modelled independently of their backing, allowing jambs to occlude them.
 const emission=mat.name==='鲤灯'?255:mat.name==='纱灯'?254:
   /西埠旧铺/.test(name)&&/\/ paper$/.test(name)?253:mat.name==='楮纸'?251:lit?252:isLeaf?64:0
 const lookup=new Set()
 const sets=L.filter(o=>!lookup.has(o.geometry.index)&&lookup.add(o.geometry.index))
 const np=sets.reduce((s,q)=>s+(q.geometry.index?.count||q.geometry.attributes.position.count),0)
 const F=new Uint32Array(np*copies)
 const pos=new Float32Array(verts*3),nor=new Float32Array(verts*3),col=new Uint8Array(verts*4),ins=new Float32Array(inst?copies*4:0)
 if(inst&&!g.boundingBox)g.computeBoundingBox()
 const wm=m.matrixWorld
 const bw=inst?g.boundingBox:null
 let fi=0,begin=n0
 for(let j=0;j<copies;j++){
   cov.setScalar(1)
   if(inst){
     m.getMatrixAt(j,M);M.premultiply(wm)
     if(m.instanceColor)m.getColorAt(j,cov)
     bw.getCenter(v);v.y=bw.max.y;v.applyMatrix4(M)
     ins[j*4]=v.x;ins[j*4+1]=v.y+.14;ins[j*4+2]=v.z;ins[j*4+3]=Math.min(14,.13*M.getMaxScaleOnAxis())
   }
   else M.copy(wm)
   M3.getNormalMatrix(M)
   if(mat.color)cov.multiply(mat.color)
   cov.multiplyScalar(gain)
   for(let k=0;k<p.count;k++){
    v.fromBufferAttribute(p,k).applyMatrix4(M);n.fromBufferAttribute(h,k).applyNormalMatrix(M3)
    let a=j*p.count+k
    v.toArray(pos,3*a);n.toArray(nor,3*a)
    col[4*a]=min(255,floor((cov.r*(c?c.getX(k):1))**.5*255+.5))
    col[4*a+1]=min(255,floor((cov.g*(c?c.getY(k):1))**.5*255+.5))
    col[4*a+2]=min(255,floor((cov.b*(c?c.getZ(k):1))**.5*255+.5))
    col[4*a+3]=emission
   }
   for(const tile of sets){
    const a=tile.geometry.index?.array,N=a?.length||p.count
    for(let k=0;k<N;k+=3){
      // Retain the cutout area of distant branch clusters statistically in the acceleration structure.
      if(isLeaf&&((Math.imul(k+139*j+11,374761393)>>>0)%37)<7)continue
      F[fi++]=n0+(a?a[k]:k);F[fi++]=n0+(a?a[k+1]:k+1);F[fi++]=n0+(a?a[k+2]:k+2)
    }
   }
   n0+=p.count
 }
 const row={id,name,mat:mat.name,start:begin,size:verts,first:n1,nf:fi/3,inst:inst?copies:0,inst0:tot,N:visible?(inst?copies:verts):0,leaf:isLeaf,rock:isRock,double:mat.side===T.DoubleSide}
 summary.push(row);n1+=fi/3;tot+=row.inst;quota+=row.N
 for(let [x,b] of Object.entries({xyz:pos,norm:nor,colors:col,faces:F.subarray(0,fi),instancepos:ins})) if(b.length)fs.writeSync(bins[x],b)
}
for(let f of Object.values(bins))fs.closeSync(f)
fs.writeFileSync('gi/groups.json',JSON.stringify(summary))
console.log(JSON.stringify({sources:sources.size,vertices:n0,triangles:n1,instances:tot,receivers:quota}))

// Exact cross sections for the UV-space visibility bake. The bent chart is
// uniform in world Z, not in the non-uniform longitudinal vertices of the mesh.
const ws=new Float32Array(4096*2)
for(let j=0;j<4096;j++){
  const z=-1740+3544*(j+.5)/4096
  ws[j*2]=river(z);ws[j*2+1]=width(z)+1.28
}
fs.writeFileSync('gi/chart.f32',Buffer.from(ws.buffer))