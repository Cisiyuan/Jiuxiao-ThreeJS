/** The Jade Court. Coordinates in metres, relative to the axis of the throne room.
 *  A small, indexed surface builder keeps the individual timber joints, capitals
 *  and tile courses together in one draw call per finish, per precinct. */
import * as T from 'three';
import { islandFront,ground } from './land.js';
import {works} from './hillside.js'
import {rites} from './rite.js'
import {river as courseAt} from './world.js'
import {featured} from './survey.js'
import { timberTower, cloisterTrim } from './joinery.js';

const pi=Math.PI, tau=pi*2, {cos,sin,pow,sqrt,abs,min,max,floor,round}=Math;
const mix=(x,y,t)=>x+(y-x)*t;
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const len=a=>Math.hypot(...a);
const unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sides=[-1,1], down=[0,-1,0], up=[0,1,0], east=[1,0,0], south=[0,0,1];
function random(seed){
 let n=seed>>>0;
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
const colorTable=new Map();
function col(hex){
 if(typeof hex!=='number') return hex;
 let c=colorTable.get(hex);
 if(!c){c=new T.Color(hex).toArray();colorTable.set(hex,c);}
 return c;
}
const tint=(hex,value)=>mul(col(hex),value);
const wax=0x842c21, beams=0x58271e, ink=0x211915, copper=0x926733, gold=0xe2ad58, edge=0xffce78, jade=0x24605a, lapis=0x2b4650, marble=0xe2ddcb, ash=0xb7b6aa, stone=0x9c998c, teal=0x32565c;
const finishes={};
function texture(type){
 // Each channel is a continuous, wraparound field. The green channel of the
 // second map controls roughness. Its red channel stores surface relief.
 const n=type==='tile'?512:256, rgb=new Uint8Array(n*n*4), relief=new Uint8Array(n*n*4);
 const rng=random(7423);
 const noise=Float32Array.from({length:256*256},()=>rng()-.5);
 const at=(x,y)=>noise[((y&255)<<8)|(x&255)];
 const s=t=>t*t*(3-2*t);
 function f(u,v,w,h=w){
  const x=u*w, y=v*h, i=floor(x), j=floor(y), a=s(x-i), b=s(y-j);
  return mix(mix(at(i%w,j%h),at((i+1)%w,j%h),a),mix(at(i%w,(j+1)%h),at((i+1)%w,(j+1)%h),a),b);
 }
 const fract=x=>x-floor(x);
 const byte=x=>min(255,max(0,round(x)));
 for(let iy=0,j=0;iy<n;iy++){
  for(let ix=0;ix<n;ix++,j+=4){
   let u=ix/n,v=iy/n, grain=(rng()-.5), cloud=f(u,v,4)*.6+f(u,v,16)*.3+f(u,v,32)*.1;
   let value=220+grain*14+cloud*40, h=125+grain*20+cloud*30, r=222+grain*23-cloud*55;
   if(type==='tile'){
    const a=floor(u*8), b=floor(v*12), t=fract(u*8), k=fract(v*12);
    const lip=pow(1-k,16), arch=pow(.5+.5*cos(tau*t),5), seam=pow(1-abs(t-.2),54)+pow(1-abs(t-.8),54);
    const weather=at(a,b)*67+at(a,106)*35+f(u,v,8,2)*24;
    value+=-lip*121+arch*39+weather-seam*96-8;
    h=39+arch*130+(1-k)*37-lip*33-seam*18+at(a,b)*10+grain*5;
    r-=arch*50+at(a,b)*50;
   }else if(type==='stone'){
    const v0=v*6, u0=u*3+floor(v0)*.5;
    const d=min(min(fract(v0),1-fract(v0)),min(fract(u0),1-fract(u0))*2);
    const joint=max(0,1-12*d+grain*.4+f(u,v,24,36)*.44);
    const vein=pow(.5+.5*cos(tau*(u+v*2+cloud)),12);
    const chip=max(0,1-d*6)*max(0,f(u,v,23,54)*2.1+.12);
    value+=at(floor(u0)%3,floor(v0))*40-joint*152-vein*19-chip*34;
    h=h-joint*93-vein*8-chip*24; r+=joint*36+chip*19;
   }else if(type==='wood'||type==='bark'){
    const b=type==='bark'?1:.35;
    const w=fract(u+b*(.048*f(u,v,6,3)+.011*f(u,v,20,5)));
    const groove=b*(f(w,v,24,3)*.62+f(w,v,80,8)*.44+f(w,v,130,21)*.35);
    value+=groove*166; h+=groove*207; r+=groove*80;
    if(type==='bark'){
     const m=fract(w+f(u,v,3,2)*.079+.012*sin(tau*3*v));
     const knots=4.8*f(u,v,4,5)+2.4*f(u,v,8,13)+1.8*f(u,v,11,3);
     const furrow=pow(.5+.5*cos(m*6*tau+knots),5);
     const raised=max(0,cos(m*6*tau+.86+knots));
     value+=raised*56-furrow*103+groove*83-16;
     h+=raised*62-furrow*85;
    }
   }else if(type==='glaze'){
    const oxidation=f(u,v,6,6)*.61+f(u,v,12,12)*.38+cloud;
    value+=oxidation*73;
    h+=oxidation*28+grain*18;
    r=192-oxidation*121;
   }else if(type==='gold'){
    const wear=pow(max(0,.48-1.25*f(u,v,6,11)-.22*grain+.17*f(u,v,26,27)),2);
    value-=wear*73+cloud*43;
    r=167+wear*92-grain*64;
    h+=f(u,v,12,17)*43+grain*17-wear*25;
   }else if(type==='pool'){
    h=126+f(u,v,24,65)*93+f(u,v,36,122)*55+f(u,v,16,23)*64;
    value=216+cloud*58; r=169+35*grain;
   }
   rgb[j]=rgb[j+1]=rgb[j+2]=byte(value);rgb[j+3]=255;
   relief[j]=byte(h);relief[j+1]=byte(r);relief[j+2]=0;relief[j+3]=255;
  }
 }
 function map(a){
  const tex=new T.DataTexture(a,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipMapLinearFilter;
  tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
 }
 const m=map(relief);
 return {map:map(rgb),bumpMap:m,roughnessMap:m};
}
const widthMap={stone:31,tile:11,wood:8,gold:6,bark:66,pool:130};
function finish(k){
 if(finishes[k])return finishes[k];
 let m;
 if(k==='fire'){
   m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
   m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 paperPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n paperPos=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader='varying vec3 paperPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float fold=pow(.5+.5*sin(paperPos.y*15.+sin(paperPos.z*.93)),4.);
       float paperPattern=.814+.16*sin(paperPos.x*.811+1.379*paperPos.z+cos(paperPos.y*.68));
       vec3 dust=vec3(.0072,.0096,.0089);
       diffuseColor.rgb=diffuseColor.rgb*paperPattern*(1.-.31*fold)+dust;
      `)
   }
   m.customProgramCacheKey=()=>'mulberry-silk';
 }
 else if(k==='leaf'||k==='spray'){
  m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(k==='spray'){
   // Warm scattering through the upper crown, proportional to the pigment.
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight += diffuseColor.rgb * vec3(.17,.113,.043);\n#include <opaque_fragment>');};
   m.customProgramCacheKey=()=>'autumn-ginkgo';
  }
 }else{
  const [roughness,metalness,bumpScale]=({
    stone:[.83,.01,.246],wood:[.68,.03,.038],gold:[.38,.79,.046],
    tile:[.53,.09,.47],glaze:[.492,.124,.089],bark:[.95,0,2.65],pool:[.19,.22,.52]
  })[k];
  m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,bumpScale,...texture(k)});
 }
 m.name='九霄 · '+k;
 return finishes[k]=m;
}

class Stream{
 constructor(){this.data=new Float32Array(4096);this.n=0;this.indices=[];}
 v(p,n,c,u=0,v=0,a=1){
  const i=this.n*11;
  if(i+11>=this.data.length){
   const g=new Float32Array(this.data.length*2);g.set(this.data);this.data=g;
  }
  const d=this.data; c=col(c);
  d[i]=p[0]; d[i+1]=p[1];d[i+2]=p[2];d[i+3]=n[0];d[i+4]=n[1];d[i+5]=n[2];
  d[i+6]=c[0]*a;d[i+7]=c[1]*a;d[i+8]=c[2]*a;d[i+9]=u;d[i+10]=v;
  return this.n++;
 }
 pair(i,j,k,l){this.indices.push(i,j,k,i,k,l);}
 mesh(k){
  const g=new T.BufferGeometry(), b=new T.InterleavedBuffer(this.data.slice(0,this.n*11),11);
  for(const [name,n,o] of [['position',3,0],['normal',3,3],['color',3,6],['uv',2,9]])g.setAttribute(name,new T.InterleavedBufferAttribute(b,n,o));
  g.setIndex(this.indices);g.computeBoundingSphere();
  const m=new T.Mesh(g,finish(k));m.name='云庭 / '+k;m.receiveShadow=true;
  m.castShadow=k!=='fire'&&k!=='pool';return m;
 }
}
class Builder{
 constructor(seed){this.streams={};this.rnd=random(seed);}
 get(k){return this.streams[k]||(this.streams[k]=new Stream());}
 flush(parent,name){
  // Bake nearby paper-lantern bounce onto individual beam and pillar vertices.
  if(this.lights?.length){
   const cells=new Map()
   for(const bulb of this.lights){
    const [x,y,z,r]=bulb
    for(let u=floor((x-6*r)/26);u<=floor((x+6*r)/26);u++)
     for(let v=floor((z-6*r)/26);v<=floor((z+6*r)/26);v++){
       const id=u+v*8192
       if(!cells.has(id))cells.set(id,[])
       cells.get(id).push(bulb)
     }
   }
   for(let k of ['wood','gold']){
    const src=this.streams[k];if(!src)continue;
    const p=src.data
    for(let i=0;i<src.n*11;i+=11){
     const near=cells.get(floor(p[i]/26)+floor(p[i+2]/26)*8192)
     if(!near)continue
     for(let [x,y,z,r,power] of near){
      let a=x-p[i],b=y-p[i+1],c=z-p[i+2],d2=a*a+b*b+c*c
      if(d2>r*r*36)continue
      let direct=max(0,(p[i+3]*a+p[i+4]*b+p[i+5]*c)/sqrt(d2+.001));
      let v=power*(.19+direct)*max(0,1.-d2/(36*r*r))**2/(1.+d2/(r*r))
      p[i+6]+=v*(.34+1.21*p[i+6]);p[i+7]+=v*(.09+.67*p[i+7]);p[i+8]+=v*.016
     }
    }
   }
   this.lights=[]
  }
  const g=new T.Group();g.name=name;
  for(const [k,s] of Object.entries(this.streams))if(s.n)g.add(s.mesh(k));
  parent.add(g);this.streams={};return g;
 }
 // Winding of the perimeter determines the face normal.
 quad(k,c,a,b,d,e,occ=[1,1,1,1],uv=widthMap[k]||10){
  const s=this.get(k), u=sub(b,a),v=sub(e,a),n=unit(cross(u,v)),w=len(u)/uv,h=len(v)/uv;
  const step=k==='stone'&&a[1]>0&&a[2]>-2&&Math.abs(a[0])<72;
  const u0=step?.43*cos(.37*a[0]+a[2]*.426):0,v0=step?.6*sin(.993*a[1]+a[0]*.173):0;
  const i=s.v(a,n,c,u0,v0,occ[0]);
  s.v(b,n,c,w+u0,v0,occ[1]);s.v(d,n,c,w+u0,h+v0,occ[2]);s.v(e,n,c,u0,h+v0,occ[3]);s.pair(i,i+1,i+2,i+3);
 }
 box(k,c,x,y,z,w,h,d,occ=.77,top=1,base=w,baseD=d){
  const y0=y-h*.5,y1=y+h*.5, x1=x+w*.5,x0=x-w*.5,z1=z+d*.5,z0=z-d*.5;
  const A=[x-base*.5,y0,z+baseD*.5],B=[x+base*.5,y0,z+baseD*.5],C=[x+base*.5,y0,z-baseD*.5],D=[x-base*.5,y0,z-baseD*.5];
  const E=[x0,y1,z1],F=[x1,y1,z1],G=[x1,y1,z0],H=[x0,y1,z0], ao=[occ,occ,top,top];
  this.quad(k,c,A,B,F,E,ao);this.quad(k,c,B,C,G,F,ao);this.quad(k,c,C,D,H,G,ao);this.quad(k,c,D,A,E,H,ao);
  this.quad(k,c,E,F,G,H);this.quad(k,tint(c,.52),D,C,B,A);
 }
 // Tapered joined tubes, with per-knot occlusion, UV length, and optional fluting.
 tube(k,c,pts,rad,n=8,caps=false,ao=null,flute=0){
  const s=this.get(k),scale=widthMap[k]||10;
  let u,v,t,prev,dist=0;
  for(let j=0;j<pts.length;j++){
   const p=pts[j],r=typeof rad==='number'?rad:rad[j];
   t=unit(sub(pts[min(j+1,pts.length-1)],pts[max(0,j-1)]));
   if(!u)u=abs(t[0])<.77?east:south;
   v=unit(cross(t,u));u=cross(v,t);
   const row=s.n;
   if(j)dist+=len(sub(p,pts[j-1]));
   for(let i=0;i<=n;i++){
    const a=tau*i/n,normal=plus(mul(u,cos(a)),mul(v,sin(a)));
    const rr=r*(1+flute*(.58*sin(7*a+.4*j)+.4*cos(5*a-.25*j)+.2*cos(13*a-.3*j)));
    s.v(plus(p,mul(normal,rr)),normal,c,(typeof rad==='number'?rad:rad[0])*a/scale,dist/scale,(ao?ao[j]:1)*(1+(rr/r-1)*.72));
    if(i&&j)s.pair(prev+i-1,prev+i,row+i,row+i-1);
   }
   if(caps&&(j===0||j===pts.length-1)){
    const idx=s.v(p,j?t:mul(t,-1),c);
    for(let i=0;i<n;i++)s.indices.push(idx,row+i+(j?0:1),row+i+(j?1:0));
   }
   prev=row;
  }
 }
 post(k,c,x,y,z,r,h,n=8,rt=r){
  this.tube(k,c,[[x,y,z],[x,y+h,z]],[r,rt],n,true,[.62,1]);
 }
 orb(k,c,x,y,z,r,h=r,d=r,n=8,m=5){
  const s=this.get(k);
  for(let j=0;j<=m;j++){
   const b=pi*(j/m-.5);
   for(let i=0;i<=n;i++){
    const a=tau*i/n,nn=[sin(a)*cos(b),sin(b),cos(a)*cos(b)];
    const p=[x+r*nn[0],y+h*nn[1],z+d*nn[2]], t=s.v(p,nn,c,i/n,j/m,.78+.22*sin(b));
    if(i&&j)s.pair(t-n-2,t-n-1,t,t-1);
   }
  }
 }
}


// Chiwen have a forward-jutting lower jaw, twin swept fins and a scrolling tail.
// The distant versions retain the cut-through silhouette in three strokes.
function beast(b,center,axis,q,quality){
 const p=(x,y,z=0)=>[center[0]+q*(axis[0]*x-axis[2]*z),center[1]+q*y,center[2]+q*(axis[2]*x+axis[0]*z)];
 const draw=(path,r,c=gold,n=7)=>b.tube('gold',c,path.map(v=>p(...v)),r.map(s=>s*q),n,true);
 const big=quality>1;
 draw([[-.56,.05],[-.07,.06],[.16,.32],[.17,.55],[.01,.75],[-.16,.72],[-.27,.58]],[.055,.25,.19,.15,.105,.076,.032],gold,big?11:5);
 if(!quality)return;
 draw([[-.1,0],[.35,.25],[.52,.58],[.47,.83],[.29,1.04]],[.155,.15,.137,.103,.008],gold,big?10:5);
 draw([[-.4,.05],[-.56,.22],[-.65,.29]],[.14,.076,.009],edge,5);
 if(!big)return;
 for(const s of sides){
  const o=p(-.27,.215,s*.13);b.orb('gold',edge,...o,.09*q,.09*q,.09*q);
  b.orb('wood',ink,...p(-.29,.237,s*.207),.042*q,.046*q,.03*q);
  draw([[-.5,.15,s*.14],[-.31,.36,s*.23],[-.12,.37,s*.21],[.06,.52,s*.2]],[.021,.041,.053,.007],edge);
  draw([[-.54,.12,s*.07],[-.67,.07,s*.15],[-.7,-.09,s*.16],[-.6,-.15,s*.16]],[.038,.027,.022,.007],gold);
  draw([[-.24,.05,s*.2],[.06,.05,s*.23],[.28,.18,s*.19],[.29,.3,s*.2],[.16,.36,s*.21],[.11,.28,s*.208]],[.027,.042,.042,.034,.025,.014],edge);
  for(let i=0;i<4;i++){
   const y=.34+.105*i;
   draw([[.34,y-.09,s*.09],[.63,y+.03,s*.064],[.73-i*.05,y+.19,s*.02]],[.07,.049,.002],gold,6);
  }
 }
 draw([[-.42,.16],[-.27,.34],[-.01,.41],[.02,.57],[-.04,.66]],[.065,.074,.07,.05,.012],edge);
}
function bell(b,x,y,z,q,close){
 const p=(h,r)=>[x,y+q*h,z], rod=(H,R,c,n)=>b.tube('gold',c,H.map(h=>p(h)),R.map(r=>q*r),n,true);
 rod([0,-.31,-.4,-.48,-.88,-.955],[.024,.027,.119,.151,.195,.268],gold,close?16:7);
 rod([-.93,-1.14,-1.38],[.048,.067,.005],copper,6);
 if(close){
  for(const h of [-.48,-.535,-.815,-.925]){let r=(-h-.48)*.13+.17;rod([h,h-.023],[r,r],edge,16);}
  for(let k=0;k<12;k++){
   const a=k*pi/6;
   b.orb('gold',edge,x+cos(a)*q*.184,y-q*.687,z+sin(a)*q*.184,.024*q,.065*q,.024*q,5,3);
  }
  b.orb('gold',edge,x,y-.225*q,z,.063*q,.054*q,.063*q);
 }
}
// The two exposed slopes of the near watchtower use lapped barrel tiles.
// Each unit has its own shaped edge, lip shadow and independently aged glaze.
function barrelTiles(b,pt,half,endHalf,depth,side,axis,pigment,beam){
 const rng=random(side?14573:19632);
 const count=round(2*half/1.167),step=2*half/count;
 const chips=random(side?59017:979113)
 const originColor=(q,v)=>.5+.5*cos(q*1.52+sin(v*4.9+q*.138)+.77*sin(q*.86-27*v))
 const mulch=random(side?129039:429702)
 const flecks=[0x73552f,0x845726,0x68512a,0xaa7432,0x78582d,0x785734,0xaa7838,0x6b542e]
 const oxides=[0x47736c,0x43686a,0x82907a,0x385d60,0x345655,0x466663,0x495d58,0x55716d,0x426464,0x536b69];
 const advance=side?[0,0,-axis]:[axis,0,0];
 const out=side?[axis,0,0]:[0,0,axis];
 const s=b.get('glaze');
 function at(offset,v,dh=0){
  const t=offset/max(.02,mix(half,endHalf,v));
  return pt(max(-1,min(1,t)),v,dh);
 }
 for(let i=0;i<count;i++){
  const q=-half+(i+.5+.034*sin(i*5.5614)+.021*cos(i*.721))*step,last=min(1,(half-abs(q))/(half-endHalf)),shift=.871+.233*rng();
  if(last<.013)continue;
  const rate=(1.334+.718*chips())/depth;
  const tip=plus(at(q,0,.051),mul(out,step*.31));
  const worn=shift*(.374+.424*rng());
  b.tube('gold',tint(copper,worn),[at(q,.014),tip],step*.311,11,true);
  const face=plus(tip,mul(out,step*.075));
  b.tube('gold',tint(gold,shift),[tip,face],step*.308,12,true);
  b.tube('glaze',0x254347,[face,plus(face,mul(out,.044))],step*.249,10,true);
  for(let j=0;j<5;j++){
   const angle=tau*j/5;
   const p=plus(plus(face,mul(advance,cos(angle)*step*.144)),[0,sin(angle)*step*.144,0]);
   b.tube('gold',tint(gold,worn),[p,plus(p,mul(out,.083))],[step*.073,.071],5,true);
  }
  b.tube('gold',edge,[face,plus(face,mul(out,.106))],step*.076,7,true);
  // Individual rafter ends, alternating lapis pegs and worn gilt ferrules.
  b.tube('wood',tint(beams,.51),[pt(q/half,.208,-beam*1.13),pt(q/half,.004,-beam*1.18)],beam*.205,5,true);
  b.tube('gold',tint(gold,worn),[pt(q/half,.012,-beam*1.18),pt(q/half,-.001,-beam*1.18)],beam*.187,5,true);
  let v0=-.31*step/depth;
  while(v0<last-.00011){
   const v1=min(last,v0+rate*(.645+.592*rng()));
   const slip=(chips()-.5)*step*.08;
   const offset=.101*sin(q*.721+v0*2.7)+.127*cos(q*.296+v0*4.1)+.089*sin(q*.331+v0*13.1)
   const repair=Math.exp(-((q-18+2.3*sin(v0*8.))**2)/27.-(v0-.37)**2/.032)+.77*Math.exp(-((q+34+5.*v0)**2)/43.-(v0-.246)**2/.073)
   const frost=chips()<.067?.62+.38*chips():1
   const tone=.79+.278*rng(),a=shift*tone*(.954+.117*sin(.71*q-8.8*v0)+.082*cos(.09*q+32*v0));
   const tileColour=oxides[Math.floor(rng()*oxides.length)]
   const shade=tint(repair>.624?0x355358:tileColour,a*(.949+offset)*(.862+.311*originColor(q,v0))*(1-.19*repair));
   const broken=chips()<.153, furrow=chips()-.5;
   const originU=rng(),originV=rng(),jitter=rng()*.027;
   const pitch=(originV-.5)*.186,roll=(originU-.5)*.171;
   // Front bevel, projecting glazed lower edge, recessed top socket.
   for(let j=0;j<4;j++){
    const v=mix(v0,v1,[0,.038,.113,1][j]);
    const r=step*([.219,.263,.245,.226][j]+jitter);
    const factor=[.561,1.028,1.016,.924][j]*(j<2?frost:1.);
    for(let f=0;f<=8;f++){
     const theta=(f/8-.5)*pi+roll;
     const nick=j<2&&broken?Math.exp(-((f-4-6.*furrow)**2)*1.8)*.18:0;
     const rr=r*(1-nick+.015*cos(q*634.+v0*117.+f*4.21));
     const centre=at(q+slip+.082*sin(.22*q+2.8*v)+.059*cos(q*.86-11.*v),v+nick*.005,.067+pitch*.414*(j/3-.5)+.034*cos(q*.38+v*18.)),p=plus(plus(centre,mul(advance,rr*sin(theta))),[0,rr*(.539+.097*offset-.042*repair)*cos(theta),0]);
     const normal=unit(plus(plus(mul(advance,.631*sin(theta)+.082*(tone-1)+.036*sin(q*2.6+v*51.)),[0,.27+.73*cos(theta),0]),mul(out,(j===0?.664:heightSlope(v))+pitch+.042*cos(q*11.+v*34.))));
     const idx=s.v(p,normal,shade,originU+f*.021,originV+v*8,factor*(.759+.284*cos(theta)-nick*.611));
     if(f&&j)s.pair(idx-10,idx-9,idx,idx-1);
    }
   }
   // The recessed pan course beneath the caps has a raised, chipped nose.
   if(i<count-1&&v1<(half-abs(q+step))/(half-endHalf)){
    const point=(f,v,h)=>at(q+step*f,v,h);
    const p1=point(.115,v0,.122),p2=point(.885,v0,.122);
    const p3=point(.885,v1,.044),p4=point(.115,v1,.044);
    const mid0=point(.507,v0,.038),mid1=point(.507,v1,.012)
    const pan=tint(repair>.599?0x3a5557:pigment,.729+.231*rng()+offset-.084*repair)
    b.quad('glaze',pan,p1,mid0,mid1,p4,[.99,1.15,.769,.625]);
    b.quad('glaze',pan,mid0,p2,p3,mid1,[1.17,.931,.551,.764]);
    if(chips()<.139){
       const k=.3+.42*chips(),height=.089+.044*chips()
       const q=point(k,v0,height)
       b.orb('glaze',chips()<.5?0x786850:0x5a724c,...q,.059+chips()*.267,.042,.076+chips()*.317,6,3)
    }
    const swale=sin(q*.41+v0*13)+.65*cos(q*.129-v0*16)+.54*cos(q*.77+v0*6)
    const dam=Math.exp(-((v0-.031)**2)/.0041)
     const amount=dam*(swale>.83?.31:.027)+(swale>1.423?.031:.0019)
    if(mulch()<amount){
       const count=1+floor(mulch()*4);
       for(let k=0;k<count;k++){
          const a=.263+mulch()*.467,v=v0+mulch()*(v1-v0)
          const t=mulch()*tau,w=.057+.06*mulch()
          const h=.109+.025*mulch()
          const O=point(a,v,h)
          const pt=(l,z)=>point(a+l*w*cos(t)-z*w*sin(t),v+(l*w*sin(t)+z*w*cos(t))/depth,h+.024*abs(z)+.01*l)
          const pigment=flecks[floor(mulch()*flecks.length)]
          const s=b.get('wood'),n=unit(plus([0,1,0],mul(out,.25+.52*v)));
          const i=s.v(pt(-1.,0),n,pigment,0,0,.7)
          s.v(pt(.46,-.78),n,pigment);s.v(pt(1.,0),n,pigment,0,0,1.12);s.v(pt(.68,.92),n,pigment)
          s.pair(i,i+1,i+2,i+3)
       }
    }
    b.quad('glaze',tint(pigment,.53),point(.115,v0,.017),point(.885,v0,.016),p2,p1,[.54,.54,1.12,1.18]);
   }
   v0=v1;
  }
 }
 function heightSlope(v){return .126+.71*v;}
}
// Parametric hipped roofs. All four panels share the hip curve. A truncated
// top on skirt roofs is tucked into the next storey. A spherical upturn at
// each corner blends into a very shallow sweep in the main eaves.
function roof(b,x,y,z,w,d,h,ridge,pigment,level=0,skirt=0){
 const detail=level>=2, ornate=level>=3;
 if(ornate)pigment=0x517776;
 const W=w*.5,D=d*.5,R=max(.012,ridge*.5),L=D*skirt;
 const q=min(d,w), beam=q*(skirt?.011:.014),rise=min(.063*q,h*(skirt?.47:.315));
 const rib=min(1.62,max(.48,q*.007));
 const height=(t,v)=>h*(.24*v+.76*v*v)+rise*(.76*pow(abs(t),6)+.24*t*t)*pow(max(0,1-v),1.48);
 const steel=tint(jade,.69),shade=tint(beams,.51);
 const hero=b.feature&&w>61
 const sx=ornate?72:detail?44:hero?38:level===1?24:16, sy=ornate?24:detail?16:hero?13:level===1?9:6;
 const uSize=detail?rib*8:min(q*.128,9.2);
 for(const s of sides)for(const side of [0,1]){
  const half=side?D:W;
  const pt=(t,v,offset=0)=>{
   const a=mix(W,R,v), b=mix(D,L,v);
   return [x+s*a*(side?1:t),y+height(t,v)+offset,z+s*b*(side?-t:1)];
  };
  const n=side?ceilEven(sx*.68):sx;
  const near=ornate&&(side?s===-1:s===1);
  const stream=b.get(near?'glaze':'tile');
  for(let j=0;j<=sy;j++){
   const v=j/sy;
   for(let i=0;i<=n;i++){
    const t=i*2/n-1,p=pt(t,v);
    const dv=sub(pt(t,v+.00021),pt(t,v-.00021)),dt=sub(pt(t+.00021,min(v,.999)),pt(t-.00021,min(v,.999)));
    const normal=unit(cross(dt,dv));
    const mineral=.092*cos(23*t+.51*v)+.074*cos(74*t-4*v);
    const dark=(1-.37*pow(v,10)-.19*pow(abs(t),18))*(.897+.219*b.rnd()+mineral);
    const idx=stream.v(p,normal,pigment,(side?-p[2]:p[0])*s/uSize+.5,((side?x-p[0]:z-p[2])*s+h*v*.27)/uSize,dark);
    if(i&&j)stream.pair(idx-n-2,idx-n-1,idx,idx-1);
   }
  }
  for(let i=0;i<n;i++){
   let t=i*2/n-1,u=(i+1)*2/n-1;
   // Soffit split at the line of the first purlin.
   b.quad('wood',shade,pt(u,0,-beam),pt(t,0,-beam),pt(t,.36,-beam*1.25),pt(u,.36,-beam*1.25),[1,1,.32,.32]);
   b.quad('wood',shade,pt(u,.36,-beam*1.25),pt(t,.36,-beam*1.25),[x,y+h*.34-beam,z],[x,y+h*.34-beam,z]);
   const band=(mat,c,a,l)=>b.quad(mat,c,pt(t,0,-beam*l),pt(u,0,-beam*l),pt(u,0,-beam*a),pt(t,0,-beam*a));
   band('gold',near?copper:gold,-.045,.34);
   band('wood',wax,.34,1);
   if(detail)band('gold',edge,.86,1.02);
  }
  const rimPath=(depth,dh)=>Array.from({length:n+1},(_,i)=>pt(i*2/n-1,depth,beam*dh));
  b.tube('gold',gold,rimPath(.002,.07),beam*.16,detail?6:4);
  if(level){
   b.tube('wood',steel,rimPath(.096,-1.02),beam*.43,4);
   b.tube('wood',wax,rimPath(.22,-1.1),beam*.57,4);
  }
  if(near){
   barrelTiles(b,pt,half,side?L:R,side?W-R:D-L,side,s,pigment,beam);
   continue;
  }
  const mainApron=w>398&&!side&&s===1&&detail;
  if(detail&&(!side&&s===1||near||!side&&level===2)){
   // A succession of rounded pan tiles over the outer apron. Only the near
   // eave has full-length ribs, individual nailheads and fitted flying rafters.
   const count=round(half*2/rib);
   const normal=side?[s,0,0]:[0,0,s];
   for(let k=0;k<count;k++){
    const t=(k+.5)*2/count-1,st=pt(t,0);
    const facade=plus(st,mul(normal,.11*rib));
    const limit=min(near||mainApron?1:.07,(half-abs(t)*half)/(half-(side?L:R)||1));
    const path=[facade];
    if(near||mainApron){
     const steps=max(2,round(limit*(near?8:6)));
     for(let j=1;j<=steps;j++){
      const v=j*limit/steps, u=t*half/(mix(half,side?L:R,v)||1);
      path.push(pt(u,v));
     }
    }else path.push(pt(t,limit));
    b.tube('tile',tint(pigment,(mainApron?1.062:.83)+b.rnd()*.85),path,rib*(near?.194:mainApron?.218:.18),near?6:4,false);
    if(near&&path.length>4){
     for(let j=2;j<path.length-1;j++){
      let d=unit(sub(path[j+1],path[j-1])),a=path[j];
      b.tube('tile',tint(0x78928b,.68+.38*b.rnd()),[sub(a,mul(d,rib*.109)),a],[rib*.218,rib*.187],6);
     }
    }
    b.tube('gold',gold,[facade,plus(facade,mul(normal,rib*.103))],rib*.214,near?8:5,true);
    if(near){
     const outer=plus(facade,mul(normal,rib*.137));
     b.tube('gold',copper,[facade,outer],rib*.163,7,true);
     b.tube('gold',edge,[outer,plus(outer,mul(normal,rib*.035))],rib*.092,6,true);
     b.tube('wood',beams,[pt(t,.175,-beam*1.20),pt(t,.011,-beam*1.12)],beam*.19,4,true);
     b.tube('gold',gold,[pt(t,.01,-beam*1.12),pt(t,.006,-beam*1.12)],beam*.165,4,true);
    }
   }
  }
 }
 for(const a of sides)for(const l of sides){
  const point=(v,o=0)=>[x+a*mix(W,R,v),y+height(1,v)+beam*o,z+l*mix(D,L,v)];
  const path=o=>Array.from({length:sy+2},(_,i)=>point((i-1)/sy*(i===0?.17:1),o));
  b.tube('gold',ornate?0x806244:copper,path(.16),beam*(ornate?.603:.7),detail?10:5,true);
  if(level)b.tube('gold',ornate?0xb08548:edge,path(ornate?.691:.78),beam*(ornate?.193:.275),detail?9:4);
  const focus=ornate&&l===1&&a===-1;
  const axis=unit([a*(W-R),0,l*(D-L)]);
  const p=point(.024,1.13);
  beast(b,p,axis,beam*(focus?3.5:2.13),focus?2:level?1:0);
  if(detail)for(let k=0;k<(focus?8:4);k++){
   const v=.087+k*(focus?.054:.072),u=point(v,.95);
   beast(b,u,axis,beam*(.92+k*.106),focus&&k===5?2:0);
  }
  if(level>=1)bell(b,...point(.005,-.82),beam*(focus?3.9:2.61),focus);
 }
 if(!skirt&&ridge>beam){
  const ends=[x-R,x+R],line=(dy,r,c)=>b.tube('gold',c,ends.map(t=>[t,y+h+dy*beam,z]),r*beam,detail?9:5,true);
  line(.38,.85,copper);line(1.02,.59,gold);
  if(level){
   line(1.69,.289,edge);
   for(const t of sides)b.box('gold',gold,x,y+h+beam*.87,z+t*beam*.521,ridge,beam*.92,beam*.36);
   if(detail)for(let i=-8;i<=8;i++){
    const u=x+i*R/8.8;
    b.box('gold',edge,u,y+h+beam*.98,z,beam*.27,beam*1.56,beam*1.83);
    if(!(i%2))b.orb('gold',copper,u,y+h+beam*.94,z+beam*.72,beam*.47,beam*.42,beam*.15,6,3);
   }
  }
  for(const a of sides){
   const carving=b.siteSeed!=null&&abs(w-86)<.003?0:level
   beast(b,[x+a*R,y+h+beam*1.21,z],[a,0,0],beam*(carving?5.8:3.34),carving);
  }
 }else if(!skirt){
  b.tube('gold',gold,[[x,y+h,z],[x,y+h+q*.036,z],[x,y+h+q*.108,z]],[q*.04,q*.022,.018*q],6,true);
 }
}
const ceilEven=x=>2*Math.ceil(x/2);


// Timber frame. Columns carry projecting, alternating transverse arms. On the
// great hall they reach the upper purlins in five steps with gilt end graining.
function lantern(b,x,y,z,r,quality=0){
 b.tube('gold',copper,[[x,y,z],[x,y-r*.89,z]],.071*r,4);
 const power=(.45+1.16*b.rnd())*(.73+.24*cos(x*.701+z));
 b.orb('fire',tint(0xff9647,power*.403),x,y-r*2,z,r,r*1.17,r,quality?16:9,quality?9:5);
 if(quality){
  for(let i=-2;i<=2;i++){
    const ry=i*.318,rr=r*sqrt(1-ry*ry/1.369),cy=y-r*(2.-ry)
    b.tube('wood',copper,Array.from({length:18},(_,j)=>[x+rr*cos(tau*j/17),cy,z+rr*sin(tau*j/17)]),.025*r,4)
  }
 }
 if(!b.lights)b.lights=[];
 b.lights.push([x,y-r*2,z,r,power*1.34]);
 if(quality){
  b.post('gold',gold,x,y-r*3.23,z,.52*r,.26*r,6);
  b.post('gold',gold,x,y-r*.99,z,.55*r,.28*r,6);
  b.post('wood',wax,x,y-r*4.56,z,.122*r,1.47*r,5);
  for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   b.tube('gold',copper,[[x,y-r*.83,z],[x+cos(a)*r,y-2*r,z+sin(a)*r],[x,y-3.1*r,z]],r*.043,4);
  }
 }
}
function dougong(b,x,y,z,dx,dz,r,detail){
 const side=dx!==0;
 const near=detail&&y>235&&y<247;
 const tone=near?.65:.834;
 const inset=(off,dh,a)=>[x+(off*dx+a*dz)*r,y+r*dh,z+(off*dz+a*dx)*r];
 function block(mat,c,off,dh,w,h,d,a=0){
  const paint=mat==='gold'?tint(c,tone*(.978+.176*cos(7.43*x+z+off))):tint(c,.803);
  const breadth=near&&mat==='wood'&&w>1?.829:1;
  b.box(mat,paint,x+(off*dx+a*dz)*r,y+r*dh,z+(off*dz+a*dx)*r,
   (side?d:w)*r,h*r,(side?w:d)*r,.429,.818,(side?d:w*breadth)*r,(side?w*breadth:d)*r);
 }
 block('wood',beams,0,.22,2.32,.52,2.29);
 block('gold',gold,0,.49,2.38,.144,2.31);
 let count=detail?5:3;
 for(let i=0;i<count;i++){
  const dh=.79+.625*i,off=i*.72;
  block('wood',i%2?lapis:jade,off*.5,dh,near?1.38:1.72,.52,2.31+off);
  block('wood',i%2?jade:beams,off+.26,dh+.273,2.5+i*.77,.34,1.05);
  if(detail){
   if(near){
    // A recessed, painted end face framed with bronze. The interlocking
    // blocks above and below it leave a thin dark mortise at each shoulder.
    block('wood',0x211a16,off+1.172,dh,1.366,.412,.103);
    block('gold',gold,off+1.213,dh,1.285,.37,.058);
    block('wood',i%2?0x427064:0x64311a,off+1.252,dh,1.184,.276,.053);
    block('wood',0x271d15,off+.295,dh+.052,2.034+i*.631,.076,1.153);
    for(const s of sides){
     const span=1.014+i*.349;
     const points=[[.26,-.207],[.412,-.197],[.539,-.145],[.644,-.023],[.816,.066],[1,.132]];
     const cut=points.map(([u,v])=>inset(off+.671,dh+v,s*span*u));
     b.tube('wood',0x1c413c,cut,r*.134,6,true);
     const trim=points.map(([u,v])=>inset(off+.819,dh+v,s*span*u));
     b.tube('gold',tint(gold,.839),trim,r*.029,5,true);
     for(let j=0;j<3;j++){
      const u=s*(.154+j*.162);
      b.tube('gold',tint(edge,.819),[inset(off+1.273,dh,u),inset(off+1.332,dh,u)],r*.048,7,true);
     }
     block('gold',copper,off+.856,dh+.279,.051,.314,.069,s*span);
    }
   }else block('gold',i%2?edge:gold,off+1.17,dh,1.68,.34,.101);
   for(const s of sides){
    block('wood',i%2?beams:jade,off+.23,dh+.534,.59,.34,1.36,s*(.955+i*.34));
    block('gold',gold,off+.912,dh+.534,.531,.215,.118,s*(.955+i*.34));
    if(near)block('wood',0x4e3925,off+.981,dh+.534,.398,.143,.039,s*(.955+i*.34));
   }
  }
 }
}
function frame(b,x,y,z,w,d,h,n,m,open,level,pigment=wax){
 const detail=level>=2, mid=level>=1, W=w*.392,D=d*.356;
 const r=min(h*.077,w*.026,d*.046),beamY=y+h-1.52*r;
 const frontY=beamY-r*(detail?3.8:mid?2.6:1.3);
 const rich=tint(pigment,1.25);
 const colX=i=>x+((open&&n===3)?[-1,-.49,.49,1][i]:i*2/n-1)*W;
 const colZ=j=>z+(j*2/m-1)*D;
 if(!open){
  const wid=W*1.78,dep=D*1.61,midZ=z+dep*.5;
  b.box('wood',0x492519,x,y+.5*h,z,wid,h,dep,.48,.24);
  if(!detail)cloisterTrim(b,x,y,z,w,d,h,n,m,r,level,pigment);
  if(mid){
   b.box('wood',0x35221b,x,y+h*.39,midZ,wid,h*.66,r*.28);
   b.box('gold',copper,x,y+h*.727,midZ,wid,h*.034,r*.72);
   b.box('wood',beams,x,y+h*.193,midZ,wid,h*.056,r*.61);
   for(let i=0;i<=n;i++)b.box('wood',wax,x+wid*(i/n-.5),y+.4*h,midZ,r*.73,h*.79,r*.54);
  }
  if(detail){
   const opening=wid/n;
   for(let i=0;i<n;i++){
    const x0=x+opening*(i+.5-n*.5), middle=abs(i-(n-1)*.5)<.9;
    if(middle){
     b.box('wood',ink,x0,y+h*.347,midZ+r*.19,opening*.94,h*.693,r*.1);
     b.box('gold',copper,x0,y+h*.35,midZ+r*.254,opening*.49,h*.643,r*.113);
     for(let f=0;f<6;f++)b.box('gold',gold,x0+(f-2.5)*opening*.081,y+h*.339,midZ+r*.34,opening*.039,h*.577,r*.101);
    }else{
     const powered=b.rnd()
     const glow=powered<.20?.286:powered<.42?.133:powered<.68?.056:.018;
     b.box('fire',tint(0xffad5d,glow),x0,y+h*.452,midZ+r*.17,opening*.751,h*.428,r*.18);
     for(let f=0;f<8;f++)b.box('wood',beams,x0+(f-3.5)*opening*.106,y+h*.452,midZ+r*.29,opening*.039,h*.45,r*.106);
     for(let f=0;f<=6;f++)b.box('wood',beams,x0,y+h*(.228+f*.074),midZ+r*.316,opening*.882,h*.017,r*.091);
     for(const s of sides)b.box('gold',copper,x0+s*opening*.42,y+h*.397,midZ+r*.29,opening*.03,h*.691,r*.09);
    }
   }
  }
 }
 const column=(px,pz,dx,dz,isFront)=>{
  const near=detail&&(isFront||dx),cut=b.siteSeed!=null;
  if(mid){
   b.post('stone',ash,px,y,pz,r*1.39,r*.73,near?16:cut?10:8,r*1.24);
   b.post('gold',copper,px,y+r*.731,pz,1.196*r,r*.396,near?16:cut?10:8);
  }
  const base=mid?y+.88*r:y;
  b.tube('wood',tint(rich,.78+b.rnd()*.29),[[px,base,pz],[px,(base+frontY)*.5,pz],[px,frontY+.34*r,pz]],[r,r*.98,r*.894],near?20:cut?12:9,false,[.56,1,.53]);
  if(near){
   for(const off of [1.164,1.37,1.91])b.post('gold',gold,px,y+off*r,pz,1.042*r,r*.108,10);
   b.post('gold',copper,px,frontY-.59*r,pz,r*1.015,r*.69,11);
   b.post('gold',edge,px,frontY-.71*r,pz,r*1.063,r*.15,11);
  }
  if(mid&&(isFront||level>=2||cut))dougong(b,px,frontY,pz,dx,dz,r,near);
  else b.box('wood',jade,px,(frontY+beamY)*.5,pz,r*2.88,beamY-frontY+.21*r,r*3.41);
 };
 for(const l of sides){
  const zz=z+l*D,xx=x+l*W;
  for(let i=0;i<=n;i++)column(colX(i),zz,0,l,l>0);
  for(let j=1;j<m;j++)column(xx,colZ(j),l,0,false);
  b.box('wood',beams,x,beamY,zz,W*2.37,2.38*r,r*2.4,.42,.82);
  b.box('wood',beams,xx,beamY,z,r*2.39,2.28*r,D*2.54,.42,.85);
  b.box('wood',wax,x,frontY,zz,W*2.2,r*.85,r*1.42);
  if(mid){
   if(b.feature||detail){
     const nR=ceilEven(w/(1.13*r))
     for(let k=0;k<nR;k++){
       const t=2*(k+.5)/nR-1,px=x+.487*w*t
       const lift=Math.min(w,d)*.056*pow(abs(t),5)
       b.tube('wood',k%2?0x573628:0x70422c,[[px,y+h-.951*r+l*l*.33*lift,z+.369*d*l],[px,y+h-.738*r+.72*lift,z+d*.475*l],[px,y+h-.732*r+lift,z+d*.493*l]],[r*.156,r*.186,r*.123],6,true)
     }
   }
   b.box('wood',jade,x,beamY+.31*r,zz+l*2.58*r,W*2.29,1.66*r,r*1.16);
   b.box('gold',gold,x,frontY+.49*r,zz,W*2.19,r*.178,r*1.5);
   b.box('wood',lapis,xx+l*2.31*r,beamY+.23*r,z,r*1.21,r*1.69,D*2.4);
   b.box('wood',beams,xx,frontY,z,r*1.21,r*1.04,D*2.31);
  }
 }
 if(detail){
  const span=W*2/n;
  for(let i=0;i<n;i++){
   const px=colX(i)+span*.5;
   b.box('wood',lapis,px,frontY-.24*r,z+D,span*.684,r*.99,r*1.742);
   b.box('gold',gold,px,frontY-.71*r,z+D,span*.724,r*.108,r*1.861);
   b.box('wood',jade,px,frontY-.18*r,z+D+.912*r,span*.586,r*.73,r*.18);
   for(let a=-2;a<=2;a++)b.orb('gold',gold,px+a*span*.113,frontY-.16*r,z+D+1.012*r,r*(a?.113:.26),r*(a?.113:.26),r*.119,6,3);
   if(i%2===1||i===0||i===n-1)lantern(b,px,frontY-.71*r,z+D+.34*r,r*.58,1);
  }
 }else if(mid){
  for(let i=0;i<n;i+=2)lantern(b,colX(i)+W/n,frontY-r*.42,z+D,r*.62);
 }
}
function towerRoof(b,x,y,z,w,d,h,tile,level){
 roof(b,x,y,z,w,d,h,w*.091,tile,level);
 const scale=min(w,d);
 b.tube('gold',gold,[[x,y+h,z],[x,y+h+scale*.066,z],[x,y+h+scale*.168,z],[x,y+h+scale*.27,z]],[scale*.053,scale*.022,scale*.009,scale*.003],7,true);
 for(let j=0;j<4;j++)b.post('gold',copper,x,y+h+scale*(.071+j*.029),z,scale*(.047-j*.007),.018*scale,6,scale*.018);
}
function baseBlock(b,x,y,z,w,d,h,level=0){
 b.box('stone',stone,x,y-h*.51,z,w,h*.979,d,.416,.88,w+h*.29,d+h*.29);
 b.box('stone',marble,x,y-h*.053,z,w+h*.144,h*.106,d+h*.144);
 if(level)b.box('stone',ash,x,y-h*.178,z,w+h*.091,h*.054,d+h*.091);
}
const palettes=[0x335155,0x36565c,0x44575e,0x294d4d,0x436568,0x37554e,0x4a5658,0x485561];
function palette(b){return tint(palettes[floor(b.rnd()*palettes.length)],.84+b.rnd()*.42);}
function coat(b){return b.rnd()<.74?wax:0x743326;}
// A shallow baosha projects over the main stairs. Side porches terminate
// in the colonnade and bear onto the same podium as the nave.
function returnPorch(b,x,y,z,w,d,h,coat,tile,layout){
 const save=b.rnd;b.rnd=random((0x69014db3^b.siteSeed)>>>0)
 const toned=tint(coat,.728),trim=0x685344
 const Q=w*.01
 const v=z+(d*.321+w*.31)*.5
 function front(cx,ww,depth,high,peak,central){
    const steps=central?4:3,half=ww*.43,outer=v+depth*.367
    for(let s of [-1,1]){
      let a=v+depth*s*.367
      b.box('wood',beams,cx,y+high-.62*Q,a,ww*.935,Q*.738,Q*1.136)
      b.box('wood',0x3d514f,cx,y+high-1.198*Q,a,ww*.885,.465*Q,.814*Q)
      b.box('gold',copper,cx,y+high-1.421*Q,a,ww*.889,.074*Q,.848*Q)
      for(let i=0;i<=steps;i++){
        if(i===2&&central)continue
        const t=central?[-1,-.61,0,.61,1][i]:(2*i/steps-1),px=cx+half*t
        b.post('stone',ash,px,y,a,Q*.661,.592*Q,10,.572*Q)
        b.post('wood',toned,px,y+.58*Q,a,Q*.417,high-.961*Q,10,.363*Q)
        b.post('gold',copper,px,y+.658*Q,a,.452*Q,.216*Q,9,.452*Q)
        for(let j=0;j<3;j++){
          const u=y+high+(-1.836+.314*j)*Q
          b.box('wood',j===1?0x486563:0x674027,px,u,a+s*j*.207*Q,(1.063+.581*j)*Q,.281*Q,Q*(1.018+.377*j))
        }
        b.tube('wood',trim,[[px,y+high-3.45*Q,a],[px,y+high-2.076*Q,a+1.293*Q*s],[px,y+high-.83*Q,a+1.86*Q*s]],[.273*Q,.187*Q,.174*Q],6,true)
      }
    }
    roof(b,cx,y+high,v,ww,depth,peak,ww*(central?.454:.314),tint(tile,.933),0)
    for(let i of [-1,1]){
       const px=cx+i*.337*ww
       lantern(b,px,y+high-1.33*Q,outer+.7*Q,.492*Q,0)
    }
    if(central){
       b.box('wood',trim,cx,y+high-1.625*Q,outer+.56*Q,ww*.295,2.49*Q,.248*Q)
       b.box('wood',0x183237,cx,y+high-1.655*Q,outer+.708*Q,ww*.275,2.097*Q,.132*Q)
       for(let s of [-1,1])b.box('gold',copper,cx,y+high-1.64*Q+s*1.053*Q,outer+.778*Q,ww*.286,.08*Q,.056*Q)
    }
 }
 if(layout!==2)front(x,w*(layout===1?.412:.336),w*.218,.523*h,.158*h,true)
 if(layout===1||layout===2)for(let s of sides)front(x+s*w*.329,w*.228,w*.177,h*.428,h*.182,false)
 if(layout===3){
   for(let s of sides){
     for(let i=-2;i<=2;i++){
       const u=x+s*.406*w,a=z+i*.115*d
       b.post('wood',toned,u,y,a,.473*Q,h*.438,11,.393*Q)
       b.post('stone',ash,u,y,a,.713*Q,.694*Q,12,.559*Q)
     }
     b.box('wood',beams,x+s*.406*w,y+h*.418,z,1.22*Q,1.198*Q,d*.611)
     roof(b,x+s*.388*w,y+.453*h,z,w*.178,d*.686,h*.108,w*.106,tile,0)
   }
 }
 b.rnd=save
}

function hall(b,x,y,z,w,style='hall',level=0,floors=0){
 const tile=palette(b),paint=coat(b);
 if(style==='gate'||style==='pavilion'){
  const gate=style==='gate',h=w*(gate?.455:.31),d=w*(gate?.49:.827);
  frame(b,x,y,z,w,d,h,3,2,true,level,paint);
  roof(b,x,y+h,z,w,d,w*(gate?.158:.199),w*(gate?.446:.21),tile,level);
  return;
 }
 if(style==='tower'){
   const n=floors||5+2*floor(b.rnd()*2);
   const ticket=b.siteSeed??(x*3901+z*5903+y*17+w*9)
   timberTower(b,x,y,z,w,n,ticket,b.siteSeed!=null)
   return;
 }
 const d=w*(.526+b.rnd()*.11),h=w*(.182+b.rnd()*.043),double=style==='hall';
 frame(b,x,y,z,w,d,h,double?7:5,3,false,level,paint);
 if(double){
  const site=b.siteSeed!=null,layout=site?abs((b.siteSeed^((b.siteSeed*241)>>>7))|0)%4:0
  const outside=site?[.566,.473,.659,.521][layout]:.583
  roof(b,x,y+h,z,w,d,.076*w,w*outside,tile,level,.43);
  const h2=y+h+.043*w;
  frame(b,x,h2,z,w*.823,d*.86,w*.115,5,3,false,level>=2?1:0,paint);
  const upper=site?[.396,.317,.566,.439][layout]:.46
  roof(b,x,h2+.115*w,z,w*.86,d*.88,.118*w,w*upper,tile,site?1:level===1?0:level);
  if(site&&b.feature)returnPorch(b,x,y,z,w,d,h,paint,tile,layout);
 }else roof(b,x,y+h,z,w,d,w*.133,w*.537,tile,level);
}
export function temple(scene,x,y,z,width,style='hall',seed=1){
 const b=new Builder(seed),w=100,d=style==='tower'?w*.956:w*.663;
 b.siteSeed=seed; b.worldScale=width/100; b.courtWidth=width;
 b.feature=featured(x,z)||(z===-1350&&x===47);
 if(style==='hall'||style==='tower')siteCourts(b,x,y,z,width,style,seed);
 baseBlock(b,0,6,0,w*.968,d,24,1);
 hall(b,0,6,0,w,style,style==='tower'?0:1,style==='tower'?[4,5,5,6][abs(seed|0)%4]:5);
 const g=b.flush(scene,'山间 · '+style);
 g.position.set(x,y,z);g.scale.setScalar(width/100);return g;
}




// A precinct of concentric service courts. Pavilions and side streets mediate
// between the monumental axis and houses on the ordinary 12–18 m plots.
export function imperialWard(scene){
 const b=new Builder(571883),r=b.rnd;
 const groundY=2.4;
 function forecourt(x,z,w,depth,y){
   b.box('stone',0x9b9282,x,y-.46,z,w,.916,depth);
   for(let k=-1;k<=1;k++){
      const W=k===0?w*.136:w*.194
      b.box('stone',k?0xa69d8b:0xbfb5a4,x+w*k*.199,y+.04,z,W,.112,depth-.1)
   }
 }
 function cloister(x,z,z0,scale=1,level=2.77){
   const d=abs(z-z0),mid=(z+z0)*.5
   b.box('stone',0x8c8272,x,level-.808,mid,14.43*scale,1.79,d)
   gallery(b,x,level+.083,mid,d,9.16*scale,true,true)
   for(const sign of sides)rail(b,[x+sign*6.46*scale,level+.09,z],[x+sign*6.46*scale,level+.09,z0],.47,false)
 }
 function pavilion(x,z,w,h=2.97,style='pavilion',rich=0){
   const d=w*(style==='gate'?.462:style==='hall'?.561:.784)
   b.box('stone',ash,x,h-.906,z,w*.937,1.89,d)
   hall(b,x,h+.046,z,w,style,rich)
 }
 function gatewall(x,z,w,y=2.4){
   for(let s of sides){
     const mid=x+(w+19)*.25*s,dx=w*.5-9.5
     b.box('stone',0x9a886f,mid,y+2.58,z,dx,5.72,4.69)
     b.box('stone',0x686961,mid,y+.62,z,dx,1.381,6.37)
     b.box('wood',0x732c23,mid,y+6.11,z,dx,1.687,3.94)
     b.box('tile',0x38494b,mid,y+7.296,z,dx,.818,6.618)
     for(let k=0;k<5;k++)b.box('stone',0xaaa496,x+s*(10.+(k+.46)*dx/5),y+2.94,z,1.77,6.5,5.252)
   }
   pavilion(x,z,42.56,3.02,'gate')
 }
 function approach(x,z,w,step){
    const y=groundY+w*.06,l=w*.3315
    stair(b,x,y,z+l,w*.359,y-groundY,max(9,w*.114),false)
    for(const s of sides){
       stair(b,x+s*w*.329,y,z+l,w*.092,y-groundY,max(7,w*.082))
       rail(b,[x+s*w*.488,y,z+l],[x+s*w*.441,y,z-l],.729,false)
       for(const u of [[.051,.251],[.391,.461]])rail(b,[x+s*w*max(.192,u[0]),y,z+l],[x+s*w*u[1],y,z+l],.641)
    }
 }
 approach(-402,-425,259);approach(-402,-226,145)
 forecourt(-402,-299,315,77,2.856)
 forecourt(-402,-152,176,56,2.845)
 forecourt(-402,-97,241,48,2.865)
 for(const sign of sides){
   const X=-402+sign*167
   cloister(X,-422,-145,1.01)
   for(let k=0;k<4;k++){
     const z=-409+k*81.66
     pavilion(X,z,24+k%2*4,3.19,k===0?'gate':'pavilion')
     if(k<3&&sign>0)pavilion(X+27.,z+33.,29.32,2.92,'hall')
   }
   gallery(b,-402+sign*124,-.04+3.1,-302,86,10.413,false,true)
   for(const [z,w] of [[-253,56],[-195,49]]){
      const a=-402+sign*118
      atRightAngles(b,a,z,()=>pavilion(0,0,w,3.421,'hall'))
   }
   for(const z of [-270,-176])gallery(b,-402+sign*124,3.2,z,69,7.641)
   pavilion(-402+sign*116,-132,46,3.15,'hall')
   for(const k of [0,1]){
     const x=-402+sign*(81+69*k)
     cloister(x,-170,-76,.87)
   }
   for(let i=0;i<7;i++){
     const x=-402+sign*(32+11*r()),z=-157+i*9.32
     gardenTree(b,x,2.86,z,10+r()*8,i===2||i===5,i===3?2:0)
   }
   for(let i=0;i<9;i++){
      const z=-424+i*33,x=-402+sign*(141+r()*13)
      gardenTree(b,x,2.8,z,14+9*r(),i%4===0)
   }
 }
 gatewall(-402,-73,337)
 for(let s of sides){
   pavilion(-402+s*166,-73,37,3.72,'hall')
   pavilion(-402+s*57,-106,22.45,3.271,'pavilion')
 }
 // Side compounds with shrines, workshops and paired bell drums.
 for(const [x,z,w] of [[327,-276,136],[486,-372,88],[-985,145,102],[-880,389,56],[520,436,90],[955,696,123],[-955,1163,34]]){
    const tower=w===88||w===56
    const d=tower?w*.479:w*.332
    if(!tower)approach(x,z,w)
    forecourt(x,z+d+w*.351,w*1.24,w*.707,2.72)
    const r0=w*.646
    const y=groundY+.37
    for(let s of sides){
      cloister(x+s*r0,z-d,z+d+w*.63,.72,y)
      pavilion(x+s*r0,z+d+w*.653,min(29,w*.259),y+.09)
      if(w>65)pavilion(x+s*r0,z-d,w*.245,y+.414,'hall')
      if(w>65)atRightAngles(b,x+s*w*.398,z+d+w*.374,()=>pavilion(0,0,w*.296,y+.111,'hall'))
      for(let i=0;i<4;i++){
        gardenTree(b,x+s*(r0+4+r()*4),y,z-d*.8+(i/4)*w,8+r()*9,false,i===2?2:0)
      }
    }
    if(w>64)gatewall(x,z+d+w*.62,r0*2)
 }
 b.flush(scene,'京畿 · 太庙、官署与里坊')
}

// Stone courts. Rails and stair strings follow the same inclination as each
// flight. Continuous capped walls break into landings in front of every stair.
function rail(b,a,c,q=1,detail=false,material='stone'){
 // A stone parapet's handrail stays near a standing adult's waist.
 const q0=q;
 q=min(.417,.321+q0*.075)
 const d=sub(c,a),l=len(d),n=max(1,round(l/(q*(detail?5.84:8.4))));
 const wood=material==='wood',p=(t,y)=>plus(plus(a,mul(d,t)),[0,y*q,0]);
 const paint=wood?wax:marble;
 b.tube(material,paint,[p(0,2.493),p(1,2.493)],q*.307,6,true);
 b.tube(material,wood?beams:ash,[p(0,.72),p(1,.72)],q*.354,6,true);
 for(let i=0;i<=n;i++){
  const u=p(i/n,1.383);
  b.box(material,paint,...u,q*.692,2.776*q,q*.692,.55,1,q*.884,q*.884);
  if(detail){
   b.box(material,wood?copper:ash,...p(i/n,2.916),1.15*q,.32*q,1.15*q);
   b.post(wood?'gold':'stone',wood?gold:marble,...p(i/n,3.06),q*.437,q*.578,8,q*.195);
   if(i!==n)for(const sign of [-.164,.164])b.box(material,wood?wax:ash,...p((i+.5+sign)/n,1.5),q*.416,q*1.486,q*.421);
  }
 }
}
function stair(b,x,y,z,w,rise,run,royal=false){
 const count=max(2,round(rise/(royal?.191:.187))),jump=rise/count,step=run/count;
 const randomLane=random(139+z*15);
 const W=w/2;
 b.box('stone',stone,x,y-.5*rise,z+run*.022,w+2.8,rise,2+run*.044);
 for(let i=0;i<count;i++){
  const back=z+i*step,py=y-jump*i;
  const A=[x-W,py,back+step],B=[x+W,py,back+step];
  if(royal){
   // Two procession paths polish the noses. Soil darkens the edges below the
   // handrail and in the bed between each pair of adjacent blocks.
   const blocks=13+floor(z*.7)%4;
   const travel=t=>Math.exp(-(((abs(t)-.529-.136*sin(z*.061+t*2.13)-.049*cos(back*.087))/(.159+.039*sin(z*.153+t)))**2));
   for(let j=0;j<blocks;j++){
    const a=j*2/blocks-1,c=(j+1)*2/blocks-1;
    const m=travel(a),n=travel(c);
    const l=x+a*W,r=x+c*W;
    const p=py-m*.036,q=py-n*.036;
    const edgeA=[l,p,back+step-.056],edgeB=[r,q,back+step-.056];
    const r0=[l,p-.049,back+step],r1=[r,q-.049,back+step];
    const wind=.872+.117*cos(z*.064+i*1.342)+.072*sin(back*.347+1.4*sin(z*.374))-.061*cos(l*.153+i*.073);
    const tintA=wind+m*.125-.243*abs(a)**8,tintB=wind+n*.118-.244*abs(c)**8;
    const tone=.794+randomLane()*.287-.178*cos(l*.124+back*.087);
    b.quad('stone',tint(0xe9e5d7,tone),edgeA,edgeB,[r,q,back],[l,p,back],[tintA,tintB,tintB*.527,tintA*.527]);
    b.quad('stone',0xb6ad9c,r0,r1,edgeB,edgeA,[tintA*.731,tintB*.731,tintB,tintA]);
    b.quad('stone',tint(0x8e8a78,tone),[l,p-jump,back+step],[r,q-jump,back+step],r1,r0,[tintA*.38,tintB*.38,tintB*.731,tintA*.731]);
   }
  }else{
   b.quad('stone',tint(0xf0ead5,.934+.075*b.rnd()),A,B,[x+W,py,back],[x-W,py,back],[1,1,.68,.68]);
   b.quad('stone',ash,[x-W,py-jump,back+step],[x+W,py-jump,back+step],B,A,[.61,.61,.942,.942]);
  }
 }
 const slope=(s,h)=>[[x+s,y+h,z],[x+s,y-rise+h,z+run]];
 for(const sign of sides){
  for(const k of (royal?[W,W*.218]:[W])){
   const px=k*sign;
   b.tube('stone',ash,slope(px,-.046),k===W?.444:.713,8,true);
   if(k===W)rail(b,...slope(px,.188),1.03,royal);
  }
  if(sign<0)b.quad('stone',ash,[x-W,y-rise,z+run],[x-W,y-rise,z],[x-W,y,z],[x-W,y,z+step]);
  if(sign>0)b.quad('stone',ash,[x+W,y-rise,z],[x+W,y-rise,z+run],[x+W,y,z+step],[x+W,y,z]);
 }
 if(royal){
  const a=W*.207;
  b.quad('stone',0xc1bdac,[x-a,y-rise+.59,z+run],[x+a,y-rise+.59,z+run],[x+a,y+.59,z],[x-a,y+.59,z]);
  for(const sign of sides){
   const points=[];
   for(let i=0;i<=24;i++){
    const t=i/24;
    points.push([x+sign*a*(.52+.29*sin(10*pi*t)),y+.71-t*rise,z+t*run]);
   }
   b.tube('stone',marble,points,.611,5,true);
  }
  // A series of roundels aligned with the slope of each carved stone ramp.
  const panels=run>47?3+(Math.floor(z*.033)%2):2
  for(let k=0;k<panels;k++){
   const mid=(k+.5)/panels;
   const size=3.45+1.012*cos(z*.361+k*2.3)
   const petals=5+Math.floor(z*.317+k)%4
   const q=[];
   for(let i=0;i<=28;i++){
    const ang=i*tau/28,ringR=size*(1.+.183*sin(petals*ang)), t=mid+(ringR*1.19/run)*sin(ang);
    q.push([x+ringR*cos(ang),y+.98-t*rise,z+t*run]);
   }
   b.tube('stone',0xe6dbbf,q,.49,5);
   const p=[x,y+1.32-rise*mid,z+run*mid];
   b.orb('stone',0xdbd3b4,...p,2.18,1.73,2.18,8,4);
  }
 }
}
function candle(b,x,y,z,h){
 h=min(6.84,h*.592)
 const r=h*.072;
 b.box('stone',ash,x,y+r*.51,z,2.87*r,r*1.03,2.87*r,.72,1,3.77*r,3.77*r);
 b.post('gold',copper,x,y+r,z,r*.97,h*.564,6,r*.62);
 b.post('gold',gold,x,y+h*.62,z,r*1.93,r*.522,6,r*1.5);
 b.post('fire',tint(0xffad56,.84+.43*cos(x*y)),x,y+h*.652,z,r*1.164,h*.154,6);
 b.post('gold',gold,x,y+h*.799,z,r*2.011,h*.098,6,r*.4);
 b.post('gold',gold,x,y+h*.897,z,r*.47,h*.111,6,r*.014);
}
function stairCourt(b){
 // Both the depth and the spacing decrease towards the throne.
 const levels=[
  [10,630,298,38],[25,574,339,43],[47,514,405,50],[71,345,476,53],
  [96,264,537,49],[119,192,466,60],[143,133,392,52],[166,72,309,58],[190,9,265,64]
 ];
 let by=0;
 for(let i=0;i<levels.length;i++){
  const [top,front,half,gap]=levels[i],depth=front+393,h=top-by,loc=(front-393)/2;
  baseBlock(b,0,top,loc,half*2,depth,h,i>1);
  if(i>0&&i<=4)b.box("stone",stone,0,by*.5-.25,loc,half*2+h*.311,by+.51,depth-1.36,.3,.77,half*2+12,depth+1);
  const run=min(2*h,(i?levels[i-1][1]-front:44)-8);
  stair(b,0,top,front,gap*2,h,run,i>=2);
  if(i>=2)terracePaving(b,top,front,i===8?-68:levels[i+1][1],half,gap);
  for(const s of sides){
   rail(b,[s*(gap+1),top,front],[s*half,top,front],1.1,i===8||i===7||i===5);
   const back=i>2?min(front+9,175):0;
   if(front>back)rail(b,[s*half,top,front],[s*half,top,back],1.06);
   if(i===8)rail(b,[s*half,top,front],[s*half,top,-385],1.14);
   candle(b,s*(gap+6),top,front-5,i<5?13:16);
   const divisions=[6,4,7,5,7,4,6,4,5][i];
   for(let j=0;j<divisions;j++){
    const width=(half-gap)/divisions,xx=s*(gap+width*(j+.493));
    const levelTone=i%3===0?0xc3b8a0:i%3===1?0xb9b9ad:0xc3c2b7;
    b.box('stone',levelTone,xx,by+h*.438,front+h*.052,width*.904,h*.59,1.24,.56,.79);
    const pillarX=s*(gap+width*(j+.935));
    b.box('stone',marble,pillarX,by+h*.476,front+h*.077,4.72,h*.811,3.65,.59,.88,7.61,5.11);
    b.box('stone',0xd6cebc,pillarX,by+h*.834,front+h*.112,7.42,1.703,5.31);
    if(i>2&&(j+i)%3===(i*2)%3){
     const mount=[xx,by+h*.493,front+h*.121];
     b.orb('stone',0xb5b2a1,...mount,4.15,4.15,1.5,10,5);
     const ring=Array.from({length:17},(_,n)=>plus(mount,[(3.72+.9*sin(i*1.33))*cos(n*pi/8),(4.05+.6*cos(i*1.33))*sin(n*pi/8),1.16]));
     b.tube('stone',marble,ring,.62,5);
     b.orb('gold',copper,xx,by+h*.493,front+h*.121+1.11,1.67,1.69,1.06,6,4);
    }
   }
   b.box('stone',0x8f907f,s*(half+gap)*.5,by+h*.156,front+h*.149,half-gap,1.22,1.38);
   b.box('stone',0xd1cbb9,s*(half+gap)*.5,by+h*.179,front+h*.151,half-gap,.68,1.88);
  }
  by=top;
 }
 for(const sign of sides)for(let k=0;k<5;k++){
  const x=sign*(77+k*35);
  candle(b,x,190,-14,13);
  if(k===1||k===4){
   b.post('stone',marble,x,190,-23,4.58,8,8,3.92);
   b.post('gold',copper,x,198,-23,3.02,15.23,9,2.146);
   b.post('gold',gold,x,213.23,-23,2.14,9.23,9,6.95);
   b.orb('gold',edge,x,220.26,-23,7.56,2.16,7.56);
  }
 }
}
function terracePaving(b,y,front,back,half,gap){
 const rng=random(y*7919),w=min(336,half-1);
 const rows=max(1,round((front-back)/(y>150?5.9:7.6)));
 for(let row=0;row<rows;row++){
  const z0=mix(back,front,row/rows),z1=mix(back,front,(row+1)/rows);
  let left=-w;
  while(left<w){
   const right=min(w,left+7.6+rng()*9.8);
   const lane=(left+right)*.5,edge=max(0,1-min(z0-back,front-z1)/13);
   const wear=Math.exp(-(((abs(lane)-gap*.54)/13)**2));
   const weather=.112*sin(lane*.1+.078*z1)+.139*cos(z1*.157-.101*lane);
   const level=(.783+.174*rng()+weather+.104*wear)*(1-edge*.156);
   const pigment=rng()<.13?0xcdbfa7:rng()<.3?0xe0d8c9:0xdad9d0;
   if(right-left>.3){
    const h=y+.126+rng()*.036;
    const l=left+.04,r=right-.063,near=z1-.061,far=z0+.072;
    // A chamfer catches the moving highlight along the outside edge.
    b.quad('stone',tint(pigment,level),[l,h,near],[r,h,near],[r,h,far],[l,h,far],
          [.91+.18*rng(),1.07,1,.93],36);
    b.quad('stone',tint(0xdcd4c5,level),[l,y,z1],[r,y,z1],[r,h,near],[l,h,near],[.64,.64,1.1,1.1]);
   }
   left=right;
  }
 }
 for(const side of sides){
  // Leaves lodge on the leeward side of the landing rails, and against
  // the stair cheek. Larger, muted piles give way to single curled leaves.
  const n=11+floor(rng()*6);
  for(let j=0;j<n;j++){
   const along=j>=4;
   const x0=side*(along?mix(gap+6,w-11,rng()):gap+2.8+rng()*4.8);
   const z0=along?front-3.4-rng()*3.1:back+12+rng()*19;
   const color=[0x997245,0xe3a044,0xb08b47,0x91613b,0x957030];
   const rad=2.8+rng()*6;
   for(let i=0;i<34;i++){
    const a=tau*rng(),r=rad*rng()**1.6;
    const x=x0+(along?1.76:.62)*cos(a)*r,z=z0+(along?.44:1.4)*sin(a)*r;
    if(z>front-1||z<back+.5||abs(x)>w-2)continue;
    const size=.29+rng()*.74;
    const angle=tau*rng(),d=[size*cos(angle),0,size*sin(angle)],e=[-.62*d[2],.24*size,.62*d[0]];
    const p=[x,y+.208+rng()*.13,z];
    b.quad('leaf',color[floor(rng()*color.length)],sub(p,d),plus(p,e),plus(p,d),[x-e[0],p[1]+.057,z-e[2]],[.37,.88,1,.69]);
   }
  }
 }
}
// Southern threshold of the sky court. The pedestrian passage under the drum
// deck remains eight bays wide; the approach is visible all the way from the river.

// This return gallery is seen along the axis of the heavenly river. The
// landing, post feet and the two cantilevered tiers meet the east pier.
function eastWatch(b){
 const saved=b.rnd;b.rnd=random(318947)
 const x=-6,z=719,wood=0x6b3927,face=0x79412c
 const cut=0x7e7461,trim=0x9b7947
 const lightMark=b.lights?.length||0
 atRightAngles(b,x,z,()=>{
    // Broken ashlar plinth with battered buttresses on the exposed cliff.
    for(let j=0;j<15;j++){
       let X=(j-7)*7.241
       let shade=[0x908475,0x948572,0x786d60,0x847561,0x9b917d][floor(5*b.rnd())]
       b.box('stone',shade,X,18.327,69.71,7.26,40.86,7,.42,.851,8.13,12.146)
       for(let m=0;m<8;m++){
         const A=37.167-m*4.728
         b.box('stone',tint(shade,.764+b.rnd()*.37),X,A,73.14+.323*m,7.112,4.671,1.26,.499,.948,7.156,1.781)
       }
       if(j%3===1){
         b.box('stone',cut,X,18.4,73.8,3.48,41.26,3.143,.44,.91,5.216,10.732)
         for(let a=0;a<4;a++)b.box('stone',a%2?0xa69473:0x887969,X,35.7+.88*a,74.32,3.662+.435*a,.966,4+.612*a)
       }
    }
    function facade(Y,length,offset,h,depth,bays,baseW,extended,hang){
      let reach=offset+depth,step=length/bays
      b.box('wood',beams,0,Y-1.24,offset+depth*.462,length+2.8,2.784,depth*1.23)
      b.box('wood',wood,0,Y-.65,reach-.236,length+3.31,1.417,1.344)
      b.box('stone',0xa49983,0,Y-.088,offset+depth*.51,length+3.3,.343,depth*1.127)
      const wall=offset+.941
      for(let i=0;i<=bays;i++){
        const X=(i-bays*.5)*step
        b.tube('wood',0x503226,[[X,Y-5.861,offset-1],[X,Y-2.36,reach-.53]],[.563,.743],8,true)
        b.post('stone',ash,X,Y,reach-1.58,.73,.81,10,.566)
        b.post('wood',tint(face,.761+.328*b.rnd()),X,Y+.71,reach-1.58,.519,h-1.57,12,.469)
        b.post('gold',trim,X,Y+.823,reach-1.58,.55,.271,9,.539)
        b.post('wood',wood,X,Y,wall,.553,h,9,.527)
        for(let k=0;k<3;k++)b.box('wood',k===1?0x394b49:wood,X,Y+h-2.412+.462*k,reach-1.17+.517*k,1.62+.756*k,.417,1.56+.734*k)
        if(i===bays)break
        const u=X+step*.5,lit=b.rnd()
        b.box('wood',wood,u,Y+h*.154,wall,step,.319*h,.628)
        b.box('wood',lit<.219?0x805132:0x2a211c,u,Y+h*.618,wall,.987*step,h*.628,.514)
        for(let k=0;k<6;k++)b.box('wood',wood,u+(k-2.5)*step*.141,Y+h*.595,wall+.385,.179,.564*h,.261)
        for(let k of [.33,.63,.82])b.box('wood',k===.33?0x946137:0x6b432f,u,Y+h*k,wall+.358,step,.286,.481)
        if(extended){
          b.box('wood',0x514339,u,Y+h*1.197,offset+.51,step,h*.459,.389)
          for(let k=-1;k<=1;k++){
             b.box('wood',0x211b18,u+k*.276*step,Y+h*1.211,offset+.78,.236*step,h*.257,.264)
             b.box('wood',0x78412a,u+k*.276*step,Y+h*1.211,offset+.942,.23,h*.298,.142)
          }
        }
        if((i+hang)%3===1)lantern(b,u,Y+h-1.661,reach-.383,.712,0)
      }
      for(let [delta,height,clr] of [[.38,.536,wood],[1.032,.45,0x365051],[1.528,.326,beams]])
        b.box('wood',clr,0,Y+h-delta,reach-.713,length+3.876,height,1.773)
      rail(b,[-length*.506,Y+.044,reach+.47],[length*.506,Y+.044,reach+.47],1,true,'wood')
      roof(b,0,Y+h,offset+.435*depth,length+9.31,1.767*depth,.325*depth,length*baseW,0x3a504e,1)
    }
    facade(41.75,103.6,67.34,15.81,10.315,11,.63,true,0)
    facade(65.76,98.3,65.85,12.74,10.146,11,.71,false,1)
    facade(93.13,84.3,20.68,21.9,20.24,9,.548,true,2)

 })
 for(let k=lightMark;k<(b.lights?.length||0);k++){
   let p=b.lights[k],u=p[0];p[0]=x+p[2];p[2]=z-u
 }
 b.rnd=saved
}
function zenithGate(b){
 eastWatch(b)
 const x=-103,z=719;
 const randomize=random(630921)
 for(const side of sides){
   const px=x+side*97
   b.box('stone',0xaa9d88,px,19.23,z,136,41.5,106,.63,1,146,112)
   b.box('wood',0x8a4134,px,63,z,124,47.7,92,.76,1,137,99)
   b.box('stone',ash,px,41,z,141.33,4.87,109.6)
   b.box('stone',stone,px,86,z,136,4.07,101.36)
   for(let a of [-1,1]){
     const Z=z+a*52
     for(let k=0;k<8;k++){
       const X=px+(k-3.5)*16.25
       b.post('wood',tint(wax,.713+.56*randomize()),X,4,Z,2.793,84.,9,2.53)
       b.post('gold',copper,X,77,Z,3.113,2.463,8)
       b.post('gold',brassLite(),X,61,Z,2.918,.484,8)
       b.box('wood',lapis,X,83,Z,10,5,5)
     }
     rail(b,[px-64,40.5,Z],[px+64,40.5,Z],1.19,true)
   }
   const p=x+side*184
   const offset=side<0?29.6:3.27
   b.box('stone',0xab9c86,p,9,z-offset,40,23,57,.72,1,55,74)
   hall(b,p,20,z-offset,61,'tower',0,4)
   for(let j=0;j<2;j++){
     const cx=p+side*(97+j*89)
     let Z=z-(side>0?83+44*j:67+23*j)
     b.box('stone',ash,cx,4,Z,69,11,61)
     hall(b,cx,9,Z,j?58:78,j?'pavilion':'hall',0)
   }
   const angle=side<0?59:80
   gallery(b,p+side*74,3,z-angle,129,14,false,true)
 }
 function brassLite(){return 0xac8143}
 b.box('wood',tint(beams,.89),x,86,z,339,9,108)
 b.box('stone',marble,x,91,z,344,4,113)
 for(const s of sides){
    rail(b,[x-169,93,z+s*56],[x+169,93,z+s*56],1.18,true)
    b.tube('gold',gold,[[x-173,84,z+s*51],[x+173,84,z+s*51]],1.1,7)
 }
 frame(b,x,93,z,339,126,57,9,3,false,1,0x893725)
 roof(b,x,150,z,349,134,32,212,teal,2,.49)
 frame(b,x,164,z,292,104,39,7,3,false,1,0x962f18)
 roof(b,x,203,z,306,117,24,169,0x4b7471,2,.46)
 frame(b,x,218,z,241,103,29,7,3,true,1)
 roof(b,x,247,z,259,112,55,117,0x496963,2)
 for(const s of sides){
   for(let i=0;i<4;i++){
     const X=x+s*(22.41+i*27.5);
     b.post('gold',edge,X,209,z+42,1.83,9.94,6,1.13)
     b.orb('gold',gold,X,220,z+42,2.36,2.74,2.36,7,4)
   }
 }
}
function greatHall(b){
 const x=0,y=190,z=-190,tile=0x34545a;
 frame(b,x,y,z,490,275,72,11,7,false,2,0xaa341f);
 roof(b,x,y+72,z,490,275,34,310,tile,2,.431);
 frame(b,x,y+92,z,435,221,46,11,5,false,2,0x9d2d17);
 roof(b,x,y+138,z,438,229,63,211,0x33545c,2);
 // External gallery and the bronze balustrade below the clerestory.
 const level=y+100;
 b.box('wood',beams,x,level-1.91,z,367,4.57,181);
 b.box('gold',gold,x,level-.34,z,368,.685,182);
 for(const side of sides){
  rail(b,[-182,level,z+89*side],[182,level,z+89*side],1.3,true,'wood');
  rail(b,[side*182,level,z+89],[side*182,level,z-89],1.3,false,'wood');
 }
 // Triple porches. An unlettered jade lunette sits under the central eave.
 for(const k of [-1,0,1]){
  const cx=k*107,wd=k?81:113;
  frame(b,cx,y,-77,wd,65,k?48:52,3,2,true,1);
  roof(b,cx,y+(k?48:52),-77,wd,65,k?10.7:13.22,wd*.47,0x39585c,1);
 }
 b.box('gold',gold,0,y+116,z+82,24,27,1.67);
 b.box('wood',0x153853,0,y+116,z+83,22.45,25.5,1.04);
 b.orb('gold',gold,0,y+116,z+83.55,7.22,7.22,1.37,18,8);
 b.orb('wood',lapis,0,y+116,z+84.37,6.29,6.29,1.22,18,8);
 for(let i=0;i<8;i++){
  let a=i*pi*.25;
  b.tube('gold',gold,[[0,y+116,z+85.12],[7*cos(a),y+116+7*sin(a),z+85.12]],.58,6);
 }
}
function watchTower(b){
 const x=286,z=425;
 baseBlock(b,x,65,z,146,132,18,1);
 stair(b,x,65,z+66,43,18,20);
 frame(b,x,65,z,148,135,63,5,5,false,1);
 roof(b,x,128,z,148,135,22,84,0x264e52,1,.524);
 frame(b,x,140,z,135,125,47,5,5,false,1);
 roof(b,x,187,z,136,125,20,76,0x2c5055,1,.523);
 frame(b,x,198,z,124,114,58,5,5,false,2);
 roof(b,x,256,z,124,114,27,51,0x34585b,3);
 for(const [alt,half] of [[148,57],[207,51]]){
  b.box('wood',beams,x,alt-1,z,half*2,2,half*1.83);
  for(const s of sides){
   rail(b,[x-half,alt,z+s*half*.912],[x+half,alt,z+s*half*.912],.92,true,'wood');
   rail(b,[x+s*half,alt,z-half*.912],[x+s*half,alt,z+half*.912],.92,true,'wood');
  }
 }
}



// A branch is swept along a Catmull–Rom centreline. Large boughs carry gnarls
// and following roots, the tips fork out into flattened, overlapping sprays.
function bough(b,pts,widths,segments,resolution,pigment){
 if(resolution>20){segments*=3;resolution=53;}
 else if(resolution===13){segments*=2;resolution=19;}
 const p=pts.map(v=>new T.Vector3(...v));
 const curve=new T.CatmullRomCurve3(p,false,'catmullrom',.53);
 const raw=curve.getPoints(segments).map(v=>v.toArray());
 const radii=raw.map((v,i)=>{
  const u=(widths.length-1)*i/segments,j=min(floor(u),widths.length-2);
  return mix(widths[j],widths[j+1],u-j)*(.965+.075*b.rnd());
 });
 // Refine the trunk without changing the seeds that locate its branches.
 const ao=radii.map((v,i)=>.55+.38*min(1,i/4)+.13*b.rnd())
 const points=[],girth=[],shade=[];
 for(let k=0;k<=2*segments;k++){
   const i=k>>1,j=min(i+1,segments),s=k%2*.5;
   const radius=mix(radii[i],radii[j],s)
   points.push(curve.getPoint(k/(segments*2)).toArray())
   girth.push(.69*radius+.155*(radii[max(i-1,0)]+radii[j]))
   shade.push(mix(ao[i],ao[j],s))
 }
 const sides=resolution>22?74:resolution===19?32:resolution===10?16:9;
 b.tube('bark',pigment,points,girth,sides,true,shade,resolution>10?.122:.068);
 if(resolution>10){
   for(let i=1;i<pts.length-1;i++){
     const q=pts[i],r=widths[i];
     b.orb('bark',tint(pigment,.831),...q,r*1.045,r*1.035,r*1.041,19,14)
   }
 }
 if(resolution>=10){
  // Twisted cambium ridges and pockets of shadow follow the branch frame.
  // Ridges die back before the fork itself, leaving windows of exposed bark.
  const rng=random(11453+raw[0][0]*386+raw[0][1]*337+raw[0][2]*67);
  const count=resolution>20?26:resolution===10?5:9;
  const tracks=[];
  let u;
  for(let i=0;i<=segments;i++){
   const t=unit(sub(raw[min(segments,i+1)],raw[max(0,i-1)]));
   if(!u)u=abs(t[0])<.77?east:south;
   const v=unit(cross(t,u));u=cross(v,t);
   tracks.push([u,v]);
  }
  for(let j=0;j<count;j++){
   const phase=(j+rng()*.83)*tau/count, turns=(rng()-.39)*1.76;
   const first=floor(rng()*segments*.53),last=min(segments,first+5+floor(rng()*segments*.76));
   const ridge=[],rr=[],occlusion=[];
   for(let i=first;i<=last;i++){
    const [u,v]=tracks[i],t=i/segments;
    const a=phase+t*turns+.164*sin(i*.29+2.4*phase)+.063*rng();
    const axis=plus(mul(u,cos(a)),mul(v,sin(a)));
    const radial=1+.207*(.58*sin(7*a+.4*i)+.4*cos(5*a-.25*i)+.2*cos(13*a-.3*i));
    const k=max(0,sin(pi*(i-first)/(last-first)));
    ridge.push(plus(raw[i],mul(axis,radii[i]*(radial-.119+.119*sqrt(k)))));
    rr.push(.18+radii[i]*sqrt(k)*(.046+.098*rng()));
    occlusion.push(.38+.54*sqrt(k)+.355*rng());
   }
   const tone=j%3===0?0x392416:j%3===1?0xa0835c:0x796149;
   b.tube('bark',tone,ridge,rr,5,false,occlusion,.17);
  }
 }
}
// Each terminal shoot carries several two-sided fan leaves. Empty space
// between shoots is intentionally open to the sky, even in the deep canopy.
function autumnSprig(b,x,y,z,w,h,d,c,full){
 const rng=random(0x932847^(floor(x*53)+floor(y*271)+floor(z*9121)));
 const s=b.get('spray'),center=[x,y,z];
 const shoots=full?14:7;
 for(let j=0;j<shoots;j++){
  const a=tau*(j/shoots+rng()*.129),r=.35+.71*rng(),height=(rng()-.44)*1.63;
  const tip=[x+w*r*cos(a),y+h*height,z+d*r*sin(a)];
  const elbow=plus(center,[(tip[0]-x)*.48,h*(height*.48-.17),(tip[2]-z)*.48]);
  b.tube('bark',0x73522e,[center,elbow,tip],[.693,.413,.081],6,true);
  const amount=full?15:10;
  for(let l=0;l<amount;l++){
   const t=.16+rng()*.964,angle=a+(rng()-.5)*2.26;
   const off=rng()*.155*w;
   const o=plus(plus(center,mul(sub(tip,center),t)),[off*cos(angle+1.57),h*((rng()-.517)*.526-.12*sin(pi*t)),off*sin(angle+1.57)]);
   const size=w*(full?.067:.104)*(.46+1.416*rng());
   const dx=[sin(angle)*size,(rng()-.44)*size,cos(angle)*size];
   const dz=[cos(angle)*size,(rng()-.42)*size,-sin(angle)*size];
   const normal=unit([cos(a)*.58+rng()-.5,.53+height*.61+rng()-.52,sin(a)*.58+rng()-.5]);
   const lum=(.53+.893*rng())*(.57+height*.289+.46*t);
   const idx=s.v(sub(o,dx),normal,c,0,0,lum*.48);
   s.v(plus(o,dz),normal,c,0,0,lum*.86);
   s.v(plus(o,dx),normal,c,0,0,lum*1.47);
   s.v(sub(o,dz),normal,c,0,0,lum*1.07);
   if(rng()<.234){
      const ridge=s.v(plus(o,mul(normal,size*.411)),normal,c,0,0,lum*1.08);
      s.indices.push(idx,idx+3,ridge,idx+3,idx+2,ridge,idx+2,idx+1,ridge,idx+1,idx,ridge)
   }else s.pair(idx,idx+3,idx+2,idx+1);
  }
 }
}
function foliage(b,k,x,y,z,w,h,d,c,flakes,full){
 const rnd=b.rnd,s=b.get(k);
 const amber=k==='spray', tilt=(rnd()-.5)*(amber?1.32:.7);
 if(amber){
  const exposure=.96+.13*sin(.037*x+.07*z)+.14*cos(.093*y-.04*x);
  c=tint(c,exposure*(1.036+.43*min(1,max(0,(y-281)/225))));
  autumnSprig(b,x,y,z,w,h,d,c,full);
  return;
 }
 const p=(u,v,q)=>[x+w*u,y+h*(v+tilt*u),z+d*q];
 const n=full?11:8,m=full?6:5;
 // Low court shrubs keep a shaded evergreen centre.
 const offsets=Array.from({length:n},()=>.67+rnd()*.39);
 for(let j=0;j<=m;j++){
  const a=(j/m-.5)*pi;
  for(let i=0;i<=n;i++){
   const t=i*tau/n,normal=[sin(t)*cos(a),sin(a),cos(t)*cos(a)];
   const r=(j===0||j===m)?.56:offsets[i%n]*(.291+rnd()*.309);
   const idx=s.v(p(...mul(normal,r)),normal,c,0,0,(.443+.225*normal[1])*(.67+.62*rnd()));
   if(j&&i)s.pair(idx-n-2,idx-n-1,idx,idx-1);
  }
 }
 // Uneven faceted fans, small enough to separate into loose leaves at the rim.
 for(let j=0;j<Math.min(106,38+flakes*2);j++){
  const az=rnd()*tau, t=rnd()*2-1, v=sqrt(max(0,1-t*t)), r=.50+.641*rnd();
  const no=[v*cos(az),t,v*sin(az)],o=p(...mul(no,r));
  const theta=az+tau*(rnd()-.5);
  const size=(full?.056:.128)*w*(.486+1.37*rnd());
  const tangent=[sin(theta)*size,(rnd()-.39)*size,cos(theta)*size];
  const da=[cos(theta)*size,(.88-rnd())*size,-sin(theta)*size];
  const nn=unit(cross(tangent,da));
  const nrm=unit(plus(no,mul(nn,.32)));
  const level=(.81+.43*t-.153*no[0])*(.58+.84*rnd())*(amber?1.31:1);
  const idx=s.v(plus(o,tangent),nrm,c,0,0,level);
  s.v(plus(o,da),nrm,c,0,0,level*.84);
  s.v(sub(o,tangent),nrm,c,0,0,level*.66);
  if(full||j%3===0){
   s.v(sub(o,da),nrm,c,0,0,level*1.04);
   s.pair(idx,idx+1,idx+2,idx+3);
  }else s.indices.push(idx,idx+1,idx+2);
 }
}
function ginkgo(parent){
 const b=new Builder(917242),rnd=b.rnd;
 const trunk=0x674c34;
 const detailRng=random(886111);
 const path=[[0,-12,0],[-23,58,-7],[-3,120,-3],[33,187,5],[21,276,19],[58,343,14],[32,402,22],[73,458,44],[78,512,31]];
 const r=[119,84,62,55,46,34,22,10,1.05];
 bough(b,path,r,34,29,trunk);
 for(let i=0;i<17;i++){
  const a=i*2.4,rr=142+103*rnd(), offset=(rnd()-.5)*.54;
  const pp=path.slice(0,6).map(([x,y,z],j)=>[x+cos(a+j*.336)*r[j]*.87,y,z+sin(a+j*.336)*r[j]*.87]);
  pp[0]=[rr*cos(a+offset),-4,rr*sin(a+offset)];
  pp.splice(1,0,[rr*.77*cos(a+offset),7,rr*.77*sin(a+offset)]);
  bough(b,pp,[3,12,24,16,12,7,2.2],24,10,tint(trunk,.862+.386*rnd()));
 }
 const golds=[0xe5a038,0xe6a136,0xf9b43e,0xf4bb47,0xffc249,0xd98a27,0xfcc250];
 function tuft(q,r){
  for(let j=0;j<3;j++){
   const t=rnd()*tau;
   const pos=plus(q,[cos(t)*r*.598,(rnd()-.42)*.723*r,sin(t)*r*.532]);
   const a=r*(.425+rnd()*.57),c=golds[floor(rnd()*golds.length)];
   foliage(b,'spray',...pos,a,a*(.461+.46*rnd()),a*.723,c,85,true);
   const tip=plus(pos,[cos(t)*.58*a,a*(.09+detailRng()*.53),sin(t)*.543*a]);
   b.tube('bark',0x593622,[q,sub(pos,[0,7,0]),tip],[1.36,.59,.067],5);
   if(j===0){
     for(const dir of [-1,1]){
       const spread=plus(tip,[a*.39*cos(t+dir*1.05),a*.12,a*.43*sin(t+dir*1.05)]);
       const final=plus(spread,[a*.21*cos(t+dir*.67),a*.31,a*.33*sin(t+dir*.67)]);
       b.tube('bark',0x553824,[tip,spread,final],[.579,.359,.088],5);
       autumnSprig(b,...final,a*.38,a*.372,a*.41,tint(c,.92),false)
     }
   }
   if(detailRng()<.63){
    const spur=plus(tip,[a*.66*cos(t+.64),a*(detailRng()-.38),a*.71*sin(t+.64)]);
    b.tube('bark',0x4c3523,[pos,tip,spur],[.82,.56,.183],4);
    foliage(b,'spray',...spur,a*.353,a*.31,a*.29,detailRng()<.68?0xffcc58:0xd98725,31,false);
   }
  }
 }
 const vector=(a,dist,h)=>[cos(a)*dist,h,sin(a)*dist*.78];
 function fork(p,a,w,r,n){
  const h=(.02+.63*rnd())*w;
  const c=plus(p,vector(a-.16,w*.481,h*.26+(.5-rnd())*.27*w));
  const end=plus(p,vector(a,w,h));
  const endShim=plus(end,vector(a+.36,w*.262,w*.087));
  const arch=plus(end,vector(a-.616,w*.41,w*.289));
  b.tube('bark',0x5f4834,[end,endShim,arch],[max(r*.129,.63),.442,.127],7,true);
  if(n===0)autumnSprig(b,...arch,w*.294,w*.196,w*.227,0xd99229,false);
  bough(b,[p,c,end],[r,r*.493,r*.126],7,7,tint(trunk,.652+.48*rnd()));
  if(n||detailRng()<.57){
   const direction=a+(detailRng()-.5)*2.2;
   const pt=plus(c,vector(direction,w*.55,-w*(.07+detailRng()*.323)));
   const tip=plus(pt,vector(direction+.49,w*.334,w*.162));
   const elbow=plus(mul(plus(c,pt),.5),vector(direction+.955,w*.09,w*.043));
   const stub=max(.84,r*.267);
   b.tube('bark',0x462e1c,[c,elbow,pt,tip],[stub,stub*.842,.551,.138],8,true);
   const twig=plus(tip,vector(direction-.43,w*.117,w*.083));
   b.tube('bark',0x765137,[pt,plus(elbow,vector(direction+.28,w*.25,w*.101)),twig],[.477,.346,.119],6,true);
   autumnSprig(b,...twig,w*.138,w*.173,w*.165,0xc98932,false);
   const split=plus(pt,vector(direction-1.1,w*.39,-w*.073));
   b.tube('bark',0x694327,[pt,plus(mul(plus(pt,split),.5),[1.82,1.4,-.86]),split],[.557,.364,.129],6,true);
   if(detailRng()<.44)foliage(b,'spray',...split,11,6,8,0xd28222,36,false);
  }
  if(n){
   fork(c,a+(.43+rnd()*.82),w*.73,r*.53,n-1);
   fork(end,a-.22-rnd()*.79,w*.669,r*.467,n-1);
   fork(end,a+.21+rnd()*.41,w*.526,r*.432,n-1);
  }else{
   tuft(end,25+14*rnd());
  }
 }
 const limbs=[
  [[12,130,5],[-61,190,25],[-145,218,69],[-241,208,93],[-333,243,119],[-407,236,106]],
  [[23,196,4],[112,241,51],[199,224,108],[277,257,133],[340,237,148],[426,262,118]],
  [[22,175,5],[-37,213,-53],[-84,301,-96],[-169,314,-154],[-292,317,-177],[-342,311,-201]],
  [[27,213,17],[106,286,-42],[185,314,-126],[269,310,-212],[319,357,-239]],
  [[20,264,24],[-70,278,42],[-130,345,44],[-233,366,29],[-321,347,15],[-415,347,-21]],
  [[25,251,18],[116,295,32],[209,284,23],[264,329,-18],[368,324,-42],[438,318,-42]],
  [[38,279,29],[11,333,96],[11,356,156],[-81,391,203],[-151,410,266]],
  [[44,320,19],[-19,359,-22],[-68,412,-104],[-142,415,-155],[-180,443,-203]],
  [[49,327,15],[132,364,52],[162,408,121],[244,399,151],[333,412,148]],
  [[48,350,11],[94,395,-66],[130,428,-132],[205,476,-141]],
  [[36,354,19],[-28,405,23],[-118,409,58],[-169,453,77],[-240,472,39]],
  [[48,378,31],[144,427,45],[227,469,9],[267,480,-22]],
  [[47,405,15],[11,467,-5],[-54,486,-37],[-84,506,-78]],
  [[60,439,41],[103,470,91],[164,481,124]],
  [[61,445,30],[69,495,3],[27,526,-47]],
  [[40,416,34],[-12,470,111],[-66,477,176]],
 ];
 for(const [i,points] of limbs.entries()){
  const radius=33-i*1.244,n=points.length;
  const widths=points.map((p,j)=>mix(radius,1.255,(j/(n-1))**1.02));
  bough(b,points,widths,n*5,13,tint(trunk,.79+.36*rnd()));
  for(let j=1;j<n;j++){
   let p=points[j],a=Math.atan2(p[2],p[0]),r=widths[j];
   if(j===1&&i<5)continue;
   const len=i>10?51:66;
   fork(p,a+.61+rnd()*.95,len*(.732+.41*rnd()),r*.66,1);
   fork(p,a-.43-rnd()*1.21,len*(.73+.44*rnd()),r*.612,1);
   if(j===n-1)fork(p,a-.22+rnd()*.44,len*.899,4,1);
  }
 }
 // Twist and roughen the cambium and roots together in tree-local space.
 // The warp is continuous across joins, strongest in the old heartwood.
 const timber=b.get('bark'),data=timber.data;
 for(let i=0;i<timber.n;i++){
  const j=i*11,px=data[j],py=data[j+1],pz=data[j+2];
  const core=max(0,1-(px*px+pz*pz)/79441)*max(0,1-(py-145)/236);
  const strength=.113+min(1,core)*.655;
  const a=.091*px+.074*pz-.063*py,b=.114*pz-.056*py+.078*px;
  const c=.13*py+.174*px+.095*pz;
  const burr=sin(a+cos(c*.431)*1.53),knot=cos(b+.36*sin(c));
  const seam=sin(c+.969*knot)*cos(a*1.795-.31*b);
  const granule=sin(.499*px-.286*py+.351*pz+seam);
  data[j]+=strength*(5.1*burr+2.93*knot+1.26*granule);
  data[j+1]+=strength*(3.84*seam-1.823*knot+.82*granule);
  data[j+2]+=strength*(4.33*knot+3.39*seam+.743*granule);
  const dz=unit([data[j+3]+.26*burr+.171*granule,data[j+4]+.35*seam,data[j+5]+.28*knot-.14*granule]);
  for(let v=0;v<3;v++){
   data[j+3+v]=dz[v];
   data[j+6+v]*=.95+.23*seam+.204*burr+.19*granule;
  }
  data[j+9]+=.117*seam+.096*knot+.037*granule;
  data[j+10]+=.074*burr+.07*granule;
 }
 const tree=b.flush(parent,'千秋 · 银杏');
 tree.position.set(-854,1,-221);
 return tree;
}


function heavens(parent){
 const fixed=new Builder(115),rot=new Builder(214),blue=0x52685c;
 function ring(b,radius,rotations,r,finish,marks=0){
  const e=new T.Euler(...rotations);
  const at=(a,d=0,h=0)=>new T.Vector3((radius+d)*cos(a),h,(radius+d)*sin(a)).applyEuler(e).toArray();
  const arc=(offset,R,C)=>b.tube('gold',C,Array.from({length:113},(_,i)=>at(i*tau/112,offset)),R,8);
  arc(0,r,finish);arc(.78*r,r*.335,edge);
  if(marks){
   arc(-r-2.9,.75,gold);
   for(let i=0;i<marks;i++){
    const a=i*tau/marks;
    b.tube('gold',i%6?gold:edge,[at(a,.25),at(a,-r-(i%6?3:8))],i%6?.585:1.15,5,true);
    if(!(i%24))b.orb('gold',edge,...at(a,r),3.27,3.27,3.27);
   }
  }
 }
 ring(fixed,95,[pi*.433,.262,-.28],2.63,blue,96);
 ring(fixed,92.5,[.056,.22,.04],2.35,copper,48);
 ring(rot,82,[1.229,.968,.16],2.47,copper,48);
 ring(rot,79,[1.57,-.641,.278],2,blue);
 ring(rot,68.5,[.329,.232,.651],1.686,gold,48);
 ring(rot,41,[-.691,0,.217],1.41,copper);
 rot.orb('gold',gold,0,0,0,11,11,11,16,10);
 ring(rot,12,[.08,.59,.44],.679,blue);
 for(const s of sides){
  for(const axis of [[s,0,0],[0,s,0],[0,0,s]]){
   const path=[0,82,91,99,102,120].map(t=>mul(axis,t));
   fixed.tube('gold',gold,path,[.951,1.17,2.65,3.57,4.723,.083],8,true);
   fixed.orb('gold',gold,...mul(axis,93),5.54,5.54,5.54);
  }
  rot.orb('gold',gold,41.2*s,1,0,4.51,4.51,4.51);
 }
 const g=fixed.flush(parent,'太微 · 浑天仪');g.position.set(-430,510,-450);
 const r=rot.flush(g,'黄道 · 白道');
 return t=>{r.rotation.y=.319+t*.057;r.rotation.z=-.59;};
}

export function createPalace(scene){
 const g=new T.Group();g.position.set(-100,1530,-3300);g.name='九重天宫';scene.add(g);
 const b=new Builder(61193);
 stairCourt(b);b.flush(g,'九阶 · 天陛');
 greatHall(b);b.flush(g,'大明 · 正殿');
 watchTower(b);b.flush(g,'东阙 · 观星楼');
 const gate=new Builder(762132);zenithGate(gate);gate.flush(g,'霄汉 · 南天门');
 ginkgo(g);
 courtProcession(b);b.flush(g,'玉阶 · 晨礼');procession(g);
 innerCourts(b);b.flush(g,'丹陛 · 内朝');
 otherCourts(b);b.flush(g,'列宫 · 六署');
 waterGardens(b);b.flush(g,'漪澜 · 仙池');
 pines(b);b.flush(g,'瑶园 · 松风');
 rites(scene,g,Builder,roof,rail,courseAt(-1350))
 const motion=heavens(g);
 return (t,camera)=>motion(t);
}


// Rotate just the geometry emitted by a builder callback; no new draw calls.
function atRightAngles(b,x,z,build){
 const first={};for(const [k,s] of Object.entries(b.streams))first[k]=s.n;
 build();
 for(const [k,s] of Object.entries(b.streams)){
  const d=s.data;
  for(let j=first[k]||0;j<s.n;j++){
   const i=j*11,px=d[i],nx=d[i+3];
   d[i]=x+d[i+2];d[i+2]=z-px;
   d[i+3]=d[i+5];d[i+5]=-nx;
  }
 }
}
function gallery(b,x,y,z,w,h=16,turn=false,pillared=true){
 if(turn){atRightAngles(b,x,z,()=>gallery(b,0,y,0,w,h,false,pillared));return;}
 const d=h*1.26;
 if(pillared){
  for(const s of sides){
   const zz=z+s*d*.32,n=max(3,round(w/h));
   b.box('wood',beams,x,y+.875*h,zz,w,.16*h,.141*h);
   b.box('wood',wax,x,y+.164*h,zz,w,.066*h,.114*h);
   for(let i=0;i<=n;i++){
    const xx=x+(i/n-.5)*w;
    b.box('wood',wax,xx,y+h*.424,zz,h*.123,h*.869,h*.124);
    if(s>0)b.box('wood',jade,xx,y+h*.822,zz,h*.347,h*.188,h*.275);
   }
  }
 }else{
  b.box('wood',0x8e4033,x,y+.46*h,z,w,h*.933,d*.594);
  b.box('stone',ash,x,y+.105*h,z,w,.21*h,d*.674);
 }
 const corners=(a,v=0)=>[[x-w*.5,y+h+v,z+a],[x+w*.5,y+h+v,z+a]];
 for(const l of sides){
  const [a,b0]=corners(l*.5*d),[c,d0]=corners(l*.29*d,h*.068),[e,f]=corners(0,h*.241);
  if(l>0){b.quad('tile',teal,a,b0,d0,c);b.quad('tile',teal,c,d0,f,e);}
  else{b.quad('tile',teal,b0,a,c,d0);b.quad('tile',teal,d0,c,e,f);}
  b.box('gold',gold,x,y+h,z+l*d*.488,w,h*.045,h*.027);
 }
 b.box('wood',beams,x,y+.962*h,z,w,.089*h,d);
 b.box('gold',gold,x,y+h*1.238,z,w,h*.079,h*.056);
 b.box('stone',marble,x,y-h*.063,z,w,h*.133,d*.88);
}
// Small-scale activity on the lower processional terrace. Shot scale is
// carried by coordinated attendants, each modelled in 3-D below a silk canopy.
// The downstream watch crossing. The trusses bear on separate granite cutwaters.
// Its rise equals the embankment level at both ends, so the stair streets connect.
export function watchBridge(scene,x,z,span,crest,end){
 const b=new Builder(5916),r=b.rnd;
 const count=11,delta=span/count
 const cap=x=>crest-(crest-end)*(2*x/span)**2
 const ashlar=0x9f9681
 for(let i=0;i<=count;i++){
    const u=(i/count-.5)*span,h=cap(u)
    const pedestal=i===5||i===6?8.235:6.396
    b.box('stone',ashlar,u,(h-7.16)/2,0,pedestal,h+1.56,14.67)
    for(const sign of sides){
       b.post('stone',0x776f60,u,-3.019,sign*6.6,pedestal*.65,h-.673,5,pedestal*.49)
    }
    b.box('stone',ash,u,h-3.21,0,pedestal+1.38,1.11,16.08)
    b.box('wood',beams,u,h-2.54,0,pedestal+2.58,.793,14.6)
    if(i===count)break
    const next=u+delta,m=u+delta*.5,H=cap(m),diff=cap(next)-h
    // Longitudinal girders with diagonal timber braces. A boardwalk of
    // individual offset planks follows the crown between seats.
    for(let j=-2;j<=2;j++){
      b.tube('wood',beams,[[u,h-1.33,j*2.36],[next,h+diff-1.33,j*2.36]],1.164,4,true)
      if(j===0)continue
      for(const side of sides){
        const du=side<0?u:next
        b.tube('wood',0x633a26,[[du,cap(du)-6.77,j*2.36],[du-side*delta*.38,cap(du-side*delta*.38)-1.307,j*2.36]],.738,5,true)
      }
    }
    for(let j=0;j<30;j++){
      const xx=u+delta*(j+.5)/30
      b.box('wood',tint(0x826354,.69+r()*.434),xx,cap(xx)-.327,0,delta/30+.02,.751,11.5+.28*r())
    }
    for(const s of sides)rail(b,[u,h,s*5.459],[next,h+diff,s*5.459],.476,false,'wood')
    if(i===5||i===1||i===9){
      const w=i===5?25.3:17.38
      b.box('stone',ashlar,m,H-.394,0,w*.61,1.27,w*.85)
      atRightAngles(b,m,0,()=>hall(b,0,H+.284,0,w,'gate',1))
      if(i===5){b.box('wood',wax,m,H+w*.56,0,w*.317,w*.099,w*.344);roof(b,m,H+w*.603,0,w*.66,w*.52,w*.134,w*.395,0x586458,1)}
    }else{
       gallery(b,m,H,0,delta+3.742,9.71)
       for(const s of sides)b.box('wood',wax,m,H+6.728,s*4.177,delta+1.25,1.543,.617)
    }
 }
 const a=b.flush(scene,'南市 · 风雨廊桥');a.position.set(x,0,z)
}

function traveller(b,rnd,x,y,z,coat,cape,hat){
   const h=1.54+rnd()*.235,dx=rnd()*.073-.038;
   b.tube('wood',coat,[[x,y+.05,z],[x+dx,y+h*.29,z],[x,y+h*.62,z],[x,y+h*.77,z-.034]],[.348,.249,.179,.253],8,true);
   b.tube('wood',cape,[[x-.231,y+h*.716,z],[x-.341,y+h*.443,z-.093],[x-.03,y+h*.56,z-.238],[x+.253,y+h*.682,z-.026]],[.15,.224,.114,.136],6,true);
   b.orb('wood',0x302219,x+dx,y+h*.907,z-.062,.144,.185,.144,8,5);
   if(hat)b.tube('wood',0x8f6039,[[x,y+h*.907,z-.062],[x,y+h*1.073,z-.071]],[.376,.065],9,true);
 }

// On a 724 m span a person is only a few pixels tall. Keep human scale
// and identify a party by its standard, a carrier, and a wheeling silk fan.
function silkBearer(b,r,x,y,z,shade,size,dir){
  const X=x+.216,Z=z-.06, H=size*(.94+.104*r())
  traveller(b,r,x,y-.037,z,r()<.49?0x3d4a49:0x642b21,shade,false)
  b.post('wood',beams,X,y+.172,Z,.048,H,9,.032)
  b.orb('gold',gold,X,y+H+.229,Z,.121,.231,.119,8,6)
  b.tube('wood',shade,[[x-.18,y+1.128,z],[x+.017,y+.963,z-.113],[X,y+1.25,Z]], [.099,.122,.068],8,true)
  const phi=8.24*r(),L=H*(.276+.073*r()),R=H*(.478+.117*r())
  const point=(u,v)=>[X+dir*(u*L+.229*v+.173*v*sin(6*v+phi)),y+H-.113-R*v+.062*v*cos(u*6.)-.173*sin(pi*u)*v*v,Z+(.06+.131*v)*sin(7.11*u+5.73*v+phi)+v*.426]
  b.tube('gold',copper,[[X-dir*.231,y+H-.11,Z],[X+dir*(L+.163),y+H-.111,Z]],.046,7,true)
  for(let a=0;a<8;a++)for(let k=0;k<13;k++){
    const at=(j,i)=>point((a+j)/8,(k+i)/13)
    const color=(a===0||k===0||a===7||k===12)?0xc59451:tint(shade,.874+.27*cos(a*.912+k*.67))
    b.quad('wood',color,at(0,0),at(1,0),at(1,1),at(0,1))
    b.quad('wood',color,at(0,1),at(1,1),at(1,0),at(0,0))
  }
  for(let i=0;i<6;i++){
    const end=point((i+.5)/6,1)
    b.tube('wood',i%2?shade:0xb88f4d,[end,plus(end,[dir*.059,-.29,.082]),plus(end,[dir*.19,-.34-r()*.471,.154])],[.05,.061,.028],5)
  }
}
function walkingShade(b,r,x,y,z,radius,cloth){
 const at=(t,s)=>[x+radius*s*sin(t),y+3.637-s*.347-s*s*.398+.108*sin(7*t)*s*s,z+radius*s*cos(t)]
 b.post('wood',0x624235,x,y+.31,z,.061,3.453,8,.039)
 for(let k=0;k<18;k++){
   const a=tau*k/18,c=tau*(k+1)/18,base=tint(cloth,.828+.372*r())
   for(let u=0;u<4;u++){
      const l=u*.25,h=l+.25
      b.quad('wood',base,at(a,l),at(a,h),at(c,h),at(c,l))
      b.quad('wood',base,at(c,l),at(c,h),at(a,h),at(a,l))
      b.tube('gold',copper,[at(a,l),at(a,h)],.025,5)
   }
   const p=at(a,1),q=at(c,1)
   b.quad('wood',tint(base,.72),p,q,sub(q,[0,.198,0]),sub(p,[0,.198,0]))
   if(k%3===1)b.tube('wood',0xd2ab68,[p,plus(p,[.046,-.476,.017])],.033,5)
 }
 b.orb('gold',gold,x,y+3.74,z,.113,.207,.113)
 traveller(b,r,x-.228,y-.039,z+.094,0x622c24,0xc4884a,false)
}
export function bridgeLife(scene,x,y,z,len,cap){
  const b=new Builder(362014),rnd=b.rnd
  const colors=[0x483733,0x334247,0x907653,0x9b5537,0x695b40,0x523822,0x585249,0x707a65,0x576061]
  for(const [dx,side,n] of [[-298,1,4],[-254,1,9],[-202,-1,4],[-141,.55,5],[-106,1,2],[-41,-1,6],[19,.88,4],[74,.95,3],[121,-1,7],[209,1,4],[279,-1,6]]){
     for(let i=0;i<n;i++){
       const u=dx+2.01*i+rnd()*1.48,w=side*(2.3+rnd()*4.98)
       traveller(b,rnd,u,cap(u)+.118,w,colors[floor(rnd()*colors.length)],colors[floor(rnd()*colors.length)],rnd()>.42)
       if(i%6===1){
          b.post('wood',beams,u,cap(u)+1.258,w-.19,.021,1.206,6)
          b.post('wood',i===1?0x92552d:0x8b4936,u,cap(u)+2.041,w-.19,1.045,.432,14,.061)
       }
     }
  }
  for(let dx of [-1,1])for(let u of [-.408,-.32,-.157,-.047,.103,.307,.413]){
    const t=u*len,h=cap(t),w=dx*8.61
    b.post('stone',0x84796a,t,h,w,.434,.731,10,.321)
    b.post('wood',0x754231,t,h+.727,w,.124,3.598,12,.072)
    b.post('gold',copper,t,h+4.298,w,.183,.346,11,.039)
    // Rolled silk lanterns hang below an asymmetrical cantilever.
    b.tube('wood',beams,[[t-.198,h+3.876,w],[t+1.317,h+4.061,w],[t+1.527,h+4.209,w]],.083,8,true)
    b.tube('gold',copper,[[t+1.12,h+4.027,w],[t+1.12,h+3.448,w]],.021,5)
    b.orb('wood',0xad6135,t+1.12,h+3.111,w,.342,.421,.341,14,10)
    b.post('gold',copper,t+1.12,h+2.616,w,.133,.137,10,.173)
  }
  // A line of wayfarers on the exposed side. The two gate staircases
  // and the parapet lanterns stay clear.
  const passage=random(82303)
  for(const [start,q,num] of [[-279,1,5],[-131,1,7],[-18,-1,9],[97,1,4]]){
    for(let j=0;j<num;j++){
      const u=start+j*2.016+.409*passage(),h=cap(u)+.104,w=q*(3.11+1.21*passage())
      if(!j)silkBearer(b,passage,u,h,w,0x9e4225,5.36,1)
      else if(j===4&&num>5)walkingShade(b,passage,u,h,w,1.499,j+start> -90?0x913719:0x946633)
      else traveller(b,passage,u,h-.042,w,j%3?0x333f39:0x7a4132,j%3?0x784332:0xb59356,passage()<.48)
    }
  }
  const m=b.flush(scene,'云桥 · 行脚与纱灯');m.position.set(x,y,z)
}
function procession(parent){
 const b=new Builder(11936),rnd=b.rnd;
 const pilgrim=(...v)=>traveller(b,rnd,...v)
 function canopy(x,y,z,r,c){
   b.post('wood',0x563225,x,y,z,.082,3.876,8)
   for(let k=0;k<20;k++){
    const pt=(i,u,h)=>[x+cos(tau*i/20)*r*u,y+h+.047*sin(7*i),z+sin(tau*i/20)*r*u]
    const col=k%4===0?tint(c,.693):c
    b.quad('wood',col,pt(k,1,3.11),pt(k,.064,3.882),pt(k+1,.064,3.882),pt(k+1,1,3.11))
    b.quad('wood',tint(c,.784),pt(k,1,2.818),pt(k,1,3.11),pt(k+1,1,3.11),pt(k+1,1,2.818))
    b.tube('gold',gold,[pt(k,.062,3.901),pt(k,1,3.13),pt(k+1,1,3.13)],.019,4)
    if(k%2===0)b.tube('wood',wax,[pt(k,1,2.894),pt(k,1.014,2.36+rnd()*.4)],.036,4);
   }
   b.orb('gold',gold,x,y+3.97,z,.135,.237,.135)
 }
 function streamer(x,y,z,sign,shade){
   b.post('stone',stone,x,y,z,.709,.74,8,.551)
   b.post('gold',copper,x,y+.73,z,.092,12.47,9,.057)
   b.orb('gold',gold,x,y+13.34,z,.29,.614,.29)
   const p=(s,t)=>[x+s*sign*1.96+t*2.971+sin(12*t+z)*t*.6,y+12.14-9.413*t-.409*s*t-.33*sin(s*pi)*t,z+t*.708+.37*sin(t*11+s*4+z)*(.16+t)]
   b.tube('gold',gold,[p(-.13,0),p(1.13,0)],.079,6,true)
   for(let u=0;u<8;u++)for(let v=0;v<24;v++){
    const border=u===0||u===7||v===22||v===1;
    const col=border?gold:tint(shade,.764+.216*sin(u*1.37+v*.83))
    const A=p(u/8,v/24),B=p((u+1)/8,v/24),C=p((u+1)/8,(v+1)/24),D=p(u/8,(v+1)/24)
    b.quad(border?'gold':'wood',col,A,B,C,D);b.quad(border?'gold':'wood',col,D,C,B,A)
   }
 }
 // One procession approaches the audience entrance. Smaller groups rest
 // on separate landings, keeping the opening in the central stair unobstructed.
 for(const [y,z,offset,side,count] of [[190,-4,23,-1,2],[166,68,34,1,1],[119,188,26,-1,1],[47,442,42,1,2]]){
   for(let i=0;i<count;i++){
    const x=side*(offset+5.87*i),d=z-rnd()*1.38
    canopy(x,y+.155,d,1.37+rnd()*.357,i===0?0x903824:0xbb8935)
    for(let j=0;j<3+floor(3*rnd());j++){
      const a=tau*(j+.134*rnd())/6,R=1.18+1.44*rnd()
      pilgrim(x+R*cos(a),y+.158,d+R*sin(a),i?0xab9a79:0xd5bc82,j%2?0x843924:0x445356,j%3===1)
    }
   }
   if(y!==47)for(let s of [-1,1])streamer(s*(71+15*rnd()),y+.165,z-1.58,s,y===190?0xba8546:0x913f23)
 }
 // Each pilgrim stands on a measured step. Processional lane stays clear.
 const arrivals=random(12688)
 for(const [y,z,rise,side,lane,n,lead] of [[190,9,24,-1,32,17,7],[166,72,23,-1,28,9,4],[143,133,24,1,24,6,68]]){
   const N=round(rise/.191)
   for(let j=0;j<n;j++){
     const i=lead+j*5+(j%4===2?1:0)
     const x=side*(lane+2.69*sin(j*.33)+arrivals()*1.583),zee=z+(i+.41)*rise*2/N,level=y-i*rise/N-.022
     if(j===0||j===n-2)silkBearer(b,arrivals,x,level,zee,j===0?0x8f291e:0x406464,4.412+arrivals(),side)
     else if(n>10&&j===7)walkingShade(b,arrivals,x,level,zee,1.552,0xae4525)
     else traveller(b,arrivals,x,level-.037,zee,j%3===1?0x613422:0x394143,j%2?0x853124:0xb78e59,j%4!==1)
     if(j%5===1||j%5===2)traveller(b,arrivals,x+side*1.556,level-.039,zee,.5<arrivals()?0x35464c:0x643128,0x5e3730,false)
   }
 }
 b.flush(parent,'朝会 · 羽葆与仪仗')
}
function courtProcession(b){
 const rng=random(489276)
 const cloth=[0xad9987,0x6a8284,0xd3c7b4,0xa18f72,0x456465,0x8a6351]
 // Small parties arrive at different times. Doorways, stairheads and the
 // processional middle of the ramp are kept clear for circulation.
 for(let [y,z,origin,size] of [[190,-21,-51,9],[190,-13,41,5],[190,-24,72,2],[190,-36,3,7],
 [166,66,-33,3],[143,127,36,3],[143,128,-51,2],[119,187,18,5],[71,303,-30,3],[47,439,-38,5]]){
   let dir=rng()*pi,dx=cos(dir),dz=sin(dir)
   for(let i=0;i<size;i++){
     const x=origin+2.137*(i-size*.5)+rng()*.486
     const pos=z+(rng()-.5)*2.415
     const shirt=cloth[floor(rng()*cloth.length)]
     traveller(b,rng,x,y+.139,pos,shirt,tint(shirt,.867),rng()<.28)
   }
 }
}
// The music pavilions use radial framing. Their pointed roofs frame the lower,
// spanning roofs of the library and the covered walks below the main platform.
function musicPavilion(b,x,y,z,w,tiers=1,sides=8){
 const ring=(a,r,h)=>[x+r*cos(a),y+h,z+r*sin(a)];
 const r=w*.5,unitAngle=tau/sides;
 const tile=sides===8?0x385855:0x506365;
 b.post('stone',ash,x,y,z,r*.93,2.3,sides,r*.883);
 b.post('stone',marble,x,y+2.3,z,r*.921,.883,sides,r*.936);
 for(let storey=0;storey<tiers;storey++){
  const scale=storey?.731:1;
  const R=r*scale,cap=w*(.347+.216*storey),floor=storey?w*.439:3.1;
  const final=storey===tiers-1,rise=final?R*.597:R*.277;
  for(let i=0;i<sides;i++){
   const theta=i*unitAngle+unitAngle*.5;
   const end=theta+unitAngle;
   const p=ring(theta,R*.691,floor);
   b.post('wood',wax,...p,R*.054,cap-floor,R>29?8:6,R*.048);
   b.post('gold',gold,...p,R*.082,R*.068,6);
   b.post('gold',gold,...ring(theta,R*.691,cap-R*.138),R*.072,R*.118,6);
   b.tube('wood',jade,[ring(theta,R*.684,cap-R*.061),ring(end,R*.684,cap-R*.061)],R*.072,4);
   b.tube('wood',beams,[ring(theta,R*.301,cap-R*.079),ring(theta,R*.931,cap+R*.012)],R*.043,4);
   if(i!==1&&i!==2&&!storey)rail(b,ring(theta,R*.689,floor),ring(end,R*.689,floor),1.06,false,'wood');
   const point=(u,t)=>{
    const rr=R*mix(1,final?.006:.326,t);
    const hh=cap+rise*(.28*t+.72*t*t)+R*.149*pow(abs(u*2-1),3)*(1-t)**2;
    return plus(mul(ring(theta,rr,hh),1-u),mul(ring(end,rr,hh),u));
   };
   for(let j=0;j<5;j++)for(let k=0;k<6;k++){
    const a=j/5,c=(j+1)/5,d=k/6,e=(k+1)/6;
    const p=point(a,d),q=point(c,d),u=point(a,e),v=point(c,e);
    b.quad('tile',tile,p,u,v,q,[1,.844,.872,1]);
    if(k===0){
     b.tube('gold',gold,[p,q],R*.018,5);
     b.tube('wood',wax,[sub(p,[0,.972,0]),sub(q,[0,.972,0])],R*.027,4);
    }
   }
   b.tube('gold',gold,Array.from({length:8},(_,j)=>point(0,j/7)),R*.032,6,true);
   bell(b,...point(.048,0),R*.109,false);
   if(i%2===0)lantern(b,...ring(theta+unitAngle*.5,R*.723,cap-R*.134),R*.051);
  }
  b.post('wood',beams,x,y+cap-.821,z,R*.912,1.08,sides);
  if(final){
   b.tube('gold',gold,[ring(0,0,cap+rise),ring(0,0,cap+rise+R*.143),ring(0,0,cap+rise+R*.408)],
     [R*.104,R*.068,.088],8);
   b.orb('gold',gold,...ring(0,0,cap+rise+R*.142),R*.102,R*.108,R*.102);
  }else b.post('wood',lapis,x,y+cap,z,R*.439,rise+R*.243,sides);
 }
}
function latticeWalk(b,x,y,z,w,h){
 gallery(b,x,y,z,w,h);
 const n=round(w/h);
 for(let j=0;j<n;j++){
  const xx=x+w*((j+.5)/n-.5),span=w/n;
  if(j%5===0||j%5===1){
   b.box('wood',0x593727,xx,y+h*.464,z-h*.386,span*.88,.709*h,.665);
   for(let i=1;i<7;i++)b.box('wood',0xa95136,xx+span*(i/7-.5),y+h*.474,z-h*.35,span*.039,.68*h,.687);
  }else lantern(b,xx,y+h*.793,z+h*.392,h*.069);
  b.box('gold',copper,xx,y+h*.767,z+h*.472,span*.91,.038*h,h*.056);
 }
}
function innerCourts(b){
 for(const s of sides){
  // Northern wings step back towards the secluded gardens.
  baseBlock(b,s*380,159,-284,131,165,41,1);
  hall(b,s*380,159,-285,156,'hall');
  baseBlock(b,s*350,151,-72,81,211,37,1);
  hall(b,s*350,151,-155,74,'small');
  hall(b,s*350,151,-75,91,'hall');
  musicPavilion(b,s*350,151,6,65,1,6);
  gallery(b,s*351,151,-72,205,22,true);
  gallery(b,s*417,119,-118,259,21,true);
  baseBlock(b,s*496,122,-206,81,211,27);
  hall(b,s*496,122,-235,89,'tower',0,3);
  hall(b,s*496,122,-119,65,'pavilion');
  gallery(b,s*498,96,86,239,19,true);
  // Terraced pavilions alternate across successive flights of the stair.
  for(const [x,y,z,w,kind] of [[174,143,102,82,'pavilion'],[317,143,96,87,'small'],[410,119,132,93,'hall'],[434,96,230,83,'pavilion'],[132,96,226,61,'pavilion'],[350,71,301,104,'small'],[217,71,301,79,'pavilion']]){
   if(x===174)musicPavilion(b,s*x,y,z,60,2);
   else if(x===132)musicPavilion(b,s*x,y,z,57,1,6);
   else if(x===434&&s===1)musicPavilion(b,s*x,y,z,58);
   else if(x===317&&s<0)hall(b,s*x,y,z,93,'hall',1);
   else if(x===217&&s<0)hall(b,s*(x-7),y,z,68,'gate',1);
   else hall(b,s*x,y,z,w,kind);
  }
  latticeWalk(b,s*246,143,102,106,16);
  latticeWalk(b,s*278,96,228,252,18);
  gallery(b,s*278,71,301,127,14,false,s===1);
  for(const [x,y,z] of [[89,166,49],[80,119,163],[71,71,309]]){
   b.post('stone',0xd5cdbc,x*s,y,z,4.36,3.311,8,3.741);
   b.post('gold',copper,x*s,y+3.3,z,2.156,5.833,8,3.792);
   b.post('gold',gold,x*s,y+9.1,z,5.754,1.543,9,4.014);
   b.post('gold',0x836339,x*s,y+10.5,z,4.61,4.241,8,1.224);
   b.orb('gold',edge,x*s,y+15.2,z,1.05,1.641,1.05);
  }
  gallery(b,s*129,47,421,142,18,true);
  hall(b,s*129,47,398,56,'pavilion');
  hall(b,s*129,47,487,68,'pavilion');
  gallery(b,s*202,25,547,203,19);
  hall(b,s*261,25,546,63,'small');
  gallery(b,s*178,10,604,193,19,false,false);
  hall(b,s*78,10,605,61,'pavilion');
 }
 baseBlock(b,-282,55,424,157,123,8);
 hall(b,-282,55,424,168,'hall',1);
 stair(b,-282,55,485.5,41,8,19);
 for(const x of [-360,-198])gallery(b,x,47,420,145,15,true);
}
// A satellite compound shares an approach, a walled forecourt and one side
// cloister. The other side opens towards the pool or the ginkgo grove.
function precinct(b,x,z,w,d,top,rich=0){
 const side=b.rnd()<.5?-1:1;
 baseBlock(b,x,top,z,w,d,top,1);
 const H=min(19,w*.095),offs=w*.402;
 const h=min(w*.69,d*.774);
 const y=top+.054*w,cz=z-d*.169;
 baseBlock(b,x,y,cz,h*.96,h*.57,.054*w);
 hall(b,x,y,cz,h,rich?'hall':'small');
 stair(b,x,y,cz+h*.287,h*.274,.054*w,.078*w);
 const wz=z+d*.388;
 const size=min(d*.27,w*.239);
 gallery(b,x+side*offs,top,z,d*.829,H,true);
 gallery(b,x-side*offs,top,z,d*.823,H*.78,true,false);
 gallery(b,x,top,z-d*.411,w*.821,H*.71,false,false);
 for(const s of sides){
  gallery(b,x+w*s*.238,top,wz,w*.354,H*.84,false,s===side);
  hall(b,x+s*offs,top,wz,size,s===side?'pavilion':'small');
 }
 hall(b,x,top,wz,min(w*.292,d*.28),'gate');
 if(rich>0){
  hall(b,x-side*offs,top,z-d*.378,size,'pavilion');
  hall(b,x+side*offs,top,z-d*.378,size,rich===2?'tower':'small',0,3);
  candle(b,x-.171*w,top,wz,H*.781);
  candle(b,x+.171*w,top,wz,H*.781);
 }
}
function otherCourts(b){
 const zones=[
  // West flank surrounds the pool beyond the sacred tree.
  [-1402,-82,162,181,32,0],[-1230,79,179,191,47,1],[-1032,114,182,201,32,0],
  [-823,78,211,219,61,1],[-625,-52,144,211,71,0],
  [-614,177,139,185,53,0],[-547,383,197,202,32,1],
  [-498,554,187,114,19,0],[-1237,-239,151,167,38,1],
  // East astronomy schools, opening onto the upper river.
  [653,-132,199,227,84,1],[646,126,172,207,59,0],
  [865,-193,184,222,69,1],[852,36,178,184,35,0],
  [1077,-97,216,284,33,2],[1261,-31,116,158,36,0],
  [577,358,163,174,27,1],[573,531,186,131,15,0],
  // Northern ward of the palace. Towers stand clear of the main ridge.
  [-1024,-447,165,122,48,0],[-790,-493,219,179,51,0],
  [-526,-515,218,175,66,1],[-251,-538,241,201,93,1],
  [12,-551,217,207,110,1],[279,-523,260,184,91,1],
  [528,-455,195,176,74,0],[755,-418,186,160,42,0]
 ];
 for(const zone of zones)precinct(b,...zone);
 for(const [x,z,w,h,n] of [[-1333,209,69,31,3],[-1120,-170,84,39,5],[-641,-306,71,57,5],[665,-303,77,63,5],[1014,133,68,31,3],[1187,213,55,22,5]]){
  baseBlock(b,x,h,z,w,w,h,1);
  hall(b,x,h,z,w,'tower',0,n);
 }
}



// Courtyard pines, plum trees and sandstone planting islands.
function gardenTree(b,x,y,z,h,full=false,type=0){
 const rnd=b.rnd,dx=cos(rnd()*tau),dz=sin(rnd()*tau);
 const p=(t,u,v=0)=>[x+h*(t*dx+v*dz),y+h*u,z+h*(t*dz-v*dx)];
 const shade=type===1?0xc2816d:type===2?0xcf8a36:[0x334c37,0x4c633d,0x394d37,0x617044,0x526435][floor(rnd()*5)];
 const segments=full?6:3;
 b.tube('wood',0x554437,[p(0,0),p(-.081,.245),p(.019,.44),p(.027,.682),p(.094,.931)],
  [.072*h,.066*h,.059*h,.036*h,.014*h],5,false);
 for(let j=0;j<segments;j++){
  const a=2.44*j+dx,f=j/(segments-1),t=1-f;
  const q=p(.09+cos(a)*.327*t,.502+f*.439,sin(a)*.294*t),r=(.294+rnd()*.125)*(1-.27*f)*h;
  if(j<segments-1)b.tube('wood',0x423429,[p(.01,.339+f*.426),plus(q,[-.044*dx*h,-.072*h,0]),q],[.032*h,.022*h,.008*h],4);
  foliage(b,'leaf',...q,r,r*(type?.72:.447),r*.789,tint(shade,.763+f*.422+rnd()*.31),full?35:11,false);
  if(full){
   const pt=plus(q,[.18*h*sin(a),.067*h*cos(3*a),.15*h*cos(a)]);
   foliage(b,'leaf',...pt,r*.77,r*.28,r*.74,tint(shade,.821+f*.318+rnd()*.21),23,false);
  }
 }
}
function planting(b,x,y,z,w,d,h,count=5,edged=false){
 const rnd=b.rnd;
 if(edged){
  b.box('stone',ash,x,y+.55,z,w,1.14,d);
  b.box('wood',0x485036,x,y+1.182,z,w-2.15,.131,d-2.15);
  const seed=random(871+z*42+x*11);
  for(let j=0;j<15;j++){
   const px=x+w*(seed()-.5)*.943,pz=z+d*(seed()-.5)*.847;
   const r=min(d*.254,w*.278,3.8+6.77*seed());
   const c=j%4===0?0x6d834b:j%3===1?0x456341:0x536c43;
   if(j%6===0)b.orb('stone',0x737971,px,y+1.03,pz,r*.815,r*1.099,r*.634,6,4);
   else foliage(b,'leaf',px,y+1.08+r*.29,pz,r,r*.605,r*.864,c,13,false);
  }
 }
 for(let i=0;i<count;i++){
  const px=x+(rnd()-.5)*w*.828, pz=z+(rnd()-.5)*d*.798;
  const height=h*((edged?.75:.61)+rnd()*.662),r=rnd();
  gardenTree(b,px,y+(edged?1:0),pz,height,edged&&i===0,r<.063?2:r<.126?1:0);
  if(!edged&&i%2===0){
   const q=height*.321;
   b.orb('stone',0x838276,px-q*.77,y,pz,q*1.51,q*.922,q,6,3);
  }
 }
}
function pines(b){
 for(const s of sides){
  for(const [x,y,z,w,d,h,n] of [
    [228,190,-30,41,41,26,3],[125,166,41,41,31,19,3],[237,166,44,69,27,29,3],
    [280,143,103,26,43,21,2],[112,119,162,45,30,27,3],[261,119,167,86,26,28,4],
    [373,96,229,32,30,25,3],[123,71,307,61,37,30,5],[273,71,324,49,29,24,4],
    [119,47,361,28,18,18,2],[174,47,469,22,57,26,3],[377,47,416,38,104,36,5],
    [311,25,548,36,34,24,2],[156,10,584,71,19,18,3]
  ]){
    const aged=s<0&&y===119
    const high=s<0&&y===166&&x===125
    const offset=(y===71||y===143||y===119)&&s<0?-5.81:0
    const fullH=aged?h*.513:high?h*1.527:h*(.917+.146*sin(x*.139+s*y))
    planting(b,s*(x+offset),y,z,aged?w*.81:w,d,fullH,n,true)
  }
 }
 for(const [x,z,w,d,h,n] of [
  [-1353,78,117,98,39,7],[-1100,-23,189,56,49,7],[-1100,-296,198,87,69,7],
  [-702,-230,88,109,71,7],[-523,-347,62,57,42,6],[-1248,222,85,41,26,6],
  [-1040,240,214,48,51,11],[-692,234,56,155,38,9],[-1031,438,189,56,46,12],
  [-771,516,82,157,42,13],[-697,430,57,137,33,9],[-336,628,100,134,41,7],
  [-180,681,221,72,37,12],[218,674,176,66,38,11],[632,-276,129,78,46,9],
  [936,188,126,59,46,7],[704,281,42,159,46,12],[1165,255,80,75,31,6],
  [661,531,24,119,30,6],[947,478,47,134,29,7],[415,535,92,42,25,6],
  [795,-515,184,74,38,11],[-480,-412,117,34,38,6]
 ])planting(b,x,-.269,z,w,d,h,n);
 // Plants self-seed in the breaks of the high limestone terraces. They thin
 // out beside each flight, leaving uninterrupted processional paving.
 const rng=random(933761);
 for(const [y,z,a,w] of [[190,9,71,258],[166,72,69,302],[143,133,67,335],[119,192,68,402],[96,264,59,383],[71,345,65,379],[47,514,56,345]]){
  for(const side of sides){
   for(let i=0;i<6;i++){
    let x=side*(a+(w-a)*rng()),radius=4+10*rng(),shade=rng()<.69?0x485d39:0x6c763e;
    const near=z-1.95;
    for(let l=0;l<4;l++){
     const xx=x+radius*(rng()-.5)*2.63,r=2.61+rng()*4.25;
     foliage(b,'leaf',xx,y+1.4,near-rng()*3.87,r,r*.59,r*.741,shade,9,false);
    }
    if(i%2===1){
     const h=3+rng()*7;
     const u=[x,y+1.64,z],v=[x+.446,y+.33,z+2.25],t=[x+.71,y-h,z+2.45];
     b.tube('wood',shade,[u,v,t],[.45,.27,.085],4);
     for(let j=0;j<4;j++){
      const px=x+rng()*.94;
      foliage(b,'leaf',px,y-h*j/4,z+2.17,2.53-.36*j,2.179,1.82,shade,7,false);
     }
    }
   }
  }
 }
}
function streamBed(b,controls,fall=0,alt=1,rim=true){
 // Controls: local Z, centre X, half-width. The final row samples the same
 // jagged polyline as the drop sheets outside the palace.
 const path=new T.CatmullRomCurve3(controls.map(p=>new T.Vector3(...p)),false,'catmullrom',.445);
 const rows=path.getPoints((controls.length-1)*7),n=32;
 const s=b.get('pool');
 const sides=[[],[]];
 for(let i=0;i<rows.length;i++){
  const {x:z,y:x,z:w}=rows[i],t=i/(rows.length-1);
  for(let j=0;j<=n;j++){
   const u=j/n*2-1;
   const px=x+u*(w+min(1,(1-t)*8)*min(1,w/17)*(4*sin(t*31+u)+3*sin(t*17+u*3)));
   const a=fall?pow(t,7):0;
   const pz=fall?mix(z,islandFront(px-100)+3300+fall,a):z;
   const p=[px,alt+.043*sin(px*.24+pz*.31),pz];
   const normal=unit([.032*sin(pz*.71),1,.034*cos(px*.67+pz*.52)]);
   const intensity=(1.02-.41*pow(abs(u),8))*(.95+.068*sin(.088*px+.139*pz)+.052*b.rnd());
   const idx=s.v(p,normal,0x377c79,px/92,pz/92,intensity);
   if(i&&j)s.pair(idx-n-2,idx-1,idx,idx-n-1);
   if(j===0||j===n){
    sides[j===0?0:1].push([px,alt,pz]);
    if(rim&&t<.85&&i%2===0){
     const r=4+9*b.rnd();
     b.orb('stone',0x73766c,px,alt-.64,pz,r,r*(.27+.451*b.rnd()),r*1.23,6,4);
    }
   }
  }
 }
 for(const pts of sides){
  const path=pts.slice(0,fall?-4:undefined);
  b.tube('stone',0x96958a,path,1.362,5,false);
 }
}
function moonBridge(b,x,y,z,w,d,h){
 function point(t,l,offset=0){return [x+w*(t-.5),y+h*(1-(2*t-1)**2)+offset,z+l*d*.5];}
 const n=18;
 for(let i=0;i<n;i++){
  const t=i/n,u=(i+1)/n;
  b.quad('stone',marble,point(t,1),point(u,1),point(u,-1),point(t,-1));
  b.quad('stone',stone,point(t,-1,-5),point(u,-1,-5),point(u,1,-5),point(t,1,-5));
  for(const s of sides){
   const a=s>0?t:u, c=s>0?u:t;
   b.quad('stone',tint(ash,.81+.263*b.rnd()),point(a,s,-5),point(c,s,-5),point(c,s),point(a,s));
   rail(b,point(t,s),point(u,s),.976);
  }
 }
}
function waterGardens(b){
 streamBed(b,[[228,-843,11],[265,-891,165],[299,-985,254],[338,-962,281],[403,-933,185],[427,-885,48],[438,-886,22]]);
 streamBed(b,[[354,-1127,69],[404,-1156,51],[456,-1194,45],[511,-1182,31], [554,-1180,32.5]],1.9,1.071);
 streamBed(b,[[385,-884,74],[439,-883,62],[508,-852,42],[590,-856,38],[659,-860,23]],1.39,1.085);
 streamBed(b,[[523,401,16],[550,389,63],[588,398,67],[661,397,57],[718,400,43]],2.25);
 streamBed(b,[[163,812,12],[207,846,107],[282,912,209],[344,918,189],[379,921,169],[410,939,73]]);
 streamBed(b,[[348,844,97],[407,825,89],[523,816,84],[585,838,78],[644,845,78]],1.33,1.082);
 streamBed(b,[[334,1025,55],[412,1041,58],[517,1021,55],[568,1020,50]],1.66,1.076);
 moonBridge(b,-852,2,521,147,24,21);
 moonBridge(b,-1183,2,452,132,18,17);
 moonBridge(b,398,2,620,168,27,24);
 moonBridge(b,822,2,479,204,26,19);
 for(const [x,z,w] of [[-1036,314,77],[-824,357,64],[-740,310,44],[995,331,68],[803,291,54]]){
  baseBlock(b,x,7,z,w*.964,w*.92,7);
  hall(b,x,7,z,w,'pavilion');
 }
 gallery(b,-939,7,323,153,14);
 gallery(b,-767,7,334,88,12);
 gallery(b,896,7,302,169,14);
}
// Monastery compound, expressed in the local coordinates of the terrace.
// The apron is cut into the actual hill. Short retaining sections on the
// downhill side reach below the lowest sampled ground along both endpoints.
export function monasticRoads(scene){
 const b=new Builder(9917223)
 works(b,ground,(x,y,z,size)=>{
   hall(b,x,y,z,size,'gate',0)
 })
 b.flush(scene,'山院 · 折道与净台')
}
function siteCourts(b,x,y,z,width,style,seed){
 const old=b.rnd, r=random((seed^0x5f63bc91)>>>0);b.rnd=r
 const scale=width/100,top=y>1100,tower=style==='tower'
 const mountain=y>14&&!top,nearTown=y<14
 const front=tower?47.83:33.06
 const widthX=tower?48.54:48.498
 const siteHeight=(u,v)=>top?-9.43:(ground(x+u*scale,z+v*scale)-y)/scale
 const paving=top?0xab9e87:0x908773,stairStone=[0x938c78,0x8d8878,0x877d68,0xa19c89]
 function support(u,v,w,d,level){
   let h=level-min(...[-1,1].flatMap(s=>[-1,1].map(t=>siteHeight(u+w*.54*s,v+d*.53*t))))+3.31
   h=max(2.31,min(h,153))
   b.box('stone',stairStone[floor(4*r())],u,level-.527*h,v,w,h*1.071,d,.296,.79,w+min(7,h*.14),d+min(6,h*.119))
   b.box('stone',paving,u,level-.346,v,w+.44,.708,d+.47)
 }
 // Battered stone walls meeting terrain, staggered rather than continuous.
 for(let s of sides)for(let side of [false,true]){
   const N=tower?7:side?7:11,reach=side?front:widthX
   for(let j=0;j<N;j++){
     let u=2*reach*((j+.5)/N-.5),l=reach*2/N
     const A=side?widthX*s:u,C=side?u:front*s
     const low=siteHeight(A,C)
     if(low<-9&&!top)support(A,C,side?2.66:l,side?l:2.67,3.52)
     if(side||s<0||abs(u)>15){
       const v=6+.253*r(),color=0x9a9685
       b.box('stone',color,A,v+.23,C,side?1.34:l+.07,.817,side?l+.08:1.33)
       const steps=3
       for(let k=0;k<steps;k++){
         let pos=(k/steps-.5)*l
         const x0=A+(side?0:pos),z0=C+(side?pos:0)
         b.post('stone',ash,x0,v+.528,z0,.343,1.346,7,.292)
         b.orb('stone',paving,x0,v+1.961,z0,.379,.451,.379,6,3)
       }
       b.box('stone',0xb8ae9d,A,v+1.43,C,side?.356:l+.018,.376,side?l+.018:.356)
     }
   }
 }
 if(!top){
   const xw=tower?13.31:21.71
   const dist=tower?12.79:17.18
   const drop=mountain?6:6-min(3.41,max(-7,siteHeight(0,front+dist)))
   let n=min(68,max(14,round(drop*scale/.213)))
   for(let j=0;j<n;j++){
     let q=(j+.5)/n,t=6-j*drop/n
     const v=front+q*dist
     const bottom=min(t-.23,siteHeight(0,v)-.45)
     b.box('stone',stairStone[floor(4*r())],0,(bottom+t)*.5,v,xw,t-bottom,dist/n+.018)
   }
   for(let k of sides){
     const a=k*(xw*.5+.31)
     b.tube('stone',paving,[[a,6.594,front],[a,6.594-drop,front+dist]],.803,6,true)
     for(let i=0;i<=5;i++)b.post('stone',ash,a,6.4-drop*i/5,front+dist*i/5,.372,1.96,7,.306)
     b.tube('stone',ash,[[a,8.109,front],[a,8.109-drop,front+dist]],.252,7)
   }
 }
 // Return roofs, low enclosing walls and gate lodges visually tie the
 // outlying monasteries to their foundations. The imperial axis is left open.
 if(!top&&!(nearTown&&x===-402)){
   const sideHall=(u,v,size,h,colour)=>{
     let mid=siteHeight(u,v)
     if(mid>4.49||mid<-26)return
     let level=max(.83,min(3.26,mid+.33))
     support(u,v,size*.885,size*.742,level)
     const c=0x71432e
     for(let a of sides){
       for(let i=-2;i<=2;i++)b.post('wood',c,u+.197*size*i,level,v+a*.263*size,.441,h,7,.391)
       b.box('wood',0x69462f,u,level+h-.79,v+a*.243*size,size*.87,1.23,1.061)
     }
     if(r()<.56)b.box('wood',0x553528,u,level+.45*h,v,size*.69,h*.91,size*.361)
     roof(b,u,level+h,v,size,size*.789,size*.188,size*.446,colour,0)
   }
   if(!tower){
     const t=0x464e49,choose=r()<.469?-1:1
     for(let k of sides){
       let u=k*37,off=front+11.367+(k===choose?2.3:-1.21)
       if(siteHeight(u,off)<-11.5)continue
       const sz=k===choose?26.4:24.31
       sideHall(u,off,sz,k===choose?9.2:7.43,t)
       if(nearTown||r()<.66){
         const H=4.36,a=u+Math.sign(u)*12.33
         const q=siteHeight(a,off+9)
         if(q<2&&q>-13){
           b.box('stone',0x83755e,a,(H+q)*.5-1,off+9,1.692,H-q+2,22.316)
           b.box('tile',t,a,H+.092,off+9,2.086,.618,22.411)
         }
       }
     }
   }else if(mountain){
     const k=r()<.5?-1:1
     sideHall(k*35.02,front+15,26,7.95,0x4d5048)
   }
 }
 b.rnd=old
}

export {Builder as Ornament, hall, frame, roof, rail, gallery, bell, traveller, silkBearer, walkingShade}
