import fs from "node:fs"
import {HDRLoader} from '../decode.mjs'
import {FloatType} from '../site/lib/three.module.js'
import {rng} from '../site/js/world.js'
const file=fs.readFileSync('site/data/dawn.hdr')
const {width:w,height:h,data:rgb}=new HDRLoader().setDataType(FloatType).parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
const width=512,height=256,S=w/width
let pk=0,px=0,py=0
let p=new Float32Array(width*height*4),q=new Float32Array(256**2)
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let i=(x+y*w)*4, k=(Math.floor(x/S)+Math.floor(y/S)*width)*4
 let nd=rgb[i+1];if(nd>pk){pk=nd;px=x/w;py=1-y/h}
 for(let j=0;j<3;j++)p[k+j]+=Math.min(6.5,rgb[i+j])/(S*S)
 p[k+3]=1
}
let rnd=rng(55491)
for(let i=0;i<65536;i++)q[i]=Math.floor(rnd()*255)/255
fs.writeFileSync('gi/horizon.bin',p);fs.writeFileSync('gi/skykey.bin',q)
console.log({w,h,pk,px,py})
