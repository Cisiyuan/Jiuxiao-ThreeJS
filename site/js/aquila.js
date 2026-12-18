/** 云水驿 / causeway spine, suspended lotus hulls & iris engines. */
import {T,B,hall,roof,rail,frame,S,PI,TAU,sin,cos,abs,pow,sqrt,min,max,
G,H,BZ,CU,BLUE,Q,N,D,R,J,L,GL,FIRE,AMBER,tint,group,pipe,scroll,arc,loft,knot,
mapped,turn,band,aster,channel,add,pt,steps,lerp,mix} from './metier.js'
import {spindle} from './corona.js'

const stations=[[359,1663,-3572],[737,1684,-3320],[1252,1719,-3066],[1731,1725,-2840],[1746,1724,-2532],[1485,1714,-2339],[1168,1684,-2494],[797,1640,-2855],[617,1603,-3050]]
const track=new T.CatmullRomCurve3(stations.map(p=>new T.Vector3(...p)))
const cache=new Map()
export function railPoint(u,v=0,y=0){
 let a=cache.get(u)
 if(!a){let {x,y,z}=track.getPoint(min(.999999,max(0,u))),t=track.getTangent(min(.999999,max(0,u))),l=Math.hypot(t.x,t.z)
      a=[x,y,z,-t.z/l,t.x/l];if(cache.size>8200)cache.clear();cache.set(u,a)}
 return [a[0]+v*a[3],a[1]+y,a[2]+v*a[4]]
}
function span(root,section){
 const b=new B(6004+section),u=section/8
 const A=(t,x=0,h=0)=>railPoint(u+t/8,x,h)
 const w=section===3?10:8
 const exposed=(section===4||section===5)
 let length=track.getPoint(u).distanceTo(track.getPoint(u+.125))
 let n=Math.ceil(length/4)
 // continuous curved intrados. The slate strip is worn into a shallow dished path.
 for(let s of S){
   loft(b,'stone',J,(t,v)=>A(t,s*(w-2.21*v),-v*4.64),n,3,{rev:s<0,uv:[length/7,1]})
   pipe(b,'gold',G,t=>A(t,s*(w+.023),-.376),.39,n,8)
   pipe(b,'glaze',N,t=>A(t,s*(w-1.2),-3.39),1.03,n,8)
   pipe(b,'fire',GL,t=>A(t,s*(w-.41),-3.24),.33,n,8)
   for(let j=0;j<n;j++){
    const a=j/n,e=(j+1)/n,v=s*(w-.84)
    rail(b,A(a,v),A(e,v),1.12,exposed)
    if(j%3===0){
      let p=A(a,v)
      b.post('gold',BZ,...p,.397,1.53,9,.31)
      b.post('gold',H,...add(p,[0,1.37,0]),.53,.31,10,.37)
      // Seamed palace lantern with gilt staves and curled copper eaves.
      b.orb('fire',[1.63,.733,.246],...add(p,[0,2.082,0]),.364,.506,.364,19,10)
      for(let q of [-1,1]){
        let h=2.09+q*.361
        arc(b,BZ,add(p,[0,h,0]),.307,.043,1,'gold',0,TAU,24)
        arc(b,H,add(p,[0,h-.063*q,0]),.32,.018,1,'gold',0,TAU,24)
      }
      for(let r=0;r<6;r++){
        let a=TAU*r/6
        pipe(b,'gold',BZ,t=>add(p,pt(a,.23+.158*sin(t*PI),1.681+t*.789)),.024,9,5)
        scroll(b,G,[add(p,pt(a,.071,2.79)),add(p,pt(a,.217,2.54)),add(p,pt(a,.526,2.496)),add(p,pt(a,.633,2.618))],t=>.038-.017*t,9,'gold',5)
      }
      b.post('glaze',BLUE,...add(p,[0,2.449,0]),.481,.098,12,.292)
      b.post('gold',H,...add(p,[0,2.541,0]),.247,.313,12,.061)
      knot(b,G,add(p,[0,2.886,0]),.113,'gold',10)
    }
   }
 }
 loft(b,'glaze',N,(t,v)=>A(t,(2*v-1)*(w-2.21),-4.58),n,3,{uv:[length/10,1.41]})
 const M=[-1,-.78,-.708,-.31,.31,.708,.78,1]
 for(let j=0;j<n;j++)for(let i=1;i<M.length;i++){
   const col=i===4?0xb6b5a5:i===2||i===6?BLUE:J
   let X=w*M[i-1],Y=w*M[i],a=j/n,e=(j+1)/n
   b.quad('stone',tint(col,.86+b.rnd()*.21),A(a,X),A(a,Y),A(e,Y),A(e,X),[.69,.93,1,.76],4)
 }
 if(exposed){
   for(let j=0;j<n;j++){
     const t=j/n,u=(j+1)/n
     for(let s of S){
       pipe(b,'gold',BZ,x=>A(lerp(t,u,x),s*.308*w,.074),.047,6,6)
       if(j%5===0){
         let p=A(t,s*.754*w,0)
         arc(b,G,p,.461,.047,1,'gold',0,TAU,26)
         knot(b,GL,p,.158,'fire',10)
       }
       if(j%7===0){
         let p=A(t,s*(w-1.172),.037)
         for(let k=0;k<7;k++){
           const v=add(p,[b.rnd()*.791-.394,.046,b.rnd()*.782-.394])
           const a=b.rnd()*6.283
           b.orb('leaf',k%2?0x917537:0xc17622,...v,.116,.021,.047,8,4)
           b.tube('wood',BZ,[v,add(v,pt(a,.21,.03))],.009,5)
         }
       }
     }
   }
 }
 for(let x of [-.707,-.78,.78,.707])pipe(b,'gold',G,t=>A(t,w*x,.012),.117,n,6)
 // Pierced bronze supports under the procession path. Interlocking arcs seat in sockets.
 const count=Math.max(2,Math.round(length/78))
 for(let i=0;i<count;i++){
   const P=(t,v,y)=>A((i+t)/count,v,y)
   const node=P(0,0,-5)
   b.post('glaze',Q,...add(node,[0,-24,0]),.4,24,12,6.49)
   for(let h of [0,-2,-11])arc(b,h===-2?GL:H,add(node,[0,h,0]),h<-10?4.2:7.03,h<-10?.44:.8,1,h===-2?'fire':'gold',0,TAU,36)
   for(let s of S){
     pipe(b,'gold',BZ,t=>P(t,4.54*s,-5-16*pow(2*t-1,2)),t=>.51+abs(2*t-1)*.84,24,7)
     pipe(b,'gold',G,t=>P(t,4.54*s,-4-17*sin(t*PI)),.68,24,7)
     for(let v of [.18,.5,.82])b.tube('gold',CU,[P(v,4.54*s,-3),P(v,4.54*s,-4-17*sin(v*PI))],.55,7)
   }
 }
 // Roofed colonnades alternate with open observation bays.
 if(!exposed){
  let bays=Math.floor(length/16)
  for(let i=0;i<bays;i++){
    let t=(i+.5)/bays
    if(t<.135||t>.86||section===6&&t>.44)continue
    const c=A(t),z=A(t+.002),angle=Math.atan2(c[2]-z[2],z[0]-c[0])
    mapped(b,c,[0,angle,0],1,()=>{
      for(let s of S){
        let x=-length*.5/bays,v=s*(w-1.65)
        b.post('stone',J,x,0,v,.966,1.21,10,.73)
        b.post('wood',R,x,1.04,v,.676,10.79,12,.579)
        b.post('gold',G,x,1.13,v,.723,.617,10)
        b.box('wood',D,0,10.57,v,length/bays+1,1.4,1.2)
        for(let q of S)scroll(b,BZ,[[x,6.2,v],[x+q*1.36,9,v],[x+q*4.11,10,v]],.287,8)
      }
      roof(b,0,11.22,0,length/bays+3.3,w*2.23,3.55,length/bays+.2,BLUE,0)
    })
  }
 }else if(section===4||section===5){
  for(let v of [.23,.716]){
    let a=A(v),c=A(v+.009)
    mapped(b,a,[0,Math.atan2(c[2]-a[2],a[0]-c[0])+PI*.5,0],1,()=>{
       hall(b,0,0,0,24,'gate',1)
       for(let s of S){
        b.post('gold',G,s*7.7,0,0,.4,9.18,12)
        b.post('fire',AMBER,s*6,6.14,.3,.58,1.76,14)
       }
    })
  }
 }
 b.flush(root,'回风廊 · '+(section+1))
}
export function dais(parent,pos,r,seed,detail){
 const b=new B(seed)
 const skin=[[.13,-1.09],[.24,-.74],[.43,-.57],[.58,-.34],[.79,-.24],[.93,-.16],[.97,-.065],[1,-.044],[1,0],[.001,0]]
 turn(b,'stone',L,[0,0,0],1,skin.map(p=>p.map(x=>x*r)),80)
 for(let [k,c,s,y,d,w]of [['glaze',BLUE,.969,-.11,.07,.084],['gold',G,1,-.045,.032,.051],['gold',BZ,.779,-.25,.073,.057],['gold',G,.288,-.71,.042,.096],['fire',GL,.999,-.081,.01,.019]]){
    band(b,k,c,[0,r*y,0],1,s*r,w*r,d*r,96)
 }
 for(let i=0;i<16;i++){
   let a=i*PI/8,h=i%2?.68:1.113
   const leaf=(u,v)=>pt(a+.184*(v*2-1)*pow(sin(u*PI),.8),r*(1-.956*u+.073*sin(v*PI)*sin(PI*u)),r*(-.12-h*(1-pow(1-u,.54))))
   loft(b,'glaze',i%2?N:BLUE,leaf,25,5,{rev:false,uv:[10,4]})
   for(let t of [0,.5,1])pipe(b,'gold',t===.5?H:BZ,u=>leaf(u,t),u=>r*(.015-.01*u),25,7)
   let pole=pt(a,.931*r,0);if(detail&&i%2===0){
     b.post('stone',J,...pole,.023*r,.123*r,10,.019*r)
     let lamp=add(pole,[0,.131*r,0])
      b.post('gold',BZ,...add(lamp,[0,-.014*r,0]),.0171*r,.0078*r,12)
      b.orb('fire',tint(FIRE,.841),...lamp,.012*r,.017*r,.012*r,12,8)
      b.post('gold',G,...add(lamp,[0,.012*r,0]),.021*r,.012*r,12,.005*r)
   }
 }
 aster(b,[0,-r*1.072,0],r*.378)
 b.tube('glaze',Q,[[0,-r*.66,0],[0,-r*1.04,0],[0,-r*1.6,0]],[r*.15,r*.189,r*.002],12,true)
 for(let f of [.895,.681,.661,.581])arc(b,f===.661?GL:G,[0,.06,0],f*r,f===.661?.19:.334,1,f===.661?'fire':'gold',0,TAU,96)
 if(detail){
   for(let i=0;i<32;i++){
     const a=TAU*i/32
     if(i%8<2||i%8>6)continue
     const p=pt(a,.93*r,.04),q=pt(a+TAU/32,.93*r,.04)
     rail(b,p,q,1)
     pipe(b,'glaze',Q,u=>pt(a+u*TAU/32,.943*r,.32),.471,6,6)
     b.post('stone',J,...p,.941,2.24,8,.639)
     knot(b,H,add(p,[0,2.4,0]),.726,'gold',9)
   }
   for(let i=0;i<8;i++){
      let a=i*PI/4
      if(r>98&&i%2)mapped(b,pt(a,r*.782,0),[0,-a,0],r/100,()=>hall(b,0,0,0,21.5,'pavilion',0))
      else if(i%2)aster(b,pt(a,r*.773,.077),r*.07,6)
   }
 }
 const g=b.flush(parent,'覆莲 · 浮基');g.position.fromArray(pos);return g
}
export function array(parent,pos,r,updates,sign=1){
 const node=group(parent,'璇玑 · 悬空阵台',pos),b=new B(507)
 node.scale.setScalar(r/100)
 // The twenty-eight divisions are etched bronze sky charts. Asterisms
 // use separate metal housings, fine inlaid lines, and glass pin lights.
 const sectors=28
 const marks=[
  [[-.061,-1.28],[.042,.36]], [[-.047,1.4],[-.018,-1.3],[.046,.12],[.065,1.6]],
  [[-.058,1.4],[-.037,-1.33],[.024,-.48],[.066,2.18]],
  [[-.068,-.8],[-.021,1.6],[.037,.71],[.062,-1.41],[-.015,-1.66],[-.068,-.8]],
  [[-.054,1.31],[-.013,-1.69],[.061,.484]],
  [[-.064,-1.204],[-.024,-.39],[.012,1.421],[.057,1.707],[.061,-1.37]],
  [[-.052,-1.661],[-.053,1.236],[.028,1.683],[.059,-.672]]
 ]
 for(let i=0;i<sectors;i++){
   const a=TAU*i/sectors,u=PI/sectors-.0058
   const mirror=i%4<2?-1:1,paint=i%7===0?0x203448:i%3===0?0x18505a:0x17363e
   band(b,'glaze',paint,[0,0,0],1,95,8.68,2.46,10,a-u,a+u)
   band(b,'gold',G,[0,.07,0],1,95,9.55,2.98,1,a-u-.01,a-u+.001)
   for(let r0 of [91.3,98.7])arc(b,G,[0,1.23,0],r0,.16,1,'gold',a-u,a+u,8,5)
   const dots=marks[(i*3+Math.floor(i/7))%7].map(([v,w])=>pt(a+v,95+w*mirror,1.44))
   b.tube('gold',H,dots,.166,6)
   for(let j=0;j<dots.length;j++){
     const p=dots[j],d=j===0?.678:.371+.134*cos(j*3.21+i)
     b.post('gold',BZ,...add(p,[0,-.217,0]),d*1.31,.386,9,d*1.23)
     b.orb('fire',j===0?tint(FIRE,1.19):tint(GL,.867),...add(p,[0,.16,0]),d,.771*d,d,9,5)
   }
   let count=9
   for(let j=0;j<count;j++){
     let ang=a-PI/sectors+j*TAU/(sectors*count)
     b.tube('gold',j%3?G:H,[pt(ang,100.15,.383),pt(ang,100.9+(j%3?.0:j===0?2.62:1.237),.421)],j%3?.112:.223,5)
   }
   if(i%7===0||i%7===4){
     const center=pt(a-u,103.)
     arc(b,BZ,center,2.149,.41,1,'gold',0,TAU,20)
     knot(b,tint(FIRE,.72),center,1.09,'fire')
     b.tube('gold',BZ,[pt(a-u,99.1),pt(a-u,106.91)],.292,7)
   }
 }
 for(let r0 of [88,90.5,99.7,107])arc(b,r0===88?GL:G,[0,0,0],r0,r0===90.5?.71:r0===88?.231:.41,1,r0===88?'fire':'gold',0,TAU,192)
 let out=b.flush(node,'河图外阵')
 for(let i=0;i<8;i++){
   let a=i*PI/4
   const P=(r,t,y=0)=>pt(a+t,r,y)
   for(let j=0;j<3;j++){
     let broken=!(i&(1<<j))
     for(let s of S){
      let p=P(72+4*j,s*(broken?.044:0)),q=P(72+4*j,s*.262)
      pipe(b,'gold',j===1?BZ:H,t=>P(72+4*j,s*lerp(broken?.044:0,.262,t)),.817,13,8,true)
      if(broken)knot(b,tint(FIRE,.572),p,.631,'fire',8)
     }
   }
   pipe(b,'fire',GL,t=>P(65-36*sin(t*PI),t*PI*.75),.38,48,7)
   pipe(b,'gold',G,t=>P(65-14*sin(t*PI),t*PI*.25),.81,24,7)
   knot(b,FIRE,P(66,0),1.059,'fire')
    b.tube('gold',G,[P(64,0),P(66,0),P(84,0)],.293,6)
 }
 for(let r of [19,22,46,64,68,84])arc(b,G,[0,0,0],r,.51,1,'gold',0,TAU,120)
 const inner=b.flush(node,'八卦内枢')
 updates.push(t=>{out.rotation.y=sign*t*.061;inner.rotation.y=sign*(-.105*t+.272)})
 return node
}
export function skyport(scene,updates){
 let g=group(scene,'云渡 · 天工十二楼')
 for(let j=0;j<8;j++)span(g,j)
 for(let [i,r,s] of [[0,91,0],[1,96,.32],[2,83,0],[3,164,.76],[4,92,.25],[5,73,0],[6,107,.386],[7,74,0],[8,74,0]]){
   let a=stations[i],d=dais(g,a,r,661+i,true)
   if(i===4||i===1){
      const b=new B(1246+i*12)
      hall(b,0,0,0,r*1.07,i===1?'hall':'pavilion',1)
      b.flush(d,'听潮台')
      if(i===4){
       let ast=array(d,[0,.854*r,0],.521*r,updates)
       ast.rotation.z=.217
       let g=new B(531)
       for(let r0 of [.221,.287,.321])arc(g,H,[0,.854*r,0],r0*r,1.11,2,'gold',0,TAU,80)
       knot(g,Q,[0,.854*r,0],r*.162,'glaze',32)
       g.flush(d,'刻漏星官')
      }
   }else if(s)spindle(d,0,.02,0,s,i%2?1:-1,1246+i*12)
   else{let b=new B(7477+i);hall(b,0,0,0,r*1.34,i===5?'pavilion':'gate',1);b.flush(d,'驿楼')}
   if(i===3||i===6||i===2)array(g,add(a,[0,-r*.36,0]),r*1.53,updates,i===6?-1:1)
 }
 for(let [x,y,z,r,m] of [[2044,1659,-3134,104,.44],[2146,1803,-3291,75,.326],[1968,1556,-2720,66,.33],[1162,1817,-3890,169,.72],[-1765,1811,-3987,144,.62],[-1485,1687,-3701,78,.32],[-1826,1642,-3193,102,.41]]){
   let d=dais(g,[x,y,z],r,x,false)
   if(x===2044||x===-1485||x===1968||x===-1826){
    const b=new B(x*x+5)
    hall(b,0,0,0,1.39*r,x===-1485?'tower':'hall',1)
    if(x>0)for(let s of S)hall(b,.51*s*r,0,.487*r,.35*r,'pavilion',0)
    b.flush(d,'含光 · 天市垣')
  }else spindle(d,0,0,0,m,x<0?1:-1,x)
 }
 channel(g);return g
}
