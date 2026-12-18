// The mountain spine, cut banks and suspended karst. All distances are world metres.
import * as T from 'three'
import {surveyHeight} from './hillside.js'
import {fillTerraces} from './delta.js'
import {river, width, bank, sat, smooth, rng, lake, shallows} from './world.js'

const {sin,cos,abs,max,min,sqrt,floor,hypot,pow}=Math, tau=Math.PI*2
const mix=(a,b,t)=>a+(b-a)*t, sm=(a,b,x)=>smooth((x-a)/(b-a))
const bridgeX=river(-1350), mouthX=river(1800), mouthR=width(1800)*.5
const terraces=[]
const hashSeed=rng(0x3333320), field=Float32Array.from({length:65536},()=>hashSeed()*2-1)
function noise(x,z) {
  let i=floor(x),j=floor(z)
  x-=i;z-=j
  x=x*x*(3-2*x);z=z*z*(3-2*z)
  j=(j&255)<<8
  let k=(j+256)&65535,l=(i+1)&255
  i&=255
  return mix(mix(field[i+j],field[l+j],x),mix(field[i+k],field[l+k],x),z)
}
const N=(x,z,d,s=0)=>noise(x/d+s,z/d-s*2)

// Lake outlet. A single cross-section controls the rock cuts and the full stream,
// including the three lips and the shallow pools between them.
// x, z, water level, half-width
const course=[
  [1180,-2050,890.2,39],[1060,-2007,890.15,35],[997,-1976,888.6,28],
  [949,-1953,708.5,41],[837,-1881,705,49],[755,-1864,701,26],
  [669,-1856,685,27],[614,-1843,503,36],[524,-1822,499,44],
  [394,-1757,495,42],[327,-1718,493,27],[221,-1690,488,35],
  [98,-1690,482,29],[-26,-1650,474,26],[-115,-1637,470,43],
  [-168,-1631,467,35],[-241,-1628,-.6,50],[-269,-1624,-1,42]
]
function stream(x){
  let i=1
  while(i<course.length-1 && course[i][0]>x)i++
  const a=course[i-1],b=course[i],t=sat((x-a[0])/(b[0]-a[0]))
  const fall=a[2]-b[2]>80
  const z=mix(a[1],b[1],t) + sin(t*Math.PI)*(fall?0:5.4)
  const w=mix(a[3],b[3],t)*(1+.065*N(x,731,16)+.075*N(x,43,36))
  return {z,w,y:mix(a[2],b[2],fall?t*t:t),fall,i,t}
}
function lakeR(x,z){
  return hypot((x-lake[0])*.98,(z-lake[2])*1.04) + N(x,z,84)*12 + N(x,z,27)*4
}
function spring(z){
  const t=sat((z+1945)/209),u=sm(-1945,-2014,z)
  const x=-329+sin(t*3.51)*27.4-15*t+85*u+sin((z+1945)*.046)*u*14
  const w=14.2+6*sm(.62,1,t)+2.1*sin(t*22.1)+u*4.8
  const y=586-218*sm(.05,.37,t)-370*sm(.44,1,t)+18*sm(-1945,-2210,z)
  return {t,x,w,y}
}

// Long, folded divides with anisotropic rock ribs. Coordinates are warped before
// subdividing so a larger crest can branch into fine spurs and hanging valleys.
function relief(x,z,scale){
  const u=x+.32*z+scale*(.24*N(x,z,scale*.84,2)+.055*N(x,z,scale*.21,7))
  const v=z-.34*x+scale*(.17*N(x,z,scale*.57,3)+.043*N(x,z,scale*.13,1))
  const r=abs(N(u,v*1.59,scale,15))
  const r1=abs(N(u*.86-v*.4,v*1.7+.2*u,scale*.43,21))
  const r2=abs(N(u+v*.28,v*1.32,scale*.179,14))
  const r3=abs(N(u-v*.3,v*1.1,scale*.087,17))
  const folds=.53*r+.27*r1+.13*r2+.07*r3
  return .92-1.24*folds+.23*N(u,v,scale*.85,1)+.034*N(x,z,scale*.046,76)
}
// Receding spurs share one strike. Sampling their erosion channels in the
// same coordinates on both sides avoids seams at the frustum boundaries.
function hinterland(x,z,height){
  const d=max(abs(x)*.964,-z)
  const weight=sm(3230,6020,d)
  if(weight<=0)return height
  const distance=sm(10540,17940,d)
  const u=x+163*N(x,z,1196,24)+69*N(x+z*.43,z,677,28)
  const v=z+217*N(x,z,1518,35)+89*N(x,z,657,14)
  const channel=v+.43*u+261*N(u,v,1281,13)
  const layer=(centre,spread,base,rel,phase)=>{
    const r=channel+centre+559*N(u,phase,1467,phase)+237*N(u,v,1056,phase+6)
    const a=abs(r)/(spread*(.93+.16*N(u,v,927,phase)))
    const h=base+rel*(.636*N(u,v,1171,phase)+.37*N(u-v*.51,v,782,phase+23)+.147*N(u,v,385,91))
    return h*(1./(1+1.37*a*a+.92*a**4))
  }
  const close=layer(6077,1390,1100,642,14)
  const mid=layer(9146,1846,1503,734,27)
  const far=layer(13514,2320,1947,823,98)
  let spine=max(close,mid,far)
  const valley=sm(.04,.92,spine/1631)
  const erosion=(x,z,t,s)=>.397-abs(N(x-.17*z,z*.76,t,s))
  const rock=erosion(u,v,518,29)*248+erosion(u,v,223,40)*124+erosion(u,v,102,11)*32+erosion(u,v,66,17)*14
  const scree=valley*(1.-.443*distance)*rock
  const spurs=spine*.644+height*.477+71+scree
     +117*N(u*1.18,v,1722,48)-64*abs(N(u,v,1751,61))
  return mix(height,spurs,weight*(1.-.719*sm(6190,12980,abs(x))))
}
function mountain(x,z){
  let ax=abs(x),az=-z
  const s=sm(1450,3560,ax), fringe=sm(1400,1770,z)
  if(ax<1450 && z>=-480 && z<=1400)return 2.4
  const lip=sm(1765,2600,ax+185*N(x,z,385,8))
  const h=relief(x,z,780)
  const far=sm(2900,5600,az+340*N(x,z,2009,11))
  const toe=sm(470,1680,az+(125*N(x,z,420,27)+93*N(x,z,185,14))*sm(480,810,az))
  const back=sm(3870,2410,az+N(x,z,800)*173)
  const core=toe*back
  let height=core*(.244+.86*h)*985
  // Preserve a skylight over the central notch when looking up from the market.
  let cap=1040-abs(az-2240)*.20+34*N(x,z,240,11)+82*s
  cap=min(cap,az*.415+35+ax*.045)
  if(height>cap-74 && core>.3) height=cap-74+74*Math.tanh((height-cap+74)/95)-sm(0,158,height-cap+74)*(56-71*N(x,z,210,72)-23*N(x,z,70,31))
  if(ax<2150 && az>450 && az<1420)height*=1-.20*sm(850,1160,az)*sm(1420,1160,az)
  height+=lip*(1-core)*max(0,204+420*h)
  if(fringe>0){
    const sparse=sm(30,270,abs(x-mouthX)-mouthR)
    height+=fringe*sparse*max(0,42+94*N(x,z,224,81)+23*N(x,z,60))
  }
  const distance=max(ax*.84,az*.85,z)
  if(s+far>0){
    const folds=relief(x+555,z-497,1960)
    const high=sm(3160,4940,ax+400*N(x,z,2120,55))
    const highFar=sm(4000,9600,distance)
    // Fine ridges decay at the horizon. The final silhouettes are carried by the
    // long strike of the range, not by high frequencies beyond the grid spacing.
    const remote=sm(2450,6200,distance)
    const distanceMask=remote*(.72+.28*sm(4200,9200,distance))
    const local=.24+.59*folds+.081*h+.13*N(x,z,1010,32)
    const broad=.48+.23*N(x,z,2110,18)+.18*(.42-abs(N(x*.82,z,1320,9)))+.14*N(x,z,745,63)
    const side=(1460+470*high+1060*highFar)*max(.07,mix(local,broad,.81*distanceMask+.09*remote))
    const pass=1-sm(1700,4220,az)*sm(6200,4150,az)*sm(3500,1000,ax)*.47
    height=mix(height,side*pass,max(s,far))
  }
  height=hinterland(x,z,height)
  // Secondary erosion selectively cuts grooves into exposed faces.
  const grain=(N(x,z,47,9)*8+N(x*.88+z*.4,z*.56,19,17)*4+N(x,z,9,55)*1.5)
  height+=sm(14,116,height)*grain
  return max(0,height)+2.4
}

function rawGround(x,z){
  if(z>cliffFront(x)+.1 && abs(x)<3900)return -1610
  const zc=max(-1740,min(z,1800)), shore=abs(x-river(zc))-.5*width(zc)
  if(z>=-1740 && shore<1.25) return -4+6.4*sm(-1.4,1.25,shore)
  let y=mountain(x,z)
  if(z< -480 && z> -2090){
    const distance=hypot(max(0,shore-1.25),max(0,-1740-z)*1.47)
    const cutWidth=365+83*N(x,z,320,34)+27*N(x,z,89,22)
    let cut=sm(0,cutWidth,distance)
    const xx=abs(x-bridgeX)-370
    const approach=hypot(xx*.86,(z+1350)*.96)
    const ledge=(405+30*N(x,z,65,48)*sm(45,139,approach))
    y=mix(2.4,y,pow(cut,.62))
    if(approach<234)y=mix(ledge,y,sm(47,217,approach+N(x,z,66)*sm(51,120,approach)*24))
    // A receding elbow below the western trail keeps the bridge vista open.
    if(x<0 && z>-1260)y-=(y-2.4)*.37*sm(-1260,-1100,z)*sm(-805,-995,z)*sm(-1120,-610,x)
  }
  if(z< -480 && z> -2360 && x>-450 && x<1610){
    const r=lakeR(x,z)
    if(r<370){
      const basin=878+19*sm(96,134,r)+N(x,z,30,33)*1.8*sm(97,138,r)
      y=mix(basin,y,sm(144,345,r))
    }
    if(x<1142 && x>-275 && z< -1390){
      const {z:v,w,y:level,fall,i}=stream(x),d=abs(z-v)-w
      const lobe=sm(-275,-202,x)*sm(1142,1070,x)
      const erosion=6*N(x,z,37)+13*N(x,z,103,21)
      const undercut=fall?min(54,(course[i-1][2]-level)*.53):0
      let floorLevel=level-(undercut+10)+sm(-8,25,d)*((undercut+24)+erosion*.48)
      // Keep the falls clear of the underlying cliff; broaden the natural saddle.
      floorLevel+=sm(18,111,d)*(27+erosion)
      y=mix(y,floorLevel,lobe*sm(138,11,d+erosion*sm(15,65,d)))
    }
  }
  if(z<-1740 && z>-2250 && abs(x+283)<244){
    const s=spring(z),d=abs(x-s.x)-s.w,fade=sm(-2250,-2204,z)
    const local=sm(9,48,d)
    const mouth=sm(-1740,-1810,z)
    const wall=15*N(x,z,43,30)+19*N(x,z,96,6)+4*N(x,z,14,14)
    const ledge=sm(-1856,-1938,z)*sm(-2070,-1960,z)
    const chamber=sm(.414,.559,s.t)*sm(.994,.881,s.t)*sm(23,0,d)
    const bed=s.y-12-52*chamber+sm(-6,18,d)*(27+4*N(x,z,34,10))+local*mouth*(27+27*ledge+wall)
    y=mix(y,bed,fade*sm(104,22,d+local*wall*.55))
  }
  return y
}
export function reserveTerrace(x,z,w,d,y=ground(x,z)){
  terraces.push({x,z,rx:w*.5+5,rz:d*.5+5,y,apron:max(35,min(92,w*.45))})
  return y
}
export function ground(x,z){
  let y=rawGround(x,z)
  if(y<2.25)return y
  for(let i=0;i<terraces.length;i++){
    const t=terraces[i],dx=abs(x-t.x)-t.rx,dz=abs(z-t.z)-t.rz
    if(dx>t.apron || dz>t.apron)continue
    const r=hypot(max(0,dx),max(0,dz))
    y=mix(t.y,y,sm(0,t.apron,r))
  }
  return surveyHeight(x,z,y)
}
export function cliffFront(x){
  const d=abs(x-mouthX)-mouthR
  return 1800+sm(.5,238,d)*(N(x,713,343)*157+N(x,127,110)*75+N(x,36,42)*21+N(x,44,14)*7)
}

