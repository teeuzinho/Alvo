import ctypes,glob,sys,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
LIB=ctypes.CDLL(glob.glob('/usr/local/lib/python3*/site-packages/oidn/lib.linux.x64/libOpenImageDenoise.so.1*')[0]);P=ctypes.c_void_p;Z=ctypes.c_size_t
LIB.oidnNewDevice.restype=P;LIB.oidnNewDevice.argtypes=[ctypes.c_int];LIB.oidnCommitDevice.argtypes=[P];LIB.oidnNewFilter.restype=P;LIB.oidnNewFilter.argtypes=[P,ctypes.c_char_p]
LIB.oidnSetSharedFilterImage.argtypes=[P,ctypes.c_char_p,P,ctypes.c_int,Z,Z,Z,Z,Z];LIB.oidnSetFilter1b.argtypes=[P,ctypes.c_char_p,ctypes.c_bool]
for n in('CommitFilter','ExecuteFilter','ReleaseFilter'):getattr(LIB,'oidn'+n).argtypes=[P]
D=LIB.oidnNewDevice(0);LIB.oidnCommitDevice(D)
W,H,OW,m=map(int,sys.argv[1:5]);OH=OW*H//W;k=OW/1080
def ss(a,b,x):
    x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def words(t):
    if m or t<2.2:return None
    f=ImageFont.truetype('it.ttf',int(212*k));a=ss(2.2,3.3,t);tr=(-.05+.09*(1-a)**2)*212*k;s='Daybreak';w=sum(f.getlength(c)+tr for c in s)-tr
    i=Image.new('L',(OW,OH));d=ImageDraw.Draw(i);x=(OW-w)/2
    for c in s:d.text((x,OH*.755),c,font=f,fill=255,anchor='ls');x+=f.getlength(c)+tr
    M=np.asarray(i).astype(np.float32)/255;X=np.abs((np.arange(OW)-OW/2)/(OW*.5));e=ss(2.22,3.0,t)*1.6-.25;out=1-ss(3.5,3.75,t)
    return M*(1-ss(e-.25,e,X))[None]*out,M*np.exp(-((X-e+.12)/.13)**2)[None]*out
rng=np.random.default_rng(3)
for n in map(int,sys.argv[5:]):
    t=n/24;a=np.fromfile(f'raw/{m}-{n:03d}.f',np.float32).reshape(H,W,3).copy();r=np.zeros_like(a);f=LIB.oidnNewFilter(D,b'RT')
    for q,b in((b'color',a),(b'output',r)):LIB.oidnSetSharedFilterImage(f,q,b.ctypes.data,3,W,H,0,0,0)
    LIB.oidnSetFilter1b(f,b'hdr',True);LIB.oidnCommitFilter(f);LIB.oidnExecuteFilter(f);LIB.oidnReleaseFilter(f)
    r=np.maximum(cv2.resize(np.maximum(r,0),(OW,OH),interpolation=cv2.INTER_CUBIC),0);w=words(t)
    if w:
        r*=(1-.72*ss(2.2,2.7,t)*(1-ss(3.5,3.8,t))*ss(.60,.68,np.arange(OH)/OH))[:,None,None]
        r+=w[0][...,None]*np.float32([.95,.97,.9])+w[1][...,None]*np.float32([1.6,2.6,.1])
    s=cv2.resize(r,(OW//4,OH//4),interpolation=cv2.INTER_AREA);b=.5*cv2.GaussianBlur(s,(0,0),8*k)+.5*cv2.GaussianBlur(s,(0,0),36*k)
    st=cv2.GaussianBlur(np.maximum(s-1.0,0),(0,0),sigmaX=70*k,sigmaY=1.2);r+=(.22 if m==0 else .30)*cv2.resize(b,(OW,OH))+(.07 if m==0 else 0)*cv2.resize(st,(OW,OH))
    if m==0:r*=1-ss(4.12,4.42,t)
    r=r*1.15;r=r*(2.51*r+.03)/(r*(2.43*r+.59)+.14);r=np.clip(r,0,1)**(1/2.2)
    r=r*255+cv2.resize(rng.normal(0,2.2,(OH//2,OW//2)).astype(np.float32),(OW,OH))[...,None]
    r=cv2.cvtColor(np.clip(r,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR)
    cv2.imwrite(f'out/{n:03d}.png' if m==0 else f'out/capa{m}.jpg',r,[] if m==0 else [cv2.IMWRITE_JPEG_QUALITY,84])
