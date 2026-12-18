// 白蛟 · 归渊. The muzzle faces -X. Each joint integrates a fixed length of
// spine so the dorsal armour cannot stretch on ascent or shear on a turn.
import {T,V,C,PI,sin,cos,sqrt,abs,pow,exp,min,max,hypot,TAU,sat,S,bell,cm,tone,curve,sections,group,Weave,skin,weights,physical} from './beasts.js'
import {rng} from './world.js'
const X=V(1),Y=V(0,1),Z=V(0,0,1),step=6,links=151,L=(links-1)*step
const sides=[-1,1]
const diameter=sections([[0,25.2],[22,31],[40,27.9],[79,24.3],[129,25.2],[184,31.7],[218,33.2],[307,30.8],[404,28.7],[520,25],[627,20],[758,14],[825,9.3],[891,2.6],[900,.24]])
const radius=s=>diameter(s)[0]
const skullPath=sections([
 [0,-54,-92,2194,.443,-.115,.047],
 [.16,-71,-57,2211,.493,-.103,.051],
 [.37,-90,-25,2225,.704,.043,.039],
 [.52,-104,-15,2239,.953,.174,-.043],
 [.68,-119,-11,2255,.94,.178,-.065],
 [.84,-141,-9,2273,.702,.023,-.054],
 [1,-169,-5,2290,.449,-.147,.037]
])
const axis=sections([[0,0,0],[42,.54,.232],[92,.067,.484],[153,-.379,.279],[209,-.653,-.302],[259,-.628,-.785],[308,-.753,-1.013],[372,-1.774,-.672],[445,-2.851,-.451],[503,-3.53,-.808],[572,-4.6,-1.216],[653,-5.913,-.961],[745,-6.431,-.574],[823,-6.918,-.257],[900,-8.45,-.997]])
const alignment=Array.from({length:links},(_,j)=>axis(j*step))
export function carriage(u){
 const [x,y,z,yaw,pitch,roll]=skullPath(u)
 const centre=V(x,y,z),q=[],loc=[]
 const e=new T.Euler(),dir=V(),base=V(),last=V()
 for(let i=0;i<links;i++){
   const s=i*step,U=u-s/510,[a,b]=alignment[i],tail=S(10,124,s)
   const lead=skullPath(U)
   let arc=a+.16*sin(4.6*U+.8)+.062*cos(s*.014-6.31*u)
   let yawA=arc+(lead[3]-arc)*(1-S(18,112,s))
   let pitchA=b+(.14*cos(U*4.83-.18)-.026)*tail
   pitchA+=(lead[4]-pitchA)*(1-S(12,82,s))
   const tilt=lead[5]*(1-tail)+tail*(.129*sin(3.7*U)+.095*sin(.026*s-4.73*u))
   let rot=new T.Quaternion().setFromEuler(e.set(tilt,yawA,pitchA,'YZX'))
   q.push(rot);dir.copy(X).applyQuaternion(rot)
   if(i)base.addScaledVector(last.add(dir).normalize(),step)
   loc.push(base.clone());last.copy(dir)
 }
 return {centre,q,loc}
}


