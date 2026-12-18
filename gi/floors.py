"""Geometry visibility on the landing and on the river, computed in world coordinates."""
from bake import *
import gzip
from pathlib import Path
def field(buf,seed,limit,softness,k,grid):
    x=mi.TensorXf(buf).array
    n=len(buf); i=dr.arange(U,n*k);pix=i//k;sampleId=i%k
    s=i+dr.opaque(U,seed,shape=1)
    def get(j):return dr.gather(F,x,pix*6+j)
    P0=P(get(0),get(1),get(2))
    N=V(0.,1.,0.)
    a,b=rand(s+17721),rand(s+673)
    wi=sample(N,(F(sampleId//grid)+a)/grid,(F(sampleId%grid)+b)/grid)
    result=scene.ray_intersect(mi.Ray3f(P0,wi),ray_flags=int(mi.RayFlags.Minimal),coherent=False)
    r=dr.minimum(result.t,70.)
    uv=mi.warp.square_to_uniform_disk(mi.Point2f(rand(s+5781),rand(s+2873)))
    wi=dr.normalize(solar+mi.Frame3f(solar).to_world(V(uv.x,uv.y,0)*softness))
    sunAccess=~scene.ray_test(mi.Ray3f(P0,wi))
    ans=mi.Vector4f(1.-dr.exp(-r/limit),1.-dr.exp(-r/(limit*9.)),F(sunAccess),1.-dr.exp(-r/19.))
    means=dr.block_reduce(dr.ReduceOp.Add,ans,k)/k;dr.eval(means)
    res=np.array(means,dtype=np.float32).T
    return np.clip(np.rint(res*255.),0,255).astype('u1')
def coords(start,n,W,xrange,zrange,H,y):
    a=np.arange(start,start+n);v=np.zeros((n,6),'f4')
    v[:,0]=xrange[0]+(a%W+.5)*(xrange[1]-xrange[0])/W
    v[:,2]=zrange[0]+(a//W+.5)*(zrange[1]-zrange[0])/H
    v[:,1]=y;v[:,4]=1.
    return v
def maps(label, W,H,xr,zr,y,inv,seed,compute,grid):
    count=W*H
    chart=None
    if label=='delta':
        chart=np.fromfile('gi/chart.f32','f4').reshape(-1,2)
        assert len(chart)==H
    bytesOut=np.zeros((2 if compute else 1,count,4),'u1')
    batch=args.chunk if compute else 24576
    for i in range(0,count,batch):
        arr=coords(i,min(batch,count-i),W,xr,zr,H,y)
        if chart is not None:
            cross=chart[np.arange(i,i+len(arr))//W]
            arr[:,0]=cross[:,0]+arr[:,0]*cross[:,1]
            # Offset the surface to the crest of the open-river waves.
            t=np.clip((arr[:,2]-270)/560,0,1)
            arr[:,1]+=.402*t*t*(3-2*t)
        if compute:bytesOut[0,i:i+batch,:]=trace(arr,(seed+i*spp)&0xffffffff)
        bytesOut[-1,i:i+batch,:]=field(arr,(i*grid*grid+seed+431787)&0xffffffff,inv,angular,grid*grid,grid)
    path=Path('site/data')/(label+'.vis')
    path.write_bytes(gzip.compress(bytesOut.tobytes(),4,mtime=0))
    log(label,W,H,"packed bytes",path.stat().st_size,"field",np.round(bytesOut[-1].mean(axis=0),2))
maps('pierlight',384,4096,(-75,-63),(-72,56),1.012,.201,571319,True,14)
maps('riverlight',1536,3072,(-80,70),(-170,130),.006,.406,11169175,False,8)
maps('delta',768,4096,(-.5,.5),(-1740,1804),.031,2.56,8811673,False,12)