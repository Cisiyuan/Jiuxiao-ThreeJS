import * as T from 'three'
import {HDRLoader} from '../lib/HDRLoader.js'
import {skylight} from './patina.js'
import {rng} from './world.js'
import {loadDisplay,loadContacts} from './indirect.js'
import {loadSurfaces} from './weather.js'
import {starAtlas,celestialSky,starVolume} from './galaxy.js'
import {daylight} from './daylight.js'
import {wideSun} from './mountainlight.js'
// Feather the sunlight atlas where its metre-scale coverage ends in the distant valley.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
 'vec2 margin=abs(shadowCoord.xy-.5); return mix(1.0,shadow,shadowIntensity*(1.-smoothstep(.33,.498,max(margin.x,margin.y))));')
for(const name of ['color_pars_vertex','color_pars_fragment','normal_pars_vertex','normal_pars_fragment']){
  T.ShaderChunk[name]=T.ShaderChunk[name].replace(/varying (vec[34] v(?:Color|Normal)\s*;)/g,'centroid varying $1')
}
const V=(...a)=>new T.Vector3(...a)
const vs=`varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`
const common=`
 varying vec2 v;
 uniform sampler2D image,depthTex;
 uniform vec2 inv;
 uniform mat4 invPV,oldPV;
 uniform vec3 eye,rayX,rayY,rayZ,sun;
 uniform float nearPlane,farPlane,clockT,phaseSample;
 vec3 ray(vec2 uv){return rayZ+rayX*(2.*uv.x-1.)+rayY*(2.*uv.y-1.);}
 float Z(vec2 uv){return nearPlane*farPlane/(nearPlane+(1.-textureLod(depthTex,uv,0.).r)*(farPlane-nearPlane));}
 vec3 pos(vec2 uv){return ray(uv)*Z(uv);}
 float hash(vec2 p){
  uvec2 b=floatBitsToUint(floor(p*1.73)+vec2(.1247,.9162));
  uint y=(b.x*0x9e3779b9u)^(b.y*0x27d4eb2du);
  y^=y>>16u;y*=0x7feb352du;y^=y>>15u;y*=0x846ca68bu;y^=y>>16u;
  return float(y)*(1./4294967296.);
 }
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`
// Depth-aware stochastic horizon gathering. Incoming radiance is evaluated in the
// linear HDR buffer, then projected onto the local tangent hemisphere.
const indirect=`
 uniform float radiusGI;
 vec4 irradiance(vec2 uv,vec3 p,float z) {
   if(z>16000.)return vec4(0.,0.,0.,1.);
   vec3 R=pos(uv+vec2(inv.x,0.))-p,L=p-pos(uv-vec2(inv.x,0.));
   vec3 A=pos(uv+vec2(0.,inv.y))-p,B=p-pos(uv-vec2(0.,inv.y));
   vec3 N=normalize(cross(dot(R,R)<dot(L,L)?R:L,dot(A,A)<dot(B,B)?A:B));
   float rad=clamp(.052*z,.25,48.)*radiusGI;
   float rpx=min(.085,rad/z)*.96;
   float angle=(hash(gl_FragCoord.xy)+phaseSample)*6.2831853;
   vec2 d=vec2(cos(angle),sin(angle));vec3 sum=vec3(0);float occ=0.;
   for(int i=0;i<18;i++){
    float k=(float(i)+.58)/18.;
    vec2 b=uv+d*(.00135+k*k*rpx)*vec2(inv.x/inv.y,1.);
    b=(floor(b/inv)+.5)*inv;
    vec3 q=pos(b)-p;
    float l2=max(1e-7,dot(q,q));float l=sqrt(l2);
    float w=max(0.,dot(q,N)/l-.085)*max(0.,1.-l/rad);
    occ+=w;
    vec3 receive=min(vec3(3.),textureLod(image,b,0.).rgb);
    sum+=receive*w;
    d=mat2(-.73737,.67549,-.67549,-.73737)*d;
   }
   return vec4(sum*(1.28/18.),max(.21,1.-occ*(4.43/18.)));
 }
 void main(){float z=Z(v);gl_FragColor=irradiance(v,ray(v)*z,z);}
`
const fog=skylight+`
 #include <packing>
 uniform mat4 shadowProjection;
 uniform sampler2D solarZ;
 uniform sampler2DShadow worldSunDepth;
 uniform mat4 worldSunProjection;
 float incident(vec3 p){
   vec3 q=(shadowProjection*vec4(p,1.)).xyz;
   float fade=1.-smoothstep(.345,.496,max(abs(q.y-.5),abs(q.x-.5)));
   float d=unpackRGBAToDepth(textureLod(solarZ,clamp(q.xy,0.,1.),0.));
   float vis=1.-smoothstep(.00013,.0036,q.z-d);
   if(fade<1.){
     vec3 r=(worldSunProjection*vec4(p,1.)).xyz;
     float m=smoothstep(.402,.495,max(abs(r.x-.5),abs(r.y-.5)));
     // This shadow texture has a single level. Explicit zero gradients
      // preserve the comparison in non-uniform volume marching on D3D11.
      float shadow=textureGrad(worldSunDepth,r-vec3(0.,0.,.000022),vec2(0.),vec2(0.));
     vis=mix(mix(shadow,1.,m),vis,fade);
   }
   return vis*opening(p);
 }
 uniform sampler2D noises;
 uniform int layers;
 float noise3(vec3 x){
  vec3 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);
  vec2 coord=i.xy+vec2(37.,17.)*i.z+u.xy;
  vec2 rg=textureLod(noises,(coord+.5)/256.,0.).rg;
  return mix(rg.x,rg.y,u.z);
 }
`+starVolume+`
 float humidAir(vec3 p){
   float u=0.;
   if(p.y<691.&&p.z> -2300.&&p.z< -524.&&abs(p.x+293.)<1530.){
      float wall=max(0.,1.-abs(p.x+312.)*.00092);
      float inlet=smoothstep(-2240.,-1655.,p.z)*(1.-smoothstep(-1238.,-771.,p.z));
      vec3 q=p*vec3(.0034,.0084,.0057)-vec3(clockT*.018,clockT*.014,0.);
      float cap=noise3(q*.75+5.31);
      float furrow=noise3(q*1.91+cap*2.41);
      float ridge=noise3(q*4.96+1.92*furrow);
      float jet=noise3(q*11.638+.76*cap);
      float density=cap*.319+furrow*.354+ridge*.241+jet*.086;
      float base=147.+67.*sin(p.x*.0112+p.z*.0089)+143.*(cap-.3);
      float band=exp(-abs(p.y-base)*.0119)+.29*exp(-abs(p.y-386.-51.*sin(p.x*.0053))*.0268);
      u+=inlet*(.225+.775*wall)*band*(.014+.168*smoothstep(.476,.739,density))*smoothstep(180.,587.,length(p-eye));
      // Fine atomisation downwind from the two main canyon cataracts.
      vec2 R=(p.xz-vec2(-348.,-1840.))/vec2(97.,136.);
      vec2 P=(p.xz-vec2(-191.,-1622.))/vec2(58.,103.);
      float spray=max(exp(-dot(R,R)),exp(-dot(P,P)));
      vec3 headFoam=(p-vec3(-327.,578.,-1933.))/vec3(39.,20.,45.);
      headFoam.y+=.717*(ridge-.482);
      u+=exp(-dot(headFoam,headFoam))*(.22+.951*smoothstep(.28,.686,density));
      vec3 cup=(p-vec3(-309.,367.,-1848.))/vec3(64.,52.,71.);
      cup.x+=.47*(furrow-.44);cup.y+=.71*(jet-.56);
      u+=exp(-dot(cup,cup)*.774)*(.48+1.39*smoothstep(.29,.72,density));
      vec2 column=(p.xz-vec2(-307.,-1879.+.288*(467.-p.y)))/vec2(31.,42.);
      u+=exp(-dot(column,column))*.203*(.22+density)*(1.-smoothstep(74.,159.,abs(p.y-457.)));
      u+=spray*(1.-smoothstep(143.,471.,p.y))*(.014+.092*density);
   }
   if(p.z>1740.&&p.z<2250.&&p.y<42.&&p.y> -471.&&abs(p.x+418.)<737.){
      vec3 q=p*vec3(.011,.018,.015)+vec3(-clockT*.05,-clockT*.056,clockT*.02);
      float eddy=noise3(q+11.411),wisp=noise3(q*3.146+4.72*eddy);
      float clump=noise3(q*7.245+wisp*2.16);
      float mist=eddy*.47+wisp*.36+clump*.17;
      float plume=exp(-abs(p.y+38.+24.*sin(.0313*p.x))*.041-abs(p.z-1850.)*.021);
      plume+=exp(-abs(p.y+114.+31.*cos(.0203*p.x))*.026-abs(p.z-1936.)*.017);
      float fan=1.-smoothstep(357.,593.,abs(p.x+416.));
      u+=plume*(.121+1.016*smoothstep(.371,.696,mist))*fan;
   }
   // Windblown cataract spray. Sample in world space at the depth of the
   // turning coils, leaving the animal's eyes and the distant city legible.
   if(p.z>2000.&&p.z<2490.&&p.x>-336.&&p.x<370.&&p.y<112.&&p.y>-335.){
       vec3 moving=p-vec3(7.1,-1.57,3.4)*(clockT-84.);
       float a=noise3(moving*vec3(.014,.027,.018));
       float b=noise3(moving*.045+2.14*a);
       float c=noise3(moving*.111+1.21*b);
       float loft=.431*a+.37*b+.199*c;
       vec3 leftCurl=(p-vec3(-112.,-127.,2237.))/vec3(136.,32.,90.);
       vec3 backCurl=(p-vec3(127.,-82.,2322.))/vec3(117.,78.,73.);
       vec3 thinCurl=(p-vec3(-29.,-37.,2154.))/vec3(146.,21.,62.);
       leftCurl.y+=1.3*(a-.5)+.52*sin(.041*p.x);
       backCurl.y+=1.6*(a-.51)+.39*cos(p.z*.036);
       thinCurl.y+=.61*sin(p.x*.064)+.69*(b-.5);
       float shelf=.71*exp(-dot(leftCurl,leftCurl))+1.092*exp(-dot(backCurl,backCurl))+.587*exp(-dot(thinCurl,thinCurl));
       u+=shelf*(.121+1.369*smoothstep(.386,.765,loft));
   }
   return u;
 }
 float cloud(vec3 p){
   float y=p.y;
   float spray=humidAir(p);
   // The updrafts hug the lee side of the two western islands. Intervening
   // air between them is lit at a different angle to the valley below.
   if(p.x<-830. && p.x>-2800. && p.y>790. && p.y<1690. && p.z<-1390.){
     vec3 U=(p-vec3(-1630.,1170.,-2370.))/vec3(721.,144.,320.);
     U.y+=.76*sin(U.x*2.118+U.z)+.573*cos(2.371*U.z-U.x);
     float mass=exp(-dot(U,U)*.81);
     float vapor=noise3(p*.0062+clockT*.031)*.58+.42*noise3(p*.0182-clockT*.012);
     spray+=mass*smoothstep(.234,.651,vapor)*.168;
     vec3 mistlet=(p-vec3(-1325.,1163.,-1856.))/vec3(212.,103.,158.);
     spray+=exp(-dot(mistlet,mistlet))*(.126+.365*vapor);
   }
   if(p.x> -683.&&p.x<1213.&&p.z< -2134.&&p.z> -3052.&&y>923.&&y<1498.){
     // Vapour trapped at the foot of the high island drifts off the
     // fracture toes, leaving the silhouettes at the harbour clear.
     float crease=p.z+2544.-61.*sin(p.x*.0089)+42.*cos(p.x*.021);
     float humid=y-(1185.+71.*sin(p.x*.012+p.z*.0082));
     float falloff=exp(-.000063*humid*humid-.000029*crease*crease);
     vec3 q=p*.0074+clockT*vec3(.017,-.032,.026);
     float gust=noise3(q)*.617+.241*noise3(q*2.637)+.142*noise3(q*5.34);
     spray+=.548*falloff*smoothstep(.297,.784,gust);
     vec3 A=vec3((p.x-73.)/913.,(y-1241.)/99.,(p.z+2465.)/214.);
     A.y+=.491*sin(p.x*.0121+p.z*.0028)+.77*(gust-.517);
     float region=smoothstep(-681.,-441.,p.x)*(1.-smoothstep(954.,1212.,p.x));
     region*=smoothstep(-3051.,-2970.,p.z)*(1.-smoothstep(-2280.,-2134.,p.z));
     spray+=region*exp(-dot(A,A))*(.238+.632*smoothstep(.213,.726,gust));
   }
   float upper=1.-abs(y-(1073.+89.*cos(p.x*.004+p.z*.0039)))/187.;
   float lower=1.-abs(y-(359.+167.*sin(p.x*.0025+p.z*.0031)+91.*cos(p.z*.008)))/137.;
   float plume=1.-length(vec3((p.x+418.)*.00148,(y+154.)*.0035,(p.z-1870.)*.0046));
   float profile=sin(p.x*.0087+p.z*.00371)+.457*cos(p.x*.0173-p.z*.02128);
   float base=(1.-abs(y+537.+149.*profile+89.*sin(p.z*.013))/433.)*1.12;
   float sprayWind=smoothstep(1590.,1980.,p.z)*(1.-smoothstep(2230.,2590.,p.z));
   base=max(base,(1.-abs(y+213.+82.*profile)/208.)*sprayWind*.886);
   float shelve=1.-abs(y-1355.)/164.;
   float side=smoothstep(700.,1900.,abs(p.x)+max(0.,-p.z-1800.));
   float underside=(1.-smoothstep(-2630.,-1920.,p.z))*smoothstep(-3990.,-3180.,p.z)*(1.-smoothstep(1320.,2210.,abs(p.x+200.)));
   float mantle=1.-abs(y-(1011.+117.*cos(p.x*.0051)+69.*sin(p.z*.0083)))/249.;
   float band=max(max(upper*.766,lower*.683),max(max(base*1.49,plume*.91),shelve*side*.447));
   band=max(band,mantle*underside*1.15);
   // Horizontal bands follow the deep ravine and the lower crown of the island.
   float shelf=max(0.,mantle)*underside*smoothstep(835.,1080.,y)*(1.-smoothstep(1220.,1425.,y));
   if(band<-.08)return spray;
   vec3 t=(p+vec3(clockT*3.,0.,clockT*.91))*vec3(.0043,.0068,.0051);
   vec3 curl=vec3(noise3(t*.73+vec3(11.)),noise3(t*.95),noise3(t*.573+vec3(227.)))-.5;
   t+=curl*.873;
   t.x+=.36*sin(t.z*2.26+t.y);
   float n=noise3(t)*.399+noise3(t*2.53)*.298+noise3(t*5.21)*.177+noise3(t*12.1)*.092+noise3(t*24.)*.034;
   float cut=mix(.387,.562,smoothstep(-124.,72.,y));
   cut-=.017-.019*smoothstep(960.,1220.,y);
   cut+=.058*smoothstep(3900.,7560.,length(p-eye));
   spray+=shelf*(.012+.223*smoothstep(.362,.734,n+.177*curl.x));
   float nearFog=mix(.25,1.,smoothstep(140.,1320.,length(p-eye)));
   return spray+mix(nearFog,1.,1.-smoothstep(-200.,20.,y))*smoothstep(cut,cut+.307,n+.221*(band-1.))*max(0.,band)*mix(1.,.459,smoothstep(-144.,125.,y))*(1.-.89*smoothstep(-1000.,80.,p.z)*smoothstep(0.,90.,y));
 }
 void main(){
   vec3 d=ray(v);float plen=length(d);d/=plen;
   float reach=min(11200.,Z(v)*plen);
   vec3 C=vec3(0.);float tr=1.;
   float ha=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+.29*hash(gl_FragCoord.xy)+phaseSample);
   float phase=pow(max(dot(d,sun),0.),6.);
   float dt=reach/float(layers);
   float crossing=smoothstep(705.,1312.,eye.y);
   // Limit step size on the approach to a cloud, with denser samples near camera.
   for(int i=0;i<160;i++){
    if(i>=layers||tr<.012)break;
    float f=(float(i)+ha)/float(layers);
    float t=reach*f*(.27+.73*f);
    vec3 p=eye+d*t;float rho=cloud(p);
    if(crossing>.0001){
       if(p.y>216.&&p.y<3350.)starColumn(p,dt*(.27+1.46*f)*crossing,t,C,tr);
       rho*=mix(1.,.197+.186*smoothstep(1780.,3280.,t),crossing);
    }
    float side=max(0.,dot(sun,d));
    float mist=exp(-abs(p.y-399.)*.00162)+.38*exp(-abs(p.y-1510.)*.004);
    if(t<6100.&&mist>.075){
       float beam=incident(p);
       float m=dt*(.27+1.46*f)*mist*beam*exp(-.000396*t)*.000028;
       C+=tr*m*(1.-.866*crossing)*vec3(1.,.761,.512)*(.137+.54*side*side+2.36*phase);
    }
    if(rho>.001){
      float light=exp(-cloud(p+sun*36.)*1.39-cloud(p+sun*97.)*1.82-cloud(p+sun*210.)*1.044)*mix(.665,1.,incident(p));
      // Keep atomised water and underside vapour, move free haze out of the flight path.
      float anchored=max((1.-smoothstep(320.,755.,p.y))*(1.-smoothstep(-1140.,-500.,p.z)),
          (1.-smoothstep(-2480.,-1610.,p.z))*smoothstep(660.,995.,p.y));
      float a=1.-exp(-rho*dt*(.27+1.46*f)*mix(.0025,.0092,anchored));
      vec3 col=mix(vec3(.144,.225,.319),vec3(1.661,1.486,1.177),light);
      float penumbra=(1.-smoothstep(-2710.,-1975.,p.z))*smoothstep(-4270.,-3670.,p.z)*(1.-smoothstep(900.,1461.,p.y))*(1.-smoothstep(1370.,2090.,abs(p.x+239.)));
      col*=mix(vec3(1.),vec3(.281,.391,.518),penumbra*.91);
      vec3 bay=(p-vec3(16.,1130.,-2460.))/vec3(1272.,227.,532.);
      col*=mix(vec3(1.),vec3(.47,.544,.653),exp(-dot(bay,bay)*.731));
      float gorge=(1.-smoothstep(192.,887.,abs(p.y-262.)))*smoothstep(-2130.,-1300.,p.z)*(1.-smoothstep(-1150.,-790.,p.z));
      col*=mix(vec3(1.),vec3(.526,.655,.812),gorge*.817);
      col+=vec3(.17,.127,.092)*smoothstep(.10,.66,light)*rho;
      col+=vec3(1.,.672,.346)*phase*(.31+.86*light);
      col=mix(col,vec3(.503,.632,.79),1.-exp(-.000082*t));
      col*=mix(vec3(1.),mix(vec3(.032,.068,.148),vec3(.208,.142,.193),.09+.48*phase+.185*light),crossing);
      C+=tr*a*col;tr*=1.-a;
    }
   }
   gl_FragColor=vec4(C,tr);
 }
`
const dome=`
   uniform sampler2D hdr;
   vec3 openSky(vec3 p){
    float h=max(.001,p.y);
    vec2 u=vec2(atan(p.x,-p.z)*.15915494+.783450555,.5+asin(min(1.,h))*.31831*.84);
    vec3 rgb=texture2D(hdr,u).rgb;
    float f=max(dot(sun,p),0.);
    rgb=mix(rgb,vec3(dot(rgb,vec3(.25,.63,.12))),.106);
    rgb=rgb*vec3(.747,.862,.974)*(.41+.218*pow(f,4.));
    float sunHalo=pow(f,6.);
    rgb=mix(mix(vec3(.468,.535,.614)+sunHalo*vec3(.143,.088,.044),vec3(.628,.683,.768)+sunHalo*vec3(.127,.064,.026),smoothstep(-.064,.063,p.y)),rgb,smoothstep(-.026,.143,p.y));
    // Distant airlight is evaluated along the same ray as the skydome.
    float highSun=smoothstep(.999966,.999986,f);
    rgb+=vec3(1.,.638,.284)*(.43*pow(f,15.)+1.92*pow(f,157.)+12.2*pow(f,6200.)+128.*highSun);
    float lum=dot(rgb,vec3(.22,.655,.125));
    rgb*=mix(.726,1.05,smoothstep(.341,1.389,lum));
    return rgb;
   }`