import {finish,pebble} from './beasts.js'
const ice=0xe5e5cf,pearl=0xcddad2,ash=0x849a9a,ink=0x183439,deep=0x17292e,teal=0x47747b,bone=0xe8d5a3,brass=0xbc8d51
function hide(name,r,k=0){
 const m=physical('沉江 · '+name,r,k===2?.09:.022)
 return finish(m,'flood-'+name,{
  declarations:pebble,
  colour:`
   vec3 drP=naturalP;
   vec2 qr=vec2(drP.x+drP.z*.286+.079*drP.y,drP.y*.936-drP.z*.667);
   float tideD=.517*layerN(qr*.117)+.307*layerN(qr*.313)+.176*layerN(qr*.749);
   float trailD=layerN(qr*vec2(.109,1.071)+tideD*1.67);
   float biteD=layerN(qr*2.156+trailD*.294);
   float drPx=max(length(dFdx(drP)),length(dFdy(drP)));
   vec3 cellD=hatch((qr+vec2(layerN(qr*.199),tideD)*.657)*${k===2?'.41':k===1?'.517':'.659'});
   float drMask=1.-smoothstep(.32,1.13,drPx);
   float joinD=1.-smoothstep(.014,.083,cellD.x);
   float scaleD=(.73+.34*cellD.z+.23*smoothstep(.08,.31,cellD.x)-.202*joinD);
   float mottled=.441*tideD+.347*trailD+.212*biteD;
   float fadeD=1.-smoothstep(.44,.814,mottled);
   diffuseColor.rgb*=mix(vec3(.44,.598,.613),vec3(1.317,1.227,1.044),smoothstep(.186,.803,mottled));
   diffuseColor.rgb*=mix(1.,scaleD,${k===0?'drMask*.727':k===1?'drMask*.33':'drMask*.53'});
   diffuseColor.rgb*=1.-.323*smoothstep(.631,.721,biteD)*smoothstep(.384,.668,tideD)*drMask;
  `,
  normal:`
   roughnessFactor=clamp(roughnessFactor+.197*(tideD-.47)+.092*(trailD-.58)+.089*joinD,.263,.789);
   normal=etchNormal(normal,-vViewPosition,((scaleD-.9)*${k===0?'.297':'.129'}+biteD*.092+trailD*.099)*drMask);
  `,
  light:`
   float waterD=clamp(.51+.51*dot(geoN,normalize(vec3(-.45,-.24,.8))),0.,1.);
   float rimD=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.86);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.146,.238,.271)*(.16+.596*waterD)+vec3(.142,.111,.076)*max(0.,-geoN.x));
   reflectedLight.indirectSpecular+=vec3(.117,.177,.198)*rimD*(.265+.77*waterD)*(.415+.671*tideD);
   float overhangD=clamp(.5+.5*dot(geoN,normalize(vec3(-.62,.79,-.43))),.0,1.);
   float keyD=smoothstep(.38,.97,overhangD);
   reflectedLight.indirectDiffuse*=.783+.264*overhangD;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.29,.198,.119)*keyD;
   reflectedLight.indirectSpecular+=vec3(.471,.368,.211)*rimD*keyD*(.27+.71*tideD);
   reflectedLight.directSpecular*=.814;
  `
 })
}
// X, top, lip line and cheek radius. The length of the upper jaw, flat
// opening of the muzzle and high cheek arch are defined by the same surface.
const nose=sections([
 [-75.5,-3.7,-4.1,.21],[-74.2,1.38,-6.32,9.49],[-71,4.32,-8.45,15.42],[-66,6.9,-10,18.1],
 [-61,6.45,-9.2,18.9],[-55,3.1,-9.4,17.7],[-48,2.85,-7.35,15.8],[-41,5.1,-6.98,15.61],
 [-34,8.34,-7.7,16.7],[-26,14.8,-9.12,19.7],[-19,18.67,-9.48,22.55],[-10,21.82,-9.84,26.65],
 [1,25.15,-10.67,31.12],[10,26.17,-12.37,32.45],[20,25.9,-15.11,31.83],[33,22.67,-17.9,28.17],[42,18.9,-16.43,21.65],[50,7.68,-8.89,13.71]
])
const chin=sections([[-72.31,-14.9,-15.16,.27],[-70.99,-12.51,-18.61,9.131],[-68.3,-12.37,-20.33,13.1],[-65,-13.42,-21.73,15.7],[-58,-15.71,-21.6,16.2],[-47,-14.23,-22.45,15.12],[-32,-14.981,-23.43,16.66],[-18,-14.68,-25.43,19.98],[-7,-12.4,-27.21,24.81],[6,-9.35,-28.03,28.95],[14,-6.13,-27.45,29.2],[28,-4.87,-23.3,26.71],[42,-6.48,-18.68,18.75]])
const sPow=(v,p)=>Math.sign(v)*abs(v)**p
const warp=(x,a)=>.237*sin(a*6+x*.478)+.103*sin(a*12.73+x*1.312)+.097*sin(a*23.1-x*.686)
function valve(x,a){
 const a0=Math.acos(cos(a)),d=(x+64.56)/5.74,e=(a0-.971+.121*d)/.292
 return hypot(d*(1.+.114*e),e*(1.+.137*d))
}
function head(x,a,lower=false){
 const [h,l,r]=(lower?chin:nose)(x),c=cos(a),s=sin(a),z=abs(s),j=Math.sign(s),v=.5+.5*sPow(c,.677),k=warp(x,a)*S(-75,-72,x)
 const eye=bell(x,-10.7,9.29)*bell(c,.163,.329),lip=bell(c,-.774,.242)
 const brow=bell(x,-6.8,18.3)*bell(c,.658,.28),base=bell(x,-63,8.38)
 let y=l+(h-l)*v
 let w=r*sPow(z,.748)
 if(!lower){
   y+=brow*5.96+2.617*bell(x,-28,14.26)*bell(c,.73,.174)+base*.936*bell(c,.72,.195)
   w+=brow*3.02-3.672*eye+1.67*lip+2.77*bell(c,-.372,.329)*bell(x,-4.17,17)
   const no=valve(x,a)
   const wing=1.817*bell(no,1.164,.441)-3.383*(1-S(.14,.865,no))+.53*bell(no,1.61,.803)
   y+=wing*c;w+=wing*z
   y-=1.07*lip+.48*bell(c,.99,.075)*bell(x,-35,18.4)
 }else{
   w+=bell(c,.78,.17)*.957+1.37*bell(c,-.278,.301)*bell(x,-6,14)
   y-=bell(x,-61,8.45)*bell(c,-.962,.226)*1.42
 }
 w+=k*z;y+=k*c
 return V(x,y,j*w)
}
function snout(g,mats,rand){
 const a=new Weave(),b=new Weave(),crevice=new Weave(),teeth=new Weave(),welt=new Weave()
 const jaw=group(g,'潮汐 · 下颌'),pivot=7
 // Tip and blade surfaces are sampled separately to keep a rounded front.
 for(let under of [false,true]){
   const l=under?-72.31:-75.5,h=under?42:50
   ;(under?b:a).sheet(217,139,(u,v)=>{
     const angle=v*TAU,c=cos(angle),x=l+(h-l)*(.5-.5*cos(u*PI)),p=head(x,angle,under)
     const temple=bell(x,-6,18)*bell(c,.145,.471)
     const top=cm(ash,pearl,.14+.47*c+.23*bell(x,-55,18)),bar=bell(c,.91,.14)*bell(x,-25,29)
     let inkC=under?cm(ice,teal,.11+S(-.597,.76,c)*.43):top.lerp(C(ink),sat(.32*bar+.921*temple+.51*bell(x,12,15)*bell(c,-.27,.42)))
     if(!under){
       const iris=valve(x,angle)
       inkC.lerp(C(0x354647),1.-S(.841,1.667,iris))
       inkC.lerp(C(0x081416),1.-S(.473,.874,iris))
       let trace=abs(Math.acos(c))-.187-.029*sin(.23*x)
       let mark=bell(trace,0,.068)+.78*bell(trace,.208,.043)
       const nosebar=bell(x,-35.1,22.1)*mark
       inkC.lerp(C(0x617877),.529*nosebar)
       inkC.multiplyScalar(1.-.484*bell(x,4.13,13)*bell(c,1,.111))
     }
     let stain=under?S(.324,.879,c):S(-.584,-.919,c)
     inkC.lerp(C(0x493830),stain*.89).multiplyScalar(.858+.176*rand()+.183*sin(2.4*angle+x*.142))
     return [p,inkC]
   },true)
 }
 // A continuous mouth interior and moist folds, only a few teeth catch the light.
 // Set the throat well behind the lip. Both ends taper in ALL directions.
 // The front of the split jaw is genuinely open. Its floor travels with it.
 crevice.sheet(117,52,(u,v)=>{
   let x=-54.4+70.3*u,[,y,w]=nose(x),q=cos(v*TAU),[lower]=chin(x)
   let seal=sqrt(S(-54.401,-39,x)*S(16.,7.6,x)),open=S(-27.,-2.,x)
   let mid=.53*y+.47*lower-1.41,depth=6.363+.71*cos(v*44)*bell(x,-27,16)
   let inner=(w*(.48+.338*open)+.393*sin(1.49*x+q))*sin(v*TAU)
   return [V(x,mid+depth*q*seal,inner*seal),cm(0x170e12,0x6d3d34,.063+.591*abs(q)+.103*sin(.79*x+9*v))]
 },true)
 const tongue=new Weave()
 tongue.sheet(75,39,(u,v)=>{
    let x=-66.8+68*u,[y,,z]=chin(x),k=pow(sin(PI*u),.481)
    let q=sin(v*TAU),c=cos(v*TAU)
    let gloss=1.75*(1.-.521*bell(q,0,.16))+.071*sin(v*97.1+x*.83)
    return [V(x,y-.27+k*c*gloss,q*.657*z*k),cm(0x28131b,0x88544a,.217+.273*c+.086*sin(13*v+x*.68))]
 },true)
 tongue.mesh(jaw,'舌面',mats.throat)
 for(let s of sides){
   // The jaw hinge is covered by a wrinkled corner fold that passes
   // under both sets of lip scales. No exposed cap at the mouth corner.
   for(let j=0;j<3;j++){
      const rail=Array.from({length:23},(_,k)=>{
        let f=k/22,x=-31.+46*f,[,y,r]=nose(x)
        let z=r*(.648+.22*S(0,.684,f))+.49*sin(32*f)
        return V(x,y-1.092-1.75*j+.491*cos(f*8),s*(z-.224*j-.438*cos(f*8)))
      })
      welt.strand(rail,t=>.112+sin(PI*t)**1.33*(1.257+1.831*t),(t,a)=>cm(0x382f2d,0x576965,.22+.243*S(.36,.719,t)+.15*cos(a)),38,12)
   }
   const gum=Array.from({length:30},(_,i)=>{
     let x=-66.47+i*2.399,[,y,r]=nose(x)
     return V(x,y+.23,s*.825*r)
   })
   welt.strand(gum,t=>.092+1.18*sin(t*PI)**.681,(u,a)=>cm(0x382323,0x734945,.29+.27*cos(a)),56,9)

   const side=(x,t)=>head(x,s*Math.acos(t),false)
   const pinch=(x,t)=>head(x,s*Math.acos(t),true)
   for(let i=0;i<17;i++){
    let x=-69.41+3.12*i+rand()*.627,[,y,w]=nose(x)
    let len=1.431+2.519*rand()+(i===4?6.17:i===6?2.89:i===11?2.41:0)
    let z=s*(w*.844-.72),d=i===4?2.31:1.03+.34*rand()
    teeth.strand([[x,y+2.72,z],[x-.21,y-.94,z+s*1.12],[x+.193*len,y-.59*len,z+s*1.42],[x+.46*len,y-len,z+s*1.32]],
     t=>d*pow(1-t,.68)+.012,t=>cm(0x72503d,0xf1dbac,S(.018,.69,t)),12,9,{up:Z})
   }
   for(let i of [0,1,2,4,7,10,13]){
    let x=-66.58+3.24*i,[y,,w]=chin(x),h=2+rand()*1.21+(i===2?4.1:0),z=w*s*.872
    b.strand([[x,y-2.82,z],[x-.437,y,z+s],[x+.7,y+h,z+s*2.12]],u=>.014+1.226*pow(1-u,.74),t=>cm(0x70523c,ice,t),11,9,{up:Z})
   }
   for(let [obj,func,tintC,r] of [[welt,side,0x8b735e,-.691],[b,pinch,0x937d69,.711]]){
      let arc=Array.from({length:21},(_,j)=>func(-68+j*3.64,r+.064*sin(j*1.095)))
      obj.strand(arc,t=>.158+.793*sin(t*PI)**.55,tintC,70,8,{high:.76})
   }
   // Imbricated lip and jaw shields. The leading edges sit under the next row.
   for(let under of [true,false])for(let row=0;row<3;row++){
     let p=-70.5+row*1.6
     while(p<8.6){
       let w=2.17+rand()*2.46+row*.64,k=p
       const val=under?cm(ash,ice,.35+rand()*.62):cm(teal,ice,.447+rand()*.44)
       ;(under?b:a).sheet(5,6,(u,v)=>{
          let i=2*v-1,x=k+u*w+.62*(1.-i*i)+row*.51
          let ang=s*(under?1.046+row*.368+i*.21:2.159-row*.312-i*.183)
          let out=head(x,ang,under)
          out.z+=s*(1.-S(2,.3,(under?3:valve(x,ang))))*(1.004*sin(u*PI*.686)*(.89-.774*i*i)-.138)
          return [out,tone((!under&&valve(x,ang)<1.76)?0x3c4b4b:val,.50+.387*u+.121*sin(v*PI))]
       })
       p+=.926*w
     }
   }
 }
 a.mesh(g,'鼍吻 · 颧骨',mats.hide)
 b.mesh(jaw,'卷鳃 · 下颚',mats.hide)
 crevice.mesh(g,'颌隙',mats.throat);teeth.mesh(g,'错齿',mats.horn);welt.mesh(g,'唇褶',mats.soft)
 jaw.position.x=pivot
 for(let o of jaw.children)o.position.x=-pivot
 return jaw
}


