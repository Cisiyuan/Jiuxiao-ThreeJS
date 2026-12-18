import * as T from 'three'
export const shots=[
 ['万里仙都','河山初霁',0,12,[
 [-1220,750,1620,-125,653,-960,55],[-760,565,1190,-187,489,-840,55],[-345,392,830,-94,418,-605,56]]],
 ['人间望仙境','烟火水市',12,30,[
 [-60.5,3.1,52,-64,3.6,31,58],[-61.4,2.66,26,-59.7,6.1,4,60],[-61.6,2.37,-3,-57.7,6.72,-25,59],[-60.2,2.9,-33,-54,8.75,-56,56]]],
 ['云桥入山','青崖古道',30,46,[
 [-785,486,-999,-376,440,-1381,52],[-654,465,-1042,-321,436,-1372,52],[-479,461,-1097,-232,431,-1370,51]]],
 ['天河渡虚','云上行舟',46,61,[
 [1815,1437,-2210,941,1282,-2293,53],[1460,1477,-2390,892,1328,-2265,49],[1151,1489,-2362,818,1360,-2322,54]]],
 ['九天之上','玉阙金庭',61,77,[
 [667,2010,-2015,-305,1730,-3380,47],[430,1960,-2340,-233,1730,-3450,48],[132,1806,-2750,-248,1780,-3460,42],[53,1817,-2850,-187,1790,-3490,42]]],
 ['万川归海','云瀑长歌',77,90,[
 [415,366,2610,-320,14,1710,52],[-30,545,3000,-413,17,1502,49],[-629,760,3420,-296,9,911,47]]]
]
function interp(points,s){const u=Math.min(.9999999,Math.max(0,s))*(points.length-1),i=Math.floor(u),a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(i+2,points.length-1)],x=u-i
 return b.map((v,j)=>v+.5*x*(c[j]-a[j]+x*(2*a[j]-5*v+4*c[j]-d[j]+x*(3*(v-c[j])+d[j]-a[j]))))}
export function pose(t,camera,body=true){
 const i=shots.findIndex((p,j)=>t<p[3]||j===5),[,,start,end,pts]=shots[i],u=(t-start)/(end-start),[x,y,z,tx,ty,tz,fov]=interp(pts,u);
 camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
 if(body){camera.rotateZ(Math.sin(t*1.6)*.0008);camera.rotateX(Math.sin(t*1.21+.8)*.00055)}
 camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();return i
}