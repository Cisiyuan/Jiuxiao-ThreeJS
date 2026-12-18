// Lower city. Streets, gates, plots and quays share their survey points.
// The shore, all bridge abutments and the mountain terraces are in metres.
import * as T from 'three'
import {ground,cliffFront,frondMap} from './land.js'
import {river,width,bank,rng,smooth} from './world.js'
const {abs,sin,cos,PI,hypot,min,max,floor,round,atan2,sqrt}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const point=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const length=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const bearing=(a,b)=>atan2(a[1]-b[1],b[0]-a[0])
const shift=(x,z,u,v,a)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
const bridge=[-750,-143,344,1003,1400]
const fronts=[0x99846b,0xa6937e,0x736151,0xb7a892,0x72503c,0x867359,0x8c6651,0x633f34,0x9e9078]
const tile=[0x4d5a5c,0x45565c,0x565957,0x474e51,0x586364,0x78654d,0x3b3e42,0x717262,0x384c4a,0x786963,0x394948,0x687574,0x525550,0x463f39]
const deciduous=[0x506330,0x4f5a34,0x455e3b,0x666b38,0x546430,0x62693a,0x71653d,0x454f33,0x355038]
const night=0x60412e,wood=0x78513b,cinnabar=0x8c4733,grey=0xa49880,limestone=0xc4b89f

