// Real surfaces at metric scale. The relief gradient is evaluated in the
// material's local tangent frame to retain correct parallax during a free flight.
const kinds={
 'rough_linen':[.28707,.40992,.61567],
 'hessian_380':[.43721,.28332,.14904],
 'ceramic_roof_01':[.29662,.19327,.09541],
 'granite_wall':[.17344,.12061,.07098],
 'rusty_metal_04':[.10633,.07388,.05643],
 'rough_wood':[.158,.132,.105],
 'bark_willow':[.058,.039,.025],
 'lichen_rock':[.070,.057,.041],
 'seaworn_stone_tiles':[.25,.203,.151],
 'red_plaster_weathered':[.309,.144,.086],
 'mossy_rock':[.172,.162,.108],
 'white_plaster_rough_01':[.213,.175,.101]
}
export async function loadSurfaces(T){
 const result={}
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries(kinds).map(async([id,g])=>{
    const f=await Promise.all(['Diffuse','nor_gl','arm'].map(async k=>{
      let m=await loader.loadAsync('./data/'+id+'-'+k+'1k.jpg')
      m.name=id+' / '+k;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8
      if(k==='Diffuse')m.colorSpace=T.SRGBColorSpace
      return {value:m}
    }))
    result[id]={realColor:f[0],realNormal:f[1],realProperties:f[2],realMean:{value:new T.Vector3(...g)}}
 }))
 return result
}
export function assignment(key){
 if(key==='潮木'||key==='旧榆'||key==='榉木')return 'rough_wood'
 if(key.endsWith('bark'))return 'bark_willow'
 if(key.endsWith('wood'))return 'rough_wood'
 if(key.endsWith('stone')||key==='河埠砖')return 'seaworn_stone_tiles'
 if(key.endsWith('glaze')||key==='粗陶')return 'lichen_rock'
 if(key.endsWith('tile'))return 'ceramic_roof_01'
 if(key.endsWith('gold'))return 'rusty_metal_04'
 if(key==='云桥 · 老石拱券')return 'mossy_rock'
 if(key==='云桥 · 凿痕与灰缝')return 'granite_wall'
 if(key.endsWith('瓦陇'))return 'ceramic_roof_01'
 if(key.endsWith('山墙'))return 'white_plaster_rough_01'
 if(key==='麻布'||key==='旧帆')return 'rough_linen'
 if(key==='篾编'||key==='粗麻包')return 'hessian_380'
 return ''
}
export const topo=`
 varying vec2 fiberUV;
 uniform sampler2D realColor,realNormal,realProperties;
 uniform vec3 realMean;
 vec3 tiltSurface(vec3 n,vec3 pos,vec2 u,vec2 amount){
   vec3 dx=dFdx(pos),dy=dFdy(pos);
   vec2 tx=dFdx(u),ty=dFdy(u);
   vec3 x=cross(dy,n),y=cross(n,dx);
   vec3 T=ty.x*y+tx.x*x,B=ty.y*y+tx.y*x;
   float L=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
   return normalize(n+(T*amount.x+B*amount.y)*L);
 }
`
export function relief(name,domain){
 const wet=name==='潮木', plank=domain==='rough_wood'&&!name.endsWith('wood'), wood=name.endsWith('wood'),
 rock=name.endsWith('stone'),stone=domain==='seaworn_stone_tiles',
 glaze=name.endsWith('glaze'),roof=name.endsWith('tile')||glaze,bark=name.endsWith('bark'),
 metal=name.endsWith('gold'),jar=name==='粗陶',cloth=name==='麻布'||name==='旧帆'||name==='篾编'||name==='粗麻包',
 vault=domain==='granite_wall',town=domain==='ceramic_roof_01'&&!roof
 const voussoir=name==='云桥 · 老石拱券'
 const uv=voussoir?'fiberUV*vec2(.798,.827)+vec2(.062*strata,.025*strip)+patP.zy*vec2(.031,-.008)':vault?'vec2(patP.x+patP.z,patP.y)*(1./6.73)+vec2(.091*strip,.019*strata)':town?'fiberUV*(1./3.5)':
  plank?'fiberUV*vec2(.79,1.38)':bark?'fiberUV*vec2(.74,1.04)+.003*coord':
  rock?'fiberUV*1.473+patP.xz*.0026':stone?'fiberUV*1.62':wood?'fiberUV*vec2(1.921,.698)+coord*.00621':
  glaze?'coord*.209+vec2(.1,.06)*patP.y':roof?'fiberUV*vec2(.487,.682)+.0084*coord':metal?'fiberUV*.46+coord*.076':
  jar?'fiberUV*2.318':name==='粗麻包'?'fiberUV*1.127':name==='旧帆'?'fiberUV*5.47':
  name==='麻布'?'fiberUV*8.844':cloth?'fiberUV*1.92':'vec2(patP.x+.66*patP.z,patP.y)*.152'
 return `
    vec2 naturalUV=${uv};
    vec3 rawTint=texture2D(realColor,naturalUV).rgb;
    vec3 mineral=clamp(rawTint/realMean,.075,3.41);
    vec2 roughAO=texture2D(realProperties,naturalUV).rg;
    vec2 cracks=texture2D(realNormal,naturalUV).xy*2.-1.;
    float fibre=dot(mineral,vec3(.32,.52,.16));
    float pores=roughAO.x;
    float fidelity=1.-smoothstep(.19,.77,max(length(dFdx(naturalUV)),length(dFdy(naturalUV))));
    float microOcclusion=mix(1.,min(1.,pores*1.078),.69);
    ${voussoir?`
      vec2 splitUV=mat2(.48,-.771,.87,.39)*naturalUV*2.237+vec2(.446,.839);
      vec3 bands=texture2D(realColor,splitUV).rgb/realMean;
      float lime=clamp(dot(bands,vec3(.28,.56,.16)),.32,1.71);
      float tooth=clamp(.623*fibre+.377*lime,.326,1.63);
      float seep=layerN(vec2(.017*patP.y+.008*patP.x,.043*patP.x-.014*patP.z)+.16*strata);
      float moss=smoothstep(.477,.793,.447*seep+.341*strata+.128*micro+.243*max(.0,mineral.g-mineral.r));
      diffuseColor.rgb*=mix(.801+.216*tooth,.453+.59*tooth,.674*fidelity);
      diffuseColor.rgb*=mix(vec3(.965,.947,.886),vec3(.468,.541,.392),moss*.76)*mix(1.,microOcclusion,.477);
      vec2 dry=texture2D(realNormal,splitUV).xy*2.-1.;
      normal=tiltSurface(normal,-vViewPosition,naturalUV,(.443*cracks+.167*dry)*fidelity);
      roughnessFactor=clamp(.696+.27*roughAO.y-.241*moss,.374,.979);
    `:vault?`
      float rowShadow=clamp(1.-microOcclusion,.0,.9);
      float rockTone=clamp(dot(mineral,vec3(.49,.408,.102)),.13,1.93);
      float shape=mix(.662+.39*rockTone,rockTone,.42*fidelity);
      float streaks=layerN(vec2(.401*(patP.x+patP.z),.018*patP.y)+.197*pat);
      float seepage=smoothstep(.336,.841,.56*streaks+.31*strip+.13*strata);
      diffuseColor.rgb*=shape*mix(1.,microOcclusion,.804)*mix(vec3(1.082,1.049,1.02),vec3(.68,.745,.632),seepage);
      normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.836*fidelity);
      roughnessFactor=clamp(roughnessFactor+.21*(roughAO.y-.531)-.16*rowShadow,.243,.934);
    `:town?`
      float cinder=dot(mineral,vec3(.577,.31,.113));
      float weed=smoothstep(.383,.799,mineral.g-mineral.r+strip*.48);
      float v=mix(1.,clamp(cinder,.336,1.472),.84);
      diffuseColor.rgb*=v*mix(vec3(.996,.973,.93),vec3(.412,.633,.377),weed*.63)*microOcclusion;
      normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.574*fidelity);
      roughnessFactor=clamp(.391+.327*roughAO.y-.052*strip+.091*weed,.32,.754);
    `:cloth?`
      float thread=mix(1.,clamp(dot(mineral,vec3(.34,.47,.19)),.466,1.467),.85);
      float crease=smoothstep(.378,.795,layerN(fiberUV*vec2(3.779,2.11))*.8+.2*strip);
      diffuseColor.rgb*=thread*(.861+.227*crease)*(.754+.24*pores);
      float dryDust=smoothstep(.42,.872,layerN(coord*3.17)+.17*strip);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.147,1.13,1.156),dryDust);
      normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.661*fidelity);
      roughnessFactor=clamp(.675+.278*roughAO.y-.103*crease,.624,.977);
    `:plank?`
     float raised=smoothstep(1.01,1.73,fibre);
     vec3 timber=mix(vec3(.785,.759,.725),vec3(1.28,1.24,1.23),.18+.59*raised);
     diffuseColor.rgb*=clamp(.23+mineral*.91,.21,2.32)*timber*microOcclusion;
     diffuseColor.rgb=mix(diffuseColor.rgb,rawTint*vec3(.855,.793,.669),(.126+.142*raised)*(.615+.385*strip));
     vec2 n2=texture2D(realNormal,naturalUV*vec2(4.2,1.884)).rg*2.-1.;
     normal=tiltSurface(normal,-vViewPosition,naturalUV,(cracks*.869+n2*.453)*fidelity);
     float grainWet=smoothstep(.398,.684,layerN(patP.xz*vec2(2.3,6.38)+patP.y*2.31)*.62+strata*.28+micro*.10);
     float decay=smoothstep(.461,.762,runnels*.39+micro*.21+strata*.40)*damp;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.031,.009),decay*.607);
     diffuseColor.rgb*=1.-.219*damp-.146*grainWet;
     roughnessFactor=clamp(.46+.32*roughAO.y+.168*(pores-.885)-.16*damp-${wet?'.241':'.098'}*grainWet+.132*(fibre-1.),.297,.931);
    `:bark?`
     diffuseColor.rgb*=clamp(.24+mineral*.92,.21,2.41)*microOcclusion;
     diffuseColor.rgb*=mix(vec3(1.12),vec3(.48,.69,.491),smoothstep(.49,.74,strip*.61+strata*.39));
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*1.18*fidelity);
     roughnessFactor=.696+.264*roughAO.y;
    `:stone?`
     float soot=smoothstep(.846,1.32,1.-pores+.57*fibre);
     diffuseColor.rgb*=clamp(.47+.677*mineral,.42,1.85)*microOcclusion;
     diffuseColor.rgb*=mix(vec3(1.06,.997,.962),vec3(.533,.528,.385),.45*soot+.37*stain);
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.766*fidelity);
     roughnessFactor=clamp(roughnessFactor+.137*(roughAO.y-.5)-.062*(fibre-1.)+.129*soot,.257,.956);
    `:wood?`
     // Lacquer wears through first where the fibres open and retain moisture.
     float woodValue=clamp(dot(mineral,vec3(.435,.369,.196)),.217,2.378);
     float oil=layerN(vec2(fiberUV.x*6.25+.081*patP.y,fiberUV.y*1.82+.034*patP.z));
     float breakUp=layerN(coord*.71+oil*.347);
     float exposed=smoothstep(.251,.704,.24*stain+.28*(1.-woodValue)+.336*breakUp+.31*oil);
     float soot=smoothstep(.5,.824,.56*strata+.17*micro+.27*strip);
     diffuseColor.rgb*=mix(1.,woodValue,.22+.56*exposed)*microOcclusion;
     vec3 timber=vec3(.142,.072,.033)*clamp(woodValue,.38,1.638);
     diffuseColor.rgb=mix(diffuseColor.rgb,timber,exposed*.61);
     diffuseColor.rgb*=mix(vec3(1.03,1.,.958),vec3(.632,.68,.64),.709*soot);
     roughnessFactor=clamp(.426+roughAO.y*.246+.191*exposed-.16*oil+.145*soot,.367,.91);
     metalnessFactor=.008;
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*(.393+.419*exposed)*fidelity);
    `:roof?`
     float fissure=1.-smoothstep(.154,.513,fibre);
     float chalk=smoothstep(1.32,2.31,fibre)*smoothstep(.304,.677,strip);
     float lesion=smoothstep(.587,.854,mineral.g*.129+.427*strip+.344*pat+.089*runnels);
     vec3 variation=clamp(.634+.432*mineral,.64,1.553);
     diffuseColor.rgb*=mix(vec3(1.),variation,.765)*microOcclusion;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.142,.131,.092),chalk*.213+lesion*.167);
     diffuseColor.rgb*=1.-.28*fissure;
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*(.193+.414*chalk+.16*stain)*fidelity);
     roughnessFactor=clamp(.395+.25*roughAO.y+.173*chalk+.107*fissure+.196*(pat-.51)-.138*glazeWet+.069*runnels,.327,.92);
     float fired=layerN(fiberUV*vec2(4.82,2.627));
     float ashMark=smoothstep(.442,.816,fired*.59+strip*.28+pat*.24);
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*(.134+.238*ashMark)*fidelity);
     diffuseColor.rgb*=vec3(.838,.894,.816)*(.757+.54*fired);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.094,.051),ashMark*.366);
     roughnessFactor=clamp(roughnessFactor+.187*(fired-.41)+.12*ashMark,.27,.948);
    `:metal?`
     float pit=smoothstep(.391,.892,1.-fibre+.232*stain+.117*strip);
     diffuseColor.rgb*=clamp(.704+.321*fibre,.684,1.318);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.061,.108,.087),pit*.49);
     roughnessFactor=clamp(roughnessFactor+.193*pit+.15*(roughAO.y-.47),.24,.84);
     metalnessFactor*=1.-pit*.45;
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.197*fidelity);
    `:jar?`
     diffuseColor.rgb*=clamp(.791+.236*mineral,.78,1.46);
     float firedClay=smoothstep(.28,.46,runnels*.37+fibre*.31);
     diffuseColor.rgb*=.706+.42*firedClay;
     roughnessFactor=.29+.165*(1.-firedClay)+.12*(roughAO.g-.42);
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.135*fidelity);
    `:`
     diffuseColor.rgb*=clamp(.33+.738*mineral,.32,1.43)*microOcclusion;
     normal=tiltSurface(normal,-vViewPosition,naturalUV,cracks*.679*fidelity);
     roughnessFactor=clamp(.48+.35*roughAO.y+.06*stain,.52,.952);
    `}
 `
}