const merge=dome+celestialSky+`
 uniform sampler2D clouds,ind,lastFilm;
 uniform float historyWeight;
 uniform vec2 halfInv;
 uniform float haze,enableGI;
 void main(){
   float z=Z(v);vec3 d=ray(v);float len=length(d)*z;d=normalize(d);
   vec4 fog=vec4(0.),ao=vec4(0.);float total=.00001;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 u=v+vec2(float(i),float(j))*halfInv*.81;
      float ztap=Z(u);
      float w=(ztap-z)/max(1.,min(z,ztap));
      float weight=(i==0&&j==0?1.5:1.)/(1.+w*w*371.);
      fog+=weight*texture2D(clouds,u);ao+=weight*texture2D(ind,u);total+=weight;
   }
   fog/=total;ao/=total;
   vec3 c=texture2D(image,v).rgb;
   // Only reconstruct defocused background footprints, rejecting edges by depth.
   // Additional circle-of-confusion footprint for the 33-degree tracking shot.
   // Filter only the far hillside. Neither the wing edge nor another bird contributes.
   if(eye.y>446.&&eye.y<462.&&eye.z> -1050.&&eye.z< -980.&&eye.x> -540.&&eye.x< -454.&&z>15.){
     vec2 diskC=inv*(.00356/inv.y)*smoothstep(15.,119.,z);
     vec3 bufC=c*1.17;float wC=1.17;
     for(int i=0;i<21;i++){
        float alphaC=float(i)*2.39996323+phaseSample*6.2831853;
        vec2 p=v+vec2(cos(alphaC),sin(alphaC))*diskC*sqrt((float(i)+.51)/21.);
        float w=smoothstep(14.,20.,Z(p));
        bufC+=texture2D(image,p).rgb*w;wC+=w;
     }
     c=bufC/wC;
   }
   if(eye.x< -58.&&eye.y<7.&&eye.y>4.89&&z>6.2){
     vec2 dUV=inv*mix(.726,1.944,smoothstep(6.2,16.,z));
     vec3 lensSum=c*1.4; float lensW=1.4;
     for(int a=0;a<9;a++){
        float beta=float(a)*2.39996323+phaseSample*6.2831853;
        vec2 p=v+vec2(cos(beta),sin(beta))*dUV*sqrt((float(a)+.5)/7.5);
        float w=smoothstep(5.1,6.2,Z(p));
        lensSum+=texture2D(image,p).rgb*w;lensW+=w;
     }
     c=lensSum/lensW;
   }
   if(any(greaterThanEqual(floatBitsToUint(c)&uvec3(0x7fffffffu),uvec3(0x7f800000u))))c=texture2D(image,v+vec2(inv.x*2.,.0)).rgb;
   c=clamp(c,0.,208.);ao=clamp(ao,0.,2.45);
   // AO is unreliable across a depth break and has no meaning on a sky ray.
   float depthRange=max(abs(Z(v+vec2(inv.x,0.))-z),abs(Z(v+vec2(0.,inv.y))-z));
   ao=mix(ao,vec4(0.,0.,0.,1.),max(smoothstep(.23,.66,depthRange/max(1.,z)),smoothstep(2300.,4200.,z)));
   vec3 bounced=c*(ao.a+ao.rgb*.41)+ao.rgb*.042;
   c=mix(c,bounced,enableGI);
   if(any(greaterThanEqual(floatBitsToUint(c)&uvec3(0x7fffffffu),uvec3(0x7f800000u))))c=texture2D(image,v+vec2(0.,2.*inv.y)).rgb;
   float sunAmount=max(0.,dot(d,sun));
   float warm=pow(sunAmount,4.);
   vec3 air=mix(vec3(.167,.249,.354),vec3(.742,.604,.472),warm*.854);
   float optical=len*haze*(1.+1.624*smoothstep(3100.,8610.,len));
   optical*=(.86-.41*smoothstep(160.,1820.,eye.y+.5*d.y*len))*mix(.55,1.,smoothstep(60.,1750.,len));
   float rangeGate=smoothstep(360.,3200.,len);
   optical*=.56+.744*rangeGate;
   // A cooler atmosphere separates the successive ridge lines.
   float distant=smoothstep(4300.,9800.,len);
   optical*=1.+.62*distant;
   float slope=eye.y+d.y*len;
   // A short downward path through the boundary layer scatters less than
   // a grazing path of equal length over the river. Keep the high ridge veil.
   float lowHouses=smoothstep(210.,495.,eye.y)*(1.-smoothstep(38.,129.,slope))*(1.-smoothstep(2400.,4100.,len));
   optical*=1.-.207*lowHouses;
   float stratus=smoothstep(4650.,7150.,len)*(1.-smoothstep(800.,1830.,slope));
   optical+=stratus*.616;
   optical*=1.-.194*smoothstep(1340.,1720.,slope)*(1.-smoothstep(4300.,6100.,len));
   float valley=1.-smoothstep(38.,246.,eye.y);
   optical*=1.+.655*valley*smoothstep(90.,960.,len);
   float upland=valley*smoothstep(620.,1210.,slope);
   optical*=1.-.273*upland*(1.-smoothstep(2660.,3710.,len));
   optical+=.288*upland*smoothstep(2870.,4060.,len);
   air=mix(air,mix(vec3(.253,.335,.431),vec3(.674,.67,.649),warm),
        .717*upland*smoothstep(1800.,3380.,len));
   float mountainRain=(1.-smoothstep(325.,1050.,abs(eye.y-398.)))*smoothstep(-2310.,-1600.,eye.z)*(1.-smoothstep(-1038.,-349.,eye.z));
   optical+=.156*mountainRain*smoothstep(242.,1770.,len);
   air=mix(air,vec3(.407,.456,.504),.145*rangeGate+.226*distant);
   air*=.951+.116*smoothstep(820.,1690.,eye.y+d.y*len);
   vec3 skyTint=mix(vec3(.352,.417,.476),vec3(.605,.631,.667),smoothstep(.0,.134,d.y));
   air=mix(air,skyTint,smoothstep(6320.,12790.,len));
   optical*=mix(.465,.913,smoothstep(3930.,8370.,len));
   air*=vec3(.785,.821,.866);
   float palaceRay=smoothstep(1260.,1640.,eye.y)*(1.-smoothstep(-3248.,-2349.,eye.z));
   float rise=smoothstep(453.,1904.,len)*palaceRay;
   float toAxis=abs(eye.x+d.x*len+100.);
   optical+=rise*(.14+.319*smoothstep(191.,608.,toAxis));
   vec3 terminus=eye+d*len;
   float hall=smoothstep(1001.,1580.,eye.y)*(1.-smoothstep(-3123.,-2288.,eye.z));
   float recede=smoothstep(264.,401.,toAxis)*(1.-smoothstep(578.,849.,toAxis));
   float towers=recede*smoothstep(3431.,3613.,-terminus.z)*smoothstep(1512.,1709.,terminus.y);
   optical+=.372*hall*towers;
   air=mix(air,vec3(.364,.429,.509),.396*hall*towers);
   // Scatter through the damp air rising between the far side of the
   // crossing and the aerodrome. It attenuates only the distant tier.
   float across=smoothstep(627.,1315.,len)*smoothstep(1206.,1552.,eye.y)
      *smoothstep(954.,1370.,eye.x)*smoothstep(-2168.,-1686.,eye.z);
   optical+=across*.266;
   air=mix(air,vec3(.36,.437,.541),.48*across);
   // Thin, silver mountain atmosphere separates the celestial mask from the crest.
   air=mix(air,vec3(.349,.444,.539),rise*.358);
   float trans=exp(-optical)*(1.-smoothstep(9680.,15912.,len));
   // Haze integrates over the terrain; shaft visibility comes from the light atlas.
   if(len<9500.){float k=eye.y+d.y*len;air+=vec3(.025,.076,.069)*(1.-smoothstep(0.,240.,abs(k-12.)));}
   // fade to exactly the same HDR radiance at the last terrain ring. With
   // MSAA an edge can resolve to a sky depth but still carry a surface sample.
   float skyBlend=smoothstep(5490.,10910.,len);
   float rimAir=smoothstep(4470.,7210.,len)*(1.-smoothstep(1240.,1670.,slope))*smoothstep(711.,992.,slope);
   skyBlend=mix(skyBlend,1.,.384*rimAir);
   // Raw HDR already contains the skydome and transparent effects. Replacing
   // it with the bare sky would sever every transparent fall at the horizon.
   // The air becomes optically thin at the summit. Hide the far field
   // behind real silhouettes, without hiding nearby points in front.
   float celestial=smoothstep(705.,1312.,eye.y);
   float starTransmission=1.;
   vec3 glowStars=vec3(0.);
   if(celestial>.00001){
      glowStars=texture2D(fluxAtlas,v).rgb;
      vec3 afterglow=mix(vec3(.026,.056,.126),vec3(.182,.096,.086),.136+.787*warm);
      air=mix(air,afterglow,celestial*.984);
      float below=celestial*(1.-smoothstep(816.,1321.,slope));
      if(below>.0){
        float luminance=max(0.,dot(c,vec3(.24,.59,.17)));
        vec3 twilight=vec3(.111,.184,.389)*(.529*min(c,vec3(.835))+.285*min(.616,luminance));
        c=mix(c,twilight,below*.977);
        air*=1.-.687*below;
      }
   }
   if(z>=farPlane*.996)c=texture2D(image,v).rgb;
   if(z<farPlane*.996){
      c=mix(air,c,trans);
      if(skyBlend>.0)c=mix(c,openSky(d),skyBlend);
   }
   if(celestial>.0){
     float back=z>=farPlane*.996?1.:smoothstep(4110.,9660.,len);
     if(back>.0001){
       vec3 farField=sidereal(d,openSky(d),starTransmission);
       c=mix(c,farField,back*celestial);
     }
   }
   c=c*fog.a+fog.rgb;
   if(celestial>.0){
      // Additional transmittance through long, edge-on dust paths.
      vec3 polar=normalize(vec3(-.337,1.,.119));
      float pathLength=1.-smoothstep(.02,.37,abs(dot(d,polar)));
      vec3 energy=glowStars*starTransmission*(.237+.763*pow(max(.0,fog.a),.817));
      c+=energy*celestial*(1.-.398*pathLength*(1.-fog.a));
   }
   // Forward scattering around a finite source, with depth gating on intervening eaves.
   vec3 pearlVec=vec3(-100.,2128.,-3852.)-eye;
   float pearlDistance=length(pearlVec);
   float rayDist=length(cross(pearlVec,d));
   if(dot(pearlVec,d)>0. && rayDist<581.){
      float fraction=smoothstep(pearlDistance-243.,pearlDistance-42.,len);
      float gl=exp(-rayDist*.0184)*1.472+exp(-rayDist*.0069)*.173;
      c+=vec3(1.,.621,.237)*gl*fraction*(1.-smoothstep(401.,573.,rayDist))*fog.a;
   }
   if(any(isnan(c))||any(isinf(c)))c=vec3(.157,.197,.223);
   c=max(vec3(.0),c);
   // Soft shoulder for subpixel glints, before spatial/temporal integration.
   float maxRGB=max(c.r,max(c.g,c.b));
   if(maxRGB>4.5)c*=(4.5+6.*(1.-exp((4.5-maxRGB)/6.)))/maxRGB;
   if(historyWeight>0.)c=mix(c,textureLod(lastFilm,v,0.).rgb,historyWeight);
   gl_FragColor=vec4(c,1.);
 }
`
const optics=`
 uniform sampler2D bloom,transition;
 uniform float dissolve;
 uniform float focus,shutter,film,exposure,edgeFade;
 uniform highp sampler3D agx;
 uniform float multisampled;
 float lanczos(float x){
    if(abs(x)>=3.)return 0.;
    if(abs(x)<.0003)return 1.;
    x*=3.14159265;
    return 3.*sin(x)*sin(x/3.)/(x*x);
 }
 vec3 filmic(vec3 x){
   vec3 shaper=clamp(log2(max(x,vec3(0.))*126.+1.)/13.,0.,1.);
   return texture(agx,(.5+64.*shaper)/65.).rgb;
 }
 void main(){
   vec2 axis=v-.5;float rad=dot(axis,axis);
   vec2 uv=.5+axis*(.987+.03*rad);
   // Normalised, windowed-sinc reconstruction in radiance space.
   float scale=1./(2560.*inv.x);
   vec2 pixel=uv/inv-.5,base=floor(pixel);
   vec3 c=vec3(0.),low=vec3(1e7),high=vec3(0.);float den=0.;
   for(int row=-4;row<=5;++row){
     float wy=lanczos((base.y+float(row)-pixel.y)/scale);
     for(int col=-4;col<=5;++col){
       vec2 st=base+vec2(float(col),float(row));
       float k=wy*lanczos((st.x-pixel.x)/scale);
       vec3 rgb=textureLod(image,(st+.5)*inv,0.).rgb;
       if(abs(st.x-pixel.x)<=.75*scale&&abs(st.y-pixel.y)<=.75*scale){
          high=max(high,rgb);low=min(low,rgb);
       }
       c+=rgb*k;den+=k;
     }
   }
   c=clamp(c/den,low,high);
   float mipBias=log2(1./(1920.*inv.x));
   // Low-amplitude, band-limited detail on the integrated HDR image.
   float local=luma(c);
   float small=luma(textureLod(bloom,uv,1.4+mipBias).rgb);
   float medium=luma(textureLod(bloom,uv,4.17+mipBias).rgb);
   float acutance=clamp(log2((local+.036)/(small+.036)),-.66,.66);
   float separation=clamp(log2((small+.062)/(medium+.062)),-.83,.83);
   c*=exp2(.049*acutance+.05*separation);
   vec3 glow=vec3(0.);
   for(int l=2;l<=6;l++){
     vec3 br=textureLod(bloom,uv,float(l)+mipBias).rgb;
     glow+=max(vec3(0.),br-.915)*.0241;
   }
   // Weak chromatic veiling glare only around sources above diffuse white.
   c=(c+glow*vec3(1.07,.984,.863))*(1.-.57*rad);
   float reflected=dot(textureLod(bloom,vec2(.5),8.+mipBias).rgb,vec3(.22,.66,.12));
   float compensation=clamp(pow(.255/(reflected+.05),.095),.91,1.142);
   c*=vec3(1.019,1.,.978)*exposure*compensation;
   // Shallow toe to preserve the color of the darkest eaves.
   c+=vec3(.0046,.0053,.0061)*exp(-5.*max(luma(c),0.));
   vec3 encoded=filmic(c);
   float baseY=luma(encoded);
   encoded+=.117*baseY*(1.-baseY)*(baseY-.47)*2.4;
   encoded=encoded*.985+vec3(.0096,.0115,.0135);
   float lum=luma(encoded);
   encoded=mix(vec3(lum),encoded,.967);
   float grain=hash(gl_FragCoord.xy+mod(clockT*51.,790.))-.5;
   encoded+=grain*(.011+.004*smoothstep(.0,.3,lum))*film;
   if(dissolve>.0001)encoded=mix(encoded,texture2D(transition,v).rgb,dissolve);// 10-bit RGB readback for video conversion, high 2 bits opaque.
    uvec3 sig=uvec3(1023.*clamp(encoded*edgeFade,0.,1.)+.5);
    uint pix=(3u<<30u)|(sig.r<<20u)|(sig.g<<10u)|sig.b;
    gl_FragColor=vec4(uvec4(pix,pix>>8u,pix>>16u,pix>>24u)&uvec4(255u))/255.;
 }
`
function quad(f,u){
 let mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:vs,fragmentShader:common+f,uniforms:u,depthTest:false,depthWrite:false}));mesh.frustumCulled=false;return mesh
}
const mk=(depth=false,mip=false)=>{const a=new T.WebGLRenderTarget(64,64,{type:mip?T.FloatType:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:depth,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter})
 if(depth){a.depthTexture=new T.DepthTexture(64,64,T.UnsignedIntType);a.depthTexture.minFilter=a.depthTexture.magFilter=T.NearestFilter}return a}
