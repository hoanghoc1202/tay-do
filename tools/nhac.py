# Original music for the game: every note is made here with maths, no samples, no borrowed tunes.
import numpy as np, sys, wave
from scipy.signal import fftconvolve, butter, sosfilt
SR=44100; rng=np.random.default_rng(7); PENT=[0,2,5,7,9]
def hz(m): return 440*2**((m-69)/12)
def deg(d,root,sc=PENT): return root+12*(d//5)+sc[d%5]
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def curve(n,pts):
    t=np.arange(n)/SR; return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def pluck(m,dur,kind='tranh',vel=1,bend=None,vib=0,seed=0):
    P={'tranh':(.09,1.15,1.7,.0019,26,.00006),'kim':(.17,1.25,4.2,.012,18,.00004),'bau':(.5,1.9,1.15,.004,7,0),'bass':(.28,1.7,2.4,.02,10,.00002),'nguyet':(.22,1.4,3.2,.010,14,.00003)}[kind]
    p,a,d0,d1,K,inh=P; rel={'tranh':1.6,'kim':.35,'bau':1.1,'bass':.12,'nguyet':.5}[kind]; n=int((dur+rel)*SR); t=np.arange(n)/SR
    b=curve(n,bend) if bend else np.zeros(n)
    if vib: b=b+vib*np.sin(2*np.pi*5.4*t)*np.clip((t-.16)/.25,0,1)*np.exp(-t*.5)
    f=hz(m)*2**(b/12); ph=2*np.pi*np.cumsum(f)/SR; y=np.zeros(n); f0=hz(m); r=np.random.default_rng(seed+int(m*7))
    for k in range(1,K+1):
        fk=f0*k*np.sqrt(1+inh*k*k)
        if fk>15000: break
        A=abs(np.sin(np.pi*k*p))/k**a*(.55+.9*vel*np.exp(-k/9)); y+=A*np.sin(ph*k*np.sqrt(1+inh*k*k)+r.random()*.6)*np.exp(-t*(d0+d1*k**1.6*(f0/300)**.7))
    c=int(.012*SR); y[:c]+=bp(r.normal(size=c),1200,7000)*np.exp(-np.arange(c)/SR*420)*(.22 if kind!='bau' else .05)
    if kind=='kim' or kind=='nguyet': y+= .35*bp(y,350,900)
    if kind=='bau': y*=1-np.exp(-t*70)
    y*=np.where(t>dur,np.exp(-(t-dur)*(6 if kind!='tranh' else 2.0)),1); y[-400:]*=np.linspace(1,0,400); return y/np.max(np.abs(y))*vel
def sao(m,dur,vel=1,orn='',nxt=None):
    n=int((dur+.14)*SR); t=np.arange(n)/SR; b=np.zeros(n)
    if 'n' in orn: b-=1.6*np.exp(-t*16)
    if 'l' in orn: b+=np.where(t<.055,2.0,0)
    if 'v' in orn: b-=2.2*np.clip((t-dur*.72)/(dur*.28+.05),0,1)**1.5
    v=np.clip((t-.22)/.35,0,1)*(.30 if 'r' in orn else .13); b+=v*np.sin(2*np.pi*(5.1+.25*np.sin(t*2))*t); b+=.04*lp(rng.normal(size=n),8)*18
    ph=2*np.pi*np.cumsum(hz(m)*2**(b/12))/SR; env=np.minimum(1,t/.05)*np.where(t>dur,np.exp(-(t-dur)*34),1)*(1+.10*np.sin(2*np.pi*5.1*t)*np.clip((t-.25)/.3,0,1))
    y=np.sin(ph)+.30*np.sin(2*ph+.3)+.16*np.sin(3*ph)+.05*np.sin(4*ph); nz=bp(rng.normal(size=n),hz(m)*.9,min(9000,hz(m)*4)); puff=np.exp(-t*30)
    return (y*.8+nz*(.10+.55*puff))*env*vel*.75
def pad(ms,dur,vel=1,f=900):
    n=int((dur+1.2)*SR); t=np.arange(n)/SR; y=np.zeros((2,n))
    for m in ms:
        for c in (0,1):
            for d in (-.07,.05):
                fr=hz(m+d*(1 if c else -1)); ph=rng.random()*6
                for k in range(1,9): y[c]+=np.sin(2*np.pi*fr*k*t+ph*k)/k**1.35
    env=np.minimum(1,t/.7)*np.where(t>dur,np.exp(-(t-dur)*3.2),1); return np.stack([lp(q,f,2) for q in y])*env*vel*.12
def kick(v=1):
    t=np.arange(int(.34*SR))/SR; return np.sin(2*np.pi*(46*t+ (118-46)/34*(1-np.exp(-34*t))))*np.exp(-t*10.5)*v+ .15*v*hp(rng.normal(size=t.size),2000)*np.exp(-t*300)
def drum(f,v=1,d=11):   # trống cơm
    t=np.arange(int(.4*SR))/SR; return (np.sin(2*np.pi*f*(t+.012*(1-np.exp(-t*40))))+.4*np.sin(2*np.pi*f*1.59*t)*np.exp(-t*20))*np.exp(-t*d)*v+bp(rng.normal(size=t.size),500,3000)*np.exp(-t*90)*.35*v
def loan(v=1,f=1450):   # song loan: small wooden click
    t=np.arange(int(.12*SR))/SR; return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.73*t)+.3*np.sin(2*np.pi*f*2.6*t))*np.exp(-t*62)*v
