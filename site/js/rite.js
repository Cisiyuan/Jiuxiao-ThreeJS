// Three ceremonial structures visible from the river and the pilgrim path.
// A builder emits indexed, world-scale volumes. All details are in metres.
import * as T from 'three'
const {cos,sin,abs,max,min,PI,pow,sqrt}=Math,TAU=2*PI,S=[-1,1]
const bronze=0x916443,ormolu=0xe7b855,aged=0xb78042,gilt=0xf2c770,clay=0x7f3524,wax=0x963724,
 ink=0x43372a,ochre=0x916645,jade=0x30605b,verd=0x4c8276,slate=0x314b51,bone=0xdcd0ae,ice=0xc2d3bc,flame=0xf6bf68
const tint=(c,a)=>new T.Color(c).multiplyScalar(a).toArray()
const add=(p,q,t=1)=>[p[0]+t*q[0],p[1]+t*q[1],p[2]+t*q[2]]
const mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k]
const blend=(p,q,t)=>p.map((v,i)=>v*(1-t)+q[i]*t)
const axis=[0,1,0]
const lin=(n,f)=>Array.from({length:n+1},(_,k)=>f(k/n,k))
function line(b,k,c,f,w,n=24,sides=8,cap=false,tear=0){
 const path=lin(n,f)
 b.tube(k,c,path,typeof w==='function'?lin(n,(v,j)=>max(.001,w(v,j))):w,sides,cap,null,tear)
}
function scroll(b,c,arr,t=1,m='gold',n=26,s=9){
 const pts=arr.map(p=>new T.Vector3(...p))
 const curve=new T.CatmullRomCurve3(pts,false,'centripetal')
 line(b,m,c,u=>curve.getPoint(u).toArray(),t,n,s,true,.017)
}
function curl(b,p,r,angle,q,gain=1,c=aged){
 const pt=t=>{
   const u=angle+q*t*TAU*1.113,R=r*(1-.889*t)
   return add(p,[cos(u)*R,sin(u)*R,sin(PI*t)*r*.261])
 }
 line(b,'gold',c,pt,t=>r*(.133+.051*t)*gain,27,7,true)
 b.orb('gold',gilt,...pt(1),r*.231*gain,r*.231*gain,r*.19*gain,8,5)
}
function bead(b,k,c,p,r,s=1){
 b.orb(k,c,...p,r,s*r,r,13,8)
}
// Convex section with a central ridge and torn, gilded edges. The broad sweep
// forms the silhouette. The relief ribbon and barb ridges are visible closer in.
function plume(b,root,tip,dir,bend,width,face,pigment,detail=1){
 const [dx,dy,dz]=tip.map((v,i)=>v-root[i]),h=Math.hypot(dx,dy)
 const right=[-dy/h,dx/h,0]
 const edge=(u,f=0,z=0)=>{
  const wave=sin(PI*u),flute=.177*sin(TAU*u)*wave
  const w=width*(.227*(1-u)+.974*pow(max(0,wave),.504))*(1.-.242*u+.112*pow(u,5))
  return add(add(add(blend(root,tip,u),right,dir*(bend*(wave+flute)+w*f)),[0,0,1],face*width*(wave*.429+.144*sin(TAU*u)+z)),[0.,1.,0.],width*.184*wave)
 }
 // Closed perimeter. Reverse winding on the other half of the gable.
 const n=detail>1?32:18,m=detail>1?10:6
 function vertex(u,v){
   return edge(u,cos(TAU*v),.214*sin(TAU*v)*(.06+.94*sin(PI*u))+.039*pow(abs(sin(TAU*v)),7))
 }
 const st=b.get('glaze')
 for(let i=0;i<=n;i++){
  const v=i/n
  for(let j=0;j<=m;j++){
    const u=j/m,A=vertex(v,u),B=vertex(min(1,v+.001),u),C=vertex(max(0,v-.001),u)
    const a=new T.Vector3().subVectors(new T.Vector3(...B),new T.Vector3(...C))
    const norm=new T.Vector3(...vertex(min(v,.999),u+.0004)).sub(new T.Vector3(...vertex(min(v,.999),u-.0004))).cross(a).normalize()
    if(dir*face<0)norm.multiplyScalar(-1)
    const k=st.v(A,norm.toArray(),pigment,u*1.92,v*5,.774+.228*cos(TAU*u*2.))
    if(i&&j){
      if(dir*face>0)st.pair(k-m-2,k-m-1,k,k-1)
      else st.pair(k-m-2,k-1,k,k-m-1)
    }
  }
 }
 for(const v of [-1,1])line(b,'gold',v>0?gilt:aged,t=>edge(t,v),t=>width*(.158-.139*t),n,7)
 line(b,'gold',ormolu,t=>edge(t,0,.298*(.21+sin(t*PI))),t=>width*(.128-.115*t),n,7)
 if(detail>0)for(let k=0;k<9;k++)for(let s of S){
   let v=.069+k*.086
   line(b,'gold',k%3===0?gilt:bronze,t=>edge(v+.137*t,.887*s*t,.228*(1-.805*t*t)*sin((v+.137*t)*PI)+.054),width*.027,5,5)
 }
}
// Hollow cloud scrolls rising from the ridge. Profiles are asymmetric in
// depth, with additional trailing vanes behind the primary contour.
function wings(b,p,L,sign,side,scale=1,detail=1){
 const at=(x,y,z=0)=>add(p,[L*sign*x,L*y,L*side*z])
 const n=detail>1?7:5
 for(let k=0;k<n;k++){
   const v=k/(n-1),a=.352+.249*v
   const A=at(.058+.198*v,.04*v,.036*v)
   const B=at(1-.578*v**1.211,(.142+.408*v+.032*cos(PI*v)+.022*sin(5.56*k))*scale,.033+.115*v)
   plume(b,A,B,-sign,L*(.13-.043*v),L*(.067+.019*(1-v)),side,k%3===2?verd:k%3===0?0x2d4a4b:0x3b7168,detail)
 }
 const a=t=>at(.886*t,.057*sin(PI*t)+.117*pow(t,5),.078*sin(PI*t))
 line(b,'gold',aged,a,t=>L*(.045-.037*t),26,10)
 for(let k=0;k<3;k++){
    let u=.239+.181*k,r=L*(.071-.0137*k)
    curl(b,at(u,.105+.072*k,.083+.017*k),r,PI*.32,sign,.897,k===0?ormolu:bronze)
 }
}
// A segmented bi with a hollow bore and two relieved rims. The short joints
// between jade sections are capped with cast bronze, not emissive decals.
function disc(b,center,R,inner,N,spin=0,kind=0){
 const P=(u,r,z=0)=>add(center,[sin(u+spin)*R*r,cos(u+spin)*R*r,z*R])
 const B=kind?.067:.092
 for(let i=0;i<N;i++){
   const a=TAU*i/N,da=TAU/N
   const layer=kind?[0x3c7264,0x518077,0x366656]:[0xa8c6ae,0x84ac9c,0xb0c7af,0x76a899]
   const body=layer[i%layer.length]
   for(let k=0;k<5;k++){
     let u=a+da*(.017+k*.193),v=a+da*(.017+(k+1)*.193)
     for(let s of S){
       const pts=[P(u,inner,B*s),P(v,inner,B*s),P(v,1,B*s),P(u,1,B*s)]
       if(s<0)pts.reverse()
       b.quad('glaze',body,...pts)
     }
     for(let j of [inner,1]){
       const f=[P(u,j,-B),P(v,j,-B),P(v,j,B),P(u,j,B)]
       if(j===1)f.reverse()
       b.quad('gold',bronze,...f)
     }
   }
   for(let s of S){
     line(b,'gold',i%3===0?gilt:aged,t=>P(a,inner+(1-inner)*t,s*B),R*.022,3,7)
     const p=P(a+da*.5,.5+.5*inner,B*s)
     bead(b,'gold',i%2===0?ormolu:aged,p,.0362*R)
     if(R>5)for(let g of S){
       const lo=a+da*.5
       line(b,'gold',g>0?bronze:ormolu,t=>P(lo+g*da*t*.32,.5+.5*inner+.253*(1-inner)*sin(6.283*t),s*B*1.033),R*.0086,12,5)
     }
   }
 }
 for(let radius of [inner,1])for(let q of S)line(b,'gold',q>0?ormolu:bronze,t=>P(t*TAU,radius,B*q),R*.029,96,8)
}
function links(b,from,to,r,sag=0,steps=12){
 const point=t=>add(blend(from,to,t),axis,-4*t*(1.-t)*sag)
 const w=Math.hypot(...from.map((x,k)=>x-to[k]))/steps
 for(let j=0;j<steps;j++){
    let c=(j+.5)/steps,A=point(c)
    const d=new T.Vector3(...point(c+.001)).sub(new T.Vector3(...point(c-.001))).normalize()
    const right=new T.Vector3(0,0,1).cross(d).normalize()
    const v=j%2?d.clone().cross(right):right
    line(b,'gold',j%3===1?bronze:aged,t=>add(add(A,d.toArray(),w*.602*cos(TAU*t)),v.toArray(),.214*w*sin(TAU*t)),r,12,5)
 }
}
// A bell is cast around a hollow core. Its flared, scalloped lip, shoulder
// mouldings, bosses and yoke are all built on a common 3D sectional profile.
function bell(b,p,r,detail=false){
 const profile=[[.096,1.364],[.416,1.306],[.579,1.192],[.626,1.06],[.673,.951],[.691,.756],[.703,.518],[.732,.107],[.763,-.381],[.819,-.724],[.881,-.958],[.963,-1.081],[1.,-1.128],[1.002,-1.214],[.902,-1.231],[.86,-1.179],[.771,-.956],[.711,-.661],[.63,-.029],[.591,.968],[.375,1.157],[.043,1.222]]
 const pt=(a,rad,y)=>{
   const h=1.+(detail?.009:.004)*sin(14*a)
   return add(p,[cos(a)*rad*h,y-.11*Math.max(0,-y-.53)*cos(6*a),sin(a)*rad*h],r)
 }
 const cols=detail?88:32
 // The profile is traversed from crown to lip.
 for(let j=1;j<profile.length;j++)for(let i=0;i<cols;i++){
   const a=TAU*i/cols,c=TAU*(i+1)/cols,l=profile[j-1],h=profile[j]
   const color=j>=15?0x4d4336:[3,4,11,13,14].includes(j)?0xa27943:0x44716a
   b.quad('gold',tint(color,.965+.052*cos(a*7+j*.074)),pt(a,...l),pt(c,...l),pt(c,...h),pt(a,...h))
 }
 b.post('gold',0x4f402e,p[0],p[1]-1.409*r,p[2],.051*r,2.671*r,10)
 bead(b,'gold',gilt,add(p,axis,-1.364*r),.139*r,1.31)
 line(b,'gold',ormolu,t=>add(p,[.281*cos(TAU*t),1.481+.318*sin(TAU*t),0],r),.074*r,31,8)
 for(const [rad,l] of [[.668,1.024],[.709,.763],[.762,-.273],[.801,-.584],[.887,-.987],[1.,-1.16]]){
   line(b,'gold',l<-.75?ormolu:aged,t=>pt(TAU*t,rad,l),r*.0297,cols,7)
 }
 const n=detail?16:8
 for(let i=0;i<n;i++){
   const a=TAU*i/n
   line(b,'gold',aged,t=>pt(a,.684+.074*t,.739-.974*t),r*.0217,4,6)
   if(detail)for(let k=0;k<4;k++){
     if(i%4!==2)bead(b,'gold',ormolu,pt(a+PI/n,.686+.016*k,.587-.216*k),r*.064,.96)
     else {
       let y=.641-.231*k
       line(b,'gold',ormolu,t=>pt(a+PI/n+.066*sin(6.*t+k),.692+.016*k,y-.134*t),r*.019,7,6)
       line(b,'gold',gilt,t=>pt(a+.101+.179*t,.693+.016*k,y-.079-.033*t),r*.012,4,5)
     }
   }
   line(b,'gold',ormolu,t=>pt(a+t*TAU/n,.806+.083*sin(PI*t),-.663-.297*sin(PI*t)),r*.023,14,5)
   bead(b,'gold',gilt,pt(a+PI/n,.803,-.431),r*.061)
 }
}
function wick(b,p,L,sign=1){
 const base=add(p,[.021*L,0,.009*L])
 const profile=(u,a=0)=>[base[0]+u*L*sign*(.15+.1*sin(6.3*u+sign*1.7))+a,
   base[1]-L*(.967*u-.011*sin(u*7)),
   base[2]+.169*L*u+.018*sin(6.7*u)*L+sin(a)*.46]
 line(b,'gold',bronze,u=>profile(u*.168),.008*L,6,6)
 for(let j=0;j<3;j++)bead(b,'gold',j===1?ormolu:bronze,profile(.094+.037*j),.024*L)
 for(let q of S){
   line(b,'wood',q===1?0x952817:0x643226,u=>profile(.168+.819*u,q*L*.018*u*(1+.333*sin(u*7))),u=>L*(.021-.018*u),19,8,true,.051)
 }
}
// Shaped ceremonial gate at the second river crossing. The support pairs
// are directly over the original pier centres and leave the roadway open.
function waterGate(scene,Builder,roof){
 const b=new Builder(1219392),C=-33.2,Z=-143,base=14.4
 const pier=x=>base-2.9764*(x/83)**2
 for(let q of S){
  const x=C+16.6*q,y=pier(x)
  for(let s of S){
    const z=Z+s*3.11
    b.box('stone',0x9f9683,x,y+.551,z,2.61,1.277,2.56,.77,1.,3.05,2.761)
    b.post('stone',bone,x,y+1.066,z,1.162,1.396,16,.901)
    b.post('wood',clay,x,y+2.378,z,.822,15.29,22,.598)
    for(let [u,rad,h] of [[2.59,.966,.557],[3.34,.844,.234],[11.969,.755,.565],[14.12,.922,.741],[14.977,1.29,.762]]){
       b.post('gold',u<3?aged:ormolu,x,y+u,z,rad,h,18)
       b.post('glaze',jade,x,y+u+h,z,rad*.981,.146,22)
    }
    for(let L of S)scroll(b,aged,[[x,y+10.72,z],[x+L*.475,y+12.45,z],[x+L*2.387,y+14.519,z],[x+L*4.04,base+15.91,z]],.208,'wood',17)
    line(b,'gold',aged,t=>[x+.819*cos(4.71*t+.45),y+3.59+t*8.21,z+.819*sin(4.71*t+.45)],t=>.046+.087*sin(t*PI),34,7)
  }
  b.box('wood',wax,x,base+15.89,Z,3.1,1.149,9.48)
  b.box('wood',0x854331,x,base+17.51,Z,7.79,1.013,7.611)
  roof(b,x,base+17.9,Z,11.347,11.339,3.91,2.684,0x3a6364,1)
  b.post('gold',ormolu,x,base+21.667,Z,.28,3.84,16,.061)
  for(let i=0;i<3;i++)bead(b,'gold',gilt,[x,base+21.86+i*.761,Z],.659-i*.144)
  wings(b,[x+q*1.577,base+18.3,Z+4.641],8.69,q,1,1.118,1)
  for(const a of S){
    const lip=[x+q*4.8,base+18.2,Z+a*4.98]
    line(b,'gold',bronze,t=>add(lip,axis,-t*1.75),.063,6,7)
    bell(b,add(lip,axis,-2.384),.503)
    wick(b,add(lip,axis,-3.011),2.817,q)
  }
 }
 for(let s of S){
   const z=Z+s*3.08
   b.box('wood',wax,C,base+15.407,z,41.931,1.466,1.19)
   b.box('glaze',jade,C,base+14.516,z,35.16,.52,1.34)
   b.box('gold',ormolu,C,base+14.206,z,36.5,.103,1.449)
   for(let k=0;k<21;k++){
     let x=C+(k-10)*1.52
     b.box('wood',0xab7343,x,base+15.348,z+s*.664,.12,1.238,.128)
     b.orb('gold',ormolu,x+.71,base+15.377,z+s*.649,.285,.307,.201,9,6)
     b.box('wood',clay,x,base+16.296,z+s*.526,.43,.515,1.714)
   }
 }
 roof(b,C,base+16.318,Z,32.6,10.621,4.484,14.313,0x284d54,1)
 for(let q of S){
   wings(b,[C+q*2.1,base+20.177,Z+1.28],12.55,q,1,1.14,1)
   scroll(b,ormolu,[[C+q*8.,base+14.4,Z+3.451],[C+q*6.927,base+12.42,Z+3.42],[C+q*4.162,base+11.284,Z+3.311],[C+q*3.072,base+10.041,Z+3.13]],.145)
   for(let k=0;k<3;k++){
     let h=1.327+k*.723,x=C+q*(13.936-k*1.87),z=Z+3.143
     b.post('wood',ink,x,base+14.179-h,z,.031,h,6)
     bead(b,'fire',0xe58d3c,[x,base+13.371-h,z],.54,1.429)
     for(let n of S)b.post('gold',bronze,x,base+13.241-h+n*.662,z,.381,.182,9)
     wick(b,[x,base+12.571-h,z],1.72,q)
   }
 }
 // The wind-carved jade pendant clears the highest rail by several metres.
 const p=[C,base+10.811,Z+3.192]
 disc(b,p,3.051,.621,12,.027)
 bead(b,'gold',ormolu,p,.622)
 b.post('gold',gilt,C,base+8.692,p[2],.078,4.308,10)
 links(b,add(p,axis,3.03),[C,base+14.313,p[2]],.042,0,2)
 wick(b,add(p,axis,-3.056),2.321,1)
 b.flush(scene,'水市 · 青璧渡')
}

