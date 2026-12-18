"""Object-space irradiance for the Three.js world.
Run gi/export.mjs and gi/sun.mjs first. CUDA backend, OptiX traversal.
The output contains numerical surface coefficients, never a view or frame.
"""
import os,sys,json,time,math,hashlib,zlib,struct,math,argparse
from pathlib import Path
import numpy as np,drjit as dr,mitsuba as mi
mi.set_variant("cuda_ad_rgb")
from mitsuba import Float as F,UInt as U,Vector3f as V,Point3f as P,Color3f as C,Vector2f as V2
root=Path("gi")
timer=time.time()
def log(*a):print('%6.2f'%(time.time()-timer),*a,flush=True)
def mm(f,n,k='f4'):return np.memmap(root/(f+'.bin'),dtype=k,mode='r').reshape(-1,n)
positions,normal,index,cdata=mm('xyz',3),mm('norm',3),mm('faces',3,'u4'),mm('colors',4,'u1')
inst=mm('instancepos',4)
groups=json.loads((root/'groups.json').read_text('utf8'))
opt=argparse.ArgumentParser()
opt.add_argument('--spp',type=int,default=256)
opt.add_argument('--chunk',type=int,default=6144)
opt.add_argument('--depth',type=int,default=2)
opt.add_argument('--test',action='store_true')
opt.add_argument('--usecache',action='store_true')
opt.add_argument('--target',default='site/data/diffuse.giz')
args=opt.parse_args()
spp=args.spp;side=int(math.sqrt(spp));assert side*side==spp
# Tapered bands of broken sunlight have the same world coordinates as in patina.js.
key=json.loads((root/'daylight.json').read_text('utf8'))
solar=dr.normalize(V(*key['direction']))
sunrgb=C(*key['power'])/dr.pi
angular=key['angularRadius']
log("Build",mi.variant(),len(positions),"vertices",len(index),"triangles")
g=mi.Mesh("exteriors",len(positions),len(index),has_vertex_normals=False,has_vertex_texcoords=False)
par=mi.traverse(g);par["vertex_positions"]=F(positions.reshape(-1));par["faces"]=U(index.reshape(-1));par.update()
scene=mi.load_dict({'type':'scene','city':g})
# Per-face mean albedo. Retain linear values, not the gamma encoded byte values.
packed=np.empty((len(index),4),np.uint8)
for a in range(0,len(index),524288):
    sl=slice(a,a+524288)
    c=cdata[index[sl]]
    packed[sl,:]=(c.astype(np.uint16).sum(1)+1)//3
table=U(packed.view('u4').ravel())
sky=mi.Texture2f(mi.TensorXf(np.fromfile(root/'horizon.bin','f4').reshape(256,512,4)),wrap_mode=dr.WrapMode.Repeat)
noise=mi.Texture2f(mi.TensorXf(np.fromfile(root/'skykey.bin','f4').reshape(256,256,1)),wrap_mode=dr.WrapMode.Repeat)
dr.eval(table)
log("Acceleration and radiance tables ready")
def smooth(x):
    x=dr.clip(x,0.,1.)
    return x*x*(3-2*x)
def value(uv):
    a=dr.floor(uv)
    return noise.eval((a+smooth(uv-a)+.5)/256.)[0]
def patch(p):
    x=(p.x-p.y*(solar.x/solar.y))*.0018
    z=(p.z-p.y*(solar.z/solar.y))*.0023
    q=V2(.815*x+.579*z+.23,-.579*x+.815*z+4.31)
    c=value(q)*.54+value(q*2.32)*.28+value(q*5.34)*.13+value(q*13.47)*.05
    return .163+.837*smooth((c-.314)/.250)
def dome(d):
    s=dr.maximum(0,dr.dot(d,solar))
    # Dawn panorama with the original sun aligned to the key, plus atmospheric fill.
    v=.5+dr.asin(dr.clip(d.y,0.,.9999))*(.84/dr.pi)
    u=dr.atan2(d.x,-d.z)*(.5/dr.pi)+0.7834505548092112
    a=sky.eval(V2(u,1.-v))
    value=C(a[0],a[1],a[2])*C(.886,.947,1.030)*(.84+.34*s*s)
    return dr.lerp(C(.176,.183,.191),value,smooth((d.y+.163)/.38))
def rand(x):
    x=(x^(x>>16))*0x7feb352d
    x=(x^(x>>15))*0x846ca68b
    return F((x^(x>>16))>>8)*(1./16777216.)
def sample(N,a,b):
    return mi.Frame3f(N).to_world(mi.warp.square_to_cosine_hemisphere(mi.Point2f(a,b)))
