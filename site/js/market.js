/* The morning quay. Local reference frame: north = -Z, waterline = 0.
   Modelling measurements, UV projections and weathering are all in metres. */
import * as T from 'three';
const {sin,cos,PI,sqrt,max,min,pow,floor,abs,atan2,hypot}=Math, TAU=2*PI;
const lerp=(a,b,f)=>a+f*(b-a),mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
const V=(x,y,z)=>[x,y,z], sub=(a,b)=>V(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const cross=(a,b)=>V(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
const unit=([x,y,z])=>{const d=1/(hypot(x,y,z)||1);return [x*d,y*d,z*d]};
const plus=(p,a,t=1)=>[p[0]+a[0]*t,p[1]+a[1]*t,p[2]+a[2]*t];
const Y=[0,1,0],X=[1,0,0],Z=[0,0,1];
const colors=new Map();
function paint(c,g=1) {
 if(typeof c==='number'){if(!colors.has(c))colors.set(c,new T.Color(c).toArray()); c=colors.get(c)}
 return g===1?c:[c[0]*g,c[1]*g,c[2]*g];
}
function random(seed){
 let x=seed|0;
 const r=(a=0,b=1)=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return lerp(a,b,x/4294967296)};
 r.pick=list=>list[floor(r()*list.length)];return r;
}
const matCache={};
function fabric(name){
 if(matCache[name])return matCache[name];
 const tex=(id,linear)=>{
   if(typeof document==='undefined')return null;
   const t=new T.TextureLoader().load(new URL('../data/pier-'+id+'.jpg',import.meta.url).href);
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;
   if(!linear)t.colorSpace=T.SRGBColorSpace;return t;
 };
 const std=(opts)=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...opts});
 function pbr(id,depth,rough){
  const src=tex(id),rg=tex(id+'-rg',true);
  return std({map:src,bumpMap:rg,roughnessMap:rg,bumpScale:depth,roughness:rough});
 }
 if(!matCache.elm){
  matCache.elm=pbr('elm',.014,1);
  matCache.wet=matCache.elm.clone();matCache.wet.roughness=.831;
  // Local contact attenuation on the individual boards.
  matCache.wet.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 wharfP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wharfP=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec3 wharfP; float pressure(vec2 p,vec2 c,vec2 size){vec2 v=(p-c)/size;return exp(-dot(v,v)*1.9);}\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(abs(wharfP.y-1.)<.05&&wharfP.x< -65.){
     vec2 p=wharfP.xz;
     float a=pressure(p,vec2(-66.93,18.86),vec2(.448,.589))
            +pressure(p,vec2(-67.04,17.82),vec2(.454,.55))
            +pressure(p,vec2(-67.32,16.78),vec2(.67,.868))
            +pressure(p,vec2(-66.53,19.99),vec2(.416,.41))
            +pressure(p,vec2(-66.95,21.84),vec2(.45,.43))
            +pressure(p,vec2(-67.67,18.98),vec2(.407,.431))
            +pressure(p,vec2(-66.72,35.86),vec2(.76,1.11))
            +pressure(p,vec2(-66.08,43.57),vec2(.58,1.17));
     diffuseColor.rgb*=1.-.79*min(a,1.);
    }`);
  };
  matCache.wet.customProgramCacheKey=()=>'quay-contact';
 
  matCache.pale=matCache.elm.clone();matCache.pale.roughness=.89;
  matCache.slate=pbr('slate',.012,.92);
  matCache.tile=matCache.slate.clone();matCache.tile.roughness=.59;
  matCache.bamboo=pbr('bamboo',.005,.99);
  matCache.hemp=pbr('hemp',.0045,.97);
  matCache.jute=matCache.hemp.clone();matCache.jute.name='粗麻包';
  matCache.sail=matCache.hemp.clone();windy(matCache.sail);
  matCache.sail.emissive.setRGB(.024,.019,.011);
  matCache.sail.emissiveMap=matCache.hemp.map;
  matCache.light=std({color:0xd4ad72,emissive:0xff8325,emissiveIntensity:.671,emissiveMap:matCache.hemp.map,roughness:.89});
  matCache.light.name='纱灯';
  matCache.sail.name='旧帆';
  matCache.wet.name='潮木';
  matCache.light.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float shadeRib=pow(.5+.5*sin(251.*(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).y),6.);
     totalEmissiveRadiance*=vColor.rgb*(1.-.39*shadeRib);
    `)
  }
  matCache.light.customProgramCacheKey=()=>'silk-and-bamboo';
  matCache.paper=std({color:0xe9b479,emissive:0xfe8a31,emissiveIntensity:.377,emissiveMap:matCache.hemp.map,roughness:.93});
  matCache.paper.name='油纸窗'
  matCache.mulberry=std({map:matCache.hemp.map,emissiveMap:matCache.hemp.map,roughness:.97,emissive:0xffd9aa,emissiveIntensity:.411})
  matCache.mulberry.name='楮纸'
  matCache.kozo=std({map:matCache.hemp.map,emissiveMap:matCache.hemp.map,roughness:.85,emissive:0xffcf97,emissiveIntensity:.583})
  matCache.kozo.name='鲤灯'
  for(let p of [matCache.mulberry,matCache.kozo]){
    p.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=vColor.rgb*(.952+.048*cos(vEmissiveMapUv.x*44.));
      `)
    }
    p.customProgramCacheKey=()=>'reed-panel-'+p.name
  }
  matCache.metal=std({metalness:.69,roughness:.43});
  matCache.food=std({roughness:.67});
  matCache.food.name='果蔬与人物';
  matCache.veg=std({roughness:.553});
  matCache.veg.name='竹篮青蔬';
  matCache.jar=std({roughness:.328});
  matCache.jar.name='粗陶';
  matCache.bamboo.name='篾编';
  matCache.elm.name='旧榆';matCache.pale.name='榉木';
  matCache.hemp.name='麻布';
  matCache.slate.name='河埠砖';
  matCache.leaf=std({roughness:.64,emissive:0x181a0e});
 }
 return matCache[name];
}
const elm=0x775343, teak=0x986e48, coal=0x493730, cream=0xede1bc, bronze=0xba8c54, iron=0x514037, ink=0x34332d, fiber=0xbd9060;
const red=0x904633, rail=0x794735;
const texSize={jute:[.448,.448],elm:[.84,2.25],wet:[.84,2.25],pale:[.84,2.25],hemp:[2.4,2.4],bamboo:[.53,.46],slate:[1.48,1.48],tile:[1.8,1.8],light:[1.9,2.1],paper:[1.3,1.3],sail:[2.67,2.67]};
const woods=[0x906549,0x62463a,0x875139,0x88634d,0x7b4c39], slate=[0x405056,0x586061,0x455157,0x444e50,0x616766];
class Yard{
 constructor(parent,seed){
  this.r=random(seed);this.t=random(seed+7129);this.group=new T.Group();parent.add(this.group);
  this.meshes=new Map();this.anim=[];
 }
 data(k){let d=this.meshes.get(k);if(!d){d={p:[],uv:[],i:[],c:[],cut:[]};this.meshes.set(k,d)}return d}
 finish(label,limit=Infinity){
  const group=new T.Group();this.group.add(group);group.name=label;
  group.userData.harbourRange=limit;
  for(const [key,{p,i,c,uv,cut}] of this.meshes){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true));
    if(key==="sail")g.setAttribute("cut",new T.Float32BufferAttribute(cut,1));g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,fabric(key));mesh.name=label+' / '+key;
    const span=this.meshes.get(key).fishSpan
    if(span)mesh.userData.carp=span
    const bracket=this.meshes.get(key).bracket
    if(bracket)mesh.userData.bracket=bracket
    mesh.receiveShadow=true;mesh.castShadow=key!=='light'&&key!=='paper';
    group.add(mesh);
  }
  this.meshes.clear();return group;
 }
 // Parametric surfaces are arbitrary 3-D points, not billboards. UV dimensions are physical lengths.
 grid(k,c,m,n,w,h,fn,scale=1){
  const d=this.data(k),p=d.p,j=d.i,uv=d.uv,t=d.c,off=p.length/3;
  const [su,sv]=texSize[k]||[1,1],ux=w/su*scale,vy=h/sv*scale,x0=this.t(),y0=this.t();
  const isfn=typeof c==='function',cc=isfn?null:paint(c);
  let a=off;
  for(let v=0;v<=n;v++){
   let y=v/n;
   for(let u=0;u<=m;u++,a++){
    const x=u/m,s=fn(x,y),co=isfn?paint(c(x,y)):cc;
    p.push(s[0],s[1],s[2]);if(k==="sail")d.cut.push(s[3]||0);uv.push(x*ux+x0,y*vy+y0);
    t.push(min(255,co[0]*255+.5)|0,min(255,co[1]*255+.5)|0,min(255,co[2]*255+.5)|0);
    if(u<m&&v<n)j.push(a,a+1,a+m+1,a+m+1,a+1,a+m+2);
   }
  }
 }
 plank(k,c,a,b,w,h,bevel=0){
  const v=sub(b,a),dir=unit(v),length=hypot(...v);
  const u=unit(cross(abs(dir[1])>.985?Z:Y,dir)),s=cross(dir,u);
  const f=w*.5,g=h*.5,o=min(f*.82,g*.82,bevel);
  const outline=o?[[-f+o,-g],[f-o,-g],[f,-g+o],[f,g-o],[f-o,g],[-f+o,g],[-f,g-o],[-f,-g+o]]:[[-f,-g],[f,-g],[f,g],[-f,g]];
  const A=outline.map(([x,y])=>plus(plus(a,u,x),s,y)),B=A.map(p=>plus(p,v,1));
  const d=this.data(k);
  for(let i=0;i<A.length;i++){
   const j=(i+1)%A.length;
   this.grid(k,bevel&&i%2?paint(c,1.14):c,1,1,hypot(...sub(A[i],A[j])),length,(x,y)=>(y?B:A)[x?j:i]);
  }
  for(let i=0;i<2;i++){
   const s=(i?B:A),st=d.p.length/3,cc=paint(c,.84);
   for(let j=0;j<s.length;j++){
    d.p.push(...s[j]);d.uv.push(...outline[j]);d.c.push(min(255,cc[0]*255)|0,min(255,cc[1]*255)|0,min(255,cc[2]*255)|0);
    if(j>=2){if(i)d.i.push(st,st+j-1,st+j);else d.i.push(st,st+j,st+j-1)}
   }
  }
 }
 box(k,c,x,y,z,w,h,l,b=0){
  if(w>=max(l,h))this.plank(k,c,[x-w/2,y,z],[x+w/2,y,z],l,h,b);
  else if(h>=l)this.plank(k,c,[x,y-h/2,z],[x,y+h/2,z],w,l,b);
  else this.plank(k,c,[x,y,z-l/2],[x,y,z+l/2],w,h,b);
 }
 // A tube follows a contiguous tangent frame. Flat end plates on exposed posts.
 tube(k,c,a,b,r,r2=r,n=8,caps=false){
  const v=sub(b,a),D=unit(v),u=unit(cross(abs(D[1])>.97?Z:Y,D)),w=cross(D,u);
  const pt=(x,y)=>{const d=y?r2:r;return plus(plus(y?b:a,u,d*cos(x*TAU)),w,d*sin(x*TAU))};
  this.grid(k,c,n,1,TAU*r,hypot(...v),pt);
  if(caps)for(let i=0;i<2;i++){
   const d=this.data(k),st=d.p.length/3,cc=paint(c,i?1.13:.76);
   for(let j=0;j<n;j++){
    d.p.push(...pt(j/n,i));d.uv.push(cos(j/n*TAU)*r,sin(j/n*TAU)*r);d.c.push(min(255,cc[0]*255)|0,min(255,cc[1]*255)|0,min(255,cc[2]*255)|0);
    if(j>=2){if(i)d.i.push(st,st+j-1,st+j);else d.i.push(st,st+j,st+j-1)}
   }
  }
 }
 cord(k,c,n,r,fn,sides=5){
  const pts=[],U=[],W=[];let len=0;
  for(let j=0;j<=n;j++){pts.push(fn(j/n));if(j>0)len+=hypot(...sub(pts[j],pts[j-1]))}
  for(let j=0;j<=n;j++){
   const v=unit(sub(pts[min(n,j+1)],pts[max(j-1,0)]));
   const a=unit(cross(j?W[j-1]:abs(v[1])>.97?Z:Y,v)),b=cross(v,a);U.push(a);W.push(b);
  }
  this.grid(k,c,sides,n,r*TAU,len,(x,y)=>{const i=Math.round(y*n);return plus(plus(pts[i],U[i],r*cos(x*TAU)),W[i],r*sin(x*TAU))});
 }
 ring(k,c,x,y,z,r,f,n=16,b=5){
  this.grid(k,c,n,b,r*TAU,f*TAU,(u,v)=>{const d=r+f*cos(TAU*v);return [x+cos(TAU*u)*d,y+sin(v*TAU)*f,z+sin(TAU*u)*d]});
 }
 turn(k,c,x,y,z,pr,n=14,stretch=1,wr=0){
  const size=pr.length-1;
  this.grid(k,c,n,size,TAU*max(...pr.map(p=>p[0])),max(.08,abs(pr[size][1]-pr[0][1])),(u,v)=>{
   const [r,h,dx=0,dz=0]=pr[Math.round(v*size)],a=TAU*u,d=r*(1+wr*(sin(a*6+v)+.5*sin(a*9+v*4)));
   return [x+d*cos(a)+dx,y+h,z+stretch*d*sin(a)+dz];
  });
 }
 oval(k,c,x,y,z,w,h,d,n=9,m=5){
  this.grid(k,c,n,m,TAU*w,h*PI,(u,v)=>{
   const r=sin(PI*v);return [x+w*cos(u*TAU)*r,y-h*cos(PI*v),z+d*sin(u*TAU)*r]});
 }
 sag(k,c,a,b,r,gap,seg=7){
  this.cord(k,c,seg,r,v=>plus(mix(a,b,v),Y,-4*gap*v*(1-v)),4);
 }
}

function placed(d,x,y,z,a,s,fn){
 const offsets=new Map([...d.meshes].map(([k,g])=>[k,g.p.length]));
 fn();
 const sn=sin(a)*s,cs=cos(a)*s;
 for(const [k,{p}] of d.meshes)for(let j=offsets.get(k)||0;j<p.length;j+=3){
  const X=p[j],Y=p[j+1],Z=p[j+2];
  p[j]=x+X*cs+Z*sn;p[j+1]=y+Y*s;p[j+2]=z-X*sn+Z*cs;
 }
}
// Fitted profiles under the garment. Anchors are feet, elbows, hands and hips.
function porter(d,x,y,z,a,pose,scale=1){
 const r=d.r,coat=r.pick([0x797961,0x857162,0xb3a487,0x666d74,0x3c555c,0x826648,0xad906a]);
 const trousers=r.pick([0x574e43,0x42474e,0x43434a]), sash=r.pick([0x663728,0x714131,0x4a3931]);
 const skin=0x915f49,shoe=0x352c26,hair=0x251f1b,fold=0xcdb692;
 const lean=pose==='load'?.327+.059*sin(z*.683):pose==='oar'?.185:.081+.096*(.5+.5*sin(z*5.14));
 const active=abs(x+67.668)<.001;
 const offset=()=>new Map([...d.meshes].map(([k,g])=>[k,g.p.length]))
 const root=pose==='oar'?offset():null
 placed(d,x,y,z,a,scale,()=>{
  for(const q of [-1,1]){
   const X=(pose==='load'?(q>0?.213:.15):.164)*q,Z=q*(pose==='oar'?.282:pose==='load'?(q>0?.212:.103):.124);
   d.oval('hemp',shoe,X,.062,Z-.062,.064,.061,.133,10,6);
   d.turn('hemp',fold,X,.09,Z,[[.052,0],[.054,.1],[.071,.29,-q*.013,-.04]],9);
   d.turn('hemp',trousers,X,.23,Z,[[.061,0],[.082,.04],[.091,.18,-q*.015,-.04],[.10,.21,-q*.022,-.025],[.099,.25,-q*.031,-.033],[.122,.45,-q*.054,-Z*.53],[.108,.62,-q*.065,-Z]],11,1.06,.053);
   d.ring('hemp',trousers,X,.255,Z,.084,.011,10,4);
  }
  const L=lean+(active?.073:0);
  if(active||pose==='oar')clothSkirt(d,L,coat,sash,pose==='oar');else
  d.turn('hemp',coat,0,0,0,[[.238,.526,0,-.015],[.254,.553],[.251,.617],[.225,.723],[.234,.753],[.216,.775],[.223,.811],[.196,.853],[.173,.931],[.192,.966,0,-L*.06],[.208,.994,0,-L*.15],[.195,1.022,0,-L*.19],[.217,1.053,0,-L*.24],[.204,1.079,0,-L*.32],[.222,1.137,0,-L*.48],[.212,1.184,0,-L*.63],[.231,1.225,0,-L*.75],[.221,1.336-L*.36,0,-L],[.127,1.407-L*.4,0,-L*1.12],[.084,1.417-L*.394,0,-L*1.15]],29,.767,.082);
  d.turn('hemp',sash,0,0,0,[[.21,.85],[.209,.865],[.196,.932],[.195,.967],[.185,.98]],16,.85,.033);
  d.turn('hemp',paint(sash,1.28),0,0,0,[[.212,.887],[.21,.901]],18,.86);
  d.grid('hemp',sash,4,5,.12,.39,(u,v)=>[.17-.104*u+v*.02,.92-.36*v+.02*u,-.151-.052*v+.02*sin(v*4+u*7)]);
  const neck=[0,1.416-L*.4,-L*1.2],head=[0,1.54-L*.44,-L*1.31];
  d.tube('food',skin,neck,plus(head,Y,-.145),.073,.074,10);
  for(let q of [-1,1]){
   d.cord('hemp',fold,7,.022,u=>[lerp(.099*q,-q*.16,u),1.397-L*.41-u*.38+(q>0?.047:0),-(L*1.19*(1-u)+L*.28*u)-.072-.08*sin(u*PI)-.029*u],6);
   const A=[q*.208-(pose==='oar'?.033:0),1.304-L*.33+q*(pose==='oar'?.071:.035*sin(x+z)),-L+q*(pose==='oar'?-.044:.038*cos(z*.98))];
   let H;
   if(pose==='oar'){
     const y=q>0?1.405:.947
     H=[-1.62+(y+.328)*2.11/2.124,y,.158-(y+.328)*.884/2.124]
   }
   else if(active){
      const u=-66.924-.257*.867*cos(.375)+q*.177*.867*sin(.375)-x;
      const v=18.691+.257*.867*sin(.375)+q*.177*.867*cos(.375)-z;
      H=[(u*cos(a)-v*sin(a))/scale,(1.374+.509*.867-y)/scale,(v*cos(a)+u*sin(a))/scale];
   }else if(pose==='load')H=[q*.151,.791,-.568]
   else H=[q*(q===1?.19:.238),q===1?.917:.829,q===1?-.355:-.183];
   const E=plus(plus(mix(A,H,.5),X,q*(.083+.019*sin(x+z*.65))),Z,pose==='load'?.057:.035);
   E[1]-=pose==='oar'?.119:pose==='load'?.104+.049*q:.096+.032*q;
   E[2]+=pose==='stand'?.057:.009;
   if(pose==='oar')d.oval('hemp',coat,...A,.097,.105,.095);
   else{
     const seam=(u,v)=>{
       const rad=.112+.014*sin(23*u+4*v)+.011*cos(38*u-7*v)
       const a=TAU*u,t=PI*(.061+v*.764)
       return [A[0]+rad*cos(a)*sin(t),A[1]+rad*cos(t),A[2]+rad*sin(a)*sin(t)]
     }
     d.grid('hemp',(u,v)=>paint(coat,.93+.286*sin(37*u-6*v)),27,13,.628,.28,seam,2.2)
     d.cord('hemp',paint(coat,1.34),27,.005,t=>seam(t,.642),5)
   }
   if(pose==='load'||pose==='stand'){gathering(d,A,E,H,coat,skin,q,pose==='load',active);continue}
   const grip=unit([2.11,2.124,-.884]),side=unit(cross(grip,Y)),curl=cross(grip,side);
   const wrist=plus(H,curl,.072*q)
   d.tube('hemp',coat,A,E,.109,.096,14);
   d.oval('hemp',coat,...E,.098,.102,.096);
   const C=mix(E,wrist,.49);
   d.tube('hemp',coat,E,C,.091,.089,14,true);
   for(let u of [.22,.31,.41])d.tube('hemp',paint(coat,1.18+.09*sin(u*24)),mix(E,wrist,u),mix(E,wrist,u+.084),.096,.091,14,true);
   d.tube('food',skin,C,wrist,.053,.036,12);
   d.oval('food',skin,...wrist,.044,.041,.043,14,9);
   const gr=q>0?.0387:.0406
   d.grid('food',(u,v)=>paint(skin,.769+.157*sin(4*u*PI)**2),18,9,.09,.054,(u,v)=>{
     const a=.792+.73*v
     return plus(plus(plus(H,grip,(u-.5)*.089),side,(gr+.013)*cos(a)),curl,(gr+.013)*q*sin(a))
   });
   for(let m=0;m<4;m++){
     const base=plus(H,grip,(m-1.5)*.019)
     d.cord('food',skin,9,.0107,t=>plus(plus(base,side,gr*cos(.67+4.04*t)),curl,gr*q*sin(.67+4.04*t)),6)
   }
   d.cord('food',paint(skin,.869),13,.0126,t=>{
     const a=1.384-1.878*t
     return plus(plus(plus(H,grip,.045-.031*t),side,(gr+.0124)*cos(a)),curl,(gr+.0124)*q*sin(a))
   },8)
  }
  // Cheeks narrow below the ear, chin angled down towards the load.
  if(pose!=='oar'&&z> -58&&z<51&&x< -65){
    porterHead(d,head,paint(coat,1.216),active?0x986750:0x986b51,active)
  }else{
  d.turn('food',paint(skin,.58),...head,[[.026,-.118,0,-.041],[.054,-.102,0,-.028],[.074,-.068,0,-.01],[.084,-.023,0,-.003],[.09,.012],[.083,.064],[.024,.099]],23,1.096);
  d.oval('hemp',0x362c23,0,head[1]-.093,head[2]-.035,.057,.039,.054,16,6);
  d.cord('food',0x5d3628,9,.004,u=>[(u-.5)*.058,head[1]-.066-.003*sin(PI*u),head[2]-.092+.007*cos(TAU*u)],6);
  for(const q of [-1,1]){
   d.cord('hemp',0x32211a,8,.005,u=>[q*(.011+.058*u),head[1]+.014+.008*sin(3.8*u),head[2]-.099+.025*u*u],5);
   d.oval('food',paint(skin,.49),.045*q,head[1]-.021,head[2]-.065,.034,.023,.024,10,5);
   d.cord('hemp',0x443228,14,.0038,u=>[q*(.091-.083*u),head[1]+.06-.194*u,head[2]-.007-.079*sin(PI*.67*u)],4);
  }
  for(let q of [-1,1]){d.oval('food',skin,q*.087,head[1],head[2]+.017,.013,.028,.022,7,4);d.oval('hemp',hair,q*.04,head[1]+.014,head[2]-.092,.018,.004,.008,6,3)}
  d.oval('food',paint(skin,.73),head[0],head[1]-.018,head[2]-.093,.016,.03,.021);
  d.oval('hemp',hair,head[0],head[1]+.035,head[2]+.027,.104,.106,.103,14,8);
  }
  if(pose==='oar'){
   d.oval('hemp',hair,head[0],head[1]+.128,head[2]+.062,.062,.072,.061,13,8);
   d.ring('hemp',sash,head[0],head[1]+.124,head[2]+.066,.057,.009);
   const pole=y=>[-1.62+(y+.328)*2.11/2.124,y,.158-(y+.328)*.884/2.124];
   d.tube('elm',teak,pole(-.535),pole(1.616),.035,.028,14,true);
   // A tapered paddle, wet below the waterplane and along both shoulders.
   const axis=unit(sub(pole(-1),pole(0))),side=unit(cross(Y,axis)),face=cross(axis,side);
   d.grid('wet',(u,v)=>paint(0x7b4d2a,.58+.4*(1-v)+.062*sin(u*TAU*3)),16,28,.472,.862,(u,v)=>{
      let p=pole(-.282-v*.729)
      const s=.029+.091*sin(PI*v*.846)**.87
      return plus(plus(p,side,s*sin(TAU*u)),face,(.032-v*.014)*cos(TAU*u))
   })
   d.tube('wet',coal,pole(-.394),pole(-.293),.039,.033,12,true);
  }else{
   const hi=head[1]+.067,hh=head[2],w=r(.276,.336);
   const brimStart=d.data('bamboo').p.length,rimStart=d.data('hemp').p.length;
   d.turn('bamboo',paint(fiber,.79),0,hi,hh,[[.06,.03],[w,-.057],[w+.003,-.04],[w*.808,-.011],[.12,.079],[.058,.113],[.011,.123]],31,1,.018);
   for(let j=1;j<=11;j++){
     let rr=(.18+.064*j)*w
     d.cord('hemp',paint(j%3===0?0x80532b:0xc99047,.938+.167*sin(7*j)),43,.0031,t=>[cos(TAU*t)*rr,hi+.122-.17*(rr/w)+.003*cos(t*TAU*14),hh+sin(TAU*t)*rr],4)
   }
   for(let k=0;k<13;k++){const u=TAU*k/13;d.cord('hemp',teak,5,.0034,v=>[cos(u)*w*v,hi+.121-.21*v+.052*v*v,hh+sin(u)*w*v],4)}
   d.ring('hemp',teak,0,hi-.045,hh,w,.01,34,5);
   for(let j=0;j<81;j++){
     const a=TAU*j/81;
     d.tube('bamboo',paint(fiber,.806+.27*sin(j*5)),[w*.79*cos(a),hi-.009,hh+w*.79*sin(a)],[(w+.013)*cos(a),hi-.051+.005*sin(16*a),hh+(w+.013)*sin(a)],.0028,.0039,3)
   }
   for(const [bp,start] of [[d.data('bamboo').p,brimStart],[d.data('hemp').p,rimStart]])for(let i=start;i<bp.length;i+=3){
     const dx=bp[i],dz=bp[i+2]-hh;
     bp[i+1]+=(.133*sin(x*3.67+z))*dx+(pose==='load'?.216:.117)*dz+.017*sin(19*dx+5*dz+x)+.005*sin(dz*109)
   }
   d.sag('hemp',sash,[-.119,hi,hh],[.119,hi,hh],.008,.19);
  }
 });
 if(root)for(let [key,part] of d.meshes){
   if(part.p.length>(root.get(key)||0))
     d.anim.push({key,start:root.get(key)||0,end:part.p.length,prop:key==='elm'||key==='wet'})
 }
}

function lantern(d,x,h,z,s,drop=.43,rich=true){
 const r=.192*s,y=h-drop-.354*s;
 d.tube('elm',coal,[x,h,z],[x,y+.33*s,z],.014*s,.014*s,5);
 const flicker=.285+.58*(.5+.5*sin(19.5*x+.812*z));
 d.turn('light',paint(0xffeca9,flicker),x,y,z,[[.035*s,-.314*s],[.15*s,-.276*s],[r,-.207*s],[r*1.07,0],[r,.219*s],[.147*s,.28*s],[.045*s,.295*s]],rich?17:9);
 for(const q of [-1,1]){
  const a=y+q*.289*s;
  d.tube('elm',red,[x,a-.037*s,z],[x,a+.037*s,z],r*.76,r*.76,rich?12:8,true);
  if(rich)d.ring('metal',bronze,x,a,z,r*.76,.012*s,12,4);
 }
 if(rich)for(let i=0;i<8;i++){
  const a=TAU*i/8,dx=cos(a),dz=sin(a);
  d.cord('elm',teak,6,.007*s,v=>{const R=r*(1.07-.31*pow(abs(v-.5)*2,3));return[x+dx*R,y+(v-.5)*s*.56,z+dz*R]},4);
 }
 d.tube('hemp',red,[x,y-.307*s,z],[x+.022*s,y-.535*s,z],.017*s,.038*s,6);
}
function hull(d,junk,hi){
 const r=d.r,L=junk?11:3.5,W=junk?2.92:1.033,D=junk?1.374:.53,B=junk?1.48:.59;
 const planks=junk?12:7,N=hi?42:15;
 const tint=r.pick(woods);
 const lip=t=>D+(junk?(t<0?1.244:1.128):.378)*pow(t,4);
 const side=(q,t,f=1,e=0)=>{
   const s=1-.117*t*t-(t<0?.714:(junk?.315:.596))*t**4;
   const w=W*s*(.41+.59*pow(sin(f*1.401),.84));
   return[q*(w+e),lerp(-B,lip(t),f),L*t*(.907+.093*f)];
 };
 const trans=(u,t,f=1)=>mix(side(-1,t,f),side(1,t,f),u);
 for(let q of [-1,1]){
  for(let i=0;i<planks;i++){
   const shade=r(.78,1.12),k=i>planks*.42?tint:0x493c2e;
   d.grid('wet',paint(k,shade),1,N,(D+B)/planks,L*2,(u,v)=>side(q,v*2-1,(i+u)/planks,u?0:-(hi?.008:.002)));
   d.grid('wet',paint(k,shade),1,hi?9:2,(D+B)/planks,W*1.2,(u,v)=>trans(v,q,(i+u)/planks));
  }
  if(hi){
   const sea=(u,v)=>{
     const t=2*v-1,y=.008+sin(t*34)*.038+sin(t*77)*.016+(.158+.048*sin(6*t)+.027*cos(21*t))*u;
     return side(q,t,(y+B)/(B+lip(t)),.012)
   };
   d.grid('wet',(u,v)=>paint(0x6e6041,.49+.406*pow(cos(v*48),8)+.316*u),4,94,.16,L*2,sea);
   for(let i=0;i<84;i++){
      const t=(i+.37)/84,spot=sea(.66+.27*cos(31*i),t);
      d.oval('slate',i%4?0x828069:0x979373,...spot,.019,.013,.043,5,3);
   }
  }
  const rr=junk?.114:.064;
  for(let t of hi?[.556,.84,1]:[.61,1]){
   d.cord('wet',t===.84?rail:elm,N,t===1?rr:rr*.68,u=>side(q,u*2-1,t,.025),hi?7:4);
  }
  if(hi){
   d.cord('pale',teak,N,rr*.29,u=>side(q,u*2-1,.945,.025),5);
   const count=junk?17:10;
   for(let i=1;i<count;i++){
    const t=i*2/count-1;
    d.tube('elm',coal,side(q,t,.55,.024),side(q,t,1,.022),.039,.054,6);
    for(let f of [.688,.77,.922])d.oval('metal',iron,...side(q,t,f,.064),.026,.024,.024,6,3);
   }
  }
  d.grid('elm',paint(coal,.78),N,1,L*2,D*.38,(u,v)=>side(q,u*2-1,.56+.44*v,-.055));
  d.tube('wet',elm,side(-1,q),side(1,q),rr,rr,7,true);
 }
 // Laid boards and ribs on the inside, keel and outboard strakes.
 let P=hi?(junk?21:10):4;
 for(let i=0;i<P;i++)d.grid('wet',paint(teak,r(.65,1.12)),1,N,2*W/P,L*2,(u,v)=>plus(trans((i+u)/P,v*2-1,.931),Y,u?0:-.006));
 d.grid('wet',coal,4,N,W,2*L,(u,v)=>trans(u,v*2-1,0));
 if(junk){
   for(let q of [-1,1]){
    for(let i=0;i<=12;i++){
     const b=side(q,i/6-1);
     d.tube('elm',rail,b,plus(b,Y,.665),.075,.064,6);
    }
    for(let t of [.358,.659])d.cord('elm',t>.58?teak:elm,N,.061,u=>plus(side(q,u*2-1),Y,t),5);
   }
   for(let q of [-1,1]){
    const b=side(q,-.901,.793,.08);
    d.oval('metal',bronze,...b,.171,.19,.181,10,6);
    d.oval('elm',coal,...plus(b,X,q*.111),.09,.091,.085,8,5);
   }
   d.plank('wet',coal,[0,-.95,11.4],[0,3.45,10.8],.161,.26);
   d.plank('wet',elm,[0,-.91,11.84],[0,1.61,11.48],.14,1.37);
   d.plank('elm',teak,[0,3.38,10.94],[0,3.24,7.97],.115,.12);
 }else if(hi){
  for(let f of [-.7,-.4,.44,.687])d.plank('wet',elm,side(-1,f),side(1,f),.25,.084,.01);
 }
}
const breeze={value:0};
function windy(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.pierClock=breeze;
  shader.vertexShader='uniform float pierClock;attribute float cut;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float fold=cut*(0.62*sin(2.2*pierClock-position.z*2.78-position.x*1.13+position.y*.28)+0.38*sin(4.1*pierClock-position.y*4.1-position.z*6.12));
    transformed.x+=fold;
    transformed.z+=fold*.25;
    transformed.y+=fold*.55;
  `);
 };
 material.customProgramCacheKey=()=>'river-canvas';
}
function ensign(d,x,y,z,w,h,color){
 d.grid('sail',color,22,5,w,h,(u,v)=>[x+.24*sin(8*u)*u,y-h*v*(1-.83*u)-.33*u+.2*sin(6*u),z+w*u,.38*u]);
}
function rig(d,z,ht,width,turn,f,hi,cloth){
 const l=ht*1.043,b=f?2.84:4.58,n=f?(ht<10?4:6):8;
 const pole=h=>[0,h,z+(h-1.48)*.052];
 const mast=ht/113;
 d.tube('elm',teak,pole(1.04),pole(l+1.277),mast,mast*.53,hi?12:7,true);
 const p=pole(l);
 ensign(d,...pole(l+1.165),width*.377,ht*.044,f?red:rail);
 for(let q of [-1,1]){
  const base=[q*(f?2.34:2.82),1.42,z+(f?.74:1.49)];
  d.sag('elm',0x977659,base,p,.043,.038,hi?10:4);
  if(hi){
   const extra=plus(base,Z,1.64);
   d.sag('elm',0x97795d,extra,plus(p,Y,-1.11),.034,.061);
   for(let i=1;i<12;i+=2){
    const t=i/16;
    d.tube('elm',fiber,mix(base,p,t),mix(extra,plus(p,Y,-1.11),t),.018,.018,4);
   }
  }
 }
 d.sag('elm',0x8c7256,p,[0,2.46,f?-10.75:10.34],.052,.088,hi?9:4);
 const panel=(u,v,puff=0)=>{
  // Curved Chinese lug sail, lifted yard, staggered bamboo battens.
  const h=b+(ht-b)*v+u*(.27+v*(ht-b)*.163);
  const a=pole(h),span=width*(u-.193)*(.96+.104*sin(v*PI)-.281*v*v);
  const k=.162+(.476+.057*sin(z*3.63))*(sin(PI*u)-.566*sin(PI*v)*Math.exp(-((u-.193)**2)/.0136))*(1+.57*sin(PI*v))+puff;
  return [a[0]+cos(turn)*k+sin(turn)*span,h-.17*sin(PI*u),a[2]-sin(turn)*k+cos(turn)*span];
 };
 for(let i=0;i<n;i++){
  const c=paint(cloth,d.r(.86,1.106));
  d.grid('sail',(u,v)=>paint(c,.688+.25*sin(PI*v)-.139*pow(cos(PI*6*u),24)+.038*cos(48*u+i)-.095*pow(u,8)-.114*pow(1-v,6)+.029*cos(31*u+7*v+z)),hi?73:27,hi?16:7,width,(ht-b)/n,(u,v)=>{
   const joint=Math.exp(-((u-.193)**2)/.009)
   const load=(1-.647*joint)*(.834+.286*sin(i*1.46+.73*z)+.124*cos(i*.87))
   const pull=(1-u)**2*Math.sin(8.3*v+52*u)+u**3*Math.sin(77*u-13.2*v+i)
   const rumple=.018*sin(112*u-10*v+.5*i)*(.48+.52*cos(PI*v*2))+.023*cos(43*u+13*v+i);
   const bulge=sin(v*PI)*(.401*load+.084*sin(21*u+i+v*3.2)+.061*sin(56*u+4.5*v+i)+.068*pull+rumple)*sin(PI*u)**.54;
   return [...panel(u,(i+v)/n,bulge),.142*load*sin(PI*v)*sin(PI*u)];
  });
 }
 for(let i=0;i<=n;i++){
  const t=i/n,r=i===0||i===n?.089:.057;
  d.cord('elm',0x856047,hi?20:9,r,u=>panel(u*1.044-.022,t),hi?9:5);
  if(hi){
   if(i===0||i===n)d.sag('elm',fiber,panel(.02,t),pole(l),.028,.13,6);
   const meet=panel(.193,t);
   d.tube('hemp',fiber,meet,pole(meet[1]),.031,.031,5);
   if(i<n&&i%3===0)d.sag('elm',fiber,panel(1,t),[.646,2.61,z+width*.74],.03,.063,10);
   if(i<n)for(const u of [.03,.193,.437,.716,.977]){
    const P=panel(u,t)
    d.cord('hemp',fiber,13,.012,v=>[P[0]+.086*cos(v*TAU)*cos(turn),P[1]+.08*sin(v*TAU),P[2]-.086*cos(v*TAU)*sin(turn)],5)
   }
  }
 }
 for(const u of [0,1])d.cord('elm',teak,n,.036,v=>panel(u,v),4);
 for(let u of [0,1])d.sag('elm',0xa68456,panel(u,0),[0,1.49,z+width*(u-.21)],.028,.29);
 d.sag('elm',0x8d633e,panel(1,1),p,.046,.081);
}
// A river barge shipping her mast on the approach to the masonry arches.
function stow(d,hi,cloth){
 for(let q of [-1,1]){
   for(let z of [-6.77,3.56]){
    d.tube('elm',rail,[q*1.67,1.18,z],[q*.69,3.54,z],.117,.092,8,true);
    d.tube('elm',elm,[q*.721,3.36,z],[0,3.36,z],.109,.113,8,true);
   }
   d.sag('hemp',fiber,[q*1.97,1.4,1.93],[q*.29,3.58,2.71],.039,.082);
 }
 d.tube('elm',teak,[0,3.445,-11.26],[0,3.461,4.46],.065,.162,11,true);
 for(let k=0;k<2;k++){
  const x=k?.449:-.399,z=k?-1.7:-3.8,l=k?5.45:7.91,a=k?.197:.248;
  d.tube('elm',coal,[x,3.45,z-l*.61],[x,3.45,z+l*.59],.074,.07,7,true);
  d.grid('sail',(u,v)=>paint(cloth,.66+.151*sin(v*44+u*17)+.094*cos(86*v+u*6)),14,hi?48:21,a*6,l,(u,v)=>{
   const r=a*(.886+.061*cos(28*u*PI)+.087*sin(v*58+11*u)-.109*cos(v*8*PI)**12)
   return [x+r*sin(u*TAU),3.55+r*cos(u*TAU)+.057*sin(v*2.81),z+(v-.5)*l]
  })
  for(let i=0;i<5;i++)d.cord('hemp',fiber,15,.028,u=>[x+a*.971*cos(u*TAU),3.538+a*.99*sin(u*TAU),z+(i/4-.5)*l*.97],5)
 }
}
function junk(d,hi,seed){
 const r=d.r,palette=[0xaf6844,0xc28c5b,0xba8361,0xa45f43,0x956045,0xcea372];
 const t=r(-.29,.26),short=(seed%7===0),cloth=short?0xc39260:r.pick(palette),height=r(14.93,17.92);
 if(seed===756){stow(d,hi,cloth)}else{
 rig(d,1.16,height,7.95,t,false,hi,cloth);
 const fore=height*(short?.501:r(.643,.76));rig(d,-5.498,fore,short?4.65:5.36,t+.145,true,hi,short?0x9d5838:paint(cloth,1.14));
 d.sag('elm',0x997449,[0,height,1.97],[0,fore*.94,-5.134],.038,.18);
 }
 // Raised sternhouse, timber gallery, clerestory, wheel stanchions.
 const roof=(u,v)=>{
  const a=abs(u*2-1);
  return[(u-.5)*5.49,4.69-.91*sqrt(a)+.323*a**4*(2*v-1)**4,4.93+4.95*v];
 };
 d.box('wet',coal,0,1.941,7.26,4.33,.248,4.98);
 d.box('elm',elm,0,2.636,7.39,3.89,1.438,4.3);
 d.box('paper',cream,0,3.566,7.517,3.68,.728,4.096);
 for(let q of [-1,1]){
  for(let i=0;i<=5;i++){
   const z=5.284+i*.844;
   d.tube('elm',rail,[q*1.937,2.036,z],[q*1.937,3.999,z],.095,.093,7);
   if(hi)for(let j=1;j<=3&&i<5;j++)d.box('elm',elm,q*1.904,3.629,z+.216*j,.197,.764,.049);
  }
  d.plank('elm',teak,[q*2.68,3.783,4.928],[q*2.68,3.783,9.886],.16,.144);
  if(hi)lantern(d,q*2.263,3.968,5.177,.76,.215,false);
 }
 for(let i=0;i<2;i++){
  d.grid('bamboo',fiber,8,4,3.24,4.95,(u,v)=>roof((i+u)*.5,v));
  if(hi)for(let j=0;j<=9;j++)d.cord('elm',teak,7,.034,u=>plus(roof((i+u)*.5,j/9),Y,.017),5);
 }
 d.plank('elm',elm,[0,4.651,4.77],[0,4.651,10.01],.161,.141);
 d.box('hemp',0x6a5b45,0,1.928,-1.426,3.755,1.296,3.82,.08);
 for(let i=0;i<5;i++)d.cord('elm',coal,6,.035,u=>[3.825*(u-.5),2.606-.28*(2*u-1)**6,-3.266+i*.906],4);
 if(hi)for(let q of [-1,1])porter(d,q*2.128,1.214,r(-4.66,.03),q*-.6,'stand',r(.889,1));
}
function sampan(d,hi){
 const r=d.r,start=r(-2.22,-1.97),len=r(2.92,3.52);
 const cloth=r.pick([0x976b3e,0x846045,0x554835,0xbb8a4e,0x574737]);
 for(let p=0;p<3;p++){
  const arch=(u,v)=>{let a=PI*u,t=(p+v*1.038)/3,H=.945+p*.016+.03*sin(16*t);return[-cos(a)*(.939+.008*p),.522+H*sin(a)**.82,start+len*t]};
  d.grid('bamboo',paint(cloth,r(.92,1.12)),hi?20:10,hi?9:3,3.43,len/3,arch);
  for(let j=0;j<=(hi?3:1);j++)d.cord('elm',j%3?teak:coal,hi?18:8,j%3?.022:.038,t=>arch(t,j/(hi?3:1)),hi?7:4);
  if(hi)for(let j=0;j<=7;j++)d.cord('elm',teak,4,.011,t=>arch(j/7,t),5);
 }
 for(let q of [-1,1]){
  d.plank('wet',elm,[q*.951,.594,start-.1],[q*.951,.594,start+len+.13],.083,.152,.011);
  d.tube('wet',elm,[q*.946,.452,start+len-.05],[q*.946,.796,start+len-.05],.047,.047,8,true);
 }
 if(hi){
  d.tube('elm',coal,[-.75,.573,start+len],[.75,.573,start+len],.039,.039,7);
  porter(d,-.04,.591,2.12,-.047,'oar',1.012);
  for(let i=0;i<5;i++)d.ring('hemp',fiber,.096,.665+.021*i,-2.643,.188+.009*i,.017,18,5);
  d.sag('hemp',fiber,[.288,.771,-2.64],[.349,.714,-3.02],.017,.063);
  d.turn('bamboo',fiber,.588,.594,1.764,[[.191,0],[.244,.29],[.246,.314],[.179,.28],[.139,.011]],14);
  d.ring('elm',teak,.588,.917,1.764,.239,.019);
 }
}
// Vertex ranges preserve the fine boat's single draw per material. The
// shoulders and shaft share a rigid frame. Flex falls to zero at the knees.
// The depth pass sees the same vertices as the camera, including the oar.
function sculling(group,ranges,seed){
 const centre=new T.Vector3(-.04,1.382,2.115),delta=new T.Vector3(),vector=new T.Vector3()
 const euler=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion()
 const stack=ranges.map(({key,start,end,prop})=>{
   const g=group.children.find(m=>m.name.endsWith('/ '+key)).geometry
   const {position:p,normal:n}=g.attributes
   const ref=p.array.slice(start,end),dirs=n.array.slice(start,end)
   const blend=new Float32Array((end-start)/3)
   for(let i=0;i<blend.length;i++){
     const t=max(0,min(1,(ref[i*3+1]-.952)/.439))
     blend[i]=prop?1:t*t*(3-2*t)
   }
   p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage);g.boundingSphere.radius+=.379
   return {p,n,ref,dirs,blend,start,end}
 })
 let last=-Infinity
 return t=>{
   if(t===last)return
   last=t
   const a=seed*2.721+t*(1.84+.17*sin(seed))+.149*sin(t*.739+seed)
   turn.setFromEuler(euler.set(.094*sin(a-.363),.161*cos(a),.024*sin(a+.43)))
   for(const {p,n,ref,dirs,blend,start,end} of stack){
     for(let i=0,j=0;i<ref.length;i+=3,j++){
       const w=blend[j]
       if(w===0)continue
       vector.fromArray(ref,i);delta.copy(vector).sub(centre).applyQuaternion(turn).add(centre)
       vector.lerp(delta,w).toArray(p.array,start+i)
       vector.fromArray(dirs,i);delta.copy(vector).applyQuaternion(turn)
       vector.lerp(delta,w).normalize().toArray(n.array,start+i)
     }
     for(const v of [p,n]){
       v.clearUpdateRanges();v.addUpdateRange(start,end-start);v.needsUpdate=true
     }
   }
 }
}
export function boat(scene,x,z,length=22,yaw=0,seed=367,high=false,baseY=0){
 const d=new Yard(scene,seed),large=length>=13;
 hull(d,large,high);if(large)junk(d,high,seed);else sampan(d,high);
 const fine=d.finish(large?'漕舟':'乌篷');
 const rowing=d.anim.length?sculling(fine,d.anim,seed):null;
 let distant=null;
 if(high&&baseY<100){
  const low=new Yard(d.group,seed);hull(low,large,false);
  if(large)junk(low,false,seed);else sampan(low,false);
  low.finish('远舟');distant=low.group;distant.visible=false;
 }
 const g=d.group;g.name=large?'江船':'渡船';g.scale.setScalar(length/(large?22:7));
 g.rotation.order='YXZ';g.rotation.y=yaw;g.position.set(x,baseY,z);
 const phase=d.r(0,TAU);
 // Intersect the moving oar axis with the water plane in world space.
 const wake=g.userData.wake=new T.Vector2(x,z)
 // GPU uploads clear attribute.updateRanges. The shaft offset must
 // survive repeated paused samples, even when the pose has not changed.
 const shaftStart=rowing?d.anim.find(r=>r.key==='elm').start/3:0
 const shaft=rowing&&fine.children.find(m=>m.name.endsWith('/ elm')).geometry.attributes.position
 const A=new T.Vector3(),B=new T.Vector3(),P=new T.Vector3()
 function shaftPoint(p,offset){
   p.set(0,0,0)
   for(let j=0;j<14;j++)p.add(P.fromBufferAttribute(shaft,offset+j))
   return p.divideScalar(14).applyMatrix4(g.matrix)
 }
 const animate=(seconds,camera)=>{
  breeze.value=seconds;
  if(camera&&camera.position.distanceToSquared(g.position)>length**2*(high?235:130)**2){g.visible=false;return}
  g.visible=true;
  if(distant&&camera){fine.visible=camera.position.distanceToSquared(g.position)<(length*19+100)**2;distant.visible=!fine.visible}
  g.position.y=baseY+sin(1.662*seconds+phase)*.027;
  g.rotation.x=.0043*sin(seconds+phase);
  g.rotation.z=(large?.004:.016)*sin(1.153*seconds+phase);
  if(rowing&&fine.visible){
    rowing(seconds)
    g.updateMatrix()
    const k=shaftStart
    shaftPoint(A,k);shaftPoint(B,k+15)
    A.lerp(B,-A.y/(B.y-A.y))
    wake.set(A.x,A.z)
  }
 };
 animate.group=g;return animate;
}
export function createMarket(scene){
 const updates=[];
 const craft=[
  [-52.47,36.3,7.53,.15,196,1],[-49.82,-8.95,7.47,-.32,216,1],[-52.23,-47.4,8.05,.013,392,1],
  [-33.9,1.65,21.42,.71,402,1],[-27.82,-76.22,24.85,.275,756,1],[25.68,-38.2,12.4,-.426,812],
  [-44.1,-100.46,8.5,.33,382,1],[13.81,47,25.25,-.476,605],[27,9.3,9.2,-.82,162],
  [38.56,-82.6,17.57,.48,190],[48.23,-56.4,7.33,.76,296],[53.7,58.3,8.11,.58,663]
 ];
 for(const args of craft)updates.push(boat(scene,...args));
 scene.userData.oarWake=updates.map(a=>a.group.userData.wake)
 // A fixed pair of timber dolphins holds the raised-sail junk outside the bridge channel.
 const berth=new Yard(scene,7850),c=cos(.71),s=sin(.71)
 const boatPoint=(u,y,v)=>[-33.9+u*c+v*s,y,1.65-u*s+v*c]
 for(let sign of [-1,1]){
  const a=boatPoint(-3.92,1.356,sign*8.5)
  for(let k=0;k<4;k++){
   let f=k*PI*.5
   const x=a[0]+cos(f)*.246,z=a[2]+sin(f)*.246
   berth.tube('wet',k%2?0x574331:0x43362e,[x,-2.9,z],[x,1.556+.134*sin(k*5),z],.208,.198,13,true)
  }
  for(let k=0;k<7;k++)berth.ring('hemp',fiber,a[0],.994+k*.067,a[2],.435,.038,22,6)
  for(let k=0;k<2;k++)berth.sag('hemp',k?0x96743a:0xb1814d,a,boatPoint(-2.33,1.64+k*.074,sign*(5.12+k*.43)),.047,.42+k*.145,22)
 }
 const moor=berth.finish('系缆桩');moor.userData.harbourRange=377
 quay(scene,updates);
 return(seconds,camera)=>{breeze.value=seconds;for(const tick of updates)tick(seconds,camera)};
}