// Exact polyline shared by the island mesh, trees, and waterfall origins.
const ringCount=938
function rim(t){
  let x=cos(t)*1600,z=sin(t)*770
  const d=1.025+.084*N(x,z,404,9)+.052*N(x,z,164,27)+.023*N(x,z,67,55)+.011*N(x,z,27,12)
  return [-200+x*max(.953,d),-3300+z*max(.953,d)]
}
const outline=Array.from({length:ringCount},(_,i)=>rim(i*tau/ringCount))
export function islandFront(x){
  let front=-Infinity
  for(let i=0;i<ringCount;i++){
    const a=outline[i],b=outline[(i+1)%ringCount]
    if((a[0]<=x && b[0]>=x)||(b[0]<=x && a[0]>=x))
      front=max(front,mix(a[1],b[1],(x-a[0])/(b[0]-a[0])))
  }
  return Number.isFinite(front)?front:-3300
}
// Relief of a distant stand. Upper-envelope sampling of overlapping crowns
// stores the local canopy height, two slopes and age. Mips filter the shading
// beyond the distance where separate trees are visible.
function forestRelief(){
  const random=rng(50153),size=512,mask=size-1
  const h=new Float32Array(size*size),age=new Float32Array(size*size)
  const rgba=new Uint8Array(4*size*size)
  const index=(i,j)=>(i&mask)+((j&mask)*size)
  function dome(x,y,r,z,k){
    const r2=r*r
    for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++){
      const q=1-((x-i)*(x-i)+(y-j)*(y-j))/r2
      if(q<=0)continue
      const t=index(i,j),level=z+r*sqrt(q)+random()*1.25
      if(level>h[t]){h[t]=level;age[t]=k}
    }
  }
  for(let i=0;i<2340;i++){
    const x=random()*size,y=random()*size,r=3.1+random()*8
    const z=random()*8,k=.12+random()*.8
    dome(x,y,r,z,k)
    for(let j=0;j<4;j++){
      const theta=random()*tau,d=r*(.27+random()*.71)
      dome(x+cos(theta)*d,y+sin(theta)*d,r*(.32+.31*random()),z+r*.44,k)
    }
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const m=index(i,j),t=m*4
    const gx=h[index(i-1,j)]-h[index(i+1,j)],gy=h[index(i,j-1)]-h[index(i,j+1)]
    const d=1/sqrt(gx*gx+gy*gy+6)
    rgba[t]=floor(sat(h[m]*.039+.071*random()+.035)*255)
    rgba[t+1]=floor(128+126*gx*d)
    rgba[t+2]=floor(128+126*gy*d)
    rgba[t+3]=floor(255*age[m])
  }
  const tex=new T.DataTexture(rgba,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
// Marble Cliff 02 + 04, Amal Kumar / Poly Haven, CC0. The coarser scan carries
// the long fissures. A second, oblique projection breaks up their recurrence.
function shale(){
  const layers={forestMap:{value:forestRelief()}}
  for(const i of [2,4])for(const k of ['diff','nor_gl','arm']){
    const name='marble_cliff_0'+i+'_'+k+'_1k.jpg'
    const map=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load('./data/'+name)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=2
    layers[k+i]={value:map}
  }
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0})
  m.name='石脉 · 云母片岩与青苔'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,layers)
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      varying vec3 stoneP, stoneN;`).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stoneP=position;
      stoneN=normal;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      varying vec3 stoneP, stoneN;
      uniform sampler2D diff2,diff4,nor_gl2,nor_gl4,arm2,arm4,forestMap;
      vec3 lSample(sampler2D smp,vec3 p,vec3 w) {
        return texture2D(smp,p.zy).rgb*w.x+texture2D(smp,p.xz).rgb*w.y+texture2D(smp,p.xy).rgb*w.z;
      }
      vec3 lGradient(sampler2D smp,vec3 p,vec3 w) {
        vec2 dx=texture2D(smp,p.zy).xy-.5;
        vec2 dy=texture2D(smp,p.xz).xy-.5;
        vec2 dz=texture2D(smp,p.xy).xy-.5;
        return 2.*(vec3(0.,dx.y,dx.x)*w.x+vec3(dy.x,0.,dy.y)*w.y+vec3(dz.xy,0.)*w.z);
      }`).replace('#include <map_fragment>',`
      vec3 nrm=normalize(stoneN);
      vec3 weights=nrm*nrm;
      weights*=weights;
      weights/=max(.0001,dot(weights,vec3(1.)));
      vec3 a=stoneP * vec3(.0087,.0054,.0089);
      a.xz += .031*sin(a.zx*1.7+a.y) + vec2(-.12,.11)*a.y;
      a.y += .19*a.x+.14*a.z+.032*sin(2.4*(a.z+a.x));
      vec3 b=stoneP * vec3(.035,.023,.037);
      b.xz += vec2(-.24,.07)*b.y;
      b.y -= .13*b.x;
      vec3 macro=lSample(diff4,a,weights);
      vec3 meso=lSample(diff2,b,weights);
      vec2 patina=lSample(arm4,a,weights).rg*.50+lSample(arm2,b,weights).rg*.50;
      float warm=dot(macro,vec3(.42,.39,.19))/.699;
      float fine=dot(meso,vec3(.42,.39,.19))/.476;
      float grain=dot(lSample(diff2,b*5.794,weights),vec3(.42,.39,.19))/.476;
      float fracture=clamp(warm*fine*mix(1.,grain,.68),.24,1.98);
      vec2 surfaceUV=(stoneP.xz+vec2(.216,-.338)*stoneP.y)/306.;
      surfaceUV+=.046*sin(surfaceUV.yx*2.73);
      vec4 fir=texture2D(forestMap,surfaceUV);
      vec4 shrub=texture2D(forestMap,surfaceUV.yx*2.941+vec2(.32,-.61));
      float woodlandMask=smoothstep(.0001,.026,diffuseColor.g-diffuseColor.r);
      float lichen=smoothstep(.637,.842,.53*fir.a+.20*shrub.a+.31*warm);
      lichen*=smoothstep(9.,88.,stoneP.y)*smoothstep(.09,.52,nrm.y);
      diffuseColor.rgb *= fracture*mix(.42,1.07,patina.x);
      diffuseColor.rgb *= vec3(1.+(macro.r-macro.g-.09)*.53,1.,1.+(meso.b-meso.g+.08)*.61);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.49,.68,.37),lichen*.66);
      float undergrowth=clamp(.254+1.14*fir.r+.21*shrub.r+.09*fir.a,.22,1.36);
      vec3 leaves=diffuseColor.rgb*mix(vec3(.49,.72,.90),vec3(.91,.87,.63),fir.a)*undergrowth;
      diffuseColor.rgb=mix(diffuseColor.rgb,leaves,woodlandMask);
      float lowlandSoil=(1.-smoothstep(2.89,11.7,stoneP.y))*(1.-smoothstep(1350.,1700.,stoneP.z));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.462,.467,.391),lowlandSoil);
      float scree=smoothstep(4.,78.,stoneP.y)*(1.-smoothstep(1040.,1690.,stoneP.y));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.756,.762,.673),scree*woodlandMask);
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.31+patina.g*.66+.047*(fine-1.),.37,.97);`)
      .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 crag=lGradient(nor_gl4,a,weights)*1.08+lGradient(nor_gl2,b,weights)*.98;
      crag+=lGradient(nor_gl2,b*5.794,weights)*.76;
      vec2 branchSlope=(fir.gb-.5)*.91+(shrub.gb-.5)*.47;
      crag=mix(crag,vec3(branchSlope.x,0.,branchSlope.y),woodlandMask*.9);
      crag-=nrm*dot(crag,nrm);
      vec3 fault=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      normal=normalize(mix(normal,fault,.094)+mat3(viewMatrix)*crag);
      float spill=min(min(abs(stoneP.x+1280.),abs(stoneP.x+960.)),min(min(abs(stoneP.x-300.),abs(stoneP.x-920.)),abs(stoneP.x-745.)));
      float seeping=(1.-smoothstep(36.,109.,spill+21.*(fine-1.)))*smoothstep(1264.,1454.,stoneP.y)*smoothstep(-2980.,-2640.,stoneP.z);
      roughnessFactor=mix(roughnessFactor,.326+.203*patina.g,seeping);
      diffuseColor.rgb*=1.-seeping*.354;
      `)
  }
  return m
}

// Indexed, merged buffers keep thousands of botanical forms down to a few draws.
class Batch {
  constructor(){ this.p=[];this.c=[];this.n=[];this.u=[];this.i=[] }
  put(x,y,z,c,k=1){
    const a=this.p.length/3
    this.p.push(x,y,z);this.c.push(c.r*k,c.g*k,c.b*k)
    return a
  }
  quad(a,b,c,d){this.i.push(a,b,d,d,b,c)}
  grid(cols,rows,reverse=false,poles=0){
    const off=this.p.length/3-cols*rows
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const a=off+j*cols+i,b=a+cols
      // Join radial rows to a single pole, omitting collapsed triangles there.
      if(poles && j===0){this.i.push(b,off,b+1);continue}
      if(poles===2 && j===rows-2){this.i.push(a,a+1,off+cols*(rows-1));continue}
      if((i^j)&1){
        if(reverse)this.quad(b,a,a+1,b+1)
        else this.quad(b,b+1,a+1,a)
      } else {
        if(reverse)this.quad(a,a+1,b+1,b)
        else this.quad(a,b,b+1,a+1)
      }
    }
  }
  finish(scene,m,name,cast=true){
    if(!this.i.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    if(this.u.length)geo.setAttribute('uv',new T.Float32BufferAttribute(this.u,2))
    geo.setIndex(this.i)
    if(this.n.length)geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    else geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,m)
    mesh.castShadow=cast;mesh.receiveShadow=true;mesh.name=name
    scene.add(mesh)
    this.p=this.c=this.n=this.u=this.i=null
    return mesh
  }
}

const tint=hex=>new T.Color(hex)
const paleStone=tint(0x988f82), gneiss=tint(0x625f58), iron=tint(0x705949)
const heather=tint(0x70834b), woodland=tint(0x304e31), ridgeMoss=tint(0x61743b)
const pavement=tint(0x988876), earth=tint(0x7b7159)
function natural(x,z,y){
  if(y<7||surveyHeight(x,z,y,true))return false
  if(z<-1740 && z>-2250 && abs(x-spring(z).x)<spring(z).w+8)return false
  if(z>-1410 && z<-1291 && abs(abs(x-bridgeX)-370)<91)return false
  if(z>-1382 && z<-1318 && abs(x-bridgeX)<451)return false
  if(z>-2340 && z<-1450 && x<1410 && x>-260){
    if(lakeR(x,z)<124)return false
    const s=stream(x)
    if(x<1180 && abs(z-s.z)<s.w+14)return false
  }
  for(const t of terraces)if(abs(x-t.x)<t.rx+8 && abs(z-t.z)<t.rz+8)return false
  return true
}
// Hemisphere visibility sampled along four horizon profiles at multiple scales.
function visibility(p,n,k,i,j,cols,rows){
  const x=p[k],y=p[k+1],z=p[k+2],u=n[k],v=n[k+1],w=n[k+2]
  let sum=0
  for(let d=0;d<4;d++){
    const ax=d<2?1:cols,step=(d&1?-1:1)*3*ax
    let block=0,limit=d===0?cols-i-1:d===1?i:d===2?rows-j-1:j
    for(let q=1;q<=limit && q<=64;q*=4){
      const r=k+step*q,dx=p[r]-x,dy=p[r+1]-y,dz=p[r+2]-z
      block=max(block,(u*dx+v*dy+w*dz)/sqrt(.1+dx*dx+dy*dy+dz*dz))
    }
    sum+=block
  }
  return max(.33,1.04-.267*sum)
}
function terrain(scene,m,grove){
  const random=rng(443543)
  const addRange=(a,to,num)=>{const x=a[a.length-1];for(let i=1;i<=num;i++)a.push(mix(x,to,i/num))}
  const dist=[-1.4,1.25,4.5,9,15]
  addRange(dist,580,83);addRange(dist,1450,62);addRange(dist,2720,37);addRange(dist,5090,44)
  for(let i=1;i<=82;i++){
    const t=i/82
    dist.push(5090+16710*(t*.315+t*t*.685))
  }
  const zs=[-22200]
  for(let i=1;i<=286;i++){
    const t=1-i/286
    zs.push(-4420-17780*(.389*t+.35*t*t+.261*t**5))
  }
  addRange(zs,-2490,69);addRange(zs,-1740,82);addRange(zs,-480,166);addRange(zs,1220,72);addRange(zs,1800,45)
  // The river widens at its head. Carry the sub-channel grid into the mountain,
  // where the wet ravine, ledges and vegetation need metre-scale support.
  const inner=21,mid=dist.length+inner,cols=mid*2+1,rows=zs.length
  const meshData=new Batch(),gray=tint(0x808080)
  const vary=rng(212933)
  for(let j=0;j<rows;j++){
    const coord=zs[j],rowSize=min(zs[j+1]-coord||0,coord-zs[j-1]||0)
    for(let i=0;i<cols;i++){
      const k=abs(i-mid)-1-inner,sign=i<mid?-1:1,d=dist[k]??-4
      const cell=min(rowSize,(d-dist[k-1]||0))
      const z=coord+(random()-.5)*.35*cell*sm(6,62,d)*sm(0,28,abs(coord+1740))
      const zc=min(1800,max(-1740,z)),w=width(zc)*.5,c=river(zc)
      const steer=sm(425,3000,d)
      const x=k<0?c+(i-mid)*(w-1.4)/(inner+1):mix(c+sign*(w+d),sign*(154+d),steer)+sign*(random()-.5)*.37*cell*sm(5,45,d)
      const farWeight=sm(2430,4650,-z)
      const u=(i-mid)/mid
      const rawX=21800*(.342*u+.658*u**3)
      const ax=(i===0||i===cols-1)?0:(vary()-.5)*(.35*21800/mid)*(.342+1.974*u*u)
      const xx=mix(x,rawX+ax,farWeight)
      const zz=mix(z,coord+(vary()-.5)*rowSize*.535,farWeight)+sm(1250,1800,z)*(cliffFront(x)-1800)
      const y=ground(xx,zz)
      meshData.put(xx,y,zz,gray)
    }
  }
  meshData.grid(cols,rows)
  const main=meshData.finish(scene,m,'云岭 · 层峦与江谷')
  const attrs=main.geometry.attributes
  const p=attrs.position.array,n=attrs.normal.array,c=attrs.color.array
  const shade=new T.Color()
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=(j*cols+i)*3,x=p[k],y=p[k+1],z=p[k+2],up=n[k+1]
    const a=N(x,z,172,28),b=N(x,z,36,22),f=N(x,z,14,65)
    const old=sm(-.73,.68,a+.43*b),moss=sm(.19,.641,up+.145*a+.138*b+.083*f)
    const ao=visibility(p,n,k,i,j,cols,rows)
    if(y<4 && z>=-1751){
      shade.copy(pavement).lerp(earth,.47*(a+1)).lerp(gneiss,sm(2.3,1.2,y))
    }else {
      shade.copy(paleStone).lerp(gneiss,old).lerp(iron,.16+.13*f)
      const canopy=sm(1920,1080,y)*sm(-.4,1.34,.98-.77*a-.54*b)
      shade.lerp(heather,moss).lerp(woodland,moss*(.33+.62*canopy))
    }
    shade.multiplyScalar(ao*(.98+b*.19+f*.095))
    c[k]=shade.r;c[k+1]=shade.g;c[k+2]=shade.b
    if(abs(x)>3430 || z<-3290 || y>1300 || !natural(x,z,y))continue
    const hero=abs(z+1550)<635 && x>-1010 && x<645
    const mouth=z>1230 && abs(x-mouthX)<2350
    const near=hero || mouth || (z<-1750 && x>630 && x<1920)
    const patch=sm(-.56,.65,a*.46+b*.85+f*.29)
    const density=sm(.081,.57,up+.08*b+.055*f)*(.67+.69*patch)
    const spacing=dist[abs(i-mid)-1-inner]-(dist[abs(i-mid)-2-inner]||0)
    const grow=sat((spacing||7)*((zs[j]-zs[j-1])||9)/(hero?78:near?145:237))
    if(random()<grow*density*(hero?1.04:near?.83:.58)) grove.tree(x,y,z,up,a,ao,hero?'hero':near?'near':'far')
    if(up<.65 && random()<(hero?.115:near?.062:.035) && y>21)grove.stone(x,y,z,n[k],up,n[k+2],near)
    if(up<.54 && random()<patch*(hero?.34:near?.17:.022)){
      grove.scrub(x,y,z,n[k],n[k+2],ao,hero)
    }
  }
  escarpment(scene,m,grove,p.subarray((rows-1)*cols*3))
  breakStone({p:Array.from(p),c:Array.from(c),i:main.geometry.index.array},main,grove)
}
// An overhanging escarpment instead of a vertical extrusion of the valley floor.
function escarpment(scene,m,grove,crest){
  const random=rng(1111),cols=crest.length/3
  const cliff=new Batch(),color=new T.Color()
  const layers=[0,2.3,5.4,9,14,20,28,38,52,68,83,101,120,141,166,190,219,254,291,325,368,409,454,510,574,639,705,787,881,980,1110,1270,1450,1710,2000]
  const teeth=rng(83947)
  for(const depth of layers)for(let i=0;i<cols;i++){
    const x=crest[3*i],top=crest[3*i+1],z=crest[3*i+2]
    const dist=abs(x-mouthX)-mouthR,side=sm(1,100,dist)
    const r=sm(0,34,depth)
    const shifted=x+depth*.108
    const flute=N(shifted,depth*.29,191,9)*46+N(shifted,depth*.25,66,26)*21+N(shifted,depth*.15,24,1)*10
    const rough=N(x,depth,37,42)*6+N(x,depth,14)*5
    const fall=depth*(1+N(x,331,89,77)*.113)
    const inset=depth*.12+sm(68,280,depth)*43+sm(0,38,depth)*13
    const xx=x+(sin(depth*.007)*25+N(x,depth*.55,160)*17)*r*side
    const joint=depth*.91+.37*x+74*N(x,depth*.64,127,604);
    const fault=sm(13,108,dist)*sm(0,94,depth)
    const slope=N(x-depth*.29,joint,68,79),rake=N(x-depth*.18,joint,31,66)
    const spur=sm(.057,.761,slope+.241*rake)
    const zz=z+min(4+91*side,(flute+rough)*r-inset)+fault*(31*slope+19*rake+44*spur)
    if(fault>.08&&depth<500&&abs(x-mouthX)<2440&&teeth()<.102){
       const H=15+teeth()**1.76*73
       grove.slab(xx,top-fall-4,zz-H*.214,H*(.63+.53*teeth()),H*(.67+teeth()),H*(.67+.41*teeth()),.16+.23*teeth())
       if(teeth()<.24)grove.slab(xx+H*.37,top-fall-H*.63,zz-9,H*.83,H*.917,H*.692,.31)
    }
    const f=N(shifted,depth*.16,26,45),v=N(x,depth,86,43)
    color.copy(gneiss).lerp(paleStone,sat(.48+.54*v+.13*f)).lerp(woodland,sm(.40,1,.39+.56*v+.42*f)*sm(340,5,depth))
    cliff.put(xx,top-fall,zz,color,(.82+f*.23+.11*v)*mix(.99,.39,sm(5,540,depth)))
    if(abs(x-mouthX)>3390 || dist<8)continue
    if(!depth && random()<.68){
      const size=4+random()**2*27
      grove.slab(x,top-size*.27,z-size*.37,size*.8,size,size*.68,.26)
      if(random()<.89)grove.pine(x,top-.9,z-6,10+random()*12,true)
    }
    if(depth>=20 && depth<371 && random()<.044 && dist>60){
      const h=13+random()**1.7*49
      grove.slab(xx,top-fall-h*.17,zz-h*.16,h*.81,h*1.07,h*.56,.19)
      if(random()<.26)grove.pine(xx+h*.13,top-fall+h*.29,zz-h*.16,9+random()*9,false)
    }
  }
  cliff.grid(cols,layers.length)
  cliff.finish(scene,m,'南崖 · 千尺断层')
}

function skyShelf(scene,m,grove){
  const random=rng(78113),cols=ringCount+1,shelf=new Batch(),color=new T.Color()
  const rows=[-1,-.72,-.41,-.22,-.136,-.095,-.055,-.028,0,
    .013,.031,.057,.089,.126,.16,.208,.25]
  for(let i=1;i<=42;i++)rows.push(.25+.75*i/42)
  for(const r of rows)for(let i=0;i<cols;i++){
    const [x,z]=outline[i%ringCount]
    const dist=min(abs(x+1280),abs(x+960),abs(x-300),abs(x-920),abs(x-745)-55)
    const falls=z>-3280?sm(73,23,dist):0
    if(r<=0){
      const xx=mix(x,-200,-r),zz=mix(z,-3300,-r)
      const age=N(xx,zz,65,41),bark=N(xx,zz,15,1)
      const shade=sm(.16,.0,-r+.046*age+.022*bark)
      color.copy(pavement).lerp(earth,.34*age+.45).lerp(woodland,shade*.94)
      shelf.put(xx,1530,zz,color,.85+.11*bark+.17*age)
      if(-r>.10 || falls>.23)continue
      const dxy=hypot((xx+200)/1600,(zz+3300)/770)
      if(dxy<.923)continue
      if(random()<.53+.23*age){
        const tx=xx+(random()-.5)*9,tz=zz+(random()-.5)*8
        if(random()<.097)grove.pine(tx,1529,tz,14+random()*18,true)
        else grove.tree(tx,1530,tz,1,age,.93,'near')
      }
      if(random()<.064 && -r<.067)grove.slab(xx,1524,zz,9+random()*12,14+random()*25,9+random()*12,.27)
      continue
    }
    const scale=1-.061*sm(0,.38,r)-.939*sm(.329,1,r)
    const xo=(x+200)*scale,zo=(z+3300)*scale
    const ripple=sm(0,.126,r)*sm(1,.84,r)
    const flute=N(x+75*r,z-r*38,47,4),split=N(x+54*r,z-49*r,21,77)
    const fault=N(x+9*r,z+28*r,139.,317)
    const mantle=N(x+91*r,z-34*r,74.,803)
    const ledge=sin((r+.109*fault+.023*mantle)*86.+.32*sin(.014*x))
    const drift=flute*36+split*18+N(x+31*r,z-99*r,125,77)*43+ledge*(9.72+8.29*mantle)
    const dx=(N(xo,zo+r*85,91)*21+drift*xo/1630)*ripple
    const dz=(N(zo,xo+r*48,93)*16+drift*zo/780)*ripple
    const xx=-200+xo+dx*(1-.63*falls)+38*r
    const zz=-3300+zo+dz*(1-falls)-falls*31*ripple*sm(.86,.38,r)
    const hanging=107*N(xx,zz,249,12)+39*N(xx,zz,118,55)+19*N(xx,zz,51,19)+10*N(xx,zz,18)
      +47*(.39-abs(N(xx+zz*.32,zz,93,19)))
      +84*(.43-abs(fault)) + 28.*mantle + 43*max(0,mantle+flute-.61)
    const down=216*sm(-.23,.64,r)+63*sm(.36,.94,r)-216*sm(-.23,.64,0)
    const y=1530-down-hanging*sm(0,.48,r)-52*r+(15*flute+4.1*ledge+8.1*mantle)*ripple-102*sm(.05,.67,r)*sm(.94,.56,r)*(1+N(xx,zz,317,31))
    const moss=sm(.49,0,r)*sm(.055,.71,flute+split*.37)
    color.copy(gneiss).lerp(paleStone,.46+.24*flute+.2*split).lerp(ridgeMoss,moss)
    shelf.put(xx,y,zz,color,(.76+.16*flute+.16*split)*(1-.46*sm(.09,.52,r)))
    if(r<.61 && r>.037 && random()<.076 && falls<.03){
      const d=15+random()**1.47*47
      grove.pendant(xx,y,zz,d*.846,d*(1.05+.47*max(0,split)),d*.73)
      if(zz> -3350&&random()<.532)grove.slab(xx+d*.187,y+d*.23,zz+d*.207,d*.42,d*.783,d*.377,.15)
    }
    if(r>.43 && r<.84 && zz>-3370 && random()<.046){
      const h=13+random()**1.23*43
      grove.pendant(xx,y+h*.17,zz,h*.63,h,h*.5)
      if(random()<.77)grove.pendant(xx+h*.37,y+h*.05,zz+h*.19,h*.34,h*.69,h*.24)
    }
    if(r<.165 && falls<.06 && random()<.18+.088*flute){
      grove.scrub(xx,y,zz,(x+200)/1600,(z+3300)/770,.71,false)
    }
  }
  shelf.grid(cols,rows.length,true,2)
  erodeMantle(shelf,cols,rows.length)
  shelf.finish(scene,m,'蓬莱 · 仙阙之下')
}
// Three secondary outliers, each sharing the same strike as the main shelf.
export const outliers=[[-2140,1360,-2860,239],[2090,1430,-3550,297],[-1360,1220,-1930,113]]
function islets(scene,m,grove){
  const random=rng(1491),g=new Batch(),color=new T.Color()
  for(const [cx,cy,cz,radius] of outliers){
    const count=177,steps=[-1,-.61,-.5,-.31,-.22,-.154,-.09,-.045,0,.024,.063,.105,.15,.181,.22,.27,.32,.35,.405,.43,.48,.53,.57,.62,.66,.72,.8,.857,.91,.967,1]
    for(const f of steps)for(let i=0;i<=count;i++){
      const phi=(i%count)/count*tau
      const qx=cx+cos(phi)*radius,qz=cz+sin(phi)*radius
      const a=N(qx,qz,91,81),b=N(qx,qz,35,42)
      const r=(1.03+a*.24+b*.1)*radius
      const k=f<0?1+f:(1-sm(.12,1,f))*(1.+sm(0,.28,f)*(.068*N(qx,qz-f*91,41,53)+.051*N(qx+f*37,qz+f*66,22,84))-.155*f)
      const x=cx+r*cos(phi)*k+max(0,f)*.098*radius
      const z=cz+r*sin(phi)*k*.816
      const j=sm(.4,.74,1+f)
      const y=cy+j*sm(0,-.136,f)*(8+5*b)+j*(.084*a+.053*b)*radius*(1-sm(.15,.61,f))
        -max(0,f)*radius*(.796+.19*N(x,z,110,14)+.133*N(x,z,51,1)+.06*N(x,z,18,71))
      color.copy(gneiss).lerp(paleStone,.48+.33*b).lerp(woodland,sm(.22,0,f)*.89)
      g.put(x,y,z,color,.84+.18*a+.11*b-.31*sm(.17,.62,f))
      if(f===-.09 && random()<.8 && hypot(x-cx,z-cz)>radius*.64){
        if(random()<.17)grove.pine(x,y-.5,z,12+random()*14,false)
        else grove.tree(x,y,z,.95,b,.93,'far')
      }
      if((f===.27||f===.53) && random()<.26)grove.pendant(x,y,z,radius*(.064+random()*.081),radius*(.061+random()*.126),radius*.096)
      if(f===.024&&random()<.44)grove.scrub(x,y,z,cos(phi),sin(phi),.81,false)
    }
    g.grid(count+1,steps.length,true,2)
  }
  g.finish(scene,m,'偏峰 · 三座灵境')
}

// A leaf-cluster texture, never a view-facing tree. Overlapping woody fans built
// below are true three-dimensional crowns; cutouts are confined to the needles.
export function frondMap(){
  if(typeof document==='undefined')return new T.Texture()
  const random=rng(3116),canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const ctx=canvas.getContext('2d')
  ctx.translate(384,384)
  const patch=(x,y,w,k)=>{
    ctx.fillStyle='rgb('+k+','+k+','+k+')'
    ctx.beginPath();ctx.arc(x,y,w,0,tau);ctx.fill()
  }
  const twig=(x,y,r,gain)=>{
    const n=6+floor(random()*5),a0=random()*tau
    for(let j=0;j<n;j++){
      const a=a0+j*2.39996,d=r*sqrt((j+.1)/n),px=x+cos(a)*d,py=y+sin(a)*d
      const size=r*(.25+.43*random()),q=floor(gain*(.67+.31*random()))
      patch(px,py,size*.468,q)
      for(let t=0;t<14;t++){
        const theta=a+t*2.39996,pdist=size*(.36+random()*.61),xx=px+cos(theta)*pdist,yy=py+sin(theta)*pdist
        const shine=floor(min(255,q*(.88+.46*random()-.12*sin(theta))))
        ctx.strokeStyle='rgb('+shine+','+shine+','+shine+')'
        ctx.lineWidth=1.64+random()*2.3
        ctx.beginPath()
        ctx.moveTo(xx,yy)
        ctx.lineTo(xx+(4+random()*5)*cos(theta),yy+(4+random()*5)*sin(theta))
        ctx.stroke()
        patch(xx,yy,1.4+random()*3,shine)
      }
    }
  }
  patch(0,0,69,105)
  for(let i=0;i<312;i++){
    const a=i*2.39996,d=319*sqrt((312-i)/312)
    const w=13+random()*23
    const lobe=1+.068*sin(a*5.3)+.038*cos(a*13)+.027*sin(a*21)
    twig(cos(a)*d*lobe,sin(a)*d*lobe,w,174+random()*81)
  }
  const map=new T.CanvasTexture(canvas)
  // Monochrome irradiance and coverage data, kept linear.
  map.colorSpace=T.NoColorSpace
  map.anisotropy=4
  return map
}

function limb(g,x,y,z,x1,y1,z1,r,r1,wood,seg=4){
  const dir=new T.Vector3(x1-x,y1-y,z1-z).normalize()
  const right=new T.Vector3(1,0,.17).cross(dir).normalize(),front=right.clone().cross(dir)
  let first=g.p.length/3
  for(let j=0;j<2;j++){
    for(let k=0;k<seg;k++){
      const a=k*tau/seg,s=(j?r1:r)*cos(a),t=(j?r1:r)*sin(a)
      g.put((j?x1:x)+s*right.x+t*front.x,(j?y1:y)+s*right.y+t*front.y,(j?z1:z)+s*right.z+t*front.z,wood,.7+.19*sin(a*.84)+.16*j)
    }
  }
  for(let k=0;k<seg;k++){
    const j=first+k,q=first+(k+1)%seg
    g.quad(j,j+seg,q+seg,q)
  }
}

// Recursively bisect long edges, with a shared midpoint for both incident
// faces. Displace in a common geological coordinate system, so neighbouring
// outcrops have the same fracture direction even if their sizes differ.

// The island is an enclosed radial surface with one stitched meridian and a
// pole at each end. Round large changes in slope in metric space; keep the
// upper sill exact, so the mouths of all five streams still coincide.
function erodeMantle(shelf,C,R){
 const strides=C-1,p=shelf.p
 for(let k=0;k<3;k++){
   const temp=new Float64Array(p)
   for(let j=1;j<R-1;j++)for(let i=0;i<C;i++){
      const a=(j*C+i)*3,x=temp[a],y=temp[a+1],z=temp[a+2]
      if(y>=1527)continue
      const damp=sm(1527,1450,y)*sm(930,1150,y)
      let b=(j*C+(i+1)%strides)*3,c=(j*C+(i+strides-1)%strides)*3
      const high=a-3*C,low=a+3*C
      for(let ii=0;ii<3;ii++){
        const mid=temp[a+ii],arc=(temp[b+ii]+temp[c+ii]-2*mid),across=(temp[high+ii]+temp[low+ii]-2*mid)
        p[a+ii]=mid+damp*(.171*arc+.167*across)
      }
   }
 }
 breakStone(shelf,null,null,true)
}
function breakStone(g,mountain=null,grove=null,underside=false){
  const p=g.p,c=g.c
  const limit=(x,y,z)=>{
    if(underside){
       if(y>=1529.75)return 1e8
       if(x>-591&&x<1408&&z> -2960&&y>978)return x>337?5.73:7.98
       return z> -3590?16.76:38.
    }
    if(mountain){
      if(y>10&&z< -518&&z> -1410&&x> -470&&x<1124)return (z> -1085&&x>135||x> -362&&x<320)?3.516:5.813
      if(y>12&&z<-551&&z>-1990&&surveyHeight(x,z,y,true))return 2.21
      if(x< -990||x>1266||z< -2390||z> -880||y<30||y>1060)return 1e8
      const near=x<168&&x> -795&&z> -2025&&z< -1090
      return near?6.43:10.27
    }
    if(z>1390&&abs(x-mouthX)<1900)return y> -190?6.782:16.47
    if(x> -540&&x<1197&&z< -466&&z> -982&&y>20)return 6.23
    if(z< -900&&z> -1660&&x> -860&&x<365){
      const q=(x+522)**2+(z+1194)**2
      return q<47524?2.55:q<181400?4.81:9.19
    }
    if(z< -2000&&z> -3011&&x> -591&&x<1900&&y>850)return x>281?4.83:5.912
    if(z< -2610&&abs(x)<1650)return y<1380?23:12.8
    if(y>12&&y<1150&&z> -2255&&z< -741&&abs(x)<1449)return 11.87
    return 38
  }
  let ind=g.i,real=p.length
  // Subdivision must carry provenance. Rock batches mix the mountain floor,
  // the overhanging shelf and the smaller islands. Similar altitude is not
  // indicative of a shared surface, particularly near the hanging gardens.
  let zones=null
  if(g.cutRanges){
    const {start,change,end}=g.cutRanges
    zones=new Uint8Array(Math.max(1024*64,p.length))
    zones.fill(1,start,change);zones.fill(2,change,end)
  }
  for(let step=0;step<5;step++){
    const map=new Map(),out=[]
    function half(a,b){
      const i=a*3,j=b*3
      const x=(p[i]+p[j])*.5,y=(p[i+1]+p[j+1])*.5,z=(p[i+2]+p[j+2])*.5
      const D2=(p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2
      if(D2<limit(x,y,z)**2)return -1
      const key=min(a,b)*16777216+max(a,b)
      let r=map.get(key)
      if(r!==undefined)return r
      r=p.length/3;map.set(key,r)
      if(zones){
        if(r>=zones.length){let tmp=new Uint8Array(zones.length*2);tmp.set(zones);zones=tmp}
        if(zones[a]!==zones[b])throw Error('Rock surfaces do not share an edge')
        zones[r]=zones[a]
      }
      p.push(x,y,z)
      c.push((c[i]+c[j])*.5,(c[i+1]+c[j+1])*.5,(c[i+2]+c[j+2])*.5)
      return r
    }
    // The one-edge and two-edge cases avoid forcing a whole mesh to the
    // triangle density of the single closest overhang.
    for(let i=0;i<ind.length;i+=3){
      const a=ind[i],b=ind[i+1],v=ind[i+2],x=half(a,b),y=half(b,v),z=half(v,a)
      if(x<0&&y<0&&z<0)out.push(a,b,v)
      else if(x>=0&&y>=0&&z>=0)out.push(a,x,z,x,b,y,z,y,v,x,y,z)
      else if(x>=0&&y<0&&z<0)out.push(a,x,v,x,b,v)
      else if(y>=0&&z<0&&x<0)out.push(b,y,a,y,v,a)
      else if(z>=0&&x<0&&y<0)out.push(v,z,b,z,a,b)
      else if(z<0)out.push(x,b,y,a,x,y,a,y,v)
      else if(x<0)out.push(y,v,z,b,y,z,b,z,a)
      else out.push(z,a,x,v,z,x,v,x,b)
    }
    ind=out
    if(!map.size)break
  }
  g.i=ind
  if(zones)g.sourceZone=zones.slice(0,p.length/3)
  if(mountain){
    const geo=mountain.geometry,random=rng(385698)
    const update=()=>{
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
      geo.setIndex(ind);geo.deleteAttribute('normal');geo.computeVertexNormals()
    }
    for(let k=0;k<p.length;k+=3){
      if(p[k+1]<6||p[k+2]>-553||p[k+2]<-2120)continue
      if(surveyHeight(p[k],p[k+2],p[k+1],true))p[k+1]=ground(p[k],p[k+2])
    }
    update()
    const n=geo.attributes.normal.array
    for(let k=0;k<p.length;k+=3){
      const x=p[k],y=p[k+1],z=p[k+2]
      const west=sm(-1100,-668,x)*sm(1271,919,x),gorge=sm(-2380,-2016,z)*sm(-503,-799,z)
      const upslope=n[k+1]
      const falloff=west*gorge*sm(23,123,y)*sm(.848,.201,upslope)
      if(falloff<.004||!natural(x,z,y))continue
      // A tilted bedding plane cuts across the steep fluvially eroded
      // slope. Ribs meet in transverse joints, with local undercutting.
      const dx=n[k],dz=n[k+2]
      const W=N(.791*x+.62*z,y*.631,63,191)
      const mark=y+.427*x-.26*z+9.13*W
      const seam=mark+.048*x+1.71*N(x,y,14,59)
      const joint=N(x*.927+z*.51+.315*y,mark*.19,27,61)
      const grade=N(mark,.24*x+.41*z,17.1,72)
      const cross=N(x-.113*y-z*.651,y*.79,9.18,93)
      const cleft=sm(.066,.849,joint*.851+grade*.644+.291*cross)
      const ribs=sm(.043,.922,grade*.95+.625*cross)
      const fine=N(x+z*.384,y+.32*z,3.6,27)
      const flake=N(x+y*.174,z-y*.314,6.43,64)
      const fault=N(seam*.986,x*.134,10.29,63)
      const upland=sm(350,575,y)
      const incision=falloff*(6.37*W+4.41*joint+3.23*grade+2.135*cross+1.455*fine-5.817*cleft+5.91*ribs+2.213*fault)
      const shift=falloff*.892*flake
      const slope=sm(.314,.067,upslope)*.19
      p[k]+=dx*incision+shift
      p[k+1]+=falloff*(3.067*grade+1.843*cross+fine+1.113*fault)+incision*slope
      p[k+2]+=dz*incision-shift*1.21
      const level=sm(.213,.671,-.31*joint+.28*W+.43*grade+.311*flake+.18*cross+.25*upslope)
      const shade=1.-falloff*(.219*cleft+.105*fault+.036*cross+.135*level)
      c[k]*=shade*(1.-.466*level);c[k+1]*=shade*(1.-.22*level);c[k+2]*=shade*(1.-.451*level)
    }
    update()
    const N0=geo.attributes.normal.array
    for(let k=0;k<p.length;k+=3){
       const x=p[k],y=p[k+1],z=p[k+2],up=N0[k+1]
       if(x<-916||x>1160||z< -2175||z> -517||y<30||up<.157||k<real||!natural(x,z,y))continue
       const r=N(x*.724+.37*z,y*.52-.16*x,43,31),b=N(z*.78+.81*x,y,71,19)
       const dark=sm(.19,.921,.49+up*.284-.447*r+.561*b)
       const w=random(),weight=(z> -1126?.0116:.0049)+(z> -1100?.204:.139)*dark
       if(w>weight)continue
       const u=N0[k],v=N0[k+2],theta=random()*tau
       if(up>.35&&random()<.274){
         // Unequal wind-pruned silhouettes, only where the rock can support them.
         grove.pine(x,y-.77,z,7.3+random()**1.231*(12.51+4*up),false)
       }else if(up>.43 && w<weight*.48)grove.tree(x,y-.314,z,up,b,.796,'near')
       else if(w<weight*.41){
         const H=3.6+10.3*random()
         grove.slab(x-u*1.88,y-1.14,z-v*1.61,H*1.347,H*.86,H*.77,.311)
         if(random()<.79)grove.scrub(x,y+H*.12,z,u,v,.731,false)
       }
    }
    return
  }
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2]
    if(limit(x,y,z)>38||y< -481)continue
    if(underside){
      const weight=sm(1525,1497,y)
      if(weight<.001)continue
      const seam=.237*x+y-.311*z
      const flake=N(.937*x+.378*z+.227*y,seam*.289,14.33,61)
      const kink=N(x-.517*z,seam*.48,6.379,152)
      const joint=N(seam+.477*flake, .628*x+.472*z,9.351,173)
      const grain=N(x+.91*z,seam,3.28,711)
      const flute=(.6*flake+.331*kink+.26*joint+.11*grain)
      const pressure=weight*(3.768*flute+1.941*joint-1.371*sm(.17,.69,.51*joint+.63*kink))
      p[i]+=pressure*.0012*(x+200)-.82*joint*weight
      p[i+1]+=weight*(1.238*grain+2.6*joint+1.13*kink)+.391*pressure
      p[i+2]+=pressure*.0018*(z+3300)
      const grey=1.+weight*(.146*flute+.098*joint+.071*grain)
      c[i]*=grey;c[i+1]*=grey;c[i+2]*=grey
      continue
    }
    const ux=x-y*.145,uz=z+y*.084
    const wide=N(ux+z*.11,uz+y*.116,19,111),coarse=N(uz,ux,8.7,92)
    const fine=N(ux+uz*.72,y*.83-z*.2,3.95,23)
    const horizon=y+x*.25-z*.17+6.91*wide
    const ledge=N(horizon,ux*.32,5.9,89)
    const foreshore=sm(1360,1670,z),scale=mix(.87,2.08,foreshore)
    const joint=sm(.16,.56,coarse*.56+fine*.39+wide*.44)
    const r=scale*min(1.,.09+abs(y)*.09)
    const k=r*(wide*1.64+.94*coarse+fine*.57-.83*joint)
    p[i]+=k+(ledge*.57*r)
    p[i+1]+=r*(wide*.78+fine*.39+ledge*.86-.78*joint)
    p[i+2]+=r*(1.77*N(uz,ux-.09*y,11.2,17)+fine*.53+ledge*.92-.51*joint)
    const shade=(1.+.077*fine+.055*coarse-.18*joint+.14*ledge)*(.94+.06*sm(-56,38,y))
    const wet=foreshore*sm(68,-88,y)
    c[i]*=shade*(1.-wet*.33);c[i+1]*=shade*(1.-wet*.24);c[i+2]*=shade*(1.-wet*.21)
  }
}

// Keep precomputed irradiance groups stable. New branch forks are registered
// separately once the measured terrain and its baked hemispheres are loaded.
let supportWood, edgeFoliage
export function groundSupports(scene) {
  if(!supportWood) return
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.968,side:T.DoubleSide})
  const o=supportWood.finish(scene,mat,'远林 · 出土老根与侧枝')
  supportWood=null
  if(edgeFoliage) {
    const m=new T.MeshLambertMaterial({map:frondMap(),alphaTest:.326,side:T.DoubleSide,vertexColors:true})
    edgeFoliage.finish(scene,m,'山脊 · 枝叶剪影')
    edgeFoliage=null
  }
}
function nursery(){
  const groveRoot=supportWood=new Batch(),fringes=edgeFoliage=new Batch()
  const offshoot=rng(193721)
  function clump(x,y,z,r,c,f){
    const n=7,rot=offshoot()*tau,top=fringes.put(x,y+r*.58,z,c,f*1.13)
    fringes.u.push(.5,.5); fringes.n.push(0,1,0)
    for(let i=0;i<n;i++){
      const a=tau*i/n+rot,dx=sin(a),dz=cos(a),q=r*(.7+.63*offshoot())
      const k=fringes.put(x+dx*q,y+q*(offshoot()*.79-.32),z+dz*q,c,f*(.51+.43*offshoot()))
      fringes.n.push(dx*.8,.6,dz*.8);fringes.u.push(.5+.488*dx,.5+.488*dz)
      fringes.i.push(top,k,top+1+(i+1)%n)
    }
  }

  const random=rng(913476),rock=new Batch(),bark=new Batch(),leaf=new Batch()
  const conifer=tint(0x344e36),bamboo=tint(0x789052),azalea=tint(0x9f733d),juniper=tint(0x304e42)
  const umber=tint(0x403831),grey=tint(0x70604b)
  const rockColor=new T.Color(),foliage=new T.Color()
  // Tilted fractures meet along a splintered keel, with no planar bottom cap.
  function pendant(x,y,z,rx,h,rz){
    const n=8+floor(random()*4),start=rock.p.length/3
    const lean=.11+random()*.34,tilt=(random()-.5)*.52,phase=random()*tau
    const tone=.78+.35*random(),sharp=.24+.38*random()
    for(let i=0;i<n;i++){
      const phi=(i+.59*random())/n*tau
      const a=cos(phi),b=sin(phi),r=.75+random()*.5
      const cut=sin(phase+phi)*.175,facet=.77+.39*random()
      for(let j=0;j<4;j++){
        const t=j===0?-.956+random()*.22+cut:j===1?-.52+random()*.3+cut:j===2?-.08+random()*.18:.59+random()*.16
        const breadth=j===0?sharp*(.66+random()*.79):j===1?.58+random()*.34:j===2?1.04:.66
        const dx=a*rx*r*breadth,dz=b*rz*r*breadth
        rockColor.copy(gneiss).lerp(paleStone,random()*.56)
        const k=facet*tone*(.40+j*.167)
        rock.put(x+dx+.27*dz+t*h*lean,y+t*h,z+dz-.22*dx+t*h*tilt,rockColor,k)
      }
    }
    const near=z> -3190&&z< -1920&&x> -638&&x<1581&&h>9&&y>813
    const butt=rock.p.length/3
    if(near){
       // A weathered, asymmetrical fracture heel with two broken ledges;
       // avoid a regular fan tapering into a straight pointed cone.
       for(let i=0;i<n;i++){
          const a=(start+i*4)*3,xx=rock.p[a],yy=rock.p[a+1],zz=rock.p[a+2]
          const A=x-lean*h*1.077,B=z-tilt*h*1.077
          const drift=sin(2.47*i+phase),angle=tau*i/n,bed=.71+.161*drift
          const H=Math.min(yy-.013*h,y+h*(-1.036+.072*sin(angle+phase)+.042*drift))
          rock.put(A+(xx-A)*bed,H,B+(zz-B)*bed,gneiss,tone*(.339+.064*drift))
          rock.put(A+(xx-A)*.351-.017*h,H-.056*h+.016*h*drift,B+(zz-B)*.351-.003*h,gneiss,tone*.36)
       }
    }
    const bottom=rock.put(x-lean*h*1.12,y-h*1.129,z-tilt*h*1.12,gneiss,.4)
    const top=rock.put(x+lean*h*.68,y+h*.72,z+tilt*h*.68,gneiss,.86)
    for(let i=0;i<n;i++){
      const a=start+i*4,b=start+((i+1)%n)*4
      for(let j=0;j<3;j++)rock.quad(a+j,a+j+1,b+j+1,b+j)
      rock.i.push(top,b+3,a+3)
      if(near){
        const A=butt+i*2,B=butt+(i+1)%n*2
        rock.quad(A,a,b,B);rock.quad(A+1,A,B,B+1)
        rock.i.push(bottom,A+1,B+1)
      }else rock.i.push(bottom,a,b)
    }
  }
  // A splintered rib of granite. Three unequal fractures and a slanting cap
  // produce natural collective outlines even on an otherwise near-vertical face.
  function slab(x,y,z,rx,h,rz,lean=0){
    const count=5+floor(random()*4),bearing=.31+(random()-.5)*.88
    const ax=cos(bearing),az=sin(bearing),base=rock.p.length/3
    const tone=.73+random()*.41,ledge=.37+random()*.46
    const tilt=(random()-.5)*.38,drift=(random()-.5)*.29
    const gorge=x>-937&&x<1070&&z< -571&&z> -2110,shore=z>1320&&abs(x-mouthX)<1785
    const high=z< -1950&&x>110&&x<1920&&y>810
    const bevel=(h>12.7||rx>9.6)&&(gorge||shore||high)
    const cage=bevel?new Batch():rock
    for(let i=0;i<count;i++){
      const a=(i+random()*.57)*tau/count
      const scale=.78+.43*random(),u=cos(a)*rx*scale,v=sin(a)*rz*scale
      const dx=ax*u+az*v,dz=az*u-ax*v
      const top=.48+tilt*cos(a)+.14*random()
      const kx=(random()-.5)*.31
      for(let j=0;j<3;j++){
        const t=j===0?-.71-random()*.40+.11*sin(a):j===1?top-.11-random()*.24:top
        const f=j===0?.54+.48*random():j===1?.82+random()*.33:ledge+.14*random()
        const xx=x+dx*f+h*t*lean,zz=z-dz*f+h*t*drift
        rockColor.copy(gneiss).lerp(paleStone,.24+random()*.62)
        if(j===2 && random()<.56)rockColor.lerp(ridgeMoss,.47)
        cage.put(xx,y+h*t,zz,rockColor,tone*(j===0?.41:j===1?.83:.99)+kx)
      }
    }
    // Use the original contact points as a control cage. The adjoining
    // radial lobes share their vertical folds. This also preserves the random
    // stream used for trees, headlands, shore rocks and nearby buildings.
    if(bevel){
      const P=cage.p,C=cage.c
      const west=gorge&&x> -617&&x<163&&z< -1510&&y>169
      const steps=west?[0,.314,.487,.546,.708,.831,.973,1.0,1.163,1.357,1.436,1.604,1.788,1.947,2]:(rx>21||h>29)?[0,.431,.846,1,1.452,1.82,2]:[0,.767,1,1.608,2]
      const L=steps.length,facets=west?4:2,M=count*facets,phase=1.7*x+.248*y+z
      const split=.5+.5*sin(.37*phase+1.9*cos(z*.209)),apex=(.095*sin(x*.913+z*.391))
      const cut=(i,j)=>((i+count)%count)*9+j*3
      function sample(arr,ii,k){
        let a=cut(ii,0)+k,b=cut(ii+1,0)+k
        if(sub===0)return .902*arr[a]+.049*(arr[b]+arr[cut(ii-1,0)+k])
        if(west){
          const u=sub/facets,s=u*(1-u)
          return (1.-u)*arr[a]+u*arr[b]+.113*s*(arr[a]+arr[b]-arr[cut(ii-1,0)+k]-arr[cut(ii+2,0)+k])
        }
        // A shallow chord rounds the junction while retaining a cleft on
        // every third vertical seam. No change to the overall contour.
        return .546*(arr[a]+arr[b])-.046*(arr[cut(ii-1,0)+k]+arr[cut(ii+2,0)+k])
      }
      let sub=0
      for(let i=0;i<M;i++){
        sub=i%facets
        const k=floor(i/facets),flake=sin(phase+3.441*i)*.54+.39*cos(.41*phase+5.958*i)
        const pp=new Array(9),cc=new Array(9)
        for(let a=0;a<9;a++){pp[a]=sample(P,k,a);cc[a]=sample(C,k,a)}
        for(let U of steps){
          const j=Math.min(1,floor(U)),a=3*j,t=U-j
          const f=(q,s)=>q[s+a]*(1-t)+q[s+a+3]*t
          const px=f(pp,0),py=f(pp,1),pz=f(pp,2)
          const seam=.089*flake+.043*sin(4.13*U+i*4.11+phase)
          let F=1+seam+.074*sin(t*Math.PI)-.033*U*U*U*.164
          const xx=x+lean*(py-y),zz=z+drift*(py-y)
          let lift=.022*h*sin(Math.PI*t)*cos(2.58+1.727*i+phase)+.0033*h*flake
          let g=1.+seam*.831+.047*sin(.566*phase+i*.737-7.16*U)
          if(west){
            // A shared inclined fault, channels and eroded steps break up
            // the summit without moving the rock's buried anchor.
            const angle=tau*i/M
            const slope=(px*.028+pz*.034+py*.108)+.28*cos(phase+angle*2.)
            const cut=.47*sm(.46,.554,U)-.69*sm(1.328,1.443,U)
            const vein=.5+.5*cos(5*angle-.28*U+.863*sin(3*angle)+.22*phase)
            const stress=sin(slope)+.42*cos(3.19*slope-angle)
            const top=sm(.79,1.94,U)
            F+=sm(0,.49,U)*(.091*stress+.123*cut-.155*vein**6+top*(.101-.242*split))
            lift+=h*(top*(apex+.069*cos(2*angle+phase)+.058*sin(angle+.073*phase))+.012*stress)
            g*=.936+.092*stress-.193*vein**6+.047*cut
          }
          rock.p.push(xx+(px-xx)*F,py+lift,zz+(pz-zz)*F)
          rock.c.push(f(cc,0)*g,f(cc,1)*g,f(cc,2)*g)
        }
      }
      const top=rock.put(x+h*lean*.55,y+h*(west?.573+apex:.58),z+h*drift*.55,rockColor,.90)
      const bottom=rock.put(x-h*lean,y-h*1.26,z-h*drift,rockColor,.59)
      for(let i=0;i<M;i++){
        let a=base+i*L,b=base+(i+1)%M*L
        for(let j=1;j<L;j++)rock.quad(a+j-1,a+j,b+j,b+j-1)
        rock.i.push(top,b+L-1,a+L-1,bottom,a,b)
      }
      return
    }
    const top=rock.put(x+h*lean*.55,y+h*.58,z+h*drift*.55,rockColor)
    const bottom=rock.put(x-h*lean,y-h*1.26,z-h*drift,rockColor,.59)
    for(let i=0;i<count;i++){
      const a=base+i*3,b=base+(i+1)%count*3
      rock.quad(a,a+1,b+1,b);rock.quad(a+1,a+2,b+2,b+1)
      rock.i.push(top,b+2,a+2,bottom,a,b)
    }
  }
  function stone(x,y,z,u,up,v,near){
    const height=(near?17:20)+random()**1.69*(near?47:67)
    const aspect=.229+.365*random(),r=height*aspect
    const off=r*(random()*.39-.21)
    slab(x+u*off,y-height*.23,z+v*off,r,height,r*(.59+random()*.46),.055+random()*.153)
    if(random()<.47){
      const d=r*random()
      slab(x+v*d,y-height*.32,z-u*d,r*.51,height*.84,r*.47,.11)
    }
  }
  // A crown in the bridge gorge is a group of nested whorls. The tips,
  // rather than the crown centre, carry the illuminated needle sprays.
  const coneR=rng(772249)
  function whorl(x,y,z,rx,h,rz,color,brightness,weight=1){
    const lobe=coneR()*tau,branches=weight===2?10:weight===1?6:4
    const rclr=color.clone().lerp(conifer,.35*coneR())
    for(let k=0;k<branches;k++){
      const a=lobe+k*2.3999+coneR()*.203,t=k/(branches-1),length=(.56+coneR()*.26)*(1.-t*t*.56)
      const co=cos(a),si=sin(a),px=x+rx*length*co,pz=z+rz*length*si
      const py=y+h*(t*.96-.17+.24*(coneR()-.5))
      const w=rx*(.41+.26*coneR())*(1-.48*t),dz=rz*(.33+.21*coneR())*(1-.36*t)
      const base=leaf.p.length/3,count=weight===2?9:weight===1?7:5
      const tilt=.12+.27*coneR(),dy=dz*(.52+.42*coneR())
      const bright=brightness*(.68+.46*t+coneR()*.37)
      const center=leaf.put(px,py+dy*.83,pz,rclr,bright*1.29)
      leaf.u.push(.5,.5);leaf.n.push(.28*co,.94,.28*si)
      const bot=leaf.put(px-w*.18*co,py-dy*.64,pz-dz*.16*si,rclr,bright*.29)
      leaf.u.push(.5,.5);leaf.n.push(-.13*co,-.92,-.13*si)
      if(weight>0)limb(bark,x,y-.16*h,z,px,py,pz,min(.21,rx*.035),.035,grey,3)
      for(let j=0;j<count;j++){
        const az=tau*(j+.19*coneR())/count,ca=cos(az),sa=sin(az)
        const u=ca*co-sa*si,v=ca*si+sa*co,r=.79+.51*coneR()
        const ring=leaf.put(px+w*u*r,py+dy*((coneR()-.48)*.68+tilt*ca),pz+dz*v*r,rclr,bright*(.54+.58*coneR()))
        leaf.u.push(.5+.49*ca,.5+.49*sa);leaf.n.push(u*.86,.49+.17*coneR(),v*.86)
        const next=base+2+(j+1)%count
        leaf.i.push(center,next,ring,bot,ring,next)
      }
    }
  }
  function windswept(x,z,h,dir){
    const y=ground(x,z)-.37,wood=tint(0x59483a).lerp(grey,coneR()*.4)
    const main=tint(0x273c29).lerp(tint(0x516038),.16+.54*coneR())
    const stem=(u)=>{
      let p=u*.192+sin(u*7.4)*.041+u*u*.184
      return [x+h*(cos(dir)*p+sin(4.4*u)*.025),y+u*h,z+h*(sin(dir)*p+.054*sin(7.9*u))]
    }
    // Exposed buttress roots fall into the fissures of the slope.
    const radius=h*.027
    for(let j=0;j<9;j++){
       const a=dir+tau*j/9,d=h*(.071+.055*coneR())
       const A=stem(.061),B=[x+.44*d*cos(a),y+.41,z+.44*d*sin(a)],C=[x+d*cos(a),y-2.36,z+d*sin(a)]
       limb(bark,...A,...B,radius*.96,radius*.56,wood,8)
       limb(bark,...B,...C,radius*.56,radius*.089,wood,6)
    }
    for(let j=-2;j<19;j++){
      const k=j/19,p=stem(k),q=stem(k+1/19)
      const thick=radius*pow(1.05-k,.84)
      limb(bark,...p,...q,thick*1.08,radius*pow(1.06-(k+1/19),.84),wood,10)
      if(j<4||j===6||j===9)continue
      const leaves=main.clone().lerp(bamboo,.264*coneR())
      const a=j*2.40+dir+coneR()*.37,reach=h*(.274+.28*coneR())*(1.13-.759*k)
      const point=(t)=>{
        const swing=.067*sin(7.*t+j)+.21*t
        return [p[0]+reach*t*cos(a+swing),p[1]+reach*(.083*t+.219*t*t-.064*sin(t*4.37)+.061*sin(7*t)),p[2]+reach*t*sin(a+swing)]
      }
      for(let b=0;b<7;b++){
        const t=b/7,A=point(t),B=point((b+1)/7)
        limb(bark,...A,...B,thick*.61*(1-t),thick*.61*(1.11-(b+1)/7),wood,7)
        if(b<2)continue
        const side=(b&1?1:-1),tilt=a+side*(.662+coneR()*.743),span=reach*(.41+coneR()*.148)*(1.-t*.58)
        const X=A[0]+span*cos(tilt),Y=A[1]+span*(.48+coneR()*.43),Z=A[2]+span*sin(tilt)
        const fork=[(A[0]+X)*.5,A[1]+(Y-A[1])*.22,(A[2]+Z)*.5]
        limb(bark,...A,...fork,thick*.305,thick*.204,wood,6)
        limb(bark,...fork,X,Y,Z,thick*.201,.046,wood,4)
        const w=h*(.057+.05*coneR())
        whorl(X,Y,Z,w,.54*w,.81*w,leaves,.78+.56*k,2)
        if(b!==6&&coneR()<.49)whorl(...fork,.55*w,.41*w,.71*w,main,.88,1)
      }
      const tip=point(1)
      whorl(...tip,h*.096,h*.071,h*.098,leaves,1.21,2)
    }
    whorl(...stem(.976),h*.164,h*.132,h*.15,main,1.36,2)
  }
  function crown(x,y,z,rx,h,rz,color,exposure,high=false){
    const west=z< -1490&&z> -2090&&x> -569&&x<130&&y>165
    if(west){
       const hScale=.5+.5*sin(x*.177+z*.443)
       h*=.67+.62*hScale
       rx*=.761+.264*hScale
       rz*=1.09-.291*hScale
       if(abs(x+317)<47&&z> -1938&&z< -1744)rx*=.69
       if(rx>3.76 && sin(1.42*x+9*z)>.09)
          whorl(x,y,z,rx*1.017,h*1.15,rz*1.092,color,.968*exposure,rx>6?1:0)
    }
    const nearFace=z< -1150&&z> -1490&&x> -802&&x< -380&&y>276
    if(nearFace && rx>1.64){
      whorl(x,y,z,rx,min(rx*1.15,max(rx*.53,h)),rz,color,exposure,x< -548&&z> -1321?1:0);return
    }
    const mass=h>rx*.446
    const full=mass && (high || (abs(x)<1940 && z>-2280 && z< -490))
    const count=full?6+floor(random()*2):high?7:5
    const twist=random()*tau,ux=cos(twist),uz=sin(twist)
    const id=leaf.p.length/3
    if(full){
      // Three off-axis leaders with unequal spread, joined by a shallow crown.
      // The shadow side carries a lower, wider mass of old boughs.
      for(let j=0;j<3;j++){
        const a=(j+.48)*tau/3,depth=.34+.24*random()
        const ax=cos(a),az=sin(a),dx=ux*ax-uz*az,dz=ux*az+uz*ax
        leaf.put(x+dx*rx*depth,y+h*(.45+random()*.67),z+dz*rz*depth,color,exposure*(1.045+random()*.44))
        leaf.n.push(dx*.56,.83,dz*.56);leaf.u.push(.5+.49*ax*depth,.5+.49*az*depth)
      }
      leaf.i.push(id,id+2,id+1)
    }else{
      leaf.put(x+rx*(random()-.5)*.65,y+h*.66,z+rz*(random()-.5)*.61,color,exposure*1.52)
      leaf.n.push(0,1,0);leaf.u.push(.5,.5)
    }
    const rim=leaf.p.length/3
    for(let i=0;i<count;i++){
      const phi=(i+(random()-.5)*.36)*tau/count
      const ax=cos(phi),az=sin(phi),r=.83+.35*random(),dx=ux*ax-uz*az,dz=ux*az+uz*ax
      const k=leaf.put(x+dx*rx*r,y+(random()-.48)*h*.64,z+dz*rz*r,color,exposure*(.46+.71*random()))
      leaf.n.push(dx,.24+.28*random(),dz)
      leaf.u.push(.5+.49*ax,.5+.49*az)
      const a=full?floor((i+.5)*3/count):0,b=full?floor((i+1.5)*3/count)%3:0,next=rim+(i+1)%count
      leaf.i.push(id+a,next,k)
      if(a!==b)leaf.i.push(id+a,id+b,next)
    }
    if(full){
      const foot=leaf.put(x+(random()-.5)*rx*.52,y-h*.64,z+(random()-.5)*rz*.51,color,exposure*.68)
      leaf.n.push(0,.22,.91);leaf.u.push(.48,.44)
      for(let i=0;i<count;i++)leaf.i.push(foot,rim+i,rim+(i+1)%count)
    }
  }
  function pine(x,y,z,h,hero){
    const theta=random()*tau,dx=cos(theta),dz=sin(theta),lean=h*(random()*.26-.09)
    const tone=random(),steps=hero?6:4
    const wood=umber.clone().lerp(grey,random()*.58)
    const needle=conifer.clone().lerp(juniper,tone).lerp(bamboo,.10+random()*.22)
    const thick=h*(.018+random()*.015)
    let px=x,py=y-h*.18,pz=z
    for(let j=1;j<=steps;j++){
      const t=j/steps,k=t*t*lean+sin(t*5.2)*h*.051
      const xx=x+k*dx,yy=y+t*h,zz=z+k*dz
      limb(bark,px,py,pz,xx,yy,zz,thick*(1.16-(j-1)/steps),thick*(1.16-t),wood,hero?6:4)
      if(t>.29){
        const branches=hero?3:2
        for(let i=0;i<branches;i++){
          const a=theta+j*2.4+i*tau/branches+random()*.42
          const ux=cos(a),uz=sin(a),reach=h*(.285+random()*.198)*(1.28-.68*t)
          const x1=xx+ux*reach,y1=yy+h*(.02+random()*.11),z1=zz+uz*reach
          if(hero){
            const midX=xx+ux*reach*.52,midY=yy+reach*.044,midZ=zz+uz*reach*.52
            limb(bark,xx,yy,zz,midX,midY,midZ,thick*.48,thick*.29,wood,4)
            limb(bark,midX,midY,midZ,x1,y1,z1,thick*.31,thick*.086,wood,3)
          }else limb(bark,xx,yy,zz,x1,y1,z1,thick*.43,thick*.097,wood,3)
          const w=h*(.153+.11*random()),illum=.81+.41*t
          crown(x1,y1,z1,w,w*(.27+random()*.29),w*.95,needle,illum,hero)
          if(hero){
            crown(x1+uz*w*.71,y1+w*.098,z1-ux*w*.71,w*.65,w*.28,w*.71,needle,illum,true)
            crown(x1-uz*w*.57,y1+w*.154,z1+ux*w*.57,w*.72,w*.32,w*.52,needle,illum,true)
          }
        }
      }
      px=xx;py=yy;pz=zz
    }
    crown(px,py+h*.03,pz,h*.29,h*.141,h*.27,needle,1.35,true)
  }
  function scrub(x,y,z,u,v,ao,hero){
    const width=(hero?5:7)+random()**1.17*(hero?9:12),phase=random()*tau
    const old=.74+.31*random()
    foliage.copy(juniper).lerp(bamboo,.17+random()*.37).lerp(conifer,.12)
    const count=hero?3:2
    for(let j=0;j<count;j++){
      const r=width*(1-.19*j),ox=.63*width*sin(phase+j*2.41),oz=.51*width*cos(phase+j*2.41)
      const d=j?.42:.04
      const xx=x+u*width*d+(j?ox:0),zz=z+v*width*d+(j?oz:0)
      const yy=y+width*(.29-.24*j+.14*random())
      if(!hero&&z<950&&y>146)limb(groveRoot,x-u*width*.27,y-width*.66,z-v*width*.27,xx,yy,zz,width*.107,width*.027,umber,4)
      if(hero || z>1300){
        limb(bark,x-u*2.91,y-1.64,z-v*2.91,xx,yy+.077*width,zz,width*.049,width*.013,umber,4)
        if(hero && j===0 && N(x,z,37,11)>.074){
          const scale=width*(.21+.32*coneR())
          for(let q=0;q<3;q++)whorl(x+ox*(q-1)*.81+u*width*.33,y-width*(.31+q*.21),z+oz*(q-1)*.81+v*width*.33,scale,scale*.86,scale*.89,foliage,.57+.372*ao,0)
        }
      }
      crown(xx,yy,zz,r,r*(j?.41:.64),r*(.64+random()*.41),foliage,old*(.61+.63*ao),false)
    }
    if(hero && random()<.018)pine(x,y-.13*width,z,width*1.65,false)
  }
  function tree(x,y,z,up,a,ao,quality){
    const hero=quality==='hero',near=quality!=='far'
    const h=(near?7:7.5)+random()**1.51*(near?14:19)
    const choice=.19+random()*.327+.447*N(x,z,76,4)
    const old=.92-.29*N(x,z,120,32)+random()*.33
    const high=hero || (near && ((z<-1640 && x>660) || z>1360))
    if(random()<(hero?.156:high?.136:near?.082:.039)){
      pine(x,y-.5,z,h*(1.15+random()*.48),high && random()<.16)
      return
    }
    foliage.copy(juniper).lerp(bamboo,sat(choice)).lerp(conifer,.19+.15*a)
    if(N(x,z,119,15)>.65 && random()<.22)foliage.lerp(azalea,.37+.43*random())
    const variegation=N(x,z,119,81)*.7+N(x,z,39,12)*.32
    const w=h*(.32+.368*random())*(1-.32*variegation),exposure=(.38+.67*ao)*old*(.77+.32*up-.17*variegation)
    foliage.lerp(conifer,sm(.1,.56,variegation)*.7)
    if(variegation<-.43)foliage.lerp(azalea,.18+.16*abs(variegation))
    const rise=h*(.23+.19*random())
    if(near && up<.58)limb(bark,x,y-2,z,x,y+h*.77,z,h*.033,h*.008,umber,3)
    const braced=y>137 && y<1590 && z<970 && abs(x)<3090
    if(braced) {
      const dx=h*.047*sin(z*.76+x),dz=h*.061*cos(x*.375)
      limb(groveRoot,x-dx,y-h*.61,z-dz,x,y+rise,z,h*.099,h*.039,umber,5)
      if(h>10.2)limb(groveRoot,x,y-.08*h,z,x+dx*4,y+rise*.944,z+dz*3,h*.046,h*.012,umber,3)
    }
    if(braced && y<1040 && x<1341 && x>-2175 && z<143 && z>-2490 && h>9.79){
      const rot=offshoot()*tau
      const n=2+floor(offshoot()*3)
      for(let k=0;k<n;k++){
        const scale=.29+.512*offshoot(),r=w*scale
        const a=rot+2.4*k,offset=1.02-scale*.466
        const px=x+sin(a)*w*offset,pz=z+cos(a)*w*offset,py=y+rise+h*(.44*offshoot()-.13)
        clump(px,py,pz,r,foliage,exposure*(.88+.35*offshoot()))
        limb(groveRoot,x,y+.05*h,z,px,py,pz,h*.032,h*.013,umber,3)
      }
    }
    const thickness=h*(.49+.38*variegation+.13*up)
    crown(x,y+rise,z,w,thickness,w*(.52+random()*.69),foliage,exposure,high)
    const n=hero?2+floor(random()*2):high?2:near?1+ +(random()<.41):+(random()<.27)
    const axis=random()*tau
    for(let j=0;j<n;j++){
      const a=axis+j*2.39,spread=w*(.49+.38*random()),r=w*(.32+.38*random())
      const xx=x+spread*sin(a),zz=z+spread*cos(a),yy=y+rise+h*(.31+.14*variegation-.12*j+.048*sin(x*.7))
      if(braced)limb(groveRoot,x,y+rise*.71,z,xx,yy,zz,h*.047,h*.011,umber,4)
      crown(xx,yy,zz,r,r*(.39+random()*.19),r*(.7+random()*.36),foliage,exposure*(1.18-.19*j),false)
    }
  }
  function finish(scene,m){
    const needles=new T.MeshLambertMaterial({map:frondMap(),vertexColors:true,alphaTest:.48,side:T.DoubleSide})
    needles.name='松针与阔叶'
    needles.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Diffuse translucency of the many superimposed leaves, even when
        // small boughs are in the shadow of the rock wall.
        float fleck=texture2D(map,vMapUv).r;
        outgoingLight+=diffuseColor.rgb*(.032+.086*fleck)+vec3(.001,.0023,.0016);
        #include <opaque_fragment>
      `)
    }
    const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
    for(const [x,z,h,a] of [[-636,-1260,36.1,.39],[-617,-1274,27.4,-.42],[-591,-1266,25.7,-.17],[-591,-1244,29.7,.19],[-613,-1237,21.34,.48],[-631,-1294,29,-1.58],[-664,-1265,31,.21],[-709,-1241,22,.08],[-503,-1202,24,.64]]){
      windswept(x,z,h,a)
    }
    breakStone(rock)
    const relief=rock.finish(scene,m,'斜岩 · 风化碎裂带')
    relief.geometry.attributes.position.sourceZone=rock.sourceZone
    bark.finish(scene,wood,'松枝 · 虬干')
    leaf.finish(scene,needles,'林海 · 松针与阔叶')
  }
  return {tree,scrub,stone,slab,pendant,pine,finish,rock}
}
// Water flowing into the river. UV.x measures metres along the current, so foam
// crosses the ledges and accelerates down a drop instead of restarting at a seam.
function cascade(scene){
  const random=rng(784),water=new Batch(),paint=new T.Color(),clock={value:0}
  const fan=new T.DataTexture(Uint8Array.from({length:65536},()=>floor(256*random())),256,256,T.RedFormat)
  fan.minFilter=fan.magFilter=T.LinearFilter
  fan.wrapS=fan.wrapT=T.RepeatWrapping
  fan.needsUpdate=true
  const surface=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{clock,stochastic:{value:fan}},
    vertexShader:`
      varying vec3 vFlow;
      varying vec3 wp;
      varying vec2 path;
      void main(){
        vFlow=color;
        wp=position;
        path=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vFlow,wp;
      varying vec2 path;
      uniform float clock;
      uniform sampler2D stochastic;
      float noise(vec2 x){
        vec2 f=fract(x);
        return texture2D(stochastic,(floor(x)+.5+f*f*(3.-2.*f))/256.).r;
      }
      float foam(vec2 q){
        return noise(q)*.46+noise(q*2.11)*.29+noise(q*4.31)*.17+noise(q*8.9)*.08;
      }
      void main(){
        vec3 eye=normalize(cameraPosition-wp);
        float falls=vFlow.r;
        float shoal=max(vFlow.g,0.);
        float jets=clamp(-vFlow.g,0.,1.);
        float bank=smoothstep(.57,1.,vFlow.b);
        vec2 st=vec2(path.y,path.x);
        float eddy=foam(st*vec2(.11,.053)-vec2(.3,1.5)*clock);
        vec2 current=st*vec2(.57,mix(.31,.041,falls))+vec2(eddy*1.66,-clock*(1.72+falls));
        float a=foam(current),b=foam(current*2.19+vec2(3.,-.47*clock));
        float ripples=smoothstep(.585,.81,.62*a+.38*b+.15*bank+.09*shoal);
        float tongues=foam(vec2(path.y*.38+eddy,path.x*.008-clock*.93));
        vec3 base=normalize(cross(dFdx(wp),dFdy(wp)));
        float plunge=1.-smoothstep(.22,.87,abs(base.y));
        float fissures=noise(vec2(path.y*.137+.27*eddy,path.x*.009-clock*.063));
        float rift=foam(vec2(path.y*.061+.41*eddy,path.x*.004+4.71));
        float margin=.51+.31*rift+.122*tongues;
        float northLedge=smoothstep(-417.,-385.,wp.x)*(1.-smoothstep(-254.,-193.,wp.x))*smoothstep(-1990.,-1914.,wp.z)*(1.-smoothstep(-1729.,-1701.,wp.z));
        plunge=max(plunge,northLedge*smoothstep(.25,.718,falls)*.761);
        margin-=northLedge*(.136*eddy+.137*fissures);
        float volume=.27*tongues+.26*fissures+.28*rift+.19*a;
        float cascadeLane=max(smoothstep(370.,409.,wp.y)*(1.-smoothstep(535.,585.,wp.y)),smoothstep(36.,144.,wp.y)*(1.-smoothstep(281.,366.,wp.y)));
        float waist=northLedge*cascadeLane;
        float impact=northLedge*(1.-smoothstep(4.,63.,abs(wp.y-370.)));
        float northernRifts=smoothstep(.58,.81,noise(vec2(path.y*.221+sin(path.x*.014)*.34,path.x*.016+clock*.158)));
        margin-=waist*(.053+.13*northernRifts);margin+=impact*.115;
        if(plunge>.32 && (vFlow.b>margin||volume<.292+.207*vFlow.b+waist*(.087*northernRifts+.018)))discard;
        if(jets>.0 && (.419*tongues+.346*fissures+.235*eddy < .313+.22*vFlow.b+.083*jets))discard;
        vec3 n=normalize(base+vec3(a-.5,b-a,b-.5)*.42);
        float fr=pow(1.-abs(dot(eye,n)),3.);
        vec3 c=mix(vec3(.014,.043,.036),vec3(.063,.147,.133),a);
        float shade=.54+.425*smoothstep(.166,.76,foam(wp.xz*.026+4.061));
        c=mix(c,vec3(.34,.46,.548),fr*.68);
        float white=clamp(.13*shoal+falls*(.154+tongues*.431)+ripples*.86,0.,1.);
        float border=smoothstep(.408,.98,vFlow.b)*(.58+.48*eddy);
        white+=.31*smoothstep(.46,.75,a+.231*border)*border+.13*shoal*b;
        c=mix(c,vec3(.76,.89,.89)*(.43+.38*b+.22*tongues),white);
        // Dense spray carries the sky colour. Narrow green filaments reveal the
        // deep stone behind and break up the sheet along its entire length.
        vec3 drops=mix(vec3(.066,.135,.142),vec3(.78,.91,.92),smoothstep(.23,.78,volume));
        drops*=.64+.38*eddy+.2*b;
        c=mix(c,drops,plunge*.92);
        c*=mix(.637,.971,smoothstep(260.,906.,wp.y))*mix(shade,1.,falls*.58);
        c*=1.-.42*border;
        float tornEdge=smoothstep(.38,.79,vFlow.b+.141*(.52-eddy))*northLedge*falls;
        float aerated=foam(vec2(path.y*1.196+.824*rift,path.x*.096-clock*1.91));
        c*=1.+.468*(aerated-.55)*northLedge;
        c=mix(c,c*vec3(.728,.819,.831)*(.739+.628*volume),waist*.7);
        c=mix(c,vec3(.691,.795,.811)*(.49+.47*aerated+.221*tongues),jets*.78);
        vec2 falling=vec2(.618*wp.x+.131*wp.z+rift*1.211,.029*wp.y+clock*1.01);
        float froth=foam(falling+vec2(.89*tongues,.173*eddy));
        float column=smoothstep(.279,.693,foam(falling*vec2(.287,.432)+3.12));
        float shadeN=.75+.25*smoothstep(.37,.62,foam(wp.xy*.0164+wp.z*.0175));
        c*=mix(1.,shadeN*(.43+.58*column+.39*froth),northLedge);
        c=mix(c,c*vec3(.806,.913,.978),northLedge*(.49+.27*column));
        // The lip and lower basin are separated by a step. Lose coherent 
        // jet coverage to spray above the step, never at a rectangular mesh end.
        float gorgeLane=smoothstep(-407.,-357.,wp.x)*(1.-smoothstep(-258.,-223.,wp.x))
          *smoothstep(-1975.,-1922.,wp.z)*(1.-smoothstep(-1720.,-1697.,wp.z));
        if(gorgeLane>.01 && wp.y>25.){
          float t=wp.y*.029+clock*1.346;
          float eddies=.5+.192*cos(.86*wp.x+.219*wp.z+3.1*sin(t-.3))+.158*sin(1.284*wp.x+1.38*t+.3*sin(wp.z))+.133*sin(wp.z*.423+t*1.4);
          float row=clamp((wp.y-373.)*.031,0.,1.);
          float thread=clamp(eddy*.201+rift*.187+.161*froth+.451*eddies,0.,1.);
          float scatter=smoothstep(.19,.71,thread);
          float landing=1.-smoothstep(3.,62.,abs(wp.y-369.-8.73*(eddies-.5)));
          if(jets>.001){
             float dissolve=smoothstep(.63,.906,jets);
             float plumeA=clamp(1.-dissolve,0.,1.)*(1.-.461*vFlow.b)*(.17+.83*scatter);
             if(plumeA<.156+.19*eddies+.16*rift)discard;
          }
          if(landing>.21 && vFlow.b>.151 && thread < .242+.34*landing+.164*vFlow.b)discard;
          c*=mix(1.,.403+.571*scatter+.264*column,gorgeLane);
          c=mix(c,vec3(.198,.246,.222)*(.626+.517*thread),gorgeLane*(1.-scatter)*.489);
          c*=mix(1.,.669+.314*thread,gorgeLane*landing);
        }
        if(tornEdge>.043 && .42*rift+.31*aerated+.27*tongues<.37+.256*tornEdge)discard;
        float skyTime=smoothstep(744.,1283.,cameraPosition.y);
        float sunDisc=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.65,.52,-.58)))),116.);
        // The lake at 890 m is shaded by the islands after the ascent.
        // Its specular lobe then picks up the night sky and the near ridge.
        float shadeRim=smoothstep(.31,.98,vFlow.b);
        vec3 nightPond=vec3(.014,.047,.112)*(.43+.39*a+.244*eddy)*(1.-shadeRim*.72);
        nightPond+=vec3(.068,.109,.194)*fr*(.38+.884*column);
        c=mix(c,nightPond,skyTime*smoothstep(781.,865.,wp.y)*(1.-falls));
        c+=vec3(1.,.82,.54)*sunDisc*mix(3.4,.004,skyTime)*(1.-falls);
        gl_FragColor=vec4(c,1.);
      }`
  })
  function pool(){
    const n=112
    for(const r of [0,.54,.87,.95,1.067])for(let i=0;i<=n;i++){
      const phi=tau*(i%n)/n
      let dx=cos(phi)*119/.98,dz=sin(phi)*119/1.04
      const k=r*(1+(119-lakeR(lake[0]+dx,lake[2]+dz))/119)
      const x=lake[0]+dx*k,z=lake[2]+dz*k
      water.put(x,lake[1]-.018,z,paint.setRGB(0,sm(.29,.013,r),sm(.89,1.03,r)*.81))
      water.u.push(lake[0]-x,z-lake[2])
    }
    water.grid(n+1,5,true,1)
  }
  pool()
  function flow(start,end,rows,cols,north){
    let arc=0,prev
    for(let i=0;i<rows;i++){
      const q=mix(start,end,i/(rows-1)),f=north?spring(q):stream(q)
      const y=f.y
      if(prev)arc+=hypot(q-prev.q,y-prev.y)
      prev={q,y}
      const fall=north?max(sm(.06,.32,f.t)*sm(.455,.37,f.t),sm(.43,.64,f.t)):f.fall?sm(0,.4,f.t):0
      const splash=north?max(sm(.46,.36,f.t)*sm(.26,.36,f.t),sm(.89,1,f.t)):f.fall?0:sm(.38,.02,f.t)
      for(let j=0;j<cols;j++){
        const u=j/(cols-1)*2-1
        const spread=u*(f.w*(1+.128*N(q,u*6,24)+.052*N(q,6,9,21))+6.03)
        const drift=(.93*N(q,u*17,46)+.21*N(q,u*13,13))*fall*4
        const plunge=north?sm(.409,.656,f.t)*sm(1.,.816,f.t):0
        // Carry the separated jet clear of the jagged profile of the bank.
        const wind=plunge*(4.3*N(q,u*21,28,113)+2.8*sin(u*9+q*.263))
        const first=north?sm(.054,.182,f.t)*(1.-sm(.253,.376,f.t)):0
        const second=north?sm(.461,.631,f.t)*(1.-sm(.692,.963,f.t)):0
        const waist=first+.788*second
        const cut=waist*(.173+.031*sin(q*.177+u*.967))
        const release=north?sm(.73,.884,f.t):0
        const x=north?f.x+spread*(1-.114*plunge-cut+.083*release)+drift+plunge*7+waist*3.71:q
        const z=north?q+first*12.7+plunge*(17.66+2.86*sin(5.3*u+q*.053))+wind:f.z+spread+drift
        const ripple=(.29+fall*1.134+splash*.81)*N(x,z,4,36)+.28*N(x,z,7,1)+.15*N(x,z,2,14)
        water.put(x,y+ripple,z,paint.setRGB(fall,splash,abs(u)))
        water.u.push(arc,spread)
      }
    }
    water.grid(cols,rows)
  }
  flow(1105,-261,1181,48,false)
  flow(-2240,-1736,853,62,true)
  // Slip sheets leave the lip as separate jets, with two airborne arcs
  // between the spring, the intermediate rock basin and the lower river.
  const jets=rng(312457)
  for(const [zA,zB,H,bed,amount] of [[-1934.55,-1867.67,586,368,17],[-1853.04,-1736,368,-2,35]]){
    const source=spring(zA),mouth=spring(zB),time=Math.sqrt(2*(H-bed)/9.81)
    for(let lane=0;lane<amount;lane++){
      const side=lane%2===0?1:-1,p=jets()*6.28318
      const x0=source.x+side*(4.521+jets()*7.962)
      const dx=(mouth.x-x0+side*(5+jets()*16))/time
      const speed=(zB-zA+jets()*11-.5)/time
      const r=.861+jets()**1.33*(H<400?5.113:3.82)
      const out=side*(2.3+3.96*jets())
      for(let i=0;i<=56;i++){
        const f=i/56,t=time*f,travel=sin(Math.PI*f)
        const drift=travel*(out+.82*sin(11*f+p))
        const x=x0+dx*t+drift
        const y=H-4.905*t*t
        const z=zA+speed*t+travel*(8.11+4.7*cos(p)+2.021*sin(7*f+p))
        for(let j=0;j<=6;j++){
          const u=j/3-1,extent=r*(.87-.349*travel+f*f*.623+.118*cos(15*f+p))
          water.put(x+u*extent,y+.36*sin(u*3.14+p+4*f),z+extent*1.173*(u*.392+.42*sin(p+u*2.041)),paint.setRGB(1,-(.41+.54*f),abs(u)*.954))
          water.u.push(2.46*t*t+3.6*t+lane*138.92,lane*24.337+u*r*3.82)
        }
      }
      water.grid(7,57)
    }
  }
  // Continuous cataract launched past the upper rocky lip. Independent jets 
  // split laterally and entrain an air plume as they accelerate into the basin.
  const lag=rng(20261214)
  for(let i=0;i<45;i++){
    const v=lag()*2-1,seed=lag()*tau,xc=-323+15.6*v,xf=-313+v*22+lag()*6
    const lip=-1936+lag()*7.1
    const travel=6.774+lag()*.711,speed=12.1+lag()*6.4
    const r=.38+lag()**1.45*2.48
    for(let j=0;j<=80;j++){
      const k=j/80,t=travel*k,y=586.5-4.905*t*t
      const z=lip+speed*t-1.71*k*k+1.9*sin(seed+t)*k
      const x=mix(xc,xf,k)+3.66*sin(2.57*k+seed)*k+.72*sin(2.46*t+seed)
      for(let c=0;c<6;c++){
        const u=c/2.5-1,s=r*(1.-.227*k+1.13*k*k*k+.163*cos(17*k+seed))
        water.put(x+u*s,y+.23*cos(seed+k*19+u),z+.51*s*(u+.49*sin(u*2.1+seed)),paint.setRGB(1,-(.29+.7*k),abs(u)*.97))
        water.u.push(4.905*t*t+speed*t+i*67.2,u*s*2.86+19.318*i)
      }
    }
    water.grid(6,81)
  }
  // Smaller side spillways feed the lower fall with a nonuniform width.
  for(let i=0;i<22;i++){
    const u=lag()*2-1,seed=lag()*tau,xc=-311+u*17.61
    const lip=-1863+lag()*12.41,rv=.59+lag()*2.694
    for(let j=0;j<=58;j++){
      const k=j/58,t=k*8.63,y=369.4-4.905*t*t
      const z=lip+15.27*t+8.19*sin(seed)*k+1.431*sin(seed+t*.71)
      const x=xc-(20+21*cos(seed))*k+sin(seed+3.5*k)*k*6.9
      for(let c=0;c<6;c++){
        const e=2*c/5-1,r=rv*(.872+.32*sin(14*k+seed)+.42*k)
        water.put(x+e*r,y+.26*cos(seed+e*2.31+k*11),z+.61*r*(e+.41*cos(e+seed)),paint.setRGB(1,-(.4+.5*k),abs(e)*.954))
        water.u.push(4.905*t*t+14.1*t+i*72.23,e*r*2.74+i*11.409)
      }
    }
    water.grid(6,59)
  }
  const springs=water.finish(scene,surface,'天池 · 三叠泉',false)
  springs.receiveShadow=false
  return seconds=>{clock.value=seconds}
}

