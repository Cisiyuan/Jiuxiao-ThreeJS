"""Sample the display transform from an installed Blender OCIO config.
Log-shaped axes, RGB input in scene linear Rec.709, sRGB output already encoded.
"""
import argparse, gzip, os
from pathlib import Path
import numpy as np
import PyOpenColorIO as o
p=argparse.ArgumentParser()
p.add_argument("--config",default=os.getenv("OCIO"))
p.add_argument("--look",default="AgX - Medium High Contrast")
p.add_argument("--target",default="site/data/agx.lut")
args=p.parse_args()
if not args.config: p.error("Pass --config or set OCIO")
cfg=o.Config.CreateFromFile(args.config)
src=cfg.getColorSpace("scene_linear").getName()
display=o.DisplayViewTransform(src=src,display="sRGB",view="AgX")
fx=o.GroupTransform()
if args.look:fx.appendTransform(o.LookTransform(src=src,dst=src,looks=args.look))
fx.appendTransform(display)
pipe=cfg.getProcessor(fx).getDefaultCPUProcessor()
N=65
x=np.expm1(np.linspace(0.,13.,N)*np.log(2.))/126.
g=np.stack(np.meshgrid(x,x,x,indexing="ij")[::-1],axis=-1).astype('f4').reshape(-1,3)
pipe.applyRGB(g)
grid=np.clip(g,0.,1.).reshape(N,N,N,3)
p=np.ones((N,N,N,4),'<f2')
p[:,:,:,:3]=grid
Path(args.target).write_bytes(gzip.compress(p.tobytes(),6,mtime=0))
print("View",src,"AgX",args.look,"sRGB",grid.min(),grid.max())
gray=np.array([[x]*3 for x in (0,.001,.01,.03,.05,.1,.18,.36,.7,1.,2.,5.,10.,25.,65.)],'f4')
pipe.applyRGB(gray)
print("grey",np.round(gray[:,1]*255,1))
# Validate trilinear interpolation independently of the OCIO processor.
v=np.random.default_rng(130).random((100000,3),dtype='f4')*63.999
i=np.floor(v).astype(np.int32);f=v-i
lin=np.ascontiguousarray(np.expm1(v/64.*13.*np.log(2.))/126.,'f4')
pipe.applyRGB(lin)
res=np.zeros_like(lin)
for d in range(8):
    b=np.array([d&1,(d>>1)&1,d>>2])
    R,G,B=(i+b).T
    w=np.where(b,f,1-f).prod(1)
    res+=w[:,None]*p[B,G,R,:3]
err=np.abs(res-np.clip(lin,0.,1.))*255
print('sRGB difference in 8-bit values',np.percentile(err,[50.,95.,99.,99.9,100]),'mean',err.mean())