// Tiled roof profiles in local X. Each cover course has its own elevation,
// cylindrical lip, drainage channel and runoff edge; broad timber below it.
function tiled(d,x,y,z,w,l,rise,colour,rich,porch=false){
 const r=d.r,depth=porch?w:w*.5,hip=porch?.142:min(l*.157,w*.208),riseTip=min(1.026,l*(porch?.038:.057));
 const pos=(e,u,v)=>{
  const t=abs(2*u-1),dx=porch?-depth*v:e*depth*(1-v),dz=(u-.5)*(l-2*hip*v);
  return[x+dx,y+rise*(v*.34+.66*v*v)+riseTip*(.95-.61*v)*t**5.2,z+dz];
 };
 for(let e of porch?[1]:[1,-1]){
  const detailed=rich&&e===1,flutes=Math.ceil(l/(detailed?.245:.44));
  const shadow=(u,v)=>plus(pos(e,u,v),Y,-.145);
  d.grid('elm',0x563929,18,6,l,depth,shadow);
  d.grid('elm',rail,19,1,l,.159,(u,v)=>plus(pos(e,u,0),Y,v*.185-.17));
  d.cord('elm',teak,21,.051,u=>plus(pos(e,u,0),Y,-.182),6);
  d.cord('tile',colour,21,.103,u=>plus(pos(e,u,0),Y,.028),6);
  const channel=(i,u,v,drift=0)=>{
   const p=pos(e,(i+u)/flutes,v);
   return plus(p,Y,(detailed?.106:.116)*pow(.5+.5*cos(TAU*u),1.8)+drift+.016);
  };
  for(let i=0;i<flutes;i++){
   const col=paint(colour,r(.793,1.211));
   d.grid('tile',(u,v)=>paint(col,(.94+.08*cos(u*TAU))*(1-(1-v)*.068)),detailed?6:3,detailed?(porch?6:12):5,l/flutes,depth,(u,v)=>channel(i,u,v));
   if(detailed){
    const p=channel(i,0,0,-.039);
    // Round end tiles seated slightly proud of the eave.
    d.tube('tile',col,plus(p,X,-.058),plus(p,X,.085),.086,.079,8,true);
    d.tube('tile',paint(col,1.26),plus(p,X,.084),plus(p,X,.114),.049,.042,7,true);
    if(i%2===0){
      d.tube('elm',r.pick(woods),plus(pos(e,i/flutes,.206),Y,-.23),plus(pos(e,i/flutes,0),Y,-.208),.072,.068,7,true);
    }
   }
  }
  for(const a of [0,1]){
   d.cord('tile',paint(colour,.86),12,.144,v=>plus(pos(e,a,v),Y,.146),7);
   d.cord('elm',rail,12,.126,v=>plus(pos(e,a,v),Y,-.127),6);
  }
  if(detailed)for(let row=1;row<(porch?4:13);row++){
   let v=row/(porch?4:13);
   d.cord('tile',paint(colour,.707),17,.021,u=>plus(pos(e,u,v),Y,.033),4);
  }
 }
 if(porch)return;
 // Half-hip ends cover real gable trusses.
 for(let a of [0,1]){
  const q=2*a-1,Z=z+q*(l*.5-hip);
  const side=(u,v)=>mix(pos(-1,a,v),pos(1,a,v),u);
  d.grid('tile',paint(colour,.931),rich?32:8,10,w,depth,(u,v)=>plus(side(u,v),Y,.06+.069*cos(TAU*16*u)*(1-v)));
  d.grid('elm',coal,9,6,w,depth,(u,v)=>plus(side(u,v),Y,-.155));
  d.cord('elm',rail,12,.153,u=>plus(side(u,0),Y,-.103),6);
  d.cord('tile',colour,12,.12,u=>plus(side(u,0),Y,.09),6);
  if(rich)for(let i=1;i<=20;i++)d.cord('tile',paint(colour,r(.77,1.187)),5,.064,v=>plus(side(i/21,v),Y,.117),5);
  d.grid('slate',0x977960,1,7,w,rise,(u,v)=>[x+(u-.5)*w*.81*(1-v),y-.32+rise*1.066*v,Z]);
  for(const s of [-1,1])d.plank('elm',elm,[x,y+rise-.02,Z],[x+s*w*.408,y-.29,Z],.164,.177);
  const tip=[x,y+rise+.283,Z];
  d.cord('tile',paint(colour,1.137),10,.137,u=>plus(plus(tip,[0,0,q],u*.91-.31),Y,u**3*.716),9);
  d.oval('metal',bronze,x,y+rise+.828,Z+q*.55,.11,.166,.134,8,5);
 }
 d.cord('tile',paint(colour,.899),20,.224,u=>plus(pos(1,u,1),Y,.192),8);
 d.cord('tile',paint(colour,1.066),20,.101,u=>plus(pos(1,u,1),Y,.389),8);
}

