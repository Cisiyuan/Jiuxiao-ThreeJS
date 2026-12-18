import * as T from 'three'
// The local map follows the six camera regions and resolves small brackets.
// This second, fixed solar projection covers the whole basin. It records real
// occluder depth once; no world-space image or view-dependent backdrop is used.
export function wideSun(renderer,scene,sun,quality,uniforms){
 const N=Math.min(renderer.capabilities.maxTextureSize,[3072,5120,8192][quality])
 const depth=new T.DepthTexture(N,N,T.UnsignedIntType)
 depth.name='云岭与都城 · 日光纵深'
 depth.magFilter=depth.minFilter=T.LinearFilter
 depth.compareFunction=T.LessEqualCompare
 const target=new T.WebGLRenderTarget(N,N,{format:T.RedFormat,type:T.UnsignedByteType,depthTexture:depth,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const center=new T.Vector3(-95,908,-1240),cam=new T.OrthographicCamera(-3850,3850,3310,-3310,1,22401)
 cam.position.copy(center).addScaledVector(sun,10400);cam.lookAt(center);cam.updateMatrixWorld(true);cam.layers.set(29)
 const transform=new T.Matrix4().set(
  .5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1
 ).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
 const cell=new T.Vector3(1/N,7700/N,1/22400)
 const depthOnly=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 Object.assign(uniforms,{worldSunDepth:{value:depth},worldSunProjection:{value:transform},worldSunCell:{value:cell}})
 let valid=false
 return function update(){
   if(valid)return
   const old=scene.overrideMaterial,sh=renderer.shadowMap.enabled
   const out=renderer.getRenderTarget(),oldBackground=scene.background,marked=[]
   try{
     scene.traverse(o=>{
       if(!o.isMesh||!o.geometry||!o.castShadow||o.material.transparent||o.material.isShaderMaterial||/行者|白龙|丹顶|虬须|纱灯|鹤群|漕舟|乌篷|远舟/.test(o.name))return
       if(o.layers.isEnabled(29))return
       marked.push(o);o.layers.enable(29)
     })
     scene.overrideMaterial=depthOnly;scene.background=null
     renderer.shadowMap.enabled=false
     renderer.setRenderTarget(target)
     renderer.clear(true,true,true)
     renderer.render(scene,cam)
     valid=true
   }finally{
     for(let o of marked)o.layers.disable(29)
     renderer.setRenderTarget(out)
     renderer.shadowMap.enabled=sh
     scene.overrideMaterial=old;scene.background=oldBackground
   }
 }
}
export const horizonTest=`
 uniform sampler2DShadow worldSunDepth;
 uniform mat4 worldSunProjection,nearSunProjection;
 uniform vec3 worldSunCell;
 float wideVis(vec3 P,vec3 N){
    float texel=worldSunCell.x;
    vec3 nearUV=(nearSunProjection*vec4(P,1.)).xyz;
    float nearDist=max(max(abs(nearUV.x-.5),abs(nearUV.y-.5)),abs(nearUV.z-.5));
    float w=smoothstep(.344,.494,nearDist);
    if(w<.001)return 1.;
    float mil=worldSunCell.y;
    vec3 q=(worldSunProjection*vec4(P+N*mil*.737,1.)).xyz;
    w*=1.-smoothstep(.434,.497,max(abs(q.x-.5),abs(q.y-.5)));
    if(w<.001)return 1.;
    q.z-=(.324+.427*(1.-max(0.,dot(N,solarVec))))*mil*worldSunCell.z;
    vec2 s=vec2(.815,.374)*texel;
    float test=texture(worldSunDepth,q)*.264;
    test+=.184*(texture(worldSunDepth,q+vec3(s,0.))+texture(worldSunDepth,q-vec3(s,0.)));
    s=vec2(s.y,-s.x);
    test+=.184*(texture(worldSunDepth,q+vec3(s,0.))+texture(worldSunDepth,q-vec3(s,0.)));
    return mix(1.,.054+.946*test,w);
 }
`