// Socket, eyelid, iris and rostral valve are modelled as recessed curved surfaces.
function look(g,mats,rand,gaze){
 const orbit=new Weave(),cornea=new Weave(),hood=new Weave()
 const limbus=finish(physical('烛照 · 虹膜',.219),'oculus',{
    uniforms:{jiaoLook:gaze},
    declarations:'uniform float jiaoLook;',
    colour:`
      vec2 qI=markUV;
      qI.x+=.476-.557*jiaoLook;
      qI.y-=.08+.167*jiaoLook;
      float angleI=atan(qI.y,qI.x);
      float distI=length(qI);
      float fleckI=.55*layerN(vec2(angleI*29.,distI*4.1))+.45*layerN(vec2(angleI*11.,distI*5.43));
      float goldI=smoothstep(.17,.37,distI)*(1.-smoothstep(.68,1.049,distI))*(.44+.81*fleckI);
      float pupilI=1.-smoothstep(.91,1.1,length(qI*vec2(4.187,.933)));
      vec3 cI=mix(vec3(.24,.093,.009),vec3(1.0,.56,.098),goldI)*(.62+.421*fleckI);
      cI=mix(cI,vec3(.037,.022,.008),smoothstep(.878,1.187,distI));
      cI=mix(cI,vec3(.007,.014,.014),pupilI);
      float lightI=1.-.57*smoothstep(.16,.94,markUV.y);
      diffuseColor.rgb=cI*lightI;
      totalEmissiveRadiance+=cI*lightI*vec3(1.78,1.421,.873);
      float glintI=length((qI-vec2(-.354,.404))*vec2(.67,1.));
      totalEmissiveRadiance+=vec3(4.83,5.73,5.14)*(1.-smoothstep(.049,.177,glintI));
    `
 })
 for(let s of sides){
    const P=(x,y,z)=>V(x,y,s*z)
    function rim(a,r,extra=0){
       let t=cos(a)*r,j=sin(a)*r,dx=7.89*t
       let h=(j>0?2.893:3.69)*j
       let dy=2.53*t+h-.19*t*t
       return P(-11.78+dx,8.29+dy,25.32+.414*dx+.019*dy-.0161*dx*dx-.056*dy*dy+extra)
    }
    orbit.sheet(14,68,(t,v)=>{
      let u=t*1.641,a=TAU*v
      let p=rim(a,u,.84-2.63*t*t+.942*sin(PI*t))
      return [p,cm(0x0b1d20,0x536563,S(.54,1,t))]
    },true)
    cornea.sheet(27,84,(u,v)=>{
      const a=v*TAU
      return [rim(a,u,3.47-2.484*u*u),0xc99f5e,u*cos(a)*2.031,u*sin(a)*.907+.476*u*cos(a)]
    },true)
    for(let i=0;i<3;i++){
       const circle=Array.from({length:37},(_,j)=>rim(j*TAU/36,1.003+.179*i,1.324-.354*i))
       hood.strand(circle,(t)=>.331+.376*(i===0?1:.65)+.462*(.5+.5*sin(t*TAU)),(u,a)=>cm(0x222c2a,i===1?ash:0x98835a,.36+.21*cos(a)+.087*sin(u*91)),68,9)
    }
    // Iris hood slopes upward from the inner canthus, leaving a narrow patch of gold.
    const crest=[P(-29,8.9,14.53),P(-21,9.8,20.36),P(-14.86,12.39,24.57),P(-5,16.16,28.78),P(4.1,19.41,29.64),P(14,22.74,34.11),P(28.4,26.97,36.12),P(41.85,32.65,37.71)]
    hood.strand(crest,t=>.154+4.597*pow(sin(PI*pow(t,.716)),.87),(u,a)=>cm(ink,0xc8d4bd,.47+.452*cos(a)+.051*sin(43*u)),52,17,{high:.828,profile:(u,a)=>1+.084*cos(a*5+u*2)+.073*sin(u*41)})
    for(let j=0;j<6;j++){
       let q=j/6,h=1.11+rand()*2.39
       const p=curve(crest).getPoint(.139+.089*j)
       hood.strand([p,p.clone().add(P(3.8,h,1.6)),p.clone().add(P(7.1+q*6,h*1.78,3.11)),p.clone().add(P(10.23+q*10,h*2.5+3*q,4.23))],u=>.03+2.78*(1-u)**.88,(u,a)=>cm(ink,ice,.169+u*.66+.119*cos(a)),21,11,{wide:.651})
    }
    for(let j=0;j<4;j++){
      let y=3.99-j*2.17
      let row=[P(-21,y,19),P(-14,y-1.38,23.9),P(-5,y-.43,28.59),P(3,y+2.54,32.43),P(14+j*5,y+6.87-j*1.23,32.6+j*.63),P(32+j*4,y+14-j*3,35.6)]
      hood.strand(row,u=>.099+(.967+1.046*rand())*sin(u*PI)**.682,(u,a)=>cm(ink,j===0?0x8faa9f:ash,.57+.253*cos(a)+.15*sin(u*12)),32,10)
    }
    // Raking bridge plating.
    for(let j=0;j<7;j++){
       const x=-53.7+j*4.13,y=nose(x)[0],p=head(x,s*.56),k=.81+rand()*.386
       hood.strand([p.clone().add(P(0,-1,0)),p.clone().add(P(1.72,1.23,.75)),p.clone().add(P(6,4.23,1.75)),P(x+9.124,y+3.71+1.72*k,8.86+s*.17)],t=>.05+2.34*(1-t)**.71,(t,a)=>cm(teal,ice,.31+.539*t+.11*cos(a)),18,11)
    }
    // Flank crest continues into the nasal fold. The airway is depressed
    // directly into the upper jaw, so the inside cannot float above it.
    for(let i=0;i<2;i++){
       const rail=Array.from({length:16},(_,j)=>head(-58.54+j*1.87,s*(.853+i*.207-.263*j/15)))
       hood.strand(rail,t=>.021+(1.02+.52*i)*sin(PI*t)**.727,(t,a)=>cm(teal,pearl,.261+.38*t+.124*cos(a)),26,11)
    }
 }
 orbit.mesh(g,'眼窝',mats.soft);hood.mesh(g,'卧眉 · 额甲',mats.hide)
 cornea.mesh(g,'凝睇 · 竖瞳',limbus)
}


