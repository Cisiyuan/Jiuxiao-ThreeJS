// Timber-and-tile towers. Every projection has its own underside, beam seat,
// fly-rafter line and sign of weathering. A single floor schedule controls
// the elevations of the rafters, open verandas and the upper octagonal drum.
import * as T from 'three'
const {PI,cos,sin,sqrt,max,min,abs,floor,tan,round}=Math
const duo=[-1,1],sides=[8,6,8,8,6,8,8,4]
function rng(x){
 let s=(0xb5297a4d^x)>>>0
 return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
}
const tint=(x,n)=>Array.isArray(x)?x.map(k=>k*n):new T.Color(x).multiplyScalar(n).toArray()
const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)
const move=(a,y)=>[a[0],a[1]+y,a[2]]
const diff=(a,b)=>a.map((v,i)=>v-b[i])
function normal(a,b){
 let p=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 let m=Math.hypot(...p)||1
 return p.map(v=>v/m)
}
// All local longitudinal coordinates run along the wall. Looking into a
// bay from the exterior, increasing u is right and increasing r is outward.
function wall(b,center,angle){
 const [x,y,z]=center,c=cos(angle),s=sin(angle)
 function coord(u,v,r){return [x+u*c+r*s,y+v,z-u*s+r*c]}
 function panel(k,col,u,y1,r,width,height,t=1){
   let lo=u-width/2,hi=u+width/2
   b.quad(k,col,coord(lo,y1,r),coord(hi,y1,r),coord(hi,y1+height,r),coord(lo,y1+height,r),[.78,.77,t,t])
 }
 function beam(k,col,u,v,r,w,h,d,open=false){
   let a=u-w/2,l=u+w/2,base=v-h/2,top=v+h/2,near=r+d/2,far=r-d/2
   let A=coord(a,base,near),B=coord(l,base,near),C=coord(l,base,far),D=coord(a,base,far)
   let E=coord(a,top,near),F=coord(l,top,near),G=coord(l,top,far),H=coord(a,top,far)
   b.quad(k,col,A,B,F,E,[.66,.66,1,1]);b.quad(k,col,E,F,G,H)
   b.quad(k,col,D,C,B,A,[.46,.46,.61,.61])
   if(open!==2)b.quad(k,col,C,D,H,G,[.64,.64,.89,.89])
   if(!open){b.quad(k,col,B,C,G,F);b.quad(k,col,D,A,E,H)}
 }
 return {coord,panel,beam}
}
export function timberTower(b,x,y,z,w,levels,variant,local=false){
 const seed=(Math.imul(variant,19391)^Math.round(x*89071+z*64123+w*1729+y*13))|0
 const r=rng(seed),ngon=sides[floor(r()*sides.length)]
 const alpha=PI/ngon,T0=tan(alpha),off=(r()-.5)*alpha*.94
 const late=ngon===4||r()<.29,wing=r()*.038+.063
 const red=[0x8a4530,0x874731,0x713c28,0x8d5038,0x633924,0x6f3727,0x844332][floor(r()*7)]
 const chestnut=[0x875b38,0x806042,0x694331,0x93583a,0x915634][floor(r()*5)]
 const lip=[0x40514c,0x595449,0x434f52,0x3c5550,0x545a54,0x4b5350][floor(r()*6)]
 const roofColor=[0x485452,0x4b504e,0x384e4c,0x3f4542,0x474944,0x343e40][floor(r()*6)]
 const dark=0x392a21, brass=0xa9763c,stack=1+floor(r()*3)
 const ap=(ngon===4?.477:ngon===6?.495:.525)*(1.014+.083*r())
 let base=y
 const target=Array.from({length:levels},(_,k)=>w*(1-.39*k/levels)*(k?.48:.544))
 const L=target.reduce((a,c)=>a+c,0)
 const taps=target.map((e,i)=>e*(i===0?1.075:i%2===0?.969:1.014))
 const norm=L/taps.reduce((a,c)=>a+c,0)
 const rich=local||w>76||levels<=4
 const close=b.feature||(!local&&((x===1187&&z===213)||(x===1014&&z===133)||(x===-1333&&z===209)))
 const metric=b.worldScale||1
 const span=ngon===4?5:ngon===6?4:3
 // The ground colonnade has a second low pent roof on the larger towers.
 const skirt=levels>=4&&stack!==1
 for(let k=0;k<levels;k++){
   const last=k===levels-1,h=taps[k]*norm
   const q=w*(1-.39*k/levels)*(1+.023*sin(k*2.217+off))
   const width=q*ap,deck=width*(k?.849:.86)
   const exit=k===0?0:.024*q,cap=h-(last?.086:.103)*q
   const door=cap*.681,bright=rng(seed+31*k)
   const core=width*(.568+.035*cos(k*.76+off)),pill=width*(late?.714:.733)
   for(let i=0;i<ngon;i++){
     let theta=i*2*alpha+off
     const {coord:P,panel,beam}=wall(b,[x,base,z],theta)
     const alcove=bright()<.36,window=bright()>.47,drum=(i+k)%4===0
     let paint=tint(red,.791+bright()*.362),D=core*T0,dim=0x30241e
     // Solid internal core, portal, side bays and shadowed upper storey.
     panel('wood',tint(dark,.791),0,-.027*q,core-.022*q,2*(core-.019*q)*T0,h+.028*q,.56)
     panel('wood',alcove?0x663b2a:0x533b2b,0,exit,core,2*D,door-exit,.58)
     for(let j=0;j<span;j++){
       let dx=D*2/span,u=dx*(j+.5-span*.5),doorway=(j===(span>>1)&&(!k||alcove)),lo=exit+(doorway?.012:.042)*q
       let tone=doorway?0x231c19:window?0x947960:0x45382e
       panel('wood',tint(tone,.683+.452*bright()),u,lo,core+.003*q,dx*.811,door*.842-lo,.733)
       if(!doorway)for(let l of [-1,0,1]){
         let xx=u+l*dx*.217
         panel('wood',paint,xx,lo,core+.0041*q,q*.0064,door*.901-lo)
       }
       if(doorway&&k===0)for(const l of duo){
         const a=P(u+l*dx*.40,lo,core+.006*q),d=P(u+l*dx*.232,lo,core+.026*q)
         const rise=door*.84-lo
         if(l>0)b.quad('wood',red,d,a,move(a,rise),move(d,rise))
         else b.quad('wood',red,a,d,move(d,rise),move(a,rise))
       }
     }
     for(let v of [.933,.68])panel('wood',tint(chestnut,1.17),0,v*door,core+.006*q,2*D,.012*q)
     if(k>0){
       // Cantilevered gallery with an open waist and wood rails.
       beam('wood',chestnut,0,-.002*q,deck-.077*q,deck*T0*2.01,.034*q,.163*q,1)
       const Q=close?min(q,15.44/metric):q,F=.015*q
       beam('wood',paint,0,F+.017*Q,deck-.02*q,deck*T0*2,.019*Q,.026*Q,1)
       beam('wood',chestnut,0,F+.09*Q,deck-.017*q,deck*T0*2,.012*Q,.023*Q,1)
       let rods=close?max(7,round((deck*T0*2*metric)/1.327)):span*(rich?3:2)
       for(let j=0;j<rods;j++){
         let u=((j+.5)*2/rods-1)*(deck-.018*q)*T0,major=j%3===0
         b.post('wood',major?paint:chestnut,...P(u,F+.013*Q,deck-.019*q),Q*(major?.0095:.0052),Q*(major?.094:.076),close?8:5)
       }
       panel('wood',red,0,F+.04*Q,deck-.015*q,2*(deck-.013*q)*T0,Q*.008)
       if(close){
         const dt=2*T0*deck/span
         for(let g=0;g<span;g++){
           const t=dt*(g-span*.5+.5)
           b.tube('wood',dark,[P(t,-.075*q,deck-.132*q),P(t,-.018*q,deck-.025*q)],[.011*q,.009*q],7,true)
           beam('wood',tint(chestnut,.811),t,-.025*q,deck-.069*q,.026*q,.016*q,.167*q)
           if((g+2*i+k)%5===0&&k<4){
              const M=1/metric,Y=door-.918*M,post=pill+.013*q
              b.tube('wood',dark,[P(t,door,post),P(t,Y,post)],.061*M,5)
              b.orb('wood',0xae5326,...P(t,Y-.514*M,post),.427*M,.578*M,.427*M,10,6)
              beam('gold',brass,t,Y-.976*M,post,.393*M,.133*M,.398*M)
           }
         }
       }
     }else {
       beam('stone',0x857e6f,0,.008*q,deck-.081*q,deck*T0*2,.036*q,.172*q,true)
     }
     const reach=2*T0*pill/span
     for(let j=0;j<span;j++){
       let u=(j-span*.5)*reach,dr=rich?.0151:.0167,py=P(u,exit,pill)
       b.post('wood',tint(paint,.93+bright()*.263),...py,q*dr,door-exit+q*.024,close?15:rich?10:7,q*dr*.88)
       b.post(k?'wood':'stone',k?chestnut:0x948771,...py,q*.021,q*.024,7,q*.019)
       // Ruyi bracket sets extend to the next purlin in three intersecting directions.
       const mid=door+.034*q
       beam('wood',chestnut,u,mid-.013*q,pill,.066*q,.029*q,.046*q)
       beam('wood',tint(paint,.88),u,mid+.015*q,pill+.024*q,.035*q,.024*q,.114*q)
       beam('wood',chestnut,u,mid+.041*q,pill+.054*q,reach*.707,.027*q,.043*q)
       b.tube('wood',chestnut,[P(u,door,pill-.009*q),P(u,mid+.057*q,pill+.089*q)],[.013*q,.009*q],5,true)
       if(rich){
         for(let l of duo)b.tube('wood',tint(chestnut,.9),[P(u,mid,pill+.014*q),P(u+l*reach*.283,mid+.042*q,pill+.056*q)],.008*q,5)
       }
     }
     beam('wood',paint,0,door,pill,pill*T0*2,.028*q,.046*q,1)
     beam('wood',lip,0,cap-.034*q,pill+.061*q,(pill+.061*q)*T0*2,.049*q,.065*q,1)
     if(drum&&k===0||i===(stack+k*2)%ngon&&k>0){
       beam('wood',chestnut,0,.904*door,pill+.039*q,.182*q,.058*q,.011*q)
       panel('wood',0x24251e,0,.904*door-.025*q,pill+.045*q,.172*q,.048*q)
       for(let j=-1;j<=1;j++)panel('gold',brass,j*.041*q,.904*door-.012*q,pill+.0456*q,.014*q,.022*q)
     }
     function eaves(start,outer,top,hump,drop,isSkirt=false){
       const apex=last&&!isSkirt,n=close?18:rich?10:8,m=close?(apex?15:9):apex?9:isSkirt?4:6
       const bed=(t,v)=>{
         const radial=outer+(top-outer)*v
         const curl=(.84*t**4+.16*t*t)*drop*(1-v)**2
         return P(t*T0*radial,start+curl+hump*(.31*v+.69*v*v),radial)
       }
       const cover=b.get('tile'),dust=tint(roofColor,.946+.193*bright())
       for(let j=0;j<=m;j++)for(let s=0;s<=n;s++){
         let u=s*2/n-1,v=j/m,pt=bed(u,v)
         let nn=normal(diff(bed(u+.001,v),bed(u-.001,v)),diff(bed(u,v+.001),bed(u,v-.001)))
         const t=cover.v(pt,nn,dust,(outer+v*(top-outer))*T0*u/4.5,v*(outer-top)/4.5,(.917+.178*bright())*(1-.155*v**6))
         if(j&&s)cover.pair(t-n-2,t-n-1,t,t-1)
       }
       const line=t=>Array.from({length:m+1},(_,j)=>bed(t,j/m))
       let rim=Array.from({length:n+1},(_,s)=>bed(s*2/n-1,0))
       b.tube('tile',tint(lip,1.305),rim,q*.0104,7,true)
       b.tube('wood',chestnut,rim.map(p=>move(p,-.013*q)),.009*q,6)
       let ridge=line(-1)
       ridge.unshift(mix(ridge[1],ridge[0],1.14))
       b.tube('tile',tint(lip,1.28),ridge,.012*q,rich?8:6,true)
       if(!isSkirt){
         let end=ridge[0],tip=move(end,q*(late?.031:.026))
         b.tube('tile',lip,[ridge[1],end,tip],[q*.009,q*.017,q*.0037],6,true)
         const e=move(end,-.014*q)
         b.tube('gold',brass,[e,move(e,-q*.05),move(e,-q*.069)],[q*.0019,q*.006,q*.0135],6,true)
       }
       for(let j=0;j<n;j++){
         const u0=j*2/n-1,u1=(j+1)*2/n-1,t=(u0+u1)/2,stop=isSkirt?.89:.68
         b.quad('wood',dark,move(rim[j+1],-.018*q),move(rim[j],-.018*q),move(bed(u0,stop),-.021*q),move(bed(u1,stop),-.021*q))
         if(close&&!isSkirt){
           const toe=bed(t,0)
           const R=min(q*.00394,.179/metric)
           const path=[]
           for(let j=0;j<=5;j++){
             const V=.921*j/5
             const u=t*outer/(outer+(top-outer)*V)
             if(Math.abs(u)>.98)break
             path.push(move(bed(u,V),-.137*R))
           }
           if(path.length>1)b.tube('tile',tint(lip,1.261),path,R,6,true)
           const dy=q*.019
           b.tube('wood',tint(chestnut,.982),[move(bed(t,.381),-1.48*dy),move(toe,-dy)],R*1.393,6,true)
           b.tube('tile',tint(lip,1.487),[toe,mix(bed(t,.048),toe,1.21)],R*1.23,8,true)
         }else if(rich&&!isSkirt){
           b.tube('wood',tint(chestnut,.882+bright()*.345),[move(bed(t,.51),-.029*q),move(bed(t,0),-.019*q)],q*.0067,5,true)
           b.tube('tile',tint(lip,1.081),[bed(t,0),bed(t,.18),bed(t,.34)],q*.0042,5)
         }
       }
     }
     eaves(cap,width,last?.043*q:width*.504,last?q*.232:h-cap-.003*q,wing*q*(last?1:.73))
     if(!k&&skirt)eaves(.493*cap,width*1.044,width*.671,.096*q,.048*q,true)
   }
   if(last){
     const v=base+cap+q*.228,rad=q*.054
     b.post('tile',lip,x,v,z,rad*1.321,.055*q,16,rad*.646)
     const tip=y+L+.3835*w*(1-.39*(levels-1)/levels)
     const sh=(tip-v-.027*q)/.259
     const point=f=>[x,v+sh*f,z]
     b.tube('gold',brass,[point(.044),point(.099),point(.19),point(.285)],[.039*q,.031*q,.012*q,.003*q],13,true)
     for(let a=0;a<7;a++){
       b.post('gold',brass,...point(.076+a*.022),(.061-.0059*a)*q,.011*q,14,(.049-.0051*a)*q)
     }
     b.orb('gold',0xab8854,...point(.259),.017*q,.027*q,.017*q,12,7)
     if(levels>=4)for(let s=0;s<ngon;s++){
       const a=off+alpha*(2*s+1),p=width/cos(alpha)
       b.tube('gold',0x7d6748,[point(.196),[x+.53*p*sin(a),v+.019*q,z+.53*p*cos(a)],[x+p*sin(a),base+cap+wing*q,z+p*cos(a)]],.00181*q,5)
     }
   }
   base+=h
 }
}