// Lateral steps of the tributary and the springs behind the cloud bridge. Rock
// hummocks are embedded into the measured bed at both the lip and plunge pool.
function wetLedges(grove){
  const random=rng(4510921)
  function ledges(north,q,scale){
    const f=north?spring(q):stream(q)
    for(const side of [-1,1]){
      const reach=side*(f.w+7+random()*9+(north?sm(.43,.68,f.t)*24:0))
      const x=north?f.x+reach:q,z=north?q:f.z+reach
      const y=ground(x,z),h=scale*(8+random()**1.33*18)
      if(y<6 || abs(y-f.y)>100)continue
      grove.slab(x,y-h*.32,z,h*.52,h,h*.47,.14)
      const x1=x+random()*9-4,z1=z+random()*10-5
      grove.slab(x1,y-h*.26,z1,h*.41,h*.68,h*.41,.09)
      if(random()<.77)grove.scrub(x1,y+h*.18,z1,0,0,.94,true)
      if(random()<.14)grove.pine(x,y+h*.15,z,12+random()*11,false)
      if(random()<.58){
        const drift=(f.w+2+(north?sm(.43,.63,f.t)*16:0))*side
        const px=north?f.x+drift:q,pz=north?q:f.z+drift
        const d=4+random()*9
        grove.slab(px,f.y-d*.27,pz,d*(north?.58:.78),d,d*(north?.71:.58),.16)
      }
    }
  }
  for(let z=-2100;z<-1761;z+=6+random()*8)ledges(true,z,z<-1948?.62:1.11)
  for(let x=-153;x<992;x+=5.68+random()*10.67){
     ledges(false,x,.83)
     if(random()<.42){
       const f=stream(x),r=3.7+5.3*random(),d=f.w*(random()-.546)*1.692
       grove.slab(x,f.y-r*.42,f.z+d,r*1.151,r,r*.59,.04)
     }
  }
  for(const [q,span] of [[-168,37],[615,42],[676,27],[957,35],[1000,20]]){
    for(let x=q-span;x<q+span;x+=7+random()*7)ledges(false,x,.92)
  }
  for(const [north,q] of [[true,-1937],[true,-1852],[false,-166],[false,671],[false,997]]){
    const f=north?spring(q):stream(q)
    const drift=f.w*(random()-.5)*.84
    for(let i=0;i<5;i++){
      const size=3+random()*6
      const x=(north?f.x+drift:q)+random()*5-2
      const z=(north?q:f.z+drift)+random()*4-2
      grove.slab(x,f.y-size*.38,z,size*.72,size,size*.57,.26)
    }
  }
}