// Weathered cast chi. The body sits on a ridge, the long snout and
// whiskers project out over the drop. No orientation depends on the eye.
function chi(b,p,s,h,face=1){
 const P=(u,v,a=0)=>add(p,[s*u,v,a*face],h)
 const flat=(k,c,a,r,y,z)=>b.orb(k,c,...P(...a),r*h,y*h,z*h,14,9)
 scroll(b,aged,[P(-1.067,0),P(-.52,.313),P(-.212,1.102),P(.43,1.136)],t=>h*(.39+.367*sin(t*PI)),'gold',21,14)
 for(let n of S){
   scroll(b,gilt,[P(.073,1.31,.213*n),P(-.16,1.69,.527*n),P(-.523,1.878,.687*n),P(-.524,2.114,.824*n),P(-.989,2.564,.917*n)],t=>h*(.13-.113*t),'gold',16,9)
   scroll(b,ormolu,[P(-.34,1.78,.62*n),P(-.218,2.198,.738*n),P(-.352,2.337,.785*n)],t=>h*(.071-.069*t),'gold',13,8)
   for(let j=0;j<6;j++){
     const a=j*.157
     scroll(b,j%2===0?ormolu:bronze,[P(.462-.42*a,1.337-.11*j,.324*n),P(-.192-.46*a,1.361-.122*j,.786*n),P(-1.129-.77*a,1.358-.178*j,.724*n),P(-1.669-a,1.853-.218*j,.996*n)],t=>h*(.147-.138*t),'gold',13,7)
   }
   flat('gold',ink,[.336,1.297,n*.382],.189,.131,.087)
   flat('glaze',ice,[.372,1.311,n*.438],.089,.083,.047)
   scroll(b,gilt,[P(.612,1.318,.297*n),P(.301,1.467,.451*n),P(-.11,1.493,.618*n),P(-.542,1.646,.917*n)],h*.076,'gold',13)
   scroll(b,aged,[P(1.078,.94,.267*n),P(1.662,.746,.546*n),P(2.472,1.212,.883*n),P(2.874,1.037,1.171*n)],t=>h*(.041-.037*t),'gold',18,6)
 }
 flat('gold',aged,[.139,1.163],.564,.428,.442)
 flat('gold',ink,[.724,.832],.668,.204,.328)
 flat('gold',ormolu,[.859,1.066],.688,.18,.35)
 flat('gold',gilt,[1.32,1.139],.227,.148,.402)
 flat('gold',aged,[.823,.662],.688,.146,.317)
 for(let n of S)for(let j=0;j<5;j++){
   const H=.099+.083*(j===4)
   line(b,'glaze',bone,t=>P(.677+.163*j,.961-t*H,n*.307),t=>h*(.039-.037*t),4,6)
 }
 for(let j=0;j<5;j++){
   const a=j*.195-.397
   scroll(b,ormolu,[P(.674,.656,a),P(.962,.266,a),P(.751,.021,a),P(.953,-.319-.069*j,a)],t=>h*(.072-.066*t),'gold',13,6)
 }
}
function cloudSpan(scene,Builder,riverX,roof,rail){
 const b=new Builder(714475),C=riverX,Z=-1350
 const point=(x,y,z)=>[C+x,y,Z+z]
 const spring=435.2-108*(.22+.766*1.39)-1.75*6.85
 const under=x=>spring+108*(.22+.766*1.39)*sqrt(max(0,1-(x/91.87)**2))
 const pitch=x=>435.2-30.24*(x/362)**2
 const p=point(0,367.17,4.9)
 // Carved keystone socket and curved load spreaders are built into the intrados.
 b.box('stone',0xada089,C,under(0)-.514,Z+2.4,16.124,4.378,13.61,.711,1.,13.844,11.17)
 b.post('gold',bronze,C,under(0)-4.609,Z+4.9,4.96,4.197,22,6.3)
 b.post('gold',ormolu,C,under(0)-4.71,Z+4.9,5.27,.741,24)
 line(b,'gold',aged,t=>point(3.196*cos(TAU*t),under(0)-6.316+3.218*sin(TAU*t),4.9),.829,34,10)
 links(b,point(0,under(0)-8.69,4.9),add(p,axis,22.642),.591,0,7)
 bell(b,p,12.917,true)
 // Flanking chains are tied into sockets at the invert. Each separate chain
 // follows a catenary approximation and carries a pendant at the low point.
 for(let s of S){
   const A=point(47.67*s,under(47.67)+.6,5.29),B=point(8.56*s,374.96,5.033)
   b.box('stone',0x8b816e,...A,7.819,6.71,8.178)
   links(b,A,B,.336,11.96,26)
   const p1=add(blend(A,B,.5),axis,-11.96)
   links(b,p1,add(p1,axis,-10.58),.193,0,8)
   bell(b,add(p1,axis,-13.537),1.968)
   wick(b,add(p1,axis,-16.211),21.44,s)
   // Shoulders at the crown of the arch.
   const first=point(s*2.13,426.07,11.991)
   chi(b,first,-s,2.984,1)
   for(let k=0;k<3;k++){
     const yy=t=>under((7+28*t)*s)+8.243+k*1.66
     line(b,'gold',k===1?ormolu:aged,t=>point(s*(7+28*t),yy(t),10.289),t=>.619-.309*t,23,7)
     curl(b,point(s*(35.724+1.71*k),yy(1)-.647*k,10.711),1.92+.235*k,.51,s,1.793)
   }
   const ax=s*724*.242,wx=s<0?36:29,top=pitch(ax),L=wx*.415
   for(let side of S){
     const P=point(ax+side*wx*.038,top+wx*.55,0)
     chi(b,add(P,[side*-.69,-1,0]),side,wx*.0398)
     wings(b,P,L,side,1,1.359,1)
     for(let q of S){
       const tip=point(ax+side*.406*wx,top+wx*.404,q*wx*.363)
       line(b,'gold',aged,t=>add(tip,axis,-3.633*t),.094,9,6)
       bell(b,add(tip,axis,-4.884),.803)
       wick(b,add(tip,axis,-6.198),4.836,side)
     }
   }
   for(let j of [100.636,247.608]){
      const x=j*s,y=pitch(x)
      for(let v of S){
        const z=v*7.138
        b.box('stone',0x9e9785,...point(x,y+.717,z),3.763,1.647,3.375,.743,1.,4.886,4.637)
        b.post('stone',0xb7ae92,...point(x,y+1.341,z),1.453,6.616,10,1.124)
        b.post('gold',bronze,...point(x,y+6.876,z),1.232,2.23,12,.763)
        for(let k=0;k<4;k++)b.post('gold',ormolu,...point(x,y+2.194+1.507*k,z),1.523-.106*k,.293,14)
        b.post('glaze',jade,...point(x,y+8.827,z),.886,4.631,10,.121)
        bead(b,'glaze',ice,point(x,y+13.284,z),.637)
      }
      if(j<150){
        const body=point(x,y-30.268,13.891)
        disc(b,body,5.411,.71,8,Math.PI/8,1)
        bead(b,'gold',ormolu,body,1.297)
        wick(b,add(body,axis,-5.411),23.44,s)
      }
   }
 }
 wick(b,add(p,axis,-18.931),34.71,1)
 b.flush(scene,'云桥 · 鸣霄钟')
}