// Carved screen walls and movable shutters. The external columns cast actual
// shadows on the recessed planes, including the face opposite the route.
export function cloisterTrim(b,x,y,z,w,d,h,n,m,r,level,paint){
 const site=b.siteSeed!=null,rand=rng(floor(x*791+z*157+y*439+h*309)+(b.siteSeed||0))
 const red=paint, dark=0x211c18,wood=0x694333,frame=0x835a3e,bluestone=0x72726b;
 for(let j=0;j<4;j++){
   const {coord:P,beam,panel}=wall(b,[x,y,z],j*PI/2)
   const half=j%2?d*.28658:w*.34888,rad=j%2?w*.34888:d*.28658
   const bank=j%2?m:n,doorway=!(j%2),bays=bank*2+1,step=2*half/bays
   // Step the inset screens back from the red outer posts. Capital height is
   // determined by the height of an actual frame, not the number of bays.
   let c=rad+.17*r
   let lo=.139*h,hi=h*.668
   if(level&&j===0)c=rad+.498*r
   panel('wood',dark,0,lo,c,half*1.934,hi-lo,.831)
   beam('wood',red,0,hi+.142*r,c+.134*r,half*2,.416*r,.525*r,1)
   beam('wood',wood,0,lo,c+.164*r,half*2,.58*r,.496*r,1)
   if(site||level){
     beam('wood',0x49605b,0,hi+.731*r,c+.321*r,half*2,.597*r,.732*r,1)
     beam('wood',frame,0,h*.105,c+.095*r,half*2,.29*r,.51*r,1)
   }
   for(let l=0;l<bays;l++){
     let a=step*(l+.5-bays*.5)
     let gate=abs(l-bays*.5+.5)<1.51&&doorway
     let curtain=rand()
     let color=gate?red:curtain<.20?0x977e5f:curtain<.53?0x624d38:0x342723
     let height=gate?h*.635:h*.374,bottom=gate?.023*h:.224*h
     if(!gate||curtain>.4)panel('wood',tint(color,.779+rand()*.361),a,bottom,c+.164*r,step*.81,height,.69)
     if(gate&&curtain<.43){
       panel('wood',0x171413,a,bottom,c+.12*r,step*.937,height)
       const p=P(a-step*.45,bottom,c+.277*r),q=P(a-step*.142,bottom,c+.292*r+step*.201)
       b.quad('wood',red,p,q,move(q,height),move(p,height))
     }else if(site||level){
       if(!gate){
         for(let v=-1;v<=1;v++)panel('wood',wood,a+step*.217*v,bottom,c+.193*r,step*.043,height)
         for(let l of [.29,.67])panel('wood',red,a,bottom+l*height,c+.211*r,.893*step,.031*height)
       }else{
         panel('wood',tint(red,1.281),a,bottom,c+.19*r,step*.074,height)
         panel('gold',0x9e7138,a+.094*step,h*.286,c+.212*r,step*.091,.029*h)
       }
     }
     const u=a-step*.494
     if(l%2===1&&site)beam('wood',paint,u,h*.359,c+.244*r,step*.117,h*.68,r*.424)
     else panel('wood',wood,u,h*.1,c+.269*r,step*.129,h*.58)
   }
   // Baluster, two rails, corner finials and a clear opening for the stairs.
   if(!site&&!level)continue
   const reach=j%2?d*.424:w*.427,out=j%2?w*.428:d*.425
   const bayWidth=2*reach/bank
   const H=min(h*.216,2.56/(b.worldScale||1)),R=H*.058
   for(let n=0;n<bank;n++){
     if(doorway&&n===floor(bank/2)&&y<10)continue
     const u0=-reach+bayWidth*n
     for(let j=0;j<2;j++){
       const u=u0+bayWidth*.5*j
       b.post('wood',red,...P(u,0,out),R*1.73,H*1.14,7,R*1.514)
       b.post('wood',frame,...P(u,H*1.14,out),R*1.807,R*1.72,7,R*.879)
       for(let k of [.343,.707,.966])b.tube('wood',k>.85?frame:red,[P(u,H*k,out),P(u+bayWidth*.501,H*k,out)],k>.85?R:R*.684,5)
     }
   }
   if(site){
     // Narrow consoles at the column seats, traves and stone thresholds.
     beam('stone',bluestone,0,.109*r,out,reach*2.091,.319*r,.398*r,1)
     beam('wood',0x6a4330,0,h-.49*r,out,reach*2.093,.612*r,.619*r,1)
     for(let n=0;n<bank;n++){
       let u=-reach+bayWidth*(n+.5),v=h-1.04*r
       beam('wood',0x37564e,u,v,out,.61*bayWidth,r*.739,r*.687)
       beam('wood',0x927048,u,v-.466*r,out,.47*bayWidth,r*.24,r*.779)
     }
   }
 }
}
