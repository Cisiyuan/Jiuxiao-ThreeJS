/** 天枢 · 星汉。世界坐标系里的恒星与尘埃。不依赖外部星空图。
 * Horizontal distance is in scene metres. Radii are optical point-spread
 * parameters. The galaxy has its own tilted coordinates and a finite depth.
 * The distant bulge and the local orbits share their plane and stellar palette.
 */
import * as T from 'three'
import {rng} from './world.js'
const {sin,cos,exp,log,sqrt,pow,abs,max,min,atan2,PI}=Math,tau=2*PI
const clip=x=>min(1,max(0,x))
const center=[1260,1460,-2280],mid=[1440,-2630]
const north=new T.Vector3(-.373,1,.142).normalize()
const axis=new T.Vector3(-.123,.094,-.988).normalize()
const line=axis.clone().cross(north).normalize()
const zenith=line.clone().cross(axis).normalize()
const cavity=(x,z)=>1322+.337*(x-920)-.119*(z+2290)+
  42*sin((z+2270)*.00268+(x-700)*.00213)+17*sin(z*.00493-x*.00365)
// A pair of winding arms. Beyond the bulge the tidal pitch opens out
// into the sunward spur. Identical warp is evaluated in the fog pass.
const corrugation=(r,x,z)=>{
 const a=clip((r-154)/342)
 return a*a*(3-2*a)*(11.6*sin((x-51)*.0144+z*.0069)+6.47*cos(x*.0219-z*.017)+7.66*sin(r*.03811+1.64))
}
const twist=r=>{
 const u=clip((r-930)/1770)
 return .934+2.47*log(1+r/46)-.55275*log(1+(r/291)**4)+.923*u*u*(3-2*u)
}
function chart(q){
 const random=rng(1921987)
 const normal=()=>sqrt(-2*log(max(.000001,random())))*cos(tau*random())
 const count=q===2?2064000:q===1?1324000:684000
 const places=new Float32Array(count*3),variable=new Float32Array(count*4)
 let j=0
 function put(x,y,z,energy,depth,hot=.5){
    const i=3*j,a=4*j
    places[i]=x;places[i+1]=y;places[i+2]=z
    const blaze=pow(random(),2.45),cold=clip(hot+.273*normal())
    variable[a]=(.021+.214*blaze+.597*pow(blaze,5)+4.11*pow(blaze,32)+11.*pow(blaze,237))*energy
    variable[a+1]=cold
    variable[a+2]=random()
    variable[a+3]=depth
    j++
 }
 // Galactic longitude/latitude in the same rotated basis as the far nebula.
 function field(a,b,R,energy,hot){
    const x=cos(a)*cos(b),y=sin(a)*cos(b),z=sin(b)
    put(center[0]+R*(x*axis.x+y*line.x+z*zenith.x),
        center[1]+R*(x*axis.y+y*line.y+z*zenith.y),
        center[2]+R*(x*axis.z+y*line.z+z*zenith.z),energy,0,hot)
 }
 const clusters=[]
 for(let i=0;i<176;i++){
   const a=(random()-.5)*3.21,b=normal()*.068-.019*cos(a*4)
   clusters.push([a,b,.00064+.023*pow(random(),2.4),.218+random()*.546])
 }
 for(;j<count*.387;){
   const t=random()
   if(t<.205){
      field(tau*random(),Math.asin(random()*2-1),13970+random()*6760,1.63,.562)
   }else if(t<.815){
      const a=random()>.4?normal()*.693:tau*(random()-.5)
      const b=normal()*(.032+.099*random()**2)+.019*sin(a*7.11)-.015*cos(a*17.)
      field(a,b,14500+random()*5640,.691,.419+.163*sin(7.6*a+3.3*b))
   }else if(t<.912){
      const [a,b,s,v]=clusters[Math.floor(random()*clusters.length)]
      field(a+normal()*s,b+normal()*s,16940+random()*1510,.535,v)
   }else{
      field(.153*normal(),.073*normal(),16420+random()*2810,.498,.357)
   }
 }
 // A flattened central bulge, spiralling associations, halo stars and
 // gravitationally bound knots occupy the full airspace below the port.
 const associations=[]
 for(let i=0;i<263;i++){
   let r=44+2550*random()**1.64
   const a=twist(r)+(i%2?PI:0)+.117*normal()
   const x=mid[0]+r*cos(a),z=mid[1]+r*sin(a)
   associations.push([x,cavity(x,z)+corrugation(r,x,z)+normal()*27,z,2+.009*r+14*random()**2,.241+.553*random()])
 }
 // Young, unresolved associations. Colour temperature varies from
 // complex to complex. They retain their spatial arrangement on fly-through.
 const nests=[]
 for(let i=0;i<926;i++){
   let isSpur=i<347
   const r=isSpur?464+669*random():11.+689*random()**1.61
   const s=1.1+16.11*random()**2
   const beta=twist(r)+(isSpur?PI:(random()<.53?0:PI))+.123*normal()+.076*cos(r*.036)
   const x=mid[0]+r*cos(beta),z=mid[1]+r*sin(beta),h=cavity(x,z)+corrugation(r,x,z)
   nests.push([x,h+(7.37+.037*r)*normal(),z,s,.27+.621*random(),.135+.345*random()])
 }
 for(;j<count;){
   const k=random()
   if(k<.075){
     const [a,b,c,s,w]=associations[Math.floor(random()*associations.length)]
     put(a+s*normal(),b+s*.72*normal(),c+s*normal(),.378,1,w)
   }else if(k<.181){
     const [a,b,c,s,w,p]=nests[Math.floor(random()*nests.length)]
     put(a+s*normal(),b+s*.69*normal(),c+s*normal(),p,1,w)
   }else{
     const loose=k>.878,bulge=k<.311,stellarNursery=k>=.311&&k<.501
     const young=k>.501&&k<.654
     const r=loose?4050*sqrt(random()):bulge?abs(108*normal()):stellarNursery?419.+757*random():young?24.+586*random():35.+3590*pow(random(),1.31)
     const spread=(stellarNursery?.123:young?.142:.203)+.212/(1+r/131)
     const angle=loose?random()*tau:twist(r)+(stellarNursery||random()<.51?PI:0)+spread*normal()+.069*cos(r*.023)
     const x=mid[0]+r*cos(angle),z=mid[1]+r*sin(angle)
     const height=normal()*(loose?207:bulge?27.:stellarNursery?(22.1+36.8*pow(.5+.5*sin(r*6.12),2.04)):young?15.:22.6+.026*r)
     const y=cavity(x,z)+height+corrugation(r,x,z)
     const weight=loose?.716:stellarNursery?.287:bulge?.189+.158*clip(r/86):young?.503:(.351+.28*clip(r/874))
     put(x,y,z,weight,1,.245+.402*clip(r/218)+.17*sin(r*.0158+angle))
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(places,3))
 g.setAttribute('stellar',new T.BufferAttribute(variable,4))
 return g
}

export function starAtlas(renderer,camera,U,quality){
  const g=chart(quality)
  const buffer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false})
  const film=new T.Scene()
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   uniforms:U,vertexShader:`
    uniform vec2 inv;
    uniform float clockT;
    attribute vec4 stellar;
    varying vec3 radiance;
    varying vec4 footprint;
    void main(){
      float local=stellar.w,phase=stellar.z;
      vec3 p=position;
      // Desynchronised slow drift on local orbits. Jitter is confined to
      // diffraction, never to the actual point coordinates.
      vec2 radial=p.xz-vec2(1440.,-2630.);
      float theta=(clockT-56.)*local*(.00294+.00157*phase)/(1.+dot(radial,radial)*.00000081);
      vec2 turn=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*radial-radial;
      p.xz+=turn;
      p.y+=dot(turn,vec2(.337,-.119))+local*2.8*sin(11.3*phase+clockT*.28);
      vec4 cam=viewMatrix*vec4(p,1.);
      float dist=length(cam.xyz);
      float mag=stellar.x,temperature=stellar.y;
      
      float foot=clamp(1./(1920.*inv.x),.397,2.58);
      float scale=mix(1.,clamp(1.146*pow(635./max(48.,dist),.251),.711,1.93),local);
      float radius=(.286+.123*phase+.223*smoothstep(.142,2.18,mag)+.323*smoothstep(3.1,14.,mag))*scale*foot;
      float variance=radius*radius+.143;
      float extent=sqrt(variance)*mix(5.12,21.5,smoothstep(1.04,6.185,mag));
      float visible=smoothstep(5.4,39.,dist)*mix(1.,1.-smoothstep(3580.,6260.,dist),local);
      float pul=.918+.082*cos(13.*phase+(.731+.61*phase)*clockT);
      vec3 bb=mix(vec3(1.286,.612,.189),vec3(1.046,1.035,1.142),smoothstep(.052,.497,temperature));
      bb=mix(bb,vec3(.284,.678,1.477),smoothstep(.511,.943,temperature));
      radiance=bb*(mag*1.614*visible*pul*(1.-.481*local*smoothstep(1190.,2797.,dist))*radius*radius/variance)*mix(1.,1.15,local);
      gl_PointSize=clamp(extent,2.022,53.);
      gl_Position=projectionMatrix*cam;
      footprint=vec4(gl_PointSize*inversesqrt(variance),-cam.z,mag,local);
    }`,
    fragmentShader:`
     uniform sampler2D depthTex;
     uniform vec2 inv;
     uniform float nearPlane,farPlane;
     varying vec3 radiance;
     varying vec4 footprint;
     void main(){
       float z=textureLod(depthTex,gl_FragCoord.xy*inv,0.).r;
       float horizon=nearPlane*farPlane/(nearPlane+(1.-z)*(farPlane-nearPlane));
       float transmission=1.;
       if(footprint.y>horizon+.021){
          if(footprint.w>.5||horizon<4110.)discard;
          transmission=smoothstep(4110.,9660.,horizon);
       }
       vec2 r=(gl_PointCoord-.5)*footprint.x;
       float r2=dot(r,r);
       float star=exp(-1.346*r2);
       float bright=smoothstep(1.12,5.61,footprint.z);
       if(bright>.0){
          float halo=.093/(1.+.19*r2)*exp(-.021*r2);
          vec2 a=abs(mat2(.979,.204,-.204,.979)*r);
          float rays=.044*exp(-min(a.x,a.y)*3.371-max(a.x,a.y)*.264);
          star+=bright*(halo+rays);
       }
       gl_FragColor=vec4(radiance*star*transmission,1.);
     }`})
  const emitter=new T.Points(g,mat)
  emitter.name='星汉 · 恒星与星团'
  emitter.frustumCulled=false
  film.add(emitter)
  U.fluxAtlas={value:buffer.texture}
  return (w,h)=>{
    if(camera.position.y<614.)return
    buffer.setSize(w,h)
    renderer.setRenderTarget(buffer)
    renderer.render(film,camera)
  }
}