import {hipped,block} from './streetroof.js'
import {lotLevel,quayLevel} from './survey.js'
import {createLandings} from './market.js'
export const coverage={houses:[0,0,0,0],wharfs:0,awnings:0}
function form(fn){
 const p=[],c=[],f=[]
 function face(points,light=1){
  let m=p.length/3
  for(let i=0;i<points.length;i++){
   const a=points[i],v=light*(a[3]??1)
   p.push(a[0],a[1],a[2]);c.push(v,v,v)
   if(i>1)f.push(m,m+i-1,m+i)
  }
 }
 fn(face)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(f);g.computeVertexNormals();return g
}
// Interleaved leader shoots and folds. Each district has several locally
// grown crowns, rotated and stretched independently for the trees along a lot.
function crown(seed){
 // Staggered, closed lobes feeding into the crown from the main leaders.
 // Sparse leaf edges have texture coverage; all lobes have parallax and volume.
 const R=rng(473152+seed),p=[],n=[],f=[],uv=[],c=[]
 function point(x,y,z,nx,ny,nz,shade,u,v){
   let j=p.length/3,l=1/(hypot(nx,ny,nz)||1)
   p.push(x,y,z);n.push(nx*l,ny*l,nz*l)
   c.push(shade*(.816+.26*R()),shade,.78*shade+.101)
   uv.push(u,v);return j
 }
 const count=seed%2?6:5
 const spread=.866+.26*R(),wind=.239*R()
 for(let j=0;j<count;j++){
   const a=j*2.39996323+R()*.57,t=(j+.35)/count
   const lean=(1.-t*.776)*(.691+R()*.147)
   const x=cos(a)*lean+wind*t,y=(t-.5)*1.236,z=sin(a)*lean
   const w=spread*(.473+R()*.368),h=(.328+R()*.241),q=w*(.718+.379*R())
   const size=7+(j+seed)%2,offset=2*R()
   let lo=point(x,y-h*.617,z,0,-1,0,.287,.5,.5),prev
   for(let i=0;i<3;i++){
     let row=p.length/3
     for(let k=0;k<size;k++){
       let a=offset+(k+R()*.257)*2*PI/size,U=cos(a),V=sin(a),r=[.694,1,.63][i]*(.794+.379*R())
       let H=[-.382,.057,.72][i]+(R()-.5)*.364
       let val=(.598+t*.417)*(.641+.461*R()+H*.431)
       let texR=i===1?.589:i===0?.382:.284
       point(x+w*U*r+wind*H,y+h*H,z+q*V*r,U*r*.713,H*1.57+.446,V*r*.713,val,.5+U*texR,.5+V*texR)
     }
     for(let k=0;k<size;k++){
       const r=(k+1)%size
       if(i)f.push(prev+k,row+k,row+r,prev+k,row+r,prev+r)
       else f.push(lo,row+k,row+r)
     }
     prev=row
   }
   const tip=point(x+(R()-.5)*.253,y+h*(.852+.339*R()),z+(R()-.5)*.281,0,1,0,1.06+.28*t,.5,.5)
   for(let k=0;k<size;k++)f.push(tip,prev+(k+1)%size,prev+k)
 }
 const g=new T.BufferGeometry()
 for(let [key,data,stride] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',c,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,stride))
 g.setIndex(f);return g
}
function hull(){
 return form(face=>{
  const form=(j,t,s)=>[s*[.133,.473,.5,.495,.185][j]*(.62+.38*t),t*(j===0||j===4?1.51:1),(-.5+j*.25)*(.83+.17*t)]
  for(let i=0;i<4;i++){
   for(let q of [-1,1])face([form(i,0,q),form(i,1,q),form(i+1,1,q),form(i+1,0,q)])
   face([form(i,1,-1),form(i,1,1),form(i+1,1,1),form(i+1,1,-1)],1.25)
  }
  for(const j of [0,4])face([form(j,0,-1),form(j,0,1),form(j,1,1),form(j,1,-1)])
 })
}
function sail(){
 return form(face=>{
  const P=(t,u)=>[.122*sin(PI*t)*sin(PI*u),u+.15*t*u,(t-.21)*(.997-.242*u)]
  for(let i=0;i<2;i++)for(let j=0;j<4;j++)face([P(i/2,j/4),P((i+1)/2,j/4),P((i+1)/2,(j+1)/4),P(i/2,(j+1)/4)],j%2?.76:1.04)
 })
}


// Give a building a construction history derived from its surveyed lot.
// Its seed never advances the district plan or shifts the adjacent addresses.
const streetTypes=[0x505a58,0x454541,0x38464b,0x58554b,0x555449,0x514d46]
const fireKiln=[0x7b5141,0x695149,0x826652,0x71483c]
const greyKiln=[0x3d4647,0x344346,0x555d60,0x647277,0x344043]
const lime=[0xe3d7b8,0xc8bda5,0xc1b69e,0xbda88c,0x877762]
const grade=x=>Math.max(0,Math.min(1,x))
function lotHistory(x,z,y,w,d,wall,tile,H,ht){
 const priority=lotLevel(x,z)
 if(!priority)return {H,ht,wall,tile,priority}
 const rand=rng((floor(x*13917)^floor(z*9731)^579731)>>>0)
 const exposure=.39*sin(.0167*z+.0181*x)+.39*cos(.031*x-.019*z)+.22*cos(.073*z+.033*x+1.25*sin(x*.019))
 const age=.512*rand()+.34+.256*exposure
 const span=Math.max(.81,Math.min(1.14,1.+.149*exposure))
 const wharf=abs(x-river(z))<width(z)*.5+63
 const shop=wharf&&w>12&&d>7,high=w>11.25&&d>8.92
 const eaves=rand(),story=(shop?.32:.0)+eaves+.332*exposure
 let h=Math.max(3.07,Math.min(18.37,H*(.712+.443*rand())*span))
 if(high&&story>1.038&&H>=6.31)h=Math.min(17.416,Math.max(h,10.86+5.33*rand()))
 if(shop&&story<.519)h=Math.min(h,4.1+1.17*rand())
 if(!high&&w*d<59)h=Math.min(7.92,h)
 if(w>9.5&&d>6.51)h=Math.max(3.52,h)
 const floors=Math.max(1,round(h/3.813))
 h=h*.71+.29*floors*(3.428+rand()*.598)
 const terra=rand()+.387*exposure
 const kiln=terra>.857?fireKiln:terra<.173?greyKiln:streetTypes
 const colour=new T.Color(kiln[floor(kiln.length*rand())])
 const fired=tile.clone().lerp(colour,.614+.29*rand())
 const wet=grade(.39+.41*exposure+.517*cos(.0116*x+z*.0098))
 fired.multiplyScalar((.673+.764*rand())*(1.37-.726*wet)*(shop?1.23:1.084))
 const plaster=wall.clone().lerp(new T.Color(lime[floor(rand()*lime.length)]),age>.447?.61:.164)
 plaster.multiplyScalar(.85+rand()*.409)
 return {priority,H:h,ht:Math.min(d*.414,ht*(.816+rand()*.575)),wall:plaster,tile:fired,rand,floors,shop}
}
function streetJoinery(lot,x,z,w,d,a,H,ht,at,box,post,window,simple,screen,hip,fac,gable,body){
 const {priority,rand,tile,wall,shop,floors}=lot
 const q=shop?((river(z)-x)*sin(a)>0?1:-1):(sin(z*.031+x*.047)>0?1:-1)
 const red=rand()>.6?0x713824:0x593629
 const timber=rand()>.6?0x654b38:0x493528,ink=0x282422
 if(priority===1){
    // Only a broken roofline is legible in the high aerial view.
    if(shop&&H>8.4&&w>15&&rand()>.46)at(hip,.06*w,.769*H,.292*d*q,w*.64,ht*.449,d*.611,tile)
    if(rand()>.48&&fac===gable&&w>8&&ht>1.41){
       const u=rand()>.5?1:-1
       for(let i=0;i<3;i++){
          const y=H+ht*(.232+.352*i)
          at(box,u*w*.423,y-.074,0,.413,.403,d*(.817-.247*i),tile)
          at(box,u*w*.423,y-.422,0,.283,.543,d*(.806-.254*i),wall)
       }
    }
    return
 }
 const bankWidth=.39*w,stepH=H/floors
 const N=Math.max(3,Math.min(11,Math.floor(bankWidth/2.371)*2+1))
 const rr=priority===3?.117:.156
 // A raised sill, partly open bays and a timber frame. The shutters and
 // rafters on upper floors belong to the same building in a free flight.
 for(let s of (priority===3?[q,-q]:[q])){
   const dz=s*d*.416
   for(let k=0;k<=N;k++){
     const u=(2*k/N-1)*bankWidth
     if(k%2===0||priority===3||k===N)at(box,u,.489*H,dz,rr*1.88,H*.99,.263,red)
     if(k===N||!(priority===3||k%2===0))continue
     const span=bankWidth*2/N,A=u+.5*span
     const dark=rand()>.37?ink:0x654536
     if(s===q){
       const opening=Math.min(2.516,stepH*.718),lift=.152*rand()
       at(box,A,.22+.5*opening,dz+.022*s,span*.91,opening,.127,dark)
       if(rand()>.49){
          at(box,A-span*.239,opening*.449+.286,dz+.123*s,span*.38,opening*.879,.134,red)
          at(box,A-span*.022,opening*.771+.237,dz+.093*s,span*.772,.15,.163,0x946743)
       }
       if(priority===3&&rand()>.6){
         at(window,A,opening*.52+lift,dz+.097*s,span*.626,opening*.42,.106,0xc37749)
         for(let j of [-1,0,1])at(box,A+.157*span*j,opening*.52+lift,dz+.159*s,.052,.44*opening,.069,red)
       }
     }
     if(floors>1&&priority===3){
       const open=rand(),h=stepH*.364,y=H-.471*stepH
       at(open<.19?window:box,A,y,dz+.051*s,span*.799,h,.117,open<.19?0xe09762:open<.61?0x34211a:0x715343)
       if(open>=.61)for(let j=-2;j<=2;j++)at(box,A+.136*span*j,y,dz+s*.146,.061,h*.976,.052,red)
       at(box,A,y-.52*h,dz+.099*s,span*.93,.122,.418,timber)
       if(open<.32){
         const c=rand()<.5?-1:1
         at(box,A+.414*span*c,y,dz+s*.211,.193,h,.492,timber)
       }
     }
   }
   for(let i=1;i<=floors;i++)at(box,0,i*stepH-.277,dz+rr*s,w*.861,.326,.37,red)
   if(priority===3){
     const n=Math.ceil(w/.784)
     for(let j=1;j<n;j++){
       const t=2*j/n-1,y=H-ht*.112+ht*.154*t**4
       at(box,t*w*.461,y,s*d*.443,.124,.156,.124*d,timber)
     }
   }
 }
 // In occupied houses one shallow weather roof or a wind screen breaks up
 // the rhythm. It carries a separate set of rafters on real wooden posts.
 if((shop||rand()>.478)&&w>8.6&&H>3.596&&d>6.871){
    const len=w*(.33+.338*rand()),dx=(rand()-.5)*(w*.74-len)
    const h=Math.min(3.34,.81*stepH)
    at(simple,dx,h,q*d*.464,len+.57,.592,d*.284,tile)
    at(box,dx,h-.177,q*d*.538,len,.168,.207,red)
    for(let s of [-1,1]){
      at(post,dx+s*len*.446,h*.5,q*d*.534,.233,h,.233,timber)
      at(box,dx+s*len*.446,.207,q*d*.534,.33,.429,.319,0x928675)
    }
 }
 if(priority===3&&w>14.261&&d>8.661&&rand()<.284){
   // A short vented roof lantern rests across the main ridge.
   const wd=w*.29,h=ht*.45
   at(screen,0,H+ht*.91,0,wd,h,d*.288,red)
   at(hip,0,H+ht*.91+h,0,wd*1.29,h*.699,d*.357,tile)
 }
}

export function wards(scene,shrines,kit){
 const r=rng(116182),rand=(a,b)=>lerp(a,b,r()),pick=a=>a[floor(a.length*r())]
 const tint=(id,light=1)=>new T.Color(id).multiplyScalar(light*rand(.844,1.117))
 const hue=(ids,g=1)=>tint(pick(ids),g)
 const bays=shrines.filter(([x,y,z])=>z>-1000&&y<140)
 // Keep circulation clear round the full footprint of temples and their steps.
 function sacred(x,z,margin){
  if(x>-586-margin&&x<-185+margin&&z>-481-margin&&z< -54+margin)return true
  for(const [a,b,w] of [[327,-276,136],[486,-372,88],[-985,145,102],[-880,389,56],[520,436,90],[955,696,123],[-955,1163,34]]){
    if(abs(x-a)<w*.8+margin&&z>b-.53*w-margin&&z<b+1.258*w+margin)return true
  }
  for(const [xx,,zz,w,t] of bays){
   const along=t==='tower'?.54:.58
   if(abs(x-xx)<w*along+margin&&abs(z-zz)<w*.465+margin)return true
  }
  return false
 }
 const locked=new Map(),promenade=[]
 function mark(x,z,rad){
  for(let i=floor((x-rad-8)/28);i<=floor((x+rad+8)/28);i++)
   for(let j=floor((z-rad-8)/28);j<=floor((z+rad+8)/28);j++){
    let k=i*512+j,a=locked.get(k)
    if(!a)locked.set(k,a=[])
    a.push([x,z,rad])
   }
 }
 function taken(x,z,rad){
  const a=locked.get(floor(x/28)*512+floor(z/28))
  if(a)for(const [xx,zz,h] of a)if((x-xx)**2+(z-zz)**2<(h+rad)**2)return true
  return false
 }
 const shore=(x,z)=>abs(x-river(z))-.5*width(z)
 const zone=(x,z)=>abs(x)<1450&&z>=-480&&z<=1400
 function level(x,z){return zone(x,z)?2.4:ground(x,z)}
 function site(x,z,rad=7,limit=80){
  if(z>1570&&z+rad+13>cliffFront(x))return null
  const y=level(x,z)
  if(y<2.25||y>limit)return null
  if(!zone(x,z)){
   const a=ground(x-rad,z-rad*.7),b=ground(x+rad,z+rad*.7),c=ground(x-rad,z+rad*.7),d=ground(x+rad,z-rad*.7)
   if(max(abs(y-a),abs(y-b),abs(y-c),abs(y-d))>3.66)return null
  }
  return y
 }
 // Instancing buckets are local to one bank or district, for frustum culling.
 let box,stone,body,screen,simple,roof,hip,gable,peak,leaf,trunk,barge,wind,window,road
 const lamp=new T.MeshStandardMaterial({vertexColors:true,color:0x906449,emissive:0xdd823a,emissiveIntensity:.146,roughness:.79})
 const facades=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide})
 const townLeaves=new T.MeshLambertMaterial({map:frondMap(),vertexColors:true,side:T.DoubleSide,alphaTest:.368})
 townLeaves.name='市井 · 梧桐与香樟'
 const shingles=new T.MeshStandardMaterial({vertexColors:true,roughness:.736,side:T.DoubleSide})
 facades.name='市井 · 山墙';shingles.name='市井 · 瓦陇'
 function batches(){
  const b=kit.batch,m=kit.flat
  box=b(new T.BoxGeometry(),m,'木作、连廊与护岸')
  stone=b(new T.BoxGeometry(),kit.masonry,'关墙 · 青砖与条石')
  body=b(block(false),facades,'民居 · 灰墙')
  screen=b(block(true),facades,'街坊 · 隔扇与檐影')
  simple=b(hipped(4,.132,true,1),shingles,'厢房 · 斜脊')
  roof=b(hipped(4,.165,false,3),shingles,'街楼 · 歇山')
  hip=b(hipped(6,.208,false,4),shingles,'门楼 · 重檐')
  gable=b(hipped(4,.024,false,5),shingles,'市井 · 硬山')
  peak=b(hipped(4,.424,false,6),shingles,'市井 · 攒尖')
  const canopies=Array.from({length:7},(_,k)=>b(crown(k),townLeaves,'巷柳与庭树 · '+k))
  leaf=(x,y,z,w,h,d,c,p,a)=>canopies[abs(floor(x*2.1475+z*31.234))%7](x,y,z,w,h,d,c,p,a)
  trunk=b(new T.CylinderGeometry(.42,.65,1,8,1,true),m,'老木')
  barge=b(hull(),m,'沿岸驳船')
  wind=b(sail(),m,'帆布')
  window=b(new T.BoxGeometry(),lamp,'坊巷 · 炊灯')
  road=b(new T.BoxGeometry(),kit.masonry,'进城官道、巷弄')
 }
 function tree(x,y,z,h,full=false){
  if(y<2.16||h<2)return
  const c=hue(deciduous,.778+.223*cos(.0172*x+.0054*z)+.167*sin(.0358*z+.0081*x))
  trunk(x,y+.334*h,z,.053*h,.786*h,.051*h,night)
  const crownX=.305+.098*cos(x*14.723+z*.437),crownZ=.291+.114*sin(x*25.614+z*.732)
  leaf(x,y+.732*h,z,crownX*h,(.318+.112*sin(z*77))*h,crownZ*h,c,.167*sin(x*19),r()*PI)
  if(full||r()<.486){
   const a=r()*PI
   for(let k of [-1,1])leaf(x+k*cos(a)*.208*h,y+rand(.49,.74)*h,z+k*sin(a)*.194*h,.207*h,.209*h,.237*h,c,k*.187,a)
  }
 }
 function house(x,y,z,w,d,H,a,tiles,front,detail=0){
  const grain=rng((Math.round(x*9511)^Math.round(z*76327))>>>0)
  const salt=grain(),ratio=.864+.409*grain()
  let ht=min(w*.215,d*.348)*ratio,foot=zone(x,z)?.58:3.87
  const fac=salt<.336?gable:salt>.907&&w/d<1.21?peak:detail?roof:simple
  const over=.988+.089*grain()
  const grain2=rng((floor(x*8191)^floor(z*6701))>>>0)
  let hueWall=new T.Color(front).lerp(new T.Color(grain2()<.57?0xb7ae9b:0x977f63),.304)
  let fired=new T.Color(tiles).lerp(new T.Color(0x4e514e),.33).multiplyScalar(.956+.128*sin(.01373*x+.01263*z)+.127*cos(.061*x-.00836*z))
  const lot=lotHistory(x,z,y,w,d,hueWall,fired,H,ht)
  coverage.houses[lot.priority]++
  H=lot.H;ht=lot.ht;hueWall=lot.wall;fired=lot.tile
  ;(detail?screen:body)(x,y-foot,z,w*.824,H+foot,d*.812,hueWall,0,a)
  fac(x,y+H,z,w*over,ht,d*over,fired,0,a)
  const at=(fn,u,h,v,W,T,D,c)=>{let [X,Z]=shift(x,z,u,v,a);fn(X,y+h,Z,W,T,D,c,0,a)}
  if(lot.priority)streetJoinery(lot,x,z,w,d,a,H,ht,at,box,trunk,window,simple,screen,hip,fac,gable,body)
  if(detail||salt<.46){
   at(box,0,H-.215,0,w*.903,.552,d*.875,night)
   if(detail>=2&&d>5.26){
      const detailR=rng((floor(3051*x)^floor(7193*z))>>>0),edge=detailR()<.52?1:-1
      at(box,-.24*w,H*.23,.404*d*edge,.186*w,.459*H,.27,0x493934)
      at(box,0,.482,0,.899*w,.654,.852*d,0x877c6c)
      if(detailR()<.517){
        const dx=(detailR()-.417)*.293*w
        at(box,dx,.369*H,.466*d*edge,.51*w,.247,.288*d,detailR()<.715?0xb89568:0x947359)
        for(let side of [-1,1])at(box,dx+w*.211*side,.182*H,.588*d*edge,.168,.382*H,.162,0x685039)
      }
   }
   if(fac!==peak) {
     const seam=grain()<.24?0x927c68:tiles
     if(detail>0)for(let s of [-1,1]){
       let e=fac===gable?.475:fac===simple?.371:.335
       at(box,s*e*w*over,H+ht*1.112,0,.328,.37,.317,seam)
     }
   }
   if(H>8.11)fac(x,y+H*(.403+.146*grain()),z,w*1.047,ht*.57,d*1.034,tiles,0,a)
   if(horiz(grain(),detail)){
      const q=grain()<.5?1:-1,sh=H>8.1?.727:.578
      at(box,0,H*sh,q*d*.409,w*.731,H*.29,.189,grain()<.88?0x4b3327:0x815239)
      if(grain()<.398){
       const n=1+floor(grain()*3)
       for(let k=0;k<n;k++){
          at(window,w*.163*(k-.5*(n-1)),H*sh,q*(d*.411+.116),w*.096,min(H*.153,1.94),.119,0xe4ba6b)
       }
      }
   }
  }
  if(detail>=1&&w>7.1){
    let edge=grain2()<.47?1:-1,deck=H>.70*d&&grain2()<.56
    if(deck){
      let l=w*(.49+.26*grain2()),pos=(grain2()-.5)*(w*.801-l)
      let base=H*.542
      at(box,pos,base,edge*d*.452,l,.194,d*.172,0x584132)
      for(let j=-2;j<=2;j++)at(box,pos+.22*l*j,base+.414,edge*d*.529,.151,.983,.153,0x694630)
      at(box,pos,base+.894,edge*d*.529,l,.114,.103,0x76513a)
      if(grain2()<.71)at(simple,pos,H*.836,edge*d*.427,l*1.08,min(.846,ht*.241),.317*d,tiles)
    }
    if(grain2()<.166&&fac!==peak){
      const u=(grain2()<.427?1:-1)*w*.223
      at(box,u,H+ht*.71,-edge*d*.188,.518,ht*.816,.544,0x827662)
      at(box,u,H+ht*1.138,-edge*d*.188,.71,.18,.736,0x584b3c)
    }
  }
  // Partial wall returns, stepped party walls and separate shop awnings.
  if(fac===gable&&grain()<.485&&w>6.3){
    const q=grain()<.5?1:-1
    at(box,q*w*.415,.53*H,0,.391,H*1.069,d*.85,front)
    at(box,q*w*.415,H+ht*.39,0,.354,ht*.752,d*.516,front)
    at(box,q*w*.415,H+ht*.788,0,.54,.246,d*.544,tiles)
  }
  if(detail>=2){
   const warm=r()<.487
   const q=grain()<.5?1:-1
   if(warm&&H>5.7&&d>6.1){
     at(simple,-.051*w,H*.424,q*d*.396,w*(.56+grain()*.29),ht*.376,d*.391,tiles)
     for(const side of [-1,1])at(box,side*.273*w,H*.204,q*d*.537,.217,H*.428,.23,0x673b29)
   }
  }
 }
 function horiz(u,detail){return detail>=2||u<.55}
 function tavern(x,y,z,w,d,H,a,tiers=2){
  const tileTone=hue([0x435457,0x475856,0x536465,0x3e555d]),clr=pick([0x87452f,0x7b4b35,0x78422d])
  const put=(fn,u,h,v,b,t,l,c)=>{let [X,Z]=shift(x,z,u,v,a);fn(X,y+h,Z,b,t,l,c,0,a)}
  put(stone,0,.49,0,w*.917,1.34,d*.94,0xbcb4a0)
  for(let j=0;j<tiers;j++){
   const b=w*(1-j*.147),l=d*(1-j*.12),step=H/tiers,base=j*step
   put(screen,0,base+.36,0,b*.809,step+.31,l*.773,0xbf9f76)
   put(hip,0,base+step+.574,0,b,min(step*.664,l*.25),l,tileTone)
   put(box,0,base+step+.22,0,b*.844,.58,l*.817,clr)
   for(const q of [-1,1]){
    if(r()<.58)for(let slot=-2;slot<=2;slot++){
      if(cos(slot*53+z*133+j)>.32)put(window,b*slot*.131,base+step*.643,l*.392*q,b*.066,step*.154,.197,0xf4b360)
    }
    for(let p=-2;p<=2;p++)put(box,b*p*.197,base+step*.509,l*.409*q,.534,step,.565,clr)
   }
   if(j===tiers-1)put(box,0,base+step+.52+min(step*.664,l*.25),0,b*.641,.49,.519,0xb39861)
  }
 }
 function link(a,b,width,h,colour=grey,guard=false){
  const [x,z]=point(a,b,.5),len=length(a,b),y=level(x,z)
  if(abs(x)<105&&z>-99&&z<106||!Number.isFinite(y)||y>43||y<2.25||shore(x,z)<width*.44||sacred(x,z,1))return
  const u=level(...a),v=level(...b),rise=v-u
  if(abs(rise)>len*.38||u<2||v<2)return
  road(x,(u+v)*.5+h-.163,z,hypot(len,rise)+.127,.326,width,colour,0,bearing(a,b),atan2(rise,len))
  if(guard)mark(x,z,width*.47+len*.354)
 }
 function lane(a,b,w,main=false){
  const len=length(a,b),n=max(1,round(len/(main?14.18:24)))
  if(main)promenade.push([a,b,w])
  for(let j=0;j<n;j++){
   const p=point(a,b,j/n),q=point(a,b,(j+1)/n)
   link(p,q,w,main?.154:.077,main?0xc7b9a1:0xa99b83,main)
  }
 }
 function gate(x,y,z,a,portal,large=false){
  const opening=portal*.5,half=opening+(large?13.31:9.8),tall=large?15.6:10.62
  function at(fn,u,h,v,W,H,D,c){
    const [X,Z]=shift(x,z,u,v,a);fn(X,y+h,Z,W,H,D,c,0,a)
  }
  for(const k of [-1,1]){
   at(stone,k*(half+opening)/2,tall*.421,0,half-opening,tall*.938,15.4,0x938f81)
   at(stone,k*(half+opening)/2,.665,0,half-opening+.781,1.545,16.553,0x8e8979)
  }
  at(stone,0,tall*.889,0,half*2,tall*.262,15.4,0x959286)
  at(box,0,tall+.171,0,half*2+.97,.79,16.31,limestone)
  tavern(x,y+tall+.304,z,2*half+4.72,20.56,large?13.29:9.58,a,large?2:1)
  mark(x,z,half+7.5)
 }
 function wallRun(a,b,major){
  let len=length(a,b),n=max(1,round(len/17.64)),yaw=bearing(a,b)
  for(let j=0;j<n;j++){
   const [x,z]=point(a,b,(j+.5)/n),y=level(x,z),l=len/n
   if(shore(x,z)<12||y>26||sacred(x,z,7))continue
   const H=major?13.638:10.852
   const local=rng((floor(x*3167)^floor(z*6907))>>>0), course=.871+local()*.142+.06*cos(.0431*x+.071*z)
   const facing=new T.Color(0x776f60).multiplyScalar(course)
   stone(x,y+H*.5-2.016,z,l+.673,H+3.731,9.94,facing,0,yaw)
   box(x,y+H-.151,z,l+.36,.683,10.538,new T.Color(0x615d54).multiplyScalar(course),0,yaw)
   if(j%5===3){
      for(let side of [-1,1]){
        const [X,Z]=shift(x,z,0,side*4.97,yaw)
        stone(X,y+H*.462,Z,l*.231,H*1.07,1.709,facing,0,yaw)
        stone(X,y+.943,Z,l*.328,3.36,2.76,0x716858,0,yaw)
      }
   }
   if(major&&j%7!==0&&local()<.776&&zone(x,z)){
     const edge=local()<.4?1:-1
     for(let i=0;i<2+Math.round(local()*2);i++){
       let [X,Z]=shift(x,z,(local()-.5)*l,edge*(6.35+local()*3.26),yaw)
       let h=8.27+local()*13.897
       trunk(X,y+.324*h,Z,.049*h,.762*h,.042*h,night)
       for(let p of [-1,1])leaf(X+p*h*.12,y+h*(.683+.16*local()),Z+p*h*.071,h*.29,h*.29,h*.278,deciduous[Math.floor(local()*deciduous.length)],p*.126,local()*PI)
     }
   }
   for(let q of [-1,1]){
    const [X,Z]=shift(x,z,0,q*4.488,yaw)
    box(X,y+H+.632,Z,l+.358,1.391,1.028,0x72695a,0,yaw)
    if(q===1)for(let k=0;k<4;k++){
     const [xx,zz]=shift(X,Z,l*((k+.5)/4-.5),0,yaw)
     box(xx,y+H+1.614,zz,l*.155,.808,1.081,0x817461,0,yaw)
    }
   }
   mark(x,z,10.67)
   if((j===0&&major||j===floor(n/2)&&n>8)&&shore(x,z)>36&&!sacred(x,z,17)){
    stone(x,y+H*.5-.689,z,19.4,H+2.81,17.88,0x9c9486,0,yaw)
    tavern(x,y+H+.569,z,22.6,18.931,7.293,yaw,1);mark(x,z,16)
   }
  }
 }

 // Four bridge markets and their carriage roads. The inland node positions are
 // shared by the two adjacent blocks. Lock the abutment nodes to the causeway.
 const xs=[-1927,-1722,-1581,-1438,-1306,-1149,-1005,-863,-712,-584,-454,-337,-182,-47,127,264,414,550,719,874,1016,1148,1316,1480,1630,1800,1962]
 const zs=[-728,-608,-494,-365,-251,-143,-16,121,242,344,505,667,834,1003,1154,1288,1400,1528,1653,1764]
 const west=-1306,east=1316,north=-494,south=1288
 const lengthways=[-1005,-584,550,1016]
 const grid=zs.map(z=>xs.map(x=>{
  const along=abs(x-river(z))-.5*width(z)
  const road=bridge.includes(z)
  const influence=road?smooth((along-125)/342):1
  const dx=sin(.0033*z+.005*x)*27+cos(.007*z-.003*x)*14+rand(-12.5,12.5)
  const dz=(sin(x*.0036+z*.00421)*34+sin(x*.008-.0064*z)*9+rand(-11.4,11.4))*influence
  return [x+dx,z+dz]
 }))
 const wallX=x=>x===west||x===east
 const wallZ=z=>z===north||z===south
 const outer=(x,z)=>wallX(x)&&z>=north&&z<=south||wallZ(z)&&x>=west&&x<=east
 const doorway=(x,z)=>wallX(x)&&(bridge.includes(z)||z===505)||wallZ(z)&&(lengthways.includes(x)||x===-337||x===874)
 function streetSurvey(){
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
   const x=xs[i],z=zs[j],p=grid[j][i]
   for(let dir of [0,1]){
    let u=i+1-dir,v=j+dir
    if(u>=xs.length||v>=zs.length)continue
    const q=grid[v][u]
    const alongWall=(dir?wallX(x):wallZ(z))&&outer(x,z)&&outer(xs[u],zs[v])
    if(alongWall){
     const l=length(p,q),from=doorway(x,z)?21:0,to=doorway(xs[u],zs[v])?21:0
     wallRun(point(p,q,from/l),point(p,q,1-to/l),!dir&&z===south)
     // Inspection ways on the protected side of the wall.
     const edge=dir?[x===west?12.46:-12.46,0]:[0,z===north?12.46:-12.46]
     lane([p[0]+edge[0],p[1]+edge[1]],[q[0]+edge[0],q[1]+edge[1]],6.289)
    }else{
     const major=dir?(lengthways.includes(x)||x===-337||x===874):(bridge.includes(z)||z===505)
     if(major||r()<.736)lane(p,q,major?(dir?11.36:14.41):rand(3.16,5.74),major)
    }
   }
   if(outer(x,z)&&doorway(x,z)&&shore(...p)>39&&!sacred(...p,23)){
    const y=level(...p)
    if(y<13)gate(p[0],y,p[1],wallX(x)?PI*.5:0,15.18,true)
   }
  }
 }
 function avenues(){
  for(let [a,b,w] of promenade){
   const yaw=bearing(a,b),n=floor(length(a,b)/14.7)
   for(let i=1;i<n-1;i++)for(let q of [-1,1]){
    if(r()<.412)continue
    const P=point(a,b,(i+rand(-.159,.159))/n)
    const [x,z]=shift(...P,0,q*(w*.5+rand(1.927,3.71)),yaw)
    if(shore(x,z)<43||sacred(x,z,5)||bridge.some(v=>abs(v-z)<31&&shore(x,z)<168))continue
    if(!zone(x,z))continue
    tree(x,2.4,z,rand(7.102,14.203),r()<.357)
   }
  }
  // Temple courts open onto the nearest east-west lane. The path is
  // reserved before allotting any residential frontages.
  for(let [x,y,z,w,t] of bays){
   if(!zone(x,z)||shore(x,z)<w*.65||z< -465)continue
   const edge=z+w*.417
   let end=Infinity
   for(const row of grid)for(let i=0;i<row.length-1;i++){
    const a=row[i],b=row[i+1]
    if(x<a[0]||x>b[0])continue
    let q=lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))
    if(q>edge+4.1)end=min(end,q)
   }
   if(!isFinite(end)||end-edge>216)continue
   const W=min(19.46,max(7.35,.152*w)),n=max(1,round((end-edge)/12.41))
   for(let i=0;i<n;i++){
    const Z=lerp(edge,end,(i+.5)/n),L=(end-edge)/n
    if(shore(x,Z)<W*1.51||!zone(x,Z))break
    road(x,2.426,Z,W,.312,L+.167,0xc6bba4)
    mark(x,Z,W*.621+4)
    if(i%2===0)for(let q of [-1,1])tree(x+q*(W*.5+3.6),2.4,Z,rand(9.346,16.116))
   }
  }
 }
 function bridgehead(z,s){
  const near=z===-143
  const edge=bank(z,s),bearingX=edge+s*(near?8:28),start=near?11.43:14.968
  const w=near?8:11
  const xx=k=>bearingX+s*(.4+k*.8)
  // Continuous abutments carry the flight of steps modelled by the bridge.
  for(let j=0;j<=56;j++){
   const x=xx(j),y=start-.239*j
   if(y<2.41)break
   const floor=level(x,z)
   if(floor>y+.19)break
   if(j>=42)box(x,y-.256,z,.84,.54,w,0x988d7c)
   if(j%3===1){
    const H=max(.24,y-floor-.394)
    stone(x,floor+H*.5-.461,z,2.537,H+.739,w-.39,0x948f80)
    for(let q of [-1,1]){
     const Z=z+q*(w*.5+.12)
     box(x,y+.286,Z,.31,1.425,.332,limestone)
     box(x,y+.905,Z,2.57,.199,.204,limestone,0,0,-s*.291)
    }
   }
  }
  const m=near?48:75
  const plaza=edge+s*(m+9)
  if(level(plaza,z)<3.08){
   road(plaza,2.416,z,48.38,.39,52.43,0xcab99f)
   mark(plaza,z,29.818)
   for(let k of [-1,1]){
    const x=plaza+rand(-4.6,4.6),Z=z+k*23.667
    if(sacred(x,Z,19)||shore(x,Z)<20||level(x,Z)>4.88)continue
    tavern(x,2.438,Z,near?17.51:23.3,15.55,near?7.9:10.4,PI*.5,k===-1?2:1)
    mark(x,Z,16.9)
    for(let u of [-1,1])tree(x+u*14.789,2.4,Z-k*4.823,rand(11,16.4),true)
   }
  }
  if(z!==-750){
   const x=plaza+s*58
   if(!sacred(x,z,25)&&shore(x,z)>32&&level(x,z)<3.2)gate(x,2.4,z,PI*.5,13.118)
  }
 }
 batches()
 streetSurvey()
 for(let z of bridge)for(let s of [-1,1])bridgehead(z,s)
 avenues()
 kit.flush()

 const tangent=(z,s)=>atan2(bank(z+1,s)-bank(z-1,s),2)
 const market=(x,z)=>abs(x)<112&&z>-101&&z<111
 function moored(x,z,a,l,rigged){
  const beam=l*rand(.221,.303)
  function part(fn,u,h,v,w,H,L,c,A=a){
   const [X,Z]=shift(x,z,u,v,a);fn(X,h,Z,w,H,L,c,0,A)
  }
  part(barge,0,-.483,0,beam,1.118+l*.034,l,pick([0x674232,0x543c2b,0x714934]))
  const deck=.609+l*.033
  part(box,0,deck+.742,l*.188,beam*.737,1.558,l*.356,pick([0x8d6d42,0x8b6649,0x603e2a]))
  part(simple,0,deck+1.423,l*.188,l*.402,beam*.192,beam*.87,0x6f5335,a+PI*.5)
  if(rigged){
   const h=l*rand(.473,.739),full=r()<.49
   part(trunk,0,deck+h*.496,-.138*l,.269,h,.248,wood)
   part(wind,0,deck+h*.199,-.138*l,1.423,full?h*.674:h*.199,l*.464,hue([0xbe8861,0xb59164,0xa3694f,0xc39c72]),a+rand(-.27,.269))
   if(l>23)part(trunk,0,deck+h*.395,l*.164,.203,h*.788,.208,night)
  }
 }
 const landing=createLandings(scene)
 function quayAt(z,s,depth){
  const x=bank(z,s),a=tangent(z,s),w=rand(8,12.63)
  const origin=(u,v)=>shift(x,z,s*u,v,a)
  const active=quayLevel(s,z)
  if(active)landing.add(x,z,s,a,w,depth)
  const [X,Z]=origin(-depth*.445,0)
  box(X,1.093,Z,depth+.646,.491,w,0x795b43,0,a)
  for(let u of [-depth*.88,-depth*.397]){
   for(let v of [-w*.473,w*.473]){
    const [xx,zz]=origin(u,v)
    box(xx,.517,zz,.44,2.638,.449,0x4d3f32,0,a)
   }
  }
  for(let i=0;i<5;i++){
   const [xx,zz]=origin(-i*.486,.05)
   box(xx,2.29-i*.215,zz,.55,.383,w,0x988b78,0,a)
  }
  for(let i=0;i<4;i++){
   const [xx,zz]=origin(rand(-depth*.667,-depth*.381),w*(i*.211-.389))
   const h=rand(.78,2.366)
   const W=rand(1.1,2),D=rand(.99,1.717),C=hue([0xbe9769,0x976d45,0xac825a]),yaw=a+r()*.2
   if(!active)box(xx,1.307+h*.5,zz,W,h,D,C,0,yaw)
  }
  const amount=depth>18?2:1
  for(let i=0;i<amount;i++){
   const l=rand(12.386,depth>18?26.38:19.16)
   const [xx,zz]=origin(-depth*.68+(i-.5)*5.678,(w*.596+.5*l)*(i===0?1:-1))
   if(abs(xx-river(zz))<width(zz)*.5-4.918)moored(xx,zz,a+rand(-.085,.087),l,l>16&&r()<.61)
  }
 }
 // The transverse offset is measured normal to the bank. Merchant lots follow
 // the towpath even on the three sharp river bends below the old town.
 function embankment(s){
  for(let z=-568;z<1759;){
   const x=bank(z,s),a=tangent(z,s),step=11.891,L=step*cos(a)
   z+=L
   if(market(x,z))continue
   const [X,Z]=shift(x,z-L,.86*s,0,a),[U,V]=shift(x,z-L,6.85*s,0,a)
   if(level(U,V)>8.837)continue
   stone(X,.729,Z,3.207,3.513,step+.386,0x938b7b,0,a)
   road(U,2.382,V,9.683,.288,step+.392,0xb4aa94,0,a)
   if(r()<.323&&!bridge.some(b=>abs(Z-b)<16))tree(U,2.423,V,rand(7.4,14.8))
  }
  // Wharves are grouped at the downstream side of a bridge or storehouse.
  const wharves=s===-1?[-446,-394,-295,-222,175,272,415,484,569,752,858,911,1082,1156,1219,1351,1465,1513,1571,1617,1683]:[-486,-343,-252,149,228,394,631,711,805,949,1077,1178,1244,1341,1458,1517,1569,1656,1704]
  for(const z of wharves){
   if(bridge.some(b=>abs(z-b)<37))continue
   quayAt(z,s,rand(13.87,24.79))
  }
  for(let z=-549;z<1748;){
   const x=bank(z,s),a=tangent(z,s),w=rand(16.87,31.687),d=rand(12.4,19.76)
   const dist=rand(14.16,18.83)+d*.5
   const [X,Z]=shift(x,z,s*dist,0,a)
   const wharf=wharves.some(u=>abs(u-z)<18)
   z+=(w+rand(2.616,8.86))*cos(a)
   if(market(X,Z)||bridge.some(b=>abs(Z-b)<24)||taken(X,Z,9)||sacred(X,Z,14))continue
   const y=site(X,Z,10.646,26)
   if(y===null)continue
   if(!wharf&&r()<.221){tree(X,y,Z,rand(10.57,18.41),true);continue}
   if(wharf&&r()<.298)tavern(X,y,Z,w,d,rand(7.371,12.21),a-PI*.5,r()<.45?1:2)
   else house(X,y,Z,w,d,rand(5.1,wharf?10.365:13.359),a-PI*.5,hue(tile),wharf?0x926948:hue(fronts),2)
   mark(X,Z,max(11.4,d*.694))
   if(wharf){
    for(let j=0;j<3;j++){
      const [xx,zz]=shift(X,Z,-s*(d*.5+2.97),w*(j-1)*.281,a)
      box(xx,y+.663,zz,rand(1.141,2.478),1.308,rand(1.223,2.969),0xc19a68,0,a)
    }
   }
  }
 }
 for(let s of [-1,1]){batches();embankment(s);kit.flush()}
 Object.assign(coverage,landing.finish())

 function precinct(x,z,y,w,d,a,rich){
  const tintRoof=hue(tile),coat=hue(fronts),h=rand(6.83,10.117)
  const at=(u,v)=>shift(x,z,u,v,a)
  const put=(fn,u,H,v,W,B,D,c)=>{let [X,Z]=at(u,v);fn(X,y+H,Z,W,B,D,c,0,a)}
  put(road,0,.07,0,w,.334,d,0xbaa88a)
  for(let q of [-1,1]){
    put(box,q*(w-.63)*.5,1.341,0,.791,2.87,d,limestone)
    put(box,0,1.36,q*d*.49,w,2.964,.723,0xb8a58c)
    put(box,q*(w-.63)*.5,2.875,0,1.261,.46,d+.337,0x575f60)
    put(box,0,2.953,q*d*.49,w,.493,1.196,0x545858)
    const [X,Z]=at(q*w*.367,d*.079)
    house(X,y,Z,d*.59,w*.179,h*.771,a+PI*.5,tintRoof,coat,1)
    const [b,c]=at(q*w*.219,d*.118)
    tree(b,y,c,rand(8.08,12.75),rich)
  }
  let [X,Z]=at(0,-d*.328)
  if(rich)tavern(X,y+.237,Z,w*.753,d*.283,18.48,a,2)
  else house(X,y,Z,w*.759,d*.274,h*1.178,a,tintRoof,coat,2)
  ;[X,Z]=at(0,d*.416)
  house(X,y,Z,w*.416,d*.169,h*.674,a,tintRoof,coat,1)
 }
 function bankClear(x,z){
  let gap=shore(x,z)
  if(gap<28)return false
  if(gap>93)return true
  const side=x>river(z)?1:-1
  return gap*cos(tangent(z,side))>33.918
 }
 function ward(i,j){
  let a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1]
  // Adjacent blocks change orientation at bends. Within one compound the
  // main hall and its paired wings always keep a common axis.
  if(r()<.361){let A=a,B=b,C=c,D=d;a=B;b=D;c=A;d=C}
  const from=(u,v)=>point(point(a,b,u),point(c,d,u),v)
  const W=(length(a,b)+length(c,d))*.5,D=(length(a,c)+length(b,d))*.5
  const [cx,cz]=from(.5,.5)
  const outside=smooth(max(abs(cx)-1260,cz-1298,-478-cz)/615)
  const city=abs(cx)<1229&&cz>-488&&cz<1360
  const oldTown=city&&cz<1060
  const streetClass=r()
  const urban=rand(.784,.997)-.21*outside-(streetClass<.23?.184:0)
  const quiet=r()<(oldTown?.316:.203)+outside*.21
  const dense=!quiet&&city
  const courtyards=(!quiet||cos(cx*.034+cz*.027)>-.36)&&r()<(city?.993:.714)
  const tiles=pick(tile),plaster=pick(fronts)
  const cols=max(3,round((W-7)/rand(dense?14.36:18.52,dense?25.74:29.94)))
  const rows=max(3,round((D-8)/rand(dense?11.78:13.19,dense?18.93:24.19)))
  const dU=(1-8.721/W)/cols,dV=(1-8.928/D)/rows
  const pw=dU*W,pd=dV*D
  let skipX=-1,skipZ=-1,skipW=0,skipD=0
  // Guild halls between the 12–18 m homes and metropolitan gateways.
  const civic=city&&(Math.abs(cx+365)<545||shore(cx,cz)<542||cz>510)&&cols>=4&&rows>=4&&
        cos(i*5.92+j*2.213)+sin(j*.418-i*3.383)>.167
  if(civic){
    const countX=min(5,cols-1),countZ=min(4,rows-1)
    const i0=floor((cols-countX)*.5),j0=floor((rows-countZ)*.5)
    const u=4.4/W+(i0+countX*.5)*dU,v=4.4/D+(j0+countZ*.5)*dV
    const [x,z]=from(u,v),cap=max(pw*countX,pd*countZ)*.595
    if(shore(x,z)>cap+34&&!taken(x,z,cap)&&!sacred(x,z,cap)&&zone(x,z)&&!market(x,z)){
     const a=bearing(from(0,v),from(1,v)),w=pw*(countX-.34),d=pd*(countZ-.44)
     tavern(x,2.4,z,w*.838,d*.662,rand(16.4,24.3),a,3)
     for(let k of [-1,1]){
       let [xx,zz]=shift(x,z,k*w*.29,d*.385,a)
       tree(xx,2.4,zz,rand(9.77,18.31),true)
     }
     skipX=i0;skipZ=j0;skipW=countX;skipD=countZ
    }
  }
  if(skipX<0&&courtyards&&cols>=5&&rows>=5){
   const large=oldTown&&r()<.79
   const countX=large?min(cols-1,pick([4,5,5])):3
   const countZ=large?min(rows-1,pick([4,5])):3
   const i=max(0,floor(rand(.49,cols-countX+.274))),j=max(0,floor(rand(.44,rows-countZ+.28)))
   const u=4.4/W+(i+countX*.5)*dU,v=4.4/D+(j+countZ*.5)*dV
   const [x,z]=from(u,v),cap=max(pw*countX,pd*countZ)*.586,face=bearing(from(0,v),from(1,v))
   if(shore(x,z)>cap+46&&!taken(x,z,cap)&&!sacred(x,z,cap)&&zone(x,z)&&!market(x,z)){
    precinct(x,z,2.4,pw*(countX-.38),pd*(countZ-.41),face,large||r()<.32)
    skipX=i;skipZ=j;skipW=countX;skipD=countZ
   }
  }
  // Each block has an independent court or grove, offset from the centre of
  // the lot. Keep an open route to a lane, and group trees along the margins.
  const grove=(quiet||oldTown&&r()<.712),gx=rand(.29,.726),gz=rand(.322,.681)
  const lengths=[rand(.186,.337),rand(.244,.338)]
  const laneAt=cols>6&&r()<.417?floor(cols*.49):-1
  if(laneAt!==-1){
   const u=4.4/W+(laneAt+.5)*dU
   if(skipX<0||laneAt<skipX||laneAt>=skipX+skipW)lane(from(u,0),from(u,1),3.839)
  }
  const storeys=r()<.153?1.356:r()<.47?1.026:.796
  const cluster=sin(cx*.014+cz*.013)+cos(cz*.029-cx*.007)
  for(let v=0;v<rows;v++)for(let u=0;u<cols;u++){
   if(skipX>=0&&u>=skipX&&u<skipX+skipW&&v>=skipZ&&v<skipZ+skipD)continue
   const X=4.4/W+(u+rand(.415,.585)+.131*sin(v*1.127+i))*dU,Z=4.4/D+(v+rand(.397,.603)+.112*sin(u*1.313+j))*dV
   const [x,z]=from(X,Z)
   if(!bankClear(x,z)||market(x,z)||sacred(x,z,10.439)||taken(x,z,6.207))continue
   const y=site(x,z,7.036)
   if(y===null)continue
   const edge=u===0||u===cols-1||v===0||v===rows-1
   const side=laneAt===u&&(!edge||r()<.844)
   const radius=hypot((X-gx)/lengths[0],(Z-gz)/lengths[1])
   const park=grove&&!edge&&(radius<(quiet?1.41:1.09)||abs(X-gx)<.059&&Z>gz)
   const greenway=oldTown&&(abs(x-(-547+143*sin(z*.0082)-z*.083))<36+15*sin(z*.024)||abs(z-216-83*sin(x*.0061)+.104*x)<17+14*cos(x*.02)||abs(x-516+126*cos(z*.0046))<22+17*sin(z*.045))
   if(park||greenway){
    if((radius>.618||greenway)&&r()<.68){
     const h=rand(9.35,26.47)
     tree(x,y,z,h,true)
     if(r()<.349)tree(x+rand(-4.8,4.99),y,z+rand(-5.33,5.23),h*.739,true)
    }
    continue
   }
   const open=quiet&&!edge&&r()<.362||side||r()>(edge&&city?Math.max(.91,urban):urban)
   if(open){
     const shade=quiet?.346:side?.318:.472
     if(r()<shade)tree(x,y,z,rand(9.81,quiet?21.48:18.9),quiet&&r()<.584)
     continue
   }
   const tangentU=from(0,Z),tangentV=from(1,Z),normalU=from(X,0),normalV=from(X,1)
   let w=length(tangentU,tangentV)*dU*rand(.716,.936)
   let dep=length(normalU,normalV)*dV*rand(.673,.902)
   let angle=bearing(tangentU,tangentV)+rand(-.067,.067)+.064*sin(2.37*i+1.55*j)
   if((u===0||u===cols-1)&&r()<.395){[w,dep]=[dep,w];angle+=PI*.5}
   const H=Math.min(15.4,rand(3.97,10.93)*storeys*(edge?1.127:.901)*(1+.134*cluster))
   const detail=city&&edge&&r()<.365?2:r()<(city?.516:.277)?1:0
   const roofTone=r()<.743?tint(tiles):hue(tile),front=r()<.585?tint(plaster):hue(fronts)
   const alignment=(edge?.031:.09)*sin(x*.041+z*.029)+(edge?.038:.097)*cos(z*.036+x*.041);
   const rnd=rng((u+53*v+1709*i+163973*j+168511)>>>0)
   angle+=alignment
   if(city&&edge&&u!==laneAt&&w>12.85&&dep>9.8&&rnd()<.127){
    tavern(x,y,z,w*.943,dep*.94,Math.max(7.2,H*1.19),angle,2)
   }else if(u!==laneAt&&rnd()<(edge?.211:.478)&&dep>9.5&&w>8.2){
    const q=rnd()<.5?1:-1
    const [X,Z]=shift(x,z,0,-dep*.172*q,angle)
    house(X,y,Z,w,dep*.636,H,angle,roofTone,front,detail)
    const [x0,z0]=shift(x,z,.18*w,dep*.298*q,angle)
    house(x0,y,z0,w*.574,dep*.305,H*.692,angle+.053,roofTone,front,0)
    const [xx,zz]=shift(x,z,-.265*w,.316*dep*q,angle)
    if(rnd()>.52)tree(xx,y,zz,4.4+rnd()*9.81)
   }else house(x,y,z,w,dep,H,angle,roofTone,front,detail)
  }
 }
 for(let band=0;band<3;band++)for(let side=0;side<2;side++){
  batches()
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
   if(floor(j*3/(zs.length-1))!==band||+(xs[i]>0)!==side)continue
   ward(i,j)
  }
  kit.flush()
 }
}