// A single swept flood-dragon horn. The twin fins at the temple are flexible
// armour. Horn lamellae, amber wear and hair bundles share directions, not copies.
function crown(g,mats,rand,clock){
 const ridge=new Weave(),fans=new Weave(),fine=new Weave(),cable=new Weave()
 const main=[[-4,14.3,0],[4,29,.4],[12,37.67,.48],[23,43.61,.01],[38,48.9,-1.001],[56,54.62,-.9],[71.1,63.223,.2],[77.3,71.929,.68]]
 const flute=(t,a)=>1.+.072*cos(11*a+.41*sin(t*7))+.051*cos(5*a-2.14*t)+.039*sin(131*t+sin(a*3))*pow(1-t,1.03)
 const enamel=(u,a)=>cm(0x3a4743,0xe4c38c,.176+.746*u+.123*cos(a*11-u*.62)+.078*cos(a*3.14+u)+.056*sin(u*77.49))
 for(let s of sides)for(let j=0;j<6;j++){
    let x=-18.63+j*4.08
    ridge.strand([V(x,nose(x)[0]-4.169,s*(4.78+j*.728)),V(x+5.68,nose(x)[0]+.68,s*(6.41+j*.569)),V(x+13.7,nose(x)[0]+4.78,s*(8.14+j*.849)),V(x+23.4,nose(x)[0]+7.86,s*(6.82+j*.93))],
        t=>.05+(3.49-j*.101)*pow(1.-t,1.24),(t,a)=>cm(teal,0xdac591,.33+.36*t+.26*cos(a)),22,11,{wide:.817})
 }
 ridge.strand(main,u=>.048+9.75*pow(1.-u,1.22),enamel,101,40,{high:.987,wide:.749,profile:flute})
 for(let k=0;k<5;k++){
    const p=curve(main).getPoint(.14+.05*k)
    ridge.strand([p.clone().add(V(-5,-4.84,0)),p.clone().add(V(-3.7,5.17,0)),p.clone().add(V(-.51,7.62,0)),p.clone().add(V(3.97,9.83-k*.683,0))],t=>.06+(3.49-k*.517)*(1-t)**.9,enamel,17,13,{wide:.56,profile:flute})
 }
 for(let s of sides){
   const P=(x,y,z)=>V(x,y,s*z)
   const fins=[P(5,8,21.4),P(17.59,14.68,31.97),P(32.91,22.47,40.46),P(47.96,24.33,48.31),P(68,27.8,54.71),P(81.33,36.87,58.91)]
   ridge.strand(fins,t=>.071+5.236*pow(1-t,1.088),enamel,67,21,{wide:.67,profile:flute})
   // Sweep the zygomatic edge into five distinct overlapping, sharp gill leaves.
   for(let i=0;i<6;i++){
     const o=5-i*3.8,h=18-i*5.58
     const blade=curve([P(-5+i*1.394,o,24.05),P(12,o+4,33.17),P(29+rand()*5,o+7,38.93),P(48+rand()*9,h+1.23,42.7),P(66+rand()*16,h+4.89-i*1.764,44.43+4*rand())])
     let W=5.36+.83*rand()
     const col=cm(teal,ice,.526*rand()+i*.072)
     fans.sheet(28,9,(u,v)=>{
        let f=v*2-1,b=sin(pow(u,.763)*PI)**.98
        let p=blade.getPoint(u)
        p.y+=W*f*b;p.z+=s*(.611+2.876*(1.-abs(f)))*b
        p.x+=f*3.94*b
        return [p,cm(col,ice,S(.69,1,u)*.591+.168*abs(f)).multiplyScalar(.59+.427*(1-abs(f))+.148*v+.093*sin(u*27-v*.414))]
     })
     let y=12.71-6.61*i
     ridge.strand([P(8,y*.68,25.33),P(13,y+.97,32.95),P(23,y+3.37,35.786),P(34+i*2.01,y+3.96,39.17),P(45+i*3.87,y+8.12,41.67)],t=>.031+4.29*pow(1-t,.924), (t,a)=>cm(deep,ice,.28+.157*cos(a)+.468*t),27,12,{high:.9,wide:.74})
   }
   // Long barbels have a stiff root, then sweep away in the stream.

   const bristle=[P(-58.62,-3.93,14),P(-73.63,-3.71,26.51),P(-98.2,-4.96,36.76),P(-115,-13.47,48.56),P(-131.4,-21.66,51.74),P(-149.98,-27.1,60.46),P(-163.31,-14.32,67.12),P(-164.561,5.51,68.43)]
   if(s<0){
     bristle[2].y+=5.3;bristle[3].y+=22.5;bristle[4].y+=47.2;bristle[5].y+=63.9;bristle[6].y+=51.4;bristle[7].y+=18.6
   }
   cable.strand(bristle,t=>.032+1.317*(1-t)**1.239,(t,a)=>cm(0x988757,ice,.263+.537*t+.172*cos(a)),88,13)
   cable.strand([P(-67,-7.7,12),P(-81,-15.716,19.8),P(-87,-25.73,26.85),P(-84,-37.73,27.46),P(-67,-48.81,32.71),P(-48,-52.07,38.77)],t=>.036+.849*pow(1.-t,1.04),(t,a)=>cm(ash,ice,t),38,8)
   // Guard locks flow in masses. Use many thin irregular fibrils at their margins.
   for(let b=0;b<26;b++){
     let isBeard=b<7,top=b>=18
     let x=isBeard?-56+5.11*b:top?11+rand()*29:12+rand()*22
     let y=isBeard?-22.62:top?18.12+4.52*rand():-19.68+(b-7)*3.32
     let z=isBeard?10.28+rand()*4:top?7.5+rand()*13.5:25.2+rand()*4
     let gap=isBeard?9.3+rand()*16:3+rand()*16
     let reach=isBeard?43+rand()*50:50+rand()*72
     let fly=isBeard?-32+rand()*15:top?14.18+rand()*17.8:y*.76-3.76
     const crest=isBeard?cm(pearl,ice,rand()):cm(0x284f56,pearl,rand()*.837)
     let phase=rand()*TAU,side=s*(y*.19+rand()*9.29)
     const field=(t,r,h,d)=>P(x+reach*pow(t,1.123)*r,y+fly*sin(t*1.73)-gap*sin(PI*t)*(isBeard?1:-.49)+h*(1+t)+t*(3.41*sin(phase+8*t)+.913*cos(t*14.39)),z+gap*t+.39*gap*sin(PI*t)+side*t+d+1.83*cos(phase+t*5.67))
     for(let j=0;j<10;j++){
       let r=.681+rand()*.577,dy=(rand()-.5)*5.42,dz=(rand()-.5)*7.69,bright=.721+.43*rand()
       let thick=j?.111+rand()*.331:isBeard?1.067:1.626
       fine.strand(Array.from({length:8},(_,i)=>field(i/7,r,dy,dz)),u=>.012+thick*pow(1-u,1.326),(u,a)=>cm(crest,pearl,.51*u*u).multiplyScalar(bright*(.55+.39*u+.169*cos(a))),j?20:26,j?5:8,{wide:j?.83:.73})
     }
   }
 }
 ridge.mesh(g,'独角 · 玄玉与角质',mats.horn)
 fans.mesh(g,'鳃扇 · 锋叶',mats.scale)
 function ebb(o,weight,freq){
   const deform=m=>{
     let org=m.onBeforeCompile,base=m.customProgramCacheKey()
     m.customProgramCacheKey=()=>base+'-rill-'+weight
     m.onBeforeCompile=function(k,r){
       org.call(this,k,r)
       k.uniforms.jFlow=clock
       k.vertexShader='uniform float jFlow;\n'+k.vertexShader.replace('#include <project_vertex>',`
          float drTail=uv.x*uv.x;
          float wav=jFlow*${freq.toFixed(2)}-uv.x*5.29+position.z*.026;
          transformed.y+=${weight.toFixed(2)}*drTail*(sin(wav)+.284*sin(wav*2.174));
          transformed.z+=${weight.toFixed(2)}*drTail*(cos(wav*.72)*.67+.22*sin(wav*2.16));
          #include <project_vertex>
       `)
     }
   }
   o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
   deform(o.material);deform(o.customDepthMaterial)
 }
 ebb(cable.mesh(g,'感潮 · 长须',physical('须根 · 玉髯',.54)),9.33,2.384)
 ebb(fine.mesh(g,'逆风 · 鬃羽',physical('解水 · 鬃',.68)),6.227,3.441)
}