function noiseTex(){let s=rng(55491),p=new Uint8Array(256*256*2);for(let j=0;j<p.length;j+=2)p[j]=Math.floor(s()*255);
 for(let i=0;i<256;i++)for(let j=0;j<256;j++)p[(i*256+j)*2+1]=p[(((i+17)&255)*256+((j+37)&255))*2]
 const t=new T.DataTexture(p,256,256,T.RGFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
export async function opticsRig(renderer,scene,cam,quality){
 const [env,agx,contacts,surfaces]=await Promise.all([new HDRLoader().loadAsync('./data/dawn.hdr'),loadDisplay(T),loadContacts(T),loadSurfaces(T)])
 env.mapping=T.EquirectangularReflectionMapping;env.wrapS=T.RepeatWrapping;
 scene.environment=env;scene.environmentIntensity=daylight.skyGain;scene.environmentRotation.y=3.351768688;
 const sun=V(...daylight.direction).normalize()
 const sunX=V(0,1,0).cross(sun).normalize(),sunY=sun.clone().cross(sunX).normalize(),sunPoint=V()
 const hemi=new T.HemisphereLight(0xb0d3fb,0xecc08f,.68)
 const sol=new T.DirectionalLight(0xffffff,daylight.power[0]*1.551)
 sol.color.setRGB(...daylight.power.map(x=>x/daylight.power[0]))
 sol.castShadow=true
 const shadow=sol.shadow;shadow.mapSize.setScalar(quality===0?2048:quality===2?8192:4096);shadow.bias=-.000027;shadow.radius=1.65;shadow.autoUpdate=false;shadow.needsUpdate=true
 scene.add(sol,sol.target,hemi)
 const sky=new T.Mesh(new T.SphereGeometry(23500,40,18),new T.ShaderMaterial({
   uniforms:{hdr:{value:env},sun:{value:sun}},depthWrite:false,side:T.BackSide,
   vertexShader:`varying vec3 travel;void main(){travel=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
   fragmentShader:`varying vec3 travel;uniform vec3 sun;`+dome+`void main(){gl_FragColor=vec4(openSky(normalize(travel)),1.);}`
 }))
 sky.name='Morning • sky';sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky)
 const raw=mk(true),hazeRT=mk(),bounce=mk(),final=mk(false,true),aux=mk(false,true)
 raw.samples=0;
 const master=new T.WebGLRenderTarget(2560,1440,{type:T.UnsignedByteType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,generateMipmaps:false});
 const lastImage=new T.FramebufferTexture(64,64);lastImage.minFilter=lastImage.magFilter=T.LinearFilter;
 const U={lockAirship:{value:0}};for(const [k,v] of Object.entries({hdr:env,fallSteps:24,multisampled:0,agx,phaseSample:0,lastFilm:aux.texture,historyWeight:0,shadowProjection:shadow.matrix,solarZ:null,strataNoise:null,solarVec:sun,transition:lastImage,dissolve:0,image:raw.texture,depthTex:raw.depthTexture,noises:noiseTex(),clouds:hazeRT.texture,ind:bounce.texture,bloom:final.texture,rayX:V(),rayY:V(),rayZ:V(),eye:cam.position,oldPV:new T.Matrix4(),nearPlane:cam.near,farPlane:cam.far,inv:new T.Vector2,halfInv:new T.Vector2,clockT:0,sun,focus:30,shutter:0,film:0,exposure:1.24,edgeFade:1,radiusGI:1.,layers:quality===2?48:quality===1?30:18,haze:.000089,enableGI:.64}))U[k]={value:v}
 Object.assign(U,contacts)
 const getSunOccluders=wideSun(renderer,scene,sun,quality,U)
 const drawStars=starAtlas(renderer,cam,U,quality)
 U.strataNoise=U.noises
 const passes=[indirect,fog,merge,optics].map(f=>quad(f,U)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function resize(w,h){
   let hw=Math.round(w*(quality===0?.4:.57)),hh=Math.round(h*(quality===0?.4:.57))
   lastImage.dispose();lastImage.image.width=w;lastImage.image.height=h;lastImage.needsUpdate=true;U.dissolve.value=0;raw.setSize(w,h);final.setSize(w,h);aux.setSize(w,h);hazeRT.setSize(hw,hh);bounce.setSize(hw,hh)
   U.inv.value.set(1/w,1/h);U.halfInv.value.set(1/hw,1/hh)
 }
 const prev=new T.Matrix4(),cur=new T.Matrix4();let last=-1,prior=-5,lastCam=new T.Vector3(99999,9999,9999),shadowKey=-1
 let disc=0
 function light(i,dynamic=false,force=false,sample=0){
   getSunOccluders()
   // Integrate the area of the sun across stationary HDR samples. Every
   // primary ray sees the same atmosphere but a different part of the disc.
   const shift=disc!==sample;disc=sample
   sunPoint.copy(sun)
   if(sample){
     const phi=sample*2.39996323,rad=daylight.angularRadius*Math.sqrt((sample*.754877666)%1.)
     sunPoint.addScaledVector(sunX,rad*Math.cos(phi)).addScaledVector(sunY,rad*Math.sin(phi)).normalize()
   }
   // Each moving sequence has its own sun frustum; no frustum pumping while cruising.
   const track=[ [0,340,-440,5300],[-59,8,-7,195],[-330,344,-1350,1420],[1000,1190,-2280,2080],[-147,1660,-3400,1990],[-127,40,970,4800] ]
   let [x,y,z,w]=track[i]
   const exposurePlan=cam.userData.cutIndex
   U.lockAirship.value=(exposurePlan===9||exposurePlan===10)?1:0
   if(exposurePlan===3||exposurePlan===4){x=45;y=20;z=-116;w=151}
   if(exposurePlan===5){x=0;y=-31;z=2012;w=1120}
    if(exposurePlan===6){x=-497;y=452;z=-1015;w=68}
   if(exposurePlan===9||exposurePlan===10){x=648;y=1396;z=-1807;w=619}
   if(exposurePlan===11||exposurePlan===15){x=1700;y=1750;z=-2800;w=3540}
   if(exposurePlan===13||exposurePlan===14){x=1400;y=1642;z=-1910;w=1302}
   if(exposurePlan===16||exposurePlan===17||exposurePlan===18){x=1530;y=1693;z=-2700;w=1610}
   if(exposurePlan===19){x=-100;y=1977;z=-3490;w=524}
   const needed=dynamic&&Math.hypot(cam.position.x-x,cam.position.z-z)>w*.52
   if(needed){x=cam.position.x;y=cam.position.y;z=cam.position.z;w=y<25?200:2500}
   if(shift||shadowKey!==i||force||lastCam.distanceTo(V(x,y,z))>w*.22){
    lastCam.set(x,y,z);shadowKey=i;sol.position.copy(sunPoint).multiplyScalar(w*1.55).add(lastCam);sol.target.position.copy(lastCam);sol.target.updateMatrixWorld();sol.updateMatrixWorld()
    Object.assign(shadow.camera,{left:-w*.5,right:w*.5,top:w*.5,bottom:-w*.5,near:.2,far:w*3.5});shadow.camera.updateProjectionMatrix();shadow.normalBias=w*(sample?.000054:.000082);shadow.radius=sample?1.:1.582;shadow.needsUpdate=true
   }
 }
 function render(t,i,freeze=false,drawWater=null,sample=0,finalize=false){
   const target=(sample%2?aux:final)
   U.bloom.value=target.texture
   U.lastFilm.value=(sample%2?final:aux).texture
   U.historyWeight.value=sample/(sample+1)
   U.phaseSample.value=(sample*13%window.currentN)/window.currentN
   U.multisampled.value=sample>1?1.:0.
   U.fallSteps.value=55
   let k=Math.tan(cam.fov*Math.PI/360)
   cam.updateMatrixWorld()
   cur.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   U.rayX.value.setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(cam.aspect*k)
   U.rayY.value.setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(k)
   U.rayZ.value.setFromMatrixColumn(cam.matrixWorld,2).negate().addScaledVector(U.rayX.value,cam.projectionMatrix.elements[8]).addScaledVector(U.rayY.value,cam.projectionMatrix.elements[9])
   U.nearPlane.value=cam.near;U.farPlane.value=cam.far
   U.oldPV.value.copy(last===i&&!freeze&&Math.abs(prior-t)<.2?prev:cur);prev.copy(cur);last=i;prior=t
   U.focus.value=[875,12,158,330,430,1030][i];U.clockT.value=t
   U.exposure.value=[1.299,1.414,1.394,1.247,1.261,1.282][i]
   if(i===1&&cam.fov<34)U.exposure.value=1.46
   if(i===2&&cam.fov<42)U.exposure.value=1.424
   if(i===4&&cam.fov<37)U.exposure.value=1.249
   if(i===4)U.exposure.value=1.396
   U.haze.value=[.000089,.000117,.000107,.000099,.000111,.00011][i]
   renderer.setRenderTarget(raw);renderer.render(scene,cam)
   if(drawWater)drawWater(raw,renderer)
   drawStars(raw.width,raw.height)
   U.solarZ.value=shadow.map?.texture
   U.image.value=raw.texture
   const out=[bounce,hazeRT,target,master]
   for(let j=0;j<(finalize?4:3);j++){if(j===3)U.image.value=target.texture;renderer.setRenderTarget(out[j]);renderer.render(passes[j],ortho)}
 }
 return {U,master,sun,sky,resize,light,render,raw,surfaces,
   present:()=>{renderer.setRenderTarget(null);renderer.render(passes[3],ortho)},
   compile:()=>Promise.all(passes.map(p=>renderer.compileAsync(p,ortho,scene))),hold:()=>renderer.copyFramebufferToTexture(lastImage)}
}