function shingle(grove){
  const random=rng(4485)
  for(let i=0;i<302;i++){
    const sign=random()<.5?-1:1,z=-1730+random()*3500
    if(z>-464 && z<510)continue
    const b=bank(z,sign),height=(z<-720?2.9:1.5)+random()**2*(z<-768?15:4.7)
    const x=b+sign*random()*height*.34
    grove.slab(x,.1,z,height*.57,height,height*.94,(random()-.5)*.31)
    if(height>4.2)grove.slab(x-sign*height*.71,-.11,z+height*.68,height*.56,height*.61,height*.67,.15)
  }
  for(let [x,z,rx,rz,h] of shallows){
    for(let i=0;i<34;i++){
      const t=(random()-.5)*2,d=1.-t*t,w=rx*(.43+.41*random())*(.83-.48*abs(t))
      const tx=x+(random()-.5)*rx*d+t*11,tz=z+rz*t
      const H=h*(.29+.615*d)*(.63+.57*random())
      grove.slab(tx,H*.146-1.16,tz,w,H*1.36,w*(.89+random()*.883),.149)
      if(i%5===0&&H>4.76)grove.scrub(tx,H*.58-1.62,tz,0,0,.856,false)
      if(i%6===1&&H>6.33)grove.pine(tx,H*.53-1.01,tz,H*1.54,false)
    }
  }

}

