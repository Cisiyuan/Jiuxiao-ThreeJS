import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { DataUtils } from '../site/lib/three.module.js';
// Public display LUT. Same log input grid as gi/display.py. Output is sRGB.
const buf = Buffer.alloc(65**3*8);
const input = i => (2**(13*i/64)-1)/126;
let offset=0;
for(let b=0;b<=64;b++) for(let g=0;g<=64;g++) for(let r=0;r<=64;r++){
 const rgb=[r,g,b].map(input);
 const peak=Math.max(...rgb);
 const scale=1.1/(1+1.1*peak);
 for(const x of rgb){
  const v=0.72*(x*1.1/(1+x*1.1))+0.28*x*scale;
  const s=v<=0.0031308?12.92*v:1.055*v**(1/2.4)-0.055;
  buf.writeUInt16LE(DataUtils.toHalfFloat(s),offset);offset+=2;
 }
 buf.writeUInt16LE(0x3c00,offset);offset+=2;
}
writeFileSync('site/data/agx.lut',gzipSync(buf));