// The ridge ends sweep outward from a raised bronze saddle. The principal
// pair of gilded birds faces the suspended sun over the hall. The secondary
// gate uses a quieter, shallower version with an open lotus in the centre.
function crest(b,x,y,z,L,primary){
 const P=(u,v,w=0)=>[x+u*L,y+v*L,z+w*L]
 b.box('gold',bronze,...P(0,.038),L*1.763,L*.102,L*.182,.726,1,L*1.95,L*.226)
 b.box('gold',gilt,...P(0,.091),L*1.788,L*.027,L*.207)
 for(let side of S){
   const pt=(u,v,w=0)=>P(side*u,v,w)
   wings(b,pt(.512,.069),L*(primary?1.078:1.169),side,1,primary?1.27:1.092,primary?2:1)
   for(let i=0;i<3;i++){
     const T=.44+i*.155
     const path=[pt(T,-.033),pt(T+.197,.074),pt(T+.51,.017),pt(T+.732,.223+.032*i),pt(T+.794,.364+.166*i)]
     scroll(b,i===0?jade:ormolu,path,t=>L*(.044-.039*t),i===0?'glaze':'gold',29,8)
   }
   // The outer wing has a pierced crescent curl on its highest quill.
   scroll(b,aged,[pt(.922,.122),pt(1.161,.151),pt(1.468,.436),pt(1.63,.671),pt(1.642,.798)],t=>L*(.083-.078*t),'gold',37,12)
   scroll(b,ormolu,[pt(.91,.171,.056),pt(1.243,.28,.054),pt(1.491,.507,.042),pt(1.621,.696,.027)],t=>L*(.029-.023*t),'gold',33,9)
   for(let k=0;k<3;k++)curl(b,pt(1.032+k*.119,.186+k*.114,.058),L*(.108-.017*k),.138+side*1.722,side,1.084,k%2===0?aged:gilt)
   // Neck and backward crest of a bird, sweeping beak, eye and pendant.
   scroll(b,aged,[pt(.737,.021),pt(.433,.154),pt(.438,.344),pt(.349,.511),pt(.241,.524)],t=>L*(.119-.083*t),'gold',33,16)
   scroll(b,gilt,[pt(.667,.033,.052),pt(.473,.182,.093),pt(.487,.328,.074),pt(.343,.491,.053),pt(.21,.51,.028)],t=>L*(.024-.012*t),'gold',30,10)
   for(let k=0;k<5;k++)scroll(b,k%2===0?ormolu:bronze,[pt(.329,.479-.024*k,.03*k),pt(.513,.626-.022*k,.028*k),pt(.81,.623-.043*k,.016*k),pt(.98+.101*k,.898-.121*k,.014*k)],t=>L*(.029-.027*t),'gold',29,7)
   b.orb('gold',ormolu,...pt(.284,.532),L*.101,L*.076,L*.093,22,13)
   for(let u of S){
     bead(b,'glaze',ink,pt(.253,.549,u*.089),.017*L)
     bead(b,'gold',gilt,pt(.248,.551,u*.102),.009*L)
   }
   scroll(b,gilt,[pt(.271,.525),pt(.179,.511),pt(.121,.449)],t=>L*(.03-.028*t),'gold',21)
   for(let j=0;j<4;j++){
     let h=.171+.109*j
     plume(b,pt(.051,.053,.073),pt(.36+.09*j,h,.123),side,L*.044,L*.041,1,j%2?jade:verd,1)
   }
 }
 const rx=L*(primary?.141:.103)
 const p=P(0,.604)
 b.orb('gold',ormolu,...p,rx,rx,rx,44,28)
 // Hammered equator, openwork tracery and a chain below the pearl.
 for(let j of [-2,-1,0,1,2]){
    const height=j*.312
    line(b,'gold',j%2===0?gilt:bronze,t=>add(p,[cos(TAU*t)*sqrt(1-height*height),height+.013*cos(11*t*TAU),sin(TAU*t)*sqrt(1-height*height)],rx),rx*(j===0?.055:.021),69,6)
 }
 if(primary)links(b,P(0,.122),P(0,.462),L*.009,0,7)
 for(let q of S)for(let k=0;k<3;k++){
   const t=.19+k*.116
   line(b,'gold',ormolu,u=>ptS(q,t,u),u=>L*(.021-.019*u),21,7)
 }
 function ptS(q,t,u){return P(q*t*sin(u*1.814),.081+.274*u-.061*cos(4*u),.027*t)}
}
function royal(scene,Builder,palace){
 const b=new Builder(88091)
 crest(b,0,394.38,-190,101.4,true)
 crest(b,-103,303.83,719,57.21,false)
 for(const q of S){
  // Finial ties on the upper corner ridges, including those that pass the camera.
  for(const [X,Y,Z,W,D,N] of [[0,328,-190,438,229,1],[0,262,-190,490,275,.683],[-103,247,719,259,112,.578]]){
   const h=W===438?14.34:W===490?15.8:7.07
   const root=[X+q*W*.497,Y+h-.934,Z+D*.498]
   wings(b,root,32.3*N,q,1,1.392,1)
   chi(b,root,q,3.887*N)
   const v=add(root,[-q*1.7,-1.98,0])
   links(b,v,add(v,axis,-12.8*N),.197*N,0,10)
   bell(b,add(v,axis,-16.846*N),2.516*N)
   wick(b,add(v,axis,-20.227*N),20.7*N,q)
  }
  // Pierced carving on the clerestory, integrated with the central plaque.
  const root=[q*8.48,301.6,-99.94]
  for(let i=0;i<3;i++){
    const r=2.72-.41*i,px=23.64+18.78*i
    const A=(x,y,h=0)=>[q*x,305.2+y,-99.2+h]
    scroll(b,i%2===1?aged:gilt,[root,A(px*.57,-4.4,1),A(px,4.79,1.647),A(px+8.17,4.18),A(px+12.46,9.73)],t=>1.05-.79*t,'gold',31)
    curl(b,A(px+4.722,6,1.6),r,1.42,q,1.446)
  }
  // Replace the perfectly sharp exposed corners by long ribbed hip caps.
  for(const s of S){
    const base=[286+25.5*q,284,425]
    scroll(b,ormolu,[base,[286+30.4*q,277.72,425+s*12],[286+45*q,266.4,425+s*33],[286+62*q,263.84,425+s*57]],t=>.502+.278*t,'gold',31,11)
  }
 }
 disc(b,[0,306.91,-97.928],10.41,.614,12,.271,1)
 bead(b,'glaze',ice,[0,306.91,-98.419],3.629)
 // A cast bird with a convex chest, trailing vanes and a hooked beak
 // on the ridge nearest the moving camera.
 for(const s of S){
   const p=[286+s*19.3,284.51,425]
   wings(b,p,18.72,s,1,1.031,2)
   line(b,'gold',bronze,t=>add(p,[s*t*11.117,sin(PI*t)*5.24,0]),t=>.548-.18*t,23,9)
 }
 b.flush(palace,'九章 · 丹凤朝阳')
}

