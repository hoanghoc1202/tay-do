# Sound effects, all synthesised here.
import numpy as np, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR=32000; R=np.random.default_rng(11); T=lambda d: np.arange(int(d*SR))/SR; N=lambda d: R.normal(size=int(d*SR))
f_=lambda x,a,t,o=2: sosfilt(butter(o,a,t,fs=SR,output='sos'),x); bp=lambda x,a,b,o=2: f_(x,[a,b],'band',o); lp=lambda x,a,o=2: f_(x,a,'low',o); hp=lambda x,a,o=2: f_(x,a,'high',o)
def save(n,y,peak=.85,loop=0,fade=.01):
    if loop:
        k=int(loop*SR); a=np.linspace(0,1,k); y=np.concatenate([y[k:-k],y[-k:]*np.cos(a*np.pi/2)+y[:k]*np.sin(a*np.pi/2)])
    else: k=int(fade*SR); y=y.copy(); y[-k:]*=np.linspace(1,0,k)
    y=y/np.max(np.abs(y))*peak
    with wave.open(f'build/snd/s-{n}.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
def engine(f0,d,res,jit,noise,sh=1.0):
    n=int(d*SR); y=np.zeros(n+SR); per=SR/f0; cnt=int(round(n/per)); per=n/cnt
    for i in range(cnt):
        a=1+R.normal()*jit; p=int(i*per+R.normal()*jit*per*.06)%n; t=T(.12); g=sum(q*np.sin(2*np.pi*f*t+R.random()*.3)*np.exp(-t*k) for f,q,k in res)+noise*bp(N(.12),300,4200)*np.exp(-t*70); y[p:p+t.size]+=g*a
    z=y[:n]; z[:SR]+=y[n:n+SR] if n>=SR else 0; return np.tanh(z*sh)
def body(x,irs): return x
save('may',engine(31.25,1.28,[(95,1,24),(190,.7,30),(430,.45,48),(980,.28,70),(2100,.12,110)],.10,.30,.9),.8)
save('hoi',engine(62.5,1.28,[(75,1,16),(150,.6,24),(310,.3,40),(700,.12,70)],.05,.07,.7),.8)
save('ghe',engine(25,1.28,[(70,1,18),(145,.9,26),(360,.7,42),(820,.45,60),(1700,.25,90)],.16,.55,1.3),.85)
def step(b,g,d,hi):
    t=T(.22); h=np.exp(-t*d); y=bp(N(.22),b,b*4)*h+g*np.sin(2*np.pi*78*t)*np.exp(-t*44)+.35*np.concatenate([np.zeros(int(.055*SR)),(bp(N(.22),hi,hi*2.4)*np.exp(-t*60))[:-int(.055*SR)]]); return y
for i in range(4): save(f'buoc{i+1}',step(420+60*i,.9,70+8*i,1700),.7)
for i in range(2): save(f'co{i+1}',step(900+200*i,.5,34,2600),.5)
for i in range(2): save(f'go{i+1}',step(260,1.2,46,1200)+.5*np.sin(2*np.pi*(170+30*i)*T(.22))*np.exp(-T(.22)*30),.75)
t=T(.3)
for i in range(2): save(f'dam{i+1}',np.sin(2*np.pi*(150-160*t)*t)*np.exp(-t*24)*1.1+bp(N(.3),300+200*i,2600)*np.exp(-t*48)*1.1+hp(N(.3),2500)*np.exp(-t*160)*.6,.9)
t=T(.26); e=np.sin(np.pi*np.clip(t/.24,0,1))**2; save('vung',bp(N(.26),500,2600)*e,.4)
t=T(1.5); sp=bp(N(1.5),300,6500)*np.exp(-t*5)*(1-np.exp(-t*60))+lp(N(1.5),500)*np.exp(-t*7)*2
for k in range(60): 
    p=int((.15+R.random()*1.1)*SR); q=T(.05); f=500+R.random()*1900; b=np.sin(2*np.pi*(f*q+f*4*q*q))*np.exp(-q*85)*R.random()*.5*np.exp(-p/SR*2); m=min(b.size,sp.size-p); sp[p:p+m]+=b[:m]
save('tum',sp,.9)
for i in range(2):
    t=T(.8); y=bp(N(.8),350,3200)*np.sin(np.pi*np.clip(t/.75,0,1))**1.6*(.7+.3*np.sin(t*50+R.random()*6*np.ones_like(t))); save(f'boi{i+1}',y,.5)
t=T(.3); save('cua',np.concatenate([(bp(N(.06),1200,5000)*np.exp(-T(.06)*70)),lp(N(.24),900)*np.exp(-T(.24)*20)*.5]),.6)
t=T(.42); save('dongcua',np.sin(2*np.pi*72*t)*np.exp(-t*17)+lp(N(.42),700)*np.exp(-t*30)*2.2+bp(N(.42),1500,4000)*np.exp(-t*90)*.6,.9)
def horn(fs,d,drv):
    t=T(d); y=sum(np.sign(np.sin(2*np.pi*f*t))*.4+np.sin(2*np.pi*f*t) for f in fs); y=np.tanh(bp(y,350,4200)*drv)*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.03); return y
