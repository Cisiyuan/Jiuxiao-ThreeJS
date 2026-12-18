// Metric, articulated wildlife. Surfaces and displacement are attached to rest coordinates.
import * as T from 'three'
export {T}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=c=>c?.isColor?c.clone():new T.Color(c)
export const {sin,cos,PI,abs,pow,exp,min,max,sqrt,atan2,hypot,floor}=Math,TAU=PI*2
export const sat=x=>min(1,max(0,x)),S=(a,b,x)=>(x=sat((x-a)/(b-a)),x*x*(3-2*x)), bell=(x,c,r)=>exp(-(((x-c)/r)**2))
export const cm=(a,b,t)=>C(a).lerp(C(b),sat(t)), tone=(c,t)=>C(c).multiplyScalar(t)
export const proj=(a,T)=>a.clone().addScaledVector(T,-a.dot(T)).normalize()
export function group(o,n){const g=new T.Group();o.add(g);g.name=n;return g}
export function curve(p,style='centripetal'){return new T.CatmullRomCurve3(p.map(a=>a.isVector3?a:V(...a)),false,style,.47)}
// Non-uniform smooth interpolator. Knots may be placed very densely at the tip.
export function sections(knots){
 const last=knots.length-1
 return x=>{
  let i=1
  while(i<last&&knots[i][0]<x)i++
  const a=knots[max(0,i-2)],b=knots[i-1],c=knots[i],d=knots[min(i+1,last)],l=c[0]-b[0],k=sat((x-b[0])/l)
  const r=[]
  for(let j=1;j<b.length;j++){
   let s=(c[j]-a[j])*l/(c[0]-a[0]),t=(d[j]-b[j])*l/(d[0]-b[0])
   r.push(b[j]+k*(s+k*(3*(c[j]-b[j])-2*s-t+k*(2*(b[j]-c[j])+s+t))))
  }
  return r
 }
}
export class Weave{
 constructor(){
   this.p=[];this.c=[];this.i=[];this.d=[]
 }
 pt(p,c,d=0,f=0){
   let j=this.p.length/3;this.p.push(p.x,p.y,p.z)
   if(!c?.isColor)c=C(c)
   this.c.push(c.r,c.g,c.b);this.d.push(d,f)
   return j
 }
 sheet(n,m,fun,wrap=false,flip=false){
   const start=this.p.length/3,cols=wrap?m:m+1
   for(let a=0;a<=n;a++)for(let b=0;b<cols;b++){
     let val=fun(a/n,b/m,a,b)
     this.pt(val[0],val[1],val[2],val[3])
   }
   for(let a=0;a<n;a++)for(let b=0;b<m;b++){
     let j=start+a*cols+b,k=b===cols-1?j-b:j+1
     if(flip)this.i.push(j,j+cols,k+cols,j,k+cols,k)
     else this.i.push(j,k,k+cols,j,k+cols,j+cols)
   }
 }
 // A twist-free, optionally fluted section swept along a cubic spline.
 strand(sp,r,paint,n=18,m=8,opt={}){
   const path=Array.isArray(sp)?curve(sp):sp
   let H,W,t,origin,rad
   this.sheet(n,m,(u,v,i,j)=>{
      const a=TAU*v
      if(!j){
       t=path.getTangent(u)
       H=proj(H||opt.up||V(0,1,0),t)
       if(H.lengthSq()<.01)H=proj(abs(t.z)<.9?V(0,0,1):V(1),t)
       W=V().crossVectors(t,H).normalize()
       origin=path.getPoint(u)
       rad=typeof r==='function'?r(u):r
      }
      const delta=opt.profile?opt.profile(u,a):1
      let p=origin.clone().addScaledVector(H,max(.000001,rad)*cos(a)*delta*(opt.high||1)).addScaledVector(W,max(.000001,rad)*sin(a)*delta*(opt.wide||1))
      let c=typeof paint==='function'?paint(u,a,p):paint
      return [p,c,u,v]
   },true)
 }
 form(){
   let geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(this.d,2))
   geo.setIndex(this.i)
   geo.computeVertexNormals();geo.computeBoundingSphere()
   this.p=[];this.c=[];this.i=[];this.d=[]
   return geo
 }
 mesh(g,name,mat){
   let o=new T.Mesh(this.form(),mat)
   o.name=name;o.castShadow=o.receiveShadow=true;g.add(o)
   return o
 }
}
// Dual influence per vertex. Rest translations are supplied explicitly in model space.
export function weights(geo,rule){
 const p=geo.attributes.position,I=new Uint16Array(p.count*4),A=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
    let [j,k,f]=rule(p.getX(i),p.getY(i),p.getZ(i),i)
    I[4*i]=j;I[4*i+1]=k;A[4*i]=1-f;A[4*i+1]=f
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(A,4))
 return geo
}
export function skin(g,name,geo,m,sk){
 const mesh=new T.SkinnedMesh(geo,m)
 mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.bind(sk,new T.Matrix4());g.add(mesh)
 return mesh
}
export function physical(name,roughness,metalness=0){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness,metalness})
 m.name=name
 m.userData.wild=true
 return m
}

// The coordinates are captured before any bone or wind transform, so fine marks follow the skin.
export function finish(m,kind,{vertex='',declarations='',colour='',normal='',light='',uniforms={}}={}){
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    const vary='varying vec3 naturalP;varying vec2 markUV;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      naturalP=position;markUV=uv;
      ${vertex}
    `)
    s.fragmentShader=vary+declarations+'\n'+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>\n${colour}\n`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${normal}\n`)
       .replace('#include <aomap_fragment>',`#include <aomap_fragment>\n${light}\n`)
 }
 return m
}
export const pebble=`
 vec2 hatchHash(vec2 p){
   vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
   k+=dot(k,k.yzx+33.33);return fract((k.xx+k.yz)*k.zy);
 }
 // F1 / F2 ridge distances. Only used for the little irregular scales between large plates.
 vec3 hatch(vec2 p){
   vec2 q=floor(p),f=p-q;vec3 best=vec3(7.,7.,0.);
   for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
     vec2 cell=vec2(float(a),float(b));vec2 h=hatchHash(q+cell);
     vec2 d=f-cell-(.109+.782*h);float ds=dot(d,d);
     if(ds<best.x)best=vec3(ds,best.x,h.x);else best.y=min(best.y,ds);
   }
   return vec3(sqrt(best.y)-sqrt(best.x),sqrt(best.x),best.z);
 }
 vec3 etchNormal(vec3 N,vec3 eyePos,float h){
    vec3 px=dFdx(eyePos),py=dFdy(eyePos);
    vec3 r1=cross(py,N),r2=cross(N,px);
    float d=dot(px,r1);
    vec3 grad=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);
    return normalize(max(1.e-12,abs(d))*N-grad);
 }`