def pack(A):
    arr=np.array(A,dtype=np.float32).T
    if not np.isfinite(arr).all():raise ValueError('non-finite irradiance')
    arr[:,:3]=np.sqrt(np.maximum(arr[:,:3],0.)/2.5)
    return np.clip(np.rint(arr*255),0,255).astype('u1')
def trace(buf,seed,debug=False):
    n=len(buf)
    inp=mi.TensorXf(buf).array
    u=dr.arange(U,n*spp);l=u//spp;r=u%spp
    def channel(i):return dr.gather(F,inp,l*6+i)
    start=P(channel(0),channel(1),channel(2))
    N=V(channel(3),channel(4),channel(5))
    s=u+dr.opaque(U,seed,shape=1)
    wi=sample(N, (F(r%side)+rand(s+1))/side, (F(r//side)+rand(s+21))/side)
    ori=start; throughput=C(1);hits=mi.Bool(True)
    energy=C(0.0)
    for i in range(args.depth+1):
        ray=mi.Ray3f(ori,wi)
        si=scene.ray_intersect(ray,ray_flags=int(mi.RayFlags.Minimal),coherent=False,active=hits)
        hit=si.is_valid()&hits
        if i==0:
            # Incident sky fraction, used to attenuate specular IBL in cracks.
            access=dr.select(hit,.43*(1-dr.exp(-si.t*.066)),1.)
        energy+=dr.select(hits&(~hit),throughput*dome(wi),C(0))
        if i==args.depth:break
        attr=dr.gather(U,table,si.prim_index,hit)
        base=dr.square(C(F(attr&255),F((attr>>8)&255),F((attr>>16)&255))*(1./255.))
        kind=attr>>24
        intensity=dr.select(kind==252,C(.594),C(0))
        intensity=dr.select(kind==253,C(.93,.522,.18),intensity)
        intensity=dr.select(kind==254,C(1.75,.714,.286),intensity)
        intensity=dr.select(kind==255,C(.535,.278,.123),intensity)
        intensity=dr.select(kind==251,C(.329,.237,.127),intensity)
        nn=dr.select(dr.dot(si.n,wi)>0.,-si.n,si.n)
        safeN=dr.select(hit,nn,V(0,1,0))
        eps=dr.maximum(.00023,dr.max(dr.abs(si.p))*1.15e-6)
        ori=dr.select(hit,si.p+safeN*eps,P(0))
        disk=mi.warp.square_to_uniform_disk(mi.Point2f(rand(s+U(93191+371*i)),rand(s+U(11247+96531*i))))
        area=dr.normalize(solar+mi.Frame3f(solar).to_world(V(disk.x,disk.y,0))*angular)
        lamp=dr.maximum(0.,dr.dot(safeN,area))
        visible=hit&(lamp>.001)
        lightRay=mi.Ray3f(ori,area)
        blocked=scene.ray_test(lightRay,active=visible)
        direct=dr.select(visible&~blocked,patch(ori)*lamp*sunrgb,C(0))
        throughput*=base
        energy+=dr.select(hit,throughput*(intensity+direct),C(0.))
        hits=hit&(dr.max(throughput)>.00046)
        wi=sample(safeN,rand(s+U(15777+7919*i)),rand(s+U(9714+58741*i)))
        # Keep tracing wavefronts small enough to be pre-emptible on a desktop GPU.
        dr.eval(energy,throughput,hits,wi,ori,access)
    ans=mi.Vector4f(energy.x,energy.y,energy.z,access)
    avg=dr.block_reduce(dr.ReduceOp.Add,ans,spp)/spp
    dr.eval(avg)
    if debug:
        log('sample',avg[:2] if False else dr.gather(mi.Vector4f,avg,U([0,1,2])))
    return pack(avg)
def points(r,reverse=False):
    n=r['N']
    if r['inst']:
        a=inst[r['inst0']:r['inst0']+n,:]
        val=np.zeros((n,6),'f4');val[:,:3]=a[:,:3];val[:,4]=1.
        return val
    v=r['start'];f=r['first']
    p=positions[v:v+n]
    N=np.array(normal[v:v+n]);d=np.linalg.norm(N,axis=1)
    N[d<.1]=[0,1,0]
    if reverse:N*=-1
    if r['leaf']:
        N[N[:,1]<-.08]*=-1.
        N[:,1]+=.41
    N/=np.maximum(.01,np.linalg.norm(N,axis=1,keepdims=True))
    # Inset the sample footprints towards incident triangles to resolve the side
    # of walls and stair risers at shared edges, without smearing the occlusion.
    shift=np.zeros_like(N)
    if not r['leaf'] and n<1200000:
        idx=index[f:f+r['nf']]-v
        count=np.bincount(idx.ravel(),minlength=n).astype('f4')
        for component in range(3):
            val=p[:,component]
            avg=val[idx].mean(1)
            shift[:,component]=(np.bincount(idx.ravel(),np.repeat(avg,3),minlength=n)-val*count)/np.maximum(1,count)
        shift-=N*(shift*N).sum(1,keepdims=True)
        fmag=np.minimum(.124,.245/np.maximum(.001,np.linalg.norm(shift,axis=1)))
        shift*=fmag[:,None]
    epsilon=np.maximum(np.max(np.abs(p),axis=1)*1.65e-6,.00032)
    return np.hstack([p+shift+epsilon[:,None]*N,N]).astype('f4')
if args.test:
    test=np.array([[1,2814,-1120,0,1,0],[-61.5,.5,19,0,1,0],[22,131,-44,0,0,1]],'f4')
    trace(test,0,True)
    rr=max([r for r in groups if '云岭' in r['name']],key=lambda a:a['N'])
    p=points(rr)
    t=time.time()
    for i in range(6):
        out=trace(p[i*args.chunk:(i+1)*args.chunk],i*args.chunk*spp)
        log(i,out.mean(axis=0),out.min(),out.max())
    log('primary Mray/sec',round(args.chunk*spp*6/(1e6*(time.time()-t)),2))
    sys.exit()

def double(r):
    return r['double'] and not r['inst'] and not r['leaf'] and not r['rock'] and '虬干' not in r['name']
if __name__=='__main__':
    var='bake-v4_%d_%d'%(spp,args.depth)
    cache=root/var;cache.mkdir(exist_ok=True)
    # Pack geometrically adjacent vertices into full GPU batches, preserve stable ids.
    need=[(r,b) for r in groups if r['N'] for b in range(1+int(double(r)))]
    n=sum(r['N'] for r,b in need)
    log("Receivers incl. backs",n,"directions",spp,"secondary bounces",args.depth)
    tableOut={};result=np.empty((n,4),'u1');pool=np.empty((args.chunk,6),'f4')
    cursor=pending=0;stats=[];last=0;work=0
    def flush():
        global pending,cursor,last,work
        if pending<=0:return
        result[cursor:cursor+pending]=trace(pool[:pending],(cursor*spp+23192173)&0xffffffff)
        cursor+=pending;work+=pending;pending=0
        if time.time()-last>7.:
            log('Samples',cursor,'/',n,'%.1f%%'%(cursor*100/n),round(work*spp*.000001/(time.time()-timer),2),'M paths/s');last=time.time()
    hashes={}
    for r,b in need:
        cnt=r['N'];key=r['id'];first=cursor+pending
        if not b:tableOut[key]=[first,cnt,1+int(double(r))]
        pts=points(r,b)
        digest=hashlib.blake2s(pts.tobytes(),digest_size=12).hexdigest()
        fname=cache/(key+'_'+str(b)+'_'+digest+'.raw')
        hashes[str(fname)]=(first,cnt)
        if args.usecache and fname.exists() and fname.stat().st_size==cnt*4:
            flush()
            result[cursor:cursor+cnt]=np.fromfile(fname,'u1').reshape(-1,4);cursor+=cnt
        else:
            j=0
            while j<cnt:
                l=min(cnt-j,args.chunk-pending)
                pool[pending:pending+l]=pts[j:j+l]
                pending+=l;j+=l
                if pending==args.chunk:flush()
        stats.append([key,r['name'],b,first,cnt])
    flush()
    assert cursor==n
    for fname,(a,k) in hashes.items():result[a:a+k].tofile(fname)
    log('Quantiles',np.percentile(result[::5],[1,10,50,90,99],axis=0))
    report=[]
    for key,name,b,first,cnt in stats:
        report.append([key,name,b,cnt,*result[first:first+cnt].mean(axis=0).round(1).tolist()])
    (root/'light-report.json').write_text(json.dumps(report,ensure_ascii=False),'utf8')
    header=json.dumps({'identity':'GI36','table':tableOut,'samples':spp,'bounces':args.depth,'count':n,'computed':work,'kernel':var},separators=(',',':')).encode()
    gz=zlib.compressobj(level=6,wbits=31)
    with open(args.target,'wb') as out:
        out.write(gz.compress(struct.pack('<I',len(header))+header+result.tobytes()))
        out.write(gz.flush())
    log("Done",n,"vertices",len(tableOut),"surfaces",os.path.getsize(args.target),"bytes")