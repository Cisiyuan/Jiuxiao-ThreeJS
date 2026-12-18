// Stable identity for a static receiver, independent of Three.js UUIDs and traversal.
// Terrain chunks share a position attribute. Their irradiance array is also shared.
export function receiverId(m){
 const g=m.geometry,p=g.attributes.position,mat=m.material;
 const mi=m.matrixWorld.elements
 let seed=0x811c9dc5
 function hash(x){seed=Math.imul((seed^Math.round(x*4096)),0x01000193)}
 for(let a of mi)hash(a)
 for(let i=0;i<13;i++){
    const k=Math.floor((p.count-1)*i/12)
    hash(p.getX(k));hash(p.getY(k));hash(p.getZ(k))
 }
 if(m.isInstancedMesh){
    const a=m.instanceMatrix.array
    for(let j=0;j<19;j++){
       let k=Math.floor((m.count-1)*j/18)*16
       hash(a[k+12]);hash(a[k+13]);hash(a[k+14]);hash(a[k+5])
    }
 }
 let str=m.name+'-'+mat.name;
 for(let i=0;i<str.length;i++)hash(str.charCodeAt(i)/4096)
 return (seed>>>0).toString(36)+'_'+p.count+'_'+(m.count||1)
}
export function eligible(m){
 if(!m.isMesh||!m.material||!m.geometry?.attributes.position||m.isSkinnedMesh)return false
 if(!m.material.isMeshStandardMaterial&&!m.material.isMeshLambertMaterial)return false
 const name=m.name
 if(['羽翼','丹顶','虬须','行者','行云 · 白龙','浮云'].includes(name))return false
 let p=m;while(p&&!p.isScene){
   if(/丹顶|白龙|行者|浑天|远舟|街屋轮廓|飞鸟|鹤群/.test(p.name))return false
   p=p.parent
 }
 if(m.material.name==='纱灯')return false
 return true
}


// Both the source distribution and the single-file viewer use the same byte stream.
async function readGzip(name){
 const url=window.__packed?.[name]||'./data/'+name
 const stream=(await fetch(url)).body.pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export async function loadDisplay(T){
 const bytes=await readGzip('agx.lut')
 if(bytes.byteLength!==65**3*8)throw Error('显示色彩数据长度不符')
 const table=new T.Data3DTexture(new Uint16Array(bytes),65,65,65)
 table.name='Display LUT · sRGB'
 table.type=T.HalfFloatType;table.format=T.RGBAFormat
 table.minFilter=table.magFilter=T.LinearFilter
 table.unpackAlignment=1;table.generateMipmaps=false;table.needsUpdate=true
 return table
}
export async function attachIndirect(scene,T){
 const target=await readGzip('diffuse.giz')
 const nb=new DataView(target).getUint32(0,true)
 const hdr=JSON.parse(new TextDecoder().decode(new Uint8Array(target,4,nb)))
 if(hdr.identity!=='GI36'||target.byteLength!==4+nb+4*hdr.count)throw Error('间接光数据格式不匹配')
 const block=new Uint8Array(target,4+nb)
 const done=new Map(),owners=new WeakMap(),skipped=[]
 let points=0,backfaces=0,meshes=0
 scene.updateMatrixWorld(true)
 scene.traverse(m=>{
    if(!eligible(m)||m.material.transparent)return
    const id=receiverId(m),src=hdr.table[id]
    if(!src){skipped.push([m.name,m.material.name,id]);return}
    const [base,count,sides]=src
    if(count!==(m.isInstancedMesh?m.count:m.geometry.attributes.position.count))throw Error('间接光网格尺寸不符')
    let g=m.geometry
    if(owners.has(g)&&owners.get(g)!==id){
      let local=new T.BufferGeometry()
      local.index=g.index;local.groups=g.groups;local.attributes={...g.attributes}
      local.boundingBox=g.boundingBox;local.boundingSphere=g.boundingSphere
      m.geometry=g=local
    }
    owners.set(g,id)
    let a=done.get(id)
    if(!a){
       const Attribute=m.isInstancedMesh?T.InstancedBufferAttribute:T.BufferAttribute
       const part=n=>new Attribute(block.subarray((base+n*count)*4,(base+(n+1)*count)*4),4,true)
       a=[part(0)];a.push(sides===2?part(1):a[0])
       done.set(id,a);points+=count
       if(sides===2)backfaces+=count
    }
    g.setAttribute('townE',a[0]);g.setAttribute('townEb',a[1]);meshes++
 })
 if(skipped.length)console.warn('unmapped',skipped.length,JSON.stringify(skipped.slice(0,10)))
 return {samples:hdr.samples,bounces:hdr.bounces,meshes,groups:done.size,total:Object.keys(hdr.table).length,points,backfaces,unmatched:skipped.length}
}
// Orthographic receiver charts in metres, independent of the cinema camera.
export async function loadContacts(T){
 const [a,b,c]=await Promise.all(['pierlight.vis','riverlight.vis','delta.vis'].map(readGzip))
 function map(name,buf,w,h,i=0){
   const count=w*h*4
   const t=new T.DataTexture(new Uint8Array(buf,i*count,count),w,h,T.RGBAFormat)
   t.name=name;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
   t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
   return {value:t}
 }
 return {delta:map('Channel visibility',c,768,4096),deckLum:map('Pier flux',a,384,4096),deckAO:map('Pier visibility',a,384,4096,1),wakeAO:map('Canal visibility',b,1536,3072)}
}
