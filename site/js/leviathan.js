/** 鲲游 · a cathedral-sized baleen whale. Body-local X follows the spine.
 * Surface, throat grooves, fin membranes, lettering and lights all share one deformation. */
import {T,B,S,PI,TAU,sin,cos,abs,pow,sqrt,min,max,G,H,BZ,CU,BLUE,Q,N,D,R,J,L,
 GL,FIRE,AMBER,tint,group,pipe,scroll,arc,loft,knot,mapped,turn,band,aster,channel,add,pt,steps,lerp,mix} from './metier.js'
const indigo=0x162631,ocean=0x233f50,belly=0xb1c9c9,
 luminous=[.194,2.667,4.01],aura=[.066,.739,1.323],milk=[.791,1.727,2.011]
const sat=t=>min(1,max(0,t)),smooth=t=>(t=sat(t),t*t*(3-2*t))
const stations=[
 [0,2.32,.19,.25],[.009,2.27,3.64,5.3],[.026,2.01,5.725,8.638],[.071,1.36,8.787,11.71],
 [.134,.97,11.83,14.71],[.192,.799,15.46,16.39],[.262,.09,18.629,18.38],
 [.35,-.789,20.926,19.75],[.459,-1.62,20.49,18.359],[.548,-1.421,17.016,14.625],
 [.695,.471,12.63,10.345],[.792,.681,9.311,6.232],[.887,.392,6.62,3.96],
 [.959,.19,3.38,3.482],[1,-.185,.827,3.373]]
