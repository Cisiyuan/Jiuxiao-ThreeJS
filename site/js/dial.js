/* 青璧渡 · 水运仪象台. The river race drives the time signal on the eaves. */
import {T,B,hall,roof,rail,frame,S,PI,TAU,sin,cos,abs,pow,sqrt,min,max,
G,H,BZ,CU,BLUE,Q,N,D,R,J,L,GL,FIRE,AMBER,tint,group,pipe,scroll,arc,loft,knot,
mapped,turn,band,aster,channel,add,pt,steps,lerp,mix} from './metier.js'

function wheel(parent,position,r,count,updates,drive,wet){
 const b=new B(113),P=(a,r,x=0)=>[x,r*cos(a),r*sin(a)]
 for(let s of S){
   let c=[s*.161,0,0]
   for(let d of [.284,.825,.962])band(b,d===.284?'gold':'wood',d===.284?BZ:0x71452c,c,0,d,d>.33?.063:.106,.071,120)
   for(let d of [.129,.238,.325,.825,.942,.989])arc(b,d<.83?BZ:G,[s*.2,0,0],d,d<.28?.026:.012,0,'gold',0,TAU,120)
   if(wet)arc(b,BZ,[s*.213,0,0],.708,.017,0,'gold',0,TAU,96)
   for(let i=0;i<count;i++){
     let a=i*TAU/count,x=s*.159
     if(i%2===0){
       b.tube('wood',D,[P(a,.039,x),P(a,.211,x),P(a,.89,x)],[.052,.031,.024],8,true)
       for(let q of S)scroll(b,BZ,[P(a,.324,x),P(a+q*.048,.61,x),P(a+q*.163,.81,x)],.013,9)
     }
     b.tube('wood',0x7a5232,[P(a,.782,x),P(a,1.045,x)],[.016,.027],8,true)
     knot(b,i%4===0&&wet?AMBER:G,P(a,.962,s*.205),.022,i%4===0&&wet?'fire':'gold',8)
   }
 }
 for(let i=0;i<count;i++){
   let a=i*TAU/count
   mapped(b,P(a,1),[a+.227,0,0],1,()=>{
     b.box('wood',tint(0x885436,.652+b.rnd()*.381),0,.013,0,.435,.163,.032)
     if(wet)b.box('gold',CU,0,.081,.016,.439,.04,.037)
     for(let s of S)b.box('gold',BZ,s*.097,.02,.017,.028,.14,.009)
   })
 }
 b.tube('wood',D,[[-.43,0,0],[.43,0,0]],.102,18,true)
 for(let s of S){
   b.tube('gold',BZ,[[s*.174,0,0],[s*.36,0,0]],[.189,.132],14,true)
   arc(b,H,[s*.373,0,0],.129,.016,0,'gold',0,TAU,42)
   knot(b,Q,[s*.432,0,0],.085,'glaze')
 }
 const g=b.flush(parent,wet?'龙骨 · 轮叶':'日计 · 鸡距轮');g.position.fromArray(position);g.scale.setScalar(r)
 updates.push(t=>{g.rotation.x=t*drive+(wet?0:PI/count)})
 return g
}
export function mill(scene,updates){
 let parent=group(scene,'青璧渡 · 水运仪象台',[51.3,0,-109]),b=new B(321)
 // Plinth steps into the canal. Fitted abutments carry both ends of the axle.
 const post=(x,y,z,r,h)=>{
   b.post('stone',0x847e70,x,y-2,z,r*1.44,3.123,12,r*1.18)
   b.post('wood',D,x,y+1,z,r,h-1,14,r*.79)
   for(let d of [1.32,h-.74,h-.21])b.post('gold',BZ,x,y+d,z,r*1.048,.271,14)
 }
 for(let x of [-3.66,3.97]){
   for(let s of S){
     post(x,0,s*3.482,.522,10.735)
     b.tube('wood',0x623723,[[x,.3,s*4.61],[x,8.27,0]],.352,8,true)
   }
   b.box('wood',D,x,7.99,0,.842,1.7,8.34)
   b.box('wood',D,x,10.49,0,1.133,.73,9.381)
   for(let s of S)b.tube('gold',BZ,[[x,10.47,s*4.69],[x,10.47,s*4.109]],.426,9,true)
   for(let z of [-2.88,2.88])b.box('wood',D,x,15.738,z,.884,10.382,.891)
   b.box('wood',R,x,18.245,0,.86,1.413,7.574)
   b.box('wood',R,x,20.535,0,1.103,1.202,8.51)
   for(let s of S)scroll(b,G,[[x,16.14,2.89*s],[x,19.496,3.96*s],[x,20.64,5.05*s]],.13,8)
 }
 roof(b,.115,21.18,0,12.21,12.18,3.57,2.61,0x366464,1)
 for(let h of [8.4,21.8])b.tube('gold',BZ,[[-4.46,h,0],[12.37,h,0]],.539,14,true)
 b.box('stone',0x8c877e,16.81,-.231,0,20.49,4.832,28.2)
 b.box('stone',L,16.81,2.326,0,20.94,.325,28.96)
 for(let x of [9.45,23.19])for(let z of [-10.88,10.88]){
   post(x,2.372,z,.952,11.569)
   for(let q of S)b.tube('wood',D,[[x,5,z],[x+q*3.86,13,z]],.39,9)
 }
 frame(b,16.4,2.42,0,22,26.1,11.68,3,3,false,1,R)
 roof(b,16.4,14.27,0,26.58,33,4.081,11.09,BLUE,1)
 frame(b,16.4,16.224,0,17.72,19.31,9.67,3,3,true,1,R)
 roof(b,16.4,25.94,0,23.59,22.65,6.46,6.086,N,1)
 b.post('gold',G,16.4,31,0,.932,4.276,16,.541)
 for(let s of S){
   let z=s*18.543
   for(let x of [8.622,14.75,21.11,26])post(x,0,z,.491,5.36)
   b.box('wood',0x835236,16.241,5.449,z,22.773,.946,7.494)
   for(let d of S)rail(b,[5.13,5.948,z+d*3.56],[27.24,5.948,z+d*3.56],1,true,'wood')
   hall(b,12.19,5.943,z,10.73,'pavilion',1)
   b.tube('wood',0x623723,[[6,2.314,z],[16,5.41,z]],.509)
   for(let j=0;j<6;j++){
     let p=[6.35+j*3.6,6.12,z+3.6*s]
     if(j%2)b.post('wood',D,...p,.136,3.1,10)
     else b.post('wood',D,...p,.119,2.57,10)
     knot(b,AMBER,add(p,[0,j%2?3.055:2.58,0]),.307,'fire')
   }
 }
 // Capped fasteners, spliced water-stained boards, copper bearing caps and
 // lashing hoops make the near face legible in the tracking shot.
 for(let s of S){
   const x=-3.66,z=3.482*s
   for(let h of [2.046,3.032,5.17,6.681,9.091,10.285,12.904,16.374,19.737]){
     let p=[x,h,h>10.5?2.88*s:z]
     b.post('gold',h>16?G:BZ,...p,h>10.5?.679:.562,.114,12)
     if(h<8)for(let q of [-1,1])b.post('wood',0x967253,x,h+q*.166,p[2],.536,.089,14)
   }
   for(let y of [7.32,8.12,8.69,10.247,10.717,18.011,18.414]){
      b.tube('gold',CU,[[x-.492,y,0],[x-.492,y,s*(y>17?3.41:4.03)]],.073,8,true)
      for(let a of [1.18,2.006,3.4])knot(b,G,[x-.518,y,s*a],.114,'gold',10)
   }
   scroll(b,BZ,[[x-.49,11.101,s*3.18],[x-.49,11.497,s*1.94],[x-.49,12.616,s*2.533],[x-.49,12.073,s*2.901]],.124,18)
 }
 for(let r of [1.256,1.077,.817]){
   arc(b,r>1?BZ:G,[-4.451,8.4,0],r,r>1?.113:.074,0,'gold',0,TAU,53)
 }
 for(let i=0;i<16;i++){
   let a=i*PI/8
   knot(b,i%2?G:CU,[-4.511,8.4+1.161*cos(a),1.161*sin(a)],.097,'gold',8)
 }
 for(let q of S)for(let k=0;k<2;k++){
   let p=[-4.366,14.778+k*1.082,q*2.891]
   b.tube('gold',BZ,[p,add(p,[-.26,.661,0])],.122,9,true)
   knot(b,AMBER,add(p,[-.259,0,0]),.246,'fire')
 }
 b.flush(parent,'水衡 · 钟楼')
 wheel(parent,[0,8.4,0],9.07,28,updates,-.202,true)
 wheel(parent,[0,18.245,0],4.306,14,updates,.404,false)
 // Armillary sighting circles. Gnomon and the water wheel share an angular drive.
 for(let j=0;j<3;j++){
   let r=6.6-j*.944
   band(b,'gold',BZ,[0,0,0],2,r,.421,.331,110)
   for(let s of S)arc(b,H,[0,0,s*.188],r,.052,2,'gold',0,TAU,88)
   for(let i=0;i<48;i++){
     let a=TAU*i/48,p=[cos(a),sin(a),0]
     b.tube('gold',H,[p.map(v=>v*(r+.169)),p.map(v=>v*(r-(i%4?.314:.69)))],i%4?.046:.099,7,true)
   }
   if(j===2)knot(b,GL,[0,0,0],1.356,'fire',24)
   let g=b.flush(parent,'水驱 · 浑象');g.position.set(16.4,38.7,0)
   updates.push(t=>g.rotation.set(.793*j-.24,.44-j*.89+t*.098*(j-1),.09*t+.62*j))
 }
 for(let s of S){
   for(let z of S){
     scroll(b,G,[[16.4+3.212*s,30,z*3.138],[16.4+7.273*s,33,z*4.79],[16.4+8.32*s,40,z*2.21],[16.4+6.111*s,46,.528*z]],u=>.495-.424*u,26)
   }
   b.tube('gold',BZ,[[16.4+s*4.373,37.6,0],[16.4+s*9.266,37.6,0]],.398,10,true)
 }
 b.flush(parent,'漏刻 · 分水')
 channel(parent);return parent
}