function armour(root,sk,mats,rand){
 const field=new Weave(),scales=new Weave(),fin=new Weave(),boneFin=new Weave()
 function side(s,a,e=0){
    const r=radius(s),v=1.+.097*bell(s,212,74)+.062*sin(s*.019)
    const t=1.+.037*cos(s*.028)
    const heft=.48*bell(s,171,36)*cos(a*3+.17)+.218*sin(7*a+s*.14)+.153*sin(19*a-s*.16)
    return V(s,(v*r+heft+e)*cos(a),(t*.94*r+heft+e)*sin(a))
 }
 function sheen(x,a){
    let c=cos(a),f=.355+.258*cos(7*a+.045*x)+.152*sin(a*13-x*.036)
    const down=cm(0x2f525b,0x97b5ba,.31+.386*f+.19*cos(a*3-x*.0318))
    down.lerp(C(0x243c4c),S(.34,1,c)*.56)
    return down.lerp(C(0xe2e0c9),S(-.16,-.91,c))
 }
 field.sheet(305,59,(u,v)=>{
   let x=16+u*(L-16),a=v*TAU
   return [side(x,a,-.428),tone(sheen(x,a),.479+.158*rand())]
 },true)
 const gap=s=>max(2.46,radius(s)*.161)
 const N=34
 for(let j=0,s=23;s<L-6;j++){
   const stepX=gap(s),angle=TAU/N,skew=.043*cos(s*.041)
   for(let k=0;k<N;k++){
     let a=(k+.5*(j%2))*angle+skew+.023*(rand()-.5),h=cos(a),t=sin(a)
     let w=angle*(.655+.048*rand())
     let col=sheen(s,a).multiplyScalar((.675+rand()*.314+.103*bell(a,1.1,.499)+.084*sin(a*4.7+s*.121)+.097*sin(a*3.1-s*.062))*(1-.472*bell(s,186,27)*bell(h,.096,.62)))
     if(rand()<.044)col.lerp(C(0xbda76d),.277)
     const plate=.109*stepX*rand(),length=stepX*(1.47+rand()*.21)
     const down=S(-.62,-.913,h)
     if(down>.8)continue
     const n=s<434?5:3,m=s<434?7:4
     scales.sheet(n,m,(u,v)=>{
       let w0=2*v-1,edge=abs(w0),a0=a+w0*w*(.886+.166*sin(PI*u))
       let arc=s+length*(u*(1.-.416*pow(edge,1.98))-.425+.123*sin(a)*w0)
       let h0=(-.081+(.16*sin(piPart(u))+.198*u+.086*sin(PI*u)**2+plate*.13)*(.886-.645*edge*edge)-.063*S(.874,1.,u))*stepX
       let chip=.182*S(.77,1,u)*(.43+.51*abs(w0))
       let crest=.123*bell(w0,0,.28)
       let shade=.273+.567*S(.11,.72,u)+.097*v+chip+crest-.152*edge
       return [side(arc,a0,h0),tone(col,shade)]
     })
   }
   // A broad ventral keystone plate, wrapped around the whole underside.
   let w=.61+.036*sin(.13*s)
   scales.sheet(5,14,(u,v)=>{
     let j=2*v-1,a=PI+j*w,x=s+stepX*(1.231*u-.572+.42*j*j)
     let p=side(x,a,stepX*(.14+.11*sin(u*PI)-.086*j*j))
     return [p,tone(cm(0xeee3c6,ash,.691*j*j),.538+.48*S(.11,.67,u)+.073*cos(19*v))]
   })
   s+=stepX
 }
 // A serrated organic fin, lowered over the back, broken up at the neck.
 for(let x=31,i=0;x<L-13;i++){
    let r=radius(x),a=.056*sin(x*.091),size=.41+.267*rand()+.371*bell(x,76,66)
    let h=r*size*(.536+.458*rand()),w=r*(.522+rand()*.638),bend=rand()*4.23-1.54
    const point=side(x,a,-1.14)
    const P=(d,v,l)=>point.clone().add(V(d*w,v*h,l*bend))
    const edge=curve([P(0,0,0),P(.159,.36,.27),P(.436,.71,.62),P(.838,.842,1),P(1,1,1.14)])
    boneFin.strand(edge,u=>.032+(.07*r)*(1.-u)**.898,(u,v)=>cm(0x243e40,0xd3bb81,.08+.921*u+.076*cos(v*4)),17,7,{wide:.557})
    let light=rand()
    fin.sheet(10,6,(u,v)=>{
      let p=edge.getPoint(u),rear=side(min(L,x+(.38+.416*u)*w),a,-1.93)
      let q=pow(u,1.94)
      rear.y+=(p.y-rear.y)*q;rear.x+=(p.x-rear.x)*u;rear.z+=(p.z-rear.z)*q
      p.lerp(rear,v)
      p.z+=1.09*sin(v*PI)*sin(u*PI)
      return [p,cm(0x263d4c,0x85b1b2,S(.23,.89,u)*.621+.31*(1-v)).multiplyScalar(.741+.298*light+.127*sin(47*u-3*v))]
    })
    for(let s of sides){
       const k=side(x,.558*s,-1.703)
       let reach=(.264+.272*rand())*r
       boneFin.strand([k,k.clone().add(V(.29*w,reach*.463,reach*.344*s)),k.clone().add(V(.72*w,reach*.761,reach*.521*s)),k.clone().add(V(w,reach*.818,reach*.65*s))],u=>.04+r*.062*(1-u),u=>cm(ink,ash,u),12,6)
    }
    x+=max(4.3,r*(.274+.223*rand()))
 }
 function piPart(u){return PI*u*.839}
 for(let [g,name,m]of [[field,'玄背 · 腹肌',mats.soft],[scales,'覆水 · 叠鳞',mats.scale],[fin,'鳍幕',mats.scale],[boneFin,'鳍条',mats.horn]]){
   let geo=weights(g.form(),x=>{
      let v=sat(x/L)*(links-1),k=min(links-2,Math.floor(v))
      return [k,k+1,v-k]
   })
   skin(root,name,geo,m,sk)
 }
}
function paw(bone,s,mats,rand,rear=false){
 const g=group(bone,'探云 · 爪'),arm=new Weave(),talon=new Weave(),plates=new Weave()
 const p=(x,y,z)=>V(x,y,s*z)
 const line=curve([p(-11,6,6),p(-2,1,22),p(12,-7,37),p(25,-23,46),p(23,-34,51),p(10,-48,53),p(-1,-63,53),p(-11,-70,61),p(-21,-74,64)])
 const muscle=sections([[0,16.6],[.19,15.7],[.342,12.59],[.487,10.8],[.601,11.37],[.813,6.779],[.919,8.791],[1,7.78]])
 // Rotate each scale from the transported normal of the limb. The lamellae
 // never leave the bent elbow when it turns in the socket.
 let tangent=V(0,0,1),frames=[]
 for(let j=0;j<=145;j++){
    let t=j/145,axis=line.getTangent(t)
    tangent.addScaledVector(axis,-axis.dot(tangent)).normalize()
    frames.push({t:tangent.clone(),n:V().crossVectors(axis,tangent).normalize()})
 }
 function surface(t,a,h){
    let q=sat(t)*145,j=min(144,Math.floor(q)),up=frames[j].t.clone().lerp(frames[j+1].t,q-j),side=frames[j].n.clone().lerp(frames[j+1].n,q-j)
    let r=muscle(sat(t))[0]*(1+.069*cos(3*a+t*6.31)+.035*sin(33*t-2*a))+h
    return line.getPoint(sat(t)).addScaledVector(up,r*cos(a)).addScaledVector(side,r*sin(a))
 }
 const colour=(u,a)=>cm(0x1d3943,0x9eb5b8,.101+.127*cos(a*2-.58)+.088*sin(a*7+u*9)+.391*u)
 arm.sheet(98,32,(u,v)=>[surface(u,TAU*v,-.19),tone(colour(u,TAU*v),.72)],true)
 for(let j=0;j<22;j++)for(let i=0;i<17;i++){
   const a=(i+.5*(j%2))*TAU/17.0,base=.138+j*.03781,scale=.714+rand()*.379
   plates.sheet(4,5,(u,v)=>{
      let k=2*v-1,n=a+k*.222,t=base+u*.053*(1.-.41*k*k),l=.936*sin(u*PI*.728)
      return [surface(t,n,.075+l*(1.-.79*k*k)),tone(colour(t,n),scale*(.64+.43*u-.125*k*k))]
   })
 }
 for(let j=0;j<5;j++){
   let u=.349+.067*j,k=line.getPoint(u).add(p(3,0,5))
   arm.strand([k,k.clone().add(p(9,1.44,1.572)),k.clone().add(p(16.74-j,1.33,3.65)),k.clone().add(p(21.6-1.5*j,4.6,6.1))],t=>.02+2.632*pow(1-t,.98),u=>cm(ink,pearl,u),12,8)
 }
 for(let i=0;i<4;i++){
    const j=i-1.31,k=i===3
    let b=p(-18.53,-72.87,64),f=p(k?-10:-43.34+2.88*j*j,-84.81+j*4.2,64+12.81*j)
    let bend=p(k?-13.76:-32.3+1.97*j*j,-75.52-j*1.18,64+9.21*j)
    let form=curve([b,b.clone().lerp(bend,.62),bend,f.clone().add(p(k?-2:3,4.1,-.491*j)),f])
    let R=k?3.826:4.48
    arm.strand(form,t=>R*(1.389-.742*t+.092*cos(16.23*t)),(u,a)=>cm(0x2b4650,0x9eac99,.488+.173*cos(a)+.119*cos(u*43)),26,13)
    talon.strand([form.getPoint(.809),f,f.clone().add(p(k?1.68:-2.55,-6.1,j*.7)),f.clone().add(p(k?-1.84:-.16,-11.12,j*1.132)),f.clone().add(p(k?-7.7:6.83,-14.25,j*.644))],u=>.037+R*.815*(1-u)**.8,(u,a)=>cm(0x313a39,0xf2d392,.092+.78*u+.113*sin(3*a)),20,10)
 }
 arm.mesh(g,'沉肩 · 探爪',mats.hide);plates.mesh(g,'肘甲',mats.scale);talon.mesh(g,'钩甲',mats.horn)
 g.scale.setScalar(rear?.764:s===1?.987:.88)
 return g
}


