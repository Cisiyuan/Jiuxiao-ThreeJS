// Survey of the approach paths. Elevations are absolute metres except for
// the per-monastery drop in the itinerary. The terrain and the stone mason
// query the same centrelines; stairs are constructed in world space.
const {sin,cos,abs,min,max,ceil,hypot,floor}=Math
const planned=new Map(),plots=[]
// offsets along X, along Z and down from the surveyed shrine foundation.
const plans={
 567:[[-44,75,23],[43,101,66],[-8,122,90],[38,149,113],[17,174,127]],
 750:[[-51,93,31],[47,119,77],[-48,143,123],[-77,155,136],[-78,204,156]],
 864:[[80,141,41],[9,165,77],[69,188,109],[35,215,125]],
 710:[[-50,80,23],[-21,105,42],[-85,111,72],[-63,138,90]],
 205:[[-13,73,0],[-1,107,12],[-26,126,20],[-23,150,28]],
 265:[[33,54,18],[-19,75,42],[31,100,67],[-9,125,91],[12,162,109]],
 '-264':[[-37,77,22],[46,106,61],[-19,132,92],[24,149,114],[13,172,126]],
 '-842':[[60,122,31],[-13,154,66],[48,169,93],[18,204,110]],
 '-606':[[91,147,44],[26,164,75],[70,198,98]],
 '-952':[[25,63,15],[-34,90,37],[16,117,59]],
 '-1256':[[32,89,17],[-29,108,46],[13,143,68]]
}
function cells(x,z){return floor(x/48)*512+floor(z/48)}
function register(u,v,W){
 const dx=v[0]-u[0],dz=v[2]-u[2],dy=v[1]-u[1],l2=dx*dx+dz*dz
 const range=W+18
 for(let i=floor((min(u[0],v[0])-range)/48);i<=floor((max(u[0],v[0])+range)/48);i++)
 for(let j=floor((min(u[2],v[2])-range)/48);j<=floor((max(u[2],v[2])+range)/48);j++){
   let key=i*512+j,arr=planned.get(key)
   if(!arr)planned.set(key,arr=[])
   arr.push({u,dx,dy,dz,l2,W})
 }
}
export function layRoads(shrines){
 plots.length=0;planned.clear()
 for(let [x,y,z,w,style] of shrines){
   let path=plans[x]
   if(y<18||!path)continue
   let tower=style==='tower',landing=z+(tower?.6062:.5024)*w,W=min(8.69,max(5.2,w*.061))
   let steps=[[x,y,landing],[x,y,landing+5.5],...path.map(([a,d,drop])=>[x+a,y-drop,z+d])]
   for(let j=1;j<steps.length;j++)register(steps[j-1],steps[j],W*.5+1.85)
   // An open apron with transverse side galleries is cut below the original
   // platform, not placed on top of the uncut bump.
   let win=w*(tower?.526:.578)
   register([x-win,y,landing+1.5],[x+win,y,landing+1.5],min(14.8,w*.103))
   plots.push({x,y,z,w,landing,W,win,steps,tower})
 }
 // The eastern span terminates in a masonry abutment, not the former grassy
 // saddle. Its passage continues downhill into the terrace of the bell tower.
 const beacon=shrines.find(s=>s[0]===205),arch=shrines.find(s=>s[0]===47&&s[2]===-1350)
 if(arch&&beacon){
   const H=arch[1]+arch[3]*.06
   const steps=[[77.56,H,-1350],[91.57,403.86,-1350],[102,395.92,-1328],
       [71.3,380.6,-1308],[117,359.8,-1294],[76,339.6,-1270],
       [122.8,317.82,-1251],[155,301.6,-1282],[167,beacon[1]+4.8,-1318],[192,beacon[1],-1347]]
   for(let j=1;j<steps.length;j++)register(steps[j-1],steps[j],7.43)
   plots.push({x:47,y:H,z:-1350,w:72,steps,W:10.38,bridge:true})
 }
}
export function surveyHeight(x,z,old,avoid=false){
 // Expose the last arch and leave a solid cut under its projecting wall.
 // A second slope links the terrace to the forest on the outer bank.
 if(plots.length&&x>-134&&x<205&&z>-1510&&z< -1140){
    const face=Math.hypot(max(0,abs(x-5)-61)*1.23,max(0,abs(z+1350)-52))
    if(face<82){
      if(avoid&&face<12)return true
      let u=max(0,min(1,1-face/82));u=u*u*(3-2*u)
      const grade=max(0,min(1,(x+84)/154))
      const exposed=max(0,min(1,(x+91)/21))*max(0,min(1,(27-x)/32))
      const wall=280+99*grade+4*sin(z*.117+x*.039)+3*cos(x*.183+z*.109)-exposed*(35+9.1*cos(x*.071))
      old=min(old,old+u*(wall-old))
    }
 }
 const records=planned.get(cells(x,z))
 if(!records)return avoid?false:old
 let dmin=33,level=old
 for(let e of records){
   let a=x-e.u[0],b=z-e.u[2]
   let t=max(0,min(1,(a*e.dx+b*e.dz)/e.l2))
   let d=hypot(a-t*e.dx,b-t*e.dz)-e.W
   if(avoid&&d<4.71)return true
   if(d>=dmin)continue
   dmin=d
   level=e.u[1]+t*e.dy
 }
 if(avoid)return false
 if(dmin>15.4)return old
 const u=max(0,min(1,dmin/15.4)),cut=u*u*(3-2*u)
 // Preserve the original rock below the stairs, so the face of the battered
 // retaining wall, its buttresses and the lower stonework remain exposed.
 const bed=min(level-1.12,max(level-21.1,old-2.8))
 return bed+(old-bed)*cut
}
export function works(b,ground,gate){
 const ash=0xaa9e89,cap=0xb5ad98,sand=0x958775,brick=0x615e53,post=0x854427
 const tones=[0x8b8370,0x857c6a,0x938b78,0x9b9786,0x8e8b7b,0x706d5f]
 const pair=[-1,1]
 const stone=()=>tones[floor(b.rnd()*tones.length)]
 for(let {x,y,z,w,landing,W,win,steps,tower,bridge} of plots){
   if(bridge)gateFoot(b,ground,y)
   else{
   const Z=landing+1.47,V=min(12.3,.1*w)
   const n=ceil(2*win/7.718)
   for(let j=0;j<n;j++){
     let u=x+(j+.5-n*.5)*win*2/n,L=win*2/n+.034
     let base=min(y-4.7,ground(u,Z-V)-1.836,ground(u,Z+V)-2.5,ground(u-L*.52,Z+V)-2.414)
     const h=y-base
     b.box('stone',stone(),u,y-h*.5-.065,Z,L,h,2*V,.43,.93,L+.125,2*V+h*.228)
     b.box('stone',stone(),u,y-.285,Z+V, L+.093,.734,.982)
     b.box('stone',stone(),u,y-.137,Z,L,.26,2*V)
     if(abs(u-x)>W*.74+L*.46){
       b.tube('stone',ash,[[u-L*.5,y+.36,Z+V-.38],[u+L*.5,y+.36,Z+V-.38]],.188,6,true)
       b.tube('stone',cap,[[u-L*.5,y+.998,Z+V-.38],[u+L*.5,y+.998,Z+V-.38]],.126,6,true)
       for(let r of [-.5,0,.5])b.post('stone',ash,u+L*r,y,Z+V-.38,.179,1.211,7,.146)
     }
     if(j%3===0){
       b.box('stone',brick,u,y-h*.515,Z+V+.56,1.8,h*.926,1.62,.57,.941,3.2,3.4)
       b.box('stone',cap,u,y-.974,Z+V+.57,2.53,.411,2.256)
     }
   }
   // Traditional gate screen on alternating ridges, the first flight starts
   // inside the passage. Outside galleries have steps between their piers.
   if((x===750||x===-264||x===864||x===205||x===-842||x===-606))gate(x,y,Z+3.4,min(25,W*2.78))
   }
   for(let j=1;j<steps.length;j++){
     let a=steps[j-1],c=steps[j]
     const dx=c[0]-a[0],dz=c[2]-a[2],l=hypot(dx,dz),drop=a[1]-c[1]
     const U=dx/l,V=dz/l
     let w=W*(1-.048*j),q=max(3,ceil(drop/.182))
     const P=(s,t,offset=0)=>[a[0]-s*V+dx*t,a[1]-drop*t+offset,a[2]+s*U+dz*t]
     // The local +s is the left-hand edge of the walk, t the downhill tangent.
     for(let k=0;k<q;k++){
       let u=k/q,v=(k+1)/q
       let A=P(-w*.5,u),B=P(w*.5,u),C=P(w*.5,v,drop/q),D=P(-w*.5,v,drop/q)
       b.quad('stone',stone(),A,B,C,D,[.69,.73,1,1])
       b.quad('stone',brick,P(w*.5,v,-.08),P(-w*.5,v,-.08),D,C)
     }
     let div=max(2,ceil(l/3.12))
     for(let sign of pair){
       const s=sign*(w*.5-.106)
       b.tube('stone',sand,[P(s,0,.158),P(s,1,.158)],.259,6,true)
       b.tube('stone',ash,[P(s,0,1.014),P(s,1,1.014)],.118,6,true)
       b.tube('stone',brick,[P(s,0,.581),P(s,1,.581)],.073,6,true)
       for(let k=0;k<=div;k++){
         const t=k/div,A=P(s,t),B=P(s,min(1,t+1/div))
         b.post('stone',ash,...A,.165,1.165,6,.124)
         if(k===div)continue
         const h0=max(2,A[1]-ground(A[0],A[2])+3.8),h1=max(2,B[1]-ground(B[0],B[2])+3.8)
         const C=P(s+sign*h0*.121,t,-h0),D=P(s+sign*h1*.121,t+1/div,-h1)
         const g=stone()
         if(sign===1)b.quad('stone',g,A,C,D,B,[.81,.38,.38,.94])
         else b.quad('stone',g,B,D,C,A,[.91,.39,.38,.77])
         if(k%7===1&&j>1){
           b.post('wood',post,...P(s,t,1.092),.142,2.371,8,.093)
           b.orb('wood',0x904426,...P(s,t,3.07),.34,.531,.342,8,5)
           b.post('tile',0x444947,...P(s,t,3.53),.54,.392,8,.072)
         }
       }
     }
     let h=max(3,c[1]-ground(c[0],c[2])+3.7)
     b.post('stone',stone(),c[0],c[1]-h-.108,c[2],w*.899+.073*h,h,12,w*.752)
     b.post('stone',sand,c[0],c[1]-.136,c[2],w*.773,.147,12)
   }
 }
}
// The gate retains its survey point and its original 72 m width. Buttresses,
// coping and the return wall bear on the revised terrain on all four sides.
function gateFoot(b,ground,level){
 const ash=0xaca08b,dark=0x665d4c,brick=[0x837665,0x807566,0x988b75,0x958575,0xa69881,0x9a8d75,0xa79983,0x776f62]
 const X=47,Z=-1350,U=28.37,D=39.13,pair=[-1,1]
 b.box('stone',ash,X,level-.531,Z,56.9,1.043,78.51)
 const random=b.rnd,clr=()=>brick[floor(random()*brick.length)]
 b.box('stone',dark,X,level-22.82,Z,52.53,43.7,74.8,.49,.8,61.72,81.33)
 for(let s of pair)for(let side of [true,false]){
    const L=side?U:D,n=side?9:12,span=2*L/n
    const p=(u,v)=>side?[X+u,Z+s*(D+v)]:[X+s*(U+v),Z+u]
    function block(id,u,v,Y,w,h,d,flare=.0){
       const [x,z]=p(u,v)
       b.box('stone',id,x,Y,z,side?w:d,h,side?d:w,.53,.91,(side?w:d)+flare,(side?d:w)+flare)
    }
    for(let i=0;i<n;i++){
      let u=span*(i+.5-.5*n),[x,z]=p(u,1),[x0,z0]=p(u-span*.5,3.7),[x1,z1]=p(u+span*.5,3.7)
      let foot=min(ground(x,z),ground(x0,z0),ground(x1,z1))-5,drop=max(8,level-foot)
      // Alternate projecting stones tie the facing back into the fill.
      const count=max(4,ceil(drop/2.13))
      for(let k=0;k<count;k++){
        let Y=level-drop*(k+.5)/count,h=drop/count+.013
        const offset=.521+(k/count)*drop*.061
        const seam=span*(.33+.36*random())
        for(let j of [0,1]){
          let w=j?span-seam:seam
          block(clr(),u+(j?.5*seam:-.5*(span-seam)),offset-2.02+.062*random(),Y,w+.012,h,5.08+.144*random(),.016)
        }
      }
      block(ash,u,.351,level-.76,span+.02,1.528,3.55)
      block(0xb3a58a,u,.411,level-1.01,span+.03,.16,4.03)
      if(i===0||i===n-1||((i+1)%3===0&&(side||abs(u)>11))){
        const r=drop*.098
        block(clr(),u,1.17,level-.53*drop,2.892,drop-.41,3.486,r)
        for(let k=0;k<3;k++)block(k===1?dark:ash,u,1.096,level-1.88-k*.382,4.3-.37*k,.398,4.996-.481*k)
      }
      const edge=span*.5
      if(side||abs(u)>10.44){
        for(let k=0;k<3;k++){
           const [a,c]=p(u+span*(k/3-.5),.36)
           b.post('stone',0x918570,a,level,c,.189,1.336,9,.147)
        }
        block(0xad9f84,u,.36,level+.311,span+.018,.327,.432)
        block(ash,u,.36,level+1.048,span+.018,.234,.272)
      }
    }
 }
 // On the city side the parapets fan out over a short foundation. A gentle
 // climb follows the actual arched crown at the first tread.
 {
    const s=-1,left=13.86,right=16.25,stairW=15.39
    const belt=x=>435.2-30.24*((x+322.78187635)/362)**2+.115
    const y0=belt(left),y1=level
    const n=max(3,ceil(abs(y1-y0)/.184)),l=(right-left)/n
    for(let j=0;j<n;j++){
       let u=(j+.5)/n,x=left+(right-left)*u,Y=y0+(y1-y0)*(j+1)/n
       const low=belt(x)-1.031
       b.box('stone',clr(),x,(Y+low)*.5,Z,l+.014,Y-low,stairW)
    }
    for(let r of pair){
      const z=Z+r*(stairW*.5-.13)
      b.tube('stone',ash,[[left,y0+.176,z],[right,y1+.176,z]],.263,7,true)
      b.tube('stone',ash,[[left,y0+1.06,z],[right,y1+1.06,z]],.123,8,true)
      for(let k=0;k<=6;k++){
        b.post('stone',0xa29281,left+(right-left)*k/6,y0+(y1-y0)*k/6,z,.182,1.29,8,.151)
      }
    }
 }
}
