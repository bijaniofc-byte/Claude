"""Música e efeitos do vídeo, gerados do zero (sem amostras de terceiros). 120 bpm, 26 s."""
import numpy as np, wave, sys
SR=48000; D=26.0; N=int(SR*D); R=np.random.default_rng(7)
mus=np.zeros((N+SR*3,2)); fx=np.zeros((N+SR*3,2)); env_kick=np.ones(N+SR*3)
def put(b,t,x,g=1,pan=0):
    i=int(t*SR); 
    if i>=len(b): return
    x=x[:len(b)-i]; b[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2)*1.414; b[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)*1.414
T=lambda d:np.arange(int(d*SR))/SR
def band(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); m=1/(1+(f/hi)**6)
    if lo>0: m*=1/(1+(lo/np.maximum(f,1))**6)
    return np.fft.irfft(X*m,len(x))
hz=lambda m:440*2**((m-69)/12)
def fade(x,a=.004,b=.02):
    a,b=int(a*SR),int(b*SR); x=x.copy(); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b); return x
def marimba(m,d=.7):
    t=T(d); f=hz(m); return fade((np.sin(2*np.pi*f*t)*np.exp(-t*6)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*16)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*35)),.002)
def saw(f,t,n=14): return sum(np.sin(2*np.pi*f*k*t+k)/k for k in range(1,n) if f*k<9000)
def stab(ms,d=.32,br=2600):
    t=T(d); x=sum(saw(hz(m)*q,t) for m in ms for q in (.997,1.003))/len(ms); return fade(band(x,120,br)*np.exp(-t*5),.004,.03)
def pad(ms,d,br=900):
    t=T(d); x=sum(saw(hz(m)*q,t,9) for m in ms for q in (.995,1.0,1.006))/len(ms); return fade(band(x,90,br),.35,.4)*.5
def bass(m,d):
    t=T(d); f=hz(m); return fade(np.tanh(1.6*(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)))*np.exp(-t*2.2),.004,.03)
def kick():
    t=T(.38); return np.tanh(1.8*np.sin(2*np.pi*(48*t+ (115/28)*(1-np.exp(-28*t))))*np.exp(-t*9))+.0
def clap():
    t=T(.28); n=R.normal(size=len(t)); e=sum(np.where(t>=o,np.exp(-(t-o)*q),0) for o,q in((0,150),(.011,150),(.023,24))); return band(n*e,900,7000)*.6
def hat(d=.05): 
    t=T(.16); return band(R.normal(size=len(t))*np.exp(-t/d*2),7000,15000)
def shaker(): 
    t=T(.12); return band(R.normal(size=len(t))*np.sin(np.pi*np.minimum(t/.11,1))**2,4500,11000)
def whoosh(d=.6,lo=300,hi=5000,sobe=True):
    n=int(d*SR); x=R.normal(size=n); o=np.zeros(n); K=10; w=np.linspace(0,1,n)
    for k in range(K):
        f=lo*(hi/lo)**(k/(K-1)); c=(k/(K-1)) if sobe else 1-k/(K-1); o+=band(x,f*.75,f*1.35)*np.exp(-((w-c)/.16)**2)
    return fade(o*np.sin(np.pi*w)**.8,.01,.05)
def pop(f=520,d=.13): 
    t=T(d); return fade(np.sin(2*np.pi*(f*t+f*1.1*t*t/d*.5))*np.exp(-t*24),.002)
def tecla(): 
    t=T(.05); return band(R.normal(size=len(t))*np.exp(-t*160),1200,6000)+.5*np.sin(2*np.pi*190*t)*np.exp(-t*90)
def sino(f,d=1.4): 
    t=T(d); return fade(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in((1,1,3.2),(2.0,.5,4.5),(2.99,.35,6),(4.2,.18,9))),.002,.1)
def impacto():
    t=T(1.6); return np.tanh(2*np.sin(2*np.pi*(38*t+ (70/9)*(1-np.exp(-9*t))))*np.exp(-t*3))+.35*band(R.normal(size=len(t))*np.exp(-t*5),200,6000)
b=.5
# 0-8 s: suspense leve em lá menor
for i,(ms) in enumerate([(57,60,64),(53,57,60),(57,60,64),(52,56,59)]): put(mus,i*2,pad(ms,2.4),.34)
for i,m in enumerate([69,None,72,None,76,None,72,None,69,None,72,None,77,None,72,None]*2):
    if m: put(mus,i*.25,marimba(m),.26,.3 if i%4 else -.3)
