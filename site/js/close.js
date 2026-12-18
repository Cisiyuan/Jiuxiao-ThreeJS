import * as T from 'three'
import {pose} from './route.js'
import {river} from './world.js'
const {sin}=Math
const X=river(-1350),Z=-1345.1
const shotKeys=[
 {start:504,end:720,area:1,focus:[-66.714,5.539,13.827],aperture:3.15,
 points:[
 [-66.615,5.192,18.881, -66.532,5.544,13.83,25.96],
 [-65.619,5.413,18.24, -66.558,5.544,13.827,25.306],
 [-64.734,5.684,17.547, -66.453,5.507,13.827,24.58]]},
 {start:936,end:1152,area:2,focus:[X,367.17,Z],aperture:4.1,
 points:[
 [X-57.53,353.82,Z+63.79, X+13.842,368.296,Z,37.74],
 [X-30.77,366.087,Z+74.321, X+9.378,368.76,Z,37.98],
 [X-.571,375.996,Z+76.173, X+6.216,369.15,Z,38.19]]},
 {start:1440,end:1656,area:4,focus:[-100,1984.4,-3490],aperture:4,
 points:[
 [-182.273,2018.07,-3161.26, -100.,1966.929,-3490.,35.38],
 [-116.042,1993.93,-3161.848, -100.,1968.665,-3490.,34.93],
 [-49.864,1971.261,-3178.432, -100.,1971.749,-3490.,35.25]]}
]
const look=new T.Vector3()
function insert(t,camera,editFrame){
 const f=editFrame,key=shotKeys.find(o=>f>=o.start&&f<o.end);
 if(!key)return {ix:pose(t,camera)}
 const u=(f-key.start)/(key.end-key.start)
 // Quadratic through the midpoint. The dolly eases but never stops at either cut.
 const k=u+.086*u*(1-u)*(2*u-1)
 const [a,b,c]=key.points
 const [x,y,z,X,Y,Z,F]=a.map((v,j)=>v+(4*b[j]-3*v-c[j])*k+2*(c[j]+v-2*b[j])*k*k)
 camera.position.set(x,y,z)
 camera.lookAt(X,Y,Z);camera.rotateZ(.0008*Math.sin(1.37*t))
 camera.fov=F;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const focus=look.fromArray(key.focus).distanceTo(camera.position)
 return {ix:key.area,focus,aperture:key.aperture}
}

import {cutAt,shots,fps} from './edit.js'
import {aboard} from './pilots.js'
import {railPoint} from './aquila.js'
const keys={
 3:[1,[7,3.72,-87, 51.6,8.2,-108.8,26.17],[19,6.44,-101, 51.3,8.84,-109.41,30.12]],
 4:[1,[-1,23.39,-67, 59.1,23.3,-111,43.8],[15,34.72,-52.21,63.21,29.4,-109.3,41.81]],
 5:[5,[83,117,2651,-73,-41,2128,42.2],[-136,167,2601,-98,-53,2168,41.3]],
 6:[2,[1.817,.584,3.819,-.326,.092,-.491,34.09],[.387,1.545,3.713,.036,.076,-.313,33.3],'B'],
 9:[3,[117,44.9,156, 5,11.11,0,32.33],[47,38.2,144, 1,9.27,0,34.62],'A'],
 10:[3,[109,32,57, 26,12.16,0,29.88],[78,17,45.48, 47,18.91,0,35.8],'A'],
 11:[3,[3196,2240,-104,1502,1695,-2900,40.86],[2741,2110,-474,1356,1568,-2820,42.246]],
 12:[3,[1186,1432,-2140,979,1371,-2226,45.5],[989,1394,-2125,921,1378,-2262,41.46]],
 13:[3,[245,-121,-515, 1,0,0,32.77],[111,-24,-438, -5,2,0,35.16],'W'],
 14:[3,[272,12,-171,124,-8,0,33.7],[189,30,-159,108,-12,0,36.37],'W'],
 15:[3,[2320,1946,-3625,1748,1744,-3371,51.37],[2050,1839,-3490,1415,1607,-3097,54.5]],
 17:[4,[1901,2256,-2550,1556,1688,-2630,48],[1674,2283,-2440,1440,1677,-2683,44]],
 18:[4,[2217,1937,-1901,1366,1821,-2812,47.93],[1921,1851,-2037,1088,1790,-3114,48.336]],
 20:[4,[838,2226,-1997, -218,1936,-3384,44.617],[438,2073,-2304,-177,1959,-3482,45.534]],
 21:[4,[-109,1714,-2706, -100,1871,-3490,51.7],[-91,1811,-2791,-100,1947,-3490,50.12]],
}
export function closeView(t,camera,frame){
 const seconds=frame/fps,i=cutAt(seconds),s=shots[i],u=(seconds-s[2])/(s[3]-s[2])
 camera.userData.flightTime=seconds;camera.userData.cutIndex=i
 if(i===1)return insert(t,camera,523+169*u)
 if(i===8)return insert(t,camera,964+160*u)
 if(i===19)return insert(t,camera,1455+174*u)
 if(i===16){
    let v=.543+.025*u
    let p=railPoint(v,1.722-2.054*u,2.537+u*3.219)
    let a=railPoint(v+.032,-.446-10*u,4.773+4.83*u*u)
    camera.position.fromArray(p);camera.lookAt(...a)
    camera.fov=54.31;camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {ix:4,focus:63,aperture:6.3}
 }
 if(!keys[i])return insert(t,camera,0)
 const [ix,start,end,track]=keys[i]
 let k=u+.098*u*(1-u)*(2*u-1)
 let p=start.map((x,j)=>x+(end[j]-x)*k)
 let q=p.slice(0,3),subject=p.slice(3,6)
 if(track){q=aboard(track,seconds,q);subject=aboard(track,seconds,subject)}
 camera.position.fromArray(q);camera.lookAt(...subject)
 camera.rotateZ(.001*sin(1.19*seconds)+.0036*sin(3.14*u))
 camera.fov=p[6];camera.updateProjectionMatrix();camera.updateMatrixWorld()
 return {ix,focus:look.fromArray(subject).distanceTo(camera.position),aperture:i===6?3.89:5.2}
}
