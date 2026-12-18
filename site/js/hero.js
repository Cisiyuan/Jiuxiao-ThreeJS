import * as T from 'three'
import {river} from './world.js'
import {Ornament} from './palace.js'
import {detailCastings} from './rite.js'

const swing=`
if(mobileFish>.5){
   vec3 eyelet=vec3(-66.72169,6.2441,13.84209);
   float pitch=.038*sin(fishTime*1.436+1.77)+.012*sin(fishTime*2.412);
   float yaw=.097*sin(.934*fishTime+.322)+.029*cos(1.83*fishTime);
   float flutter=.035*cos(fishTime*1.36);
   vec3 d=transformed-eyelet;
   d.xy=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*d.xy;
   d.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*d.xz;
   d.zy=mat2(cos(flutter),sin(flutter),-sin(flutter),cos(flutter))*d.zy;
   d.z+=.048*sin(2.19*fishTime+4.82*d.y-2.28*d.x)*smoothstep(.58,1.05,-d.x);
   d.x+=.061*sin(1.67*fishTime+4.1*d.y+3.07*d.x)*smoothstep(.94,1.467,-d.y);
   transformed=eyelet+d;
}
#include <project_vertex>`

// Bend the shelf and the talus together, with a single continuous
// displacement in world space. Keep the baked sky visibility at each receiver.
// A rock may be partitioned for frustum culling. Tiles share vertex
// buffers but have disjoint index ranges. Accumulate across all siblings
// *before* normalizing, never clear a shared buffer for a single tile.
export function weldRockNormals(scene,P){
  const tiles=[]
  scene.traverse(o=>{if(o.geometry?.attributes?.position===P)tiles.push(o.geometry)})
  const g=tiles[0]
  if(!g)return
  const normals=g.attributes.normal,V=P.array,A=new Float32Array(P.count*3)
  let touched=0
  for(const t of tiles){
    const I=t.index.array
    for(let j=0;j<I.length;j+=3){
      const a=I[j]*3,b=I[j+1]*3,c=I[j+2]*3
      const x=V[b]-V[a],y=V[b+1]-V[a+1],z=V[b+2]-V[a+2]
      const u=V[c]-V[a],v=V[c+1]-V[a+1],w=V[c+2]-V[a+2]
      const i=y*w-z*v,l=z*u-x*w,k=x*v-y*u
      A[a]+=i; A[a+1]+=l; A[a+2]+=k
      A[b]+=i; A[b+1]+=l; A[b+2]+=k
      A[c]+=i; A[c+1]+=l; A[c+2]+=k
    }
    // Maintain tight per-tile bounds without deriving them from the
    // aggregate position array or disabling frustum culling.
    const box=t.boundingBox=new T.Box3(),tmp=new T.Vector3()
    for(let j=0;j<I.length;j++)box.expandByPoint(tmp.fromBufferAttribute(P,I[j]))
    t.boundingSphere=box.getBoundingSphere(new T.Sphere())
    t.setAttribute('normal',normals)
  }
  for(let j=0;j<P.count;j++){
    const a=3*j,x=A[a],y=A[a+1],z=A[a+2],l=Math.sqrt(x*x+y*y+z*z)
    if(l>1e-10){normals.setXYZ(j,x/l,y/l,z/l);touched++}
    else if(!(normals.getX(j)**2+normals.getY(j)**2+normals.getZ(j)**2>.1))normals.setXYZ(j,0,1,0)
  }
  normals.needsUpdate=true
  return {tiles:tiles.length,touched,total:P.count}
}
function strata(scene){
 const {hypot,sin,cos,abs,max,min,exp}=Math
 const cut=x=>(x=max(0,min(1,x)),x*x*(3-2*x))
 for(let name of ['蓬莱 · 仙阙之下','偏峰 · 三座灵境','斜岩 · 风化碎裂带']){
   const r=scene.getObjectByName(name)
   if(!r)continue
   const G=r.geometry,p=G.attributes.position,tint=G.attributes.color
   const surface=name==='偏峰 · 三座灵境'?2:name==='蓬莱 · 仙阙之下'?1:0
   if(!surface&&(!p.sourceZone||p.sourceZone.length!==p.count))throw Error('Missing rock membership')
   for(let j=0;j<p.count;j++){
     const island=surface||p.sourceZone[j]
     if(!island)continue
     const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
     let radius=0,X=0,Y=0,Z=0
     if(island===2){
       let best=Infinity
       for(let [a,b,c,u]of offsets){
         const r2=(x-a)*(x-a)+(z-c)*(z-c)
         if(r2<best){best=r2;X=a;Y=b;Z=c;radius=u}
       }
     }
     const d=radius?radius*.0068:1
     const s=radius?(x-X)/radius:x*.0025,v=radius?(z-Z)/radius:(z+3200)*.0042
     const arch=cos(s*3.472+.68*sin(2.721*v)+v*.292)+.438*sin(v*3.55+.34*s)+.16*sin(s*9.7-v*5.8)
     const base=radius?Y-radius*(.522+.227*arch):1259.-57.3*arch-63.*cos(.739*s-v*1.11)
     let floor=(y-base)/d,w=cut((17.-floor)/146.)
     const lamina=sin((y+.127*x-.159*z+9*sin(.017*x))/d*.257)
     const chipped=sin(s*51.3-v*34.8+lamina*.536)*cos(22.7*v-32.4*s)
     const toe=cos(.0219*x+.031*z+4.1*sin(.007*x))
     let undercut=y+d*(.3981*(hypot(24.7,floor)-floor)+w*(9.12*toe+1.14*lamina+4.331*chipped))
     // The actual water source and the flat garden rim remain anchored.
     const k=radius?cut((Y-y)/(.276*radius)):cut((1517-y)/158.)
     if(!k)continue
     let l=(.29*lamina+.328*toe+.228*chipped)*k*d
     p.setXYZ(j,x+3.478*l,y+(undercut-y)*k,z+5.75*l)
     const luma=1+k*(.117*lamina+.133*toe+.061*chipped-.122*w)
     tint.setXYZ(j,tint.getX(j)*luma,tint.getY(j)*luma,tint.getZ(j)*luma)
   }
   p.needsUpdate=true;tint.needsUpdate=true
   r.userData.strata=weldRockNormals(scene,p)
 }
}
const offsets=[[-2140,1360,-2860,239],[2090,1430,-3550,297],[-1360,1220,-1930,113]]
export function relief(scene){
  strata(scene)
  const x=river(-1350)
  detailCastings(scene,Ornament,x)
  // Weld lighting normals on the old segmented cast rings without merging
  // sharp vertical seams or changing any of the baked receiver indices.
  const old=scene.getObjectByName('云桥 · 鸣霄钟')
  old.traverse(o=>{
    if(!o.isMesh || !o.name.endsWith('/ gold'))return
    const g=o.geometry,A=g.attributes, P=A.position,n=A.normal,c=A.color,bins=new Map()
    for(let j=0;j<P.count;j++) {
      const px=P.getX(j),y=P.getY(j),z=P.getZ(j)
      if(y>390 || y<345 || Math.abs(px-x)>14.2 || Math.abs(z+1345.1)>14.2)continue
      const key=Math.round(px*416)+'_'+Math.round(y*416)+'_'+Math.round(z*416)
      let v=bins.get(key);if(!v)bins.set(key,v=[])
      v.push([j,new T.Vector3().fromBufferAttribute(n,j)])
    }
    for(const row of bins.values())if(row.length>1)for(const [i,v] of row){
      const sum=v.clone()
      for(const [j,w] of row)if(j!==i&&v.dot(w)>.715)sum.add(w)
      sum.normalize();n.setXYZ(i,sum.x,sum.y,sum.z)
    }
    n.needsUpdate=true
  })
  // Narrow patch of sky bounce coming from the open end of the arch. 
  const edge=new T.PointLight(0xffdaab,2180,52.,2)
  edge.name='山口折光';edge.position.set(x-30,381,-1329.4);scene.add(edge)
}
export function giveWind(scene){
  const time={value:0}
  const patch=s=>{
    s.uniforms.fishTime=time
    s.vertexShader='attribute float mobileFish;uniform float fishTime;\n'+s.vertexShader.replace('#include <project_vertex>',swing)
  }
  let count=0
  scene.traverse(o=>{
    if(o.userData.bracket) {
      const [start,end]=o.userData.bracket
      const g=o.geometry,p=g.attributes.position
      for(let j=start;j<end;j++) {
        let x=p.getX(j),y=p.getY(j)
        let side=1-T.MathUtils.smoothstep(x,-67.55,-66.69)
        let brace=T.MathUtils.smoothstep(y,5.547,6.213)*T.MathUtils.smoothstep(x,-67.66,-67.17)
        x-=.506*side+.362*brace*(1.-T.MathUtils.smoothstep(x,-66.872,-66.73))
        p.setX(j,x)
      }
      p.needsUpdate=true;g.computeBoundingSphere()
    }
    if(!o.userData.carp)return
    const [a,b]=o.userData.carp
    const geom=o.geometry,attr=new Uint8Array(geom.attributes.position.count)
    if(o.name.endsWith('/ sail')){
      const P=geom.attributes.position
      for(let j=a;j<b;j++) {
        const local=(j-a)%85,u=local%5/4,v=Math.floor(local/5)/16
        const k=Math.floor((j-a)/85),theta=.77+.681*Math.sin(7.17*v+2.56*k)
        const span=(u-.5)*.065*(1.-.21*v)
        const dx=Math.sin(theta)*span-.051*(u-.5)*.268
        const dz=Math.cos(theta)*span-.051*(u-.5)*.963
        P.setXYZ(j,P.getX(j)+dx,P.getY(j)+.007*Math.sin(v*32.8+k)*u,P.getZ(j)+dz)
      }
      P.needsUpdate=true;geom.computeVertexNormals()
    }
    attr.fill(1,a,b);geom.setAttribute('mobileFish',new T.BufferAttribute(attr,1))
    const m=o.material,n=m.clone(),key=m.customProgramCacheKey()
    n.defaultAttributeValues=m.defaultAttributeValues
    n.customProgramCacheKey=()=>key+'-dynamic-carp'
    n.onBeforeCompile=(s,r)=>{m.onBeforeCompile(s,r);patch(s)}
    o.material=n
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    depth.customProgramCacheKey=()=>key+'-mobile-shadow';depth.onBeforeCompile=patch
    o.customDepthMaterial=depth
    count++
  })
  if(count<4)throw Error('No lantern attachments: '+count)
  return t=>time.value=t
}
