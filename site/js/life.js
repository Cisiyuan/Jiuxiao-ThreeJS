import * as T from 'three'
import {mergeGeometries} from '../lib/BufferGeometryUtils.js'
import {rng} from './world.js'
const V=(...a)=>new T.Vector3(...a),{PI,cos,sin,pow}=Math
function detail(){
 let parts=[]
 function put(g,c){
   if(g.index)g=g.toNonIndexed()
   let a=g.attributes.position,n=g.attributes.normal
   g.deleteAttribute('uv')
   const col=new T.Color(c),C=[]
   for(let i=0;i<a.count;i++)C.push(...col.toArray())
   g.setAttribute('color',new T.Float32BufferAttribute(C,3));parts.push(g)
 }
 function egg(p,sz,col,r=0,d=12){
   let a=new T.SphereGeometry(1,d,Math.max(5,Math.floor(.66*d)))
   a.scale(...sz).rotateZ(r).translate(...p);put(a,col)
 }
 function tube(ps,r,c,k=10){
   const path=new T.CatmullRomCurve3(ps.map(p=>V(...p)),false,'catmullrom',.45),steps=ps.length*4
   let g=new T.TubeGeometry(path,steps,1,k,false)
   let a=g.attributes.position
   for(let i=0;i<=steps;i++){
    let s=i/steps,o=path.getPointAt(s),w=typeof r==='number'?r:r(s)
    for(let j=0;j<=k;j++){
     let ii=i*(k+1)+j
     let v=V().fromBufferAttribute(a,ii).sub(o).multiplyScalar(w).add(o);a.setXYZ(ii,v.x,v.y,v.z)
    }
   }
   put(g,c)
 }
 function finish(parent,label){
   const g=mergeGeometries(parts)
   for(let p of parts)p.dispose()
   parts=[]
   let a=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide}));a.name=label;a.castShadow=a.receiveShadow=true;parent.add(a);return a
 }
 return {egg,tube,finish,put}
}
function crane(){
 const o=new T.Group(),b=detail(),ivory=0xeadfc7,jet=0x302c28;
 b.egg([0,0,0],[.44,.105,.115],ivory,.08)
 b.tube([[.17,0,0],[.34,.07,0],[.49,.146,0],[.83,.161,0]],t=>.057-t*.03,jet,7)
 b.egg([.86,.17,0],[.083,.058,.059],ivory);b.egg([.864,.211,0],[.043,.021,.036],0x942f11)
 b.tube([[.9,.165,0],[1.14,.154,0]],t=>.027*(1.03-t),0x726436,6)
 for(let q of [-1,1])b.tube([[-.19,-.05,q*.03],[-.67,-.102,q*.057],[-.91,-.104,q*.083]],.013,jet,5)
 b.finish(o,'丹顶')
 for(let q of [-1,1]){
  let arm=new T.Group();o.add(arm)
  b.egg([-.01,0,q*.319],[.185,.055,.378],ivory)
  b.egg([-.044,0,q*.703],[.152,.039,.345],ivory)
  for(let i=0;i<15;i++){
    let f=i/14,h=i>8?0x3e3836:ivory
    b.egg([-.208-.074*f,-.002*sin(i),q*(.121+.893*f)],[.244-.098*f,.021,.066],h,0,7)
  }
  b.finish(arm,'羽翼')
 }
 return o
}
import {whiteDragon} from './dragon.js'
// A pair of dispatch riders crosses the river ahead of the ferry. A second
// pair passes high over the near parapet of the ravine. Their bearing and
// trailing silk are determined by travel, not camera-facing billboards.
export function routes(u,n){
 const pass=n>=2,i=n%2,t=pass?u-38:u-18
 return pass?[-600-14*t+13*i,469+4.7*i+2.26*sin(.533*t+2*i),-1134-4*t-4.45*i]:
    [-65.43+t*6.24-i*9.266,22.13+i*3.42+.62*t+1.133*sin(t*.57+i),-45.3-t*3.083-i*6.972]
}
function couriers(scene){
 const wind={value:0},party=[]
 for(let i=0;i<4;i++){
   const b=detail(),g=new T.Group()
   g.name='行者 · 书使 '+i;scene.add(g)
   let shade=[0xcfcec0,0x273d42,0xe7dfb7,0x356a70][i],silk=[0x42625d,0xb77c50,0xb43818,0xd4c791][i]
   let black=0x2f221e,skin=0xb47b52,ink=0x312c29
   const foot=h=>[h*.225,.077,.067*h]
   for(let h of [-1,1]){
     const p=foot(h)
     b.egg(p,[.157,.067,.062],black)
     b.tube([[p[0]+.02,.083,p[2]],[-.056+.167*h,.426,.063*h],[.014,.828,.069*h]],t=>.073+.061*t,ink)
     b.tube([[.018,1.358,.195*h],[-.019-.105*h,1.189,.274*h],[-.351,.988-.103*h,.299*h]],t=>.088+.079*t,shade,10)
     b.egg([-.363,1.004-.103*h,.291*h],[.077,.042,.062],skin)
   }
   b.tube([[.16,.528,0],[.091,.711,0],[.028,.967,0],[-.011,1.162,0],[-.087,1.333,0],[-.122,1.405,0]],t=>.23-.055*sin(t*4)-.055*t,shade)
   b.tube([[.044,.906,0],[.026,1.,0]],.19,0x53271c,16)
   b.tube([[-.128,1.45,0],[-.129,1.51,0]],.066,skin)
   b.egg([-.15,1.587,0],[.097,.132,.096],skin)
   b.egg([-.108,1.614,0],[.099,.137,.115],black)
   b.egg([-.083,1.742,0],[.064,.078,.063],ink)
   b.tube([[-.115,1.719,-.118],[-.072,1.737,.16]],.011,0xc3954f)
   b.tube([[-.128,1.639,0],[.147,1.537,.048],[.42,1.326,.018],[.922,1.303,-.055]],u=>.063-.06*u,black)
   b.egg([-.353,.011,.004],[1.422,.033,.077],0xa2c6bf)
   b.tube([[.793,.013,0],[1.009,.013,0],[1.306,.009,0]],.048,0x4b3940)
   b.egg([.827,.02,0],[.107,.061,.231],0xc29253)
   b.egg([1.312,.013,0],[.087,.067,.067],0xe8bc68)
   b.finish(g,'行者')
   // Hand-torn train and narrow ribbons. Vertex displacements vanish at
   // the waistband and at the knot. Wind waves run from the body to the hem.
   const vertices=[],uv=[],idx=[],tint=[]
   for(let k=0;k<6;k++){
     let first=vertices.length/3
     const train=k<2, ox=train?.086:k===2?.044:k===5?1.317:-.112
     const oy=train?.916:k===2?.983:k===5?.018:1.719
     const oz=train?k*.221-.11:k===3?-.093:k===4?.086:.061
     const L=train?1.198+k*.251:k===2?2.196:k===5?1.863:1.508+.078*i+.261*(k-3)
     const color=new T.Color(train?shade:silk)
     for(let j=0;j<=23;j++)for(let h=0;h<=6;h++){
       const a=j/23,e=h/6-.5,A=PI*a
       const W=train?.427+.107*sin(A):k===2?.167:.087
       vertices.push(ox+L*a+e*.066*a,oy-.128*a-(train?.457:.068)*sin(A*.692)+e*W+.037*sin(e*8+k)*a,
         oz+(train?k===1?.18:-.24:.128)*a+.062*sin(e*14+2*a)+.063*sin(a*5.41+k)*a)
       uv.push(a,k)
       tint.push(...color.clone().multiplyScalar(.64+.286*sin((e+.521)*PI)+.143*cos(2.89*h+a*6)).toArray())
       if(j<23&&h<6){const n=first+j*7+h;idx.push(n,n+7,n+1,n+1,n+7,n+8)}
     }
   }
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geom.setAttribute('color',new T.Float32BufferAttribute(tint,3));geom.setIndex(idx);geom.computeVertexNormals()
   const cloth=new T.MeshStandardMaterial({roughness:.91,side:T.DoubleSide,vertexColors:true})
   cloth.name='书使绢帛'
   cloth.onBeforeCompile=s=>{
      s.uniforms.courierTime=wind
      s.vertexShader='uniform float courierTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=uv.x;
      float breeze=t*8.17-.019*position.x-courierTime*4.2+uv.y*1.37;
      transformed.y+=t*(.139*sin(breeze)+.043*sin(2.37*breeze));
      transformed.z+=t*(.122*sin(.73*breeze)+.086*cos(1.52*breeze));
      `)
   }
   cloth.customProgramCacheKey=()=>'courier-silk'
   const trail=new T.Mesh(geom,cloth);trail.name='行者';trail.receiveShadow=true;g.add(trail)
   party.push(g)
 }
 return t=>{
   wind.value=t
   party.forEach((g,id)=>{
     const pass=id>=2
     g.visible=pass?(t>=30&&t<46):(t>=12&&t<30)
     const u=pass?Math.max(30,Math.min(46,t)):Math.max(12,Math.min(30,t))
     const p=routes(u,id);g.position.set(...p)
     // The long axis points aft in model space.
     g.rotation.y=pass?-.2783:-2.6827
     g.rotation.z=.047*cos(t*.631+id)
     g.rotation.x=.039*sin(t*.731+id)
   })
 }
}

export function createLife(scene){
 const flight=couriers(scene)
 const r=rng(63541),birds=[],model=crane()
 for(let [x,y,z,n,size,speed] of [[-85,24,-80,9,1.2,5],[155,45,-275,12,1.63,11],[-620,460,-1279,10,1.82,9],[-421,1944,-3184,8,1.83,11],[156,2025,-3451,6,1.79,9],[-477,240,1259,13,2.4,17],[681,1471,-2406,7,2.15,11]]){
   for(let j=0;j<n;j++){
    let m=model.clone();m.position.set(x,y,z);scene.add(m);m.scale.setScalar(size*(.76+r()*.36))
    birds.push({m,x,y:y+(r()-.42)*size*4,z:z+j*2.21*size,lag:j*size*2,speed,phase:r()*8})
   }
 }
 const movers=[]
 for(let j=0;j<4;j++){
   let b=detail(),g=new T.Group(),robe=[0xced5bc,0x365e5e,0x936048,0x82928c][j]
   b.egg([0,1.66,0],[.125,.149,.131],0x452d20,.2)
   b.tube([[0,1.65,0],[.26,1.5,.04],[.71,1.42,.036]],t=>.067*(1-t),0x232220)
   b.tube([[-.02,1.55,0],[.06,1.24,0],[.12,.88,0],[.69,.44,0]],t=>.121+.10*t,robe)
   for(let s of [-1,1]){
    b.tube([[.05,.86,0],[s*.2,.43,.08*s],[s*.24,.08,.07*s]],.077,0x433e35)
    b.tube([[0,1.4,0],[.13,1.24,.24*s],[.21,1.03,s*.32]],t=>.075+t*.058,robe)
   }
   b.egg([0,.018,0],[1.13,.024,.091],0xc4d1c9)
   b.finish(g,'行者');g.scale.setScalar(1.4);scene.add(g);movers.push(g)
 }
 let dragon=whiteDragon(scene,detail)
 const lanterns=[[-67.02,3.46,43.83],[-66.88,3.17,-36.34],[-67.88,3.78,-9.2],[-66.82,3.24,13.91],[-66.82,3.24,20.78],[-67.14,3.44,-1.89],[-66.73,3.23,-20.65],[-66.73,3.23,-15.17],[-76.26,4.69,39.29],[-76.21,4.50,.09],[-76.13,4.47,-14.65],[-76.25,4.72,-35.38]]
 const bulbs=lanterns.map(([x,y,z],i)=>{let b=new T.PointLight(0xffbd78,7.3,6.81,1.96);b.position.set(x,y-.22,z);b.name='灯影';return b})
 const pick=bulbs.slice(0,4).map(b=>b.clone());scene.add(...pick)
 return (t,cam)=>{
   let order=bulbs.map((b,i)=>[b,cam.position.distanceTo(b.position),i]).sort((a,b)=>a[1]-b[1])
   for(let i=0;i<4;i++){
     let [src,d,id]=order[i],a=pick[i];a.position.copy(src.position);a.intensity=(6.83+2.33*cos(id*2.7)+.29*sin(t*2.52+id)+.17*cos(t*7.17+id))*Math.max(0,Math.min(1,(36-d)/15))
   }
   for(let {m,x,y,z,lag,speed,phase} of birds){
     const u=t*speed-lag
     m.position.set(x+Math.sin(u/111)*115,y+Math.sin(u*.035+phase)*1.74,z+35*cos(u/111))
     let h=cam.position.distanceToSquared(m.position)
     if(!(m.visible=h<1350*1350))continue
     m.rotation.y=Math.atan2(35*sin(u/111),115*cos(u/111))
     let k=Math.sin(t*4.32+phase)*.55+.13
     m.children[1].rotation.x=k;m.children[2].rotation.x=-k
   }
   for(let j=0;j<4;j++){
    let g=movers[j];g.position.set(-404-(t-40)*12+16*j,466+sin(j*2+1)*6+5*sin(t*.35+j),-1238-18*j)
    g.visible=cam.position.distanceToSquared(g.position)<620**2;g.rotation.z=sin(t*.37+j)*.08
   }
   flight(t);dragon(t,cam.userData.flightTime,cam.position)
 }
}