b=horn([452,456],.13,1.4); save('kenxe',np.concatenate([b,np.zeros(int(.07*SR)),horn([452,456],.24,1.4)]),.5); save('kenhoi',horn([410,512],.55,1.2),.55)
for i in range(2):
    t=T(1.1); y=lp(N(1.1),900)*np.exp(-t*11)*2.6+bp(N(1.1),1500,7000)*np.exp(-t*14)*.9+np.sin(2*np.pi*62*t)*np.exp(-t*13)*1.4
    for k in range(26): p=int(R.random()**2*.7*SR); q=T(.18); f=1200+R.random()*4200; m=min(q.size,y.size-p); y[p:p+m]+=(np.sin(2*np.pi*f*q)*np.exp(-q*40)*R.random()*.32)[:m]
    save(f'tong{i+1}',np.tanh(y),.95)
t=T(.45); save('te',np.sin(2*np.pi*66*t)*np.exp(-t*18)+lp(N(.45),1300)*np.exp(-t*24)*1.4,.85); t=T(.25); save('dap',np.sin(2*np.pi*84*t)*np.exp(-t*30)+bp(N(.25),500,2400)*np.exp(-t*50),.7); t=T(.2); save('nhay',bp(N(.2),700,3000)*np.sin(np.pi*np.clip(t/.19,0,1))**2,.3)
t=T(.06); save('bam',np.sin(2*np.pi*1250*t)*np.exp(-t*110)+.4*np.sin(2*np.pi*2400*t)*np.exp(-t*160),.4)
# loops
d=2.4; y=bp(N(d),900,3200,3)*(1+.4*lp(N(d),14)*20); save('truot',y,.6,.3)
d=5; y=lp(N(d),700)*(1+.5*lp(N(d),1.2)*60); save('gio',y,.7,.6)
d=11; t=T(d); y=lp(N(d),420)*(.6+.4*np.sin(2*np.pi*.23*t))+bp(N(d),500,2200)*np.clip(np.sin(2*np.pi*.31*t+1),0,1)**3*.35
for k in range(170):
    p=int(R.random()*(d-.3)*SR); q=T(.09); f=380+R.random()*900; b=np.sin(2*np.pi*(f*q+f*2.2*q*q))*np.exp(-q*46)*(1-np.exp(-q*300))*R.random()**2*.55; y[p:p+q.size]+=b
save('song',y,.7,.8)
d=12; t=T(d); y=lp(N(d),190,2)*3+bp(N(d),200,900)*.35
for k in range(9):   # bikes passing far away
    p=R.random()*d; s=.6+R.random()*.8; g=np.exp(-((t-p)/s)**2); f=52+R.random()*50; y+=lp(np.sign(np.sin(2*np.pi*f*t*(1-.012*(t-p)))),520)*g*.22
for k in range(4): p=int(R.random()*(d-.5)*SR); h=lp(horn([452+R.random()*60],.16,1.2),1500)*.10; y[p:p+h.size]+=h
save('pho',y,.7,.9)
d=9; t=T(d); y=bp(N(d),3800,5200)*.03
for f,r,a in [(4350,15.5,.5),(4720,13.2,.4),(3980,17.1,.35),(5230,11.7,.22)]: gate=(np.sin(2*np.pi*(.42+R.random()*.3)*t+R.random()*6)>-.3); y+=np.sin(2*np.pi*f*t)*np.clip(np.sin(2*np.pi*r*t),0,1)**2*lp(gate.astype(float),9)*a
for k in range(5): p=int(R.random()*(d-.6)*SR); q=T(.32); b=np.clip(np.sin(2*np.pi*24*q),0,1)*np.sin(2*np.pi*(310+R.random()*60)*q)*np.sin(np.pi*q/.32)*.7; y[p:p+q.size]+=b
save('de',y,.5,.7)
d=12; t=T(d); y=np.zeros(t.size)
for k in range(46):
    p=R.random()*(d-1); f=2600+R.random()*2600; a=R.random()**1.5*.8
    for j in range(R.integers(1,6)): q=T(.05+R.random()*.06); w=f*(1+.25*np.sin(np.pi*q/q[-1]*(1+R.integers(0,2)))*(1 if R.random()<.5 else -1)); b=np.sin(2*np.pi*np.cumsum(w)/SR)*np.maximum(0,np.sin(np.pi*q/q[-1]))**1.3*a; i=int((p+j*.13)*SR); m=min(b.size,y.size-i); y[i:i+m]+=b[:m]
ir=N(.7)*np.exp(-T(.7)*8); y=y+fftconvolve(y,ir)[:y.size]*.03; save('chim',y,.5,.5)
print('ok')
t=T(1.2); save('trong',np.sin(2*np.pi*(74*t+1.6*(1-np.exp(-t*26))))*np.exp(-t*4.6)+lp(N(1.2),420)*np.exp(-t*34)*2,.95)
t=T(.35); save('linh',sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in [(1318,9,.6),(1976,12,.5),(2637,16,.3)])*np.minimum(1,t/.004),.35)
t=T(1.6); save('phao',lp(N(1.6),1400)*np.exp(-t*5.5)*1.8+np.sin(2*np.pi*58*t)*np.exp(-t*7)+hp(N(1.6),2500)*(R.random(t.size)<.02)*np.exp(-t*2.2)*2.2,.85)
