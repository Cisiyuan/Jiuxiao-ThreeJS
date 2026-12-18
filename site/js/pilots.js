import * as T from 'three'
import {court} from './corona.js'
import {mill} from './dial.js'
import {skyport} from './aquila.js'
import {airship} from './ark.js'
import {whale} from './leviathan.js'
import {herons} from './cranes.js'
import {group} from './metier.js'
const PI=Math.PI,{sin,cos}=Math
export function trace(k,t){
 if(k==='B'){
  let d=t-22.75
  return [-497+d*13.237,452+.72*d+.79*sin(d*.46),-1015-d*6.65,.465]
 }
 if(k==='A'){
  let d=t-34
  // The escort glides below the whale instead of intersecting its jaw.
  const smooth=u=>(u=Math.min(1,Math.max(0,u)),u*u*(3-2*u))
  const drop=smooth((t-40.)/9.19)*(1.-smooth((t-55.06)/9.27))
  let route=[571+36.8*d+13.*drop,1395+d*16.88+9.44*sin(d*.371)-drop*161.12,-1764-21.1*d-4.13*sin(.464*d),.522+.034*cos(d*.464)]
  // Leave the ascent after the prow close-up. Round the celestial disc
  // on a banked course, then climb back into the escort formation.
  if(t>39&&t<58.5){
    const u=t-46,approach=smooth((t-39)/4.5)*(1-smooth((t-48.5)/10.))
    const arc=[893+19.56*u,1363-2.7*u+.48*u*u,-2323-23.6*u,.881+.041*sin(u*.483)]
    return route.map((x,i)=>x+(arc[i]-x)*approach)
  }
  return route
 }
 let d=t-52
 return [1412-59.71*d,1627+83*sin(.392*d+.14)+11.74*d,-1864-1.61*(d-3.4)**2,PI+.187-.048*d]
}
export function aboard(k,t,offset){
 let [x,y,z,a]=trace(k,t),[dx,dy,dz]=offset
 return [x+dx*cos(a)+dz*sin(a),y+dy,z-dx*sin(a)+dz*cos(a)]
}
export function procession(scene){
 const updates=[]
 let dynamics=group(scene,'三界 · 云舟鹤阵')
 let ship=airship(dynamics,updates),spirit=whale(dynamics,updates),flock=herons(dynamics,updates)
 spirit.scale.setScalar(2.19)
 const solid=group(scene,'上下两界 · 天工司')
 mill(solid,updates);skyport(solid,updates);court(scene,updates)
 return (original,cam)=>{
   let t=cam.userData.flightTime??original
   for(let update of updates)update(t,cam)
   for(let [k,o]of [['A',ship],['B',flock],['W',spirit]]){
     let [x,y,z,a]=trace(k,t)
     o.position.set(x,y,z);o.rotation.order='YXZ';o.rotation.y=a
     if(k==='W'){
       o.visible=t>=28.91&&t<=69.5
       o.rotation.z=.092+.146*cos(.392*(t-52)+.141);o.rotation.x=-.302+.212*sin(t*.431)
     }
     if(k==='A'){
       o.visible=t>4&&t<77.46
       o.rotation.z=.046+.024*cos(t*.592);o.rotation.x=.086*sin(.579*t)
     }
     if(k==='B')o.visible=t>16&&t<34
   }
 }
}