// Each draw uses only the triangles in one map sector, sharing the original
// attributes. This culls whole mountain flanks during close views and reflections
// without a per-frame geometry rebuild or any popping at LOD thresholds.
function partition(root,source){
  const g=source.geometry,idx=g.index.array,p=g.attributes.position.array
  if(idx.length<95000*3)return
  const bins=new Map()
  for(let j=0;j<idx.length;j+=3){
    let q=idx[j]*3
    const sx=max(-4,min(3,floor(p[q]/1120))),sz=max(-5,min(1,floor(p[q+2]/1120)))
    const key=sz*16+sx
    let b=bins.get(key)
    if(!b){
      b={indices:[],box:new T.Box3()}
      bins.set(key,b)
    }
    b.indices.push(idx[j],idx[j+1],idx[j+2])
    const lo=b.box.min,hi=b.box.max
    for(let k=j;k<j+3;k++){
      const v=idx[k]*3,x=p[v],y=p[v+1],z=p[v+2]
      lo.x=min(lo.x,x);lo.y=min(lo.y,y);lo.z=min(lo.z,z)
      hi.x=max(hi.x,x);hi.y=max(hi.y,y);hi.z=max(hi.z,z)
    }
  }
  root.remove(source)
  for(const b of bins.values()){
    const sub=new T.BufferGeometry()
    for(const [name,a] of Object.entries(g.attributes))sub.setAttribute(name,a)
    sub.setIndex(b.indices)
    sub.boundingBox=b.box;sub.boundingSphere=b.box.getBoundingSphere(new T.Sphere())
    const tile=new T.Mesh(sub,source.material)
    tile.name=source.name;tile.receiveShadow=source.receiveShadow;tile.castShadow=source.castShadow
    root.add(tile)
  }
}

