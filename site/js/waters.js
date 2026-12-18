import * as T from 'three'
import {traverse} from './delta.js'
import {river,bank,width,rng,smooth,shallows} from './world.js'
import {islandFront,ground,cliffFront} from './land.js'
import {boat} from './market.js'
const {sin,cos,PI,abs,sqrt}=Math,V=(...a)=>new T.Vector3(...a)
function strip(nx,ny,f){
 let p=[],uv=[],index=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   let h=f(i/nx,j/ny);p.push(...h);uv.push(i/nx,j/ny)
   let a=i+j*(nx+1)
   if(i!==nx&&j!==ny)index.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
const noise=`
 uniform float time;
 uniform sampler2D noiseMap;
 uniform sampler2DShadow worldSunDepth;
 uniform mat4 worldSunProjection;
 float waterSun(vec3 point){
   vec3 p=(worldSunProjection*vec4(point,1.)).xyz;
   float edge=smoothstep(.436,.499,max(abs(p.x-.5),abs(p.y-.5)));
   float lit=textureLod(worldSunDepth,p-vec3(0.,0.,.000031),0.);
   float other=textureLod(worldSunDepth,p+vec3(.000178,-.000117,-.000053),0.);
   return mix(.57*lit+.43*other,1.,edge);
 }
 uniform vec3 lightDir;
 varying vec3 wp; varying vec2 v;
 float n(vec2 p){
  vec2 k=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
  return textureLod(noiseMap,(k+.5+f)/256.,0.).r;
 }
 float fb(vec2 p){return .53*n(p)+.269*n(p*2.24+7.56)+.135*n(p*4.63)+.066*n(p*9.55);}
`
const vertex=`varying vec3 wp; varying vec2 v;
 void main(){wp=position;v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const riverFS=noise+`
 uniform sampler2D reflectTex,under,wakeAO,reflectionDepth,delta;
 uniform vec4 bars[12],fleet[12];
 uniform mat4 inverseMirror;
 uniform float clipN,clipF;
 uniform mat4 reflecVP;
 uniform vec2 resolution;
 uniform float realReflection;
 uniform vec4 traces[12];
 uniform vec2 oarWake[12];
 float shoreline(vec2 p,out float contact){
    contact=0.;
    float mr=length(vec2(p.x+65.68,mod(p.y+.88,3.22)-1.61));
    float wake=(.38+.4*sin(mr*19.-time*3.1+n(p*vec2(5.,11.))*2.))*exp(-mr*2.11);
    for(int i=0;i<12;i++){
      vec4 a=traces[i];vec2 delta=p-a.xy;
      float c=cos(a.w),s=sin(a.w);
      vec2 h=vec2(dot(delta,vec2(c,-s)),dot(delta,vec2(s,c)))/a.z;
      if(i<3||i==6){
        // Transform the intersection of the scull and water back from the
        // boat frame. Its blade remains submerged during the hull's roll.
        vec2 tip=p-oarWake[i];
        float r=length(tip*vec2(1.,.843));
        float curl=sin(26.*r-4.7*time+.971*sin(tip.y*7.6));
        float froth=exp(-r*3.61)*(1.39+.412*cos(14.*tip.y-time*1.41));
        wake+=.791*exp(-1.379*r)*(.53+.47*curl)+.63*froth;
        contact=max(contact,min(1.,froth));
      }
      float t=clamp(h.y*2.094,-1.,1.);
      float u=abs(t);
      float f=a.z>13.?1.48/(2.854+1.21*pow(u,4.)):.59/(1.12+.378*pow(u,4.));
      float span=(a.z>13.?.133:.147)*(1.-.117*t*t-(t<0.?.714:a.z>13.?.315:.596)*pow(u,4.))*(.41+.59*pow(sin(f*1.401),.84));
      float d=length(vec2(max(.0,abs(h.x)-span),max(0.,abs(h.y)-.473)))-min(.0,span-abs(h.x))*.021;
      float edgeD=abs(d)*a.z;
      float band=exp(-edgeD*2.5);
      contact=max(contact,band);
      wake+=band*(.47+1.28*n(5.4*p-time*.73))+.29*exp(-edgeD*1.32)*sin(12.*edgeD+time*1.15+29.*t);
      float ripple=.32*exp(-15.*abs(d))*(1.+sin(d*a.z*14.-time*2.2));
      float field=max(0.,h.y+.39);
      float v=abs(h.x)-.23*field-.055;
      float aft=exp(-abs(v)*32.)*smoothstep(-.49,-.17,h.y)*exp(-field*1.17);
      wake+=ripple+aft*(.47+.45*sin(v*96.-time*2.45))+.63*exp(-length(vec2(h.x,h.y+.44))*25.);
    }
    return wake;
 }
 vec2 waves(vec2 p){
  float t=time;
  vec2 d=vec2(0.);
  float amp=1.;float freq=.81;
  vec2 rot=normalize(vec2(.3,1.));
  for(int i=0;i<9;i++){
    float u=dot(rot,p)*freq;
    float v=u-t*(.85+sqrt(freq));
    float k=sin(v);
    d+=rot*(cos(v)*(.85+.32*k))*amp;
    freq*=1.84;amp*=.824;
    rot=mat2(-.737,-.675,.675,-.737)*rot;
  }
  return d;
 }
 void main(){
  vec3 E=cameraPosition-wp;float D=length(E);E/=D;vec2 p=wp.xz;
  float dist=1.-smoothstep(3.,81.,D);float wake=0.,contact=0.;if(realReflection>.5&&D<182.)wake=shoreline(p,contact);
  float undertow=0.,bankWhite=.0;
  if(D>112.||abs(p.y)>118.){
    // The stern is local +Z. Wave crests open at the Kelvin wake angle.
    for(int i=0;i<12;i++){
       vec4 b=fleet[i];vec2 dir=vec2(sin(b.a),cos(b.a)),pr=(p-b.xy)/b.z;
       if(dot(pr,pr)>16.)continue;
       float u=dot(pr,dir)+.438,across=abs(dot(pr,vec2(dir.y,-dir.x)));
       float dx=across-(.341*u+.031);
       float m=max(0.,u-.25);
       float arcing=abs(dx+.011*sin(18.*u)+.013*sin(16.*across+time));
       float band=(.562+.438*sin(73.*sqrt(m+.17)+54.*across-time*2.24));
       float V=exp(-arcing*28.)*exp(-.917*m);
       float stream=exp(-across*7./(.671+.63*u*u))*smoothstep(.771,1.051,u)*(1.-smoothstep(1.47,3.93,u));
       undertow+=smoothstep(-.069,.01,u)*(V*(.623+.368*band)+.32*stream*(.57+.43*band));
       float swell=abs(across-.115)-.042;
       float underBoat=1.-smoothstep(.057,.137,length(vec2(max(.0,swell),max(.0,abs(u-.45)-.39))));
       contact=max(contact,underBoat*.649);
    }
  }
  if(p.y>1390.){
    for(int i=0;i<12;i++){
      vec4 b=bars[i];
      vec2 uv=(p-b.xy)/b.zw;
      if(dot(uv,uv)>21.)continue;
      uv.x-=.238*uv.y;
      float profile=abs(uv.x)-.771-.082*sin(uv.y*6.19)-.21*sin(uv.y*3.37);
      float wave=exp(-abs(profile)*2.71)*smoothstep(-2.41,-.319,uv.y)*(1.-smoothstep(.3,2.612,uv.y));
      float aft=exp(-abs(uv.x)*1.371)*smoothstep(.27,.691,uv.y)*(1.-smoothstep(1.11,4.81,uv.y));
      bankWhite+=wave+.81*aft;
    }
  }
  vec2 wakeUV=(p-vec2(-80.,-170.))/vec2(150.,300.);
  float hasAO=smoothstep(.0,.049,min(min(wakeUV.x,1.-wakeUV.x),min(wakeUV.y,1.-wakeUV.y)));
  vec4 province=texture2D(delta,vec2(v.x,(wp.z+1740.)/3544.));
  vec4 shelter=mix(province,texture2D(wakeAO,wakeUV),hasAO);
  float wind=.58+.76*fb(p*vec2(.3,.52)-time*.113);
  float agitation=wind*(.477+.523*shelter.g);
  vec2 q=waves(p*vec2(1.91,2.18)+vec2(n(p*.37),n(p*.62-time*.115)));
  vec2 fine=vec2(fb(p*vec2(19.,81.)-vec2(1.,time*9.)),fb(p*vec2(37.,94.)+vec2(time,-time*3.4)))-.5;
  vec2 pool=q*(.011+.027*dist)+fine*vec2(.086,.123)*dist;
  vec2 eddyRot=vec2(fb(p*vec2(.026,.054)-vec2(.032,time*.191)),fb(p*vec2(.036,.022)+vec2(1.,-time*.113)))-.5;
  pool+=(1.-dist)*eddyRot*(.183+.345*bankWhite+.17*undertow);
  float tension=fb(p*.724-time*.217);
  vec2 curvature=vec2(.057*cos(5.16*p.x+1.53*p.y-time*3.81+tension*4.)+.026*cos(1.73*p.x-4.9*p.y+time*4.83),.047*cos(4.13*p.y+time*3.96+2.7*tension));
  pool+=curvature*dist*.54;
  vec3 N=normalize(vec3(agitation*pool.x+wake*.041*sin(time+wp.x*12.),1.,agitation*pool.y+wake*.065*cos(time+wp.z*13.)));
  float elevated=smoothstep(56.,295.,cameraPosition.y);
  // At aerial scale the footprints integrate the capillary waves, leaving
  // a broad reflection of walls, the stone bridge, and the true horizon.
  N=normalize(mix(N,vec3(0.,1.,0.),elevated*.56));
  vec3 L=reflect(-E,N);
  float mu=clamp(dot(E,N),.003,1.);
  float fres=.0203+.971*pow(1.-mu,4.92);
  float swirl=fb(vec2(v.x*18.,wp.z*.069-time*.167)+vec2(fb(p*.026)));
  vec3 body=mix(vec3(.011,.027,.028),vec3(.064,.101,.088),swirl);
  body*=mix(vec3(.44,.579,.675),vec3(1.026,.992,.979),shelter.b);
  vec3 horizon=mix(vec3(.195,.274,.338),vec3(.71,.794,.886),smoothstep(-.13,.44,L.y));
  if(realReflection>.5){
    // Reflection is sampled along the local optical ray, with parallax limited by geometry depth.
    vec4 rp=reflecVP*vec4(wp,1.);
    vec2 planar=rp.xy/rp.w*.5+.5;
    vec4 hv=reflecVP*vec4(L,0.);
    vec2 rayUV=hv.xy/max(.01,hv.w)*.5+.5;
    vec2 shift=clamp(rayUV-planar,vec2(-.099),vec2(.099));
    float z0=texture2D(reflectionDepth,clamp(planar,.001,.999)).r;
    vec4 P=inverseMirror*vec4(2.*vec3(planar,z0)-1.,1.);
    float depth0=length(P.xyz/max(.000001,P.w)-wp);
    vec2 uv=clamp(planar+shift*clamp(depth0/(depth0+D),.109,.996),.001,.999);
    float ma=texture2D(reflectionDepth,uv).r;
    vec4 M=inverseMirror*vec4(2.*vec3(uv,ma)-1.,1.);
    float depth=length(M.xyz/max(.000001,M.w)-wp);
    vec3 ref=textureLod(reflectTex,uv,.21+.63*(1.-dist)).rgb;
    ref=mix(ref,vec3(.459,.538,.604),ma>.999?0.:.739*(1.-exp(-.000229*depth)));
    float edge=max(abs(planar.y-.5),abs(planar.x-.5));
    horizon=mix(horizon,ref,1.-smoothstep(.486,.532,edge));
    vec3 transmitted=refract(-E,N,1./1.333);
    vec2 dst=gl_FragCoord.xy/resolution;
    vec2 disp=vec2(dot(transmitted,vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)),transmitted.y);
    vec4 bed=texture2D(under,clamp(dst+disp*.014*dist+N.xz*.037,.001,.999));
    float path=clamp((bed.a-D)*1.3,0.,9.);
    vec3 decay=exp(-path*vec3(1.89,.94,1.255));
    body=mix(body,clamp(bed.rgb,vec3(.0),vec3(.619)),decay*.75*smoothstep(.02,.213,path));
  }
  float edge=min(v.x,1.-v.x);
  float spot=max(0.,dot(L,lightDir));
  float sideWaterline=.27+.73*smoothstep(.21,.88,1.-shelter.r);
  fres+=elevated*(1.-fres)*(.041+.125*sideWaterline);
  vec3 c=mix(body*(1.-.187*elevated),horizon,fres);
  float range=1.-smoothstep(25.,416.,D);
  c*=mix(vec3(.82,.949,.99),vec3(1.),range);
  c+=vec3(.027,.057,.047)*(1.-range)*(.54+.36*swirl)*shelter.a*(1.-elevated*.633);
  float edgeOcclusion=(.312+.688*shelter.r)*(.56+.44*shelter.g)*(.68+.32*shelter.a);
  c*=edgeOcclusion;
  float sunLight=shelter.b;
  float solarGloss=pow(spot,350.)*2.23+pow(spot,2400.)*42.+pow(spot,42.)*.048;
  c+=vec3(1.,.759,.461)*sunLight*solarGloss;
  c*=1.-.31*contact;
  float rippleLength=fb(p*vec2(4.,11.)-time*1.512);
  float rim=(1.-smoothstep(.21,.79,shelter.r))*(.41+.59*contact);
  c+=rim*vec3(.26,.269,.234)*smoothstep(.383,.783,rippleLength+.122*wind);
  float foamSeed=fb((p+q*.073)*vec2(8.,13.)-vec2(time*.31,time*.85));
  c+=max(0.,wake)*vec3(.18,.201,.192)*smoothstep(.41,.78,foamSeed);
  c+=contact*vec3(.29,.34,.32)*smoothstep(.52,.718,foamSeed);
  c+=vec3(.39,.31,.21)*smoothstep(.89,.995,swirl*.29+foamSeed*.75)*.42;
  float crests=fb(wp.xz*vec2(.32,.13)-vec2(.05,time*1.07));
  float mouth=smoothstep(1550.,1800.,wp.z);
  float foam=smoothstep(.67,.91,crests+mouth*.08+sin(wp.z*.19-time*1.8)*.04);
  c+=vec3(.59,.66,.67)*foam*(mouth+.003+smoothstep(.976,1.,1.-edge));
  float froth=fb(p*vec2(.047,.019)-vec2(.035,.351)*time+eddyRot*2.32);
  float scum=fb(p*vec2(.29,.16)-vec2(.035,.762)*time+vec2(2.*froth,1.18*crests));
  float white=.41*crests+.389*scum+.201*froth;
  vec3 cataract=vec3(.602,.752,.781)*(.224+.866*scum);
  c=mix(c,cataract,clamp(.47*mouth*mouth*smoothstep(.357,.688,white)+.51*bankWhite*smoothstep(.31,.663,white),0.,.87));
  c+=vec3(.476,.593,.611)*undertow*(.377+.63*scum)*mix(.34,1.,shelter.b);
  c+=vec3(.057,.073,.075)*mouth*smoothstep(.364,.674,froth);
  c*=.57+.43*smoothstep(0.,.079,edge);
  gl_FragColor=vec4(c,1.);
 }`
// Projected roughness of an aerated sheet: a wet rock encounter reduces the
// depth of water and excites eddies that break up as they move down the steps.
const rapidsFS=noise+`
 varying vec4 froth;
 varying vec3 bedN;
 uniform float ribbon;
 void main(){
   float run=froth.r,ledge=froth.g,graze=froth.b,feed=froth.a;
   vec2 st=vec2(v.x*648.,v.y*530.);
   float t=time;
   float churn=fb((st-vec2(.78,4.11)*t)*vec2(.117,.043));
   float foam=fb(st*vec2(.057,.042)+vec2(churn*2.31,-t*.227));
   float streak=n(vec2(st.x*.233+foam,st.y*.014-t*.155));
   float ripple=fb(st*vec2(.272,.28)+vec2(foam*3.9+churn,-time*2.34));
   float wet=fb(vec2(st.x*.57+foam*.94,st.y*.038-t*1.44));
   float hair=fb(st*vec2(1.021,.084)+vec2(.873*churn,-t*3.78));
   float collision=smoothstep(.121,.667,ledge+graze*.673)*(1.-.413*run);
   float streamNoise=fb(st*vec2(.072,.085)+vec2(time*.081,-time*.561)+churn);
   float striation=mix(wet*.35+.24*streak+.19*hair+.22*ripple,.56*ripple+.44*streamNoise,collision);
   float edgeLoss=smoothstep(.676,1.,graze);
   float m=clamp((.683+.373*foam)*(1.-edgeLoss*.771)*feed,0.,1.);
   float alpha=m*(1.-smoothstep(.779,1.,v.y));
   float grain=.223*hair+.207*wet+.24*foam+.33*churn;
   float thin=1.-smoothstep(.098,.636,feed);
   float drift=fb(vec2(st.x*.051+churn*.349,st.y*.008-t*.148));
   float part=smoothstep(.356,.651,.42*drift+.21*streak+.23*wet+.14*streamNoise);
   alpha*=1.-(.889-.871*part)*smoothstep(.065,.93,run+.174*ledge+.284*ribbon);
   float holes=smoothstep(.226,.507,grain+.114*feed-.126*thin-.074*ribbon+.249*run*(part-.47));
   if(holes*alpha<.081)discard;
   vec3 eye=normalize(cameraPosition-wp);
   vec3 N=normalize(bedN)*(gl_FrontFacing?1.:-1.);
   N=normalize(N+vec3(churn-.5,0.,ripple-.5)*(.646+.213*run));
   float fr=pow(clamp(1.-dot(eye,N),.0,1.),4.8);
   float glare=pow(max(0.,dot(reflect(-eye,N),lightDir)),136.);
   float saturation=smoothstep(.36,.817,striation+(.011+.226*part)*run+.109*ledge+.065*thin+.064*ribbon);
   vec3 c=mix(vec3(.026,.082,.072),vec3(.274,.381,.436),.137+.76*fr+.144*foam);
   vec3 white=vec3(.634,.779,.857)*(.537+.53*grain+.216*striation);
   c=mix(c,white,saturation);
   c*=.596+.664*part+.17*streamNoise;
   c+=vec3(.208,.237,.24)*collision*smoothstep(.3,.703,ripple);
   c+=vec3(.99,.824,.597)*glare*.881*(1.-run);
   c*=.762+.196*foam+.23*(1.-smoothstep(.15,.87,v.y));
   c*=mix(.556,1.023,smoothstep(.139,.683,feed+.37*run));
   gl_FragColor=vec4(c,alpha*holes*mix(1.,.604,ribbon));
 }`
function terraceWater(make){
 for(let pass=0;pass<=1;pass++){
   const d=[],P=pass===0
   const g=strip(P?452:286,P?208:166,(u,v)=>{
     const x0=(u-.5)*(width(1800)+2.18),r=.031+v*.949
     const a=traverse(x0,r)
     const turbulence=sin(x0*.563+r*48)*.627+cos(x0*.32-r*101)*.712+.656*cos(.77*x0+311*r)
     const raised=1.83*a.launch+2.313*a.hard
     const wake=(1.-a.launch)*smooth(r*4.14)*(.643+.401*sin(x0*.234))
     const layer=(pass*(3.11+1.147*turbulence))*(.23+1.181*a.launch)
     // A rock above the local free surface displaces the flow to either side.
     const feed=(1.-smooth((a.rise+6.3-5.76*a.launch+2.*turbulence)/17.41))*(1.-smooth((a.shoal-.289)/.689))
     d.push(a.launch,wake,a.hard,a.width*feed)
     const sh=a.launch*(3.868*sin(v*9+x0*.173)+1.21*cos(x0*.359-v*11)+a.mid*9.1*cos(x0*.083+v)+a.lo*18.81*sin(.044*x0-v))
     return [a.x+sh+pass*turbulence,a.y+.54+turbulence*(.554+.422*a.launch)+layer*.44,a.z+layer+(10.21*a.hi+17.12*a.mid+11.6*a.lo)*(.879+.261*sin(x0*.126)+.26*pass)+turbulence*(.23+1.071*a.launch)]
   })
   g.setAttribute('froth0',new T.Float32BufferAttribute(d,4))
   const cascade=make(g,rapidsFS,{ribbon:{value:pass}})
   cascade.material.vertexShader=`
     varying vec3 wp,bedN;varying vec2 v;
     varying vec4 froth;attribute vec4 froth0;uniform float time;
     void main(){
       wp=position;v=uv;froth=froth0;bedN=normal;
       float d=sin(time*3.31-wp.x*.58-wp.z*.663)+cos(wp.x*.976+wp.z*.363-3.115*time);
       wp.y+=d*.236;
       wp.z+=d*.231*froth.r;
       gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
     }`
   cascade.material.depthWrite=P
   cascade.renderOrder=pass+1;cascade.name='归海 · 三级跌水'
 }
}
const fallFS=noise+`
 uniform float phase,strength;
 void main(){
  // MSAA can extrapolate a varying just outside the primitive at a silhouette.
  float x=clamp(v.x,0.,1.),y=clamp(v.y,0.,1.);
  vec2 s=vec2(x*45.+phase,y*8.1);
  float u=s.x+(n(s*.31+time*.073)-.5)*(2.87+11.*y)+sin(s.x*.42+sqrt(y)*3.2)*1.3;
  float strand=fb(vec2(u,s.y*.39-time*.56));
  float flow=fb(vec2(u*3.,(sqrt(y+.04)-time*.15)*24.));
  float wisps=n(vec2(9.*u,s.y*7.-time*6.));
  float torn=smoothstep(.22,.69,strand*.52+flow*.35+wisps*.13);
  float rim=smoothstep(.0,.08,x)*smoothstep(.0,.08,1.-x);
  float breakup=fb(vec2(s.x*.42,.43*s.y+phase))*.63+.3*strand+.12*wisps;
  float opacity=(1.-smoothstep(.147+.201*breakup,.56+.28*breakup,y))*rim*mix(.77,torn,smoothstep(.0,.29,y));
  opacity*=.42+.57*smoothstep(.26,.64,n(vec2(x*11.+phase,phase*.54+.194*y)));
  opacity*=smoothstep(.32,.65,breakup+.015-.082*y);
  vec3 c=mix(vec3(.047,.097,.094),vec3(.533,.592,.678),clamp(.1+torn*.7+.48*y+.12*flow,0.,1.));
  c*=.69+.29*flow+.24*wisps;
  float wide=fb(vec2(s.x*.175+phase,s.y*.55-time*.5));
  vec3 low=mix(vec3(.065,.129,.138),vec3(.318,.411,.439),wide);
  c=mix(low,c,.49+.36*sqrt(y)+.15*flow);
  c=mix(c,vec3(.695,.731,.76),smoothstep(.35,.91,y)*.44);
  float sprayCycle=fb(vec2(4.22*u,(sqrt(y+.011)-time*.077)*57.41+phase));
  float eddy=fb(vec2(.19*u+sin(y*14.+phase),y*4.37-time*.174));
  float speedLoss=smoothstep(.22,.748,y);
  float drag=clamp(.37+.75*eddy+flow*.249,0.,1.);
  float fizz=smoothstep(.328,.748,sprayCycle+.27*speedLoss);
  float saturation=smoothstep(.16,.74,.44*flow+.25*strand+.21*sprayCycle+.19*wisps);
  c=mix(vec3(.072,.119,.131),c,clamp(.274+saturation,0.,1.));
  c*=.635+.53*fizz+.284*saturation;
  c=mix(c,vec3(.772,.866,.984),speedLoss*.426);
  opacity*=mix(1.,drag*fizz,speedLoss);
  opacity*=mix(.32,1.,smoothstep(.133,.552,.36*strand+.36*eddy+.29*sprayCycle));
  float coverage=min(1.,opacity*strength);
   if(wp.y>950.&&wp.z< -1660.){
     float gash=fb(vec2(wp.x*.023+wp.z*.029,wp.y*.008+time*.121+phase));
     coverage*=.38+.68*smoothstep(.234,.719,gash+.109*wisps);
     c=mix(c,c*vec3(.761,.943,.997),.764);
   }
  float scour=smoothstep(1030.,1160.,wp.x)*smoothstep(-2340.,-2183.,wp.z)*(1.-smoothstep(-2000.,-1733.,wp.z));
  coverage*=mix(1.,smoothstep(865.,1130.,wp.y)*(1.-.37*speedLoss),scour);
  if(coverage<.054)discard;
  // A visible stream occludes the distant sky. The veil fragments only
  // survive where liquid is actually present, preserving the broken fall line.
  if(wp.y>482.&&wp.z< -1880.){
    if(wp.x<1023.&&wp.z< -2420.){
       // Wet lip and narrow filaments underneath the participating water mass.
       coverage*=.18+.45*(1.-smoothstep(.012,.16,y));
    }
    float rimLight=(.19+.78*strand)*smoothstep(.13,.53,y);
    float exposure=smoothstep(.231,.788,eddy*.54+.47*strand);
    c=mix(c*vec3(.803,.897,.964),c*vec3(1.348,1.327,1.296),exposure);
    coverage*=1.-.74*smoothstep(.269,.573,y);
    c+=vec3(.42,.411,.372)*rimLight;
    coverage=min(.937,coverage*(1.+.62*rimLight));
  }
  vec3 backdrop=mix(vec3(.573,.693,.812),vec3(1.045,.994,.933),waterSun(wp));
  float microfoam=fb(vec2(1.68*u+4.1*eddy,s.y*1.4-time*1.38));
  c*=backdrop*(.817+.374*microfoam);
  coverage*=1.-.246*smoothstep(.123,.692,y)*(1.-smoothstep(.25,.68,flow*.46+microfoam*.54));
  gl_FragColor=vec4(c,coverage);
 }`
export function createWaters(scene,cam,rig,q){
 const S=rig.U,clock={value:0},uniforms={time:clock,noiseMap:S.noises,lightDir:S.sun,worldSunDepth:S.worldSunDepth,worldSunProjection:S.worldSunProjection}
 const updates=[]
 function flowing(g,frag,u={},dest=scene,blend=false){
   const a=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,transparent:blend,forceSinglePass:true,depthWrite:!blend,vertexShader:vertex,fragmentShader:frag,uniforms:{...uniforms,...u}}))
   a.name='Jade • current';dest.add(a);return a
 }
 const water=new T.Scene()
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4(),imatrix=new T.Matrix4(),ref=new T.WebGLRenderTarget(q===2?2560:1280,q===2?1440:720,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),bedRT=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType,depthBuffer:false}),bed=bedRT.texture
 ref.depthTexture=new T.DepthTexture(ref.width,ref.height,T.UnsignedIntType)
 const cpMat=new T.ShaderMaterial({uniforms:{slab:{value:rig.raw.texture},bedDepth:{value:rig.raw.depthTexture},clipN:{value:cam.near},clipF:{value:cam.far}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 tc;uniform sampler2D slab,bedDepth;uniform float clipN,clipF;void main(){float z=clipN*clipF/(clipN+(1.-texture2D(bedDepth,tc).r)*(clipF-clipN));gl_FragColor=vec4(texture2D(slab,tc).rgb,z);}'})

 const copier=new T.Mesh(new T.PlaneGeometry(2,2),cpMat);copier.frustumCulled=false;const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const rw={oarWake:{value:scene.userData.oarWake||Array.from({length:12},()=>new T.Vector2(12000.,9000.))},delta:S.delta,bars:{value:shallows.map(a=>new T.Vector4(...a.slice(0,4)))},fleet:{value:[]},wakeAO:S.wakeAO,inverseMirror:{value:imatrix},reflectionDepth:{value:ref.depthTexture},traces:{value:[[-52.47,36.3,7.53,.15],[-49.82,-8.95,7.47,-.32],[-52.23,-47.4,8.05,.013],[-33.9,1.65,21.42,.71],[-27.82,-76.22,24.85,.275],[25.68,-38.2,12.4,-.426],[-44.1,-100.46,8.5,.33],[13.81,47,25.25,-.476],[27,9.3,9.2,-.82],[38.56,-82.6,17.57,.48],[48.23,-56.4,7.33,.76],[53.7,58.3,8.11,.58]].map(t=>new T.Vector4(...t))},reflectTex:{value:ref.texture},under:{value:bed},reflecVP:{value:matrix},resolution:{value:new T.Vector2(640,360)},realReflection:{value:0}}
 const g=strip(258,1460,(a,b)=>{
   let z=b<=.162?-1740+1540*b/.162:b<.841?-200+355*(b-.162)/.679:155+1649*(b-.841)/.159,fade=smooth((z-270)/560)
   return [river(z)+(a-.5)*(width(z)+1.28),fade*.43*sin(.063*z+7*a)*sin(56*a+.086*z),z]
 })
 const channel=flowing(g,riverFS,rw,water)
 channel.material.vertexShader=`
    varying vec3 wp;varying vec2 v;uniform float time;
    void main(){
      wp=position;v=uv;
      float energy=1.-smoothstep(52.,198.,abs(wp.z+20.));
      float wave=.021*sin(wp.x*1.54+wp.z*.55-2.36*time)+.017*sin(wp.x*.53-wp.z*2.411+3.79*time)+.009*cos(wp.x*3.13+wp.z*2.08-4.72*time);
      wp.y+=energy*wave;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`
 function updateRef(renderer){
   if(cam.position.y<.1||cam.position.y>940||(cam.position.y>118&&q===0&&cam.position.z<1350)){rw.realReflection.value=0;return}
   rw.realReflection.value=1
   cpMat.uniforms.clipN.value=cam.near;cpMat.uniforms.clipF.value=cam.far
   const k=cam.getWorldDirection(V())
   mirror.copy(cam);mirror.zoom=.777;mirror.updateProjectionMatrix();mirror.position.y*=-1;k.y*=-1
   mirror.up.set(0,-1,0);mirror.lookAt(mirror.position.clone().add(k));mirror.updateMatrixWorld()
   const plane=new T.Plane(new T.Vector3(0,1,0),.08).applyMatrix4(mirror.matrixWorldInverse)
   const cp=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),pm=mirror.projectionMatrix.elements
   const qr=new T.Vector4((Math.sign(cp.x)+pm[8])/pm[0],(Math.sign(cp.y)+pm[9])/pm[5],-1,(1+pm[10])/pm[14])
   cp.multiplyScalar(2/cp.dot(qr));pm[2]=cp.x;pm[6]=cp.y;pm[10]=cp.z+1;pm[14]=cp.w
   matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);imatrix.copy(matrix).invert()
   renderer.setRenderTarget(ref);renderer.render(scene,mirror)
 }
 function over(rt,renderer){
   if(rw.realReflection.value&&cam.position.y<94){
    bedRT.setSize(rt.width,rt.height);rw.resolution.value.set(rt.width,rt.height)
    renderer.setRenderTarget(bedRT);renderer.render(copier,ortho);renderer.setRenderTarget(rt)
   }
   renderer.autoClear=false;renderer.render(water,cam);renderer.autoClear=true
 }
 // Liquid belongs to the mortal city and the southern gorge only.
 terraceWater((g,f,u)=>flowing(g,f,u,scene,true))
 // Separate ballistic jets start where the stream bends over each ledge.
 // The free flight follows gravity, independently of the rock normals.
 const kick=rng(362541)
 for(let i=0;i<103;i++){
    const offset=(kick()-.5)*width(1800)*.97
    const stair=i%3
    let best=-1,where=0
    for(let j=0;j<34;j++){
      const v=[.085,.335,.594][stair]+.008*j,pt=traverse(offset,v)
      const weight=[pt.hi,pt.mid,pt.lo][stair]
      if(weight>best){best=weight;where=v}
    }
    const origin=traverse(offset,where)
    if(origin.hard>.56||origin.rise>1.)continue
    const radius=1.5+kick()**1.7*12.92,wind=kick()*16.-7.,span=1.86+kick()*3.26
    const drift=5.8+kick()*8.9,theta=6.28*kick()
    const jet=strip(11,32,(u,v)=>{
      const r=u-.5,t=span*v,wat=traverse(offset+r*radius,where)
      const w=1.83*sin(9.*u+theta)+1.04*cos(3.41*u+v*11)
      return [wat.x+(wind+w)*t+r*t*t*1.12,wat.y+2.8+(4.24+w*1.91)*t-4.905*t*t,wat.z+[9.,12.,7.][stair]+t*(drift+w)+1.48*sin(v*8+theta)]
    })
    const j=flowing(jet,fallFS,{phase:{value:40*kick()},strength:{value:1.146}},scene,true)
    j.renderOrder=4
 }
 // The upper realm is rendered as celestial matter in opticsRig.
 for(let [z,d,sz] of [[-314,0,34],[-452,.25,25],[-646,-.2,19],[275,-.23,26],[498,.19,31],[721,.23,24],[882,.05,21],[1140,.15,29],[1210,-.17,24],[1288,.21,41],[1530,-.08,28],[670,-.29,21]]){
    const yaw=Math.atan((river(z+3)-river(z-3))/6)+.1
    updates.push(boat(scene,river(z)+width(z)*d,z,sz,yaw,2408+z))
    rw.fleet.value.push(new T.Vector4(river(z)+width(z)*d,z,sz,yaw))
 }
 return {update(t,cam){clock.value=t;for(const tick of updates)tick(t,cam)},compile:r=>r.compileAsync(water,cam),updateRef,over}
}