export function rites(scene,palace,Builder,roof,rail,riverX){
 waterGate(scene,Builder,roof)
 cloudSpan(scene,Builder,riverX,roof,rail)
 royal(scene,Builder,palace)
 antechambers(scene,Builder,roof,rail)
}

// Two outlying prayer halls rising off the shoulders of the mountain temple.
// Each has a downward lotus-shaped keel and a bronze mooring back to the tower.
function antechambers(scene,Builder,roof,rail){
 const b=new Builder(936711),root=[710,423,-1480]
 for(let s of S){
   const p=add(root,s===1?[79,228,79]:[-86,185,-74]),w=s===1?56:38
   const [X,Y,Z]=p
   const pt=(u,v,z)=>add(p,[u,v,z],w)
   const o=(a,r,h)=>pt(sin(a)*r,h,cos(a)*r)
   const A=add(root,[s*23,149,s*15]),B=pt(-s*.223,-.108,-s*.237)
   links(b,A,B,w*.0063,18.92,38)
   for(let k of S){
     const t=k*.22
     line(b,'gold',aged,u=>add(blend(add(A,[0,0,7*k]),add(B,[w*t,0,0]),u),axis,-4*u*(1.-u)*(9.+4*k)),w*.0039,21,6)
   }
   b.post('gold',bronze,X,Y-.611*w,Z,.008*w,.35*w,16,.083*w)
   b.post('glaze',jade,X,Y-.297*w,Z,.088*w,.269*w,20,.448*w)
   b.post('stone',bone,X,Y-.066*w,Z,.448*w,w*.074,32,w*.451)
   b.post('gold',aged,X,Y-.019*w,Z,w*.461,.026*w,32)
   wick(b,pt(0,-.567,0),w*.62,s)
   for(let j=0;j<12;j++){
    const a=j*PI/6
    const F=(u,t)=>o(a+u*.274*(sin(PI*t)**.539),.104+.421*t-.107*sin(PI*t),-.297+.214*t+.182*t*t)
    for(let k=0;k<9;k++){
      const x=k/9,y=(k+1)/9
      for(let e of S){
       const arr=[F(0,x),F(e,x),F(e,y),F(0,y)]
       b.quad('glaze',j%2===1?verd:jade,...arr)
       b.quad('glaze',0x4f675b,...arr.reverse())
      }
    }
    line(b,'gold',ormolu,t=>F(0,t),t=>w*(.013-.01*t),14,6)
    line(b,'gold',bronze,t=>F(1,t),w*.007,14,5)
    bead(b,'gold',gilt,F(0,1),w*.016)
    if(j%3===0){
      const p0=o(a,.341,-.103)
      line(b,'gold',aged,t=>add(p0,axis,-t*.25*w),w*.0034,12,5)
      bell(b,add(p0,axis,-.292*w),.026*w)
    }
   }
   for(let k=0;k<8;k++){
     const a=k*PI*.25
     b.post('wood',wax,...o(a,.28,0),.026*w,.257*w,12,.019*w)
     b.post('gold',ormolu,...o(a,.28,.218),.034*w,.021*w,12)
     b.post('stone',bone,...o(a,.28,0),.041*w,.027*w,12)
     const cap=o(a,.277,.238)
     b.tube('wood',ochre,[cap,o(a+PI*.25,.277,.238)],.025*w,8,true)
     if(k%2===1)bead(b,'fire',0xb96b28,o(a+.397,.181,.183),.019*w,1.4)
   }
   roof(b,X,Y+.243*w,Z,w,.857*w,.136*w,.28*w,slate,1,.388)
   b.post('wood',0x752f22,X,Y+.301*w,Z,w*.195,w*.104,12)
   roof(b,X,Y+.383*w,Z,w*.672,.66*w,.17*w,.112*w,0x396266,1)
   b.post('gold',ormolu,X,Y+.535*w,Z,.028*w,.184*w,12,.0036*w)
   for(let q of S)wings(b,pt(q*.024,.55,.023),w*.243,q,1,.83,1)
 }
 // The east gate, built on the measured summit, faces directly along the way.
 const east=new Builder(75473)
 for(let q of S){
   const p=[q*14.21,47.63,0]
   wings(east,p,22.44,q,1,1.479,2);chi(east,p,q,2.55)
   for(let j of S){
     const P=[q*34.103,42.355,j*16.351]
     line(east,'gold',bronze,t=>add(P,axis,-8.862*t),.167,12,6)
     bell(east,add(P,axis,-10.38),1.123)
     wick(east,add(P,axis,-11.817),10.416,q)
   }
 }
 const eg=east.flush(scene,'云桥 · 引仙门');eg.position.set(47,405,-1350);eg.rotation.y=-PI*.5
 b.flush(scene,'悬阙 · 天门')
}