export function whiteDragon(scene){
 const root=group(scene,'行云 · 白龙'),rand=rng(786472)
 const mats={hide:hide('颅甲',.506),scale:hide('层鳞',.517,1),horn:hide('角鞘',.465,2),soft:physical('鳞隙',.677),throat:physical('口腔',.617)}
 const clock={value:0},gaze={value:0}
 const bones=Array.from({length:links},(_,i)=>{
    const b=new T.Bone();b.name='脊序 '+i;root.add(b);b.position.x=i*step;return b
 })
 const sk=new T.Skeleton(bones,bones.map((b,i)=>new T.Matrix4().makeTranslation(-i*step,0,0)))
 const headRoot=group(bones[0],'伏渊 · 蛟首')
 const jaw=snout(headRoot,mats,rand)
 look(headRoot,mats,rand,gaze);crown(headRoot,mats,rand,clock)
 armour(root,sk,mats,rand)
 const paws=[]
 for(let s of sides){
   paws.push([paw(bones[s>0?32:30],s,mats,rand),s],[paw(bones[93],s,mats,rand,true),s])
 }
 function act(src,seconds=17+4*sat((src-81.07)/6.55),viewer){
   const u=sat((seconds-17)/4)
   let {centre,q,loc}=carriage(u)
   root.position.copy(centre)
   root.visible=!viewer||viewer.distanceToSquared(centre)<1860*1860
   for(let i=0;i<links;i++){
     bones[i].position.copy(loc[i])
     bones[i].quaternion.copy(q[i])
   }
   clock.value=seconds
   gaze.value=.064+.912*S(.207,.346,u)-.677*S(.707,.838,u)
   jaw.rotation.z=-.014+.059*S(.311,.588,u)-.054*S(.676,.941,u)+.0032*sin(4.4*seconds)
   for(let [p,s]of paws){
      p.rotation.z=(s>0?.018:.537)+.204*sin(u*4.783+s*1.57)
      p.rotation.x=s*(.108+.16*cos(4.36*u+s*.663))
      p.rotation.y=s*(s>0?-.127:-.276)+.157*cos(3.834*u)
   }
 }
 act(81.07,17)
 return act
}
