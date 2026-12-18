import {traveller, silkBearer, walkingShade} from './palace.js'
/** 天枢 · 日晷、分野双阙、九重天陛
 * Local origin is the palace datum (−100,1530,−3300).
 * A clockwork sun takes the place of the former small brass demonstration globe. */
import {T,B,hall,roof,rail,frame,S,PI,TAU,sin,cos,abs,pow,sqrt,min,max,
G,H,BZ,CU,BLUE,Q,N,D,R,J,L,GL,FIRE,AMBER,tint,group,pipe,scroll,arc,loft,knot,
mapped,turn,band,aster,channel,add,pt,steps,lerp} from './metier.js'

function clock(parent,updates){
 const node=group(parent,'羲和 · 日躔星轨',[0,598,-552])
 const F=(a,r,z=0)=>[r*cos(a),r*sin(a),z]
 const b=new B(31051)
 // Outer track: paired forged flanges, keyed enamel plates, crowned by a lotus.
 band(b,'gold',BZ,[0,0,0],2,329,17.2,17,216)
 for(let z of [-9,9]){
   arc(b,H,[0,0,z],339,3,2,'gold',0,TAU,224,12)
   arc(b,G,[0,0,z],318,3.7,2,'gold',0,TAU,224,12)
   arc(b,G,[0,0,z],346,1.4,2,'gold',0,TAU,224)
 }
 for(let i=0;i<48;i++){
   let a=i*TAU/48,u=PI/48
   band(b,'glaze',i%2?N:BLUE,[0,0,10],2,328.6,13.6,4,8,a-u+.004,a+u-.004)
   for(let j=-2;j<=2;j++){
     let d=a+j*u*.4,w=j===0?1.48:.797
     b.tube('gold',j?G:H,[F(d,323,12.1),F(d,j===0?335:329,12.1)],w,7,true)
   }
   if(i%4)continue
   const L0=i%12===0?1:.58
   mapped(b,F(a,334,0),[0,0,a],L0,()=>{
     b.tube('gold',G,[[-41,0,0],[-19,0,0],[3,0,0],[31,0,0],[55,0,0],[87,0,0]],[1.5,12,19,12,8,.11],10,true)
     for(let s of S){
       scroll(b,H,[[-46,0,10],[-18,s*17,12],[13,s*20,9],[35,s*10,5],[84,.9*s,1]],u=>3.21*sin(PI*u)+.22,32)
       scroll(b,CU,[[-2,s*32,0],[16,23*s,1],[28,33*s,3],[23,s*37,3],[20,s*33,3]],t=>3.6-2.4*t,19)
     }
     arc(b,H,[0,0,15],13.8,2,2,'gold',0,TAU,32)
     knot(b,GL,[0,0,17],11.2,'fire',17)
   })
 }
 b.flush(node,'鎏金盘龙外轨 · 十二辰')
 // Inside, the inner calendar rotates a different interval to the outer solar mansions.
 band(b,'gold',CU,[0,0,0],2,294,15,8,192)
 arc(b,H,[0,0,4.6],302,2,2,'gold',0,TAU,216)
 arc(b,GL,[0,0,5],293.1,1.34,2,'fire',0,TAU,216)
 for(let i=0;i<24;i++){
   let a=TAU*i/24,w=PI/24
   b.tube('gold',H,[F(a,286,2),F(a,304,4),F(a,319,0)],[1.4,4,1.3],8,true)
   for(let s of S){
     pipe(b,'gold',G,u=>F(a+s*w*u,293-(i%3?25:49)*pow(1-u,1.6)+4*sin(PI*u),6+3*sin(PI*u)),t=>.5+sin(t*PI)*2,16,8)
     pipe(b,'gold',H,u=>F(a+s*w*u,306+9*sin(PI*u*.5),6),.79,15,6)
   }
   knot(b,i%3?G:FIRE,F(a,284,7),i%3?3.2:6.1,i%3?'gold':'fire')
 }
 const moon=b.flush(node,'二十四气 · 指针')
 for(let i=0;i<2;i++){
   const rad=263-31*i
   band(b,'gold',i?G:BZ,[0,0,0],2,rad,6,7,176)
   for(let z of [-4,4])arc(b,H,[0,0,z],rad+5,1.46,2,'gold',0,TAU,196)
   for(let j=0;j<7-i*2;j++){
     let a=j*TAU/(7-i*2),p=F(a,rad),r=7+9*((j+2*i)%3===1)
     knot(b,i?Q:N,p,r,'glaze',24);arc(b,H,p,r+2,1.8,2,'gold',0,TAU,48)
     arc(b,G,p,r,2.4,1,'gold',0,TAU,48);arc(b,H,p,r+.8,1,0,'gold',0,TAU,40)
     knot(b,FIRE,add(p,[0,0,r]),r*.34,'fire')
   }
   let arm=b.flush(node,i?'南斗 · 经圈':'北辰 · 黄道')
   updates.push(t=>arm.rotation.set((i?.978:-.37)+.13*sin(.122*t),i?-.31:.84,.521+.055*t*(i?-1:1),'ZXY'))
 }
 // A suspended solar pearl. Aperture blades bend up in alternating gilt and celadon.
 for(let i=0;i<16;i++){
   let a=i*TAU/16,r=i%2?86:125
   loft(b,'gold',i%2?BZ:G,(u,v)=>F(a+.253*u+(v-.5)*.46*(1-u),32+u*(r-32),30*cos(3.4*u)+11*sin(v*PI)),21,5)
   for(let s of S)pipe(b,'gold',H,u=>F(a+.253*u+s*.23*(1-u),32+u*(r-32),30*cos(3.4*u)),1.83,22,7)
 }
 for(let r of [54,65,143,147])arc(b,r===65?FIRE:H,[0,0,0],r,r<100?3.1:1.3,2,r===65?'fire':'gold',0,TAU,132)
 const pearl=new T.Mesh(new T.SphereGeometry(48.73,64,42),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:'varying vec3 glob,vNormalW,vRay; void main(){glob=position;vec4 q=modelMatrix*vec4(position,1.);vRay=cameraPosition-q.xyz;vNormalW=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`
    varying vec3 glob,vNormalW,vRay;
    uniform float time;
    float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float clouds(vec3 p){
      vec3 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec3 X=vec3(1.,0.,0.),Y=X.zxy,Z=X.yzx;
      return mix(mix(mix(hash3(q),hash3(q+X),f.x),mix(hash3(q+Y),hash3(q+Y+X),f.x),f.y),
                 mix(mix(hash3(q+Z),hash3(q+Z+X),f.x),mix(hash3(q+Y+Z),hash3(q+Z+Y+X),f.x),f.y),f.z);}
    void main(){
      float k=clamp(dot(normalize(vRay),normalize(vNormalW)),0.,1.);
      vec3 u=glob*.057+vec3(time*.028,.013*time,0.);
      float t=clouds(u)*.62+clouds(u*3.7)*.273+clouds(u*9.11)*.107;
      float bands=sin(11.*t+glob.y*.372);
      vec3 c=mix(vec3(1.183,.346,.057),vec3(7.39,3.819,.866),smoothstep(.064,.88,t+bands*.117));
      c=mix(c,vec3(8.81,5.276,2.566),pow(k,4.17));
      gl_FragColor=vec4(c*(.51+.54*k),1.);
    }`}))
 pearl.name='金乌 · 炽心';node.add(pearl)
 updates.push(t=>{if(pearl.material.uniforms?.time)pearl.material.uniforms.time.value=t;pearl.rotation.y=.108*t})
 const sun=b.flush(node,'烛照 · 日精')
 for(let k=0;k<3;k++){
   let phase=k*TAU/3
   pipe(b,'gold',G,u=>F(phase+u*1.02,149+142*u,-26*sin(u*PI)),u=>1.28+1.62*sin(u*PI),48,8)
   for(let j=1;j<=3;j++)knot(b,FIRE,F(phase+j*.255,149+j*35.5,-26*sin(j*PI/4)),3.2,'fire')
 }
 b.flush(sun,'三星引日')
 updates.push(t=>{sun.rotation.z=.057*t;moon.rotation.z=-.034*t})
 // Ground the independently swinging globe in twin stone forks.
 for(let s of S){
   for(let n of [-1,1]){
     let P=[[s*271,0,-552+n*63],[s*271,132,-552+n*52],[s*323,383,-552+n*41],[s*330,598,-552+n*14]]
     scroll(b,L,P,u=>21.7-14*u,46,'stone',14)
     scroll(b,G,P.map(p=>add(p,[s*12,0,0])),u=>10-6*u,46,'gold',12)
   }
   knot(b,G,[s*330,598,-552],24,'gold',24)
   b.post('stone',J,s*271,0,-552,113,31,24,78)
 }
 b.flush(parent,'日躔双座')
}

function pinnacle(b,x,y,z,sz,side=1){
 // Split talons surrounding a seemingly weightless jade needle.
 mapped(b,[x,y,z],[0,0,0],sz,()=>{
  for(let i=0;i<6;i++){
    let a=TAU*i/6
    const P=(u,d=0)=>pt(a,27*(1-u)+26*sin(u*PI)+d,152*u)
    pipe(b,'gold',G,u=>P(u),t=>1.26+4.62*(1-t),34,10,true)
    pipe(b,'glaze',BLUE,u=>P(u,-5),t=>3.45*(1-t)+.24,24,8,true)
    scroll(b,BZ,[P(.02),P(.24,18),P(.51,11),P(.84)],t=>3.4*(1-t)+.2,22)
  }
  for(let r of [44,37,31])arc(b,r===37?GL:H,[0,53,0],r,r===37?2:1.5,1,r===37?'fire':'gold',0,TAU,84)
  b.tube('glaze',Q,[[0,12,0],[0,52,0],[0,82,0],[0,163,0]],[.4,19,16,.2],10,true)
  for(let i=0;i<5;i++)b.tube('fire',GL,[pt(i*TAU/5,.4,16),pt(i*TAU/5,19.1,52),pt(i*TAU/5,16.4,82),pt(i*TAU/5,.2,161)],[.72,1.74,1.06,.17],7)
  knot(b,H,[0,154,0],4)
 })
}

// Two instruments from the same workshop. The crescent stand carries
// the lunar globe to the west, the east tower has a vertical sun needle.
function moonGlobe(b){
  const p=[0,512.,0]
  b.post('gold',BZ,0,418,0,26.,26,16,19)
  b.post('glaze',N,0,434,0,42.,8,22,32)
  const iron=0x69492c
  for(let s of S){
    const P=u=>[s*(17+67*sin(PI*u*.472)),433+81*u,0]
    pipe(b,'gold',BZ,P,u=>9.33-4.63*u,48,14)
    for(let j of S)pipe(b,'gold',G,u=>add(P(u),[0,0,j*(8.71-4.13*u)]),1.014,45,8)
    knot(b,G,P(1),10,'gold',18)
  }
  arc(b,iron,p,80.5,4.676,2,'gold',0,TAU,128,12)
  for(let r of [76,85])arc(b,G,p,r,1.117,2,'gold',0,TAU,128,9)
  for(let [a,r,c]of [[.514,72,BZ],[-.794,61.6,G],[1.24,43,CU]]){
    mapped(b,p,[.551,a,a*.364],1,()=>{
      arc(b,c,[0,0,0],r,2.285,2,'gold',0,TAU,108,10)
      arc(b,tint(GL,.164),[0,0,0],r-2.41,.881,2,'fire',0,TAU,100,7)
    })
  }
  for(let i=0;i<36;i++){
     const q=i*TAU/36,r=i%3?1.58:3.77
     let A=[80*cos(q),512+80*sin(q),3.612]
     knot(b,i%3?G:Q,A,r,'gold',10)
  }
  b.orb('glaze',0x4d8285,...p,35,35,35,48,31)
  for(let i=0;i<7;i++)mapped(b,p,[.213,i*PI/7,.183],1,()=>{
     arc(b,H,[0,0,0],35.06,.623,2,'gold',0,TAU,73)
  })
  for(let y of [-17,0,17])arc(b,G,[0,512.+y,0],sqrt(35.*35.-y*y),1.,1,'gold',0,TAU,63)
  knot(b,J,[0,597.,0],7.02,'stone',15)
}
function meridian(b){
   pinnacle(b,0,430,0,.993)
   const hub=[0,480,0]
   mapped(b,hub,[.453,.371,-.523],1,()=>{
     for(let r of [66,72])arc(b,r===72?G:BZ,[0,0,0],r,r===72?1.68:3.31,1,'gold',0,TAU,93)
     for(let i=0;i<24;i++){
       const a=TAU*i/24
       b.tube('gold',H,[pt(a,62),pt(a,i%3?73:80)],[1.183,.536],9,true)
     }
   })
   b.post('gold',BZ,0,571.,0,5,43,12,.673)
   knot(b,G,[0,599.,0],7.364,'gold',16)
   knot(b,tint(FIRE,.56),[0,617.,0],2.16,'fire',16)
}
export function spindle(parent,x,y,z,w,side=1,seed=1010,dial=0){
 const b=new B(seed)
 // Porcelain buttresses, linked double-height lantern storeys and a split bronze crown.
 for(let [t,c,r,q,height,k] of [[0,L,86,64,92,'stone'],[91,N,64,46,127,'glaze'],[216,R,48,41,94,'wood'],[306,BLUE,43,22,110,'glaze']]){
   b.post(k,c,0,t,0,r,height,12,q)
   for(let i=0;i<12;i++){
    const a=i*PI/6
    if(!dial){
      // Fluted piers and moulded brass collars carry the roof galleries.
      const P=(f,rot=0,rise=0)=>pt(a+rot,lerp(r,q,f)+1+rise,t+height*f)
      const A=P(.0),B=P(1.)
      b.tube('stone',i%2?0xbcb999:0xc8c8aa,[A,B],[5.87,4.08],14,true)
      for(let f of [.022,.096,.824,.974]){
         const p=P(f),size=lerp(5.98,4.17,f)
         b.post('gold',f<.06||f>.88?BZ:G,...add(p,[0,-.768,0]),size*1.19,1.56,12,size*1.12)
      }
      for(let s of S){
        const E=f=>P(f,s*.096,lerp(1.74,2.8,f))
        b.tube('gold',G,[E(.096),E(.823)],[.57,.431],6)
      }
      if(t>0){
        const lantern=PI/12
        const hub=(f,angle=0,extrude=.1)=>P(f,lantern+angle,extrude)
        let glow=tint(i%5||t>300?AMBER:GL,(.387+.473*pow(sin(i*2.476+seed+t),2)))
        const bottom=.141,top=.792,width=.134
        loft(b,'fire',glow,(u,v)=>hub(lerp(bottom,top,u),width*(2*v-1),-.94),1,5)
        for(let j of [-2,-1,0,1,2]){
          const beta=width*j*.5
          b.tube('wood',D,[hub(bottom,beta),hub(top,beta)],abs(j)===2?.966:.419,6)
        }
        for(let j=0;j<=10;j++){
          const f=lerp(bottom,top,j/10)
          pipe(b,j%5?'wood':'gold',j%5?D:G,u=>hub(f,width*(2*u-1),.011),j%5?.337:.684,4,6)
        }
        const e=hub(top,0,2.)
        b.tube('wood',R,[hub(top,-width),add(e,[0,4,0]),hub(top,width)],1.292,7)
      }
    }else{
      b.tube('stone',J,[pt(a,r+1,t),pt(a,q+1,t+height)],[8,5],9,true)
      if(t>0)b.tube('fire',tint(i%3?AMBER:GL,.514*(.72+.312*pow(sin(i*2.476+seed+t),2))),[pt(a+PI/12,r-1,t+3),pt(a+PI/12,q-1,t+height-8)],3.8,6,true)
    }
   }
 }
 for(let [t,w0,h] of [[86,196,44],[196,155,32],[276,144,28],[349,128,25],[401,92,18]]){
   b.post('gold',BZ,0,t-7,0,w0*.387,7.4,16,w0*.48)
   b.post('stone',J,0,t,0,w0*.48,4,16)
   arc(b,G,[0,t+3,0],w0*.481,1.37,1,'gold',0,TAU,72)
   const tile=dial<0?0x234d4e:dial>0?0x354960:BLUE,bracket=dial===0?R:dial<0?0x784526:0x8d2f1c
   frame(b,0,t+4,0,w0*.81,w0*.81,h,3,3,true,!dial&&w>.35?1:0,bracket)
   const wide=dial<0?1.133:dial>0?1.064:1.
   roof(b,0,t+4+h,0,w0*wide,w0*.951*wide,w0*.152,w0*.136,tile,!dial&&w>.35?1:0,.242)
   if(dial){
    for(let a=0;a<18;a++){
      let q=a*TAU/18
      b.tube('wood',bracket,[pt(q,w0*.316,t-h*.389),pt(q,w0*.457,t+.316)],[1.421,2.813],7,true)
    }
    for(let j of S)for(let k of S){
      const p=[j*w0*.413,t+h+6.5,k*w0*.382]
      b.tube('gold',BZ,[p,add(p,[0,-9.37,0])],.298,7)
      b.orb('fire',tint(AMBER,.54+.097*k),...add(p,[0,-10.918,0]),2.3,3.34,2.3,12,8)
    }
   }
 }
 for(let i=0;i<4;i++){
   let a=i*PI/2+PI/4
   const at=(u,d=0)=>pt(a,123-56*u+31*sin(1.38*PI*u)+d,16+u*462)
   pipe(b,'stone',dial?J:0x9ea894,u=>at(u),u=>(dial?13.5:10.8)-(dial?11.3:8.7)*u,64,14)
   if(!dial){
     for(let j=1;j<=18;j++){
       const u=j/20,p=at(u),radius=10.8-8.69*u
       const d=(j%4===0?1.371:1.069)*radius
       b.post('gold',j%4?BZ:G,...add(p,[0,-.61,0]),d,j%4?1.236:2.79,14,d*.99)
       if(j%4===0)knot(b,GL,at(u,1.09*d),.316*radius,'fire',9)
     }
   }
   pipe(b,'gold',BZ,u=>at(u,10-6*u),u=>6.52-5.3*u,54,9)
   pipe(b,'fire',GL,u=>at(u,16-10.6*u),u=>1.84-1.26*u,56,7)
   for(let j=0;j<5;j++){
    let u=.125+j*.142
    const p=at(u)
    scroll(b,G,[at(u-.068,-3),at(u+.036,13),at(u+.12,28),at(u+.191,23)],v=>(1-v)*7+.27,23)
    knot(b,G,p,11-j,'gold',10)
   }
 }
 if(dial<0)moonGlobe(b)
 else if(dial>0)meridian(b)
 else pinnacle(b,0,430,0,.98)
 const g=b.flush(parent,'分野 · 通灵阙');g.position.set(x,y,z);g.scale.setScalar(w);g.rotation.y=side*.09
 return g
}

export function court(scene,updates){
 const parent=scene.getObjectByName('九重天宫')
 if(!parent)throw Error('无宫阙基座')
 let old=parent.getObjectByName('太微 · 浑天仪');if(old)old.visible=false
 const root=group(parent,'天枢 · 丹墀')
 clock(root,updates);gates(root);scene.userData.pavingAccess=retinue(new B(67018),root)
 for(let s of S)spindle(root,s*426,86,s<0?-338:-361,s<0?.952:.931,s,9022+s,s)
 channel(root)
 return root
}

// Gilt joinery on the imperial portico. The outer screens stay open at the centre.
function gates(parent){
 let b=new B(14581)
 for(let [y,w,d,h] of [[190,490,275,72],[282,435,221,46]]){
   let z=-190+d*.356,r=h*.077,inner=w*.392*1.78,step=inner/11
   // Paper behind the lattice sits physically between the existing screen and fret.
   for(let i=0;i<11;i++){
     let x=step*(i-5),pz=-190+d*.356*.805+r*.197
     if(i!==5)b.box('fire',tint([1.436,.591,.189],.744+.384*b.rnd()),x,y+h*.451,pz,.754*step,.424*h,.057*r)
     if(i===5)for(let s of S)b.box('fire',FIRE,x+s*step*.276,y+.353*h,pz+.52,1.34,.578*h,.811)
   }
   for(let i=0;i<12;i++){
     let x=(i/11*2-1)*w*.392
     for(let [v,q,t,c,k] of [[1.97,1.06,.612,G,'gold'],[2.57,1.011,.139,H,'gold'],[2.81,1.001,.451,N,'glaze'],[3.235,1.021,.11,H,'gold'],[5.953,.988,.217,G,'gold'],[6.265,1.035,.501,BZ,'gold']]){
        b.post(k,c,x,y+r*v,z,q*r,t*r,24)
     }
     for(let j=0;j<7;j++){
       let a=PI*j/6
       pipe(b,'gold',H,t=>[x+cos(a+1.1*t)*r*(1.003-.028*t),y+(3.27+t*2.71)*r,z+sin(a+1.1*t)*r*(1.003-.028*t)],.146,19,6)
     }
     knot(b,GL,[x,y+r*2.986,z+r*.971],r*.196,'fire',13)
     if(i<11){
       let X=(i+.5)/11*w*.784-w*.392,Y=y+.661*h
       b.box('gold',G,X,Y+.031*h,z+1,w*.0713,.977,1.112)
       b.box('glaze',BLUE,X,Y-.02*h,z+1,w*.0693,.066*h,1.131)
       for(let s of S)scroll(b,G,[[X,Y,z+1.66],[X+s*step*.212,Y-.038*h,z+2.2],[X+s*step*.296,Y-.025*h,z+2.231],[X+s*step*.351,Y-.036*h,z+2.07]],t=>.45-.21*t,14)
       knot(b,AMBER,[X,Y,z+1.741],h*.024,'fire')
     }
   }
 }
 // Ivory door jambs and three interwoven solar tracery screens beneath the porticoes.
 for(let k of [-1,0,1]){
   let cx=k*107,y=190,z=-77+65*.356,wd=k?81:113
   for(let i of [-1,-.49,.49,1]){
     let x=cx+i*wd*.392
     let r=Math.min((k?48:52)*.077,wd*.026,65*.046)+.18
     b.post('stone',J,x,y+1.53,z,r,29.18,21,r*.923)
     for(let j of [0,1.41,6.47,26.02,27.59,29.4]){
       b.post('gold',j===0?BZ:G,x,y+1.71+j,z,r*(j<3?1.21:1.051),j===0?1.25:.89,22)
     }
     knot(b,GL,[x,y+7.182,z+r],.739,'fire')
   }
   // The suspended bronze threshold arch is open at human height.
   for(let s of S){
     let x=cx+s*wd*.174
     b.post('gold',BZ,x,y,z-.63,.92,28.56,16)
     scroll(b,G,[[x,y+11,z],[x-s*1.03,y+20,z],[x-s*7.14,y+26.57,z],[cx,y+29,z]],t=>.38+.44*sin(PI*t),31)
     scroll(b,H,[[x,y+18,z],[x+s*1.36,y+26,z],[x-s*5,y+28.5,z],[cx,y+30,z]],.469,29)
   }
   arc(b,G,[cx,y+27,z],3.873,.734,2,'gold',0,TAU,53)
   knot(b,FIRE,[cx,y+26.89,z+.03],2.363,'fire')
 }
 // Thin copper cap strips following the actual sloping balustrades of the nine terraces.
 let by=0,prev=0
 for(let [y,z,w]of [[10,630,38],[25,574,43],[47,514,50],[71,345,53],[96,264,49],[119,192,60],[143,133,52],[166,72,58],[190,9,64]]){
   let run=prev?min(2*(y-by),prev-z-8):20
   for(let s of S){
     for(let v of [.218,.99]){
       let x=s*w*v
       b.tube('gold',G,[[x,y+.49,z],[x,by+.49,z+run]],.557,8,true)
       b.tube('fire',v<.5?[.54,2.146,2.46]:FIRE,[[x,y+.953,z],[x,by+.953,z+run]],.268,8,true)
     }
     let x=s*(w+18.31)
     b.post('stone',J,x,y,z-3,1.73,5.14,14,1.24)
     b.post('gold',BZ,x,y+4.94,z-3,1.274,1.57,14,1.68)
     knot(b,FIRE,[x,y+7.41,z-3],1.21,'fire')
     for(let i=0;i<5;i++)scroll(b,G,[add([x,y+6.16,z-3],pt(i*TAU/5,1.26)),add([x,y+7.36,z-3],pt(i*TAU/5,1.64)),add([x,y+10.29,z-3],pt(i*TAU/5,.76))],t=>.46-.397*t,14)
   }
   prev=z;by=y
 }
 b.flush(parent,'晨光 · 金扉宫灯')
}

// At the procession scale the central threshold is another building, with
// closable pedestrian doors, a three metre canopy and waist-high handrails.
// Bake only the local visibility of the moving-line tableau. World
// coordinates map to the actual footprints of each party on the stairs.
// Orthographic sun direction is shared with the main shadow camera.
function pavingAccess(entries){
  let n=1536,raw=new Uint8Array(n*n),s=n/384
  const deposit=(x,z,r,a)=>{
     const u=(x+192)*s,v=(z+48)*s,h=r*s
     for(let j=max(0,Math.floor(v-h*2.36));j<min(n,v+h*2.36);j++)
     for(let i=max(0,Math.floor(u-h*2.36));i<min(n,u+h*2.36);i++){
        const d=((i+.5-u)**2+(j+.5-v)**2)/(h*h)
        const weight=a*Math.exp(-d*1.29),offset=j*n+i
        raw[offset]=Math.round(raw[offset]+(243-raw[offset])*weight)
     }
  }
  for(let [x,z,size,standing]of entries){
    let depth=standing?1:1.57
    deposit(x,z,size,.812)
    deposit(x+.316,z+.176,size*1.92,.441)
    for(let i=1;i<=9;i++){
       const h=i*.181*depth
       deposit(x+1.622*h,z+.871*h,size*(.685+.049*i),.198-i*.009)
    }
  }
  const img=new T.DataTexture(raw,n,n,T.RedFormat)
  img.magFilter=T.LinearFilter
  img.minFilter=T.LinearMipmapLinearFilter
  img.generateMipmaps=true
  img.name='丹墀 · 接触遮蔽'
  img.needsUpdate=true
  return img
}
function retinue(b,root){
 const feet=[]
 let escort=root.parent.getObjectByName('朝会 · 羽葆与仪仗')
 if(escort)escort.visible=false
 let rnd=b.rnd
 for(let [top,z,rise,lane,lead,count]of [[190,9,24,-36,29,9],[190,9,24,29,81,6],[166,72,23,-24,67,9],[166,72,23,41,36,4],[143,133,24,31,48,10],[119,192,23,-29,33,7]]){
   let n=Math.round(rise/.191),direction=lane<0?-1:1
   for(let i=0;i<count;i++){
     let t=lead+Math.floor(i/3)*5+Math.floor(rnd()*3)
     let x=lane+(i%3-1)*1.993+.721*(rnd()-.5),H=top-t*rise/n-.032,Z=z+(t+.42)*rise*2/n
     feet.push([x,Z,.496,false])
      let col=i%3?0x742f21:0x193e48
     if(i===0)silkBearer(b,rnd,x,H,Z,top===166?0x376072:0xbc652d,5.87,direction)
     else if(i===4)walkingShade(b,rnd,x,H,Z,1.636,0xa63b26)
     else traveller(b,rnd,x,H,Z,col,i%2?0xa46e36:0x434b52,i%3===2)
   }
   if(lane<0||top===143){
     for(let q of [-1,1]){
       let X=lane+6.5*q
       rail(b,[X,top+.12,z],[X,top-rise+.12,z+rise*2],1.006,true)
     }
   }
 }
 for(let [y,z,x,angle,count] of [[190,-15,-72,.54,13],[190,-13,93,-.27,12],[166,64,-45,.31,8],[143,123,19,-.524,9],[119,177,-36,.14,8],[96,237,42,.217,9]]){
  mapped(b,[x,y+.166,z],[0,angle,0],1,()=>{
   feet.push([x,z,1.716,true])
   for(let i=0;i<count;i++){
     let q=TAU*i/count,r=3.63+rnd()*2.197
     feet.push([x+cos(q-angle)*r,z+sin(q-angle)*r,.475,true])
     if(i===0||i===4)silkBearer(b,rnd,cos(q)*r,0,sin(q)*r,0xb24723,5.47,i?1:-1)
     else traveller(b,rnd,cos(q)*r,0,sin(q)*r,0x9f8360,i%2?0xcfa465:0x7c3c29,i%3!==0)
   }
   for(let s of S){
     b.box('wood',D,.943*s,.94,0,.131,.139,6.63)
     for(let v of S)b.post('wood',R,.937*s,.318,1.027*v,.096,2.656,10,.084)
   }
   b.box('wood',D,0,.811,0,2.18,.405,2.586)
   b.box('wood',R,0,1.92,0,1.95,1.887,2.15)
   for(let q of S)b.box('glaze',N,.982*q,2.144,0,.048,.97,1.658)
   roof(b,0,2.787,0,3.44,3.23,.723,.691,0x91401f,0)
   knot(b,G,[0,3.614,0],.198)
  })
 }
 // Additional scale breaks between the bays of the monumental portal.
 for(let x of [-13.4,-8.8,8.8,13.4]){
    b.box('wood',D,x,191.73,-109.64,3.14,3.52,.381)
    for(let j of S)b.post('gold',BZ,x+j*1.54,190,-109.31,.172,3.64,9)
    b.box('gold',G,x,193.548,-109.21,3.25,.293,.26)
 }
 // A set of different-height, hand-held brocade canopies and attendants.
 // The closest party on the east stops on a level landing.
 for(let [x,y,z,length,count]of [[31,166,65,12,15],[-29,143,127,11,12],[32,119,182,18,19],[-92,190,-29,11,13]]){
   const hue=x>0?0x8b271d:0x275865
   for(let i=0;i<count;i++){
      const u=i/(count-1),X=x+length*(u-.5)+.29*sin(i*12.47)
      const Z=z+(i%2)*1.77+.68*cos(i*11.41)
      if(i===0||i===count-1)silkBearer(b,rnd,X,y+.16,Z,hue,6.34,i?1:-1)
      else if(i%7===3)walkingShade(b,rnd,X,y+.16,Z,1.462,x>0?0xb8652c:0x764029)
      else traveller(b,rnd,X,y+.16,Z,i%3?hue:0xb29d6f,i%2?0xb27324:0x443c39,i%3!==2)
      feet.push([X,Z,.522,true])
   }
 }
 b.flush(root,'朱盖 · 三班朝会')
 return pavingAccess(feet)
}
