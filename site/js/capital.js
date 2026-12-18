import * as T from 'three'
import {ground,reserveTerrace} from './land.js'
import {river,width,bank,rng,smooth} from './world.js'
import {wards} from './wards.js'
import {layRoads} from './hillside.js'
import {temple,imperialWard,bridgeLife,watchBridge,monasticRoads} from './palace.js'
const {abs,sin,cos,sqrt,PI,random,min,max}=Math, V=(...a)=>new T.Vector3(...a)
const shrines=[],SITES=[
 [-402,-425,259],[-402,-226,145],[-602,-378,91],[-337,-684,37,'tower'],[-121,-222,29,'tower'],[140,-283,79],[327,-276,136],[486,-372,88,'tower'],[720,-403,116],
 [-1310,-763,114],[-1004,-1112,133],[-1256,-1388,110],[-1455,-1620,61,'tower'],[-952,-1498,58,'tower'],[-842,-1689,162],[-606,-1970,188],[-393,-2054,97],[-193,-1908,80],
 [-264,-850,76,'tower'],[-52,-984,46,'hall'],[567,-874,89],[750,-1040,121],[864,-1250,185],[710,-1480,85,'tower'],[205,-1420,59,'tower'],[265,-1310,62],[985,-1630,155],[1464,-1964,129],
 [-985,145,102],[-880,389,56,'tower'],[520,436,90],[955,696,123],[724,868,74,'gate'],[-955,1163,34,'tower'],[85,1190,138],[266,1444,129,'hall'],[-1065,1538,92,'pavilion'],
 [-694,-1350,65,'gate'],[47,-1350,72,'gate']
]
export function place(){
 for(let [x,z,w,s='hall'] of SITES){
  if(Math.abs(x-river(z))<width(z)*.5+w*.55)continue
  let y=ground(x,z)
  if(z<-480&&z!==-1350)y=reserveTerrace(x,z,w*1.14,w*.76,y)
  shrines.push([x,y,z,w,s])
 }
 layRoads(shrines)
}
function stoneTex(url,color=false){
 const t=new T.TextureLoader().load('./data/'+url+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;if(color)t.colorSpace=T.SRGBColorSpace;return t
}
function builders(scene){
 const tex=stoneTex('wall',true),nrm=stoneTex('wall-n')
 const masonry=new T.MeshStandardMaterial({map:tex,normalMap:nrm,normalScale:new T.Vector2(.52,.52),vertexColors:true,roughness:.94,side:T.DoubleSide})
 masonry.name="云桥 · 凿痕与灰缝"
 const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}),copper=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.47,side:T.DoubleSide})
 const active=new Map(),dummy=new T.Object3D()
 function batch(g,mat=flat,name='stonework'){
   if(!g.attributes.color)g.setAttribute("color",new T.BufferAttribute(new Float32Array(3*g.attributes.position.count).fill(1),3));const a=[],b=[];active.set(g,[a,b,mat,name]);return (x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
   a.push(dummy.matrix.clone());b.push(c.isColor?c:new T.Color(c))}
 }
 function flush(){
  for(const [g,[a,b,m,label]] of active){
   if(!a.length)continue
   const obj=new T.InstancedMesh(g,m,a.length);obj.name=label;obj.castShadow=true;obj.receiveShadow=true
   for(let i=0;i<a.length;i++){obj.setMatrixAt(i,a[i]);obj.setColorAt(i,b[i])}
   obj.computeBoundingSphere();scene.add(obj)
  }active.clear()
 }
 return {batch,flush,flat,masonry,copper}
}
// Compose one surface from irregular hand-set slabs. Each course has its
// own taper, projecting lip and bedding offsets. The area under the arch is
// kept clear and the circular voussoirs are laid afterwards.
function weatheredSpandrel(face,sign,d,mid,R,band,rise,spring,cap,joints){
 const extent=R+band*1.109,top=cap(mid)-.517
 const inf=v=>spring+(rise+band*1.091)*Math.sqrt(Math.max(0,1-Math.pow(Math.min(1,Math.abs(v-mid)/extent),2)))
 // When a course meets the elliptical arch, follow it up to its joint.
 // A row cannot simply stop at the last complete brick.
 function cell(x0,x1,low,high,colour,depth,flag){
   const a=Math.max(inf(x0),low),b=Math.max(inf(x1),low)
   const c=Math.min(cap(x1)-.409,high),e=Math.min(cap(x0)-.409,high)
   if(a>=e&&b>=c)return
   if((a>=e||b>=c||Math.abs(a-b)>.526)&&flag<4){
     const z=.5*(x0+x1)
     cell(x0,z,low,high,colour,depth,flag+1);cell(z,x1,low,high,colour,depth,flag+1)
     return
   }
   const l=sign*d
   let A=[x0,Math.min(a,e),depth],B=[x1,Math.min(b,c),depth],C=[x1,c,depth],D=[x0,e,depth]
   face(A,B,C,D,colour)
   face(D,C,[x1,c,l],[x0,e,l],colour,1)
   face(B,A,[x0,A[1],l],[x1,B[1],l],colour,1)
   if(flag===0){
      face(A,D,[x0,e,l],[x0,A[1],l],colour,2)
      face(C,B,[x1,B[1],l],[x1,c,l],colour,2)
   }
 }
 for(let hi=top;hi>spring;){
   const lo=hi-.947-.565*joints()
   for(let a=mid-R;a<mid+R-.08;){
     const end=Math.min(mid+R,a+1.714+2.168*joints()),x0=a+.021,x1=end-.021
     const tint=[0xaba090,0xa49989,0xa39a87,0xa09685,0xa19788,0x9f9586,0xaba18f][Math.floor(joints()*7)]
     const dep=sign*(d+.118+.061*joints())
     const shade=new T.Color(tint).multiplyScalar(.962+.077*joints())
     if(end-a>.131)cell(x0,x1,lo+.027,hi-.014,shade,dep,0)
     a=end
   }
   hi=lo
 }
}
// Split the battered cutwater into interlocked ashlar courses with close
// irradiance samples. This also carries the patina of the arch into the pier.
function pierBlocks(face,j,a,cap,d,pw,projection,capW){
 const r=rng(457128+j),Y=cap(a)
 for(let side of [1,-1]){
   let u=3.687
   while(u<307){
     let v=u+.926+r()*.765
     let close=Math.min(1,.703+.00347*u)
     let W=capW*close+.044*u
     let f=projection+.0043*u+.52*(1.-Math.min(1,u/143))+.524*Math.min(1,u/98)
     let dw=Math.min(2.98,.0097*u)
     let cut=d+dw
     for(let x=-W*.5;x<W*.5-.095;){
       let n=Math.min(W*.5,x+1.837+2.84*r())
       if(W*.5-n<1)n=W*.5
       const x0=x+.018+a,x1=n-.019+a,z=side*(cut+f+.124*r())
       const h=Y-u-.025,l=Y-v+.024
       const color=new T.Color([0x968a76,0xa49884,0xa39b89,0xa39b8c,0x908573][Math.floor(r()*5)]).multiplyScalar(.965+r()*.079)
       const near=(x)=>side*(d+.00173*u-.238)
       face([x0,l,z],[x1,l,z],[x1,h,z],[x0,h,z],color)
       face([x0,h,z],[x1,h,z],[x1,h,near(x1)],[x0,h,near(x0)],color,1)
       for(let ix of [x0,x1])face([ix,l,z],[ix,h,z],[ix,h,near(ix)],[ix,l,near(ix)],color,2)
       face([x0,l,near(x0)],[x1,l,near(x1)],[x1,l,z],[x0,l,z],color,1)
       x=n
     }
     u=v
   }
 }
}
// The shafts widen continuously toward the valley. Joints run across the
// depth of the pier. There is no transverse cornice at an arbitrary LOD.
function sideCourses(face,j,a,cap,d,pw,depth){
 const r=rng(59371+13*j),Y=cap(a)
 const X=h=>pw*(.508+.235*h/depth)
 const Z=h=>d*(1.015+.27*h/depth)
 for(let side of [1,-1]){
   let hi=4.26
   while(hi<depth-.06){
     const lo=Math.min(depth,hi+1.035+.731*r())
     for(let t=-Z(hi);t<Z(hi)-.06;){
       let end=Math.min(Z(hi),t+2.11+r()*2.588)
       if(Z(hi)-end<.83)end=Z(hi)
       const proud=.086+r()*.079
       const pt=(h,q,o=proud)=>[a+side*(X(h)+o),Y-h,q*(Z(h)/Z(hi))]
       const a0=pt(hi+.016,t+.012),a1=pt(lo-.014,t+.012),a2=pt(lo-.014,end-.01),a3=pt(hi+.016,end-.01)
       const tint=new T.Color(r()<.35?0x9f9487:0x999184).multiplyScalar(.937+.129*r())
       face(a0,a1,a2,a3,tint,2)
       if(hi<289){
         face(a3,a2,pt(lo-.014,end-.01,-.04),pt(hi+.016,end-.01,-.04),tint)
         face(a0,a3,pt(hi+.016,end-.01,-.04),pt(hi+.016,t+.012,-.04),tint,1)
       }
       t=end
     }
     hi=lo
   }
 }
}
// Cut the underside into bonded stones on the same chords as the arch
// wedges. Each stone receives the actual interior occlusion of the vault.
function soffitStones(face,r,A,B,mid,spring,d){
 const L=Math.hypot(B[0]-A[0],B[1]-A[1]),N=Math.max(1,Math.ceil(L/1.917))
 const pt=(t,z,delta)=>{
   const x=A[0]+t*(B[0]-A[0]),y=A[1]+t*(B[1]-A[1])
   const R=Math.hypot(x-mid,y-spring)
   return [x+(mid-x)*delta/R,y+(spring-y)*delta/R,z]
 }
 for(let i=0;i<N;i++){
    for(let z=-d;z<d-.024;){
      let end=Math.min(d,z+2.474+r()*2.831)
      if(d-end<1.22)end=d
      const a=i/N+.012/L,b=(i+1)/N-.014/L
      const t=.086+.058*r(),z0=z+.018,z1=end-.016
      const A0=pt(a,z0,t),A1=pt(b,z0,t),A2=pt(b,z1,t),A3=pt(a,z1,t)
      const col=new T.Color(r()>.36?0xa29b8f:0xa99f8b).multiplyScalar(.889+.183*r())
      face(A0,A1,A2,A3,col,1)
      face(A1,A0,pt(a,z0,-.023),pt(b,z0,-.023),col)
      face(A3,A2,pt(b,z1,-.023),pt(a,z1,-.023),col)
      face(A0,A3,pt(a,z1,-.023),pt(a,z0,-.023),col,2)
      z=end
    }
 }
}
function span(scene,kit,x,y,z,len,thick,n,rise,depth,seed,close){
 const gen=rng(seed),{masonry,batch,flat}=kit
 const box=batch(new T.BoxGeometry(),flat,'Bridge • cut coping'),lichen=batch(new T.IcosahedronGeometry(1,close?0:1),flat,'Bridge • hanging ivy')
 let P=[],UV=[],C=[],ix=[]
 function face(a,b,c,d,val,axis=0){
  let base=P.length/3;const tint=new T.Color(val)
  for(let p of [a,b,c,d]){P.push(x+p[0],y+p[1],z+p[2]);const u=axis===0?p[0]:p[2],v=axis===0?p[1]:axis===1?p[0]+p[1]:p[1];
    UV.push((u+.058*v+.063*sin(.62*v))/10.457,(v+.034*u+.074*sin(.287*u)) /8.597);C.push(tint.r,tint.g,tint.b)}
  ix.push(base,base+1,base+2,base,base+2,base+3)
 }
 // Exposed voussoirs and spandrel masonry get separate light samples on
 // each face. Sampling at the box origin would put them inside the abutment.
 function blockFace(X,Y,Z,W,H,D,c,rx=0,ry=0,rz=0){
   if(close)return box(X,Y,Z,W,H,D,c,rx,ry,rz)
   const co=cos(rz),si=sin(rz)
   const pt=(u,v,w)=>[X-x+.5*(W*u*co-H*v*si),Y-y+.5*(W*u*si+H*v*co),Z-z+D*w*.5]
   for(let s of [-1,1]){
     face(pt(-s,-1,s),pt(s,-1,s),pt(s,1,s),pt(-s,1,s),c)
     face(pt(s,-1,s),pt(s,-1,-s),pt(s,1,-s),pt(s,1,s),c,2)
     face(pt(-1,s,s),pt(1,s,s),pt(1,s,-s),pt(-1,s,-s),c,1)
   }
 }
 const step=len/n,d=thick*.5,sz=min(1.75,len/194),cap=r=>-(close&&z!==-143?y-14.968:rise*.28)*Math.pow(r/(len*.5),2)
 const positions=Array.from({length:n+1},(_,j)=>close?-len*.5+step*j:len*[-.5,-.342,-.139,.139,.342,.5][j])
 for(let j=0;j<=n;j++){
  const a=positions[j],Y=y+cap(a),pw=(close?step*.122:18.3+.56*cos(j*2.33))
  let rings=close?5:10
  for(let k=0;k<rings;k++){
    const dy=depth/rings,top=cap(a)-dy*k,bot=top-dy-.15
    const w=pw*.5*(1.016+.47*k/rings),u=w+pw*.235/rings,B=d*(1.015+.27*k/rings),E=B+d*.27/rings
    const block=new T.Color(k===rings-1?0x87847c:0xbdbab1).multiplyScalar(.94+gen()*.1)
    for(let s of [-1,1]){
      face([a-u,bot,s*E],[a+u,bot,s*E],[a+w,top,s*B],[a-w,top,s*B],block)
      face([a+s*w,top,B],[a+s*u,bot,E],[a+s*u,bot,-E],[a+s*w,top,-B],block,2)
    }
    if(close){
      blockFace(x+a,y+bot,z,2*u+.55*sz,sz*.294,2*E+.68*sz,0x746c5f)
      if(k===0||k===2||k===5)blockFace(x+a,y+bot-.41*sz,z,2*u+sz*.95,.46*sz,2*E+sz*.91,0x96907e)
    }
  }
  if(!close){
    // Irregular pier noses and small relieving arches are green along seepage
    // lines. The keystone voussoir sits proud of the spandrel on each side.
    const projection=1.736+gen()*1.351,capW=pw*(.716+gen()*.15)
    pierBlocks(face,j,a,cap,d,pw,projection,capW)
    sideCourses(face,j,a,cap,d,pw,depth)
    for(let s of [-1,1]){
      const offset=z+s*(d+projection*.43)
      const base=Y-102.83
      for(let i=0;i<6;i++){
        const w=capW*(.668+i*.079),h=14.06+i*2.83
        const top=Y-4.04-(14.06*i+2.83*i*(i-1)/2)
        blockFace(x+a,top-h/2,offset,w*.943,h+.33,projection*.9+.167*i,0xa6a193)
        if(i===1||i===4){
          blockFace(x+a,top,offset,w+.51,1.48,projection+2.61,0xaba289)
          blockFace(x+a,top-1.33,offset,w+.28,1.38,projection+2.11,0x8b795d)
        }
      }
      const rr=.239*capW,zz=offset+s*(projection*.56+1.04)
      blockFace(x+a,Y-22.04,zz,2*rr,7.83,.96,0x636058)
      for(let i=0;i<15;i++){
         const aa=PI*(i+.5)/15,xx=cos(aa)*rr,yy=sin(aa)*rr
         blockFace(x+a+xx*.51,Y-18.21+yy*.51,zz,.35,rr*1.087,.776,0x6b675b,0,0,aa-PI/2)
         blockFace(x+a+xx*1.22,Y-18.21+yy*1.22,zz+s*.57,rr*.245,1.36+.113*sin(i+j),1.06,new T.Color(0x736b5d).multiplyScalar(.742+.25*cos(i*2.+j)),0,0,aa-PI/2)
      }
      for(let sign of [-1,1])blockFace(x+a+sign*rr*1.22,Y-22,zz+s*.39,1.03,8.25,1.24,0x908870)
      blockFace(x+a,Y-26.22,zz,rr*3.3,1.34,2.27,0xc2b7a3)
      blockFace(x+a,Y-15.34,offset,capW*1.12,1.64,projection+2.41,0x948c74)
      const sprig=rng(72356+seed+j*137+s*63)
      const covers=Math.floor(sprig()*4.35)
      for(let q=0;q<covers;q++){
        const sx=x+a+(sprig()-.5)*capW,phase=sprig()*6.28
        const start=[4.08,15.21,32.7,59.1][Math.floor(sprig()*4)]
        const full=4+sprig()**1.7*28
        for(let l=0;l<7;l++){
          const root=sprig()*4.28-2.14,t=full*(.4+sprig()*.77)*Math.exp(-.209*Math.abs(root))
          const color=new T.Color(0x414623).multiplyScalar(.63+sprig()*.98)
          for(let v=0;v<t;v+=.42+sprig()*.56){
            const w=(1.-v/t)*(.39+.69*sprig()),wind=sin(v*.454+phase+root)
            lichen(sx+root*(1.+.4*v/t)+wind*.23+sin(v*.146+phase)*.65,Y-start-v,zz+s*(.2*wind+.11+(start>30?.85:0)),w,.61+sprig()*.7,.94*w,color,sprig(),phase,sprig())
          }
        }
      }
    }
    blockFace(x+a,Y-2.6,z,pw*1.27,3.9,thick+3.2,0x827968)
    blockFace(x+a,Y-.9,z,pw*1.29,.76,thick+3.86,0xa79d88)
  }
  if(j===n)break;
  const width=positions[j+1]-a,mid=a+.5*width,R=(width-pw)*.5+min(.74,.021*width)
  const riseHere=rise*(close?.812+.188*sin(PI*(j+.5)/n):.22+.766*width/step)
  const spring=cap(mid)-riseHere-(close?sz*2.58:sz*6.85),band=close?.78*sz:sz*2.93
  function arc(t,outer){let ang=PI*(1-t);return [mid+cos(ang)*(R+outer),spring+sin(ang)*(riseHere+outer)]}
  if(!close){
    const joints=rng(seed+9256+128*j)
    for(let sign of [-1,1])weatheredSpandrel(face,sign,d,mid,R,band,riseHere,spring,cap,joints)
    for(let sign of [-1,1]){
      for(let u of [.164,.623,.901]){
        const px=a+width*u,Y=y+cap(px)-1.34
        const pos=z+sign*(d+.78)
        blockFace(x+px,Y,pos,1.8,.37,2.42,0x766f64)
        for(let dir of [-1,1])blockFace(x+px+dir*.763,Y+.306,pos,.286,.398,2.42,0x8c8675)
        blockFace(x+px,Y-.521,z+sign*(d+.286),1.06,.828,1.733,0x7d775e)
      }
    }
  }
  const bedding=rng(seed*237+21*j)
  const bond=(h)=>h===0||h===44||close?h/44:(h+.253*sin(3.788*h+j*8.7)+.072*cos(.891*h+2.4*j))/44
  for(let h=0;h<44;h++){
   let a0=arc(bond(h),0),a1=arc(bond(h+1),0)
   face([...a0,d],[...a1,d],[...a1,-d],[...a0,-d],close?0xb6b3aa:0x7d7569,1)
   if(!close)soffitStones(face,bedding,a0,a1,mid,spring,d)
   for(let s of [-1,1]){
    face([...a0,d*s],[...a1,d*s],[a1[0],cap(a1[0]),d*s],[a0[0],cap(a0[0]),d*s],close?0xc3c5be:0x827f72)
    const o=arc(bond(h),band),b=arc(bond(h+1),band)
    const f=d*s+(close?.19:.348+.141*gen()+((h===21||h===22)?.248:0))*sz*s
    face([...a0,f],[...a1,f],[...b,f],[...o,f],new T.Color(close?0xdad5c8:0xbdb5a7).multiplyScalar(close?.65+gen()*.437:.847+gen()*.238))
    face([...a0,d*s],[...a1,d*s],[...a1,f],[...a0,f],0x9a958a)
    if(!close){
      const a3=arc(bond(h),band*1.184),b3=arc(bond(h+1),band*1.184)
      const g=s*(d+.471)
      face([...o,f],[...b,f],[...b3,g],[...a3,g],0xaba088)
      face([...a3,g],[...b3,g],[...b3,d*s],[...a3,d*s],0x928770)
      const A=arc(bond(h),band*1.287),B=arc(bond(h+1),band*1.287)
      face([...a3,g],[...b3,g],[...B,g-.132*s],[...A,g-.132*s],0x9f9183)
      if(gen()<.32)for(let k=0;k<6;k++)lichen(x+o[0]+gen(),y+o[1]-k*.93,z+f+.18,.48*gen(),.81,.35,0x49552c)
    }
    face([...o,d*s],[...b,d*s],[...b,f],[...o,f],0xb9b6a9)
    const a2=arc(bond(h)+.00069,0),b2=arc(bond(h)+.00069,band)
    face([...a0,f+.018*s],[...a2,f+.018*s],[...b2,f+.018*s],[...o,f+.018*s],0x746456)
   }
  }
 }
 // The way over the pass is unusually long, but the rail still meets a
 // traveller at the waist. Turn the sill out into each projecting loggia.
 if(!close)for(let s of [-1,1]){
   const ax=len*.242*s,wx=s<0?36:29,wx2=wx*.5,h=y+cap(ax)
   for(let q of [-1,1]){
      const lip=.518*wx-d
      for(let i=-3;i<=3;i++){
        const a=ax+wx*.114*i
        for(let k=0;k<4;k++){
          const out=1.4+lip*(k+1)*.218
          blockFace(x+a,h-wx*.188-(3-k)*.862,z+q*(d+out*.5-.25),1.38+.262*k,1.122,out+.61,0x8c806d)
        }
        blockFace(x+a,h-wx*.185-1.59,z+q*(d+lip*.365),1.044,1.261,lip*1.088,0x71644c,0,0,.004)
      }
      const amph=wx*.183,hh=h-amph
      blockFace(x+ax,hh,z+q*(d+.51*lip-.36),wx*.837,1.148,lip+.937,0xa69781)
      blockFace(x+ax,hh+.953,z+q*(wx2+.928),wx*.841,1.44,.812,0x8a826e)
      blockFace(x+ax,hh+1.78,z+q*(wx2+1.),wx*.85,.28,.816,0x605e53)
      // The pavilions have raised thresholds. Stairs land on the actual
      // (sloping) bridge pavement, leaving the two parapets unobstructed.
      const lipX=.337*wx,run=wx*.2
      const n=Math.max(6,Math.round((h+wx*.06-(y+cap(ax+q*(lipX+run))))/.17))
      for(let j=0;j<n;j++){
        const xx=ax+q*(lipX+(j+.5)*run/n)
        const top=h+wx*.06-j/n*(h+wx*.06-y-cap(ax+q*(lipX+run))),low=y+cap(xx)-.38
        blockFace(x+xx,(top+low)*.5,z,run/n+.013,top-low,10.08,0x968c77)
      }
   }
 }
 const hr=close?Math.min(1,sz):.699
 let steps=Math.round(len/(2.57*hr)),stride=len/steps
 for(let j=0;j<=steps;j++){
   let a=j*stride-len/2,Y=y+cap(a),b=cap(a+stride)-cap(a)
   if(j<steps)box(x+a+stride*.5,Y+b/2-.26*sz,z,stride+.054,.64*sz,thick+.62*sz,0x928878,0,0,Math.atan(b/stride))
   for(let s of [-1,1]){
    let zz=z+(d+.06)*s
     if(!close&&a+x>13.86)continue
     if(!close&&Math.abs(Math.abs(a)-len*.242)<(a<0?12.66:10.23))continue
    box(x+a,Y+.69*hr,zz,.32*hr,1.49*hr,.32*hr,0xc5b8a3)
    box(x+a,Y+1.42*hr,zz,.43*hr,.145*hr,.44*hr,0x998b78)
    box(x+a,Y+1.56*hr,zz,.23*hr,.25*hr,.23*hr,0xcac3b1,0,.79,0)
    if(j<steps){
     for(let yy of [.26,1.02])box(x+a+stride/2,Y+yy*hr+b*.5,zz,stride+.02,.16*hr,.2*hr,0xbcb09e,0,0,Math.atan(b/stride))
     for(let k of [.23,.5,.77])box(x+a+stride*k,Y+.67*hr+b*k,zz,.083*hr,.77*hr,.09*hr,0xa19583)
     box(x+a+.5*stride,Y-.21*hr+b*.5,zz+s*.29*hr,stride+.02,.21*hr,.16*hr,0xcbbfac,0,0,Math.atan(b/stride))
    }
   }
 }
 let g=new T.BufferGeometry()
 for(let [k,v,kd]of[['position',P,3],['color',C,3],['uv',UV,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,kd))
 g.setIndex(ix);g.computeVertexNormals();
 const exposed=close?masonry:new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide})
 if(!close)exposed.name='云桥 · 老石拱券'
 let a=new T.Mesh(g,exposed);a.name='Vaulted crossing';a.castShadow=a.receiveShadow=true;scene.add(a)
 for(let s of [-1,1]){
   let edge=s*len*.5
   if(close){
    for(let j=0;j<42;j++)box(x+edge+s*(j*.8+.4),y+cap(edge)-.25-j*.239,z,.836,.56,thick,0x968775)
   }
   if(n===5&&!close)temple(scene,x+s*len*.242,y+cap(len*.242),z,s<0?36:29,'pavilion',s*9).rotation.y=PI/2
   if(z===1400){
     const u=s*len*2.5/n
     temple(scene,x+u,y+cap(u),z,26.9,'gate',s*564).rotation.y=PI/2
   }
 }
 if(z===344)temple(scene,x,y,z,31.6,'pavilion',1754).rotation.y=PI/2
 if(!close)bridgeLife(scene,x,y,z,len,cap)
 kit.flush()
}
// Stone-paved, stepped access follows the ridge. Treads sit on retaining
// courses embedded below the terrain. Only the exposed side receives a railing.
function passes(kit){
 const {batch,masonry,flat}=kit
 const ashlars=batch(new T.BoxGeometry(),masonry,'山门 · 毛石台基')
 const cap=batch(new T.BoxGeometry(),flat,'石磴 · 山墙与栏杆')
 const beam=(a,b,w,h,y,col)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)
   cap((a[0]+b[0])*.5,(a[1]+b[1])*.5+y,(a[2]+b[2])*.5,w,h,d+.08,col,-Math.asin(dy/d),Math.atan2(dx,dz))
 }
 for(const [x,y,z,w,style] of shrines){
   if(z>=-480||z===-1350||y<12)continue
   const isTower=style==='tower',rw=.638*w,rz=(isTower?.508:.39)*w
   const ft=z+rz
   for(let i=0;i<3;i++){
     let width=2*rw+i*3.44,depth=2*rz+i*3.21,H=.05*w+7.7
     ashlars(x,y+.059*w-H*(.5+i),z,width,H+.03,depth,0xb4aca1)
     cap(x,y+.059*w-H*i,z,width+1.43,.57,depth+1.38,0x969284)
   }
   // A wider terrace, breastwall and sheltered approach set into the cliff.
   const roadZ=ft+2.68
   for(let sign of [-1,1]){
     const count=Math.ceil((rw-6)/5.4);
     for(let j=0;j<count;j++){
       const f=6+(rw-6)*j/count,xx=x+f*sign,step=(rw-6)/count
       cap(xx,y+.06*w+1.011,roadZ,.589,2.341,.613,0xe0d9bf)
       cap(xx+sign*step*.5,y+.06*w+1.65,roadZ,step+.01,.283,.38,0xc7bda3)
       cap(xx+sign*step*.5,y+.06*w+.367,roadZ,step+.01,.524,.591,0xa79f87)
       if(j%3===0){
        let H=Math.min(w*.37+4,35)
        ashlars(xx,y+.057*w-H*.51,roadZ,3.04,H,6.77,0x908479)
        cap(xx,y+.054*w,roadZ,3.8,.61,6.94,0xc9bca3)
       }
     }
     const eave=(w>76||isTower)&&sign===Math.sign(x)
     if(eave){
       const L=rw*1.34
       const cx=x+sign*(rw-.99),cz=z+rz-L*.5
       ashlars(cx,y+.061*w-.678,cz,6.816,1.56,L+2.29,0x93856b)
       for(let i=0;i<=8;i++)for(let q of [-1,1]){
        cap(cx+q*2.31,y+.061*w+3.082,cz+L*(i/8-.5),.44,6.24,.508,0x713629)
       }
       for(let q of [-1,1]){
         cap(cx+q*2.12,y+.061*w+6.42,cz,4.52,.65,L+2.76,0x445356,0,0,-q*.369)
         cap(cx+q*3.82,y+.061*w+5.61,cz,.428,.684,L+2.68,0x99653d)
       }
     }
   }
   let signal=Math.sign(ground(x-rw,ft+18)-ground(x+rw,ft+18))||1;
   const amp=Math.min(.84*w,86),num=152
   const points=[]
   for(let i=0;i<=num;i++){
     const t=i/num,dx=signal*amp*(.83*sin(2.41*Math.PI*t)+t*.44)*smooth(t*7)
     const u=x+dx,v=ft+5+t*(81+w*.43)+sin(4.3*Math.PI*t)*4.64
     if(Math.abs(u-river(v))<width(v)*.5+12)break
     const base=ground(u,v)
     const h=t<.08?y+.06*w*(1-t*12.5):base
     if(i>15&&Math.abs(h-points.at(-1)[1])>4.6)break
     points.push([u,h+.37,v])
   }
   for(let i=0;i<points.length-1;i++){
    const A=points[i],B=points[i+1],dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz),rot=Math.atan2(dx,dz),W=6.2+3.089*smooth((24-i)/24)
    const drop=Math.max(4.7,Math.abs(B[1]-A[1])+6.5)
    const tone=i%6===1?0xb4aca0:0xa39c8f
    ashlars((A[0]+B[0])*.5,A[1]-drop/2,(A[2]+B[2])*.5,W,drop,l+.77,0x837969,0,rot)
    cap(A[0],A[1]+.092,A[2],W+.38,.31,l+1.18,tone,0,rot)
    if(i%3===0&&i+3<points.length)for(let j of [-1,1]){
     const off=p=>{
       const c=points[p],d=points[p+1]||points[p-1],ang=Math.atan2(d[0]-c[0],d[2]-c[2])
       return [c[0]+j*(W-.22)*.5*cos(ang),c[1],c[2]-j*(W-.22)*.5*sin(ang)]
     }
     let a=off(i),b=off(i+3)
     cap(a[0],a[1]+.81,a[2],.397,1.91,.396,0xa8a292,0,rot)
     beam(a,b,.31,.28,1.42,0xc7bbaa)
    }
   }
 }
 kit.flush()
}
export function city(scene){
 const kit=builders(scene)
 for(const [x,y,z,w,s] of shrines){
  let t=temple(scene,x,y,z,w,s,Math.floor(x+z*1024+14000171))
  if(z===-1350)t.rotation.y=PI*.5
 }
 passes(kit)
 monasticRoads(scene)
 imperialWard(scene)
 wards(scene,shrines,kit)
 span(scene,kit,0,14.4,-143,166,8,5,10.63,25,15,true)
 span(scene,kit,river(-1350),435.2,-1350,724,17,5,108,478,16,false)
 for(const [z,h,w,k,r] of [[-750,22.4,11,4,18.22],[344,19.6,12,3,13.32],[1400,18.26,11,9,10.32]]){
   span(scene,kit,river(z),h,z,width(z)+56,w,k,r,36,Math.abs(z+918),true)
 }
 watchBridge(scene,river(1003),1003,width(1003)+56,18.35,14.968)
}