// Nonuniform Hermite stations retain the round, blunt rostrum and thin caudal keel.
function eq(u){
 let j=1;while(j<stations.length-1&&stations[j][0]<u)j++
 let a=stations[max(0,j-2)],b=stations[j-1],c=stations[j],d=stations[min(j+1,stations.length-1)]
 const l=c[0]-b[0],k=sat((u-b[0])/l)
 const full=[1,2,3].map(i=>{
   let m=(c[i]-a[i])*l/(c[0]-a[0]),n=(d[i]-b[i])*l/(d[0]-b[0])
   return b[i]+k*(m+k*(3*(c[i]-b[i])-2*m-n+k*(2*(b[i]-c[i])+m+n)))
 })
 // Blunt ellipsoidal cap with a smooth normal at the pole. Radius varies with
 // sqrt(axial distance), so the waterline and lip both meet a broad front.
 if(u<.094){
   const h=smooth((u-.031)/.063),lip=max(1.e-13,u)
   full[1]=39.47*sqrt(lip/(1+6.91*lip))*(1-h)+full[1]*h
   full[2]=58.11*sqrt(lip/(1+10.43*lip))*(1-h)+full[2]*h
 }
 return full
}
const seam=u=>1.34+.639*smooth((u-.013)/.259)
function skin(u,v,d=0){
 const [Y,L,R]=eq(u),a=abs(v),w=sin(v),y=cos(v)
 const jaw=seam(u),head=1-smooth((u-.255)/.041)
 let dist=(a-jaw)*11
 let ripple=.087*cos(48*u+v*4.48)+.051*sin(u*92-v*7.1)+.04*sin(u*182+v*26)
 let grooves=smooth((a-jaw-.014)/.2)*head+.923*smooth((a-2.02)/.37)*smooth((u-.249)/.053)*(1-smooth((u-.312)/.21))
 grooves*=smooth(u/.045)
 let flutes=grooves*(.254*cos(49*v+1.279*u)-.052*cos(98*v+2.55*u))
 let lip=head*(1.016*Math.exp(-((dist-1.3)**2)*.66)-.777*Math.exp(-(dist**2)*2.3))
 let crown=(1-smooth((u-.04)/.35))*smooth(u/.05)*.53*pow(max(0,cos(17*v)),3)
 let rootX=(u-.366)/.085,rootV=(a-2.09)/.428
  const scapula=2.36*Math.exp(-rootX*rootX-rootV*rootV)
  let underArm=smooth((u-.237)/.049)*(1-smooth((u-.415)/.076))*smooth((a-1.02)/.346)*(1-smooth((a-2.762)/.25))
  let h=d+(flutes+.48*ripple*smooth(u/.071))*(1.-.937*underArm)+lip*smooth(u/.033)+.62*crown+scapula
  if(u<.241&&a<1.33){
    // Irregular sensory tubercles are part of the hide, not detached beads.
    const k=Math.round((u-.021)/.0314),o=u-(.021+.0314*k+.0053*cos(11.72*k))
    const n=Math.round((a-.07)/.411),j=a-(.07+.411*n+.051*sin(32.7*k+n*1.13))
    const rr=pow(o/(.009+.0018*cos(k*1.775+n)),2)+pow(j/(.129+.055*cos(n+k*4.34)),2)
    h+=Math.exp(-rr*1.3)*(.258+.116*sin(k*1.51+2.66*n))*smooth(u/.036)*(1.-smooth((u-.156)/.081))
  }
 return [87.24-177*u,Y+y*(L+h)+(u<.26?-.23:.0)*smooth(.3-u),w*(R+h)]
}
function pigment(u,v){
 const a=v*TAU-PI
 let scar=.091*sin(a*13+u*4)+.044*sin(83*u+a*18.31)+.026*sin(73*a+u*121)
 let low=smooth((abs(a)+.23*sin(10.6*u+.49)-1.911+scar)/.43)
 let c=mix(tint(indigo,1.13),tint(ocean,1.18),.62+.25*cos(4*a+9*u))
 let sunlight=.973+scar*.53+.051*sin(53*u+a*8)*sin(29*a-46*u)+.026*sin(214*u+a*40)*cos(88*a+u*21)
 return mix(tint(c,sunlight),tint(belly,sunlight*(.78+.11*cos(a*49+1.27*u))),low*smooth(u/.046))
}
function epigraphy(b){
 for(let s of S){
   // Three bands of calligraphic cloud seal strokes follow anatomical tension lines.
   const P=(u,v,h=.073)=>skin(u,v*s,h)
   for(let i=0;i<3;i++){
     let f=t=>P(.25+.627*t,.796+.114*i+.193*sin(t*PI*2.31+i*.419)+.133*sin(t*4.17*PI))
     pipe(b,'fire',i===1?milk:aura,f,t=>.023+sin(PI*t)**.72*(i===1?.106:.059),168,8)
   }
   const spiral=(u,v,r,a,n=1.241)=>{
     let f=t=>P(u+cos(a+t*TAU*n)*(1-t*.875)*r/177,v+sin(a+t*TAU*n)*(1-t*.875)*r/max(4,eq(u)[2]))
     pipe(b,'fire',aura,f,t=>.286-.233*t,63,9)
     pipe(b,'fire',luminous,t=>add(f(t),[0,0,s*(.187-.121*t)]),t=>.094-.054*t,58,8)
     knot(b,FIRE,f(1),.282,'fire')
   }
   spiral(.446,1.487,6.52,1.71);spiral(.586,1.43,4.25,3.9);spiral(.704,1.774,2.82,-.35)
   spiral(.286,.85,3.147,-.753);spiral(.174,1.139,1.855,1.493)
   for(let j=0;j<10;j++){
     const U=.325+j*.043,V=.496+.11*sin(j*1.5)
     const at=(x,y)=>P(U+x*.0131,V+y*.128,.273)
     const stroke=(pts,r=.153)=>scroll(b,milk,pts.map(p=>at(...p)),u=>r*(.244+.974*pow(sin(PI*u),.62)),21,'fire',7)
     stroke([[-1,.34],[-.24,.5],[0,1.13],[.23,.48],[.98,.31]])
     stroke([[.143,-1.36],[0,-.26],[0,.38]])
     if(j%2===0)stroke([[-.982,-.948],[0,-.377],[1,-.79]])
     else stroke([[-.86,-.21],[-.66,-1.21],[0,-.726],[.72,-1.134],[.92,-.241]])
     knot(b,FIRE,at(0,1.11),.255,'fire',9)
   }
   // Paired nested ridges on the chin & a necklace of scattered bioluminescent motes.
   for(let d of [0,.12]){
     pipe(b,'fire',d?milk:aura,t=>P(.036+.49*t,2.13+.219*sin(4.21*t)+d,.392),t=>.037+sin(t*PI)*.149,92,7)
   }
   for(let j=0;j<387;j++){
      let u=.042+b.rnd()*.852,a=.25+2.131*b.rnd()
      let r=.021+.122*b.rnd()**4
      if(b.rnd()<.55)a=.815+.377*sin(u*17)+b.rnd()*.251
      knot(b,j%4?milk:FIRE,P(u,a,.098),r,'fire',6)
   }
 }
}
function head(b){
 for(let s of S){
   const P=(u,v,d=0)=>skin(u,s*v,d)
   pipe(b,'glaze',0x132032,t=>P(.000012+.262*t*t,seam(.000012+.262*t*t),.474*smooth(t*t/.142)),t=>.039+.148*pow(sin(t*PI),.75),106,8)
   const eye=P(.255,1.725,.318)
   for(let j=0;j<4;j++){
     const D=j*1.28
     pipe(b,'glaze',j===0?0x274353:0x385362,t=>P(.241+t*(.021+.016*j),1.689-.071*sin(t*PI)+D*.018,.095),t=>.052+.079*sin(t*PI),29,7)
   }
   b.orb('glaze',0x0b2331,...eye,1.892,.977,.414,29,15)
   b.orb('gold',0xb1783b,...add(eye,[.18,0,.617*s]),.831,.692,.324,26,13)
   b.orb('glaze',0x01111a,...add(eye,[.19,-.051,.919*s]),.527,.459,.151,22,12)
   knot(b,milk,add(eye,[.371,.198,s*1.095]),.104,'fire')
   for(let d of S)pipe(b,'glaze',0x263b42,t=>add(eye,[(t-.5)*5.366,d*.749*sin(PI*t)+.23*cos(t*PI),s*.321]),t=>.169+.143*sin(t*PI),36,8)
   pipe(b,'fire',luminous,t=>P(.122+.181*t,1.564-.211*sin(t*6.465)+.211*t,.406),t=>.024+.106*sin(t*PI),76)
   let vent=P(.214,.11,-.231)
   b.orb('glaze',0x19323e,...vent,1.59,.351,.57,32,15)
 }
 // Upper lip and midline are swollen directly on the body mesh.
}
// Recover the exact curved side of the body at a given longitudinal
// station and height. Matched albedo and tangent frames prevent a seam
// even throughout the animated stroke.
function bodyAt(x,y,s){
   const u=sat((87.24-x)/177),[Y,L]=eq(u)
   let a=Math.acos(min(1,max(-1,(y-Y)/L)))
   let lo=.021,hi=PI-.008
   for(let n=0;n<17;n++){
     const h=skin(u,s*a)[1]
     if(h>y)lo=a;else hi=a
     a=(lo+hi)*.5
   }
   const a0=skin(u,s*lo)[1],a1=skin(u,s*hi)[1]
   if(a0>a1)a=lo+(hi-lo)*sat((a0-y)/(a0-a1))
   return {r:abs(skin(u,s*a)[2]),u,v:(s*a+PI)/TAU}
}
function attachRoot(stream,start,n,m,s){
   const a=stream.data,V=new T.Vector3(),N=new T.Vector3(),P=new T.Vector3()
   for(let i=0;i<=n*.255;i++)for(let j=0;j<=m;j++){
      const idx=(start+i*(m+1)+j)*11,t=i/n
      const {u,v}=bodyAt(a[idx],a[idx+1],s),p=v*TAU-PI
      const du=V.fromArray(skin(u+.00052,p)).sub(P.fromArray(skin(u-.00052,p)))
      const dv=N.fromArray(skin(u,p+.006)).sub(P.fromArray(skin(u,p-.006)))
      du.cross(dv).normalize()
      const norm=N.fromArray(a,idx+3)
      if(norm.dot(du)<0&&t<.065)norm.negate()
      norm.lerp(du,1.-smooth((t-.052)/.162)).normalize().toArray(a,idx+3)
      const c=pigment(u,v),weight=smooth((t-.057)/.198)
      for(let k=0;k<3;k++)a[idx+6+k]=c[k]*(1-weight)+a[idx+6+k]*weight
   }
}
function fins(b){
 for(let s of S){
   // Scalloped humpback pectorals and a true folded, notched tail.
   const P=(t,v)=>{
     // Insert the proximal end inside the shoulder. Gradually rotate the
     // cross-section: thick at the glenoid, twisted near the leading edge.
     const base=1-smooth((t-.088)/.317)
     let w=pow(.009+sin(PI*t),.599)*(.985-.251*t)+.562*base
     const l=cos(v),r=sin(v)
     const chord=10.41*w
     let x=27.477-54*t+10.514*sin(t*PI)+chord*l+sin(14*PI*t)*.816*w*pow(max(0,l),4)
     const h=3.41+1.414*(1-t)+2.113*base
     let y=-6.94-13.41*t+8.176*pow(t,3)-4.111*sin(3.647*t)
     y+=h*w*r*(1.+.134*l)-w*l*(1.377+1.606*sin(4.17*t))+.761*l*l*w
     // Blend the exposed end into the ribcage, with a broad elliptical
     // tendon at the shoulder. The root dives only a hand span into the hide.
     let z=6.788+t*(66.044+4.311*l*w)
     if(t<.415){
       const sleeve=1-smooth((t-.061)/.279)
       x+=(23.976-7.3*t+(14.124-23.123*t)*l-x)*sleeve
       y+=(-9.165-11.41*t+(8.27-18.94*t)*r-1.16*l-y)*sleeve
       const body=bodyAt(x,y,s)
       const root=body.r-.128+164.3*pow(t,2.48)
       z+=(root-z)*(1-smooth((t-.177)/.238))
     }
     return [x,y,s*z]
   }
   const gs=b.get('glaze'),start=gs.n
   loft(b,'glaze',(u,v)=>mix(tint(belly,.681+.119*cos(4.36*u)),tint(ocean,.791+.113*cos(5.1*u)),smooth((.391-u)*3.8+sin(TAU*v)*.756+.235)),(u,v)=>P(u,v*TAU),167,60,{wrap:2,rev:s===1,uv:[7,2]})
   attachRoot(gs,start,167,60,s)
   pipe(b,'fire',aura,t=>add(P(.241+.733*t,.19),[.031,.068,.05*s]),t=>.014+.112*pow(sin(PI*t),.81),100,7)
   const fluke=(t,v)=>{
    let c=pow(.017+sin(PI*(.35+.647*t)),.729)
    const chord=c*(8.632+3.728*sin(t*PI)-2.763*pow(1-t,23))
    const center=-90.86-16.146*t*t-2.351*sin(t*PI)
    return [center+chord*cos(v),.263+3.076*c*sin(v)-3.219*sin(t*PI)+7.571*t*t+cos(v)*c*2.17,s*(.031+t*37.656)]
   }
   loft(b,'glaze',(u,v)=>sin(v*TAU)<-.45?0xb2cbce:0x214e65,(u,v)=>fluke(u,v*TAU),70,36,{wrap:2,rev:s===1,uv:[4,3]})
   pipe(b,'fire',luminous,t=>fluke(t,.175),t=>.152+.186*sin(t*PI),68,8)
   pipe(b,'fire',aura,t=>fluke(t,2.915),t=>.111+.271*sin(t*PI),68,6)
   for(let j=0;j<5;j++)pipe(b,'fire',milk,t=>add(fluke(.038+.123*j+.236*t,.431+1.816*t),[0,.092,0]),t=>.026+.129*sin(PI*t),42,7)
 }
 loft(b,'glaze',indigo,(t,v)=>[-29-15*t+13*cos(v*TAU)*pow(1.013-t,.855),11.03+10.51*t,2.912*sin(v*TAU)*(1.01-t)],40,26,{wrap:2,uv:[3,1]})
}
// Four displacement bases give an independent rolling caudal wave and pectoral stroke.
// Lighting normals are amended using the derivative of each vertical displacement.
function biomechanical(obj,updates){
 const B=(x,z,j)=>{
   const u=sat((44-x)/151)
   if(j<2)return (17.1*pow(u,2.21)+1.146*pow(u,.771))*sin(4.92*u+PI*.5*j)
   return 11.8*pow(sat((abs(z)-17)/56),1.69)*sin(2.1*abs(z)/72+PI*.5*j)*smooth((x+72)/24)
 }
 let all=[]
 obj.traverse(m=>{
   if(!m.isMesh)return
   const geo=m.geometry,at=geo.getAttribute('position'),normal=geo.getAttribute('normal')
   const aa=[],bb=[]
   for(let j=0;j<4;j++){
     let ps=new Float32Array(at.count*3),ns=new Float32Array(at.count*3)
     for(let i=0;i<at.count;i++){
       let x=at.getX(i),z=at.getZ(i),ny=normal.getY(i)
       ps[i*3+1]=B(x,z,j)
       ns[i*3]=-ny*(B(x+.25,z,j)-B(x-.25,z,j))*2
       ns[i*3+2]=-ny*(B(x,z+.25,j)-B(x,z-.25,j))*2
     }
     aa.push(new T.BufferAttribute(ps,3));bb.push(new T.BufferAttribute(ns,3))
   }
   geo.morphTargetsRelative=true;geo.morphAttributes.position=aa;geo.morphAttributes.normal=bb
   geo.boundingSphere.radius+=24;m.updateMorphTargets();all.push(m)
 })
 updates.push(t=>{
   let phase=t*.852
   for(let m of all)m.morphTargetInfluences.splice(0,4,cos(phase),-sin(phase),cos(.634*t+.44),-sin(.634*t+.44))
 })
}
export function whale(scene,updates){
 let g=group(scene,'云梦 · 天河灵鲸'),b=new B(78215)
 const noseU=u=>u*u*(2.-u)
 loft(b,'glaze',(u,v)=>pigment(noseU(u),v),(u,v)=>skin(noseU(u),v*TAU-PI),398,284,{rev:false,wrap:2,uv:[15,10]})
 fins(b);head(b);epigraphy(b)
 b.flush(g,'南华 · 龙文')
 channel(g)
 g.traverse(o=>{
   if(o.material?.name==='九霄 · glaze'){
     o.material=o.material.clone();o.material.name='云鲸 · 珠母'
     o.material.side=T.DoubleSide;o.material.metalness=.139;o.material.roughness=.425;o.material.bumpScale=.039
   }
 })
 iridescence(g.children[0]);biomechanical(g,updates)
 return g
}
// Bake the footprint of the luminous furrows into adjacent skin vertices.
// Work in the animal's rest coordinates so no markings swim across the hide.
function iridescence(g){
 const skin=g.children.find(m=>m.name.endsWith('glaze')),veins=g.children.find(m=>m.name.endsWith('fire'))
 let bins=new Map(),D=2.75
 const key=(x,y,z)=>Math.floor(x/D)+Math.floor(y/D)*200+Math.floor(z/D)*40000
 let f=veins.geometry.getAttribute('position')
 for(let i=0;i<f.count;i+=4){
   let p=[f.getX(i),f.getY(i),f.getZ(i)],b=key(...p)
   if(!bins.has(b))bins.set(b,[])
   bins.get(b).push(p)
 }
 let v=skin.geometry.getAttribute('position'),field=new Float32Array(v.count)
 for(let i=0;i<v.count;i++){
   let x=v.getX(i),y=v.getY(i),z=v.getZ(i),co=key(x,y,z),dist=27
   for(let a=-1;a<=1;a++)for(let b=-200;b<=200;b+=200)for(let c=-40000;c<=40000;c+=40000){
     let arr=bins.get(co+a+b+c)
     if(!arr)continue
     for(let [u,h,d]of arr){
       let sq=(x-u)**2+(y-h)**2+(z-d)**2
       if(sq<dist)dist=sq
     }
   }
   field[i]=.642*Math.exp(-dist*2.264)+.358*Math.exp(-dist*.523)
 }
 skin.geometry.setAttribute('glowSeed',new T.BufferAttribute(field,1))
 let m=skin.material;m.userData.wild=true
 m.bumpMap=null;m.map=null;m.roughnessMap=null;m.roughness=.536;m.metalness=.008
 m.customProgramCacheKey=()=> 'whale-nacre-v2'
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float glowSeed;varying vec4 restSpace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    restSpace=vec4(position,glowSeed);
  `)
  s.fragmentShader=`
  varying vec4 restSpace;
  // Interpolate neighbouring noise planes in three dimensions. There are no
  // UV poles and the field is continuous across the base of the flippers.
  float baleen(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 at=i.xy+f.xy+vec2(37.,17.)*i.z;
    return mix(textureLod(strataNoise,(at+.5)/256.,0.).r,textureLod(strataNoise,(at+vec2(37.5,17.5))/256.,0.).r,f.z);
  }\n`+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 rest=restSpace.xyz;
   vec3 flowFold=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*rest;
   vec3 slow=vec3(baleen(flowFold*.117),baleen(rest*.159+11.47),baleen(flowFold*.229-37.26));
   vec3 poreP=flowFold+2.153*slow;
   float skinA=.44*slow.x+.28*baleen(poreP*.272)+.17*baleen(rest*.636+slow)+.11*baleen(poreP*1.461);
   float salt=.51*baleen(1.758*poreP)+.32*baleen(rest*4.053+slow)+.17*baleen(7.326*flowFold);
   float freckle=.653*baleen(7.26*poreP+salt*.46)+.347*baleen(17.827*rest);
   float blow=smoothstep(.32,.692,slow.y+.067*salt);
   float pale=smoothstep(.624,.829,skinA*.337+salt*.293+freckle*.37);
   float wrinkle=baleen(rest*vec3(.453,5.813,3.17)+slow*3.331);
   float tide=smoothstep(.184,.817,.647*skinA+.25*salt+.103*wrinkle);
   vec3 indigo=mix(vec3(.643,.747,.791),vec3(1.369,1.274,1.198),tide);
   vec3 hide=diffuseColor.rgb*indigo;
   hide=mix(hide,mix(vec3(.111,.148,.169),vec3(.374,.42,.426),blow),pale*.338);
   float scar=pow(max(0.,1.-abs(wrinkle-.589)*8.1),2.)*smoothstep(.468,.716,skinA+.133*freckle);
   hide=mix(hide,vec3(.372,.411,.436),scar*.111);
   float saltRim=smoothstep(.544,.718,salt*.529+freckle*.471)*smoothstep(.352,.729,skinA);
   hide+=vec3(.089,.086,.077)*saltRim;
   float undertone=.747+.253*sin(rest.x*.203+rest.z*.085+gildTime*1.744);
   float flank=smoothstep(-13.6,10.7,rest.y+.706*salt+2.48*skinA);
   hide*=mix(vec3(.623,.72,.789),vec3(1.054,1.089,1.082),flank);
   diffuseColor.rgb=hide;
   totalEmissiveRadiance+=pow(clamp(restSpace.w,0.,1.),1.879)*vec3(.013,.066,.098)*(.462+.923*skinA)*undertone*(.126+.875*flank);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 dFold=vec3(salt-.5,wrinkle-.5,freckle-.5);
   float pores=baleen(rest*vec3(17.,28.11,16.23)+skinA*2.93);
    float wrinkles=smoothstep(.534,.829,wrinkle);
    float wet=.272*wrinkle+.168*pores+.329*salt+.231*freckle;
    normal=normalize(normal+.066*dFold+vec3(.031,-.017,.046)*(pores-.5));
    roughnessFactor=clamp(.357+.263*wet+.034*wrinkles-.071*pale-.059*restSpace.w,.31,.612);
    diffuseColor.rgb*=.889+.166*pores+.078*freckle;
  `)
 }
 // Luminous inlays still share the physical normal, sky and directional light.
 let k=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.442,metalness:.091,side:T.DoubleSide})
 k.name='云鲸 · 灵络';k.userData.wild=true
 k.customProgramCacheKey=()=> 'moon-tide-v2'
 k.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 tattoo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntattoo=position;')
   s.fragmentShader='varying vec3 tattoo;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float lit=.554+.334*sin(tattoo.x*.157+.12*tattoo.z+1.69*gildTime);
      float current=.34+.61*layerN(tattoo.xy*.611+tattoo.z*.124);
      float wash=smoothstep(-8.,12.,tattoo.y+.921*current);
      float hollow=layerN(tattoo.zy*1.33+tattoo.x*.547);
      current*=mix(.31,1.13,smoothstep(.13,.741,hollow+.094*lit));
      vec3 vein=mix(diffuseColor.rgb,vec3(.753,.971,1.02),.34*wash*lit*lit);
      totalEmissiveRadiance+=vein*(.162+.569*wash)*(.493+.642*lit)*(.174+.684*current);
      float fae=.59+.41*layerN(tattoo.xy*9.34+tattoo.z*.714);
      totalEmissiveRadiance*=.721+.309*fae;
      diffuseColor.rgb=vein*(.017+.043*wash)*fae;
   `)
 }
 veins.material=k
}
