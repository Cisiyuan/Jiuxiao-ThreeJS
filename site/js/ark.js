/** 凌霄 · 六翼宝船. Local X points towards the dragon's nose. */
import {T,B,hall,roof,rail,frame,S,PI,TAU,sin,cos,abs,pow,sqrt,min,max,
G,H,BZ,CU,BLUE,Q,N,D,R,J,L,GL,FIRE,AMBER,tint,group,pipe,scroll,arc,loft,knot,
mapped,turn,band,aster,channel,add,pt,steps,lerp,mix} from './metier.js'

function keel(b){
 const planks=[0x5e301f,0x4d2c20,0x6f3b23,0x824627,0x693421,0x4c3024,0x783223,0x793e2e,0x265458]
 const span=u=>.042+.958*pow(max(0,sin(PI*u)),.627)*(1.13-.221*u)
 const P=(u,v,s)=>[(u-.5)*(83.2+18*v)+4.5*v*v,-6.53+11.19*v+7.53*pow(abs(2*u-1),3.3)+5*pow(u,10),s*(.3+9.725*span(u)*pow(v,.648)*(1.111-.148*v))]
 for(let s of S){
  for(let i=0;i<9;i++){
    loft(b,'wood',planks[i],(u,v)=>P(u,(i+v)/9,s),96,2,{rev:s<0,uv:[10,.2]})
    pipe(b,'wood',D,u=>P(u,i/9,s),.096,84,7)
  }
  for(let v of [.156,.623,.791,.971,1])pipe(b,v<.75?'wood':'gold',v<.75?0x341e17:G,u=>P(u,v,s),v>.97?.262:.177,80,9,true)
  for(let j=1;j<40;j++){
    let u=j/40
    pipe(b,j%4?'wood':'gold',j%4?D:BZ,v=>P(u,v,s),j%4?.093:.178,16,7)
    if(j%2===0){knot(b,BZ,P(u,.814,s),.287);knot(b,H,P(u,.883,s),.143)}
    b.post('wood',0x6f2a1c,...P(u,1,s),.174,1.6,8,.137)
    knot(b,G,add(P(u,1,s),[0,1.64,0]),.233)
  }
  for(let n of [.67,1.442])pipe(b,n>1?'gold':'wood',n>1?G:D,u=>add(P(u,1,s),[0,n,0]),.132,92,8)
  for(let i=0;i<7;i++){
    let u=.271+i*.077,p=P(u,.699,s)
    arc(b,G,p,.621,.119,2,'gold',0,TAU,20);knot(b,AMBER,p,.489,'fire')
  }
 }
 loft(b,'wood',0x764c33,(u,v)=>mix(P(u,.999,1),P(u,.999,-1),v),90,10,{uv:[11,1.8]})
 for(let j=0;j<5;j++){
   let u=.232+j*.112,p=P(u,.011,1)
   b.post('gold',BZ,...add(p,[0,-1.861,0]),.61,2.671,8,2.75)
   knot(b,tint(GL,1.636),add(p,[0,-2.333,0]),.756,'fire')
 }
 pipe(b,'wood',D,u=>P(u,.007,1),.552,82)
 // The stepped quarterdecks follow the rising gunwale.
 for(let [x,y,w,d,h] of [[-23.7,5.97,21.6,14.02,7.3],[1,4.65,24.62,16.43,5.77],[25.01,5.56,16.33,11.41,4.661]]){
   b.box('wood',D,x,y-.634,0,w*.866,1.371,d*.811)
   frame(b,x,y,0,w,d,h,5,3,false,2,R)
   for(let s of S)for(let j=0;j<5;j++){
     const step=.139*w,xw=x+step*(j-2),wide=step*.647,pane=d*.294*s
     const color=tint(AMBER,.624+2.13*pow(.5+.5*sin(73.4*j+s*x),1.48))
     if(j!==2){
       b.box('fire',color,xw,y+h*.445,pane,wide,h*.439,.064)
       for(let n=0;n<6;n++)b.box('wood',D,xw+wide*(n/5-.5),y+h*.445,pane+.054*s,.061,h*.469,.075)
       for(let n=0;n<4;n++)b.box('wood',D,xw,y+h*(.222+.148*n),pane+.059*s,wide*1.04,.066,.079)
     }
   }
   roof(b,x,y+h,0,w,d,3.16,w*.52,N,1)
   if(x<0){
     frame(b,x,y+h+2.163,0,14.3,12.601,4.563,3,2,true,1,R)
     roof(b,x,y+h+6.721,0,16.5,13.303,3.25,6.341,BLUE,1)
   }
   for(let s of S)for(let i=-2;i<3;i++){
     let p=[x+i*w*.16,y+h*.643,s*d*.36]
     b.orb('fire',tint(FIRE,2.24+.493*sin(x*i)),...p,.392,.491,.392,12,7)
     b.lights=b.lights||[]
     b.lights.push([...p,1.14,.35+.088*sin(x*i)])
     for(let f of [-.43,.43])b.post('gold',BZ,...add(p,[0,f-.047,0]),.264,.096,9)
     b.post('wood',D,...add(p,[0,.286,0]),.044,h*.282,7)
   }
 }
 // The prow fades into an antlered chiwen casting. Separated jaw and whiskers.
 scroll(b,BZ,[[37,7,0],[48,10,0],[53,16,0],[55,22,0],[59,23.6,0]],t=>2.71-1.47*t,31,'gold',15)
 b.orb('gold',G,58.2,23.5,0,3.45,2.031,2.05,24,10)
 b.orb('gold',H,62,23.66,0,2.4,1.057,1.5,20,10)
 for(let s of S){
   scroll(b,G,[[58,23.4,s*1.22],[55,26,s*2.366],[51,27.4,s*3.66],[48,30,s*4.211]],t=>.789-.717*t,28)
   scroll(b,H,[[52.67,26.8,s*3.1],[51.6,30,s*3.71],[50.2,31.4,s*4.207]],t=>.588-.573*t,17)
   scroll(b,BZ,[[56,22,s*.32],[59,21,s*1.211],[63,21.48,s*1.161],[64,22.13,s*.754]],t=>.742-.555*t,17)
   b.orb('glaze',N,59.35,24.13,s*1.745,.951,.546,.436,23,11)
   b.orb('gold',G,59.51,24.18,s*2.013,.547,.413,.287,22,12)
   knot(b,tint(GL,1.771),[59.68,24.16,s*2.236],.287,'fire',14)
   scroll(b,H,[[60.97,24.25,s*1.47],[59.52,24.61,s*2.2],[57.81,25.12,s*2.33],[56.46,26.18,s*2.24],[55.381,26.56,s*2.05]],t=>.381*(1-t)+.163*sin(PI*t),29)
   scroll(b,G,[[61.41,22.818,s*1.38],[59.42,22.47,s*2.28],[57.14,22.96,s*2.34],[55.1,24.231,s*3.14],[53.01,24.768,s*2.776]],t=>.174+.406*sin(PI*t),25)
   b.orb('glaze',D,63.382,24.062,1.063*s,.341,.177,.291,15,8)
   for(let i=0;i<4;i++)b.tube('stone',J,[[62.704-i*.831,22.823,s*1.02],[62.905-i*.822,22.386-(i===0?.616:0),s*1.019]],[.196,.013],9,true)
   for(let i=0;i<3;i++)scroll(b,G,[[59.7-i*.85,22.327,s*1.384],[58.863-i,21.22,s*2.67],[56.78-i*1.3,19.99-i*.232,s*3.418],[54.17-i*1.45,20.81-.91*i,s*4.003]],t=>.37-.319*t,22)
   for(let i=0;i<7;i++)scroll(b,G,[[56-i*.927,22-i*1.18,s*1.84],[52-i*.937,22.17-i*1.24,s*2.23],[49-i*1.09,23.74-i*1.191,s*3.016]],t=>.846-.802*t,17)
   scroll(b,G,[[62.77,23,s*1.27],[61,21,s*5.56],[49.25,14.95,s*8.71],[39.11,15.7,s*9.39],[34.67,18.71,s*10.81],[36,19.72,s*10.7]],t=>.376-.297*t,35)
 }
 for(let j=0;j<3;j++){
   let p=[-39.6-2.673*j,9.08+2.032*j,0]
   scroll(b,BZ,[p,add(p,[-7,4,0]),add(p,[-12.21,13.76,0]),add(p,[-16.22,15.14,0])],u=>1.44-1.401*u,26)
 }
}
// All placement is resolved on the same rising plank surface as keel().
function hands(b){
 const coat=[0xb95130,0x396277,0x244449,0x744029,0x71553a,0x253d50]
 const boards=x=>{
   const u=(x-4.491)/(83.2+18*.999)+.5
   return -6.53+11.19*.999+7.53*pow(abs(2*u-1),3.3)+5*pow(u,10)
 }
 const cloth=0xcca575,dim=0x302323
 for(let [i,[x,z,heading]] of [[34.83,4.74,-1.37],[31.733,5.51,.52],[15.16,6.21,-.87],[12.75,-6.722,1.56],[-10.423,6.883,1.38],[-29.481,5.693,-.317]].entries()){
    let y=boards(x),c=coat[i],s=i%2===0?1:-1
    mapped(b,[x,y+.012,z],[0,heading,0],.98+.058*sin(i*1.418),()=>{
     for(let k of S){
       const q=k*.097
       b.orb('wood',0x281b18,q,.071,q-.02,.083,.068,.151,9,6)
       b.tube('wood',0x403334,[[q,.087,q],[q,.439,.14*q],[q,.851,0]],[.063,.117,.127],10)
     }
     b.tube('wood',c,[[0,.219,.04],[0,.692,.008],[0,.944,0],[.013,1.216,-.011],[.032,1.339,-.011]],[.286,.213,.172,.205,.179],16,true)
     b.post('wood',dim,0,.907,0,.195,.084,14)
     b.post('gold',BZ,0,.977,0,.196,.021,16)
     for(let k of S){
        let up=k===s && i%3!==1
        const palm=up?[.146*k,1.47,-.294]:[.139*k,.904,-.227]
        const elbow=[.269*k,up?1.205:.955,-.105]
        b.tube('wood',c,[[.132*k,1.289,.0],elbow,palm],[.098,.125,.083],11,true)
        b.orb('wood',0x9c5c37,...palm,.056,.064,.071,11,7)
     }
     b.orb('wood',0xc69060,.018,1.528,-.047,.122,.163,.127,14,9)
     b.orb('wood',0x281a1a,.017,1.611,-.022,.126,.096,.133,13,9)
     b.orb('wood',dim,.029,1.714,.003,.071,.083,.077,12,8)
     if(i===0||i===4)b.tube('wood',cloth,[[0,1.607,-.048],[0,1.741,-.061],[0,1.825,-.066]],[.35,.131,.044],18,true)
     b.tube('wood',cloth,[[.23,1.295,.083],[.05,1.131,-.183],[-.167,1.29,-.108]],[.024,.049,.03],8,true)
    })
 }
 for(let [x,z,count] of [[36.14,2.83,6],[26.1,5.662,5],[13.19,4.17,7],[-12.426,5.398,4],[-19.43,-6.17,4]]){
    const rope=0xa4774c
    for(let i=0;i<count;i++){
      const strand=t=>{
        const a=TAU*t,w=.523+.028*sin(3*a+i)+.026*i
        const X=x+w*cos(a)*1.441
        return [X,boards(X)+.051+.086*i+.022*sin(2*a+.3*i),z+w*sin(a)]
      }
      pipe(b,'wood',tint(rope,.61+.347*i/count),strand,.052,37,7)
    }
    const H=boards(x)
    b.post('wood',0x4d2c1a,x,H-.071,z,.16,.98,13,.132)
    b.post('gold',BZ,x,H+.84,z,.237,.14,13)
    const u=Math.round(((x-1.16-4.5)/101.2+.5)*40)/40
    const ax=(u-.5)*101.2+4.5,ah=boards(ax)+1.447
    const span=.042+.958*pow(max(0,sin(PI*u)),.627)*(1.13-.221*u)
    const az=Math.sign(z)*(.3+9.725*span*.963),m=az-z
    scroll(b,rope,[[x,H+.664,z],[x-.513,H+.427,z+m*.31],[ax-.266,ah-.248,z+m*.85],[ax,ah,az]],.041,28,'wood',7)
    pipe(b,'wood',rope,t=>[ax+.197*cos(TAU*t*2.3),ah-.314+.329*t,az+.197*sin(TAU*t*2.3)],.053,39,7)
 }
}
function vanes(b){
  b.lights=b.lights||[]
 // Six fore-and-aft hinges sit below the deck. Each carries individually
 // feathered celadon vanes with bronze spars, tapering rather than a flat wing.
 for(let s of S){
  for(let j=0;j<3;j++){
    let root=[25,5,-23][j],len=[31,33,27][j]
    let socket=[root,2.38,8.182*s]
    knot(b,BZ,socket,2.63,'gold',18)
    for(let v of S)arc(b,G,add(socket,[0,.7*v,.76*s]),2.47,.32,2,'gold',0,TAU,34)
    for(let i=0;i<6;i++){
      let k=i/5,alpha=.114*i,dx=14+j*9+19.62*k,dz=len*(1-k*.517),dy=[4.81,11.14,19.77][j]+k*2.64
      const P=(u,v=0)=>{
       let w=pow(max(.0001,sin(PI*(.082+.9178*u))),.686)*(.96-.23*u)
       let V=v*w
       return [root-7*k-u*dx+V*2.413+5.331*sin(PI*u),
          2.157+dy*(u**2)-1.831*sin(PI*u)+.617*(1-v*v)*w+.41*k+.589*V,
          s*(6.528+u*dz+V*1.749+4.873*sin(PI*u))]
      }
      for(let face of S)loft(b,'glaze',(u,v)=>tint(i%2===0?0x418786:0x285f6c,.89+.23*u),(u,v)=>add(P(u,2*v-1),[0,-(face+1)*.121,0]),39,7,{rev:s*face<0,uv:[4,1]})
      for(let v of [-1,0,1]){
         pipe(b,'gold',v?G:BZ,t=>P(t,v),t=>(v?.247:.395)*(.27+1.16*(1-t)),37,7,true)
      }
      // Recessed vitreous inlay and short pools of reflected cool light.
      const strength=.321+.253*pow(cos(i*1.47+j*.914+s*.361),2)
      const filament=t=>add(P(.271+t*(.657-.033*i),.816),[0,.149,0])
      pipe(b,'fire',tint(GL,strength),filament,t=>.032+(.044+.027*sin(i*2.638+.19*j))*pow(sin(PI*t),.781),33,6)
      for(let f of [.18,.532,.798]){
        const p=filament(f)
        b.lights.push([...p,1.07,.121])
        knot(b,BZ,add(p,[0,-.063,0]),.137,'gold',9)
      }
      knot(b,G,P(.53,0),.418,'gold')
    }
    for(let v of [-1,1])scroll(b,BZ,[[root+v*3,-1,6*s],[root+v*4,2,10*s],[root+v*4.17,3.7,14*s],[root-5+v*4.31,2.3,22*s]],t=>.779-.638*t,29)
  }
  for(let j=0;j<3;j++){
    let root=[-31,4.2+1.54*j,s*(4.9+j*.51)]
    scroll(b,G,[root,[-43,9+3.31*j,5.3*s],[-52,12.86+4.76*j,s*(6+j*2.34)],[-68-j*2.7,17.2+5.91*j,s*(11+j*3.7)]],t=>1.176-1.131*t,32)
  }
 }
 for(let x of [-24,0,21]){
   let p=[x,-5.746,0]
   for(let r of [4.32,6.54,7.56]){
     arc(b,r===6.54?GL:G,p,r,r>7?.49:.306,1,r===6.54?'fire':'gold',0,TAU,54)
   }
   b.post('glaze',Q,x,-9.781,0,.261,4.61,20,4.62);knot(b,GL,[x,-9.044,0],.845,'fire',10)
   for(let i=0;i<8;i++){
    let a=i*PI/4
    scroll(b,BZ,[add(p,pt(a,2,-2.41)),add(p,pt(a,6,-1.279)),add(p,pt(a,7.81,0)),add(p,pt(a,6.68,5.71))],.298,12)
   }
 }
}
export function airship(scene,updates){
 let g=group(scene,'凌霄 · 六翼古云舸'),b=new B(20146)
 keel(b);hands(b);vanes(b)
 const keelGroup=b.flush(g,'宝船 · 羽翼龙骨')
 keelGroup.traverse(mesh=>{
    if(!mesh.material?.isMeshStandardMaterial)return
    const m=mesh.material.clone()
    m.userData.starcutter=true
    mesh.material=m
 })
 // A pair of counter-turning tail rotors with shrouds, spokes and a crystal shaft.
 for(let s of S){
   for(let j of S)scroll(b,BZ,[[-27,3,j*1.3+s*6],[-36,5.272,j*1.4+s*10.361],[-43,9+j*4.441,s*14.88]],t=>1.043-.467*t,21)
   let p=[-43,9,s*14.88]
   band(b,'gold',BZ,p,0,8.443,1.13,3.04,84)
   for(let u of S)arc(b,G,add(p,[u*1.63,0,0]),8.63,.331,0,'gold',0,TAU,88)
   arc(b,GL,add(p,[-1.06,0,0]),7.828,.143,0,'fire',0,TAU,88)
   b.flush(g,'轮机 · 风筒')
   for(let i=0;i<9;i++){
    const f=(t,v)=>{let a=t*.687+i*TAU/9+v*(.245+.252*t),r=1.106+t*6.513;return [v*.674-.271,cos(a)*r,sin(a)*r]}
    loft(b,'gold',G,f,16,3,{rev:s<0,uv:[1,1]})
    pipe(b,'gold',H,t=>f(t,0),t=>.37-.247*t,12,7)
   }
   knot(b,Q,[0,0,0],2.22,'glaze',20)
   let m=b.flush(g,'轮机 · 叶轮');m.position.fromArray(p)
   updates.push(t=>m.rotation.x=s*(.872*t+.317))
 }
 // Engine shrouds and both counter-rotors have their own rigid coordinates.
 // Keep the shared city materials intact. Only the original hull has cabin fill.
 g.traverse(mesh=>{
   if(!mesh.material?.isMeshStandardMaterial||mesh.material.userData.starcutter)return
   const m=mesh.material.clone()
   m.userData.rigidMachine=true
   mesh.material=m
 })
 channel(g)
 return g
}