// Structure added to the actual riverside timber shops. Preserve the two
// random streams used for lot spacing and UV offsets in the existing street.
function artisan(d,x,z,fn){
 const prev=d.r,tex=d.t,s=(floor((x+89)*172839)^floor(z*82617))>>>0
 d.r=random(s);d.t=random(s^293);fn(d.r)
 d.r=prev;d.t=tex
}
// Small northern return, visible past the open shutters from the water.
// It is independent of the floor plan seed. The western blind is behind it.
function teaCabinet(d,x,y,z,w,h,street=false){
 artisan(d,x-1.42,z+.328,r=>{
   const W=street?1.079:1.249, X=x-W*.5-.171, Z=z-w*.447
   const wood=0x987052, edge=0xd5b685
   const lower=street?.938:.864
   const at=(v,b=.0)=>[X,y+lower+v,Z+b]
   d.box('slate',0xe5d8b9,...at(.51),W+.117,1.29,.051,.005)
   for(let k of [-1,1])d.box('elm',wood,X+k*W*.499,y+lower+.54,Z+.057,.053,1.37,.069,.007)
   // Upper window in the cross-wall sheds soft light on objects in front.
   const screen=v=>[X,y+lower+.793+v,Z+.044]
   d.box('mulberry',street?0xfbd49a:0xeccaa0,...screen(0),W-.043,.714,.019)
   for(let k=-2;k<=2;k++)d.box('pale',0xa08a62,X+W*k*.174,screen(0)[1],Z+.063,.023,.743,.027)
   for(let k=0;k<2;k++){
     const dh=k*.506, H=y+lower+dh, N=(k+floor(z*9))%3===0?2:3
     d.box('pale',wood,...at(dh,.167),W+.019,.057,.324,.007)
     d.box('pale',edge,...at(dh+.018,.322),W+.07,.026,.026,.005)
     for(let j=0;j<N;j++){
       const s=r(.084,.128),a=X+W*((j+.58)/N-.5)+r(-.038,.008),b=Z+r(.161,.182),L=r(.209,.356)
       const glaze=r.pick([0xc19161,0x765047,0x91a9a2,0x485e5c,0xb98a55,0xe5dfc7])
       d.turn('jar',glaze,a,H+.029,b,[[s*.67,0],[s*.69,.022],[s*.974,.061],[s,L*.689],[s*.821,L*.844],[s*.55,L*.883],[s*.61,L],[s*.4,L]],19)
       d.turn('hemp',r.pick([0x9d5636,0xc89c64,0x6a4637]),a,H+.029+L,b,[[s*.69,-.02],[s*.69,.012],[s*.176,.023],[.012,.048]],13)
       if((k+j)%2===0)d.ring('jar',paint(glaze,.567),a,H+.036+L*.674,b,s*.99,.007,15,4)
     }
   }
   if(street){
     // Wear along the counter where cups are slid across the edge.
     d.box('pale',0xb49169,x-.187,y+.807,z,.051,.062,w*.911,.009)
     const ax=x-.43,az=z+w*.294
     d.turn('bamboo',0xa17a4e,ax,y+.853,az,[[.171,0],[.18,.022],[.209,.027],[.203,.054],[.193,.048]],28)
     for(let i=0;i<3;i++){
       const a=i*2.092
       d.turn('jar',0xb1c2b1,ax+.087*sin(a),y+.88,az+.087*cos(a),[[.029,0],[.032,.011],[.059,.056],[.057,.069],[.052,.068],[.037,.034]],16)
     }
   }
 })
}
function raisedScreens(d,x,y,z,w,h,col,warm){
 const lightwood=0xc99d68,body=0x8a593a
 artisan(d,x,z,r=>{
   const palm=r(.79,1.064),red=paint(body,palm)
   // Oiled inner paper screens, stocked shelves, plaster returns and a
   // counter. The street sees these from below, obliquely across the quay.
   const tea=z> -2&&z<10&&x< -77,back=x-1.67
   d.box('slate',0xd4c297,back-.134,y+h*.48,z,.14,h*.91,w)
   d.box('paper',warm?0xffe9b2:0x9c8965,back,y+h*.541,z,.081,h*.631,w*.84)
   for(let k=-4;k<=4;k++)d.box('elm',0x9d6741,back+.042,y+h*.541,z+k*w*.105,.078,h*.684,.051)
   for(let k of [.239,.486,.829])d.box('elm',teak,back+.037,y+h*k,z,.082,.058,w*.91)
   for(let s of [-1,1]){
     d.box('slate',r.pick([0xd5caa6,0xecdfbc]),x-.845,y+h*.511,z+s*w*.474,1.61,h*.906,.088)
     d.box('elm',col,x-.031,y+h*.5,z+s*w*.466,.174,h*.891,.096,.011)
   }
   d.box('elm',red,x-.051,y+.411,z,.111,.621,w-.22,.009)
   d.box('pale',lightwood,x+.021,y+.714,z,.385,.092,w-.146,.014)
   const jarN=r.pick([1,2,3])
   for(let k=0;k<jarN;k++){
     const R=r(.086,.136),H=r(.155,.323)
     d.turn('jar',r.pick([0x41625c,0xaab7a1,0x805143,0x353433]),x+.015,y+.761,z-w*.312+k*.275,[[R*.65,0],[R*.93,.043],[R,H*.69],[.052,H*.84],[.061,H],[.036,H]],12)
   }
   if(tea)teaCabinet(d,x,y,z,w,h)
   const n=w>3.32?4:3,L=(w-.257)/n
   const hi=y+h*.882,ht=h*.884-.774
   const main=z>4.06&&z<7.21,far=z< -18
   for(let j=0;j<n;j++){
      const center=z+(j-(n-1)*.5)*L
      let tilt=main?(.37+.36*j):(j===1?r(.704,1.263):r()<.47?0:r(.267,.751))
      if(tea)tilt=(z>7?[.38,.62,.25]:z>4?[.18,1.185,1.198]:z>0?[1.137,1.16,.132]:[.077,.267,.273])[j]??.418
      const at=(u,v,b=0)=>[x+.065+sin(tilt)*ht*v+cos(tilt)*b,hi-ht*v*cos(tilt)+sin(tilt)*b,center+L*(u-.5)]
      const frame=(u,v,a,b,t,color=red)=>d.plank('elm',color,at(u,v,.016),at(a,b,.016),t,t,.006)
      const silk=paint(r.pick([0xd8c194,0xecd9ae,0xf7e0b4]),r(.741,1.017))
      d.grid('mulberry',(u,v)=>paint(silk,(tea?1.063:.8)+.123*sin(PI*u)+.044*cos(v*8.2)),7,11,L,ht,(u,v)=>at(u,v,-.018+.005*cos(6*u)*sin(PI*v)))
      for(let k of [0,1]){
         frame(.02,k,.98,k,.074);frame(k*.941+.029,0,k*.941+.029,1,.064)
         d.tube('metal',0x9d814f,at(.154+.577*k,0),at(.23+.577*k,0),.041,.042,10,true)
      }
      for(let k of [.22,.734])frame(.029,k,.974,k,.037)
      for(let k of (tea?[.31,.681]:[.282,.503,.719]))frame(k,0,k,1,.029)
      if(!far||j===1)for(let k of [0,.739]){
        frame(.02,k+.125,.5,k+.024,.028,lightwood);frame(.5,k+.024,.968,k+.125,.028,lightwood)
        frame(.02,k+.125,.5,k+.216,.028);frame(.5,k+.216,.968,k+.125,.028)
      }
      if(tilt>.266)for(let k of [.07,.944]){
        const A=at(k,1)
        d.tube('bamboo',0xaf844d,[x+.057,y+.761,A[2]],A,.019,.017,7,true)
      }
   }
 })
}
// Flat brass trim on a shaped bracket. Its carved edge follows the timber.
function carvedReturn(d,x,y,z,sz){
 const p=t=>[x+sz*t,y-.697*sz*(1-t)**2+.044*sin(9*t),z]
 d.cord('elm',0xa6774c,23,.078,p,8)
 d.cord('elm',0x40645e,23,.042,u=>plus(p(u),Y,.09),7)
 d.cord('metal',0xaf884e,23,.017,u=>plus(p(u),Z,.073),6)
 for(let sign of [-1,1])d.cord('pale',0xb99762,24,.024,u=>{
   let a=sign*1.14+4.6*u,r=(1-u)*.113+.023
   return [x+sz*.302+cos(a)*r,y-.183+sin(a)*r,z+sign*.079]
 },6)
}
function teaBlade(d,x,y,z){
 // Tea shop blade cut in relief. The character 茶 has separate tapered strokes.
 d.plank('elm',0xa66f40,[x-.18,y+.979,z],[x+2.963,y+.979,z],.132,.143,.016)
 d.plank('elm',0x80462b,[x+.14,y+.431,z],[x+1.591,y+.965,z],.138,.11,.014)
 const at=x+2.25
 for(const q of [-1,1]){
    d.cord('metal',0x936635,6,.023,t=>[at+.334*q,y+.53+.467*t,z],7)
    d.oval('metal',bronze,at+q*.336,y+.574,z,.051,.103,.064,10,7)
 }
 placed(d,at,y,z,.274,1,()=>{
  d.box('elm',0x372c20,0,0,0,1.124,1.221,.146,.035)
  d.box('pale',0x245051,0,0,.061,.991,1.079,.084,.007)
  for(let q of [-1,1]){
   d.box('pale',0xcd9450,.508*q,0,.116,.036,1.147,.03,.006)
   d.box('pale',0xc39b62,0,.555*q,.116,1.046,.033,.035,.006)
   for(let b of [-1,1])d.oval('metal',bronze,.422*b,.481*q,.116,.041,.041,.024)
  }
  const strokes=[
   [[-.415,.257],[-.267,.274],[.176,.321],[.407,.324]],
   [[-.247,.425],[-.201,.371],[-.154,.176]],
   [[.183,.451],[.201,.388],[.125,.194]],
   [[-.002,.239],[-.065,.105],[-.243,-.027],[-.44,-.109]],
   [[.001,.171],[.158,.047],[.31,-.031],[.454,-.06]],
   [[-.248,-.112],[-.135,-.123],[.116,-.076],[.251,-.079]],
   [[-.037,.025],[.005,-.015],[.006,-.36],[-.026,-.445],[-.111,-.374]],
   [[-.111,-.183],[-.133,-.243],[-.282,-.352]],
   [[.121,-.168],[.252,-.241],[.319,-.331]]]
  for(let s of strokes){
   const path=new T.CatmullRomCurve3(s.map(([a,b])=>new T.Vector3(a,b,.122)))
   d.grid('pale',0xffda90,8,19,.109,1,(u,v)=>{
     const p=path.getPoint(v),e=path.getTangent(v)
     let r=.014+.019*sin(PI*v)**.61+.009*sin(9*v)
     return [p.x-e.y*r*cos(TAU*u),p.y+e.x*r*cos(TAU*u),p.z+.021*sin(TAU*u)]
   })
  }
  for(const q of [-1,1]){
   d.tube('hemp',0x7d2815,[q*.357,-.633,0],[q*.357,-.791,0],.018,.016)
   d.oval('metal',bronze,q*.357,-.725,0,.044,.076,.053,9,6)
   d.turn('hemp',0xa7482a,q*.357,-.971,0,[[.064,0],[.032,.127],[.047,.18],[.018,.224]],19,1,.147)
  }
 })
}
function windows(d,x,y,z,w,h,col,rich,open=false,upper=false){
 const r=d.r,intervals=rich?max(3,Math.round(w/.607)):2;
 const glowing=r()<.373,style=r();
 const lifted=rich&&upper&&!open&&z> -49&&z<32&&(sin(z*2.782+y)>.127||(z> -2&&z<8.1))
 d.box('elm',col,x-.02,y+h-.174,z,.21,.249,w);
 d.box('elm',paint(col,1.26),x+.014,y+.146,z,.197,.193,w);
 if(!open){
  const inset=glowing?'paper':'hemp',tint=glowing?paint(cream,r(.69,.967)):r.pick([0x433d36,0x4e4033,0x8f7254,0x726049,0x383733]);
  if(lifted)raisedScreens(d,x,y,z,w,h,col,glowing||sin(z*6)>.23);
  else d.box(inset,tint,x-.121,y+h*.481,z,.079,h*.92,w-.108);
  d.box('elm',paint(col,.854),x-.07,y+h*.114,z,.137,h*.21,w);
 }else{
  // Open bays reveal a dark return wall, shelves and lit paper doors beyond.
  d.box('elm',paint(0x584439,.58),x-2.14,y+h*.48,z,.278,h,w);
  d.box('paper',cream,x-(rich&&!upper?1.288:1.899),y+h*.691,z,.102,h*.42,w*.726);
  d.box('elm',elm,x-(rich&&!upper?1.218:1.833),y+h*.72,z,.115,.069,w*.742);
  for(let i=0;i<=6;i++)d.box('elm',coal,x-(rich&&!upper?1.222:1.833),y+h*.69,z+w*.714*(i/6-.5),.113,h*.45,.054);
  d.box('elm',paint(col,.714),x-.802,y+.391,z,1.02,.717,w*.89);
  d.box('pale',teak,x-.798,y+.8,z,1.18,.102,w*.917,.012);
  if(rich&&!upper&&z> -2&&z<10&&x< -77)teaCabinet(d,x,y,z,w,h,true)
   if(rich)for(let i=0;i<4;i++){
   const s=r(.094,.182),zz=z+w*(i-1.5)/6;
   d.turn('tile',r.pick([0x9f7050,0x729496,0xd0bd9b]),x-.723,.855+y,zz,[[s*.7,0],[s,.166],[s*.77,.212],[s*.35,.258],[s*.42,.278],[s*.38,.292]],9);
  }
 }
 if(lifted){
   // Consume the same hinge test and two sets of slat colours as a
   // side-hung shutter. No lot or storey downstream may move.
   if(r()<.39)for(let k=0;k<8;k++)r()
   return
 }
 const f=(xx,yy,zz,dx,dy,dz,c=col)=>d.box('elm',c,x+xx,y+h*yy,z+w*zz,dx,h*dy,w*dz);
 let cap=open?.776:.724;
 f(.025,cap,0,.096,.038,1);
 f(.039,.903,0,.11,.029,1,paint(col,1.227));
 if(!open)f(.038,.305,0,.097,.044,.972);
 for(let i=0;i<intervals;i++){
  const frac=(i+.5)/intervals-.5,gap=w/intervals;
  f(.023,.811,frac,.081,.168,.061/w);
  if(!open){
   f(.013,.514,frac,.075,.408,.051/w);
   if(rich&&style>.335)for(const q of [-1,1]){
    f(.008,.512,frac+.27*q/intervals,.064,.417,.027/w);
   }
  }
  if(rich&&style<.737){
   for(let q of [-1,1]){
    const zz=z+w*frac;
    d.plank('elm',paint(col,1.16),[x+.028,y+h*(cap+.009),zz+q*gap*.36],[x+.028,y+h*.893,zz-q*gap*.36],.039,.04);
   }
  }
 }
 if(!open&&rich){
  for(const t of [.384,.648])f(.025,t,0,.07,.018,.973);
  // Paired, tilted plank shutters. Their iron hinges are mounted at the jambs.
  if(r()<.39&&upper)for(let q of [-1,1]){
   const yy=y+h*.52,j=z+w*.462*q;
   placed(d,x+.066,yy,j,-q*r(.71,1.36),1,()=>{
    for(let i=0;i<3;i++)d.box('elm',paint(col,r(.9,1.246)),0,0,-q*(.08+i*.155),.068,h*.487,.151);
    for(const t of [-.15,.15])d.box('metal',iron,.047,h*t,-q*.214,.042,.041,.428);
   });
  }
 }
}
// At the quay, rush screens hang from the header and a few pieces of
// rinsed cloth are pinned to real posts. The same cut attribute drives
// their cloth motion; the hem is loose but the pins never move.
function shopFront(d,x,y,z,L,pitch,bays,height,i){
 const save=d.r,texture=d.t,seed=(floor(x*45314)^floor(z*31896)^i*133)>>>0
 const r=d.r=random(seed);d.t=random((seed^23941)>>>0)
 const choice=r(0,1),j=floor(r(0,bays)),centre=z+pitch*(j+.5-bays*.5)
 const length=pitch*r(.642,.869),poleY=y+height-.593
 const edge=x+1.112
 if(choice>.448){
    let high=r(.683,1.538)
    d.plank('elm',teak,[edge,poleY,centre-length*.56],[edge,poleY,centre+length*.56],.076,.061,.007)
    for(let s of [-1,1]){
       const Z=centre+s*length*.457
       d.plank('elm',elm,[x-.038,poleY+.163,Z],[edge+.06,poleY+.009,Z],.073,.069,.009)
    }
    if(z>2&&z<6)high*=.597
    const n=Math.floor(high/.046)
    const at=(u,v)=>[edge+.071*sin(3.4*v)+.044*v*u,poleY-.034-high*v+.048*u*v,centre+u*length*.501]
    d.grid('hemp',0x826c46,16,23,length,high,(u,v)=>at(u*2-1,v))
    for(let k=0;k<n;k++){
       const R=k/(n-1)
       d.cord('bamboo',paint(0x896a42,r(.705,1.194)),7,.021,t=>at(t*2-1,R),6)
    }
    d.cord('bamboo',0xa27f54,17,.071,t=>at(t*2-1,1),11)
    for(let u of [-.74,0,.74])d.cord('hemp',0x503628,12,.012,v=>plus(at(u,v),X,.026+.046*v**17),5)
    const end=at(.76,1)
    d.sag('hemp',0x67472e,end,plus(end,[.073,-.414,.022],1),.009,.024)
 }else if(choice>.12){
    const ends=sign=>[x+.31,poleY,centre+sign*pitch*.49]
    for(let s of [-1,1])d.tube('elm',teak,[x-.211,poleY,centre+s*pitch*.49],ends(s),.043,.037,7,true)
    const line=u=>[x+.31,poleY-.137*sin(u*PI),centre+(u-.5)*.98*pitch]
    d.cord('hemp',0x745636,22,.011,line,5)
    const n=r.pick([2,3,3,4])
    for(let j=0;j<n;j++){
       const tone=r.pick([0xb8ad85,0x7c452e,0x6a795d,0x384757,0xbc9e73,0x7d7959])
       const h=r(.593,1.298),a=.038+.95*(j+.082)/n,w=.629/n
       d.grid('sail',(u,v)=>paint(tone,.933-.19*v**5+.082*sin(TAU*u*3)),14,16,pitch*w,h,(u,v)=>{
         const f=line(a+u*w)
         return [f[0]+v*.11+(.043*sin(17*u+v*.713)+.038*sin(24*u+v*2.1))*Math.sin(v*1.58),
          f[1]-h*v+.046*v*(u-.5)+.031*v**4*cos(u*3.22),f[2]+.031*v*v,.126*v*v]
       })
       for(let u of [.14,.87])d.box('elm',teak,...line(a+u*w),.046,.123,.033,.007)
    }
 }
 if(i===1)for(let j=0;j<=1;j++){
   let Z=centre+(j-.57)*.436,H=y+.203
   const s=r(.83,1.12),X0=edge-.377
   d.turn('jar',r.pick([0x634134,0x8b5747,0x3b5045]),X0,H,Z,[[.167*s,0],[.187*s,.042],[.214*s,.337],[.223*s,.389],[.214*s,.442],[.19*s,.432]],14)
   d.oval('hemp',0x463322,X0,H+.413,Z,.192*s,.046,.185*s,9,3)
   for(let k=0;k<11;k++){
      let a=TAU*k/11,R=r(.154,.418),len=r(.28,.872)
      d.grid('veg',r.pick([0x3b512b,0x465c34,0x677340]),4,6,.121,len,(u,v)=>{
        let dx=.048*(2*u-1)*sin(PI*v)
        return [X0+R*v*cos(a)-dx*sin(a),H+.425+len*v*(1.476-v)-abs(dx)*.36,Z+R*v*sin(a)+dx*cos(a)]
      })
   }
 }
 d.r=save;d.t=texture
}

