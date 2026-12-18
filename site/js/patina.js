// All distances are in metres. A common sunward projection keeps the penumbra
// aligned with the crepuscular rays, even in the river's oblique reflection.
import {assignment,topo,relief} from './weather.js'
import {horizonTest} from './mountainlight.js'
export const skylight=`
 uniform sampler2D strataNoise;
 uniform float gildTime;
 uniform vec3 solarVec;
 float layerN(vec2 p){
   vec2 i=floor(p), q=fract(p);q=q*q*(3.-2.*q);
   return textureLod(strataNoise,(i+.5+q)/256.,0.).r;
 }
 float opening(vec3 wp){
   // Use a single projection for both the light falling on the land and the mist.
   vec2 loc=wp.xz-wp.y*solarVec.xz/solarVec.y;
   vec2 p=loc*vec2(.0018,.0023);
   p=mat2(.815,-.579,.579,.815)*p+vec2(.23,4.31);
   float c=layerN(p)*.52+layerN(p*2.32)*.286+layerN(p*5.34)*.132+layerN(p*13.47)*.062;
   float fractures=(c-.5)*482.;
   vec2 basin=(loc-vec2(-212.,-59.))/vec2(547.,303.);
   vec2 col=(loc-vec2(365.,-918.))/vec2(620.,239.);
   vec2 palace=(loc-vec2(2460.,-1770.))/vec2(953.,537.);
   basin.y+=.34*basin.x;col.y-=.39*col.x;
   float gaps=exp(-dot(basin,basin))*.76+exp(-dot(col,col))*.87+exp(-dot(palace,palace))*.93;
   float slit=1.-smoothstep(45.,243.,abs(loc.y-.241*loc.x+331.+fractures));
   float cloudBreaks=smoothstep(.351,.637,c+.282*gaps+.22*slit);
   // The drifting bank shades the east face, with a gap grazing the water.
   float edge=loc.x-.364*loc.y+1.63*fractures;
   float east=smoothstep(914.,1752.,edge)*smoothstep(-1778.,-721.,loc.y-2.1*fractures);
   float trace=1.-smoothstep(51.,356.,abs(loc.y+.423*loc.x-614.+fractures));
   float lee=smoothstep(226.,884.,loc.y-.217*loc.x-1.38*fractures);
   float volume=mix(1.,.245+.41*trace,east)*mix(1.,.521,lee);
   return .069+.931*cloudBreaks*volume;
 }
`
const surface=`
 vec3 patP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 geoN=normalize((vec4(normal,0.)*viewMatrix).xyz);
 float front=clamp(abs(geoN.y),0.,1.);
 vec2 coord=patP.xz+patP.y*vec2(.645,-.93);
 float strata=layerN(coord*.0591)*.64+layerN(coord*.245)*.36;
 vec2 drift=coord*vec2(.39,.54);
 float runnels=layerN(patP.xz*vec2(1.48,1.69)+patP.y*vec2(.055,.096));
 float strip=mix(runnels,layerN(drift),front);
 vec2 smudges=texture2D(strataNoise,coord*(7.11/256.)).rg;
 float micro=mix(.5,smudges.x,1.-smoothstep(.06,.45,max(length(dFdx(patP)),length(dFdy(patP)))));
 float pat=clamp(strata*.43+strip*.34+micro*.23,0.,1.);
 float damp=1.-smoothstep(.05,.85+runnels*.45,patP.y);
 float debris=smoothstep(.55,.8,pat)*smoothstep(0.,.8,front);
 float stain=(1.-smoothstep(.20,.52,pat))*(.42+.58*(1.-front));
 float surfaceAge=clamp((.68+pat*.64)*(1.-.26*stain-.31*damp),.34,1.31);
 diffuseColor.rgb*=surfaceAge*mix(vec3(1.),vec3(.83,.95,.76),damp*.73+debris*.46);
`
// Keep each material's original UV, normal, wind and custom shader handlers.
export function ageScene(scene,rig,T){
 const cache=new Set()
 scene.traverse(o=>{
  if(!o.material)return
  for(const m of [].concat(o.material)){
   if(cache.has(m)||(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial))continue
   cache.add(m)
   m.defaultAttributeValues={...m.defaultAttributeValues,townE:[0,0,0,-1],townEb:[0,0,0,-1]}
   const starHull=Boolean(m.userData.starcutter),shipSkin=starHull||Boolean(m.userData.rigidMachine),field=assignment(m.name),deck=m.name==='潮木',autumn=m.name.endsWith('spray')
   const orig=m.onBeforeCompile,old=m.customProgramCacheKey(),leaf=m.isMeshLambertMaterial,
    roof=m.name.endsWith('tile')||m.name.endsWith('glaze'),
    metal=m.name.endsWith('gold'),stone=m.name.endsWith('stone'),trunk=m.name.endsWith('bark')
   m.customProgramCacheKey=()=>old+'-strata-'+field+'-'+m.name+'-'+[leaf,roof,metal,stone,trunk,starHull,shipSkin].map(Number).join('')
   m.onBeforeCompile=function(s,r){
    orig.call(this,s,r)
    if(shipSkin){
       s.uniforms.lockAirship=rig.U.lockAirship
       s.vertexShader='varying vec3 deckPosition;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckPosition=position;')
       s.fragmentShader='uniform float lockAirship; varying vec3 deckPosition;\n'+s.fragmentShader
    }
    if(field)Object.assign(s.uniforms,rig.surfaces[field])
    if(stone&&scene.userData.pavingAccess){
       s.uniforms.pavingVisibility={value:scene.userData.pavingAccess}
       s.fragmentShader='uniform sampler2D pavingVisibility;\n'+s.fragmentShader
    }
    if(deck)Object.assign(s.uniforms,{deckLum:rig.U.deckLum,deckAO:rig.U.deckAO})
    Object.assign(s.uniforms,{gildTime:rig.U.clockT,strataNoise:rig.U.noises,solarVec:rig.U.sun,worldSunDepth:rig.U.worldSunDepth,worldSunProjection:rig.U.worldSunProjection,worldSunCell:rig.U.worldSunCell,nearSunProjection:rig.U.shadowProjection})
    s.vertexShader=(field?'varying vec2 fiberUV;':'')+'attribute vec4 townE,townEb; varying vec4 vRadF,vRadB;\n'+s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       ${field==='ceramic_roof_01'?`
       #ifdef USE_INSTANCING
         vec2 dimensions=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
         fiberUV=position.xz*dimensions+.27*instanceMatrix[3].xz;
       #else
         fiberUV=uv;
       #endif
       `:field?'fiberUV=uv;':''}
       vRadF=vec4(townE.rgb*townE.rgb*2.5,townE.a);
       vRadB=vec4(townEb.rgb*townEb.rgb*2.5,townEb.a);
    `)
    let f=(field?topo:'')+(deck?'uniform sampler2D deckLum,deckAO;':'')+'varying vec4 vRadF,vRadB;\n'+s.fragmentShader
    const marker='#include <lights_fragment_begin>'
    const direct=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
     'getDirectionalLightInfo( directionalLight, directLight );directLight.color *= apertureSun;')
    let modify=leaf?`
      vec3 patP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec2 uvTree=patP.xz+vec2(.676,-.362)*patP.y;
      float twig=layerN(uvTree*.437)*.53+layerN(uvTree*1.106)*.27+layerN(uvTree*2.963)*.2;
      diffuseColor.rgb*=mix(vec3(.36,.44,.48),vec3(1.28,1.19,.97),smoothstep(.226,.764,twig));
      vec3 geoN=normalize((vec4(normal,0.)*viewMatrix).xyz);
    `:surface+`
      roughnessFactor=clamp(roughnessFactor+(pat-.48)*.31-.121*damp-.06*strip,.21,.992);
      ${roof?`
      float traceFilm=smoothstep(.19,.71,layerN(coord*.103+strip*.29));
      float scorch=layerN(patP.xz*vec2(.312,.059)+vec2(.049,.05)*patP.y);
      float lichen=smoothstep(.536,.743,scorch*.69+strata*.31);
      diffuseColor.rgb*=mix(vec3(.95,.931,.94),vec3(.414,.601,.47),lichen);
      diffuseColor.rgb*=mix(vec3(.68,.72,.73),vec3(.99,.92,.82),traceFilm);
      float run=layerN(vec2(patP.x*.207+patP.z*.009,patP.z*.025)+runnels*.15);
      float glazeWet=smoothstep(.21,.716,run*.49+strata*.44+micro*.07);
      float splash=layerN(coord*.241+run*.36);
      float bloomPatina=smoothstep(.503,.718,splash*.65+scorch*.35);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.532,.63,.47),bloomPatina*.644);
      diffuseColor.rgb*=1.-.33*glazeWet;
      float tileChip=layerN(coord*.83+vec2(.53,.91))-.5;
      roughnessFactor=clamp(.687+.21*(pat-.42)+.237*lichen+.092*(scorch-.48)-.339*glazeWet+.168*bloomPatina+.435*tileChip,.239,.953);
      vec3 dev=mat3(viewMatrix)*vec3((splash-.5)*.193,(micro-.5)*.043,(scorch-.5)*.106);
      normal=normalize(normal+dev);
      float azure=smoothstep(1280.,1610.,patP.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.117,1.451,1.479),azure);
      roughnessFactor=mix(roughnessFactor,max(.31,roughnessFactor*.854),azure);
      metalnessFactor=.022;
      `:metal?`
      float oxide=smoothstep(.42,.75,strata*.47+strip*.37+micro*.16);
      diffuseColor.rgb*=mix(vec3(1.,1.,.94),vec3(.29,.56,.57),oxide*.64);
      float tarnish=layerN(patP.xz*.216+patP.y*.119+strip*.221);
      float upperGilt=step(1540.,patP.y)*(1.-smoothstep(520.,763.,abs(patP.z+3100.)));
      float age=smoothstep(.321,.746,tarnish*.533+strata*.267+pat*.2)*upperGilt;
      metalnessFactor=.84-.32*oxide-.123*age;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.771,.724,.612),age);
      roughnessFactor=clamp(.297+.181*oxide+.152*micro+.127*age,.298,.723);
      float castZone=(1.-smoothstep(20.,33.,length(patP-vec3(-322.782,367.17,-1345.10))));
      float crownZone=(1.-smoothstep(89.,168.,length((patP-vec3(-100.,1970.,-3490.))*vec3(.81,1.,1.19))));
      if(castZone+crownZone>.0007) {
        float zoom=castZone+.419*crownZone;
        vec2 rawEtch=vec2(patP.x+.411*patP.z,patP.y-.078*patP.z)*zoom;
        float pock=layerN(rawEtch*18.41)*.483+layerN(rawEtch*39.57)*.32+.197*layerN(rawEtch*81.41);
        float dampTrail=layerN(rawEtch*vec2(6.842,.648)+.713*pat);
        float spot=layerN(rawEtch*vec2(1.13,1.47)-.664*strip);
        float amber=smoothstep(.89,1.79,(diffuseColor.r+.014)/(diffuseColor.b+.014));
        float salt=smoothstep(.467,.748,(.32*dampTrail+.384*spot+.162*pock+.134*strip)+.076*(.5-front));
        float rimGilt=clamp((1.-salt)*(.614+.702*pock)*(.83+.231*front),0.,1.);
        float fade=(castZone+crownZone*.92);
        vec3 oldBronze=mix(vec3(.061,.124,.103),vec3(.413,.215,.074),amber);
        vec3 yellow=mix(vec3(.136,.216,.161),vec3(.667,.393,.172),amber);
        vec3 copper=mix(oldBronze,yellow,rimGilt);
        copper=mix(copper,vec3(.048,.108,.093)*(.63+.721*dampTrail),salt*.893);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,copper,.41)*(.75+.31*pock+.13*spot),fade);
        float bite=abs(pock-.51);
        float roughCast=smoothstep(11.,21.,length(patP-vec3(-322.782,367.17,-1345.10)))*castZone;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.453,.473,.507),roughCast);
        roughnessFactor=mix(roughnessFactor,.244+.123*dampTrail+.271*salt+.18*bite,fade);
        metalnessFactor=mix(metalnessFactor,.572+.258*amber-.34*salt,fade);
        roughnessFactor=min(.896,roughnessFactor+.121*roughCast+.058*castZone);
        normal=normalize(normal+fade*mat3(viewMatrix)*vec3(.123*(pock-.5),.063*(dampTrail-.5),.099*(spot-.53)));
      }
      `:stone?`
      float wetStone=front*smoothstep(.27,.63,layerN(coord*.078+micro*.14));
      float palace=smoothstep(1545.,1640.,patP.y)*(1.-smoothstep(215.,265.,abs(patP.z+3170.)));
      float traffic=abs(abs(patP.x+100.)-27.-sin(patP.z*.057)*4.4);
      float worn=(1.-smoothstep(3.3,11.,traffic))*front*palace;
      float patches=layerN(coord*.076+strip*.29)*.47+layerN(patP.xz*.052+micro*.28)*.53;
      float slick=smoothstep(.458,.706,patches)*front;
      diffuseColor.rgb*=1.-.381*slick;
      diffuseColor.rgb*=mix(vec3(.82,.876,.893),vec3(1.16,1.083,.9),worn);
      diffuseColor.rgb*=vec3(1.)-(1.-front)*smoothstep(.46,.75,runnels*.56+strata*.44)*vec3(.33,.259,.26);
      diffuseColor.rgb*=1.-.29*wetStone-.121*stain;
      roughnessFactor=clamp(.83-.163*wetStone-.359*worn-.321*slick+.19*(strip-.5),.24,.97);
      `:trunk?`
      diffuseColor.rgb*=.51+.81*runnels;roughnessFactor=max(.72,roughnessFactor);
      `:''}
    `
    if(m.name==='九霄 · wood'||m.name==='九霄 · gold')modify+=`
       if(patP.x>36.&&patP.x<73.&&patP.z< -89.&&patP.z> -129.&&patP.y<28.){
         float tide=1.-smoothstep(.91,5.4,patP.y+.541*strip);
         float depthRing=layerN(patP.zy*vec2(17.48,1.156)+.298*strata);
         float worm=.691*layerN(patP.zy*vec2(64.17,6.331)+.162*strip)+.309*layerN(patP.xy*71.74);
         float old=smoothstep(.236,.765,depthRing*.563+worm*.381+.056*micro);
         float patches=smoothstep(.44,.598,strip*.367+strata*.317+pat*.316);
         diffuseColor.rgb*=mix(vec3(.353,.348,.351),vec3(.871,.917,.861),old)*mix(.946,.612,patches);
         diffuseColor.rgb*=mix(vec3(1.),vec3(.241,.489,.422),tide);
         roughnessFactor=clamp(roughnessFactor-.291*tide+.087*(worm-.656),.215,.871);
       }
    `
    if(m.name==='云桥 · 老石拱券')modify+=`
      // A rain mark starts at one physical scupper and evaporates partway
      // down the spandrel. Large surfaces retain the joints of the stone mesh.
      float aX=patP.x+322.78187635;
      float lengthDown=max(0.,435.2-30.24*pow(abs(aX)/362.,2.)-patP.y);
      float lo= aX< -247.608?-362.:(aX< -100.636?-247.608:(aX<100.636?-100.636:(aX<247.608?100.636:247.608)));
      float hi= aX< -247.608?-247.608:(aX< -100.636?-100.636:(aX<100.636?100.636:(aX<247.608?247.608:362.)));
      float x=(aX-lo)/(hi-lo);
      float gutter=min(abs(x-.164),min(abs(x-.623),abs(x-.901)))*(hi-lo);
      float pick=layerN(vec2(.023*patP.x,.039*patP.y)+7.);
      float soot=smoothstep(1.25,4.,lengthDown)*(1.-smoothstep(11.,34.+41.*pick,lengthDown));
      float wetZone=(1.-smoothstep(.519,2.083+2.48*strata,gutter+1.4*(strip-.5)))*soot;
      vec2 uvGate=vec2(patP.x+patP.z*.85,patP.y);
      float stains=layerN(uvGate*.036+strata)*.37+.371*layerN(uvGate*.123+.319*pat+.451*pick)+.259*micro;
      vec2 gravityPlane=vec2(patP.x+.768*patP.z,patP.y);
      float seepage=layerN(gravityPlane*vec2(.156,.022)+stains*.38)*.478+
                    layerN(gravityPlane*vec2(.406,.049)+strip*.26)*.321+strata*.201;
      float efflorescence=smoothstep(.6,.771,seepage+.097*(runnels-.5));
      float windScour=layerN(gravityPlane*.086+stains*.279);
      float under=smoothstep(.43,.927,-geoN.y);
      float patinated=smoothstep(.421,.798,.256*strip+.31*stains+.434*windScour);
      float sootLine=smoothstep(.56,.862,seepage)*smoothstep(4.,15.,lengthDown);
      diffuseColor.rgb*=vec3(.613,.606,.59)*(.721+.316*stains+.199*patinated)*(1.-.39*wetZone);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.653,.716,.632),.948*sootLine);
      diffuseColor.rgb+=vec3(.019,.018,.016)*efflorescence*(1.-.68*wetZone);
      diffuseColor.rgb*=1.-under*(.13+.297*efflorescence);
      normal=normalize(normal+mat3(viewMatrix)*vec3(.136*(stains-.51),.079*(runnels-.46),.107*(seepage-.486)));
      roughnessFactor=clamp(.911-.396*wetZone-.187*sootLine-.123*strip,.32,.947);
    `
    if(m.name==='云桥 · 凿痕与灰缝')modify+=`
      vec2 plane=vec2(patP.x+patP.z,patP.y);
      float ridge=layerN(plane*.316+layerN(plane*.041)*4.);
      vec2 uv=vec2(plane.x*.408,plane.y*.761+ridge*.064);
      float row=floor(uv.y);
      uv.x+=.74*layerN(vec2(row*.531,-row*.871));
      vec2 brick=floor(uv);
      float wh=layerN(brick*.876)*.79+.21*layerN(vec2(uv.x*.79,uv.y*.079));
      vec2 seam=abs(fract(uv)-.5);
      float joint=max(seam.x,seam.y);
      float far=clamp(length(fwidth(uv)),.003,2.);
      float mortar=smoothstep(.46-far*.33,.496+far*.33,joint)*(1.-smoothstep(.34,1.78,far));
      float weep=layerN(vec2(plane.x*.191+ridge*.16,plane.y*.014))*.64+layerN(vec2(plane.x*.798,plane.y*.052))*.36;
      float rain=layerN(vec2(plane.x*.153+ridge*.154,plane.y*.023))*.46+layerN(vec2(plane.x*.713,plane.y*.016)+strata*.36)*.54;
      float root=smoothstep(.412,.841,weep*.42+ridge*.19+strata*.182+damp*.29+rain*.283);
      float scale=1.-smoothstep(20.,160.,patP.y);
      float wash=1.-smoothstep(1.12,4.85+1.6*strip,patP.y);
      diffuseColor.rgb*=vec3(1.291,1.264,1.197)*(.729+.613*wh-.459*mortar);
      float dampBed=smoothstep(.422,.797,rain+.124*(ridge-.5)+.124*(strata-.5));
      diffuseColor.rgb*=1.033-.164*dampBed+.061*ridge;
      diffuseColor.rgb+=vec3(.014,.013,.009)*smoothstep(.63,.913,wh)*smoothstep(.29,.52,weep)*(1.-mortar);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.41,.618,.304),root);
      diffuseColor.rgb*=1.-.412*wash-.165*weep;
      roughnessFactor=clamp(.897-.17*weep-.29*wash+.146*ridge,.3,.964);
      vec3 chip=mat3(viewMatrix)*vec3(.124*(ridge-.39),.076*wh-.054*root,0.);
      normal=normalize(normal+chip);
    `
    if(field)modify+=relief(m.name,field)
    if(m.name==='竹篮青蔬')modify+=`
      float vein=layerN(patP.xz*vec2(75.,146.)+patP.y*vec2(104.,55.));
      diffuseColor.rgb*=mix(vec3(.47,.727,.659),vec3(.943,1.132,.978),vein);
      roughnessFactor=.35+.228*vein;
    `
    if(['旧榆','榉木','篾编','河埠砖'].includes(m.name))modify+=`
      float quay=step(-84.,patP.x)*(1.-step(-73.5,patP.x))*(1.-smoothstep(64.,94.,abs(patP.z)));
      float backRun=layerN(vec2(patP.x*.452+patP.z*3.32,patP.y*.36)+pat*.401);
      ${m.name==='河埠砖'?`
         float splash=1.-smoothstep(1.083,1.695+.604*backRun+.124*runnels,patP.y);
         float weep=smoothstep(.54,.71,backRun*.661+runnels*.179+strata*.16)*smoothstep(1.19,1.71,patP.y);
         diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.09,1.045,.95),vec3(.415,.567,.453),.78*splash+.48*weep)*(.831+.351*strip),quay);
         roughnessFactor-=quay*splash*.148;
      `:`
         float freshWood=smoothstep(.663,.96,.451*strip+.213*backRun+.318*micro);
         float lime=quay*smoothstep(.35,.88,backRun)*(.181+.537*freshWood);
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.838,.857,.892)+vec3(.072,.069,.055),lime);
         diffuseColor.rgb*=1.+quay*(.315+.481*micro-.299*stain);
         roughnessFactor=mix(roughnessFactor,.52+.339*backRun,quay*.471);
      `}
    `
    if(m.name==='油纸窗'||m.name==='楮纸')modify+=`
      float teaZone=(1.-smoothstep(6.15,7.59,abs(patP.z-3.9)))*(1.-smoothstep(2.67,3.64,abs(patP.x+78.6)));
      float windowWarmth=.29+.47*layerN(vec2(.462*patP.z,.927*patP.y)+vec2(.237*patP.x,pat*.29))+.273*strip;
      float windScreen=smoothstep(5.501,6.723,patP.y);
      totalEmissiveRadiance*=mix(vec3(.901,.939,.957),vec3(.761,1.003,1.231)*
        (.43+.947*windowWarmth+windScreen*.573),teaZone)*(.93+.14*micro);
    `
    if(m.name==='鲤灯')modify+=`
      // Off-centre wick behind overlapping, iron-red kozo facets.
      vec3 paperLocal=patP-(patP.z>0.?vec3(-66.587,5.532,13.793):vec3(-66.283,4.984,-20.716));
      vec3 lampRadius=paperLocal*vec3(2.72,3.86,3.35);
      float wick=exp(-dot(lampRadius,lampRadius));
      totalEmissiveRadiance*=(.335+1.35*wick)*(.77+.44*micro);
      vec2 grainP=vec2(paperLocal.x+.273*paperLocal.z,paperLocal.y);
      float fiberN=.436*layerN(grainP*vec2(144.,559.)+strata)+.304*layerN(grainP*vec2(389.,129.)+.138)+.26*layerN(grainP*vec2(736.,326.));
      float crease=layerN(grainP*vec2(35.,3.2)+vec2(.093*micro,0.));
      float rubbed=smoothstep(.33,.627,crease+.318*(fiberN-.5));
      float glimmer=1.+.035*sin(gildTime*3.93)+.021*cos(gildTime*7.23);
      float fold=sin(36.2*paperLocal.x-11.6*paperLocal.y+(.5-crease)*.55);
      diffuseColor.rgb*=(.792+.331*fiberN+.098*rubbed)*vec3(1.,.935,.88);
      totalEmissiveRadiance*=glimmer*vec3(1.361,.975,.639)*(.79+.47*fiberN+.065*fold);
      totalEmissiveRadiance+=vec3(.36,.133,.018)*vColor.rgb*wick*glimmer*(.71+fiberN);
      normal=normalize(normal+mat3(viewMatrix)*vec3(.116*(fiberN-.5),.056*(crease-.49),.032*fold));
      roughnessFactor=.806+.133*fiberN;
    `
    if(m.userData.wild)modify=modify.replace(surface,surface.split('diffuseColor.rgb*=surfaceAge')[0]).replace('roughnessFactor=clamp(roughnessFactor+(pat-.48)*.31-.121*damp-.06*strip,.21,.992);','')
    if(deck)modify+=`
      vec2 floorP=(patP.xz-vec2(-75.,-72.))/vec2(12.,128.);
      vec4 contactDeck=texture2D(deckAO,floorP);
      vec4 floorLight=texture2D(deckLum,floorP);
      float onDeck=(1.-smoothstep(.016,.049,abs(patP.y-1.)))*smoothstep(.53,.905,front)*
        step(.0,min(floorP.y,floorP.x))*step(max(floorP.y,floorP.x),1.);
      float wetEdge=1.-smoothstep(.177,.491,patP.y+.146*strip);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.533,.588,.338),wetEdge);
      diffuseColor.rgb*=mix(.928,.23+.81*contactDeck.r,onDeck);
      roughnessFactor+=.146*onDeck*(1.-contactDeck.g);
    `
    if(shipSkin){
      // Wind, visibility, scatter and the sky must see the real world position.
      // Only the weathering domain follows the rigid object. Reuse the material
      // coordinates at t=34s for the hull, and each rotor's own bind coordinates.
      const stableCoat=`
       vec3 hullSample=vec3(571.,1395.,-1764.)+
          mat3(0.84996495,0.05278451,-0.52418830,
               -0.01130370,0.99656633,0.08202304,
               0.52671796,-0.06379144,0.84764311)*deckPosition;
       vec3 patP=mix(actualWorldP,hullSample,lockAirship);
      `
      modify=modify.replace('vec3 patP=cameraPosition','vec3 actualWorldP=cameraPosition')
                   .replace('vec3 geoN=',stableCoat+'vec3 geoN=')
                   .replace('float azure=smoothstep(1280.,1610.,patP.y);','float azure=smoothstep(1280.,1610.,actualWorldP.y);')
                   .replace('float pat=clamp(',`
                      // Fade features below two samples per cycle, never the underlying pigment.
                      float texelSpan=max(length(dFdx(coord)),length(dFdy(coord)));
                      micro=mix(micro,.5,lockAirship*smoothstep(.043,.157,texelSpan));
                      strip=mix(strip,.5,lockAirship*smoothstep(.31,.885,texelSpan));
                      // With drifting projections removed, integrate the former
                      // shutter footprint in material space. Cross the projected
                      // water streaks with a second grain to avoid stripes on the prow.
                      float coatBlend=lockAirship*${metal?'1.0':'.52'};
                      vec2 tang=vec2(deckPosition.x+.219*deckPosition.z,deckPosition.y-.585*deckPosition.z);
                      float fineCoat=.6*layerN(tang*vec2(.84,1.019))+.4*layerN(tang*vec2(2.95,2.31));
                      strip=mix(strip,.5+.56*(fineCoat-.5),.53*coatBlend);
                      micro=mix(micro,.5+.38*(fineCoat-.5),.77*coatBlend);
                      float pat=clamp(`)
      if(metal)modify=modify.replace('float tarnish=layerN(',`
         oxide=mix(oxide,.288+.748*(oxide-.288),lockAirship);
         float tarnish=layerN(`).replace('diffuseColor.rgb*=surfaceAge*',`
         surfaceAge=mix(surfaceAge,.976+.75*(surfaceAge-.976),lockAirship);
         diffuseColor.rgb*=surfaceAge*`)
      if(metal)modify=modify
         .replaceAll('realColor,naturalUV)', 'realColor,naturalUV,1.36*lockAirship)')
         .replaceAll('realProperties,naturalUV)', 'realProperties,naturalUV,1.12*lockAirship)')
         .replaceAll('realNormal,naturalUV)', 'realNormal,naturalUV,1.21*lockAirship)')
         .replace('diffuseColor.rgb*=clamp(.704+.321*fibre,.684,1.318);',`
            // Keep the glaze, limit deep ferrous corrosion on the gilded chase.
            pit=mix(pit,.214+.346*(pit-.214),lockAirship);
            float hammered=mix(fibre,.962+.371*(fibre-.962),lockAirship);
            diffuseColor.rgb*=clamp(.704+.321*hammered,.684,1.318);`)
      modify+='\n patP=actualWorldP;\n'
    }
    f=skylight+horizonTest+f.replace('#include <lights_physical_fragment>',modify+'\n#include <lights_physical_fragment>')
    if(leaf)f=f.replace('#include <lights_lambert_fragment>',modify+'\n#include <lights_lambert_fragment>')
    f=f.replace(marker,`float apertureSun=opening(patP)*wideVis(patP,geoN);\n${deck?'apertureSun*=mix(1.,.02+.98*contactDeck.b,onDeck);':''}\n`+direct)
    f=f.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec4 probe=gl_FrontFacing?vRadF:vRadB;
      float openSky=smoothstep(-.95,.87,geoN.y);
      if(probe.a>=0.){
         vec3 source=clamp(probe.rgb,vec3(0.),vec3(2.5));
         float skyAccess=clamp(probe.a,0.,1.);
         ${deck?`
           source=mix(source,floorLight.rgb*floorLight.rgb*2.5,onDeck);
           skyAccess=mix(skyAccess,floorLight.a,onDeck);
           reflectedLight.directSpecular*=mix(.84,.02+.682*contactDeck.r*contactDeck.b,onDeck);
           reflectedLight.indirectSpecular*=mix(.66,(.067+.779*pow(contactDeck.a,2.91))*contactDeck.g,onDeck);
         `:''}
         // Irradiance divided by pi is stored in linear radiance units.
         // A small residual approximation handles geometry below the receiver spacing.
         float residual=${leaf?'.206':'.134'};
         vec3 transport=source*diffuseColor.rgb*${leaf?'1.12':'(1.-metalnessFactor)'};
         reflectedLight.indirectDiffuse=transport+reflectedLight.indirectDiffuse*residual*(.69+.31*openSky);
         // Broad diffuse term for thin-leaf transmission and the sky beyond our finite mesh.
         float grazing=clamp(dot(geoN,normalize(vec3(.268,.432,.733))),0.,1.);
         float groundBleed=(1.-smoothstep(66.,243.,patP.y))+smoothstep(1510.,1650.,patP.y);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.148,.101,.066)*(.128+.872*grazing)*groundBleed*(.47+skyAccess);
         ${leaf?`
           float facing=clamp(dot(geoN,solarVec),0.,1.);
           float through=.172+.736*pow(max(0.,dot(normalize(patP-cameraPosition),solarVec)),3.);
           reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.841,.549)*through*(1.-.811*facing)*(.19+.694*skyAccess)*apertureSun;
         `:''}
         ${(m.name==='云桥 · 凿痕与灰缝'||m.name==='云桥 · 老石拱券')?`
           // Diffuse daylight under the soffit picks up water and pale limestone.
           reflectedLight.indirectDiffuse+=vec3(.137,.147,.158)*diffuseColor.rgb*(.54+.697*skyAccess);
           reflectedLight.indirectSpecular*=.444;
         `:''}
         ${['旧榆','榉木','篾编','河埠砖'].includes(m.name)?`
           // The long open side of the shops sees a luminous water plane.
           // Account for the directional reflection missing in diffuse GI.
           float riverReturn=quay*smoothstep(1.3,3.36,patP.y)*(1.-smoothstep(9.,16.,patP.y));
           vec3 toWater=normalize(vec3(.92,-.52,-.07));
           float wallFacing=.139+.861*max(0.,dot(toWater,geoN));
           float ripple=.79+.146*strip+.226*micro;
           reflectedLight.indirectDiffuse+=vec3(.329,.382,.373)*diffuseColor.rgb*wallFacing*riverReturn*(.422+skyAccess*.84)*ripple;
         `:''}
         ${m.name==='果蔬与人物'||m.name==='麻布'?`
           float inShade=step(-71.,patP.x)*(1.-step(-65.,patP.x))*(1.-step(2.86,patP.y));
           float wrap=clamp(.44+.62*dot(geoN,vec3(.744,-.317,.513)),.047,.974);
           reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.227,.174,.124)*inShade*wrap*(.761+.413*skyAccess);
           reflectedLight.indirectSpecular*=1.-.428*inShade;
         `:''}
         ${m.name==='旧帆'?`
           float hempTransmission=abs(dot(geoN,solarVec));
           reflectedLight.indirectDiffuse+=vec3(.639,.411,.22)*diffuseColor.rgb*hempTransmission*(.23+.766*skyAccess)*apertureSun;
         `:''}
         ${deck?`
           reflectedLight.indirectDiffuse*=mix(1.,.125+.90*contactDeck.r,onDeck);
         `:''}
         reflectedLight.indirectSpecular*=mix(.133,1.,sqrt(skyAccess))*(.762+.238*apertureSun);
         ${roof?`
           float deposit=smoothstep(.183,.634,scorch*.347+run*.366+strata*.287);
           reflectedLight.indirectSpecular*=mix(.389,.831,deposit);
           reflectedLight.directSpecular*=mix(.343,.824,deposit);
           reflectedLight.directDiffuse*=.938;
         `:''}
         ${metal?`
           reflectedLight.directSpecular*=1.-upperGilt*(.287+.333*age);
           reflectedLight.indirectSpecular*=1.-upperGilt*(.118+.248*age);
         `:''}
         ${stone?`
           reflectedLight.directSpecular*=.48+.42*slick;
           reflectedLight.indirectSpecular*=.77;
         `:''}
         ${m.name==='市井 · 山墙'||m.name==='市井 · 瓦陇'?`
           float spotSoot=smoothstep(.183,.516,layerN(patP.xz*.036+.096*patP.y))+stain*.31;
           reflectedLight.indirectDiffuse*=.68+.241*spotSoot;
           reflectedLight.indirectSpecular*=.578;
           reflectedLight.directDiffuse*=.658+.32*spotSoot;
         `:''}
      }else{
         reflectedLight.indirectDiffuse*=mix(.57,1.,openSky)*mix(.74,1.,apertureSun);
         reflectedLight.indirectSpecular*=mix(.4,1.,openSky);
      }
       ${m.name==='旧帆'?`
        float ribbon=(1.-smoothstep(.61,1.18,distance(patP,vec3(-66.761,4.959,13.898))));
        reflectedLight.directDiffuse*=mix(vec3(1.),vec3(.359,.281,.254),ribbon);
        reflectedLight.directSpecular*=1.-.82*ribbon;
        reflectedLight.indirectDiffuse*=1.-.29*ribbon;
        totalEmissiveRadiance*=1.-.79*ribbon;
      `:''}
      // The pitched roofs and limestone court form a broad golden bounce on the
      // shadow side. Anchor it in world space and modulate by receiver visibility.
      float altitude=smoothstep(1230.,1610.,patP.y);
      float outside=probe.a<0.?.78:clamp(.2+.8*probe.a,.16,1.);
      vec3 pCourt=vec3((patP.x+100.)/574.,(patP.y-1810.)/378.,(patP.z+3460.)/712.);
      float mainGate=exp(-dot(pCourt,pCourt)*.79);
      vec3 fromPaving=normalize(vec3(.484,-.43,.774));
      vec3 fromCloud=normalize(vec3(-.324,.682,.899));
      float bounceFace=clamp(.19+.811*dot(geoN,fromPaving),.0,1.);
      float cloudFace=clamp(.33+.78*dot(geoN,fromCloud),.0,1.);
      float portico=smoothstep(-3620.,-3370.,patP.z)*(1.-smoothstep(-3341.,-3243.,patP.z));
      vec3 reflectedCourt=(.357+.646*outside)*(
           vec3(1.074,.807,.509)*bounceFace*(.133+.831*mainGate)
          +vec3(.82,.925,.989)*cloudFace*(.136+.541*mainGate)
          +vec3(.941,.303,.062)*portico*mainGate*max(0.,.321-.486*geoN.y));
      // Preserve the sun-to-shadow ratio. Adjacent guards occlude the
      // clerestory from the white paving below each roof skirt.
      float central=1.-smoothstep(173.,248.,abs(patP.x+100.));
      float underEave=(smoothstep(1736.,1784.,patP.y)*(1.-smoothstep(1791.,1795.,patP.y))+smoothstep(1820.,1853.,patP.y)*(1.-smoothstep(1858.,1863.,patP.y)))*central*(1.-smoothstep(152.,244.,abs(patP.z+3490.)));
      float shaped=clamp(.979-.342*underEave-.237*smoothstep(-.13,.66,geoN.y),.297,.998);
      float west=.586+.613*smoothstep(-142.,247.,-patP.x+.278*(patP.y-1780.));
      float limelight=clamp(.437+.703*dot(geoN,normalize(vec3(-.872,-.133,.532))),.04,1.);
      reflectedCourt*=mix(vec3(1.),mix(vec3(.761,.742,.705),vec3(1.273,1.179,1.032),limelight),central*mainGate);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*altitude*reflectedCourt*shaped*west;
      reflectedLight.indirectDiffuse*=1.-.168*underEave;
      reflectedLight.indirectSpecular*=1.-.332*underEave;
      // Warm bounce off the sunlit gates, cooler scatter from the star
      // clusters below the islands. Use probe openness to retain contact.
      float stellarAir=smoothstep(720.,1312.,cameraPosition.y)*smoothstep(817.,1304.,patP.y);
      if(stellarAir>.001){
        vec3 lightSide=normalize(vec3(.562,-.455,.541));
        float sideFill=clamp(.269+.735*dot(geoN,lightSide),.0,1.);
        float windowFill=clamp(.198+.806*dot(geoN,normalize(vec3(.248,.167,.94))),.0,1.);
        vec3 scatter=vec3(.408,.612,.986)*(.143+.794*sideFill);
        scatter+=vec3(.913,.57,.288)*(.194+.452*mainGate)*windowFill;
        float access=stellarAir*(.286+.714*outside);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*scatter*access;
        reflectedLight.indirectSpecular*=mix(vec3(1.),vec3(.728,.813,.964),stellarAir*.754);
        reflectedLight.directDiffuse*=mix(vec3(1.),vec3(.907,.835,.795),stellarAir);
      }
      ${starHull?`
        // Luminous portholes and the golden reflection from the inner saloons.
        // Their coordinates remain fixed relative to the moving hull.
        vec3 L=deckPosition;
        float flank=abs(L.z);
        vec3 saloon=vec3(max(0.,abs(L.x+1.)-31.)*.204,(L.y-8.3)*.204,(flank-5.83)*.413);
        float cabinLight=1./(1.+dot(saloon,saloon));
        float fresHull=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2);
        float angleToMoon=clamp(.276+.772*dot(geoN,normalize(vec3(.651,.743,.33))),.0,1.);
        vec3 lunar=vec3(.327,.618,1.007)*(.296+.754*angleToMoon);
        vec3 honey=vec3(1.312,.637,.208)*(.469+1.83*cabinLight);
        float giltBow=smoothstep(29.,58.,L.x);
        float engine=exp(-.035*(L.y+5.61)*(L.y+5.61)-.027*(flank-4.42)*(flank-4.42));
        vec3 wingLight=vec3(.128,.754,1.036)*(engine*.68+.27*fresHull);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(lunar+honey+wingLight)*stellarAir;
        vec3 metalLight=vec3(1.21,.753,.367)*(.24+.67*angleToMoon+.591*giltBow)*(.482+.633*fresHull);
        reflectedLight.indirectSpecular+=stellarAir*(metalLight*(.41+.594*cabinLight)+wingLight*.697)*diffuseColor.rgb*${metal?'.774':'.087'};
      `:''}
      ${m.name==='九霄 · pool'?`
        // The narrow reflecting basins below the garden borrow a blue vault.
        reflectedLight.indirectSpecular*=mix(1.,.189,stellarAir);
        reflectedLight.directSpecular*=mix(1.,.006,stellarAir);
        reflectedLight.directDiffuse*=mix(1.,.183,stellarAir);
        reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.138,.221,.363),stellarAir);
      `:''}
      if(patP.y>1590.&&patP.y<1880.&&patP.z< -2850.&&patP.z> -3620.&&abs(patP.x+100.)<530.){
        // Local analytic visibility around the pedestals of both colonnades.
        float bayX=patP.x+100.;
        float storey=smoothstep(1801.,1812.,patP.y);
        float span=mix(490.,435.,storey)*.784;
        float tileWidth=span/11.;
        float col=mod(bayX,tileWidth)-tileWidth*.5;
        float apse=mix(3392.1,3411.3,storey);
        float footY=patP.y-mix(1720.,1812.,storey);
        float footR=length(vec2(col,patP.z+apse));
        float cover=exp(-.189*max(0.,footR-5.21)-.123*abs(footY))*(1.-smoothstep(span*.499,span*.568,abs(bayX)));
        float deep=exp(-.046*abs(patP.z+3417.)-.092*abs(footY))*central;
        float tread=0.;
        // Stair risers retain grime and wetness at the line of contact.
        vec2 yzPos=vec2(patP.y-1530.,patP.z+3300.);
        if(abs(bayX)>52.) {
          vec2 q=abs(yzPos-vec2(166.,9.));
          tread+=exp(-.198*q.x-.237*q.y);
          q=abs(yzPos-vec2(143.,72.));tread+=exp(-.188*q.x-.217*q.y);
          q=abs(yzPos-vec2(119.,133.));tread+=exp(-.168*q.x-.231*q.y);
          q=abs(yzPos-vec2(96.,192.));tread+=exp(-.236*q.x-.251*q.y);
        }
        float footVis=1.-min(.81,.624*cover+.537*deep+.574*tread);
        reflectedLight.indirectDiffuse*=footVis;
        reflectedLight.directDiffuse*=.394+.606*footVis;
        reflectedLight.indirectSpecular*=footVis;
        reflectedLight.directSpecular*=.178+.822*footVis;
      }
      ${stone&&scene.userData.pavingAccess?`
       if(patP.y>1618.&&patP.y<1721.8&&abs(patP.x+100.)<191.&&patP.z> -3347.&&patP.z< -2966.){
          vec2 courtUV=(patP.xz+vec2(292.,3348.))*(1./384.);
          float occluder=texture2D(pavingVisibility,courtUV).r;
          reflectedLight.directDiffuse*=1.-.867*occluder;
          reflectedLight.indirectDiffuse*=1.-.746*occluder;
          reflectedLight.indirectSpecular*=1.-.946*occluder;
          reflectedLight.directSpecular*=1.-.941*occluder;
       }
      `:''}
      if(patP.y>1550.&&patP.z< -2700.){
       float sideLight=smoothstep(241.,456.,abs(patP.x+100.))*(1.-smoothstep(581.,911.,abs(patP.x+100.)));
       float backTower=1.-smoothstep(114.,302.,abs(patP.z+3651.));
       reflectedLight.indirectDiffuse*=1.-.317*sideLight*backTower;
       reflectedLight.directDiffuse*=1.-.249*sideLight*backTower;
      }
      ${metal?`
        vec3 rimView=normalize(cameraPosition-patP);
        float cutMetal=clamp(.516+.514*dot(geoN,vec3(-.813,.261,.553)),0.,1.);
        float burnish=pow(max(dot(reflect(-rimView,geoN),normalize(vec3(-.781,.428,.617))),.0),19.);
        float stamp=clamp(.41+.47*cutMetal+.44*burnish-.126*age,.2,1.27);
        reflectedLight.indirectSpecular*=mix(1.,stamp,altitude);
        reflectedLight.directSpecular*=mix(1.,.68+.546*cutMetal,altitude);
        reflectedLight.indirectSpecular+=diffuseColor.rgb*vec3(.717,.479,.218)*altitude*(.063+.244*mainGate)*(.067+.963*cloudFace)*outside*(.381+cutMetal+burnish*3.633);
      `:''}
      ${m.name==='云鲸 · 珠母'?`
        float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float pearl=pow(fres,2.15);
        vec3 caustic=vec3(.069,.341,.484)*(.34+.27*salt+.36*skinA);
        vec3 tone=mix(caustic,vec3(.737,.558,.317),pow(max(dot(geoN,solarVec),0.),2.3));
        float backLight=clamp(.38+.71*dot(geoN,normalize(vec3(-.673,.761,.034))),.0,1.);
        float nacre=smoothstep(-16.,11.61,restSpace.y);
        float volume=.271+.24*nacre+.47*backLight;
        reflectedLight.indirectDiffuse*=vec3(.846,.933,1.)*volume;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.057,.184,.38)*(.28-.165*geoN.y);
        reflectedLight.indirectSpecular*=.447+.232*backLight+.227*nacre;
        reflectedLight.directDiffuse*=.467+.573*backLight;
        vec3 viewRay=normalize(cameraPosition-patP);
        // Diffuse sky and a softly graded, low-contrast clearcoat on the crown.
        float skyGate=smoothstep(-.23,.927,geoN.y);
        float wetCorona=smoothstep(.066,.942,skinA);
        reflectedLight.indirectSpecular*=.584+.24*wetCorona;
        reflectedLight.directSpecular*=.434+.439*wetCorona;
        reflectedLight.indirectSpecular+=tone*pearl*(.069+.181*backLight)
           +vec3(.046,.057,.062)*pow(skyGate,3.)*(.172+.164*wetCorona);
      `:''}
      float subpixel=smoothstep(548.,2431.,length(vViewPosition));
      reflectedLight.directSpecular*=mix(1.,${leaf?'.44':roof?'.39':'.66'},subpixel);
      reflectedLight.indirectSpecular*=mix(1.,.87,subpixel);
      reflectedLight.directDiffuse*=mix(1.,${leaf?'.761':roof?'.842':'.959'},subpixel);
      float farFlux=dot(reflectedLight.directDiffuse,vec3(.219,.707,.074));
      reflectedLight.directDiffuse*=1./(1.+subpixel*max(0.,farFlux-.37)*.394);
    `)
    // Only interpolate covered subpixels on thin silhouettes. Unconstrained
    // extrapolation along a grazing triangle can turn positive HDR samples negative.
    s.vertexShader=s.vertexShader.replaceAll('varying vec4 vRadF,vRadB;', 'centroid varying vec4 vRadF,vRadB;')
    f=f.replaceAll('varying vec4 vRadF,vRadB;', 'centroid varying vec4 vRadF,vRadB;')
    f=f.replace('#include <opaque_fragment>',`
      if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=max(vec3(.027),min(vec3(1.),diffuseColor.rgb));
      outgoingLight=clamp(outgoingLight,vec3(.0),vec3(189.));
      #include <opaque_fragment>
    `)
    s.fragmentShader=f
   }
  }
 })
}
