import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
R=48000;T=5.4;n=int(R*T);t=np.arange(n)/R;g=np.random.default_rng(5);M=np.zeros((n,2))
def pan(x,p):return np.stack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)],1)
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def bp(x,a,b):return sosfilt(butter(2,[a,b],'band',fs=R,output='sos'),x)
f=36.7+36.7*ss(0,2.1,t);M+=pan(np.tanh(1.6*np.sin(2*np.pi*np.cumsum(f)/R))*ss(.05,2.0,t)*(1-ss(2.05,2.12,t))*.22,0)
x=g.normal(size=n);e=(np.clip((t-.6)/1.5,0,1)**3)*(t<2.1);M+=pan((bp(x,300,1200)*(1-ss(.8,2,t))+bp(x,1500,7000)*ss(.8,2,t))*e*.35,0)
nt=[293.66,440,587.33,659.25,739.99,880,1174.66]
for i in range(12):
    s=.62+.055*((i*5)%12)+.55;u=np.clip(t-s,0,None);on=t>=s;F=nt[(i*3)%7]
    M+=pan((np.sin(2*np.pi*F*u)+.5*np.sin(2*np.pi*F*2.01*u)*np.exp(-u*9)+.25*np.sin(2*np.pi*F*5.4*u)*np.exp(-u*30))*np.exp(-u*5)*on*np.minimum(u*400,1)*.075,[-.8,.8,-.4,.4,0][i%5])
s=2.12;u=np.clip(t-s,0,None);on=t>=s;ph=2*np.pi*(38*u+62*(1-np.exp(-u*14))/14);M+=pan(np.tanh(2.2*np.sin(ph)*np.exp(-u*2.3))*on*.62,0);M+=pan(bp(g.normal(size=n),60,900)*np.exp(-u*16)*on*.8,0)
for k,(F,a) in enumerate([(73.42,.5),(146.83,.5),(220,.4),(293.66,.38),(369.99,.3),(440,.26),(659.25,.2),(880,.10)]):
    for d,p in((-.0022,-.8),(.0022,.8),(0,0)):
        M+=pan(sum(np.sin(2*np.pi*F*(1+d)*h*u+k*h)/h**1.7*np.exp(-u*.35*(h-1)) for h in range(1,7))*a*.085*on*np.minimum(u/.03,1)*np.exp(-u*.75),p)
e=np.exp(-((t-4.1)/.26)**2);w=bp(g.normal(size=n),200,2600);p=np.clip((t-4.1)*2.5,-1,1);M+=np.stack([w*e*(1-p*.6),w*e*(1+p*.6)],1)*.35
L=int(R*2.4);ir=g.normal(size=(L,2))*np.exp(-np.arange(L)/R*2.6)[:,None];ir=sosfilt(butter(1,[180,5500],'band',fs=R,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
O=M+.33*np.stack([fftconvolve(M[:,c],ir[:,c])[:n] for c in(0,1)],1);O*=(1-ss(4.3,T,t))[:,None];O=np.tanh(O*1.25);O*=.89/np.abs(O).max();wavfile.write('som.wav',R,(O*32767).astype(np.int16))