function shop(d,x,z,width,depth,count,rich,style){
 const r=d.r,post=r.pick([0x744735,0x693e2b,0x80503a,0x794032,0x744e34]);
 const white=r.pick([0xc6b99d,0xa99678,0x927e6a,0xb5a084]),roof=r.pick(slate);
 const story=r(2.979,3.492),plinth=2.68;
 const bays=max(2,Math.round(width/r(2.934,3.842))),pitch=width/bays;
 const full=style!==2,balcony=full&&count>1;
 d.box('slate',0x88816e,x-depth*.5,2.501,z,depth+.528,.445,width+.597,.034);
 for(let i=0;i<count;i++){
  const base=plinth+story*i,upper=i!==0;
  const front=x+(upper&&style===1?.619:0),wall=upper?front-.513:front-.817;
  d.box('slate',i===0?0x725b45:white,(wall+x-depth)*.5-.99,base+story*.48,z,wall-x+depth-1.98,story*.956,width);
  d.box('elm',post,x-depth*.5+.132,base+story-.183,z,depth+1.214,.274,width+.741);
  d.box('elm',paint(post,1.181),front-.492,base+story-.403,z,1.91,.194,width+.542);
  d.box('elm',paint(post,.842),front-.451,base+.061,z,2.361,.17,width+.295);
  for(const q of [-1,1]){
    const edge=z+q*width*.491;
    d.box('slate',white,x-depth*.5,base+story*.5,edge,depth,story*.946,.173);
    d.box('elm',post,x-depth*.5,base+story*.743,edge,depth,.128,.245);
    for(let j=0;j<4;j++){
     const px=x-depth*((j+.5)/4);
     d.box('elm',post,px,base+story*.5,edge,.175,story,.246);
     if(j===1||j===2){
      d.box(r()<.34?'paper':'hemp',r()<.35?cream:0x554334,px-.721,base+1.696,edge,.991,1.494,.199);
      for(const u of [-.49,0,.49])d.box('elm',post,px-.722+u,base+1.697,edge,.067,1.498,.24);
      for(let h of [1.006,1.917,2.417])d.box('elm',post,px-.721,base+h,edge,1.007,.077,.254);
     }
    }
  }
  for(let j=0;j<=bays;j++){
   const Z=z+width*(j/bays-.5),cx=front+.046,cy=base+story;
   d.tube('elm',paint(post,r(.842,1.085)),[cx,base,Z],[cx,cy-.076,Z],.157,.132,rich?12:7);
   d.tube('slate',0x908675,[cx,base-.048,Z],[cx,base+.209,Z],.236,.184,9,true);
   d.box('elm',elm,wall,base+story*.5,Z,.177,story,.174);
   if(rich&&z<33&&z> -49){
      if(upper&&i===count-1)carvedReturn(d,cx,cy-.348,Z,1.93)
      if(!upper)carvedReturn(d,cx,cy-.644,Z,1.664)
      for(let k=0;k<2;k++){
        const u=base+(k?story-.753:.282)
        d.tube('metal',k?0x926543:0x664e39,[cx,u,Z],[cx,u+.053,Z],k?.157:.163,k?.153:.171,16,true)
      }
      if(j<bays){
        const a=Z+pitch*.5
        d.box('pale',0x607674,front+.38,cy-.384,a,.214,.179,pitch-.199,.021)
        d.box('pale',0xbe9262,front+.415,cy-.497,a,.166,.041,pitch-.172,.009)
        d.box('pale',0xa36349,front+.387,cy-.279,a,.198,.052,pitch-.213,.012)
      }
      if(upper&&z>2&&z<6&&j===2)teaBlade(d,front,cy-1.517,Z)
    }
    if(j!==0&&j!==bays)d.box('elm',0x62402e,wall-1.38,base+story*.484,Z,2.701,story*.963,.154);
   if(!upper||rich){
    // Successive transverse arms and projecting blocks carry the cantilever.
    for(let a=0;a<(rich?3:1);a++){
     d.box('elm',paint(post,1.133),cx+.067*a,cy-.679+.166*a,Z,.504+.473*a,.147,.227);
     d.box('elm',a===2?0x846f51:post,cx+.054*a,cy-.621+.166*a,Z,.171,.116,.48+.324*a);
    }
    if(rich)for(let q of [-1,1])d.plank('elm',elm,[cx,cy-1.107,Z],[cx+.072,cy-.488,Z+q*.607],.124,.135);
   }
   if(j<bays){
    const open=rich&&(!upper?style!==2||j===0:style===0&&j%2===0);
    windows(d,wall,base+.181,Z+pitch*.5,pitch-.038,story-.462,post,rich,open,upper);
   }
  }
  if(upper&&balcony){
     if(rich&&z> -57&&z<43)shopFront(d,front,base,z,width,pitch,bays,story,i);
    const edge=front+1.139;
    d.box('elm',post,front+.314,base+.091,z,1.952,.227,width+.652,.013);
    if(rich&&z> -49&&z<33){
     const n=Math.ceil(width/.386)
     for(let j=0;j<=n;j++){
       const a=z+width*(j/n-.5)
       d.plank('pale',j%4?0x9f7050:0x72523b,[front-.22,base-.112,a],[edge+.208,base-.079,a],.118,.142,.011)
       d.box('pale',0xba9069,edge+.21,base-.077,a,.037,.115,.091,.007)
     }
     d.box('pale',0x668882,edge+.225,base+.171,z,.061,.155,width+.612,.009)
     d.box('pale',0xbc9263,edge+.241,base+.271,z,.05,.036,width+.662,.006)
    }
    d.box('elm',teak,edge+.124,base+.129,z,.173,.288,width+.696);
    for(let j=0;j<=bays*2;j++){
     const zz=z+width*(j/(bays*2)-.5);
     d.box('elm',post,edge,base+.692,zz,.112,1.036,.11,.009);
     if(rich)d.turn('pale',0xbc8e53,edge,base+1.117,zz,[[.08,0],[.081,.034],[.053,.063],[.064,.093]],9)
     d.oval('elm',teak,edge,base+1.236,zz,.077,.088,.077,7,4);
     if(j<bays*2&&rich&&!(z>2&&z<6&&i===1&&j>=2&&j<=4)){
      d.box('elm',elm,edge,base+.699,zz+pitch*.249,.054,.673,.061);
      for(let q of [-1,1])d.plank('elm',post,[edge,base+.51,zz+pitch*(.25+.18*q)],[edge,base+.921,zz+pitch*(.25-.18*q)],.051,.052);
     }
    }
    for(let y of [.476,.939,1.137])d.box('elm',y>1.1?paint(post,1.349):post,edge,base+y,z,.078,.073,width+.593);
    if(z>2&&z<6&&i===1){
      const start=z-pitch*.985
      for(let j=0;j<3;j++)for(let p of [-1,1]){
        const Z=start+pitch*(.25+j*.5+p*.168)
        d.plank('pale',0xb29266,[edge,base+.477,Z],[edge,base+.931,Z],.038,.035,.004)
        d.box('elm',0x9e7857,edge+.005,base+.709,Z,.054,.112,.094,.006)
      }
    }
    for(let q of [-1,1])for(let y of [.479,1.137])d.box('elm',post,front+.414,base+y,z+q*width*.5,1.419,.09,.107);
  }
  if(i===0&&count>1&&style!==2)tiled(d,front+2.127,base+story-.432,z,2.46,width+1.53,.762,roof,rich,true);
  if((i===0||i===count-1)&&full){
   const nr=rich?r.pick([1,2,2,3]):1;
   for(let n=0;n<nr;n++){
    let zz=z+((n+.5)/nr-.5)*width*.922;
    const xx=front+(upper?1.952:2.269),h=base+story-(upper?.338:.656);
    d.plank('elm',post,[front-.027,h+.083,zz],[xx+.157,h+.083,zz],.089,.132);
    lantern(d,xx,h+.095,zz,r(.91,1.28),r(.23,.543),rich);
   }
  }
 }
 const yy=plinth+story*count-.031;
 d.box('elm',post,x-depth*.5+.13,yy,z,depth+1.43,.273,width+1.18);
 const rise=r(2.484,3.557);
 tiled(d,x-depth*.5+.431,yy+.09,z,depth+3.614,width+2.632,rise,roof,rich);
}
function buildings(scene,mirror=false){
 const d=new Yard(scene,mirror?112118:990172),r=d.r;
 d.group.name=mirror?'东堤酒肆':'西埠旧铺';if(mirror)d.group.scale.x=-1;
 let z=-94.37,j=0;
 while(z<88){
  const width=r(10.873,17.74),centre=z+width*.5,depth=r(8.283,12.362);
  const rich=!mirror&&centre>-76&&centre<58;
  const floors=r.pick([2,2,2,3,3,1]),style=j%4;
  shop(d,r(-79.579,-76.431),centre,width,depth,rich&&style===0?3:floors,rich,style);
  z+=width+r(2.799,5.446);j++;
 }
 // Keep the actual arcade, rafters and soffit: they are visible from above the river.
 d.finish('街屋与楼阁');d.group.userData.harbourRange=Infinity;
 return [d.group];
}
function quay(scene,updates){
 const parts=[...buildings(scene),...buildings(scene,true)];
 waterside(scene,parts,updates);
 updates.push((t,camera)=>{
  if(!camera)return;
  const p=camera.position;
  for(const g of parts){
   const range=g.userData.harbourRange||2740;
   const dist2=p.x*p.x+p.z*p.z+p.y*p.y;
   g.visible=dist2<range*range&&dist2>=(g.userData.minimum||0)**2;
  }
 });
}