export const celestialSky=`
// Distant bulge, extincting molecular lanes, H-II knots and blue hour.
// Resolve the moving eye's intersection with the celestial neighbourhood,
// not a fixed image plane. Noise samples remain angularly coherent on pans.
uniform sampler2D fluxAtlas;
uniform sampler2D noises;
float gran(vec2 p){
 vec2 i=floor(p),r=fract(p);
 r=r*r*(3.-2.*r);
 return textureLod(noises,(i+r+.5)/256.,0.).x;
}
float gasFB(vec2 p){
 mat2 spin=mat2(.81,.5864,-.5864,.81);
 float sum=0.,w=.4382;
 for(int j=0;j<7;j++){
   sum+=w*gran(p);
   p=spin*p*2.114+vec2(53.226,-7.71);
   w*=.571;
 }
 return sum;
}
float sqG(float x){return x*x;}
vec3 sidereal(vec3 d,vec3 day,out float filterStars){
  vec3 rel=eye-vec3(1260.,1460.,-2280.);
  float o=dot(rel,d);
  float t=-o+sqrt(max(1.,17400.*17400.-dot(rel,rel)+o*o));
  vec3 u=normalize(rel+d*t);
  vec3 F=normalize(vec3(-.123,.094,-.988));
  vec3 R=normalize(cross(F,normalize(vec3(-.373,1.,.142))));
  vec3 N=normalize(cross(R,F));
  float lon=atan(dot(u,R),dot(u,F));
  float lat=asin(clamp(dot(N,u),-1.,1.));
  float gloam=exp(-abs(d.y+.026)*5.3);
  float dawn=pow(max(.0,dot(sun,d)),7.);
  float distant=dot(day,vec3(.24,.66,.1));
  vec3 vault=mix(vec3(.0018,.0041,.0186),vec3(.009,.0224,.0587),gloam);
  vault+=gloam*(.127+.836*dawn)*vec3(.071,.021,.018);
  vault+=vec3(.097,.065,.033)*pow(max(.0,dot(sun,d)),38.);
  vault+=day*.0075*pow(max(.0,dot(sun,d)),276.);
  float spine=.016*cos(lon*4.2+2.4)+.018*sin(lon*7.11)-.013*cos(lon*17.);
  float r=lat-spine;
  float bulge=exp(-sqG(lon/.272));
  float onSky=1.-smoothstep(.42,.69,abs(r));
  filterStars=1.;
  if(onSky<.0004)return vault;
  vec2 uv=vec2(lon,r);
  vec2 current=uv*vec2(4.21,8.44);
  vec2 w=vec2(gasFB(current+31.6),gasFB(current*1.647-8.25))-.49;
  vec2 p=uv+vec2(.102,.091)*w;
  float knots=gasFB(p*vec2(9.1,15.7)+31.711);
  float lace=gasFB(p*41.2+knots*.536);
  float thin=gasFB(p*vec2(111.,212.)+w*2.34+9.);
  float fines=gran(p*1637.1+lace*3.7);
  float granular=clamp(knots*.37+lace*.263+thin*.216+fines*.151,0.,1.);
  float ragged=.097+1.794*smoothstep(.297,.746,granular);
  float latitude=r+.126*w.y+.027*(lace-.49)+.011*(thin-.512);
  float outer=exp(-sqG(latitude/.217));
  float spineLight=exp(-sqG(latitude/(.063+.018*bulge)));
  float warp=exp(-sqG((latitude+.0398+.02*sin(lon*20.))/ (.028+.038*knots)));
  float H2=smoothstep(.528,.775,.36*thin+.64*lace)*smoothstep(.428,.744,knots);
  float knotSeed=.69*gasFB(p*vec2(7.43,36.11)+w*2.4)+.221*thin+.089*fines;
  float rift=latitude-.023*sin(lon*16.+knots*3.71)+.0118;
  float knotty=exp(-sqG((rift+.139*(knotSeed-.53))/.038));
  float fork=exp(-sqG((latitude-.064*sin(lon*7.41+1.6)+.162*(lace-.531))/.027));
  float dust=(.262+2.35*smoothstep(.326,.659,knotSeed))*(2.26*knotty+1.36*fork);
  float lacework=gasFB(p*vec2(22.76,53.4)+w*3.312+vec2(4.7,1.8));
  vec2 grit=uv*vec2(67.,139.)+vec2(2.52*w.x+.994*lace,1.26*w.y+.395*knots);
  float ca=gasFB(grit+54.37);
  float caustic=gasFB(grit*2.71+115.73);
  float screenDust=.311*ca+.236*caustic+.174*thin+.161*lacework+.118*fines;
  float channel=exp(-sqG((r+.013+.229*(lacework-.511)+.162*(screenDust-.53))/.048));
  float frost=smoothstep(.414,.72,.626*lacework+.248*thin+.126*fines);
  dust+=outer*(2.3*channel+.812)*frost+outer*(.26+1.97*channel)*smoothstep(.464,.667,screenDust);
  dust+=1.33*outer*smoothstep(.502,.746,.6*knotSeed+.4*thin);
  vec3 transmission=exp(-vec3(.834,1.11,1.282)*dust);
  vec3 disc=vec3(.024,.069,.196)*outer*(.517+knots)*ragged;
  disc+=vec3(.081,.239,.497)*spineLight*(.41+.724*lace)*ragged;
  disc+=vec3(.211,.382,.601)*warp*(.35+.984*knots)*ragged;
  disc+=vec3(.94,.251,.304)*H2*outer*(.36+.681*spineLight);
  float nucleus=exp(-sqG((lon+.009)/.126)-sqG((r+.012-.071*w.y)/.078));
  disc+=vec3(1.456,.808,.481)*bulge*exp(-sqG(latitude/.132))*(.139+.486*ragged);
  disc+=vec3(1.396,1.014,.617)*nucleus*ragged;
  // Scattered light from unresolved stars varies even inside a dust lane.
  vec3 veil=vec3(.047,.072,.154)*(.43+.71*ragged)*outer*(.21+.476*bulge);
  float speckle=clamp(.974+.611*(fines-.52)+1.116*(thin-.478)+1.231*(caustic-.483),.151,2.14);
  disc*=.611+.789*smoothstep(.257,.69,.611*ca+.389*granular);
  disc+=vec3(.119,.164,.267)*outer*.766*smoothstep(.413,.782,.547*caustic+.453*thin);
  filterStars=clamp(.193+.843*transmission.g,.173,1.);
  float azimuth=.599+.389*pow(.5+.5*cos(lon*3.12),.7);
  return vault+onSky*(disc*transmission*speckle*azimuth+veil);
}

`
export const starVolume=`

// Integrate a corrugated stellar disc & its molecular clouds. Distance, density
// and the shape of the rifts live in world space. Each step contains a segment
// of emitting gas behind a colder stratum of foreground grains.
float sqd(float n){return n*n;}
void starColumn(vec3 p,float ds,float distanceToSample,inout vec3 C,inout float T){
  vec2 offset=p.xz-vec2(1440.,-2630.);
  float r=length(offset);
  if(r>4450.||p.y<216.||p.y>3350.)return;
  float along=(p.z+2270.)*.00268+(p.x-700.)*.00213;
  float elevation=1322.+.337*(p.x-920.)-.119*(p.z+2290.)+42.*sin(along)+17.*sin(p.z*.00493-p.x*.00365);
  float corrugation=smoothstep(154.,496.,r)*(11.6*sin((p.x-51.)*.0144+p.z*.0069)
       +6.47*cos(p.x*.0219-p.z*.017)+7.66*sin(r*.03811+1.64));
  float h=p.y-elevation-corrugation;
  if(abs(h)>min(670.,234.+r*.26))return;
  float radius=1.-smoothstep(1950.,4270.,r);
  float fall=radius*smoothstep(287.,814.,p.y)*smoothstep(17.,92.,distanceToSample);
  if(fall<.002)return;
  float curve=.934+2.47*log(1.+r/46.)-.55275*log(1.+sqd(sqd(r/291.)))+.923*smoothstep(930.,2700.,r);
  curve+=.00361*(clockT-56.)/(1.+r*r*.00000079);
  vec2 co=mat2(cos(curve),-sin(curve),sin(curve),cos(curve))*offset;
  float girth=31.+r*.137;
  float height=min(132.,10.36+r*.0267);
  float yy=abs(h);
  if(yy>7.*height+57.)return;
  float arm=co.y-.051*co.x*cos(.023*r);
  // An opposite, dimmer arc creates multiple strands rather than a solid edge.
  float u=co.y*.876+co.x*.482;
  float coarse=exp(-sqd(arm/(girth*3.1)))+.515*exp(-sqd(u/(girth*2.97)));
  if(coarse<.001&&r>840.&&yy>88.)return;
  float longitude=co.x/119.;
  float relief=1./(.513+.000737*r);
  vec3 coord=vec3(co.x,h*.87,co.y)*relief;
  vec3 positionA=vec3(offset.x,h*.64,offset.y);
  vec3 q=coord*vec3(.00758,.0117,.01471)+vec3(.002,.001,-.001)*clockT;
  float large=noise3(positionA*.0078+vec3(17.3,3.41,-4.8));
  float billow=noise3(q+large*1.382+vec3(21.13,1.71,-4.729));
  float fold=noise3(q*2.312+billow*.729+14.18);
  float warp=noise3(q*4.83+vec3(fold,billow,large)*1.37);
  vec3 f=coord*vec3(.03021,.0157,.0551)+vec3(.0011,-.002,.0064)*clockT;
  float knot=noise3(f+vec3(billow,fold,warp)*1.298);
  float grain=noise3(f*2.17+.78*knot);
  float fine=noise3(f*5.82+vec3(fold,grain,warp)*.741);
  float gas=.299*billow+.207*fold+.219*warp+.167*knot+.079*grain+.029*fine;
  float gasTone=clamp(.011+2.12*smoothstep(.324,.76,gas),.02,1.86);
  float veins=.296*fold+.271*knot+.161*large+.157*warp+.079*grain+.036*fine;
  float collapse=smoothstep(.291,.716,veins);
  float shift=(.88*(large-.517)+1.06*(billow-.49)+.68*(fold-.5)+.309*(knot-.49));
  float transverse=arm/girth+shift;
  float branch=(u/girth+.461*shift);
  float thickness=height+6.*exp(-r*.0021);
  float dh=h+height*(1.43*(large-.51)+.872*(billow-.494)+.461*(warp-.51));
  float anti=clamp(ds*.185,0.,31.);
  float spread=sqrt(thickness*thickness+anti*anti);
  float thermal=dh/spread;
  float zCore=exp(-sqd(thermal)*1.071)*thickness/spread;
  float zHalo=exp(-sqd(thermal)*.188);
  float flank=exp(-sqd(transverse)*.269);
  float dArm=exp(-sqd(transverse)*1.172);
  float reliefArm=exp(-sqd(branch)*2.716);
  float spiral=dArm+.34*flank+.311*reliefArm;
  float maturity=1.-smoothstep(500.,2379.,r);
  float core=exp(-sqd(r/36.)-sqd(h/21.5));
  float nimbus=exp(-sqd(r/112.)-sqd(h/42.2));
  float fadeOut=1./(1.+.00114*r);
  // Fractal density is elongated across the thin dust stratum.
  // The two independent domains keep the cold rifts from following
  // the brighter young stars exactly, even at grazing incidence.
  vec2 plane=offset+co*.351;
  float detailScale=.734+.65*exp(-r*.00134);
  vec3 weave=vec3(plane.x*.0256,h*.0069,plane.y*.0414)*detailScale;
  weave+=vec3(billow,large,knot)*.434;
  float w1=noise3(weave+7.772);
  float w2=noise3(weave*2.37+.828*w1+vec3(1.2,7.48,23.2));
  float w3=noise3(weave*5.39+.817*w2);
  float w4=noise3(weave*12.71+.853*w3);
  float fractal=.372*w1+.262*w2+.207*w3+.159*w4;
  float cirrus=clamp(.146+1.896*smoothstep(.282,.745,fractal),.138,2.082);
  float dimming=smoothstep(.345,.706,.36*w1+.238*w4+.169*w2+.233*fold);
  float stripe=exp(-sqd((transverse-.417+1.614*(fractal-.5)+.611*(grain-.5))/.42));
  float tight=exp(-sqd(r/147.));
  float leading=(dh-(.47+.817*(knot-.521))*height)/max(6.,.664*spread);
  float darkLace=exp(-sqd(leading))*(.14+.947*dimming)*(.371+1.43*stripe);
  float nursery=pow(smoothstep(.34,.717,gas),3.71);
  float wispy=pow(smoothstep(.352,.784,.754*veins+.246*fine),3.18);
  float knotStreak=exp(-sqd((transverse+.492+.229*sin(longitude)+(grain-.5)*.241)/.26));
  float innerDust=exp(-sqd((transverse-.662-.18*sin(3.83*longitude)+.382*(knot-.54))/.374));
  float dustColumn=1.66*innerDust+.431*knotStreak+.113*flank;
  float cold=fall*(.00267*coarse*zHalo+.128*fadeOut*zCore*(.026+1.146*collapse)*dustColumn);
  cold+=fall*darkLace*thickness/spread*(.128*fadeOut*flank+.0218*tight);
  float winding=fall*(.267+.74*fadeOut)*zCore*spiral;
  float birth=winding*(.019+.974*gasTone*gasTone+3.18*nursery)*(.078+.931*cirrus*cirrus);
  float gossamer=fall*zHalo*(.0044+.231*flank+.067*reliefArm)*(.117+gasTone*gasTone)*(.417+.687*cirrus);
  float extinction=cold+.0032*gossamer+.0056*birth+fall*(.018*core+.00043*nimbus);
  if(extinction<.0000005)return;
  vec3 color=mix(vec3(.038,.186,.777),vec3(.073,.654,1.06),smoothstep(.29,.71,.66*large+.34*knot));
  color=mix(color,vec3(.443,.158,.831),smoothstep(.371,.728,.659*fold+.341*grain));
  color=mix(color,vec3(1.29,.258,.401),.91*wispy);
  color=mix(color,vec3(.926,1.051,1.291),.134+.628*nursery);
  color=mix(color,vec3(1.337,.817,.421),.878*exp(-sqd(r/112.)));
  float spectral=1.12+.94*(fine-.52)+.91*(grain-.54);
  vec3 j=vec3(.054,.145,.411)*gossamer*.00315+color*birth*.01073*spectral*(.414+.597*maturity);
  j+=vec3(.067,.053,.142)*cold*.049;
  j+=fall*(vec3(1.69,1.174,.694)*core*.0429+vec3(1.134,.584,.328)*nimbus*(.00015+.00231*gasTone*cirrus));
  // Preserve translucent edges. The dust scatters less energy than it absorbs.
  float transmittance=exp(-extinction*ds);
  C+=T*(1.-transmittance)*j/extinction;
  T*=transmittance;
}

`
