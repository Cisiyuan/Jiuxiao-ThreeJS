// 天枢工造 / metric construction tools. All hardware in metres.
import * as T from 'three'
export {T}
export {Ornament as B, hall, frame, roof, rail, gallery} from './palace.js'
export const {sin,cos,atan2,PI,pow,sqrt,max,min,abs,hypot}=Math,TAU=2*PI,S=[-1,1]
export const G=0xe4b768,H=0xfbd58a,BZ=0x936033,CU=0x82502e,BLUE=0x28555f,
  Q=0x438d87,N=0x153841,D=0x532f22,R=0xa53922,J=0xe5dfcb,L=0xb9cec2,
  GL=[.43,3.18,3.64],FIRE=[3.81,1.74,.524],AMBER=[1.681,.604,.18]
export const add=(p,d,s=1)=>p.map((x,j)=>x+d[j]*s), sub=(p,q)=>add(p,q,-1),
 scale=(p,k)=>p.map(x=>x*k),lerp=(x,y,u)=>x+(y-x)*u,mix=(p,q,u)=>p.map((x,j)=>lerp(x,q[j],u)),
 tint=(c,k)=>scale(typeof c==='number'?new T.Color(c).toArray():c,k),
 cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=p=>scale(p,1/(hypot(...p)||1)),
 steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i)),pt=(a,r=1,y=0)=>[cos(a)*r,y,sin(a)*r]
export function group(parent,name,pos=[0,0,0]){
 let g=new T.Group();g.name=name;g.position.fromArray(pos);parent.add(g);return g
}
export function pipe(b,k,c,f,r,j=32,n=10,cap=false){
 b.tube(k,c,steps(j,f),typeof r==='function'?steps(j,t=>max(.0005,r(t))):r,n,cap)
}
export function scroll(b,c,p,r,n=21,k='gold',d=7){
 const curve=new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a)))
 pipe(b,k,c,t=>curve.getPoint(t).toArray(),r,n,d,true)
}
export const knot=(b,c,p,r,k='gold',n=12)=>b.orb(k,c,...p,r,r,r,n,Math.ceil(n*.65))
export function arc(b,c,p,rad,w,axis=1,k='gold',a=0,e=TAU,n=96,sides=8){
 const f=t=>{let u=lerp(a,e,t),x=rad*cos(u),z=rad*sin(u);return add(p,axis==1?[x,0,z]:axis==2?[x,z,0]:[0,x,z])}
 pipe(b,k,c,f,w,n,sides,true)
}
export function loft(b,k,c,f,n,m,{rev=false,uv=[1,1],wrap=0,shade=()=>1}={}){
 const s=b.get(k),step=1/(n*m+3000)
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   let u=i/n,v=j/m,p=f(u,v)
   const A=sub(f(wrap&1?u+step:min(1,u+step),v),f(wrap&1?u-step:max(0,u-step),v))
   const B=sub(f(u,wrap&2?v+step:min(1,v+step)),f(u,wrap&2?v-step:max(0,v-step)))
   let nor=unit(rev?cross(B,A):cross(A,B))
   const x=s.v(p,nor,typeof c==='function'?c(u,v,p):c,u*uv[0],v*uv[1],shade(u,v,p))
   if(i&&j)rev?s.pair(x-m-2,x-m-1,x,x-1):s.pair(x-m-2,x-1,x,x-m-1)
 }
}
export function mapped(b,p,rot,s,fn){
 const old=Object.fromEntries(Object.entries(b.streams).map(([k,v])=>[k,v.n]))
 fn()
 let v=new T.Vector3(),r=new T.Euler(...rot)
 for(let [k,x] of Object.entries(b.streams)){
   const d=x.data
   for(let i=11*(old[k]||0);i<x.n*11;i+=11){
     v.fromArray(d,i).multiplyScalar(s).applyEuler(r)
     for(let j=0;j<3;j++)d[i+j]=p[j]+v.getComponent(j)
     v.fromArray(d,i+3).applyEuler(r).toArray(d,i+3)
   }
 }
}
export function turn(b,k,c,p,axis,profile,n=64,a=0,e=TAU){
 for(let j=1;j<profile.length;j++){
   let [r,y]=profile[j-1],[q,h]=profile[j]
   let f=(u,v)=>{
     let angle=lerp(a,e,u),x=lerp(r,q,v)*cos(angle),z=lerp(r,q,v)*sin(angle),Y=lerp(y,h,v)
     return add(p,axis===1?[x,Y,z]:axis===2?[x,z,Y]:[Y,x,z])
   }
   loft(b,k,c,f,n,1,{rev:axis===1,uv:[(r+q)*.053*(e-a),hypot(r-q,h-y)*.1]})
 }
}
// Turn a profile on a thin axle. Wound outwards and upwards.
export function band(b,k,c,p,axis,r,width,depth,n=128,a=0,e=TAU){
 let A=r-width*.5,U=r+width*.5,D=depth*.5,o=min(width,depth)*.149
 turn(b,k,c,p,axis,[[A,-D],[U-o,-D],[U,-D+o],[U,D-o],[U-o,D],[A,D],[A,-D]],n,a,e)
}
export function aster(b,p,r,n=8,k='gold',c=G){
 const A=(a,x=r,y=0)=>[p[0]+x*cos(a),p[1]+y,p[2]+x*sin(a)]
 arc(b,c,p,r,.029*r,1,k,0,TAU,64);arc(b,H,p,.87*r,.012*r,1,k,0,TAU,64)
 for(let i=0;i<n;i++){
   let a=i*TAU/n
   b.tube(k,c,[A(a,.39*r),A(a+.6*TAU/n,r),A(a+1.2*TAU/n,.39*r)],.016*r,6)
   knot(b,GL,A(a,r),.047*r,'fire',7)
 }
}
export function channel(parent,rate=.853){
 parent.traverse(o=>{
   if(!o.isMesh||!o.name.endsWith('fire'))return
   let m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});m.name='珐琅 · 透光'
   m.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*='+rate.toFixed(5)+';')
   }
   m.customProgramCacheKey=()=>'celestine'+rate
   o.material=m
 })
}