for i in range(4,16): put(mus,i*b,fade(np.sin(2*np.pi*55*T(.16))*np.exp(-T(.16)*18)),.55)   # coração batendo
# 8-26 s: animado em dó maior
prog=[(48,(60,64,67,71)),(55,(59,62,67,71)),(57,(60,64,69,72)),(53,(60,65,69,72))]
mel=[[79,None,76,79,None,84,None,83],[None,79,74,None,79,None,83,None],[84,None,81,84,None,88,None,86],[None,84,81,None,77,79,81,83]]
for bar in range(8):
    t0=8+bar*2; r,ch=prog[bar%4]
    put(mus,t0,pad(ch,2.3,1500),.24)
    for k in range(4):
        put(mus,t0+k*b,kick(),.85); i=int((t0+k*b)*SR); L=int(.22*SR); env_kick[i:i+L]=np.minimum(env_kick[i:i+L],np.linspace(.45,1,L))
        put(mus,t0+k*b+.25,hat(),.24,.2); put(mus,t0+k*b+.125,shaker(),.12,-.4); put(mus,t0+k*b+.375,shaker(),.12,-.4)
        if k%2: put(mus,t0+k*b,clap(),.55)
    for o,q,d in((0,0,.35),(.75,0,.2),(1,12,.2),(1.5,0,.3),(1.75,7,.2)): put(mus,t0+o,bass(r-12+q,d),.5)
    for o in (.25,.75,1.25,1.625): put(mus,t0+o,stab(ch),.3,.25)
    for k,m in enumerate(mel[bar%4]):
        if m: put(mus,t0+k*.25,marimba(m),.33,-.2 if k%2 else .2); put(mus,t0+k*.25+.375,marimba(m,.5),.09,.6)
put(mus,24,pad((60,64,67,72,76),2.4,2200),.4); put(mus,24,bass(36,1.6),.6); put(mus,24,kick(),.9)
for k,m in enumerate([72,76,79,84,88,91]): put(mus,24+k*.125,marimba(m,1.2),.32,(k-2.5)/5)
put(mus,24,stab((60,64,67,72),.9,3200),.35)
# efeitos, casados com a imagem
put(fx,.02,whoosh(.55,200,2500),.5)
put(fx,3.62,whoosh(.65),.75)
for i in range(8): put(fx,4.5+(i+1)*.95/8,tecla(),.5*(.8+.4*R.random()),.1)
put(fx,5.52,tecla(),.8)
for o,f in((0,196),(.16,147)): t=T(.2); put(fx,6+o,fade(band(np.sign(np.sin(2*np.pi*f*t)),80,1800)*np.exp(-t*7)),.4)
n=T(1.3); put(fx,6.7,band(R.normal(size=len(n)),1500,9000)*(n/1.3)**2.5,.4); put(fx,6.7,np.sin(2*np.pi*(180*n+300*n*n))*(n/1.3)**2,.10)
put(fx,8,impacto(),.8); put(fx,7.95,whoosh(.7,300,7000,False),.6)
for i in range(8): put(fx,8.35+i*.17,pop(430*2**([0,2,4,7,9,12,14,16][i]/12)),.42,(-1)**i*.25)
put(fx,10.05,whoosh(.5),.5)
for k,f in enumerate((1047,1319,1568)): put(fx,10.22+k*.07,sino(f),.2)
for i in range(5): put(fx,11.25+i*.22,sino(1760 if i%2 else 2093,.5),.07)   # sininho da porta
put(fx,11.95,whoosh(.5),.5)
for i in range(3): put(fx,12.42+i,whoosh(.32,500,6000),.6,.3); put(fx,12.62+i,pop(480+i*110),.6,.2)
put(fx,15.55,whoosh(.5),.6); put(fx,15.98,whoosh(.4,300,4000,False),.5); put(fx,16.4,pop(560),.5); put(fx,17.62,whoosh(.4),.55)
for i in range(4): put(fx,18+i*.5,pop([392,440,523,587][i],.16),.6); put(fx,17.93+i*.5,whoosh(.2,900,7000),.4,(-1)**i*.4)
put(fx,19.8,whoosh(.4),.6); put(fx,20,impacto(),.45)
put(fx,20.75,pop(620),.55); put(fx,21,pop(500,.2),.6)
for o,f in((21.05,1175),(21.17,1568)): put(fx,o,sino(f,1),.3)
for k in range(10): put(fx,21.6+k*.05,sino(2093*2**(R.integers(0,12)/12),.6),.035,R.random()*2-1)
mus*=env_kick[:,None]
# sala curta para dar corpo
ir=R.normal(size=(int(.9*SR),2))*np.exp(-np.arange(int(.9*SR))/SR*6)[:,None]
def sala(x):
    n=len(x)+len(ir); return np.stack([np.fft.irfft(np.fft.rfft(x[:,c],n)*np.fft.rfft(ir[:,c],n),n)[:len(x)] for c in(0,1)],1)
mix=mus*.62+fx*.8; w=sala(mix); mix=mix+w/np.abs(w).max()*np.abs(mix).max()*.13
mix=mix[:N]; f=int(.9*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]**1.5
mix=np.tanh(mix/np.percentile(np.abs(mix),99.7)*.85); mix=mix/np.abs(mix).max()*.89
with wave.open(sys.argv[1],'wb') as a: a.setnchannels(2); a.setsampwidth(2); a.setframerate(SR); a.writeframes((mix*32767).astype('<i2').tobytes())
