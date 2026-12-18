// The same streamwise coordinates describe the rock bed, the eroded banks,
// the exposed islets and the moving sheet. x0 is distance from the river centre.
// r=0 is below the surface of the river and r=1 lies inside the cloud sea.
import {river,width,smooth,rng} from './world.js'
const {sin,cos,abs,max,min,floor,pow,sqrt,exp}=Math
const streamX=river(1800),half=width(1800)*.5
const gen=rng(4681311),field=Float32Array.from({length:65536},()=>gen()*2-1)
function n(x,y,f=1,s=0){
 x=x/f+s;y=y/f+2.77*s
 const i=floor(x),j=floor(y),t=smooth(x-i),z=smooth(y-j)
 const q=(a,b)=>field[(a&255)+256*(b&255)]
 return (1-z)*((1-t)*q(i,j)+t*q(i+1,j))+z*((1-t)*q(i,j+1)+t*q(i+1,j+1))
}
const step=(a,b,v)=>smooth((v-a)/(b-a))
const belt=(x,rx,c)=>exp(-(((x-c)/rx)**2))
const mix=(a,b,t)=>a+(b-a)*t
// Cavities run obliquely through the headwall. Exposed ribs connect
// neighbouring terraces and determine exactly where a stream is divided.
export function traverse(x0,r){
 const s=x0/half,a=abs(s),edge=1-step(.94,2.03,a)
 const ridge=n(x0,28,68,82),band=n(x0,45,111,2)
 const tongue=sin(x0*.022+1.8)+.47*sin(x0*.064)
 const first=.106+.042*ridge+.012*sin(.093*x0)
 const next=.389+.071*band+.037*ridge
 const last=.667+.069*n(x0,8,117,38)
 const d1=step(first,first+.143,r),d2=step(next,next+.152,r),d3=step(last,last+.297,r)
 const hi=sin(Math.PI*d1),mid=sin(Math.PI*d2),lo=sin(Math.PI*d3)
 const launch=max(hi,mid,lo)
 const h1=32.43+18.4*ridge+7.1*tongue+24*belt(x0,48,-126)
 const h2=78.27+31.19*band+14.53*tongue+63*belt(x0,77,162)
 const s0=step(.015,.56,r),s1=step(.367,.83,r)
 const fan=s0*.328+s1*.36
 const shift=(5.71*sin(.018*x0+r*6)+2.42*cos(.037*x0-12*r))*s0
 const x=streamX+x0*(1.+fan*edge)+shift+33.1*r*r
 const y=-.46-d1*h1-d2*h2-d3*(411.+96.*ridge)-17.61*r*r-7.431*r
 const z=1781.82+edge*(368*r-40*d1-25*d2-11*d3)+16.4*r*band+9.76*r*tongue
 // A dark band of schist divides several lighter pockets of travertine.
 const t=r*531,k=x0+13*n(x0,t,56,57)+3.8*n(x0,t,23,36)
 const seam=n(k,t*.21,42,121),fissure=n(k,t*.14,17.3,5)
 const width=1.-step(.913,1.02,a)
 const fork=1.28*belt(k,32,-243)*step(.09,.26,r)+1.31*belt(k,25,-62)*step(.242,.39,r)
             +1.31*belt(k,32,67)*(1.-step(.391,.51,r))+.947*belt(k,13,31)*step(.53,.67,r)
             +1.26*belt(k,13,222)*step(.07,.23,r)+1.18*belt(k,27,286)*step(.36,.52,r)
 const shoal=seam*.786+fissure*.472+ridge*.192+fork*.806
 const hard=step(.174,.796,shoal)
 const strength=1.-step(.291,.878,shoal)
 const cover=step(.83,1.12,a+seam*.13)
 const spread=step(.001,.173,r)
 const shelf=step(.09,.44,r)
 const dy=-7.-(.28+.85*edge)*launch*19.47+(16.4+47.6*shelf)*hard
 const rise=(dy+cover*(47.+.811*h1+41.73*d2))*spread-5.522*(1.-spread)
 const distance=t+3.42*n(x0,t,31,36)
 return {x,y,z,x0,r,rise,edge,width,k,hard,launch,hi,mid,lo,shoal,strength,cover,fissure,ridge,distance}
}
export function bedAt(x0,r){
 const u=traverse(x0,r),t=u.distance
 const rough=n(x0,t,12,3),fine=n(x0+.284*t,t,4,42)
 const split=(3.21*n(x0-t*.126,t*.416,21,34)+1.33*rough+.613*fine)
 const edge=step(1.29,2.031,abs(x0)/half)
 const bedY=u.y+u.rise+.539*split+2.12*rough+1.17*fine
 // Tier buttresses key into the original cliff. At the sides they recede
 // into the rock before there is a visible boundary to the new grid.
 return {...u,xx:u.x+split,yy:mix(bedY,-38.-r*611.,edge),zz:u.z+1.689*split-7.31*u.launch-3.-246.*edge-7.8*fine*u.launch}
}
export function fillTerraces(grove,stone){
 const r=rng(3431254)
 // Closed upper beds and downstream buttresses built on one survey.
 const cols=594,rows=157
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x0=(i/(cols-1)-.5)*1346.72,R=j/(rows-1),u=bedAt(x0,R)
    const moss=step(7.,22.,u.rise)*(.4+.41*r())*(1.-u.launch)
    const shade=.737+.149*u.ridge+.109*u.fissure+.175*r()
    const wet=step(-9,19,u.rise)
    stone(u.xx,u.yy,u.zz,shade*(.106+.17*wet-.123*moss),shade*(.121+.148*wet-.108*moss),shade*(.117+.121*wet-.146*moss))
 }
 // Isolated trees prefer the shallow shoulders above the high-water mark.
 for(let k=0;k<7620;k++){
    const a=(r()-.5)*969,R=.029+r()*.754,u=bedAt(a,R)
    if(u.rise<2.16||u.launch>.582||u.yy< -295)continue
    const size=1.81+pow(r(),1.45)*11.32
    if(k%3!==2)grove.slab(u.xx,u.yy-.19*size,u.zz,.98*size,size,size*.762,.16)
    if(k%7<2||u.rise<8.13)continue
    if(k%7===2&&u.rise>15.1)grove.pine(u.xx,u.yy-.42,u.zz,8.5+r()*16.1,false)
    else if(k%3===1)grove.scrub(u.xx,u.yy+size*.18,u.zz,.07,.17,.86,false)
 }
 return [cols,rows]
}