// Masonry follows the shoreline. The stone faces become progressively
// darker towards the tide line; the boarding above is supported on piles.
const stepsAt=[-81.11,-48.28,-22.46,8.947,28.42,53.78,76.957];
function carvedRail(d,x,y,z,index){
 artisan(d,x,z,r=>{
   const C=r.pick([0xb6ab92,0xa49c86,0xa8aa9d,0x9c9988])
   const end=z+1.497,L=2.771,H=y+.222
   // Worn bullnose rail, recessed cartouche, stepped plinth and pommel.
   d.box('slate',paint(C,.83),x,H-.127,z,.255,.171,3.085,.024)
   for(const u of [-1,1]){
    const Z=z+u*1.536
    if(index>0&&u===-1&&stepsAt.every(s=>abs(s-z+3.071)>=3.32))continue
    d.box('slate',0x777463,x,y+.121,Z,.35,.258,.344,.024)
    d.box('slate',C,x,y+.554,Z,.248,.833,.251,.026)
    for(let t of [.243,.843,.992])d.box('slate',paint(C,t>.89?1.14:.92),x,y+t,Z,.316,.064,.313,.018)
    d.turn('slate',C,x,y+1.01,Z,[[.121,0],[.134,.032],[.092,.069],[.119,.132],[.078,.209],[.012,.249]],13,1,.072)
    for(let j=0;j<7;j++){
      const a=TAU*j/7
      d.oval('slate',paint(C,.936),x+.082*cos(a),y+1.131,Z+.085*sin(a),.041,.083,.042,6,5)
    }
   }
   d.box('slate',paint(C,1.033),x,y+.874,z,.204,.123,3.011,.037)
   d.box('slate',paint(C,.732),x,y+.422,z,.113,.362,L,.018)
   for(let u of [-1,1])d.box('slate',C,x+.032,y+.422+u*.189,z,.156,.051,L+.109,.016)
   for(let j=-1;j<=1;j++){
     const Z=z+.914*j
     for(let s of [-1,1]){
       d.box('slate',paint(C,.88),x+.044,y+.424,Z+s*.429,.099,.324,.062,.011)
       d.cord('slate',paint(C,1.08),15,.028,t=>{
        let phi=t*6.438-.8
        return [x+.083,y+.422+.126*(1-.634*t)*sin(phi),Z+s*(.18-.17*(1-.73*t)*cos(phi))]
       },5)
     }
     d.box('slate',C,x,y+.718,Z,.102,.203,.095,.013)
   }
   if(r()>.44){
     // Wild maidenhair in the coping joints. The stems grow out of the bed joint.
     const t=z+r(-1.317,1.248)
     for(let j=0;j<8;j++){
       const h=r(.113,.68),dr=r(-.231,.216),rise=r(.074,.228),tone=r.pick([0x3e5226,0x657034,0x8c863a,0x3f5b30])
       const p=u=>[-74.28+.271*sin(1.917*u)+.067*u,y+rise*sin(u*PI)-h*u**2,t+dr*u]
       d.cord('veg',0x594a29,9,.006,p,4)
       for(let k=1;k<13;k++){
        const q=(k%2)*2-1,t0=k/12
        d.grid('veg',paint(tone,r(.773,1.164)),3,4,.085,.132,(u,v)=>{
          const p0=p(t0)
          return [p0[0]+.061*v-.019*sin(PI*u),p0[1]+.024*sin(PI*v)-.039*v+.053*(u-.5)*sin(v*2.48),p0[2]+q*v*.116]
        })
       }
     }
   }
 })
}
// A close-up of the stevedores resolves the angle of the jaw and the fold
// under each cuff. Dimensions in metres, sampled from anatomical sections.
function porterHead(d,h,cloth,skin,tired){
 const hair=0x28221f,ry=tired?-.119:-.171
 const levels=[[-.122,.026,-.083,-.013],[-.112,.045,-.103,.039],[-.085,.073,-.105,.063],[-.067,.078,-.107,.071],[-.053,.081,-.104,.078],[-.038,.082,-.098,.089],[-.025,.086,-.101,.094],[0,.087,-.092,.101],[.018,.088,-.095,.101],[.045,.086,-.092,.097],[.073,.074,-.083,.096],[.092,.053,-.062,.075],[.101,.005,-.015,.025]]
 const at=(u,v,w)=>[h[0]+u*cos(ry)+w*sin(ry),h[1]+v+.149*w,h[2]+w*cos(ry)-u*sin(ry)-.149*v]
 d.grid('food',(a,v)=>paint(skin,(.523+.336*sin(PI*v)+.037*cos(TAU*a*5))*(.72+.28*sin(v*3.4))*(1.-.341*Math.exp(-((v-.557)**2)/.0032))),41,levels.length-1,.54,.28,(t,q)=>{
   const a=t*TAU,[y,w,z0,z1]=levels[Math.round(q*(levels.length-1))]
   const x=sin(a)*w,z=(z1+z0)*.5-(z1-z0)*.5*cos(a)
   const cheeka=-.009*Math.exp(-((abs(x)-.052)**2)/.00059-(y+.019)**2/.00039)
   const nose=-.031*Math.exp(-x*x/.000158-(y+.026)**2/.0016)
   return at(x,y,z+(cos(a)>0?cheeka+nose:0))
 })
 const st=(k,c,r,fn,n=12)=>d.cord(k,c,n,r,t=>at(...fn(t)),6)
 for(let s of [-1,1]){
   d.oval('food',paint(skin,.827),...at(s*.085,-.021,.003),.016,.033,.021,12,8)
   d.oval('food',0x753d2e,...at(s*.097,-.018,.003),.005,.018,.011,9,7)
   st('hemp',0x3d2b21,.004,t=>[s*(.018+.047*t),.012+.009*sin(t*3.2),-.099+.027*t*t])
   st('food',0x3d271e,.0021,t=>[s*(.022+.035*t),-.003+.003*sin(t*PI),-.099+.019*t*t])
   st('food',0x84513f,.0032,t=>[s*(.017+.038*t),-.011+.002*sin(t*PI),-.103+.014*t*t])
   st('hemp',0x4f3023,.002,t=>[s*(.015+.023*t),-.045-.02*t,-.108+.011*t])
   d.oval('food',skin,...at(.012*s,-.038,-.11),.012,.009,.013,8,6)
   for(let j=0;j<5;j++)st('hemp',hair,.0021,t=>[s*(.072+.017*t+.006*sin(7*t+j*.098)),.048-.093*t+.014*cos(j*1.7),-.052+.005*j+.009*sin(4*t+j)])
   st('hemp',0x563e2b,.0031,t=>[s*(.112-.094*t),.07-.208*t,-.023-.066*sin(1.76*t)])
 }
 d.oval('hemp',hair,...at(0,.042,.014),.094,.087,.097,21,12)
 d.oval('hemp',hair,...at(.006,-.017,.097),.074,.081,.051,20,11)
 d.oval('hemp',hair,...at(.001,-.032,.141),.044,.042,.044,14,8)
 st('food',0x492920,.0024,t=>[(t-.5)*.054,-.069+.0037*sin(PI*t),-.107+.009*abs(t-.5)])
 for(let j=0;j<27;j++)st('hemp',j%3?hair:0x4d3932,.0022,t=>[(j-13)*.0038*(1.-.36*t),-.083-.063*t+.009*sin(9*j),-.105+.041*t+.009*sin(5*j)])
 const shoulder=(u,v)=>{
   const a=TAU*u,rad=.088+.124*v+.009*sin(11*a+4*v)+.003*sin(23*a-9*v)
   return [h[0]+cos(a)*rad,h[1]-.084-.114*v-.055*(sin(a)*.5+.5)-.063*(1.-v)**2,h[2]+.046+.066*v+rad*.72*sin(a)]
 }
 d.grid('hemp',(u,v)=>paint(cloth,.961+.223*sin(47*u+3*v)),51,9,1.13,.441,shoulder,2.)
 for(let v of [.187,.73])d.cord('hemp',0x6e4736,54,.006,u=>shoulder(u,v),5)
}
function retaining(d,rich){
 const r=d.r,stone=[0x9b9882,0x807d69,0x7c7c6b,0x858072,0x907f6f];
 const h=.465;
 for(let j=0;j<6;j++){
  let z=-96;
  while(z<103.35){
   let l=min(r(1.038,2.45),104.118-z),x=r(-74.936,-74.849);
   const top=-.399+(j+1)*h;
   const c=paint(j<=1?r.pick([0x525545,0x665d48,0x4f5942]):r.pick(stone),r(.84,1.128));
   d.box('slate',c,x,top-h*.5,z+l*.5,1.382,h-r(.009,.018),l-.01,rich?.019:0);
   z+=l;
  }
 }
 // Street paving, coping blocks and drainage channel.
 for(let z=-95.58;z<104;z+=1.173){
  d.box('slate',r.pick(stone),-74.85,2.397,z,1.397,.197,1.161,.013);
  d.box('slate',r.pick(stone),-76.865,2.407,z+.168,2.605,.076,1.165);
 }
 for(let z of stepsAt){
  const w=rich?r(2.83,3.78):3.265;
  const n=rich?9:14;
  for(let i=0;i<n;i++){
    const bot=rich?.892:-.452;
    const H=2.486-(2.486-bot)*(i+1)/n;
    const x=-74.082+.326*i;
    d.box('slate',r.pick(stone),x,(bot+H)*.5-.044,z,.342,H-bot+.088,w,.015);
  }
  for(let q of [-1,1]){
   const end=rich?.959:.124;
   const p=[-74.178,2.571,z+q*w*.5],e=[-74.189+n*.326,end,z+q*w*.5];
   d.plank('slate',0x969080,p,e,.292,.422,.021);
   for(let b of [p,e])d.tube('slate',0x94907d,plus(b,Y,-.19),plus(b,Y,.333),.182,.176,7,true);
   if(!rich){
    d.plank('slate',0x949182,plus(p,Y,.51),plus(e,Y,.514),.137,.189);
   }
  }
 }
 for(let j=0;j<65;j++){
  const z=-95+j*3.071,x=-74.542,y=2.491;
  if(stepsAt.some(s=>abs(s-z)<3.32))continue;
  if(rich&&z> -57&&z<43&&j%7<=3){carvedRail(d,x,y,z,j%7);continue}
  if(!rich||j%7<=3){
    for(let q of [-1,1])d.box('slate',0x988f7a,x,y+.439,z+q*1.493,.194,.913,.19);
    d.box('slate',0xaca596,x,y+.796,z,.153,.128,3.044,.019);
    d.box('slate',0x8b8776,x,y+.394,z,.14,.357,2.908);
  }
 }
}
function mooring(d,x,y,z,rich,small=false){
 const r=d.r,R=small?r(.099,.135):r(.142,.194);
 const cap=y+(small?r(.087,.185):r(.34,.644)),shift=r(-.071,.059);
 const o=[x+shift,-.638,z+.04],b=[x,cap,z];
 d.tube('wet',r.pick(woods),o,b,R*.876,R,rich?19:10,true);
 d.tube('wet',r.pick([0x54482c,0x464733,0x565237]),o,mix(o,b,.4),R*.92,R*.961,8);
 if(small)return;
 (d.stakes??=[]).push({x,y:cap,z,R});
 d.tube('metal',iron,[x,y-.139,z],[x,y-.008,z],R*1.018,R*1.01,8);
 if(rich){
  for(let j=0;j<4;j++)d.ring('hemp',paint(fiber,r(.774,1.139)),x,cap-.076-.041*j,z,R+.011,.022,24,7);
  d.cord('hemp',fiber,11,.02,u=>[x+sin(6.89*u)*(R+.031),cap-.071-.165*u,z+cos(6.89*u)*(R+.03)],5);
  for(let q of [-1,1])d.tube('metal',iron,[x+q*.026,cap-.004,z],[x+q*.026,cap+.014,z],.019,.02,6,true);
  if(r()<.393)d.sag('hemp',fiber,[x-R,cap-.126,z],[x-.689,y+.032,z+.353],.022,.106);
 }
}
function landing(d,start,end,shore,outer,y,rich,main){
 const r=d.r,timbres=[0x795747,0x724d3a,0x896449,0xa3876b,0x966c51,0x735342,0x86604e];
 const L=end-start,W=outer-shore,N=Math.round(L/r(.242,.301));
 const mid=(start+end)*.5;
 for(let k=0;k<=(main?3:2);k++){
   let a=lerp(shore+.092,outer-.068,k/(main?3:2));
   d.box('wet',r.pick(woods),a,y-.215,mid,.212,.237,L+.144,.016);
   if(k>0&&a<outer-.178)for(let z=start+.666;z<end;z+=4.32)d.tube('wet',coal,[a,-.55,z],[a,y-.304,z],.12,.11,7);
 }
 const bays=Math.ceil(L/(main?3.471:2.376));
 for(let j=0;j<=bays;j++){
  const z=lerp(start+.112,end-.112,j/bays);
  d.box('wet',r.pick(woods),.5*(shore+outer),y-.337,z,W+.131,.204,.195,.016);
  for(let q of [shore+.173,outer-.108]){
   if(q===shore+.173){
    d.tube('wet',coal,[q,-.43,z],[q,y-.128,z],.143,.127,8);
   }else{
    mooring(d,q+.16,y,z,rich&&!main,j%3===0||main);
    if(!main&&j<bays){
     d.plank('wet',coal,[q,.035,z],[q,y-.326,z+L/bays*.86],.123,.142,.01);
    }
   }
  }
 }
 for(let i=0;i<N;i++){
  const z=start+L*(i+.5)/N,top=y+r(-.006,.008),w=L/N-r(.009,.017);
  const cut=main?2:1;
  for(let k=0;k<cut;k++){
   const f=lerp(shore,outer,k/cut)+r(.004,.012),b=lerp(shore,outer,(k+1)/cut)+r(-.032,.006);
   d.box('wet',paint(r.pick(timbres),r(.838,1.072)),(f+b)*.5,top-.055,z,b-f,.11,w,rich?.009:0);
   if(!main&&rich&&i%2===0){
    let rx=b-r(.105,.173);
    for(let q of [-1,1])d.tube('metal',iron,[rx,top-.009,z+q*.047],[rx,top+.007,z+q*.047],.016,.014,5,true);
   }
  }
 }
 if(!main)for(let q of [start,end])d.box('wet',r.pick(woods),.5*(shore+outer),y-.175,q,W+.101,.172,.087,.009);
}
function timberPier(d){
 landing(d,-92.43,90.682,-74.232,-69.627,1,true,true);
 for(const [a,b,x] of [[-89,-75,-65.85],[-69.7,-50.5,-66.42],[-47.97,-32.986,-65.308],[-26.683,-12.55,-65.629],[-12.5,3.423,-66.083],[8.272,22.584,-65.866],[24.09,47.538,-65.311],[54.958,65.287,-66.071],[70.608,82.816,-65.653]]){
  landing(d,a,b,-69.608,x,1,true,false);
 }
 // Submerged last tread and two side stringers down to the boats.
 for(let z of [-72.6,-29.5,5.79,51.224]){
  for(let j=0;j<6;j++)d.box('wet',d.r.pick(woods),-69.461+j*.333,.764-j*.181,z,.329,.14,2.928,.013);
  for(let q of [-1,1]){
   d.plank('wet',elm,[-69.66,.801,z+q*1.398],[-67.651,-.254,z+q*1.398],.141,.288);
   mooring(d,-67.835,.238,z+q*1.462,true);
  }
 }
}
function waterside(scene,parts,updates){
 const d=new Yard(scene,66304),other=new Yard(scene,887161);
 d.group.name='渡头枕木';other.group.name='东岸石堤';other.group.scale.x=-1;
 retaining(d,true);retaining(other,false);timberPier(d);harbourWear(d);
 d.finish('泊岸');other.finish('青石');d.group.userData.harbourRange=Infinity;other.group.userData.harbourRange=Infinity;
 parts.push(d.group,other.group);
 marketLife(scene,parts,updates);
}

