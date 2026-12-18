"""Encode 90 s of bottom-up x2rgb10le frames as a chaptered BT.709 HEVC Main 10 movie."""
from pathlib import Path
import ctypes, datetime, os, shutil, subprocess as sp, time
here=Path(__file__).resolve().parent
base=Path(os.getenv('JIUXIAO_WORK',str(here/'build'))).resolve()
frames=base/'2560-24-12-6-144'
ff=os.environ.get('FF','ffmpeg')
expected=14745600
chapters=here/'chapters.txt'
out=base/'final_ready.mp4'
stage=base/'rendering.mp4'
vf='vflip,format=gbrp16le,zscale=matrixin=gbr:matrix=709:rangein=full:range=limited:primariesin=709:primaries=709:transferin=709:transfer=709:chromal=left:dither=error_diffusion:filter=spline36,format=yuv420p10le,setsar=1'
rawopts=['-f','rawvideo','-pixel_format','x2rgb10le','-video_size','2560x1440','-framerate','36','-i','pipe:0']
def report(file,text):
    line=datetime.datetime.now().isoformat(timespec='seconds')+' '+str(text)
    with file.open('a',encoding='utf8') as w: print(line,file=w,flush=True)
def filename(i):
    assert 0<=i<3240
    return frames/f'{i:04d}.rgb10'
def available(i):
    f=filename(i)
    return f.with_suffix('.rgb10.ok').exists() and f.is_file() and f.stat().st_size==expected
def read(i):
    f=filename(i)
    assert available(i),i
    data=f.read_bytes()
    assert len(data)==expected
    return data
def composed(i):
    return read(i)
settings=["-c:v","hevc_nvenc","-preset","p7","-tune","hq","-profile:v","main10","-level","5.1","-tier","high","-pix_fmt","p010le","-rc","vbr","-cq","11","-b:v","0","-maxrate","138M","-bufsize","148M","-multipass","fullres","-rc-lookahead","32","-bf","3","-b_ref_mode","middle","-spatial-aq","1","-temporal-aq","1","-aq-strength","7","-g","72","-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709","-color_range","tv","-chroma_sample_location","left","-tag:v","hvc1","-movflags","+faststart+write_colr","-video_track_timescale","36000","-an","-sn","-dn","-force_key_frames","3.5,6.5,10.5,13.5,17,21,24.5,28,31,35.5,39,43.5,48.5,54,57.5,62.5,66.5,71.5,75.5,79.5,84.5","-forced-idr","1","-movie_timescale","36000"]
log=base/'encode.log'
FRAMES=3240
def convert():
    if stage.exists() or out.exists():raise FileExistsError('Existing MP4')
    if not chapters.is_file() or not frames.is_dir():raise FileNotFoundError('Check JIUXIAO_WORK and chapters.txt')
    assert shutil.disk_usage(base).free>4*1024**3
    cmd=[ff,'-nostdin','-y','-hide_banner','-loglevel','info','-nostats','-filter_threads','4','-progress',str(base/'hevc.progress'),
         *rawopts,'-f','ffmetadata','-i',str(chapters),'-map_chapters','1','-map','0:v:0','-vf',vf+',format=p010le',*settings,'-metadata','title=九霄云阙 · 星汉 · 三灵','-metadata:s:v:0','handler_name=VideoHandler','-f','mp4',str(stage)]
    report(log,'Encoding 1440p from native 10-bit frames '+str(os.getpid()))
    with (base/'hevc.log').open('wb') as e:
        p=sp.Popen(cmd,stdin=sp.PIPE,stdout=sp.DEVNULL,stderr=e,creationflags=(sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS) if os.name=='nt' else 0)
        report(log,'Encoder '+str(p.pid))
        try:
            for i in range(FRAMES):
                start=time.monotonic()
                while not available(i):
                    if p.poll() is not None:raise RuntimeError(f'Encoder stopped at frame {i}, see hevc.log')
                    if time.monotonic()-start>1800:raise TimeoutError(i)
                    time.sleep(.24)
                if p.stdin.write(composed(i))!=expected:raise OSError('Short frame')
                if i%120==119 or i in (0,24):report(log,f'Sent {i+1}/{FRAMES}')
            p.stdin.close()
            rc=p.wait()
            if rc:raise RuntimeError('HEVC error '+str(rc))
        finally:
            if p.poll() is None:p.terminate();p.wait()
    stage.rename(out)
    report(log,f'Encoded {out.stat().st_size} bytes')
if __name__=='__main__':
    slot=ctypes.windll.kernel32.SetThreadExecutionState if os.name=='nt' else lambda _:None
    slot(0x80000001)
    try:convert()
    finally:slot(0x80000000)