export function createLand(scene){
  const start=scene.children.length
  const m=shale(),grove=nursery()
  terrain(scene,m,grove)
  const cutRanges=grove.rock.cutRanges={start:grove.rock.p.length/3}
  skyShelf(scene,m,grove)
  // Fractured ledges at the five headwaters. The apron and its spray
  // chambers follow the cliff line instead of a rectangular pour plane.
  const rand=rng(321)
  for(const [cx,width] of [[-1280,66],[-960,40],[300,77],[920,91],[745,125]]){
    for(let j=0;j<32;j++){
      const side=j%2?-1:1,dx=width*(.412+rand()*.513)*side
      const x=cx+dx,z=islandFront(x)-5-rand()*16
      let r=8+22*rand(),h=21+rand()*54
      grove.slab(x,1526-h*.262,z,r,h,r*(.84+.51*rand()),.06)
      grove.pendant(x,1502-h*.22,z-5,r*.94,h*.84,r*.782)
      if(j%6===1)grove.pine(x,1524,z-19,15+rand()*15,true)
    }
  }
  cutRanges.change=grove.rock.p.length/3
  islets(scene,m,grove)
  cutRanges.end=grove.rock.p.length/3
  shingle(grove)
  const outfall=new Batch(),tintR=new T.Color()
  const [cols,rows]=fillTerraces(grove,(x,y,z,r,g,b)=>outfall.put(x,y,z,tintR.setRGB(r,g,b)))
  outfall.grid(cols,rows)
  outfall.finish(scene,m,'归海 · 叠水岩台')
  wetLedges(grove)
  // The abutment is founded on open scree. A battered face follows
  // the cut, with lodged boulders below and growth in the wet crevices.
  const fallStone=rng(9733061)
  for(let i=0;i<132;i++){
    const a=i/132,ex=-71+116*a
    const ez=-1310+12*sin(8*a)+6*cos(13*a)+(fallStone()-.48)*35.5
    const Y=ground(ex,ez)
    if(Y<26||Y>381||ez< -1327)continue
    const r=3.7+fallStone()**1.763*12.9,H=1.67*r+fallStone()*6.63
    const rockY=Y-H*.248
    grove.slab(ex,rockY,ez,r*.826,H,r*(.728+.527*fallStone()),(fallStone()-.65)*.648)
    if(fallStone()<.81)grove.scrub(ex,Y+H*.192,ez,0,0,.47+r*.054,true)
    if(i%11===3)grove.pine(ex,Y+H*.17,ez,5.4+6.3*fallStone(),false)
    for(let k=0;k<3;k++){
      const bx=ex+fallStone()*13-6,bz=ez+fallStone()*9+2
      const w=(1.+fallStone()*2.537)*(.73+.062*r)
      grove.slab(bx,ground(bx,bz)-w*.31,bz,w*1.27,w*1.394,w*.9,.57*fallStone())
    }
  }
  grove.finish(scene,m)
  for(const mesh of scene.children.slice(start))partition(scene,mesh)
  return cascade(scene)
}