// Independent objects with measured contacts. Colours fade slightly beneath
// the rims; the loose items fill just the exposed part of the produce baskets.
function hamper(d,x,y,z,S=1,kind='citrus'){
 const r=d.r,R=.379*S,H=.441*S,body=r.pick([0xbb8546,0x99713d,0xd1a05c,0xb4864c]);
 const hi=kind!=='closed';
 d.turn('bamboo',body,x,y,z,[[.72*R,.01],[.75*R,.044*S],[.938*R,.71*H],[R,H],[.94*R,.969*H],[.72*R,.051*S]],hi?20:12);
 d.ring('elm',teak,x,y+H,z,R,.023*S,hi?20:12,6);
 d.ring('elm',teak,x,y+.056*S,z,.767*R,.016*S,14,4);
 for(let i=0;i<(hi?10:6);i++){
  const a=(i/(hi?10:6))*TAU;
  d.tube('elm',paint(teak,1.365),[x+cos(a)*R*.747,y+.028,z+sin(a)*R*.747],[x+cos(a)*R,y+H,z+sin(a)*R],.012*S,.012*S,4);
 }
 d.tube('bamboo',paint(body,.48),[x,y+.117*S,z],[x,y+.377*S,z],R*.74,R*.933,14,true);
 if(kind==='citrus'||kind==='aubergine'){
  for(let j=0;j<24;j++){
   const purple=kind==='aubergine',a=j*2.4,rad=R*.82*sqrt((j+.17)/24);
   const xx=x+cos(a)*rad,zz=z+sin(a)*rad;
   const yy=y+H+S*(.105*(1-(rad/R)**2)-.048+r(-.009,.023)),t=r(.053,.067)*S;
   d.oval('food',paint(purple?r.pick([0x4b263e,0x543152,0x302034]):r.pick([0xf99725,0xe7b238,0xd36e25,0xd6981c]),r(.74,1.057)),xx,yy,zz,t,t*(purple?1.272:.94),t,15,10);
   if(j<9)d.oval('leaf',0x69733a,xx,yy+t*.916,zz,.017,.012,.023,5,3);
  }
 }else if(kind==='leaf'){
  for(let j=0;j<14;j++){
   const a=TAU*j/14,reach=r(.83,1.42),height=r(.86,1.41),hue=r.pick([0x667b34,0x486c30,0x7f923d,0x4e7524]);
   const stem=[x+R*.49*cos(a),y+.323*S,z+R*.49*sin(a)];
   const p=[x+R*.68*cos(a),y+.44*S,z+R*.68*sin(a)];
   d.tube('food',0xe2d5ab,stem,p,.069*S,.048*S,7);
   function blade(u,v){
     const t=(u-.5)*2.,curve=sin(v*PI),wave=sin(a*4+v*15);
     const radial=(v*reach*.355+.186+.031*t*sin(v*8+a)+.013*wave)*S;
     const twist=.33*sin(v*7+a)*curve*t;
     const tangent=.113*S*t*pow(max(.0000001,curve),.518)*(1+.168*sin(29*v+a)+.094*cos(51*v-a*2.11))+.049*sin(a*7+v*3)*S*curve;
     const yy=(.429+.268*height*sin(2.807*v)-.042*abs(t)+.022*cos(37*v+4*t+a)*t*t+.028*sin(a*6+v*11)*t+.111*twist+.009*cos(20*t+v*5)*curve)*S;
     return [x+cos(a)*radial+sin(a)*tangent,y+yy,z+sin(a)*radial-cos(a)*tangent];
   }
   d.grid('veg',(u,v)=>paint(hue,.527+.239*v+.146*sin(16*u+v*3)+.176*pow(sin(36*v-abs(u-.5)*13),8)+.261*pow(cos((u-.5)*PI),48)),24,43,.29,.56,blade);
   const vein=k=>blade(.5,k)
   d.cord('veg',0xb3c583,24,.0049*S,v=>vein(v*.86),6)
   for(let k=1;k<=5;k++)for(const s of [-1,1]){
     const t=.097+k*.116
     d.cord('veg',0x809348,8,.00181*S,f=>blade(.5+.37*s*f,t+.171*f+.029*sin(4*f)),4)
   }
  }
 }else if(kind==='closed'){
  d.tube('bamboo',paint(body,1.11),[x,y+H-.016,z],[x,y+H+.031,z],R,R*1.023,16,true);
  for(let q of [-1,1])d.cord('elm',fiber,6,.012,u=>[x+.137*S*q,y+H+.038+.034*sin(PI*u),z+R*(1.89*u-.94)],4);
 }
}
function urn(d,x,y,z,h){
 const r=d.r;
 const color=r.pick([0x6e4933,0x9a6144,0x725336,0x526761,0x62624a,0x767859]);
 d.turn('jar',color,x,y,z,[[.197*h,0],[.228*h,.024*h],[.293*h,.38*h],[.302*h,.58*h],[.26*h,.75*h],[.141*h,.852*h],[.117*h,.931*h],[.161*h,.972*h],[.162*h,h],[.103*h,.992*h],[.094*h,.933*h],[.093*h,.774*h]],32,1,.013);
 d.ring("jar",paint(color,.795),x,y+h*.654,z,h*.284,h*.009,31,6);
 if(r()<.67){
   d.turn('hemp',r.pick([red,0x6b4341,0xb09163]),x,y+.954*h,z,[[.206*h,-.038*h],[.147*h,.061*h],[.001,.07*h]],14,1,.088);
   d.ring('hemp',fiber,x,y+.97*h,z,.162*h,.016,14);
 }
}
function casework(d,x,y,z,s=1){
 const tint=d.r.pick([0xa17c55,0x8b5d3d,0x966444,0xb18b5d]);
 d.box('elm',paint(tint,.66),x,y+.343*s,z,.747*s,.684*s,1.046*s);
 for(let q of [-1,1]){
  for(let i=0;i<4;i++){
   d.box('pale',paint(tint,d.r(.8,1.086)),x+q*.381*s,y+(.095+.165*i)*s,z,.046*s,.155*s,1.033*s);
   d.box('pale',paint(tint,d.r(.8,1.086)),x,y+(.095+.165*i)*s,z+q*.529*s,.794*s,.156*s,.043*s);
  }
  for(let p of [-1,1]){
   d.box('elm',teak,x+q*.408*s,y+.35*s,z+p*.437*s,.059*s,.708*s,.087*s,.004);
   d.box('elm',teak,x+q*.301*s,y+.342*s,z+p*.562*s,.083*s,.693*s,.049*s);
   for(let b of [.07,.614])d.tube('metal',iron,[x+q*.429*s,y+b*s,z+p*.438*s],[x+q*.441*s,y+b*s,z+p*.438*s],.016,.016,5,true);
  }
 }
 for(let i=0;i<5;i++)d.box('pale',paint(tint,d.r(.87,1.12)),x+(.153*i-.306)*s,y+.695*s,z,.148*s,.041*s,1.052*s);
 for(let q of [-1,1])d.box('metal',iron,x,y+.715*s,z+q*.387*s,.813*s,.019*s,.038*s);
}
function bale(d,x,y,z,s=1){grainSack(d,x,y,z,s)}
function stallTable(d,x,y,z,len,w,h){
 const front=x+w*.5;
 for(let p of [-1,1])for(let q of [-1,1]){
  const xx=x+p*(w*.5-.081),zz=z+q*(len*.5-.131);
  d.box('elm',coal,xx,y+h*.5,zz,.116,h,.121,.01);
  d.plank('elm',elm,[xx,y+.325,zz],[xx,y+h-.115,zz-q*.398],.076,.084);
 }
 for(let i=0;i<5;i++)d.box('wet',d.r.pick(woods),front-w*(i+.5)/5,y+h-.038,z,w/5-.007,.076,len,.007);
 for(let q of [-1,1])d.box('elm',teak,x+q*(w*.5-.079),y+h-.153,z,.122,.159,len-.171);
}
function barrow(d,x,y,z,rot){
 placed(d,x,y,z,rot,1,()=>{
  d.box('elm',elm,0,.669,0,1.044,.129,1.786,.012);
  d.tube('elm',coal,[-.847,.481,0],[.844,.481,0],.093,.097,10,true);
  for(const q of [-1,1]){
    // The wheel rim, tyre, spokes and projecting hub share a common axle.
    for(const k of [0,1]){
     const R=.452+.027*k;
     d.cord(k?'metal':'elm',k?iron:teak,24,k?.019:.046,u=>[q*.656,.481+R*cos(TAU*u),R*sin(TAU*u)],7);
    }
    for(let j=0;j<10;j++)d.tube('elm',teak,[q*.656,.481,0],[q*.656,.481+.447*cos(TAU*j/10),.447*sin(TAU*j/10)],.029,.024,6);
    d.plank('elm',teak,[q*.371,.695,-.879],[q*.51,.537,2.04],.081,.073,.01);
    d.box('elm',teak,q*.338,.329,.732,.068,.658,.086,.006);
  }
  casework(d,-.043,.735,-.281,.979);bale(d,.166,.735,.513,.718);
 });
}
function steamer(d,x,y,z,n,s=1){
 const r=d.r,R=.338*s;
 d.tube('metal',iron,[x,y,z],[x,y+.076*s,z],R*1.031,R*1.11,18,true);
 for(let j=0;j<n;j++){
  const b=y+(.078+j*.182)*s;
  d.tube('pale',paint(0xc59761,r(.857,1.049)),[x,b,z],[x,b+.184*s,z],R,R+.004,20,true);
  d.ring('elm',elm,x,b+.014*s,z,R,.018*s,20,5);
  d.ring('elm',teak,x,b+.157*s,z,R,.013*s,20,5);
  for(let q of [-1,1]){
   d.box('elm',teak,x+q*(R+.006),b+.088*s,z,.041,.105,.095);
   d.box('pale',fiber,x+q*(R+.042),b+.096*s,z,.084,.048,.212,.009);
  }
 }
 const top=y+(.082+n*.182)*s;
 if(n>1){
  d.tube('bamboo',fiber,[x,top-.01,z],[x,top+.052*s,z],R*1.022,R*.977,19,true);
  d.cord('elm',teak,9,.019,u=>[x+.091*s*cos(PI*u),top+.048+.056*sin(PI*u),z],6);
 }else for(let j=0;j<10;j++){
  const a=j*TAU/9,rr=j===9?0:R*.647;
  d.oval('food',0xf5ddb5,x+cos(a)*rr,top+.069*s,z+sin(a)*rr,.061*s,.062*s,.062*s,8,5);
 }
}
// A bamboo-framed carp lantern. Hand cut scales follow an asymmetric
// sectional loft. The cord belongs to the lamp pole, the tails are soft cloth.
function carpLantern(d,x,y,z,a,size,variant){
 const first=variant===0?new Map([...d.meshes].map(([type,m])=>[type,m.p.length/3])):null
 const worm=0x89542d,red=variant===1?0x854c2c:0x963423,ink=0x3a3427
 const pale=0xd8b479
 placed(d,x,y,z,a,size,()=>{
   const point=(v,u,f=1)=>{
    const b=u*TAU,s=sin(PI*v)**.728
    const h=(.059+s*(.366-.27*v)+.015*cos(7.5*v))*(.976+.024*cos(b*13+v*.2))*f
    return [.602-1.19*v,.063-.143*v+.251*v**4+cos(b)*h,.038*sin(v*PI)+sin(b)*h*.679]
   }
   const shell=(u,v)=>{
     const cap=cos(u*TAU)
     const w=(v>.211&&v<.804)?0xc48150:v<.129?0xd3995c:0xac4a2c
     return paint(cap>.802?red:w,.837+.163*sin(v*PI)+.029*cos(u*TAU*12.))
   }
   d.grid('kozo',shell,53,51,1.597,1.3,(u,v)=>point(v,u))
   for(let n of [0,.049,.195,.212,.447,.671,.796,.974,1]){
     d.cord(n===0?'metal':'bamboo',n==0?0xd7a153:n===.212||n===.796?red:worm,39,n<.2?.0095:.0055,t=>point(n,t,1.003),6)
   }
   for(let q of [-1,1]){
     // Painted overlapping scales, individually modelled along the cane hoop.
     for(let i=0;i<7;i++)for(let k=0;k<6;k++){
       // The leaf outline is a nested arc; each lap lies on top of
       // the crown of the next one, as in a pasted paper lantern.
       const t=.207+.077*i+.035*(k%2),m=.048+.066*k
       const tone=paint((i+k)%3?pale:0xd29360,.938+.102*sin(11*i+k*3+q))
       const at=(u,v)=>{
         const c=sin(PI*u)
         return point(t+(.054+.059*c)*v-.008*c,q*(m+.066*u),1.012+.036*v+.008*c)
       }
       d.grid('kozo',(u,v)=>paint(v>.847?red:tone,.56+.434*sin(PI*v*.83)+.102*sin(PI*u)),13,9,.11,.094,at)
       d.cord('hemp',0x884a29,12,.0021,l=>at(l,.92),4)
     }
     const eye=point(.122,q*.212)
     for(let [r,c,offset] of [[.067,0x924223,.004],[.048,0xc59967,.017],[.032,ink,.028]]){
       d.oval('bamboo',c,eye[0],eye[1],eye[2]+offset*q,r,r,.024,18,9)
     }
     d.oval('kozo',pale,eye[0]+.011,eye[1]+.012,eye[2]+.051*q,.007,.007,.004)
     d.cord('bamboo',red,21,.005,u=>[.552+.293*u,.064-.143*u+.044*sin(7*u),q*(.072+.188*sin(u*2.9))],6)
     const fluke=(u,v)=>{
       const b=q*(.018+v**.866*(.174+.285*u)+.016*cos(u*13+v))
       return [-.563-v*(.378+.163*u)+.048*sin(5*u)*v,.166+b+.117*v,.023*v+.136*q*sin(v*3)+.019*cos(u*19)*v]
     }
     d.grid('kozo',(u,v)=>paint(v>.36&&v<.52?0xfecc81:red,.7+.341*sin(PI*u)),21,16,.46,.519,fluke)
     for(let i=0;i<6;i++)d.cord('bamboo',0xdc9455,12,.0044,t=>fluke(i/5,t),5)
     d.grid('kozo',red,11,11,.235,.216,(u,v)=>plus(point(.242+.105*u,q*.303),[-.293,.055-u*.21,.196*q],v))
   }
   for(let i=0;i<6;i++){
     const l=i*.074+.226
     const fin=(u,v)=>{
       const p=point(l+.074*u,.0);p[0]-=.143*v
       p[1]+=(.036+.14*u**1.647)*v*(1-.081*i);p[2]+=.014*v*cos(10*u)
       return p
     }
     d.grid('kozo',red,12,7,.126,.214,fin)
     d.cord('bamboo',worm,8,.006,u=>fin(1,u),5)
   }
   const head=[-.011,.678,.012]
   for(let n of [.18,.716])d.sag('hemp',0x936f49,head,point(n,.0),.008,.008)
   d.ring('metal',0xa4844e,...head,.044,.009)
   for(let i=0;i<3;i++){
    const at=point(.268+.19*i,.497),h=.293+.148*i
    d.grid('sail',i!==1?0xbd4320:0xf1b55f,4,16,.048,h,(u,v)=>[at[0]-.1*v+.043*sin(8*v+i),at[1]-h*v,at[2]+.051*u+.031*v*sin(5*v),.052*v*v])
   }
 })
 if(first) for(const [key,m] of d.meshes){const head=first.get(key)||0;if(m.p.length/3>head)m.fishSpan=[head,m.p.length/3]}
}
function lanternStand(d,x,z,top,kind){
 const beforeMount=kind?null:new Map([...d.meshes].map(([k,m])=>[k,m.p.length/3]))
 artisan(d,x,z,r=>{
   const cap=[x,top,z]
   const piece=v=>[x-.075*(1.-v),1+(top-1)*v,z+.011*(1.-v)]
   for(let n=2;n<=16;n++){
     const h=n/17+.009*sin(n*5),radius=.065-.024*h
     d.tube('bamboo',n%3?0x624d31:0x795b39,piece(h),piece(h+.0041),radius,radius-.001,13,true)
   }
   d.tube('bamboo',0x806439,[x-.075,1,z+.011],cap,.058,.038,13,true)
   d.tube('bamboo',0x795535,[x-.421,top-.031,z],[x+1.748,top+.239,z],.039,.021,12,true)
   d.cord('bamboo',0x8f5427,14,.023,t=>[x+.914*t,top-.69+.805*t+.065*sin(t*PI),z+.025],6)
   for(let v of [1.151,1.212,1.263,top-.019,top+.036,top-.661]){
     const u=(v-1)/(top-1)
     d.tube('hemp',0x7d4627,[x-.075*(1-u),v,z+.011*(1-u)],[x-.075*(1-u),v+.049,z+.011*(1-u)],.062-.02*u,.062-.02*u,12,true)
   }
   const pos=x+1.012,s=kind?.837:1.04,y=top-(kind?.842:.867)
   d.tube('hemp',0x472c1e,[pos,top+.151,z],[pos,y+s*.678,z],.01,.012)
   if(beforeMount)for(const [key,m] of d.meshes){
     const a=beforeMount.get(key)||0;if(m.p.length/3>a)m.bracket=[a,m.p.length/3]
   }
   carpLantern(d,pos,y,z,kind?-.296:.271,s,kind)
 })
}
function canopy(d,x,z,width,len,type,tint){
 const r=d.r,H=r(3.586,4.139),peak=type===1?.66:r(.38,.587),dip=r(.29,.481);
 const close=abs(z-17.436)<.001, panels=close?157:97, stitches=close?273:156;
 const cloth=(u,v)=>{
  const sag=sin(PI*v),fold=sin(11*PI*u+sin(PI*v)*.28);
  const tension=sin(PI*u);
  const lash=.011*sin(47*u+7*v+.72*sin(17*v))+.013*cos(61*v+10*u+z);
  const welt=.008*cos(PI*4*u)**36;
  const stress=(sin(52*u+v*6)*.025+sin(118*u+v*17)*.007)*Math.exp(-3.6*min(v,1-v));
  const slack=(.033*cos(17.46*v+8*u)+.015*sin(37*v+22*u+.78*cos(13*v))+.012*cos(96*v+28*u))*sin(PI*v);
  const hh=H+peak*(1-abs(u*2-1))-sag*dip+.041*fold*(sag+.268)-.06*tension
    +lash*(sag*.44+.87*abs(2*v-1))*tension+welt+stress*(.27+tension)+slack*(.38+.62*abs(2*u-1));
  // Strain fans start at corner knots, with a rippled field along the hem.
  const side=min(u,1-u)*width, end=min(v,1-v)*len;
  const d=hypot(side,end),a=Math.atan2(end,side+.062)
  const diagonal=(.035*sin(a*17.09-.41*d)+.016*cos(a*36.1+1.9*d)+.006*sin(a*61.3+v*7))*min(1,d*2.3)*Math.exp(-.836*d)
  const knots=(sin(113*v+3*sin(33*v))*.008+cos(176*v-12*u)*.004)*(1.-min(1.,side*2.5))
  return [x+width*(u-.5)+.016*cos(v*45+u*7)*sag,hh+diagonal+knots,z+len*(v-.5),.043*sin(PI*u)*sag];
 };
 for(let i=0;i<4;i++){
  const c=paint(tint,r(.884,1.12));
  d.grid('sail',(u,v)=>paint(c,(1-.22*cos(PI*u)**24)*(.817+.179*sin(PI*v)+.051*sin(11*u+z+v*7))),close?47:28,panels,width*.25,len,(u,v)=>cloth((i+u)*.25,v),1.694);
  // The folded selvage moves with the cloth.
  if(i>0)d.grid('sail',paint(c,.742),3,panels,.026,len,(u,v)=>{
    const a=cloth(i*.25+(u-.5)*.026/width,v);a[1]+=.003+.008*sin(PI*u);return a;
  });
 }
 for(let p of [0,1]){
  d.cord('elm',0x795a3d,32,.029,u=>plus(cloth(u,p),Y,-.034),8);
  // Folded indigo binding. Loose warps share the parent wind weight.
  const skirt=(u,v)=>{
    const [a,b,c]=cloth(p,u),sgn=p?1:-1
    const phase=57.7*u+1.36*sin(16.2*u+z)+.43*sin(37*u)+v*.64
    const run=sin(phase)*.027+.014*sin(phase*2.67+z)+.008*sin(phase*4.2-2*v)+.006*cos(349.*u+2*v)
    const L=.129+.016*cos(21*u+z)+.019*sin(phase*.629)+.012*cos(phase*2.31)+.004*sin(188*u)+.005*sin(309*u)
    return [a+sgn*(.018*v+run*sin(v*1.55)),b-v*L,c+.008*v*sin(phase)+.005*v*cos(76*u),.036*v*v]
  }
  d.cord('hemp',paint(tint,.715),panels,.0039,v=>plus(cloth(p,v),Y,-.0039),5);
  d.grid('sail',(u,v)=>paint(tint,.674+.245*sin(PI*u)-.058*cos(23*v+z)),5,panels,.036,len,(u,v)=>{
     const a=cloth(abs(p-u*.036/width),v); a[1]+=.001+.003*sin(PI*u);return a
  })
  d.grid('sail',(u,v)=>paint(tint,(.625+.23*sin(PI*v)+.105*cos(PI*34*u))*(.964-.276*v**11)),stitches,15,len,.151,skirt,1.76);
  if(close||abs(z)<9){
     for(let n=1;n<78;n++){
       const u0=(n+.416*sin(29*n))/79
       if(sin(16*n+z)<-.27)continue
       const L=.007+.016*(.5+.5*sin(n*2.81))
       d.grid('sail',paint(tint,n%2?.854:1.13),2,4,.005,L,(u,v)=>{
         const a=skirt(u0+.00081*u,1.)
         a[1]-=L*v; a[0]+=.004*sin(6*v+n);return a
       })
     }
  }
  for(let q of [0,1]){
   const y=cloth(p,q),foot=[y[0]+r(-.103,.093),1,y[2]+r(-.144,.121)];
   d.tube('elm',teak,foot,plus(y,Y,.149),.057,.043,8,true);
   d.tube('hemp',fiber,plus(y,Y,-.075),plus(y,Y,.056),.054,.054,9);
   d.cord('hemp',0x866445,46,.009,v=>[y[0]+.057*cos(TAU*5*v),y[1]-.079+v*.133,y[2]+.057*sin(TAU*5*v)],5);
   d.cord('hemp',fiber,8,.012,v=>[y[0]+.042+.021*sin(5*v),y[1]-.06-.273*v,y[2]+.017*cos(8*v)],5);
   if(p===1){
    d.sag('hemp',fiber,y,[foot[0]+.611,1.025,foot[2]+(q-.5)*1.089],.014,.061);
    if(q===1||type===1)lantern(d,y[0],y[1]-.046,y[2]-.091,.861,.266,true);
   }
  }
 }
 d.cord('elm',teak,10,.062,v=>plus(cloth(.5,v),Y,-.043),6);
}
function banner(d,x,z,h,base){
 const r=d.r,w=r(.683,.933),len=r(1.684,2.247),tone=r.pick([0x9c4632,0x354e54,0x847043,0x637357]);
 d.tube('elm',elm,[x,base,z],[x,h+.208,z],.077,.036,9,true);
 d.tube('elm',teak,[x-.186,h,z],[x+w+.282,h,z],.052,.039,8,true);
 const cloth=(u,v,offset=0)=>{
  const X=x+.081+u*w+.167*sin(6*v)*v;
  const Y=h-.029-v*(len-.077*sin(12*u+3*v));
  const Z=z+.078*sin(17*u+v*4)*(.3+v)+.58*v*v+offset;
  return [X,Y,Z,.249*v];
 };
 d.grid('sail',tone,18,15,w,len,cloth);
 for(let i of [0,1]){
  d.grid('sail',cream,3,16,.03,len,(u,v)=>cloth((u-.5)*.038+(i?.913:.087),.042+.891*v,.006));
  d.grid('sail',cream,16,2,w,.042,(u,v)=>cloth(.075+u*.85,v*.017+(i?.931:.043),.006));
 }
 // A broken sun-ring woven into the hanging cloth.
 d.grid('sail',0xd7af70,32,3,1.1,.06,(u,v)=>{
  const a=TAU*(u*.895+.043),R=.249+.054*v;
  return cloth(.5+R*cos(a),.346+R*sin(a)*w/len,.01);
 });
 for(let k=0;k<5;k++)d.grid('sail',tone,2,6,.126,.28,(u,v)=>{
  let [a,b,c]=cloth((k+.1+.78*u)/5,1);return[a,b-.246*v,c+.1*v,.249];
 });
}

// Local, advected steam. Rays are integrated in a finite three-dimensional
// column, so parallax and occlusion still work when entering the arcade.
const smokeVert=`
varying vec3 world;
void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
`;
const smokeFrag=`
varying vec3 world;
uniform vec3 mouth;
uniform float steamTime;
uniform float plume;
float hash13(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 f=fract(p),p0=floor(p);f=f*f*(3.-2.*f);vec3 b=vec3(1.,0.,0.);
 return mix(mix(mix(hash13(p0),hash13(p0+b),f.x),mix(hash13(p0+b.yxz),hash13(p0+b+b.yxz),f.x),f.y),
 mix(mix(hash13(p0+b.zyx),hash13(p0+b+b.zyx),f.x),mix(hash13(p0+b.zyx+b.yxz),hash13(p0+1.),f.x),f.y),f.z);
}
void main(){
 vec3 v=normalize(world-cameraPosition);
 vec3 p=world-mouth;float fog=0.;
 float t=steamTime*.89+mouth.z;
 float dt=.112;
 p+=v*dt*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 for(int i=0;i<25;i++){
   if(p.y>0.&&p.y<2.43){
     float h=p.y;
     float w=.137+h*.172;
     vec2 centre=vec2(.21*h+.088*sin(4.*h-1.44*t),.154*h+.103*sin(3.74*h-1.19*t));
     vec2 off=(p.xz-centre)/w;
     vec3 q=p*2.89-vec3(.293*t,2.17*t,.183*t);
     float a=noise3(q+noise3(q*1.93)*1.38);
     float b=noise3(q*3.48+vec3(a,a,-.25*t));
     float d=exp(-dot(off,off))*(1.-smoothstep(.383,2.3,h))*smoothstep(.0,.104,h);
     fog+=d*max(.0,a+.47*b-.378)*dt*plume;
   }
   p+=v*dt;
 }
 gl_FragColor=vec4(vec3(.688,.679,.625),min(.668,1.-exp(-4.37*fog)));
}
`;
function steam(scene,parts,x,y,z,plume){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{steamTime:breeze,mouth:{value:new T.Vector3(x,y,z)},plume:{value:plume}},
  vertexShader:smokeVert,fragmentShader:smokeFrag});
 const cloud=new T.Mesh(new T.BoxGeometry(2.68,2.527,2.611),m);
 cloud.name='炊烟';cloud.renderOrder=5;cloud.position.set(x+.28,y+1.197,z+.14);cloud.userData.harbourRange=243;
 scene.add(cloud);parts.push(cloud);
}
function kettles(d,scene,parts,x,z,y=1){
 stallTable(d,x,y,z,2.995,1.075,.838);
 steamer(d,x,y+.842,z+.816,3,1.069);
 steamer(d,x+.1,y+.842,z-.106,1,1.078);
 steamer(d,x-.04,y+.842,z-.929,2,.83);
 steam(scene,parts,x,y+1.513,z+.816,1.31);
 steam(scene,parts,x+.1,y+1.117,z-.106,1.164);
 for(let i=0;i<3;i++){
  const t=z-.239+i*.167;
  d.turn('tile',0xbfa984,x+.433,1.842,t,[[.046,0],[.066,.038],[.074,.052],[.034,.048],[.019,.021]],8);
 }
}
function marketLife(scene,parts,updates){
 const d=new Yard(scene,884123),r=d.r;
 d.group.name='早市';
 // South landing — farm produce and a breakfast stall.
 canopy(d,-68.598,41.117,3.153,5.612,0,0xd5bb8f);
 kettles(d,scene,parts,-67.16,40.731);
 porter(d,-67.939,1,40.809,-1.555,'stand',.949);
 hamper(d,-66.022,1,44.163,1.317,'leaf');
 hamper(d,-66.106,1,42.95,1.111,'citrus');
 casework(d,-67.163,1,44.716,1.016);
 hamper(d,-67.159,1.746,44.811,.947,'closed');
 barrow(d,-68.959,1,45.698,1.111);
 banner(d,-67.421,46.501,5.828,1);
 urn(d,-66.161,1,45.722,.897);urn(d,-66.41,1,46.229,.608);
 // A porter braces a bale, his companion lifting from the opposite end.
 stallTable(d,-66.716,1,35.848,1.157,.927,.471);
 bale(d,-66.724,1.477,35.855,1.025);
 porter(d,-66.716,1,36.704,.036,'load',1.039);
 porter(d,-66.726,1,35.023,3.091,'load',1.033);
 casework(d,-68.874,1,36.937,1.233);bale(d,-68.798,1.891,36.93,.996);
 casework(d,-68.858,1,35.545,.852);bale(d,-68.86,1.627,35.51,.83);
 banner(d,-69.09,33.726,5.977,1);
 for(let j=0;j<6;j++)urn(d,-67.768+(j%2)*.707+.105*sin(1.1*j),1,30.732+floor(j/2)*.747+.137*cos(j*1.61),r(.616,1.076));
 for(let j=0;j<6;j++)d.ring('hemp',fiber,-66.38,1.03+.04*j,27.501,.313+.016*j,.025,21,5);
 for(let j=0;j<3;j++)casework(d,-69.113+j*.965,1,25.173,.965);
 casework(d,-68.916,1.708,25.123,.826);
 // Sacks of rice under a faded indigo shade.
 canopy(d,-69.13,17.436,4.616,6.862,1,0x598582);
 lanternStand(d,-67.726,13.827,6.406,0)
 banner(d,-67.548,21.417,5.459,1);

 stallTable(d,-68.053,1,14.987,1.717,1.126,.737);
 for(let j=0;j<3;j++)urn(d,-68.079,1.747,14.466+j*.484,r(.498,.776));
 porter(d,-68.523,1,16.212,-.688,'stand',.987);
 // Woven sling, its mouth pulled against the shoulder line.
 placed(d,-68.523,1,16.212,-.688,.987,()=>{
   d.turn('bamboo',0x80623d,0,.72,.197,[[.128,0],[.164,.051],[.199,.266],[.222,.404],[.209,.438],[.189,.416],[.128,.206]],26,.685,.035)
   for(let s of [-1,1]){
     d.cord('hemp',0x665441,26,.019,t=>[s*(.157+.018*cos(t*5)),.911+.434*sin(t*PI),.344-.574*t-.056*sin(t*PI)],7)
   }
   for(let j=0;j<3;j++)d.cord('bamboo',0x60402a,21,.009,t=>[.217*cos(TAU*t),1.113+j*.019,.197+.148*sin(TAU*t)],6)
 })
 hamper(d,-66.625,1,13.345,.951,'closed');
 hamper(d,-67.631,1,13.164,1.132,'closed');
 urn(d,-66.691,1,11.582,.883);
 // Central quay — a handcart, glazed jars, winter greens, warm dumplings.
 barrow(d,-68.66,1,.762,.197);
 canopy(d,-69.335,-5.217,4.384,6.831,0,0xe7c997);
 banner(d,-67.717,-1.267,5.844,1);
 stallTable(d,-67.539,1,-4.559,3.176,1.026,.66);
 for(let i=0;i<3;i++)hamper(d,-67.567,1.666,-5.608+1.036*i,.936,['citrus','leaf','aubergine'][i]);
 hamper(d,-66.672,1,-3.163,1.071,'leaf');
 urn(d,-66.824,1,-4.361,.949);urn(d,-66.938,1,-5.162,.693);
 porter(d,-68.717,1,-4.696,-1.356,'load',.966);
 kettles(d,scene,parts,-67.828,-9.702);
 casework(d,-69.074,1,-10.71,.94);
 bale(d,-69.105,1.691,-10.72,.788);
 canopy(d,-68.656,-17.818,3.855,5.481,1,0x984d36);
 lanternStand(d,-67.397,-20.735,5.816,1)
 banner(d,-67.426,-14.532,5.263,1);
 for(let j=0;j<3;j++){
  casework(d,-67.836,1,-16.417-j*1.336,1.087);
  urn(d,-67.852,1.787,-16.426-j*1.337,.865);
 }
 hamper(d,-67.233,1,-20.617,1.147,'closed');
 porter(d,-67.997,1,-22.289,-.884,'stand',.952);
 for(let j=0;j<3;j++)placed(d,-68.128+j*.851,1,-24.929+.406*sin(j*2.1),j*.83,r(.921,1.036),()=>bale(d,0,0,0));
 // Northern tea sheds thin out before the stone bridge.
 canopy(d,-68.963,-39.732,4.159,6.966,0,0xc3ad85);
 banner(d,-67.931,-35.709,5.921,1);
 kettles(d,scene,parts,-67.392,-40.718);
 porter(d,-68.227,1,-40.725,-1.577,'stand',1.037);
 for(let j=0;j<4;j++)urn(d,-66.559,1,-37.498-j*.666,r(.718,.959));
 barrow(d,-67.878,1,-45.083,-.933);
 hamper(d,-66.208,1,-43.989,1.049,'leaf');
 hamper(d,-66.586,1,-46.476,.904,'citrus');
 canopy(d,-69.129,-56.865,3.956,5.963,1,0xb38558);
 for(let j=0;j<4;j++)casework(d,-67.764,1,-55.089-j*1.327,r(.912,1.135));
 banner(d,-68.462,-61.227,5.257,1);
 for(let j=0;j<3;j++)bale(d,-69.313+j*1.036,1,-64.016,1.04);
 canopy(d,-68.835,-81.994,3.686,5.015,1,0x627474);
 banner(d,-67.348,-77.96,6.056,1);
 // Strings of lamps hang between individual posts, leaving the footway open.
 for(let [za,zb,x] of [[46.63,33.24,-70.566],[27.659,15.371,-71.716],[1.516,-13.285,-70.928],[-27.787,-47.763,-71.578],[-51.09,-66.393,-71.419]]){
  const h=r(5.338,6.253),depth=r(.428,.958);
  const a=[x,h,za],b=[x+.59,h-.147,zb];
  for(let p of [a,b])d.tube('elm',teak,[p[0],1,p[2]],plus(p,Y,.141),.089,.051,8,true);
  d.sag('hemp',fiber,a,b,.016,depth,18);
  const n=floor((za-zb)/3.554);
  for(let j=0;j<n;j++){
   const u=(j+.5)/n,p=plus(mix(a,b,u),Y,-4*depth*u*(1-u));
   lantern(d,...p,r(.778,1.193),r(.179,.411),true);
  }
 }
 d.finish('摊棚、早茶与鲜果');d.group.userData.harbourRange=441;parts.push(d.group);
 trees(scene,parts);loadMarket(scene,parts);
}

