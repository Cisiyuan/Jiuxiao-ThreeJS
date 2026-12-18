// Measured as a unit footprint in plan. Each roof is scaled in metres by
// the individual lot survey. Normal smoothing ends at the valley, arris and rim.
import * as T from 'three'
const {abs,cos,sin,PI}=Math
export function hipped(segs,cut,plain=false,phase=0){
 const p=[],c=[],f=[],R=.5-cut
 const gable=cut<.055,sharp=cut>.372,rich=segs>5||sharp
 const S=rich?12:plain?6:8,m=rich?6:plain?3:4
 const sweep=(sharp?.30:gable?.108:.206)*(1+.175*sin(phase*4.11))
 const cap=(sharp?.03:gable?.041:.066)+.007*sin(phase)
 const crown=sharp?.0033:.018
 const age=.017*sin(phase*2.731)
 function add(a,light){
   p.push(...a)
   c.push(light*1.015,light,light*.97)
   return p.length/3-1
 }
 function surface(nx,ny,sampler,tone=1,flip=false){
   const offset=p.length/3
   for(let y=0;y<=ny;y++){
     for(let x=0;x<=nx;x++){
       let a=sampler(2*x/nx-1,y/ny)
       let i=add(a,typeof tone==='function'?tone(2*x/nx-1,y/ny):tone)
       if(x&&y){
         let j=i-nx-2
         if(!flip)f.push(j,j+1,i,j,i,i-1)
         else f.push(j,i,j+1,j,i-1,i)
       }
     }
   }
 }
 const Y=(t,v)=>(.327+.673*v)*v+sweep*(.135*t*t+.865*t**4)*(1-v)**1.814+cap*t**4*v*v + age*t*(1-v)**2
 for(let s of [-1,1]){
   function main(t,v){return [s*t*(.5-cut*v),Y(t*s,v),s*.5*(1-v)]}
   function end(t,v){
     const flat=Y(s,v),lift=sweep*(1-v)**1.814*(1-t**4)
     return [s*(.5-cut*v),flat-lift,-s*t*.5*(1-v)]
   }
   function trim(fn,n){
     // A dark wooden fascia below the drip edge and an opaque soffit.
     surface(n,1,(t,v)=>{let a=fn(t,0);a[1]-=.082*(1-v);return a},.567)
     surface(n,1,(t,v)=>{
       let a=fn(t,0)
       return [a[0]*(1-v),a[1]*(1-v)-.083-.076*v,a[2]*(1-v)]
     },.296,true)
   }
   // A continuous enamel surface and a denser grid towards the swept ends.
   surface(S,m,main,(t,v)=>.979+.089*v-.167*v**8+.061*sin(t*12.735+phase*1.53))
   trim(main,S)
   if(!gable){
     surface(rich?6:4,m,end,(t,v)=>.86+.116*v)
     trim(end,rich?6:4)
   }else {
     // The inset whitened gable belongs to the top of the timber wall.
     surface(2,3,end,(t,v)=>.869+.614*(1-v))
     trim(end,2)
   }
   // A rounded spine with a darker bed. The crown dips slightly in the middle.
   surface(rich?10:6,2,(t,v)=>{
     const q=t*1.018
     return [s*R*q,1+cap*q**4+(sharp?.126:.096)*v-.011,s*crown*(1-v*v*.913)]
   },(t,v)=>.772+.668*v)
   if(!plain&&!gable){
     // Independent rolls over the four hips, including clay noses that extend
     // just beyond the drip line. Cross sections remain joined at the crest.
     for(let k of [-1,1]){
       surface(2,m,(t,v)=>{
          const x=s*k,point=main(k,v)
          const dy=.032*(1-t*t)+.003
          return [point[0]+.0068*t*s,point[1]+dy,point[2]-t*.007*x]
       },1.211)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(f)
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

// Framed bays sit behind a narrow projecting sill. The returns between bays
// are physical faces rather than one dark stripe along a box.
export function block(fitted){
 let p=[],c=[],faces=[]
 const tone=(a,light)=>{p.push(...a);c.push(light,light*.981,light*.95);return p.length/3-1}
 for(let j=0;j<4;j++){
   let C=Math.round(cos(j*PI/2)),S=Math.round(sin(j*PI/2))
   const P=(u,h,d)=>[C*u+S*d,h,-S*u+C*d]
   function face(a,b,d,e,z,t=z){
     let i=tone(P(...a),z)
     tone(P(...b),z);tone(P(...d),t);tone(P(...e),t)
     faces.push(i,i+1,i+2,i,i+2,i+3)
   }
   const strip=(u,v,y,Y,d,D,c,k=c)=>face([u,y,d],[v,y,d],[v,Y,D],[u,Y,D],c,k)
   strip(-.506,.506,0,.146,.507,.506,.482,.685)
   strip(-.506,.506,.146,.173,.506,.498,.651,.736)
   strip(-.5,.5,.173,.503,.497,.497,.966,1.155)
   strip(-.5,.5,.503,.574,.495,.52,.452,.624)
   strip(-.5,.5,.574,.592,.52,.497,.633,.68)
   strip(-.5,.5,.851,.941,.50,.516,.389,.344)
   strip(-.516,.516,.941,1.014,.518,.547,.312,.234)
   let bays=fitted?5:j%2?2:3
   for(let q=0;q<bays;q++){
     let u=q/bays-.5,v=u+1/bays,w=(v-u)*.109
     let val=fitted&&j%2===0?.159:(q+j)%3===1?.389:.697
     strip(u,v,.589,.862,.482,.482,val,.61*val)
     // Use the step in depth to form the opening and its two reveals.
     face([u,.583,.507],[u+w,.59,.482],[u+w,.861,.482],[u,.859,.507],.454,.291)
     face([v-w,.59,.482],[v,.584,.508],[v,.86,.508],[v-w,.857,.482],.478,.412)
     if(fitted||j%2===0){
       strip(u-.002,u+.017,q%2===0?.171:.584,.943,.513,.513,.496,.318)
       if(fitted)strip(u+.088,u+.097,.584,.881,.49,.49,.637)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
