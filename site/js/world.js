export const sat=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=sat(t),t*t*(3-2*t))
export function river(z){
 if(z>240) return smooth((z-240)/420)*(280*Math.sin((z-230)/295)-.12*(z-240))
 if(z< -180) return smooth((-z-180)/490)*(328*Math.sin((-z-225)/278)+.048*z)
 return 0
}
export function width(z){
 return 150+smooth((Math.abs(z)-240)/510)*(96+47*Math.sin(z/140)+45*Math.cos(z/91))+smooth((z-1200)/580)*370
}
export const bank=(z,sign)=>river(z)+sign*width(z)*.5;
export function rng(s=1){return ()=>((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296}
export const lake=[1180,890.2,-2050]
// Streamwise gravel bars at the rim. Shared positions drive the blocking
// rock, the shoal spray field and downstream branches of the cataract.
export const shallows=[
  [-.388,1485,11,35,4.81],[-.226,1566,13,43,4.16],[.288,1554,21,50,7.7],
  [.29,1615,32,46,9.8],[-.343,1657,24,42,6.37],[-.061,1663,15,42,2.89],[.086,1712,25,44,5.71],
  [-.224,1736,27,65,8.1],[.377,1714,42,63,8.6],[-.401,1756,19,57,5.1],
  [.259,1791,18,50,5.71],[-.036,1784,15,43,4.01]
].map(([u,z,w,l,h])=>[river(z)+u*width(z),z,w,l,h])