function bough(d,p1,p2,p3,p4,r1,r2,col,steps=6,radial=7){
 const fn=t=>mix(mix(mix(p1,p2,t),mix(p2,p3,t),t),mix(mix(p2,p3,t),mix(p3,p4,t),t),t);
 const pts=[],U=[],W=[];
 for(let i=0;i<=steps;i++){
  const t=i/steps,p=fn(t),v=unit(sub(fn(t+.002),fn(t-.002))),u=unit(cross(i?W[i-1]:abs(v[1])>.97?Z:Y,v));
  pts.push(p);U.push(u);W.push(cross(v,u));
 }
 d.grid('elm',col,radial,steps,TAU*r1,hypot(...sub(p4,p1)),(u,v)=>{
   const i=Math.round(v*steps),a=TAU*u,s=lerp(r1,r2,v)*(.98+.105*sin(a*4+v*6)+.049*cos(7*a-v));
   return plus(plus(pts[i],U[i],s*cos(a)),W[i],s*sin(a));
 });
 return fn;
}
function lamina(d,start,end,width,col,roll,simple){
 let a=unit(sub(end,start)),side=unit(cross(a,abs(a[1])>.92?Z:Y)),N=cross(a,side);
 side=plus(plus([0,0,0],side,cos(roll)),N,sin(roll));
 const p=cross(a,side);
 d.grid('leaf',col,simple?1:2,2,width,.21,(u,v)=>{
  const r=v===.5?1:.086;
  return plus(plus(mix(start,end,v),side,(u-.5)*width*r),p,r*width*(.294-.36*abs(u-.5)));
 });
}
function quayTree(d,x,z,H,willow,rich){
 const r=d.r,root=[x,2.284,z],S=H/10,core=0x473a28,stem=0x5c452d;
 const tilt=r(-.8,.8),crown=[x+2.609*S,2.31+H*.68,z+tilt];
 const trunk=bough(d,root,[x+.828,4.877,z+.553],[x+.465,6.362,z-.427],crown,.489*S,.229*S,core,11,12);
 for(let i=0;i<8;i++){
   const a=TAU*i/8,rad=r(.618,1.138);
   bough(d,[x+rad*cos(a),2.39,z+rad*sin(a)],[x+rad*.46*cos(a),2.49,z+rad*.516*sin(a)],plus(root,Y,.237),trunk(.185),.068,.183,core,5,7);
 }
 const colors=willow?[0x879438,0x4c6b2e,0x7e8d38,0x788438,0x939c3e]:[0x526127,0x778032,0x606b2b,0x687a2c,0x778133,0x909035];
 const n=rich&&willow?7:rich?5:4;
 for(let i=0;i<n;i++){
  const a=lerp(-1.427,1.424,i/(n-1))+r(-.23,.23),p=i===n-1?trunk(1):trunk(r(.428,.931));
  const v=[cos(a),0,sin(a)],side=[-sin(a),0,cos(a)],l=r(2.31,4.249)*S;
  const high=p[1]+r(1.938,3.135)*S;
  const tip=plus([p[0],high,p[2]],v,l);
  const limb=bough(d,p,plus(plus(p,v,.84),Y,1.438),plus(plus(tip,v,-1.427),Y,.264),tip,r(.171,.22)*S,.043*S,core,15,10);
  for(let j=0;j<(rich?4:3);j++){
   const q=limb(.299+.701*j/(rich?3:2)),sgn=j%2===0?-1:1;
   const end=plus(plus(plus(q,v,r(1.106,2.098)*S),side,sgn*r(.961,1.889)*S),Y,r(.569,1.983)*S);
   const arm=bough(d,q,plus(q,Y,.846),plus(plus(end,v,-.826),Y,r(-.556,.588)),end,.061*S,.015*S,stem,11,7);
   for(let k=0;k<(rich?4:3);k++){
    const f=arm(k===0?1:r(.37,.88)),alpha=a+r(-1.836,1.835),s=[cos(alpha),0,sin(alpha)];
    const last=plus(plus(f,s,r(.797,1.404)*S),Y,r(-.53,.883));
    const twig=bough(d,f,plus(plus(f,Y,.368),s,.45),plus(last,Y,.29),last,.022*S,.004,stem,9,5);
    const tint=r.pick(colors);
    if(willow){
     // Old waterside willows carry clusters of threadlike, curving whips.
     const count=rich?8:4;
     for(let h=0;h<count;h++){
      const from=twig(.978-.76*h/count),L=r(1.03,rich?4.08:3.24)*S;
      const rndAngle=r(-1.34,1.34)+alpha,spur=[cos(rndAngle),0,sin(rndAngle)];
      const droop=plus(plus(plus(from,Y,-L),spur,r(.485,1.36)),side,r(-.39,.29));
      const shoot=bough(d,from,plus(plus(from,spur,.62),Y,.11),plus(plus(droop,Y,L*.37),spur,.22),droop,.013,.0014,stem,rich?16:9,4);
      const num=floor(L*10.7)+4;
      for(let m=1;m<=num;m++){
       const v=(m-r(.04,.67))/num,pt=shoot(v);
       const phi=m*2.417+r(-.49,.49)+a;
       const v2=[sin(phi),-r(1.25,1.96),cos(phi)];
       const len=r(.065,.135)*(1-.38*v+.3*sin(v*PI));
       lamina(d,pt,plus(pt,v2,len),r(.02,.046),paint(tint,r(.37,1.26)),r(-1.11,1.11),!rich||m%3!==0);
       if(m%4===2){
        const d2=plus(pt,[cos(phi),-.91,-sin(phi)],len*.75);
        lamina(d,pt,d2,r(.025,.053),paint(tint,r(.65,1.48)),phi,true);
       }
      }
     }
    }else{
     const n=rich?3:2;
     for(let b=0;b<n;b++){
      const from=twig(1-.276*b),alpha2=alpha+(b-1)*1.138;
      const spray=[cos(alpha2),r(-.624,.813),sin(alpha2)],crossway=[-sin(alpha2),0,cos(alpha2)];
      const dest=plus(from,spray,r(.427,.867));
      d.tube('elm',stem,from,dest,.013,.004,4);
      for(let j=0;j<(rich?15:11);j++){
       const q=j%2?-1:1,s0=mix(from,dest,r(.047,1));
       const end=plus(plus(plus(s0,spray,r(.064,.277)),crossway,r(.084,.353)*q),Y,r(-.211,.142));
       lamina(d,s0,end,r(.112,.198),paint(tint,r(.594,1.31)),r(-1.18,1.18),!rich||j%3===1);
      }
     }
    }
   }
  }
 }
}
function trees(scene,parts){
 const d=new Yard(scene,1463),r=d.r;
 d.group.name='渡柳与落叶';
 quayTree(d,-74.631,39.38,9.64,false,true);
 quayTree(d,-74.682,4.217,10.31,true,true);
 quayTree(d,-74.717,-28.786,8.341,false,true);
 quayTree(d,-74.652,-62.281,9.612,true,false);
 // Narrow trails of weed below the drip edges and loose leaves on the boards.
 for(let k=0;k<76;k++){
  let [x,z]=r.pick([[-65.311,r(24.2,47.3)],[-65.866,r(8.36,22.44)],[-65.308,r(-47.82,-33.22)],[-65.629,r(-26.42,-12.98)],[-66.083,r(-12.42,3.35)]]);
  for(let h=0;h<4;h++){
   const zz=z+r(-.112,.165),l=r(.057,.301),c=r.pick([0x73712c,0x526528,0x464b22,0x615e24]);
   d.grid('leaf',c,1,4,.051,l,(u,v)=>[x+.01+.019*sin(3*v),.922-l*v,zz+.042*u*(1-v)+.022*sin(v*6)]);
  }
 }
 for(let i=0;i<303;i++){
  const z=r(-46,47),x=r(-73.878,-69.951),a=r(-PI,PI);
  if(stepsAt.some(s=>abs(s-z)<1.989))continue;
  const p=[x,1.018,z],L=r(.096,.221);
  lamina(d,p,plus(p,[cos(a),.011,sin(a)],L),L*.476,r.pick([0xa77825,0x746122,0x989232,0xb39552,0x65512b]),r(-.241,.284),false);
 }
 d.finish('河埠老树');d.group.userData.harbourRange=493;parts.push(d.group);
}
function agePier(rig,anchors){
 const r=random(670113)
 // Split end grain, tide-height iron stains, wet weed and frayed rope filaments.
 for(const {x,y,z,R} of anchors){
   if(x< -67.46||z< -63||z>51)continue
   for(let k=0;k<7;k++){
      const a=r()*TAU,l=r(.45,.927)*R
      rig.cord('elm',r.pick([0x3b281b,0x403125,0x69553d]),6,r(.002,.004),u=>[x+l*u*cos(a+.041*sin(u*12)),y+.0015,z+l*u*sin(a+.046*cos(u*4))],3)
   }
   for(let j=0;j<22;j++){
     const a=r(-1.24,1.38),z0=r(.06,.433),w=r(.006,.031),t=r(.049,.225)
     const hue=r.pick([0x5b642f,0x6c672d,0x404727,0x363b2a,0x474f2c])
     rig.grid('leaf',hue,2,5,w,t,(u,v)=>{
        const l=R*(.94+.093*v)+.017*sin(7*v+42*a)
        const angle=a+.28*v*v+.207*(u-.5)
        return [x+cos(angle)*l,z0-t*v+.008*sin(12*v),z+sin(angle)*l]
     })
   }
   for(let j=0;j<6;j++){
      const a=r(0,TAU),l=r(.036,.081),h=y-r(.079,.206)
      rig.cord('hemp',0xaa8e67,7,r(.0018,.0039),t=>[x+(R+.024+l*t*.58)*cos(a+t*.15),h+l*sin(PI*t*.764)-t*.061,z+(R+.026+l*t*.612)*sin(a+t*.15)],3)
   }
 }
 const leafCol=[0x92722b,0x696131,0x514323,0x714a24,0xb18c43,0x81833f,0x3e4e31]
 for(const [start,finish,end] of [[8.27,22.58,-65.866],[24.09,47.53,-65.31],[-12.5,3.42,-66.08],[-26.68,-12.55,-65.62],[-47.97,-32.98,-65.31]]){
   for(let i=0;i<32;i++){
     const x=end-r(.052,2.638),z=r(start+.1,finish-.1),L=r(.057,.152),w=r(.015,.046),a=r()*TAU
     if(r()<.51)rig.grid('leaf',r.pick(leafCol),3,6,w,L,(u,v)=>{
       const d=(v-.5)*L,h=sin(v*PI)*w*(u-.5)
       return [x+d*cos(a)-h*sin(a),1.008+.015*sin(v*4+a)+.011*abs(u-.5),z+d*sin(a)+h*cos(a)]
     })
     else rig.cord('hemp',r.pick([0x775637,0x907952]),5,.0031,t=>[x+t*L*cos(a),1.007+.0017*cos(8*t),z+t*L*sin(a)+.012*sin(3*t)],3)
   }
 }
}
function harbourWear(d){
 const rig=new Yard(d.group,837162);
 const r=rig.r,anchors=d.stakes;
 agePier(rig,anchors);
 function coil(x,z,R,n){
  const f=u=>[x+(R+.023*u*n)*cos(TAU*u*n),1.028+.007*u*sin(17*u),z+(R+.022*u*n)*sin(TAU*u*n)];
  rig.cord('hemp',0xc09353,n*17,.016,f,5);
  rig.sag('hemp',fiber,f(1),[x+.355,1.046,z-.264],.017,.003);
 }
 for(let j=0;j<anchors.length;j++){
  const {x,y,z,R}=anchors[j],near=anchors[j+1];
  if(x< -67.501||z< -79||z>56)continue;
  // Coastal deposits: water-darkened wood, weed fringe and pale crust.
  rig.grid('wet',(u,v)=>paint(0x726730,.54+.37*v+.064*sin(u*39)),17,3,TAU*R,.48,(u,v)=>{
   const rr=R*(1.031-.027*v)+.027*sin(u*7);
   return[x+cos(TAU*u)*rr,-.089+(.315+.076*sin(TAU*u*4.0)+.067*cos(TAU*u*7.))*v,z+sin(TAU*u)*rr];
  });
  for(let p=0;p<7;p++){
   const a=r(-.76,1.45),rr=r(.013,.029);
   rig.oval('slate',r.pick([0x8f8a61,0xa09570,0x67704c]),x+cos(a)*R,r(.058,.323),z+sin(a)*R,rr*.69,rr*.84,rr,5,3);
  }
  if(near&&abs(near.x-x)<.28&&near.z-z<5.41&&near.z>z&&r()<.67){
   const gap=near.z-z,l=r(.157,.38);
   for(let k=0;k<(j%2?1:2);k++){
    const a=[x-R-.009,y-.153-.039*k,z],b=[near.x-near.R-.008,near.y-.177-.042*k,near.z];
    rig.cord('hemp',paint(fiber,r(.651,.92)),21,.022+k*.003,u=>{
     const pt=mix(a,b,u),arc=4*u*(1-u);
     pt[0]-=(l*.916+.226*k)*arc;pt[1]=max(1.033,pt[1]-(l+.087*k)*arc);
     return pt;
    },6);
   }
  }
  if(r()<.389){
   rig.cord('hemp',fiber,23,.021,u=>[x+.18+.12*sin(PI*u),y-.125-(y-.31)*sin(PI*u)**.75,z+(.16+.147*sin(PI*u))*cos(PI*u)],6);
   rig.cord('hemp',0x9e7346,21,.017,u=>[x+.136+.12*sin(PI*u),y-.103-(y-.452)*sin(PI*u)**.75,z+(.094+.172*sin(PI*u))*cos(PI*u)],6);
  }
 }
 for(let p of [[-65.969,31.774,.218,5],[-66.53,16.154,.168,4],[-66.834,-6.745,.139,6],[-65.979,-36.109,.207,6]])coil(...p);
 // Low, empty loading boat tucked between two landings. Stern line and
 // bow line both lead back to actual timber posts; no wake at the berth.
 const x=-66.287,z=5.791;
 placed(rig,x,.057,z,-.071,.597,()=>{
  hull(rig,false,true);
  for(const q of [-1,1])rig.plank('wet',teak,[q*.478,.721,-1.732],[q*.412,.776,2.157],.084,.062,.009);
  bale(rig,0,.471,.381,1.371);
 });
 rig.sag('hemp',fiber,[x+.111,.611,z-2.036],[-65.995,1.053,3.312],.019,.081);
 rig.sag('hemp',fiber,[x-.147,.643,z+2.031],[-65.808,1.104,8.391],.019,.103);
 rig.finish('泊舟、麻缆与潮痕');
}
function loadMarket(scene,parts){
 const d=new Yard(scene,166750),r=d.r;d.group.name='装卸';
 // The produce and rice in this bay are at different stages of unloading.
 placed(d,-67.319,1,16.778,.134,1.031,()=>casework(d,0,0,0));
 placed(d,-67.279,1.742,16.768,-.108,.89,()=>bale(d,0,0,0));
 placed(d,-67.041,1,17.816,-.61,.986,()=>bale(d,0,0,0));
 placed(d,-66.931,1,18.868,.448,.938,()=>bale(d,0,0,0));
 placed(d,-66.924,1.374,18.691,.375,1,()=>bale(d,0,0,0,.867));
 porter(d,-67.668,1,18.984,-1.196,'load',1.017);
 hamper(d,-66.536,1,19.991,.935,'leaf');
 hamper(d,-66.951,1,21.842,.846,'citrus');
 // A little loose fruit beside the hamper, two handled ceramic flasks.
 for(let i=0;i<7;i++){
  const h=r(.043,.076);
  d.oval('food',r.pick([0xc77821,0xcf9724]),r(-67.309,-66.179),1.018+h,r(21.025,21.349),h,h,h,8,5);
 }
 for(let i=0;i<2;i++)urn(d,-66.392-i*.366,1,14.55-i*.357,r(.574,.641));
 stallTable(d,-67.543,1,-53.246,1.279,1.043,.588);
 bale(d,-67.543,1.589,-53.237,.974);
 porter(d,-67.565,1,-52.389,.048,'load',1.054);
 for(let i=0;i<4;i++)urn(d,-67.69+r(-.231,.201),1,r(-60.912,-60.54)+.709*i,r(.724,.92));
 // Bent timber hanging bracket at the centre cookshop.
 d.tube('elm',elm,[-68.71,1,-9.2],[-68.71,4.801,-9.2],.068,.044,8,true);
 d.plank('elm',teak,[-68.864,4.522,-9.2],[-67.642,4.58,-9.2],.067,.084);
 d.plank('elm',elm,[-68.708,4.006,-9.2],[-68.154,4.541,-9.2],.042,.064);
 lantern(d,-67.88,4.568,-9.2,1.049,.416,true);
 // A net left to drain, with a weighted, uneven lower selvedge.
 for(let [X,Z,H,W] of [[-65.231,36.376,.604,1.769],[-65.784,10.447,.547,1.849],[-65.232,-39.29,.639,1.787]]){
  const point=(u,v)=>[X+.143*v+.041*cos(8*u+4*v),1.024-H*v*(.74+.236*sin(PI*u))-.098*sin(PI*u),Z+u*W+.12*sin(v*4.5)];
  for(let i=0;i<=16;i++)d.cord('hemp',0x9e8051,6,.006,v=>point(i/16,v),4);
  for(let j=0;j<=6;j++)d.cord('hemp',j%6===0?fiber:0x9e8051,16,j%6===0?.012:.006,u=>point(u,j/6),4);
  for(let k=0;k<=7;k++)d.oval('pale',teak,...point(k/7,0),.029,.034,.051,7,4);
  for(let i of [0,1])d.sag('hemp',teak,point(i,0),[X-.319,1.026,Z+W*i],.014,.009);
 }
 d.finish('稻包与渔具');d.group.userData.harbourRange=380;parts.push(d.group);
}
// Gathered work sleeves and wrapped fingers. Pleats converge at the bent
// elbow, then bunch behind the two rolled edges of the cuff.
// A folded robe is slack below the sash and drawn towards the forward knee.
// Embroidered edging follows the same surface as the linen.
function clothSkirt(d,lean,coat,sash,row){
 const pose=(u,v,o=0)=>{
   const a=TAU*u,lo=(1-v),d=.532+.854*v-.397*lean*v**3
   const drape=lo**4*(.042*sin(a*3+.41)+.025*cos(a*5)+.062*cos(a+.361))
   const running=sin(6*a-1.8*v+sin(3*a+3.148*v))*.74+sin(11*a+.37-3.37*v)*.278
   const creases=sin(44*v+2.43*cos(a+.821))*.008+sin(33*v+3*a+1.34*sin(6*v-a*5))*.008
   const pinched=Math.exp(-((v-.435)**2)/.013)
   const R=.218+.054*lo**2-.035*pinched-.111*v**14+(.018+lo*.024)*running*(1.-.63*pinched)+creases+o
   return [R*cos(a)+v*v*(row?-.027:.009),d+drape,(.767+.24*lo**5)*R*sin(a)-lean*1.123*v**3.67+lo**4*(row?.174:.083)*cos(a)]
 }
 d.grid('hemp',(u,v)=>paint(coat,.887+.174*sin(TAU*6*u-2*v)+.117*cos(46*v+u*9)),61,53,1.61,.924,pose,2.1)
 d.grid('hemp',(u,v)=>paint(sash,.674+.314*sin(v*PI)),61,4,1.72,.031,(u,v)=>pose(u,v*.031,.004),1.35)
 d.grid('hemp',paint(coat,.55),61,2,1.66,.059,(u,v)=>pose(u,v*.012,-.058*v))
 d.cord('hemp',paint(coat,1.45),61,.0031,u=>pose(u,.049,.003),5)
 d.cord('hemp',sash,46,.008,v=>pose(.677+.082*v+.018*v*v,.441*v,.004),6)
}
// Individual curved phalanges, around a rope of 14 mm radius. The axes
// are those of the porter; the real lift is placed at the same two knots.
function ropeGrip(d,H,palm,q,tan){
 const fingers=(i,v)=>{
   const l=[.932,1.,.945,.81][i],a=-.33+3.754*v*l
   const off=(i-1.49)*.0226*q*(1.-.102*v), r=.0242+.00287*Math.cos(v*3.07*PI)
   return [H[0]+off,H[1]+r*cos(a)+.004*(1.-v)**3,H[2]-r*sin(a)+.002]
 }
 const hand=(u,v)=>{
    const j=Math.min(3,Math.floor(u*4)),p=fingers(j,0)
    return [H[0]+(u-.5)*.089*q*(1.-v*.172),H[1]+.033+.017*sin(1.28*v)+.004*sin(4*PI*u)**2,
       p[2]+v*.058+.0024*sin(u*14.)]
 }
 d.grid('food',(u,v)=>paint(tan,.743+.135*sin(PI*u*4)**2),27,12,.092,.061,hand)
 for(let i=0;i<4;i++){
   const tone=paint(tan,.714+.047*i)
   d.grid('food',(u,t)=>paint(tone,.776+.123*sin(u*TAU)-.254*cos(t*PI*3)**18),13,26,.063,.096,(u,v)=>{
     const a=TAU*u,p=fingers(i,v),v1=unit(sub(fingers(i,v+.003),fingers(i,v-.003)))
     const D=unit(cross(X,v1)),r=(.0105-.0023*v+.00081*sin(4*PI*v))*(1.-.906*v**14)
     return plus(plus(p,X,r*cos(a)),D,r*sin(a))
   })
   const root=fingers(i,0),knuckle=plus(root,[0,.008,.005])
   d.oval('food',tone,...knuckle,.0113,.0118,.0142,11,7)
   d.cord('food',paint(tan,.694),9,.0048,t=>mix(knuckle,hand((i+.5)/4,.892),t),6)
 }
 const thumb=v=>plus(H,[-q*(.039+.009*sin(PI*v)-.031*v*v),.03-.064*v,.027-.013*v+.009*sin(PI*v)])
 d.cord('food',paint(tan,.704),13,.0137,thumb,10)
 d.oval('food',paint(tan,.685),...thumb(1),.012,.013,.014,13,8)
 const B=plus(palm,[0,.003,.026])
 for(let k=0;k<2;k++){
   const thread=(t,w)=>plus(B,[q*.042*cos(t*TAU),.025*sin(t*TAU)-.007*cos(TAU*t),.009*w+.013*k+.004*sin(t*TAU*3)])
   d.grid('hemp',k?0x695341:0x7d6651,23,4,.204,.014,thread)
 }
}
function gathering(d,A,E,H,coat,skin,q,grip,hero){
 const C=mix(E,H,hero?.61:.58),cnt=hero?40:23;
 const curve=new T.CatmullRomCurve3([A,mix(A,E,.535),E,mix(E,C,.41),C].map(p=>new T.Vector3(...p)));
 const arm=v=>curve.getPointAt(max(0,min(1,v))).toArray();
 const ax=curve.computeFrenetFrames(cnt,false);
 function rumple(a,t){
  const elbow=Math.exp(-((t-.654)**2)*52.),cap=Math.exp(-((t-.208)**2)*49.)
  const ridge=sin(32*t+q*3.7*sin(a+q)+.64*cos(8*t-a*3.));
  return .55*sin(a*5+q*3.8*t)+.196*cos(3*a-8*t)+.153*sin(a*9+2.4*t)+elbow*.6*ridge+cap*.28*sin(29*t+a)
 }
 function cloth(u,t,extra=0){
   const i=floor(min(cnt,t*cnt)),j=min(i+1,cnt),a=TAU*u;
   const normal=mix(ax.normals[i].toArray(),ax.normals[j].toArray(),cnt*t-i)
   const side=mix(ax.binormals[i].toArray(),ax.binormals[j].toArray(),cnt*t-i)
   const radius=.078+.028*sin(PI*t)+.023*rumple(a,t)+.011*t+.011*cos(3.*t)*sin(3*a+t)+extra
   const base=plus(plus(arm(t),normal,radius*cos(a)),side,radius*sin(a));
   const drape=sin(t*PI)*(.071+.043*sin(a+q)-.017*cos(3*a+2*t));
   base[1]-=drape+.008*t*t;
   return base
 }
 d.grid('hemp',(u,v)=>paint(coat,1.04+.327*rumple(TAU*u,v)+.097*sin(u*119+v*25)+.16*cos(36*v+5*u)),cnt,cnt,.72,.487,cloth,2.11);
 d.grid('hemp',(u,v)=>paint(coat,.528+.372*sin(v*PI)+.116*rumple(u*TAU,.81+.19*v)),cnt,11,.62,.087,(u,v)=>cloth(u,.813+.187*v,.009+.009*sin(v*PI)),1.72)
 for(let j of [.812,.986])d.cord('hemp',paint(coat,j>.9?.471:1.08),cnt,.0028,t=>cloth(t,j,.014),4)
 d.grid('hemp',paint(coat,.387),cnt,1,.568,.057,(u,v)=>mix(cloth(u,1,.011),C,v))
 const D=mix(C,H,.698),axis=unit(sub(H,C)),across=unit(cross(axis,abs(axis[1])>.978?Z:Y)),up=unit(cross(across,axis));
 const tan=hero?0x966954:0x99644c;
 const palm=plus(plus(H,Y,grip?.034:.011),Z,grip?.022:.017)
 d.grid('food',(u,v)=>paint(tan,.746+.134*sin(u*TAU)+.062*sin(8*v+TAU*u)),cnt,18,.293,.184,(u,v)=>{
   const a=u*TAU,pa=mix(C,palm,v),rad=.045-.016*v+.007*sin(1.06*PI*v)+.002*cos(6.74*v);
   return plus(plus(pa,across,rad*cos(a)*(1.+.052*sin(3*a))),up,rad*sin(a)*(.879+.062*v));
 })
 d.oval('food',paint(tan,.746),...palm,.047,.023,.039,23,12)
 for(let i=0;i<3;i++)d.cord('hemp',i===1?0x584633:0x755944,19,.0034,t=>{
    const a=t*TAU,r=.0334+i*.0008;
    return plus(plus(mix(C,palm,.696+.041*i),across,r*cos(a)),up,r*sin(a)*.906)
 },6)
 if(hero){ropeGrip(d,H,palm,q,tan);return}
 // A callused palm closes over each rope, tucked fingertips underneath.
 // Creases are cut into one continuous surface across the heel of the hand.
 const tone=grip?0x805a45:0x875b4b
 const mt='food';
 const patch=(u,v,add=0)=>{
   const across=(u-.5)*.087*q;
   const finger=Math.min(3,Math.floor(u*4));
   const width=(1.-.156*v*v)*(1.-.173*(1.-v)**2)
   const s=sin(u*4*PI)**2;
   const l=[.927,1.,.953,.817][finger]
   const p=grip?[.041-.042*(1-cos(v*PI*.773)),-.028*sin(v*PI*.821)-.015*v+.019*(1.-v)**3]:
       [.036-.091*v,-.004-.021*sin(v*PI*.861)];
   return [H[0]+across*width,H[1]+p[0]*l+(.0036*s+add)*cos(v*.713*PI),H[2]+p[1]-(.0037*s+add)*sin(v*.804*PI)]
 }
 d.grid(mt,(u,v)=>paint(tone,.49+.24*sin(u*4*PI)**2+.079*sin(v*3*PI)),32,19,.092,.119,patch);
 d.oval('food',paint(tone,.74),H[0],H[1]+.018,H[2]-.006,.041,.021,.028,21,10)
 for(let i=0;i<4;i++){
   const u=(i+.51)/4,base=patch(u,.107)
   d.oval('food',paint(tone,.81),...base,.0111,.0091,.0117,13,7)
   const end=patch(u,.934)
   d.oval('food',paint(tone,.55),...end,.0087,.0096,.0093,11,7)
 }
 d.oval('food',paint(tone,.816),H[0]-.033*q,H[1]+.018,H[2]+.008,.0171,.016,.0234,14,9)
 d.cord('food',paint(tone,.679),12,.0092,t=>plus(H,[-q*(.033+.006*sin(4.4*t)),.021-.025*t,.012-.031*t]),8)
 if(grip){
    // Narrow linen wraps shield the knuckles while leaving the thumb free.
    d.grid('hemp',(u,v)=>paint(0x685342,.711+.166*sin(36*v+2*u)),22,13,.087,.046,(u,v)=>patch(u,.112+.279*v+.017*sin(u*14.),.0046))
 }

}
function grainSack(d,x,y,z,s){
 const phase=sin(x+z*9)*2.5,S=(a,b)=>Math.sign(a)*abs(a)**b;
 const tied=v=>Math.exp(-((abs(v-.5)-.201)**2)*1478)
 function surface(u,v,inflate=0){
  const a=u*TAU,t=v*2-1,pinch=tied(v)
  const end=pow(max(.00012,1-t**6),.158)
  const ripple=.022*sin(8*a+12*t+phase)+.023*cos(4*a-6*t)+.014*cos(a*9+17*t)+.014*sin(18*a+7*t)
  const b=end*(1-.256*pinch+ripple+.0095*sin(75*t+5*a)*cos(19*a-4*t))-.043*pinch*max(0.,sin(a))+inflate
  const xx=.351*S(cos(a),.49)*b*(1.-.164*sin(a))+.014*sin(t*7+phase)
  const yy=.212+.238*S(sin(a),.635)*b+.017*sin(3*t+phase)*t-.036*sin(a)*cos(4*t)**2+.012*cos(10*a+3*t)*sin(PI*v)**2
  return[x+s*xx,y+s*max(.009,yy),z+s*(.439*t+.007*sin(4*a)*end)]
 }
 d.grid('jute',(u,v)=>paint(0x936e4b,(.762+.243*sin(TAU*u)-.459*tied(v))*(.88+.176*cos(v*23+u*TAU*3)+.128*sin(86*u+24*v))),66,82,1.93*s,.886*s,surface,1.44)
 for(let p of [-1,1]){
  const v=.5+p*.201
  for(let f of [-1,1]){
    const along=t=>surface(t,v+.011*f,.043)
    d.cord('hemp',paint(fiber,.811+.057*f),68,.0107*s,along,7)
    for(let j=0;j<2;j++)d.cord('hemp',j?0xa37d4c:0xbfa774,159,.0041*s,t=>{
      const a=TAU*t,b=TAU*(t*31+j*.5)
      return plus(along(t),[.0102*s*cos(a)*sin(b),.0102*s*sin(a)*sin(b),.0102*s*cos(b)],1.)
    },4)
  }
  d.cord('hemp',teak,17,.0082*s,u=>surface(p===1?.008:.503,u,.009),4)
  // The near loader's fingers close round a doubled carrying loop.
  if(abs(s-.867)<.0001){
   const grip=[x-.257*s,y+.509*s,z+p*.177*s];
   const start=surface(.469,v-.031,.037),end=surface(.314,v+.036,.04)
   const points=[start,plus(grip,[.033,-.085,-.066]),plus(grip,[.001,-.006,-.056]),plus(grip,[0,0,.043]),plus(grip,[.012,-.017,.061]),end]
   const spline=new T.CatmullRomCurve3(points.map(k=>new T.Vector3(...k)))
   for(let q of [-1,1])d.cord('hemp',q<0?0x927a56:0xb38b52,46,.0084*s,t=>{
     const a=spline.getPoint(t).toArray();
     a[0]+=.0077*q*cos(4*PI*t);a[1]+=.0077*q*sin(4*PI*t)
     return a
   },7)
  }
  const knot=surface(.25,v,.047)
  d.oval('hemp',fiber,...knot,.028*s,.019*s,.033*s,8,5)
  d.cord('hemp',fiber,7,.008*s,t=>plus(plus(knot,X,p*.097*t),Y,.013*sin(PI*t)-.004*t),4)
 }
}

