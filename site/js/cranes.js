// 丹顶鹤 · the body, throat and skull form one variable cross-section.
// Wing bones follow the length of a metre-scale arm. All surface layers share
// its skin weights, including primaries, vane edges and the lesser coverts.
import {T,V,C,PI,sin,cos,sqrt,abs,pow,exp,min,max,hypot,TAU,sat,S,bell,cm,tone,curve,sections,group,Weave,skin,weights,physical,finish,pebble} from './beasts.js'
import {rng} from './world.js'
const ivory=0xefece2,pearl=0xf6f3e9,soft=0xd9d5ca,shade=0xaaa89f,slate=0x373539,ebony=0x191a20,grey=0x6a6561
const X=V(1),Y=V(0,1),Z=V(0,0,1),sides=[1,-1]
const loft=sections([
 [-.451,.033,.004,.009],[-.414,.034,.023,.047],[-.341,.024,.047,.079],[-.263,.019,.063,.093],
 [-.152,.016,.084,.111],[-.062,.011,.106,.127],[.024,.003,.118,.128],[.119,-.006,.117,.112],
 [.17,-.009,.108,.095],[.218,-.002,.094,.076],[.255,.008,.076,.067],[.286,.019,.059,.054],
 [.33,.031,.046,.044],[.381,.041,.0398,.038],[.46,.0547,.0338,.0309],[.61,.071,.031,.0288],
 [.749,.0818,.0275,.0259],[.825,.09,.0263,.0248],[.863,.0966,.029,.02671],[.883,.102,.034,.0305],
 [.914,.108,.0427,.0364],[.937,.11,.0441,.03851],[.962,.109,.0428,.03771],
 [.981,.1055,.0361,.03299],[.996,.104,.02616,.0262],[1.009,.103,.01872,.02054],[1.021,.102,.0095,.01225],[1.028,.102,.001,.003]
])
function birdSkin(x,a,lift=0){
 const [y,h,w]=loft(x)
 const bias=S(.46,.16,x)
 const puff=.0011*cos(13*a+x*52)+.00068*sin(21*a+x*85)
 const e=lift+puff*(.731+.53*bias)*S(1.025,.981,x)
 let c=cos(a),s=sin(a)
 return V(x,y+(h+e)*c,(w+e)*s*(1.+.092*c*bias))
}
function plumage(painted=false){
 let m=physical(painted?'鹤氅 · 细绒':'鹤氅 · 叠羽',painted?.783:.815)
 return finish(m,painted?'downV3':'vaneV4',{
    declarations:pebble,
    colour:painted?`
      vec3 birdP=naturalP;
      vec2 coat=vec2(birdP.x+.127*birdP.y,birdP.y+.484*birdP.z);
      float molting=layerN(coat*42.38);
      float fleck=.68*layerN(coat*vec2(68.,411.)+.436*molting)+.32*layerN(coat*vec2(112.,833.));
      float down=.73+.192*molting+.294*fleck;
      diffuseColor.rgb*=mix(1.,down,1.-smoothstep(.005,.017,length(fwidth(coat))));
      float textile=(fleck-.5)*.00081;
    `:`
      float fv=2.*markUV.y-1.,ft=markUV.x,fl=abs(fv);
      float stroke=ft-(.351-.119*ft)*fl+.067*fv*fv+.017*sin(ft*8.39);
      float px=max(.0001,fwidth(stroke));
      float rib=1.-smoothstep(.0,max(.017,.65*fwidth(fv)),fl);
      float shaft=1.-smoothstep(.0,max(.074,fwidth(fv)),fl);
      float featherTips=smoothstep(.647,1.0,ft);
      float vane=.5+.5*sin(371.*stroke+1.4*sin(stroke*31.));
      float barb=layerN(vec2(stroke*102.56,4.03*fl));
      float cloud=layerN(vec2(stroke*23.23,3.07*fl));
      float filterN=1.-smoothstep(.009,.042,px);
      float filaments=(.13*(vane-.5)+.32*(barb-.5))*filterN+.184*(cloud-.5);
      float disperse=.925+filaments-.079*fl+.161*(fv+.12)+.127*featherTips;
      disperse*=.723+.277*smoothstep(.06,.883,ft);
      diffuseColor.rgb*=disperse*(1.-.14*shaft+.33*rib);
      diffuseColor.rgb+=vec3(.018,.017,.016)*shaft;
      float textile=.00083*filaments+.00048*rib;
    `,
    normal:`
       normal=etchNormal(normal,-vViewPosition,textile);
       roughnessFactor=.827;
    `,
    light:`
       vec3 alp=normalize(vViewPosition);
       float edgeFeather=pow(clamp(1.-dot(normal,alp),0.,1.),2.1);
       float whiteFeather=smoothstep(.041,.541,diffuseColor.g);
       float backFeather=max(.0,-dot(geoN,solarVec));
       float broadFeather=clamp(.34+.49*dot(geoN,normalize(vec3(-.216,.599,.618))),.08,1.);
       reflectedLight.directSpecular*=.246;
       reflectedLight.indirectSpecular*=.407;
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vec3(.131,.127,.114)*(.53+.45*broadFeather)
         +vec3(.273,.203,.131)*backFeather*apertureSun*(.195+.742*whiteFeather));
       reflectedLight.indirectSpecular+=vec3(.117,.131,.15)*(.063+.42*broadFeather+.282*backFeather)
            *(.298+whiteFeather*.69)*(.157+edgeFeather);
    `
 })
}
function eyelet(g,p,sc,c,n=22){
 g.sheet(n>>1,n,(u,v)=>[V(p.x+sc[0]*cos(u*PI),p.y+sc[1]*sin(u*PI)*cos(v*TAU),p.z+sc[2]*sin(u*PI)*sin(v*TAU)),c],true,true)
}
function trunk(mats,rand){
 const g=group(new T.Group(),'丹顶 · 连颈'),flesh=new Weave(),vanes=new Weave(),hard=new Weave(),eyes=new Weave()
 const list=[[-.451,-.37,8],[-.37,.318,74],[.318,.853,61],[.853,1.028,61]]
 const stations=list.flatMap(([a,b,n])=>Array.from({length:n},(_,i)=>a+(b-a)*i/n));stations.push(1.028)
 function pigment(x,a){
   let c=cos(a),j=sin(a)
   const fault=.05*sin(133*x+j*9.611)+.029*cos(a*27.-x*161)
   let mantle=S(.234,.292,x-.061*c-.0043*abs(j)+fault*.156)
   let nape=S(.454,.697,c+.269*bell(x,.879,.088)+fault-.473*S(.89,.946,x))
   const wing=bell(x,.038,.266)*S(-.3,.54,c)
   let body=cm(soft,pearl,.58+.282*c+.07*sin(x*57+4*j)).multiplyScalar(1.-.37*wing)
   let throat=cm(ebony,0x514c43,.326+.193*sin(x*24+a*4)+.127*abs(j))
   const crown=S(.787,.89,c+fault*.4)*S(.885,.902,x)*S(.986,.971,x)
   body.lerp(throat,mantle*(1.-nape))
   body.lerp(C(0x242126),S(.925,.964,x)*.646)
   body.lerp(C(0x9d251a),crown)
   return body.multiplyScalar(.914+.167*rand())
 }
 flesh.sheet(stations.length-1,60,(u,v,i)=>{
   let x=stations[i],a=v*TAU
   return [birdSkin(x,a),pigment(x,a)]
 },true)
 // Pectoral and scapular contour feathers are laid on the same body surface.
 for(let s of sides){
    for(let row=0;row<22;row++){
       let x=.298-row*.0296
       for(let j=0;j<17;j++){
          let a=(j+.07+rand()*.63)*PI/17*s
          let length=(.048+.053*rand())*(1+.616*S(-.1,-.34,x))
          let base=x+(rand()-.5)*.021
          let sweep=(.061+.313*rand())*s*(-cos(a)*.3+sin(a*s)*.33)
          let spread=.147+rand()*.064
          let pulse=.823+.201*rand()
          let fill=pigment(base-.031,a)
          vanes.sheet(6,4,(u,v)=>{
            let q=2*v-1,xx=base-length*u*(1.-.22*q*q),angle=a+s*spread*q*pow(max(0,sin(PI*u)),.552)+sweep*u
            const e=-.003+.0137*u-.0067*q*q+.0014*cos(6*u+q+row)
            let p=birdSkin(xx,angle,e*sat((xx+.46)/.094))
            return [p,tone(fill,pulse*(.774+.234*S(.12,.938,u))),u,v]
          })
       }
    }
    for(let i=0;i<22;i++)for(let j=0;j<6;j++){
       let x=.329+i*.0256+rand()*.0185,a=s*(.31+.389*j+rand()*.181)
       let shadeC=pigment(x,a)
       vanes.sheet(5,3,(u,v)=>{
          let q=2*v-1,b=a+.179*q*sin(PI*u)+.065*u*s
          let p=birdSkin(x-.044*u,b,(-.002+.005*u)*(1.-.59*q*q))
          return [p,tone(shadeC,.814+.223*u),u,v]
       })
    }
 }
 // Vermilion crown is a shallow patch following the bone, with irregular edges.
 flesh.sheet(58,29,(u,v)=>{
    let x=.886+.091*u,c=2*v-1,a=c*.743*pow(sin(PI*u),.473)
    let lift=(.0017+.0022*rand())*S(0,.32,u)*S(1,.81,u)*(1-.829*c*c)
    return [birdSkin(x,a,lift),tone(0x941d14,.431+.946*rand())]
 })
 for(let s of sides){
   const P=(x,y,z)=>V(x,y,z*s)
   // Eye ring, dark iris, pupil and a pinhead reflection.
   const lid=Array.from({length:25},(_,j)=>{
      const a=TAU*j/24
      return P(.962+.0105*cos(a),.1144+.0082*sin(a)-.00135*cos(a),.03695-.0023*cos(a))
   })
   hard.strand(lid,t=>.00154+.00042*sin(TAU*t),0x564539,28,8,{up:Z})
   eyelet(eyes,P(.962,.1144,.0361),[.00935,.00844,.00461],0x76411b)
   eyelet(eyes,P(.9629,.115,.0385),[.00674,.00671,.00387],0x100f10)
   eyelet(eyes,P(.9652,.1176,.04232),[.00179,.00151,.000793],0xe4ebea,13)
   // Ear patch and filament transition into the beak.
   for(let i=0;i<10;i++){
      let j=.927+rand()*.061
      hard.strand([birdSkin(j,1.7*s),birdSkin(j-.012,1.643*s,.00081),birdSkin(j-.033,1.68*s,.0016)],u=>.00061*(1-u),0x423b32,7,4)
   }
 }
 // Each half of the bill gets its own keratin edge, gape and nares.
 for(let sign of sides){
   hard.sheet(55,28,(u,v)=>{
      let a=TAU*v,upper=sign===1
      let L=1.-u,H=upper?.0163:.00937
      let x=.983+u*(upper?.193:.1919),base=.103-.0252*u-.003*sin(PI*u)
      let l=cos(a),w=(upper?.02491:.0224)*pow(L,.831)+.00029
      let p=V(x,base+sign*(.00047+H*pow(L,.816)*(.945+l)),w*sin(a))
      let split=S(-.542,-.827,l)
      let col=cm(0x58544a,0xb0a47e,.45+.33*l+.182*sin(5*u)).lerp(C(0x292622),.75*split+.21*S(.63,.96,u))
      return [p,tone(col,.912+.123*rand())]
   },true)
 }
 for(let s of sides)hard.strand([[1.017,.117,s*.01989],[1.029,.115,s*.01998],[1.05,.1115,s*.01727]],t=>.00027+.0016*sin(t*PI),0x342f28,19,7)


 // Tail coverts, paired tibiae and four streamlined toes. Feet trail with a small stagger.
 for(let j=-7;j<=7;j++){
   const f=j/7,reach=.537-.039*f*f+rand()*.027
   vanes.sheet(15,6,(u,v)=>{
      let q=v*2-1,z=.047*f+.113*f*u+q*.043*pow(sin(u*PI),.439)
      let x=-.199-(reach-.199)*u+.018*q*q*u
      let y=.059+.013*sin(u*PI)-.064*u-.018*f*f+.006*cos(3*u+f*2.376)-.006*q*q
      return [V(x,y,z),tone(pearl,.727+.19*u+.062*(1-q*q)),u,v]
   })
 }
 for(let s of sides){
    let splay=s>0?.013:-.008
    const P=(x,y,z)=>V(x+splay,y+s*.0037,s*z)
    let heel=P(-.59,-.068,.069),foot=P(-.973,-.076,.081)
    const path=curve([P(-.146,-.04,.061),P(-.271,-.042,.067),P(-.412,-.056,.061),heel,P(-.815,-.074,.073),foot])
    hard.strand(path,t=>.0066+.0162*pow(1.-t,3.1)+.0054*bell(t,.6,.031)+.0027*bell(t,1,.054),
      (u,a)=>tone(cm(ebony,grey,.135+.23*cos(a)),.839+.17*sin(314*u)),90,11)
    for(let d=-1;d<=1;d++){
       let x=-1.083+.0135*d*d
       let joint=P(x+.023,-.081-.011*d,.082+.018*d)
       hard.strand([foot,P(-1.005,-.077-.005*d,.081+.008*d),joint,P(x,-.083-.012*d,.082+.0221*d)],t=>.00043+.0047*pow(1-t,.582)+.00034*cos(16*t),0x292822,18,7)
       hard.strand([joint,P(x,-.083-.012*d,.082+.0221*d),P(x-.008,-.086-.012*d,.082+.022*d)],u=>.0016*(1-u),0x675844,7,6)
    }
 }
 flesh.mesh(g,'躯干 · 颈背',mats.down)
 hard.mesh(g,'黛足 · 鹤喙',mats.bone)
 eyes.mesh(g,'鹤瞳',mats.eye)
 vanes.mesh(g,'尾扇 · 体羽',mats.vane)
 return g
}
// Each station records leading and trailing edges, dihedral and depth. Both
// wing surfaces and the rachides below are evaluated in this coordinate frame.
const foil=sections([
 [0,.214,-.438,.019,.076],[.085,.209,-.451,.038,.063],[.157,.188,-.435,.052,.046],
 [.247,.158,-.414,.063,.035],[.378,.149,-.385,.074,.026],[.489,.188,-.34,.086,.021],
 [.592,.217,-.284,.093,.0167],[.698,.203,-.236,.098,.0119],
 [.806,.168,-.195,.099,.0081],[.936,.126,-.161,.091,.0048],
 [1.033,.080,-.106,.089,.003],[1.206,.037,.011,.116,.001]
])
function wingPoint(s,z,k,face=1,lift=0){
   let [l,t,y,h]=foil(z),x=l+(t-l)*k
   let limit=.64-.318*S(.186,.817,z)
   let d=sat(k/limit),thick=pow(4*d*(1.-d),.587)*h*(1.31-.67*d)
   let bulge=.038*(1-S(.091,.934,z))+.012
   let arc=y-.091*k*(1-.71*S(.3,1,z))+bulge*sin(PI*k)
   return V(x,arc+face*(thick+lift),z*s)
}
const joints=[.028,.077,.127,.216,.307,.392,.492,.581,.669,.756,.866,.974,1.115,1.23]
function hingeIndex(x,y,z){
 let d=abs(z)-.049*max(0,-x)
 let i=1
 while(i<joints.length-1&&joints[i]<d)i++
 return [i-1,i,sat((d-joints[i-1])/(joints[i]-joints[i-1]))]
}
function flightSurface(s,rand){
 const vanes=new Weave(),arm=new Weave(),shafts=new Weave()
 arm.sheet(78,46,(u,v)=>{
   let z=.022+.873*u,a=v*TAU,span=.64-.318*S(.186,.817,z)
   let d=(.5-.5*cos(a))*span,b=sin(a)>0?1:-1
   let p=wingPoint(s,z,d,b)
   let tuck=S(.709,.895,z)
   p.y-=d*.027*tuck
   return [p,tone(soft,.732+.174*sin(a)+.084*rand()+.15*S(.049,.287,z))]
 },true)
 function plume(ax,az,bx,bz,width,col,opt={}){
   let {face=1,cover=false,curl=.008,kink=.018,round=.36,lift=.002,angle=.2,n=12,m=6,shaft=false,flare=false}=opt
   let dx=bx-ax,dz=bz-az,f=1/hypot(dx,dz),nx=dz*f,nz=-dx*f
   let r=rand(),accent=.896+.146*rand(),slot=rand(),split=.51+rand()*.41
   const F=(u,v)=>{
     let b=2*v-1,k=sin(PI*u),tip=pow(max(.000091,sin(PI*u**1.328)),round)
     let fray=(slot>.32&&b>.69&&abs(u-split)<.029)?.24:0
     let w=width*(.012+.988*tip)*(1.-fray)*(1+angle*b-.039*sin(54*u+7*b))
     const shift=w*b+kink*k
     const z=az+dz*u+nz*shift,x=ax+dx*u+nx*shift
     let [l,t,h]=foil(z),q=(l-x)/(l-t)
     const p=wingPoint(s,z,q,face)
     const eng=cover?1:S(.741,.392,z)
     let camber=(1-b*b)*width*.128*k
     let twist=curl*u*u+width*.24*b*u+(.0037+.0022*r)*sin(PI*u)+.0017*sin(7*u+.73*r)
     // The distal vane fans out beyond the body of the wing.
     let free=h-.032-.027*u+twist+.0087*cos(6*u+1.27*r)
     let edge=(1.-eng)*S(.603,.949,z)
     p.y=p.y*(1-edge)+free*edge
     p.y+=face*((lift+.0037*u+camber-.0011*b*b)+twist*.55*eng)
     return p
   }
   vanes.sheet(n,m,(u,v)=>{
     let p=F(u,v),b=2*v-1
     let stroke=.617+.312*S(.16,.822,u)+.054*v-.094*b*b
     let c=tone(col,accent*stroke)
     if(flare)c.lerp(C(0x635e53),.078*S(.72,.99,u)*abs(b))
     return [p,c,u,v]
   })
   if(shaft){
     let line=Array.from({length:11},(_,j)=>F(.037+j*.088,.503))
     shafts.strand(line,t=>.00014+(.00098+.00029*r)*pow(1.-t,1.09),u=>cm(col,0xc7ba9c,.34-.233*u),17,5)
   }
 }
 // Black secondaries, beneath the long white primaries of Grus japonensis.
 for(let i=0;i<19;i++){
   let d=i/18,z=.075+.487*d,tip=.121+.472*d
   let x=foil(tip)[1]+.026*(rand()-.5)-.024*sin(d*PI)+.00831*sin(26.18*d)
   let c=cm(0x30343d,0x716b63,.169+.538*rand()+.17*S(.18,0,d))
   plume(.045+.034*d,z,x,tip,.0323+rand()*.003,c,{curl:.009*rand(),kink:.009,shaft:true,n:25,m:8,lift:.0001})
 }
 const tips=[[-.315,.617],[-.318,.676],[-.307,.742],[-.283,.813],[-.253,.887],[-.221,.972],
   [-.206,1.019],[-.149,1.104],[-.083,1.166],[-.015,1.204],[.074,1.152],[.139,1.105],[.168,1.008]]
 for(let j=0;j<tips.length;j++){
   let t=j/(tips.length-1),[x,z]=tips[j],a=cm(soft,pearl,.261+rand()*.73)
   let w=.0416+.0122*sin(PI*t)-.0091*S(.64,.96,t)
   plume(.087+.062*sin(PI*t),.493+.244*t,x,z,w,a,{shaft:true,angle:-.096,kink:.036-.022*t,curl:.021+.023*S(.26,.88,t)+.0115*sin(j*1.71),lift:.0012+.004*t,round:.438,n:32,m:10,flare:true})
 }


 // Both faces carry their own coverts. Conceal the long bones with overlapping
 // feather tracts. The innermost layer continues on to the breast.
 for(let face of sides){
   for(let row=0;row<6;row++){
     let n=[26,31,33,36,41,47][row],front=[.253,.166,.081,.028,.008,.003][row],rear=[.716,.541,.401,.276,.177,.089][row]
     for(let i=0;i<n;i++){
       let t=(i+rand()*.78)/n,z=.063+.712*t
       let R=rear*(.954+.082*rand())*(1.-.273*S(.61,.762,z))
       const tip=z+.036+.141*pow(t,2.508)*(1.-row*.094)
       let from=wingPoint(s,z,front),to=wingPoint(s,tip,R)
       let W=(.0295-.0023*row)*(.938+.197*rand())*(1.+.245*S(.56,.841,z))
       let lift=.0035+.00179*row+.00139*cos(i*1.371)+.0016*rand()
       let a=cm(0xaea899,pearl,.562+.333*rand()+.133*(row/5))
       plume(from.x,z,to.x,tip,W,a,{face,cover:true,kink:.003+.004*rand(),curl:.002*rand(),lift,round:.493,angle:.07,n:row<2?15:10,m:6})
     }
   }
   // Scapular and axillary feathers cover a shoulder that flexes up to the full stroke.
   for(let k=0;k<3;k++)for(let i=0;i<13;i++){
     let t=i/12,z=.029+.155*t,x=.161-.091*k
     let p=wingPoint(s,z+.069+.069*t,.54+.103*k)
     plume(x,z,p.x-.008*rand(),abs(p.z),.034,cm(soft,pearl,.54*rand()),{cover:true,face,kink:.022,curl:.01,n:12,lift:.006+k*.0021})
   }
 }
 // Small alula on the leading edge.
 for(let j=0;j<4;j++){
    plume(.187,.514+j*.017,.151-.031*j,.742+.013*j,.024,pearl,{face:1,cover:true,lift:.014,curl:.017,kink:.005,round:.482})
 }
 return [arm,vanes,shafts].map(w=>weights(w.form(),hingeIndex))
}
function articulation(bird,s,parts,mats){
 const bind=joints.map(z=>V(.067,.06,s*z))
 let bones=bind.map((p,i)=>{
   let b=new T.Bone();b.name='鹤翼 '+s+' · '+i;b.position.copy(p);bird.add(b);return b
 })
 let sk=new T.Skeleton(bones,bind.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)))
 ;['臂翼 · 迎风缘','列羽 · 指羽','羽轴'].forEach((n,j)=>skin(bird,n,parts[j],[mats.down,mats.vane,mats.bone][j],sk))
 let e=new T.Euler(),r=new T.Quaternion(),last=new T.Quaternion(),cur=V()
 return function turn(phase,power,twist){
    cur.copy(bind[0])
    for(let i=0;i<bones.length;i++){
       let w=joints[i],d=S(.327,.969,w),easing=S(.023,.17,w)
       let arm=.169+.674*power*cos(phase)
       let wrist=d*(.064+.379*power*cos(phase-.996)+.103*sin(phase*2+.33))
       let curl=S(.797,1.17,w)*(.082+.182*power*cos(phase-1.771))
       let lift=easing*(arm+wrist+curl+twist*s*(.66+.34*d))
       let rake=s*easing*(.051-.129*d*power*sin(phase-.61))
       let roll=easing*((.159*power*sin(phase-.47)-.035)*d+.034*cos(phase+.191))
       let b=bones[i]
       b.quaternion.setFromEuler(e.set(-s*lift,rake,roll,'XYZ'))
       if(i)cur.add(V(0,0,s*(w-joints[i-1])).applyQuaternion(r.copy(last).slerp(b.quaternion,.5)))
       b.position.copy(cur);last.copy(b.quaternion)
    }
 }
}
export function herons(scene,updates){
 let root=group(scene,'御风 · 仙鹤'),rand=rng(486329)
 const mats={vane:plumage(),down:plumage(true),bone:physical('乌趾 · 角质',.537),eye:physical('点睛 · 鹤',.273)}
 const body=trunk(mats,rand),both=sides.map(s=>flightSurface(s,rand))
 const formation=[[0,0,0,1,0],[-3.141,.418,-2.892,.937,1.791],[-3.81,-.936,-4.011,.86,3.622],[-4.026,.369,2.891,.91,1.668],[-8.9,1.107,-4.57,.844,3.29],[-8.24,-.25,4.361,.972,5.315]]
 const turns=[]
 for(let [x,y,z,r,phase]of formation){
   let g=group(root,'流云 · 丹顶鹤')
   g.scale.setScalar(r)
   let mass=body.clone()
   g.add(mass)
   const skinning=sides.map((s,i)=>articulation(g,s,both[i],mats))
   turns.push(t=>{
      const dt=t-22.75
      let stroke=dt*(4.296+.164*cos(phase))+.193*sin(dt*1.984)+phase
      let amplitude=.957-.352*S(.23,.83,dt)*S(1.97,1.22,dt)
      let bob=-.036*amplitude*cos(stroke-.257)+.024*sin(dt*1.46+phase)
      g.position.set(x+.137*sin(phase+dt*.866),y+bob,z+.085*sin(dt*.692+phase))
      g.rotation.set(.047*sin(dt*.885+phase),.063*sin(dt*.784+phase+.26),.027*cos(stroke-.29)+.016*sin(2.67*dt+phase))
      g.visible=t>16&&t<34
      if(!g.visible)return
      for(let fn of skinning)fn(stroke,amplitude,.057*cos(1.665*dt+phase))
   })
 }
 updates.push(t=>{if(t>=16&&t<34)for(let turn of turns)turn(t)})
 for(let turn of turns)turn(22.75)
 return root
}