def shk(v=1,d=52,lo=5200):
    t=np.arange(int(.1*SR))/SR; return hp(rng.normal(size=t.size),lo)*np.exp(-t*d)*np.minimum(1,t/.006)*v*.5
def snr(v=1):
    t=np.arange(int(.25*SR))/SR; return (bp(rng.normal(size=t.size),900,7500)*np.exp(-t*19)*.8+np.sin(2*np.pi*188*t)*np.exp(-t*30)*.5)*v
class Song:
    def __init__(s,bpm,beats,tail=4): s.b=60/bpm; s.n=int((beats*s.b+tail)*SR); s.L=beats*s.b; s.tr={}
    def bus(s,n): return s.tr.setdefault(n,np.zeros((2,s.n)))
    def put(s,bus,beat,y,g=1,pan=0,hum=.006):
        i=max(0,int((beat*s.b+rng.normal()*hum)*SR)); B=s.bus(bus); y=np.atleast_2d(y)
        if y.shape[0]==1: a=(pan+1)*np.pi/4; y=np.stack([y[0]*np.cos(a),y[0]*np.sin(a)])*1.2
        e=min(s.n,i+y.shape[1]); B[:,i:e]+=y[:,:e-i]*g
    def line(s,bus,beat,notes,root,kind,g=1,pan=0,octv=0,sc=PENT,leg=.95):
        for q in notes:
            d,l=q[0],q[1]; o=q[2] if len(q)>2 else ''
            if d is not None:
                m=deg(d,root,sc)+12*octv; du=l*s.b*leg; v=.82+.18*((beat%4)<.1)+rng.normal()*.03
                if kind=='sao': y=sao(m,du,v,o)
                else:
                    bd=None
                    if 'n' in o: bd=[(0,-2),(.09,-1.6),(.2,0),(9,0)]
                    if 'v' in o: bd=[(0,0),(du*.45,0),(du*.45+.16,-2),(9,-2)]
                    if 'u' in o: bd=[(0,0),(du*.35,0),(du*.35+.14,2),(du*.8,2),(du*.8+.12,0),(9,0)]
                    y=pluck(m,du,kind,v,bd,.35 if 'r' in o else .06 if kind!='bass' else 0,int(beat*13))
                    if 'l' in o: s.put(bus,beat-.12,pluck(m+(2 if kind!='bau' else 0),.1,kind,.5),g*.7,pan)
                s.put(bus,beat,y,g,pan)
            beat+=l
        return beat
    def gliss(s,bus,beat,a,b,root,g=.4,step=.055,pan=.2):
        r=range(a,b,1 if b>a else -1)
        for i,d in enumerate(r): s.put(bus,beat+i*step/s.b,pluck(deg(d,root),.5,'tranh',.45+.5*i/len(r),seed=i),g,pan+.02*i,.002)
    def mix(s,levels,wet,rt=1.9,dly=.75):
        out=np.zeros((2,s.n)); snd=np.zeros((2,s.n))
        for k,B in s.tr.items(): out+=B*levels.get(k,1); snd+=B*levels.get(k,1)*wet.get(k,.2)
        n=int(rt*1.6*SR); t=np.arange(n)/SR; r=np.random.default_rng(3); ir=np.stack([lp(r.normal(size=n)*np.exp(-t*6.9/rt),5200)*np.minimum(1,t/.018) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); w=np.stack([fftconvolve(hp(snd[c],180),ir[c])[:s.n] for c in (0,1)])
        d=int(dly*s.b*SR); e=np.zeros((2,s.n)); f=lp(hp(snd,300),3600)
        for k in range(1,4):
            if d*k<s.n: e[:, d*k:]+=(f if k%2 else f[::-1])[:, :s.n-d*k]*.30**k*1.4
        return out+w*.9+e*.5
def save(name,y,L=None):
    y=hp(y,28)
    if L: # fold the tail back so it loops without a seam
        k=int(L*SR); z=y[:,:k].copy(); q=y[:,k:]; z[:,:q.shape[1]]+=q; y=z
    y=y/np.max(np.abs(y)+1e-9)*1.6; y=np.tanh(y)/np.tanh(1.6)*.86; d=(y.T*32767).astype('<i2')
    with wave.open(f'build/snd/{name}.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
    print(name,round(y.shape[1]/SR,1),'s rms',round(float(np.sqrt((y**2).mean())),3))
N=None
def ben_chieu():   # chiều trên bến: warm, unhurried
    s=Song(84,176); R=67; ch=[(43,[55,59,62,69]),(40,[52,59,62,67]),(48,[55,60,64,67]),(50,[57,62,66,69])]
    A=[(3,1.5,'n'),(4,.5),(5,1,'r'),(4,1),(3,.5),(4,.5),(3,1),(2,2,'r'),(2,1,'n'),(3,.5),(2,.5),(1,1),(0,1),(1,3,'r'),(N,1)]
    B=[(3,1,'l'),(5,1),(6,1.5,'n'),(5,.5),(5,.5),(4,.5),(3,1),(4,2,'r'),(2,.5),(3,.5),(4,1),(3,1),(1,1,'v'),(0,3.5,'r'),(N,.5)]
    C=[(7,1.5,'n'),(6,.5),(5,1),(6,1),(5,.5),(4,.5),(5,3,'r'),(4,1,'l'),(5,.5),(4,.5),(3,1),(2,1),(3,3,'v'),(N,1)]
    D=[(5,.5),(6,.5),(7,1,'r'),(8,1,'n'),(7,1),(6,1),(5,1,'l'),(4,2,'r'),(3,.5),(4,.5),(5,1),(4,.5),(3,.5),(1,1),(0,3,'r'),(N,1)]
    for bar in range(44):
        b,c=ch[bar%4]; t=bar*4; s.put('pad',t,pad(c,4*s.b*.98,1),1)
        if bar>=4:
            for o,m,l in [(0,b,1.4),(1.5,b,.4),(2,b+7,.9),(3.5,b+12,.4)]: s.put('bass',t+o,pluck(m-0,l*s.b,'bass',.9),1)
            for o in (0,2.5): s.put('kick',t+o,kick(.9 if o==0 else .6))
            for o in (1,3): s.put('snr',t+o,snr(.34))
            for i in range(8): s.put('shk',t+i*.5+(.06 if i%2 else 0),shk(.5 if i%2==0 else .32),1,.35)
            if bar%2: s.put('loan',t+3.5,loan(.5),1,-.4)
            if bar%8==7:
                for i,f in enumerate((190,170,150,130)): s.put('com',t+2+i*.5,drum(f,.6),1,-.2)
        ar=[(0,0),(1,.5),(2,1),(3,1.5),(2,2),(3,2.5),(1,3),(2,3.5)] if bar%2==0 else [(3,.5),(2,1),(1,1.5),(3,2.5),(2,3)]
        for k,o in ar: s.put('arp',t+o,pluck(c[k]+12,.5*s.b,'nguyet',.5+.1*rng.random(),seed=k),1,-.35)
    s.gliss('tranh',3.0,0,14,R-12)
    for t,p,k in [(16,A,'tranh'),(32,B,'tranh'),(48,A,'sao'),(64,B,'sao'),(80,C,'tranh'),(96,D,'sao'),(112,C,'sao'),(128,D,'tranh'),(144,A,'sao'),(160,B,'tranh')]: s.line(k,t,p,R,k,1,.15 if k=='tranh' else -.1,0)
    for t in (47,79,111,143): s.gliss('tranh',t,12,0,R-12,.3)
    for t in (100,116,132): s.line('kim',t,[(0,.5),(2,.5),(3,1,'n'),(2,1),(1,1)],R-12,'kim',.7,.4)
    save('ben-chieu',s.mix({'pad':.42,'bass':.62,'kick':.75,'snr':.36,'shk':.18,'loan':.22,'com':.4,'arp':.22,'tranh':.62,'sao':.38,'kim':.4},{'pad':.3,'bass':.02,'kick':.02,'snr':.2,'shk':.1,'arp':.35,'tranh':.42,'sao':.55,'loan':.4,'com':.3,'kim':.3}),s.L)
def doc_song():    # chạy xe dọc sông: driving groove
    s=Song(108,192); R=62; ch=[38,38,43,45,38,41,43,45]; ty={38:[57,62,65,69],43:[55,59,62,67],45:[57,60,64,69],41:[53,57,60,65]}; sc=[0,3,5,7,10]
    riff=[(0,.5),(0,.25),(2,.25),(3,.5),(2,.5),(4,.5,'v'),(3,.5),(2,.5),(1,.5)]; riff2=[(0,.5),(3,.5),(4,.25),(5,.75,'n'),(4,.5),(3,.5),(2,.25),(3,.25),(1,.5)]
    A=[(5,1,'n'),(4,.5),(3,.5),(4,1,'r'),(3,1),(2,.5),(3,.5),(4,.5),(3,.5),(2,2,'r'),(3,1,'l'),(2,.5),(1,.5),(2,1),(0,1),(1,.5),(2,.5),(0,3,'r')]
    B=[(7,1.5,'n'),(6,.5),(5,.5),(6,.5),(7,1),(8,1,'r'),(7,.5),(6,.5),(5,2,'v'),(5,.5),(6,.5),(5,.5),(4,.5),(3,1,'l'),(4,1),(5,3,'r'),(N,1)]
    for bar in range(48):
        t=bar*4; b=ch[bar%8]; full=bar>=4 and not 24<=bar<28
        if bar>=2:
            for o,m,v in [(0,b,1),(.75,b,.6),(1.5,b+12,.8),(2,b,.9),(2.75,b+7,.6),(3.25,b+10 if b==38 else b+7,.6),(3.5,b+12,.7)]: s.put('bass',t+o,pluck(m,.42*s.b,'bass',v),1)
        if full:
            for o in (0,1,2,3): s.put('kick',t+o,kick(1 if o%2==0 else .82))
            for o in (1,3): s.put('snr',t+o,snr(.6))
        for i in range(16):
            if bar>=2: s.put('shk',t+i*.25,shk([.55,.2,.42,.24][i%4],70),1,.3)
        for o,f,v in [(0,150,.7),(.75,200,.45),(1.5,200,.5),(2.25,150,.5),(2.75,200,.5),(3.25,230,.4),(3.5,200,.6)]: s.put('com',t+o,drum(f,v,15),1,-.3)
        for o in (0,1.5,3): s.put('stab',t+o,pad(ty[b],.18*s.b,1.2,1900)[:, :int(.45*SR)]*np.linspace(1,0,int(.45*SR)),1)
        s.put('pad',t,pad(ty[b],4*s.b*.97,.8,700),1)
        if bar>=4: s.line('kim',t,riff if bar%2==0 else riff2,R-12,'kim',1,-.35,0,sc,.8)
        if bar%4==3: s.put('loan',t+3,loan(.6),1,.4); s.put('loan',t+3.5,loan(.5,1700),1,.4)
    for t,p,k in [(32,A,'sao'),(48,B,'sao'),(64,A,'tranh'),(80,B,'tranh'),(112,A,'sao'),(128,B,'tranh'),(144,B,'sao'),(160,A,'tranh'),(176,A,'sao')]: s.line(k,t,p,R,k,1,.2 if k=='tranh' else 0,0,sc)
    s.line('bau',96,[(3,2,'n'),(4,1),(3,1,'r'),(2,3,'v'),(N,1),(5,2,'u'),(4,1),(3,1),(2,4,'r')],R-12,'bau',1.1,0,1,sc)
    for t in (15,63,111,143): s.gliss('tranh',t,0,13,R-12,.35,.045)
    save('doc-song',s.mix({'pad':.24,'stab':.30,'bass':.70,'kick':.85,'snr':.42,'shk':.20,'com':.30,'kim':.42,'tranh':.60,'sao':.40,'bau':.6,'loan':.25},{'pad':.3,'stab':.25,'bass':.02,'kick':.02,'snr':.18,'com':.18,'kim':.18,'tranh':.32,'sao':.45,'bau':.5,'loan':.4},1.3),s.L)
def cho_dem():     # chợ đêm: bouncy, bright
    s=Song(96,160); R=65; ch=[(41,[57,60,65,69]),(46,[58,62,65,70]),(48,[55,60,64,67]),(41,[57,60,65,69])]
    A=[(0,.5),(1,.5),(2,.5),(3,1,'l'),(2,.5),(3,.5),(4,.5),(5,1.5,'r'),(4,.5),(3,1),(2,1),(3,.5),(4,.5),(3,.5),(2,.5),(1,1,'n'),(2,1),(0,3,'r'),(N,1)]
    B=[(5,.75),(6,.25),(7,1,'r'),(6,.5),(5,.5),(4,1),(5,.75),(4,.25),(3,1),(2,.5),(3,.5),(4,1,'n'),(3,.5),(4,.5),(5,1,'l'),(4,.5),(2,.5),(3,1),(5,3,'r'),(N,1)]
    for bar in range(40):
        t=bar*4; b,c=ch[bar%4]
        for o,m,l in [(0,b,.6),(1,b+12,.3),(1.66,b+7,.3),(2,b,.6),(3,b+12,.3),(3.66,b+9,.3)]: s.put('bass',t+o,pluck(m,l*s.b,'bass',.9),1)
        for o in (.66,1.66,2.66,3.66):
            for i,m in enumerate(c[1:]): s.put('chop',t+o+i*.012,pluck(m+12,.12,'nguyet',.7,seed=i),1,.3)
        if bar>=2:
            for o in (0,2,2.66): s.put('kick',t+o,kick(.85))
            for o in (1,3): s.put('snr',t+o,snr(.45)); s.put('clap',t+o,loan(.35,1100),1,-.2)
            for i in range(4):
                for o,v in ((0,.5),(.66,.35)): s.put('shk',t+i+o,shk(v,60),1,.4)
            for o,f in [(0,170),(.66,220),(1.33,220),(2,170),(2.66,250),(3.33,220)]: s.put('com',t+o,drum(f,.5,16),1,-.35)
        s.put('pad',t,pad(c,4*s.b*.97,.7,800),1)
    for t,p,k in [(8,A,'kim'),(24,A,'kim'),(40,B,'tranh'),(56,A,'sao'),(72,B,'sao'),(88,A,'tranh'),(104,B,'tranh'),(120,B,'sao'),(136,A,'kim')]: s.line(k,t,p,R,k,1,{'kim':-.2,'tranh':.2}.get(k,0),0)
    for t in (39,71,103,151): s.gliss('tranh',t,0,15,R-12,.35,.04)
    s.line('tranh',152,[(5,1),(4,.5),(3,.5),(2,1),(1,1),(0,4,'r')],R,'tranh',1,.2)
    save('cho-dem',s.mix({'pad':.22,'bass':.65,'kick':.72,'snr':.32,'clap':.2,'shk':.17,'com':.32,'chop':.22,'kim':.62,'tranh':.60,'sao':.38},{'pad':.3,'bass':.02,'kick':.02,'snr':.2,'com':.2,'chop':.25,'kim':.28,'tranh':.35,'sao':.5,'clap':.3},1.4),s.L)
def dem_rong():    # nước ròng nửa đêm: mystery
    s=Song(58,96); R=60; sc=[0,3,5,7,8.6]; ch=[(36,[48,55,60,63]),(36,[48,55,58,65]),(41,[53,56,60,67]),(43,[55,58,62,65])]
    for bar in range(24):
        t=bar*4; b,c=ch[bar%4]; s.put('pad',t,pad(c,4*s.b,1,520),1); s.put('low',t,pluck(b,3*s.b,'bass',.9),1)
        if bar%2==1: s.put('com',t+2,drum(82,.8,5),1); s.put('com',t+2.5,drum(74,.5,5),1)
        if bar%4==2: s.put('loan',t+3,loan(.6,980),1,.5)
        for i in range(3): s.put('drip',t+rng.random()*4,pluck(84+[0,3,7,10][rng.integers(4)],.2,'tranh',.3),1,rng.random()*1.6-.8)
    P=[(5,2.5,'n'),(4,.5),(3,1,'r'),(3,2,'v'),(N,2),(2,1,'l'),(3,1),(4,2,'u'),(3,1),(2,.5),(1,.5),(0,3,'r'),(N,1)]; Q=[(7,2,'u'),(6,1),(5,1),(4,3,'v'),(N,1),(5,1,'n'),(4,1),(3,1,'r'),(2,1),(1,1,'n'),(0,3,'r'),(N,2)]
    s.line('bau',8,P,R-12,'bau',1.1,0,0,sc); s.line('sao',28,Q,R,'sao',.7,-.2,0,sc); s.line('bau',48,Q,R-12,'bau',1.1,.1,0,sc); s.line('sao',68,P,R,'sao',.7,-.2,0,sc)
    s.gliss('tranh',46,12,0,R,.3,.13); s.gliss('tranh',88,0,14,R-12,.25,.12)
    save('nuoc-rong',s.mix({'pad':.55,'low':.5,'com':.6,'loan':.3,'drip':.10,'bau':.75,'sao':.30,'tranh':.4},{'pad':.5,'low':.1,'com':.6,'loan':.9,'drip':1,'bau':.6,'sao':.9,'tranh':.8},3.6),s.L)
def bolero():     # quán nước ven lộ: slow, tender
    s=Song(90,192); R=69; sc=[0,3,5,7,10]; ch=[(45,[57,60,64,69]),(38,[57,62,65,69]),(43,[55,59,62,67]),(48,[55,60,64,67]),(41,[57,60,65,69]),(38,[57,62,65,69]),(40,[56,59,64,68]),(45,[57,60,64,69])]
    A=[(0,1.5,'n'),(1,.5),(2,1,'l'),(3,1),(2,.5),(3,.5),(2,.5),(1,.5),(2,2,'r'),(3,1.5,'n'),(4,.5),(3,1),(2,1),(1,3,'r'),(N,1),(2,1,'l'),(3,.5),(4,.5),(5,1.5,'n'),(4,.5),(3,1),(2,.5),(3,.5),(2,2,'r'),(1,1),(2,.5),(1,.5),(-1,1,'n'),(1,1),(0,3,'r'),(N,1)]
    B=[(5,1.5,'n'),(4,.5),(5,1),(6,1,'l'),(5,.5),(4,.5),(3,1),(4,2,'r'),(3,1),(4,.5),(3,.5),(2,1,'n'),(3,1),(2,3,'v'),(N,1),(3,1,'l'),(4,.5),(3,.5),(2,1),(1,1),(2,1.5,'n'),(1,.5),(0,1),(-1,1),(1,1,'l'),(2,.5),(1,.5),(-1,1),(1,1),(0,3.5,'r'),(N,.5)]
    for bar in range(48):
        b,c=ch[bar%8]; t=bar*4
        s.put('pad',t,pad(c,4*s.b*.98,1,950),1)
        for o,m,l,v in [(0,b,.9,1),(1.5,b+7,.4,.6),(2,b+7,.9,.85),(3,b+12 if b<45 else b,.8,.75)]: s.put('bass',t+o,pluck(m,l*s.b,'bass',v),1)
        for k,o in enumerate((0,.33,.66,1,1.5,2,2.5,3,3.5)):
            for i,m in enumerate(c[1:] if k else c): s.put('gui',t+o+i*.016,pluck(m,.42*s.b,'nguyet',[.8,.4,.4,.6,.45,.7,.45,.6,.45][k]*.8,seed=i+k),1,.28)
        if bar>=4:
            for o,f,v in [(0,150,.6),(1.5,210,.35),(2,210,.5),(3,170,.45),(3.5,210,.4)]: s.put('com',t+o,drum(f,v,14),1,-.25)
            for i in range(8): s.put('shk',t+i*.5,shk(.42 if i%2==0 else .26,64),1,.4)
            for o in (1,3): s.put('loan',t+o,loan(.32,1250),1,-.45)
    for t,p,k,o in [(16,A,'sao',0),(48,B,'bau',0),(80,A,'tranh',0),(112,B,'sao',0),(144,A,'bau',0)]: s.line(k,t,p,R-(12 if k=='bau' else 0),k,1.05,{'tranh':.15,'sao':-.1}.get(k,0),o,sc)
    for t in (46,110,174): s.gliss('tranh',t,0,11,R-12,.28,.07)
    s.line('tranh',176,[(5,1),(4,.5),(3,.5),(2,1),(1,1),(2,.5),(1,.5),(-1,1),(0,4,'r')],R,'tranh',1,.15,0,sc)
    save('bolero',s.mix({'pad':.36,'bass':.62,'gui':.26,'com':.30,'shk':.13,'loan':.20,'sao':.40,'bau':.72,'tranh':.60},{'pad':.35,'bass':.02,'gui':.25,'com':.22,'shk':.12,'loan':.4,'sao':.6,'bau':.5,'tranh':.45},2.1),s.L)
def khuya():      # chạy xe khuya: slow swing, late-night
    s=Song(76,160); R=62; mj=[0,2,4,7,9]; ch=[(43,[59,62,66,69]),(40,[55,59,62,66]),(45,[55,60,64,67]),(38,[54,57,60,64])]; sw=.13
    A=[(3,1,'n'),(2,.5),(3,.5),(4,1.5,'r'),(3,.5),(2,2,'r'),(N,2),(3,.5),(4,.5),(5,1,'l'),(4,1),(3,1),(2,3,'r'),(N,1)]; B=[(5,1.5,'n'),(4,.5),(3,1),(4,1),(2,2,'r'),(N,1),(1,.5),(2,.5),(3,1,'l'),(2,1),(1,1),(0,1),(1,3,'r'),(N,1)]
    n=s.n; r=np.random.default_rng(8); dust=lp(r.normal(size=n),2600)*.012+hp(r.normal(size=n)*(r.random(n)>.99988),900)*.35; s.bus('dust')[:]+=dust
    for bar in range(40):
        b,c=ch[bar%4]; t=bar*4
        for i,m in enumerate(c): s.put('ep',t+i*.03,pad([m],2.6*s.b,.8,1300)*np.exp(-np.arange(pad([m],2.6*s.b,.8,1300).shape[-1])/SR*1.1),1,-.3+.2*i)
        for i,m in enumerate(c[1:]): s.put('ep',t+2.5+sw+i*.02,pluck(m,.5,'nguyet',.35,seed=i),.8,.2)
        for o,m,l in [(0,b,1.3),(1.5+sw,b,.4),(2.5+sw,b+7,.6),(3.5+sw,b+12,.35)]: s.put('bass',t+o,pluck(m,l*s.b,'bass',.95),1)
        if bar>=2 and not 20<=bar<22:
            for o in (0,1.5+sw,2.25): s.put('kick',t+o,kick(.95 if o==0 else .6))
            for o in (1,3): s.put('snr',t+o+.02,snr(.55))
            for i in range(4):
                for o,v in ((0,.42),(.5+sw,.28)): s.put('shk',t+i+o,shk(v,75),1,.3)
        if bar%8==7: s.put('com',t+3,drum(190,.4),1,-.4); s.put('com',t+3.5+sw,drum(150,.4),1,-.4)
    for t,p,k in [(16,A,'tranh'),(32,B,'sao'),(56,A,'sao'),(72,B,'tranh'),(96,A,'tranh'),(112,B,'sao'),(136,A,'sao')]: s.line(k,t,p,R+5,k,.9,.15 if k=='tranh' else -.12,0,mj)
    s.gliss('tranh',95,0,12,R-7,.25,.07); s.gliss('tranh',152,14,0,R-7,.22,.12)
    save('khuya',s.mix({'ep':.42,'bass':.70,'kick':.74,'snr':.34,'shk':.15,'com':.25,'dust':.5,'tranh':.50,'sao':.32},{'ep':.35,'bass':.02,'kick':.03,'snr':.25,'com':.4,'dust':0,'tranh':.55,'sao':.7},2.4),s.L)
def jingles():
    s=Song(120,8,2); s.gliss('t',0,0,11,62,.6,.045,0); s.line('t',1.3,[(5,.5),(7,.5),(8,.5),(10,2,'r')],62,'tranh',1); s.put('p',1.3,pad([62,66,69,74],1.4,1,1800),.5); s.put('d',1.3,drum(150,.8)); s.put('d',2.3,drum(200,.8)); y=s.mix({'t':.7,'p':.5,'d':.5},{'t':.4,'p':.3,'d':.2},1.4); save('j-xong',y[:, :int(3.6*SR)]*np.minimum(1,np.linspace(6,0,int(3.6*SR))))
    s=Song(120,6,2); s.line('t',0,[(5,.25),(6,.25),(8,1,'r')],67,'tranh',1); y=s.mix({'t':.7},{'t':.4},1.1); save('j-tim',y[:, :int(1.8*SR)]*np.minimum(1,np.linspace(5,0,int(1.8*SR))))
    s=Song(96,8,2); s.line('b',0,[(4,.75,'v'),(2,.5),(1,.5),(0,2,'r')],55,'bau',1,0,1,[0,3,5,7,10]); y=s.mix({'b':.8},{'b':.5},1.6); save('j-rot',y[:, :int(2.8*SR)]*np.minimum(1,np.linspace(5,0,int(2.8*SR))))
    s=Song(120,4,1); s.put('c',0,loan(.8,1900)+0,1); s.line('c',.12,[(8,.2),(10,.7)],67,'tranh',.7); y=s.mix({'c':.7},{'c':.25},.7); save('j-tien',y[:, :int(.8*SR)]*np.minimum(1,np.linspace(4,0,int(.8*SR))))
F={'a':ben_chieu,'b':doc_song,'c':cho_dem,'d':dem_rong,'j':jingles,'e':bolero,'f':khuya}
for k in (sys.argv[1] if len(sys.argv)>1 else 'abcdj'): F[k]()