// Occupied landings. The timber deck is 1.338 m above water; the five steps
// lead to a higher towpath. Each station has an independent seed.
export function createLandings(scene){
 const d=new Yard(scene,14076211)
 d.group.name='渡市 · 货栈与水驿'
 const palette=[0x947350,0x7c432b,0xa66b43,0xbd996a,0xbcaa8d,0x465962,0x6c775b,0x9f5131,0xb18754]
 let count=0,canopies=0,crew=0
 function yardhand(x,y,z,rot,lean,close){
   const r=d.r,H=r(.923,1.041),ink=r.pick([0x816149,0x705e52,0x856b43,0x494e46,0x575862,0x49646b,0x77412a,0xa69370])
   if(close){porter(d,x,y,z,rot,lean?'load':'stand',H);return}
   placed(d,x,y,z,rot,H,()=>{
     for(let s of [-1,1])d.tube('hemp',coal,[s*.139,0,s*.12],[s*.092,.796,s*.061],.081,.102,7,true)
     const q=lean?.281:.086
     d.turn('hemp',ink,0,0,0,[[.279,.481],[.211,.906,0,-.044],[.239,1.243,0,-q],[.111,1.383,0,-q-.05]],8,.813)
     d.oval('food',0x69402e,0,1.455,-q-.071,.144,.176,.153,7,5)
     for(let s of [-1,1]){
        let joint=[s*.264,.949,-.144-q]
        d.tube('hemp',ink,[s*.197,1.247,-q],joint,.116,.103,6,true)
        d.tube('hemp',ink,joint,[s*.144,lean?.716:.886,-.275-q],.1,.088,6,true)
     }
     if(r(0,1)<.73)d.turn('bamboo',0x96714a,0,1.504,-q-.07,[[.377,0],[.327,.083],[.136,.19],[.039,.22]],12)
     else d.oval('hemp',0x28201a,0,1.591,-q-.05,.153,.126,.151,7,5)
   })
 }
 function cover(x,y,z,w,l,h,c){
   const r=d.r,crease=r(.07,.196),lift=r(.43,1.16),seed=r(.9,6.19)
   const roof=(u,v)=>{
      let loose=sin(PI*v)*sin(PI*u)
      return [x+(u-.5)*w,y+h+(1-abs(2*u-1))*lift-.276*sin(PI*v)+crease*loose*sin(u*15.97+seed+1.442*v),z+(v-.5)*l,.081*loose]
   }
   for(let s of [0,1]){
     d.grid('sail',(u,v)=>paint(c,.723+.249*sin(PI*u)*sin(PI*v)+.12*cos(13.23*v+seed)),9,15,w*.5,l,(u,v)=>roof((s+u)*.5,v))
     d.grid('sail',paint(c,.71),44,5,l,.46,(u,v)=>{
        let [X,Y,Z]=roof(s,u)
        return [X+.071*v*cos(43*u+seed),Y-v*(.29+.081*sin(53*u+1.96*seed)),Z,.093*v]
     })
     const peak=roof(.5,s)
     d.tube('elm',teak,roof(0,s),peak,.086,.073,7,true)
     d.tube('elm',teak,roof(1,s),peak,.086,.073,7,true)
     d.cord('hemp',fiber,11,.042,v=>roof(s,v),5)
     for(let v of [0,1]){
        const a=roof(s,v),b=[a[0],y-.023,a[2]]
        d.tube('elm',rail,b,plus(a,Y,.116),.119,.082,9,true)
        d.tube('wet',teak,b,plus(b,Y,.331),.159,.165,7,true)
        d.tube('hemp',fiber,plus(a,Y,-.136),a,.094,.094,8)
        if(s===0&&r(0,1)>.39)lantern(d,a[0],a[1]-.142,a[2]+.235*(1-v*2),.873,.342,false)
     }
   }
   d.cord('elm',elm,9,.069,v=>roof(.5,v),6)
   canopies++
 }
 function add(x,z,s,angle,w,len){
   d.r=random((1734217+z*6011+s*11341)>>>0)
   const r=d.r,h=1.338,wh=z>1150,tight=z< -158&&z>-435
   count++
   placed(d,x,0,z,s===1?angle:angle+PI,1,()=>{
     for(let i=0;i<3;i++)for(let sign of [-1,1]){
       const X=-len*(.172+i*.341),Z=sign*w*.413
       d.tube('wet',coal,[X,-4.86,Z],[X,1.362,Z],.327,.267,9,true)
       d.tube('wet',teak,[X,-.076,Z],[X+len*.227,1.02,Z],.164,.132,6,true)
     }
     for(let u of [-.26,-.74])d.plank('wet',teak,[u*len,.811,-.49*w],[u*len,.811,.49*w],.352,.29,.053)
     let n=Math.ceil(len/1.16)
     for(let j=0;j<n;j++){
         let X=-len*(j+.488)/n+.297
         d.plank('wet',r.pick([0x76604d,0x684a34,0x775b43,0x7c6553]),[X,h-.032,-.491*w],[X,h-.032,.491*w],len/n-.028,.076,.014)
     }
     const mode=r(0,1),lenRoof=len*(wh?.647:r(.318,.578)),wid=w*r(.638,.904),cx=-len*.494,cz=r(-.047,.047)*w
     if(mode<.768||wh)cover(cx,h,cz,lenRoof,wid,r(2.88,4.132),r.pick(palette))
     if(wh||tight||mode<.384){
       const l=r(5.126,10.843),X=-len*.899,Z=.387*w
       d.tube('elm',teak,[X,h,Z],[X,l+h,Z],.132,.076,8,true)
       d.tube('elm',teak,[X+.477,l+h-.329,Z],[X-1.641,l+h-.158,Z],.052,.037,6,true)
       const c=r.pick([0x975133,0x665142,0xac804e,0x6b7372,0xcaac74])
       d.grid('sail',c,7,12,1.728,2.943,(u,v)=>[X-1.542*u,h+l-.263+.091*u-v*2.943,Z+(.419+.148*sin(6.9*v))*sin(5*u+z*.234+1.833*v)*u,.322*v*u])
       d.sag('hemp',fiber,[X,l+h-.491,Z],[X+len*.346,h,-.404*w],.027,.233)
     }
     const goods=Math.floor(r(3,7)),front=r(0,1)<.523?-1:1
     for(let j=0;j<goods;j++){
       const X=cx+lenRoof*(j/(goods-1)-.5)*.759,Z=cz+front*wid*.254
       const high=r(.72,1.947),side=Math.min(lenRoof/Math.max(goods,3)*.643,1.33)
       if(r(0,1)<.543){
          const c=r.pick([0x87684c,0x896441,0xb98752,0x977657])
          d.box('elm',c,X,h+.5*high,Z,side,high,1.063,.044)
          for(let a of [-.28,.27])d.box('wet',coal,X+a*side,h+.5*high,Z,.082,high+.046,1.124)
       }else{
          const radius=Math.min(.506,side*.531)
          d.turn('bamboo',0xaa8355,X,h,Z,[[radius*.81,0],[radius,.156],[radius,high-.133],[radius*.843,high],[.012,high+.03]],10)
          for(let q of [.22,.779])d.ring('wet',coal,X,h+high*q,Z,radius,.047,11,4)
       }
     }
     const nHands=1+(r(0,1)<.63?2:0)
     for(let j=0;j<nHands;j++){
        const X=cx+lenRoof*(j-1)*.253,Z=cz-front*wid*r(.157,.311)
        yardhand(X,h,Z,front>0?PI+.164:-.133,j===1,tight&&j===1)
        crew++
     }
   })
 }
 return {add,finish(){d.finish('水驿 · 栈棚与挑夫');return {wharfs:count,awnings:canopies,crew}}}
}
