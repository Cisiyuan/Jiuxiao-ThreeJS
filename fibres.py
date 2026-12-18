"""Synthetic physical surface parameters for the harbour. No photographic sources."""
from pathlib import Path
from PIL import Image
import numpy as np
from numpy import sin,cos,exp,pi,sqrt,abs
P=Path(__file__).parent/'site'/'data'
rng=np.random.default_rng(377491)
def resize(n,m=None):
 global s,t,x,y
 s=n;t=m or s
 x,y=np.meshgrid(np.arange(s,dtype='f')/s,np.arange(t,dtype='f')/t)
def sat(u): return np.maximum(0,np.minimum(1,u))
def mix(a,b,u): return a+u*(b-a)
def n(w,h=None):
 h=h or w
 u,v=x*w,y*h
 ix,iy=u.astype(np.int32),v.astype(np.int32)
 u,v=u-ix,v-iy
 u=u*u*(3-2*u)
 v=v*v*(3-2*v)
 a=rng.standard_normal((h,w)).astype('f')
 b=np.roll(a,-1,axis=1)
 c,d=np.roll(a,-1,axis=0),np.roll(b,-1,axis=0)
 return mix(mix(a[iy,ix],b[iy,ix],u),mix(c[iy,ix],d[iy,ix],u),v)
def fb(w,h=None,k=5,a=.57):
 return sum(n(w*2**i,(h or w)*2**i)*a**i for i in range(k))
def export(name,col,b,r):
 for f,A in [('',np.stack(col,2)),('-rg',np.stack((b,r,r),2))]:
  a=(sat(A)*255+.5).astype('uint8')
  Image.fromarray(a).save(P/('pier-'+name+f+'.jpg'),quality=91,subsampling=0,optimize=True)
resize(1024)
def warp(im,q): return im[np.arange(t)[:,None],np.int32((x+q)*s)%s]
drift=.003*fb(9,2)+.0013*fb(22,7)
knots=0
for _ in range(13):
 u,v=rng.uniform(.04,.96,2)
 rr=((x-u)/.016)**2+((y-v)/.04)**2
 drift-=.9*(x-u)*exp(-rr*.3)
 knots+=exp(-rr*.9)
g=warp(fb(34,3,5,.7),drift)
lines=sin(2*pi*(72*(x+drift)+fb(8,3)*.4)+g*.35)
f=warp(fb(234,9,3,.84),drift)
grain=warp(n(700,12),drift)
crack=sat((warp(n(400,6),drift)+.35*g-1.8)*4)
grit=fb(160,k=3)
oxide=fb(8)
salt=sat(fb(11,6)+.35*f-1.48)
old=.75+.042*oxide+.053*g+.044*f+.026*lines+.047*grain+.03*grit-.33*crack-.35*knots
export('elm',[old+.09*salt,old+.15*salt,old+.19*salt],.46+.079*g+.041*lines+.042*f+.045*grain-.29*crack+.03*grit,.63+.14*oxide+.16*salt+.065*f+.023*grit)
resize(768)
oxide=fb(5,k=7,a=.75)
f=fb(41,k=4,a=.8)
grit=n(700)
plume=sat(1.4*fb(22,5)-1.6+f*.34)
moss=sat(fb(5,8,k=6,a=.73)-1.8+.22*f)
rock=.76+.058*oxide+.038*f+.069*grit-.12*plume
export('slate',[rock-.2*moss,rock-.10*moss,rock-.3*moss],.5+.066*oxide+.062*f+.062*grit,.72-.16*plume+.106*oxide+.06*grit)
resize(768)
r=x*13
k=y*26
w=sin(2*pi*r)*sin(pi*k)
ax=abs(sin(2*pi*r))**.3
ay=abs(sin(pi*k))**.3
band=fb(200,8,k=3)+fb(13,240,k=3)
tone=.52+.33*np.where(w>0,ax,ay)+.03*band+.043*n(620)+.053*fb(7)
export('bamboo',[tone,tone,tone],.3+.55*np.where(w>0,ax,ay)+.027*band,.72+tone*.15)
resize(1024)
piecing=(x+.0009*fb(3,14))*5
seams=abs(sin(pi*piecing))
edge=exp(-seams**2/.036)
stitch=exp(-seams**2/.0006)
wrinkle=fb(42,9,k=5,a=.53)
fold=fb(19,4)
grit=n(990)
blight=fb(6,k=7,a=.7)
fiber=sin(2*pi*x*338)*sin(2*pi*y*294)
tone=.811+.024*grit+.035*blight+.029*wrinkle+.031*fold-.22*edge+.19*stitch+.071*fiber
export('hemp',[tone,tone,tone-.022*edge],.5+.092*wrinkle+.09*fold+.09*grit+.12*edge-.21*stitch+.13*fiber,.8+.06*blight+.06*grit)