// Film inserts. These secondary castings are added only after static
// irradiance has been matched to the original indexed city geometry.
export function detailCastings(scene,Builder,C){
 const b=new Builder(824265),R=12.917,B=[C,367.17,-1345.1]
 const agedWhite=0xb58f5f,deep=0x495046,worn=0xb17b44,salt=0x598779
 const curve=[[.626,1.06],[.673,.951],[.691,.756],[.703,.518],[.732,.107],[.763,-.381],[.819,-.724],[.881,-.958],[.963,-1.081],[1.,-1.128],[1.002,-1.214]]
 function radius(y){
   let j=1;while(j+1<curve.length && y<curve[j][1])j++
   const [r0,x]=curve[j-1],[r1,z]=curve[j];return r0+(r1-r0)*(y-x)/(z-x)
 }
 function wall(a,y,offset=.0028){
   const r=(radius(y)+offset)*(1+.009*sin(14*a))
   return add(B,[r*cos(a),y-.11*max(0,-y-.53)*cos(6*a),r*sin(a)],R)
 }
 const trim=(fn,w,col,n=32,sides=7)=>line(b,'gold',col,fn,w,n,sides,true)
 const rings=[[1.036,.059,deep],[.949,.081,worn],[.914,.051,agedWhite],[.797,.084,deep],[.709,.063,agedWhite],[-.213,.036,salt],[-.316,.063,deep],[-.536,.064,deep],[-.64,.056,worn],[-1.056,.065,agedWhite],[-1.192,.074,worn]]
 for(const [h,w,c] of rings)trim(u=>wall(TAU*u,h,.006),w,c,242)
 for(let i=0;i<16;i++){
   const a=TAU*(i+.5)/16
   for(const sign of S){
     const twist=(cx,y,w,h,offset,sz,col)=>{
       trim(u=>{
         const theta=u*TAU*1.232,rad=1-.849*u
         return wall(a+sign*(cx+w*rad*cos(theta)),y+h*rad*sin(theta),offset)
       },u=>sz*(1.-.532*u),col,31)
     }
     // Raised cloud volutes on the bell shoulder and wave apron.
     twist(.095,.854,.073,.043,.008,.064,agedWhite)
     twist(.115,-.426,.061,.079,.014,.079,worn)
     twist(.103,-.968,.076,.053,.008,.069,salt)
     for(const h of [.582,.37,.154,-.062]){
       if(i%4===2)continue
       trim(u=>wall(a+sign*.115*sin(PI*u),h+.083*cos(PI*u),.014),.044,agedWhite,17,6)
       trim(u=>wall(a+sign*(.137+.016*sin(PI*2*u)),h+.119-.233*u,.011),.049,deep,17,6)
       trim(u=>wall(a+sign*.081*sin(PI*u),h+.063*cos(PI*u),.012),.052,deep,18,6)
     }
     trim(u=>wall(a+sign*(.143*u+.018*sin(6.28*u)),-.897+.193*u,.009),u=>.089-.057*u,worn,24)
     trim(u=>wall(a+sign*(.117*u+.018*sin(6.28*u)),-.879+.173*u,.012),u=>.049-.018*u,agedWhite,21)
   }
   const lot=(i%3===2)?0x447668:0x86592d
   for(let k=0;k<5;k++){
     const x=a+(k-2)*.0747
     trim(u=>wall(x+.017*sin(TAU*u),.978+.037*cos(TAU*u),.006),.049,lot,12,5)
     trim(u=>wall(x+.024*sin(TAU*u),-1.098+.017*cos(TAU*u),.008),.048,lot,15,5)
   }
   // Support lugs on the shoulder are fixed into the crown ring.
   trim(u=>wall(a,.893+.166*u,.029*sin(PI*u)),u=>.089+.055*sin(PI*u),aged,24,8)
   if(i%4===2){
     for(let j=0;j<3;j++)trim(t=>wall(a-.108+.196*t,.066+j*.214+.031*cos(PI*t),.012),.057,worn,15,6)
   }
 }
 // A separate chased bronze shoulder covers the old low-resolution bevel.
 const drum=b.get('gold'),cols=196,steps=28
 const shoulder=new T.CatmullRomCurve3([[.675,.95],[.648,1.05],[.593,1.193],[.427,1.32],[.24,1.364],[.076,1.381]].map(([r,y])=>new T.Vector3(r,y,0)))
 for(let j=0;j<=steps;j++){
   const u=j/steps,h=shoulder.getPoint(u),d=shoulder.getTangent(u)
   for(let i=0;i<=cols;i++){
     const a=i*TAU/cols,r=h.x*(1+.009*sin(14*a))+.004*sin(56*a)*sin(PI*u)
     const p=add(B,[r*cos(a),h.y,r*sin(a)],R)
     const N=[cos(a)*d.y,-d.x,sin(a)*d.y]
     const c=tint(u<.1?0x91734c:u<.387?0x997543:0x44655b,.876+.102*sin(56*a+1.12)+.036*cos(22*a+u*14))
     const id=drum.v(p,N,c,i/cols*8.6,u*1.73)
     if(i&&j)drum.pair(id-cols-2,id-1,id,id-cols-1)
   }
 }
 for(let j=0;j<28;j++){
   const angle=j/28*TAU
   trim(t=>{
     const a=angle+.102*sin(t*TAU),h=shoulder.getPoint(.39+.414*(.5+.5*cos(t*TAU)))
     const r=(h.x+.004)*(1+.009*sin(14*a))
     return add(B,[r*cos(a),h.y+.004,r*sin(a)],R)
   },.059,agedWhite,34,6)
 }
 b.flush(scene,'鸣霄钟 · 云雷纹与莲瓣')
 const palace=scene.getObjectByName('九重天宫')
 if(!palace)throw Error('Missing crown')
 const L=101.4,p=(u,v,w=0)=>[u*L,394.38+v*L,-190+w*L]
 // Two interlocking elliptical circles, each seated on a pair of bronze pivots.
 const pearl=p(0,.604),radiusSun=.141*L
 for(let q of S){
   const arc=(u,r=1)=>add(pearl,[1.062*r*cos(u),r*(.937*sin(u)+q*.408*cos(u)),q*1.037*r*sin(u)],radiusSun)
   line(b,'gold',q>0?0xb48049:0x91a091,t=>arc(TAU*t),.286,121,9)
   line(b,'gold',0xe4c085,t=>arc(TAU*t,1.041),.093,121,6)
   for(let j=0;j<32;j++){
     const a=j*TAU/32
     line(b,'gold',gilt,t=>arc(a,.986+.082*t),.103,5,7,true)
     if(j%4===0)bead(b,'glaze',0x3b6959,arc(a),.479)
   }
 }
 for(let i=0;i<16;i++){
   const a=i*TAU/16
   const ball=(u,r=1)=>add(pearl,[cos(a+.13*sin(u*PI))*sin(u*PI),cos(u*PI),sin(a+.13*sin(u*PI))*sin(u*PI)],radiusSun*r)
   line(b,'gold',i%2?0xb7843c:0x986238,t=>ball(t,1.008),t=>.052+.088*sin(PI*t),51,6)
   for(let s of [-1,1]){
     const floret=t=>add(pearl,[cos(a+s*.106*sin(t*TAU))*sin(t*PI),cos(t*PI),sin(a+s*.106*sin(t*TAU))*sin(t*PI)],radiusSun*1.013)
     line(b,'gold',agedWhite,t=>floret(.298+.102*t),.087,19,5)
   }
 }
 bead(b,'gold',aged,add(pearl,axis,radiusSun),1.289,.843)
 for(let s of S){
   const pt=(u,v,w=0)=>p(s*u,v,w)
   // Three swept ceramic crown plumes, an engraved eye surround, 
   // crest filaments, and layered throat feathers over the armature.
   for(let j=0;j<4;j++){
     const H=.711+.036*j
     plume(b,pt(.251+.022*j,.551,.043),pt(.391+.079*j,H,.025+.027*j),s,.021*L,L*(.022+.004*j),1,j%2?aged:0x467069,2)
   }
   for(let i=0;i<7;i++){
     const x=.305+.023*i,h=.498-.034*i
     plume(b,pt(x-.049,h+.029,.067),pt(.431+.029*i,h-.085-.031*i,.069+.008*i),s,L*.026,L*(.022+.0016*i),1,[0x967144,0x537365,0xc59957][i%3],2)
   }
   for(let j=0;j<4;j++){
     const y=.467+.031*j
     scroll(b,j%2?worn:0x5a4831,[pt(.207,y,.049),pt(.28,y+.028,.087),pt(.354,y+.053,.055),pt(.49,y+.117,.048),pt(.61,y+.12,.026)],t=>.41-.31*t,'gold',28,8)
   }
   for(let q of S){
     line(b,'gold',aged,t=>pt(.253+.024*cos(TAU*t),.549+.02*sin(TAU*t),q*.091),.29,43,8)
     scroll(b,0xf4d183,[pt(.18,.531,q*.059),pt(.25,.58,q*.079),pt(.328,.585,q*.069),pt(.471,.654,q*.014)],t=>.819-.751*t,'gold',28,10)
   }
   // Long feather tips cross the existing crown armature.
   for(let j=0;j<6;j++){
     const v=.82-.066*j
     plume(b,pt(.402,.514-.015*j,.071),pt(.876+.095*j,v,.081+j*.006),s,L*(.086-.029*j),L*(.016+.008*j),1,j%3?0x835d3c:0x275456,2)
   }
   for(let j=0;j<7;j++)curl(b,pt(.078+.117*j,.051,.101),3.66,.291+1.57*s,s,1.054,agedWhite)
   for(let j=0;j<24;j++){
     const x=.042+.036*j
     line(b,'gold',worn,t=>pt(x+.012*cos(t*TAU),.044+.029*sin(t*TAU),.097),.137,14,6)
   }
   scroll(b,agedWhite,[pt(.042,.114,.056),pt(.107,.19,.067),pt(.123,.289,.065),pt(.079,.416,.022),pt(.031,.471,.014)],t=>L*(.023-.018*t),'gold',37,9)
 }
 b.flush(palace,'丹凤朝阳 · 浑天仪与金缕')
}
