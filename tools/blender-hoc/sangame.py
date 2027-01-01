# blender -b -P sangame.py   xong8.pkl -> ../../build/people/hoc.{json,bin} + 6 hình
import sys,os,pickle,json,zlib,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from than import *
M=pickle.load(open(D+'/xong8.pkl','rb')); OUT=D+'/../../build/people/'; E,R,U,Lw,BR,BW=(M[k] for k in('E','R','U','Lw','BR','BW'))
for k_ in('ao','quan'): m_=M[k_]; u_=m_['UV'][m_['F']]; m_['F']=m_['F'][np.linalg.norm(u_-np.roll(u_,1,1),axis=2).max(1)<.15]   # bỏ mặt vắt ngang tấm hình
H=Dau(M['dau']['P'],M['dau']['F']); rng=np.random.default_rng(4)
def dec(m,want):
    """giảm tam giác, giữ đường trải; pháp tuyến, trọng số lấy lại từ bản gốc"""
    _,id_=np.unique(np.round(m['P']*2e5).astype(np.int64),axis=0,return_inverse=True); m=dict(m); m['id']=id_.ravel(); i,n,f,e,be=topo(m); P=np.zeros((n,3)); P[i]=m['P']; ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]); f=f[ok]; F0=m['F'][ok]; o=mesh('t',P,f); me=o.data
    uv=me.uv_layers.new(name='UV'); uv.data.foreach_set('uv',m['UV'][F0.ravel()].astype(np.float32).ravel())
    if want<len(f): q=o.modifiers.new('d','DECIMATE'); q.ratio=want/len(f); q.use_collapse_triangulate=True; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
    me=o.data; me.calc_loop_triangles(); nv=len(me.vertices); g=lambda a,k,c,t=np.float32:(lambda b:(a.foreach_get(k,b),b.reshape(-1,c))[1])(np.empty(len(a)*c,t)); P=g(me.vertices,'co',3).astype(float); N=g(me.vertices,'normal',3).astype(float); lv=g(me.loops,'vertex_index',1,np.int32).ravel(); uv=g(me.uv_layers[0].data,'uv',2); tl=g(me.loop_triangles,'loops',3,np.int32)
    key=np.round(uv*20000).astype(np.int64); _,f1,inv=np.unique(np.stack([lv,key[:,0],key[:,1]],1),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); r=dict(P=P[lv[f1]],UV=uv[f1].astype(float),F=inv[tl]); N=N[lv[f1]]; bpy.data.objects.remove(o)
    k=KDTree(len(m['P'])); [k.insert(Vector(p),j) for j,p in enumerate(m['P'])]; k.balance(); J=[]
    for p,n_ in zip(r['P'],N): c=k.find_n(Vector(p),6); d0=c[0][2]; J.append(max(c,key=lambda q:float(m['N'][q[1]]@n_)-200*(q[2]-d0))[1])
    J=np.array(J); r['N']=m['N'][J]; r['W']=m['W'][J]; r['ao']=m['ao'][J] if 'ao' in m else np.ones(len(J)); r['C']=m['C'][J] if 'C' in m else None; return r
s8=lambda c:np.clip(np.asarray(c,float),0,1)**(1/2.2)*255
LOD=[[],[],[]]
def add(l,m,ly=0,fl=0,gl=60,pal=0,part=0,C=None,T=None,ao=None):
    n=len(m['P']); V=np.zeros((n,24),np.uint8); gm=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); V[:,:6]=np.clip(np.round(gm(m['P'])*16000),-32767,32767).astype(np.int16).view(np.uint8).reshape(n,6)
    t=gm(T) if T is not None else np.tile([0.,1,0],(n,1)); q=t/np.maximum(np.abs(t).sum(1,keepdims=True),1e-9); x,y=q[:,0].copy(),q[:,1].copy(); k=q[:,2]<0; x2=(1-np.abs(y))*np.where(x<0,-1,1); y2=(1-np.abs(x))*np.where(y<0,-1,1); x=np.where(k,x2,x); y=np.where(k,y2,y); oc=(np.round((x*.5+.5)*255)*256+np.round((y*.5+.5)*255)-32768).astype(np.int16); V[:,6:8]=oc[:,None].view(np.uint8).reshape(n,2)
    V[:,8:11]=np.clip(np.round(gm(m['N'])*127),-127,127).astype(np.int8).view(np.uint8); V[:,11]=part; V[:,12:16]=np.clip(np.round(m['UV']*4096),-32767,32767).astype(np.int16).view(np.uint8).reshape(n,4); V[:,16:19]=255 if C is None else np.clip(np.round(C),0,255); a=m.get('ao') if ao is None else ao; V[:,19]=255 if a is None else np.clip(np.round(a*255),0,255); V[:,20],V[:,21],V[:,22],V[:,23]=ly,fl,gl,pal
    W=m['W']; ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); q=np.round(w*255).astype(int); q[:,0]+=255-q.sum(1); S=np.concatenate([ix,q],1).astype(np.uint8); LOD[l].append((V,S,np.asarray(m['F'])))
def solid(m,ns,**k):
    for l,w in enumerate(ns):
        if w: add(l,dec(m,w),**k)
solid(M['dau'],(12500,1700,420),ly=200,fl=10,gl=105); solid(M['tay'],(11500,900,220),ly=201,fl=10,gl=95); solid(M['ao'],(7000,1000,260),ly=202,fl=34,gl=25,pal=1); solid(M['quan'],(6000,800,210),ly=202,fl=34,gl=30,pal=2)
# ---- giày tây dựng mới: thân, mũi có đường may, viền đế, gót
def giay(l,nt,na):
    gi=M['giay']; kd=KDTree(len(gi['P'])); [kd.insert(Vector(p),i) for i,p in enumerate(gi['P'])]; kd.balance(); zb=gi['P'][:,2].min()
    for s in(1,-1):
        g=gi['P'][gi['P'][:,0]*s>0]; y0,y1=g[:,1].max()-.009,g[:,1].min()-.010; cx=float((g[:,0].min()+g[:,0].max())/2); Lg=y0-y1
        t=np.r_[np.linspace(0,1,nt//4)**2*.12,np.linspace(.12,.86,nt-nt//4-nt//3+2)[1:-1],1-.14*(1-np.linspace(0,1,nt//3))**2] if nt>8 else np.array([0,.03,.12,.35,.6,.8,.93,1.])
        if nt>8: t=np.unique(np.r_[t,.765,.772,.779])
        n=len(t); K=[0,.12,.3,.45,.62,.72,.86,1]; w=np.interp(t,K,[.0325,.0330,.0300,.0325,.0425,.0450,.0395,.0330]); ends=np.sqrt(np.clip(1-(np.clip(.12-t,0,1)/.12)**2,0,1))*np.clip(1-(np.clip(t-.80,0,1)/.20)**2.6,0,1)**.5
        mid=cx+s*np.interp(t,K,[0,0,.000,.000,.000,-.001,-.005,-.010]); y=y0-Lg*t; z0=.0112+.012*ss(.42,.27,t)+.006*ss(.78,1,t)**1.5; h=np.interp(t,[0,.16,.30,.42,.52,.62,.74,.86,1],[.040,.052,.092,.088,.066,.050,.041,.036,.030]); h=h*np.clip(1-(np.clip(t-.84,0,1)/.16)**3.2,0,1)**.5
        if nt>8: k=np.ones(9)/9; h=np.interp(t,np.linspace(0,1,200),np.convolve(np.pad(np.interp(np.linspace(0,1,200),t,h),4,'edge'),k,'valid')); h[-1]=0
        seam=np.exp(-((t-.772)/.0035)**2)
        def strip(R,col,gl,flip,cap=0,ao=None):
            R=np.array(R); a,b=R.shape[:2]; P=R.reshape(-1,3); F=[]
            for i in range(a-1):
                for j in range(b-1): q=i*b+j; F+=[(q,q+b,q+1),(q+1,q+b,q+b+1)]
            F=np.array(F); u=R[1:]-R[:-1]; N=np.zeros_like(P); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(N,F[:,k],fn) for k in range(3)]; N=nz(N+1e-12)
            c_=np.array([cx,(y0+y1)/2,zb+.02]); 
            if np.sum(np.sum(fn*(P[F].mean(1)-c_),1))<0: F=F[:,::-1]; N=-N
            J=[kd.find(Vector(p))[1] for p in P]; add(l,dict(P=P,N=N,UV=np.zeros((len(P),2)),F=F,W=gi['W'][J]),ly=0,fl=0,gl=gl,C=col.reshape(-1,3) if col is not None else None,ao=np.ones(len(P)) if ao is None else ao.ravel())
        ph=np.linspace(0,np.pi,na); R=[];C=[];A=[]
        for i in range(n):
            e=max(ends[i],.0005); c_,s_=np.cos(ph),np.sin(ph); hi=s_**(.72 if t[i]>.5 else .5); xw=np.sign(c_)*np.abs(c_)**.78*w[i]*e*(1-.10*hi*(t[i]<.5)); R.append(np.stack([mid[i]+xw,np.full(na,y[i]),zb+z0[i]+hi*(h[i]-.0009*seam[i])],1)); C.append(np.stack([np.full(na,v) for v in(s8([.011])[0]*(1-.55*seam[i]),s8([.0105])[0]*(1-.55*seam[i]),s8([.0115])[0]*(1-.55*seam[i]))],1)); A.append(.55+.45*ss(0,.35,hi))
        strip(R,np.array(C),188,0,ao=np.array(A))
        if l==2: continue
        # viền đế bo quanh: bên ngoài trái rồi vòng qua phải
        def ring(t_idx,of,prof,col,gl):
            I=list(t_idx); xl=[(mid[i]+(w[i]*max(ends[i],.0005)),y[i],i) for i in I]; xr=[(mid[i]-(w[i]*max(ends[i],.0005)),y[i],i) for i in I[::-1]]; O=xl+xr+xl[:1]; Q=np.array([[a_,b_] for a_,b_,_ in O]); d=np.roll(Q[:-1],-1,0)-np.roll(Q[:-1],1,0); nn=np.stack([-d[:,1],d[:,0]],1); nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9); m0=Q[:-1].mean(0); nn*=np.sign(np.sum(nn*(Q[:-1]-m0),1).sum()); nn=np.r_[nn,nn[:1]]; R=[]
            for (a_,b_,i),n_ in zip(O,nn): zt=z0[i]; R.append([[a_+n_[0]*o,b_+n_[1]*o,zb+zz(zt)] for o,zz in prof]+[[mid[i],b_,zb+prof[-1][1](zt)]])
            strip(R,np.tile(s8(col),(len(R)*(len(prof)+1),1)),gl,0)
        ring(range(n),0,[(-.003,lambda z:z+.0022),(.0022,lambda z:z+.0020),(.0032,lambda z:z),(.0032,lambda z:z-.0065),(.0018,lambda z:max(z-.0085,0))],[.010,.0095,.0095],110)
        k=[i for i in range(n) if t[i]<.285]; ring(k,0,[(.0012,lambda z:z-.006),(.0022,lambda z:.001),(.0015,lambda z:0)],[.008,.008,.008],120)
giay(0,44,23); giay(1,12,8); giay(2,8,5)
for m in M['mat']: m=dict(m); m['id']=np.arange(len(m['P'])) if 'id' not in m else m['id']; add(0,dec(m,420),ly=200,fl=128,gl=90); add(1,dec(m,40),ly=200,fl=128,gl=90)
big=('ThatLung','CoAo','DayDongHo','MatDongHo')
for m in M['pk']:
    if m['part']==5 or m['name']=='KhoaGiay': continue
    m=dict(m); n=len(m['F']); w0={'CoAo':n,'ThatLung':n,'DayDongHo':520,'MatDongHo':500,'DayChuyen':1100,'VongTay':760}.get(m['name'],n); w1={'CoAo':260,'ThatLung':150,'DayDongHo':50,'MatDongHo':40}.get(m['name'],0); gl=min(int(m['gl']),246); m['ao']=np.full(len(m['P']),.9); tex=1 if m['tint'] else 0
    for l,w in((0,w0),(1,w1)):
        if w: d=dec(m,w); add(l,d,ly=0,fl=m['fl'],gl=gl,pal=m['pal'],C=s8(d['C']*(.50 if m['name'] in('DayChuyen','VongTay','DayDongHo') else 1)))
HW=np.zeros(26); HW[B['HED']]=1
# ---- tóc: nền đậm ôm đầu + lọn thẻ
hd=M['dau']; q,az=hairline(hd['P']); z_=(hd['P'][:,2]-1.624)*1000
for l,(w,of,lim) in enumerate(((1500,.0035,3),(700,.013,1),(220,.015,0))):
    k=(q>lim)&(hd['tai'][:,0]<.3); F=hd['F'][k[hd['F']].all(1)]; u,inv=np.unique(F,return_inverse=True); ed=ss(0,16,q[u]); g_=ss(30,80,z_[u]); m=dict(P=hd['P'][u]+hd['N'][u]*(.0008+of*ed*(1+.5*g_*(l>0)))[:,None],N=hd['N'][u],UV=hd['UV'][u],id=hd['id'][u],F=inv.reshape(-1,3),W=np.tile(HW,(len(u),1))); d=dec(m,w); t=np.array([0,.2,-1.])-d['N']*(d['N']@np.array([0,.2,-1.]))[:,None]; add(l,d,ly=0,fl=1,gl=200,pal=3,C=np.full((len(d['P']),3),(95,205,205)[l]),T=nz(t),ao=np.full(len(d['P']),(.45,.8,.85)[l]))
def cards(G,kinds,wid,rows,keep,cross,lodi):
    EC=(-1,1) if lodi==0 else (-1,0,1); K=len(EC); P=[];N=[];T=[];UV=[];F=[];C=[];A=[];n=0
    for gi_,(g,kd) in enumerate(zip(G,kinds)):
        if gi_%keep: continue
        s=np.linspace(0,len(g)-1,rows); i=np.minimum(s.astype(int),len(g)-2); g2=g[i]+(g[i+1]-g[i])*(s-i)[:,None]; tt=nz(np.gradient(g2,axis=0)); nn=np.array([H.near(p)[1] for p in g2]); nn=nz(nn-tt*np.sum(nn*tt,1)[:,None]); w0=wid*{'top':1.1,'front':.95,'side':1.,'nape':1.}[kd]*rng.uniform(.8,1.2); dd=np.array([H.near(p)[2] for p in g2])*1000
        for c_ in range(cross):
            a=rng.normal(0,.22)+(0,.75,-.75)[c_]; b0=np.cross(tt,nn); b=b0*math.cos(a)+nn*math.sin(a); g3=g2+(b0*rng.normal(0,.0022)+nn*rng.normal(0,.0012))*np.linspace(.3,1,rows)[:,None]; nk=nz(np.cross(b,tt)); nk*=np.sign(np.sum(nk*nn,1))[:,None]+1e-9; nk=nz(nk+nn*.9); col=int(rng.integers(0,6)); tone=rng.uniform(205,255)
            for r in range(rows):
                t=r/(rows-1); w=w0*(.75+.25*min(1,t*5))*(1-.80*ss(.35,1,t))
                for e in EC: P.append(g3[r]+b[r]*e*w*.5+nn[r]*(1-e*e)*w*.10); N.append(nz(nk[r]+b[r]*e*.45)); T.append(tt[r]); UV.append([col/8+.004+.117*(e*.5+.5),.998-t*.61]); C.append([tone]*3); A.append(np.clip((.34+.66*ss(.5,15,dd[r]))*(.75+.25*ss(0,.2,t)),0,1))
            for r in range(rows-1):
                for k in range(K-1): a_=n+r*K+k; F+=[(a_,a_+K,a_+1),(a_+1,a_+K,a_+K+1)]
            n+=rows*K
    return dict(P=np.array(P),N=np.array(N),UV=np.array(UV),F=np.array(F),W=np.tile(HW,(len(P),1))),np.array(T),np.array(C),np.array(A)
G,KD=list(M['toc']),M['loai']; tall=lambda k:k in('top','front')
for part,sel in((5,True),(0,False)):
    ix=[i for i in range(len(G)) if tall(KD[i])==sel]; a,b=[G[i] for i in ix],[KD[i] for i in ix]
    m,T,C,A=cards(a,b,.0115,6,1,3,0); add(0,m,ly=203,fl=65,gl=200,pal=3,part=part,C=C,T=T,ao=A); m,T,C,A=cards(a,b,.026,4,3,1,1); add(1,m,ly=203,fl=65,gl=200,pal=3,part=part,C=C,T=T,ao=A)
# ---- mày, mi
for sx in(1,-1):
    P=[];N=[];UV=[];F=[];n=14
    for i in range(n):
        t=i/(n-1); x=12.5+45.5*t; z=np.interp(x,BR[:,0],BR[:,1]); w=np.interp(t,np.linspace(0,1,6),BW)*.72+1.2
        for e in(-1,1): c,nn=H.front(sx*x/1000,1.624+(z+e*w)/1000); P.append(c+nn*.0021); N.append(nn); UV.append([.008+.477*t,.25+.13*(e*.5+.5)])
    for i in range(n-1): a=i*2; F+=[(a,a+2,a+1),(a+1,a+2,a+3)] if sx<0 else [(a,a+1,a+2),(a+1,a+3,a+2)]
    add(0,dict(P=np.array(P),N=np.array(N),UV=np.array(UV),F=np.array(F),W=np.tile(HW,(len(P),1))),ly=203,fl=65,gl=170,pal=3,C=np.full((len(P),3),235),T=np.tile([sx*.9,0,.3],(len(P),1)),ao=np.ones(len(P)))
    for C0,v0,v1,l0,l1,up in((U,.163,.236,.0045,.0072,.50),(Lw,.104,.134,.0022,.0034,-.45)):
        P=[];N=[];UV=[];F=[]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C0,axis=0),axis=1))]; s/=s[-1]
        for i in range(12):
            t=i/11; c=np.array([np.interp(t,s,C0[:,k]) for k in range(3)]); o=nz(c-E); d=nz(np.array([o[0]*.8+.35*(t-.35),-1.,up])); l=l0+(l1-l0)*t; c=c+np.array([0,-.0004,0]); P+=[c*[sx,1,1],(c+d*l)*[sx,1,1]]; nn=nz(np.array([0,-.6,.8 if up>0 else -.8])); N+=[nn,nn]; UV+=[[.006+.488*t,v0],[.006+.488*t,v1]]
        for i in range(11): a=i*2; F+=[(a,a+2,a+1),(a+1,a+2,a+3)]
        add(0,dict(P=np.array(P),N=np.array(N),UV=np.array(UV),F=np.array(F),W=np.tile(HW,(len(P),1))),ly=203,fl=65,gl=120,pal=3,C=np.full((len(P),3),120),T=np.tile([0,-.8,.5],(len(P),1)),ao=np.ones(len(P)))
# ---- nón bảo hiểm cũ giữ lại
for l in range(3):
    o=old_parts(l); k=o['part']==1; f=o['I'][k[o['I']].all(1)]; u,inv=np.unique(f,return_inverse=True); LOD[l].append((o['V'][u].copy(),o['S'][u].copy(),inv.reshape(-1,3)))
buf=b''; L=[]
for l in LOD:
    o=0; F=[]
    for V,S,f in l: F.append(f+o); o+=len(V)
    F=np.concatenate(F); assert o<65536,o; buf+=np.concatenate([v for v,_,_ in l]).tobytes()+np.concatenate([s for _,s,_ in l]).tobytes()+F.astype(np.uint16).tobytes(); L.append([o,int(F.size)])
open(OUT+'hoc.bin','wb').write(buf); json.dump(dict(name='hoc',sk='m',sc=1/16000,size=1024,layers=4,tex=['hoc-0','hoc-1','hoc-2','atlas'],lods=L),open(OUT+'hoc.json','w')); print('XONG GAME',[(a,b//3) for a,b in L])
# ---- hình
def png(fn,a):
    a=a[::-1]; h,w=a.shape[:2]; raw=np.concatenate([np.zeros((h,1),np.uint8),a.reshape(h,-1)],1).tobytes(); ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)); open(fn,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,6))+ch(b'IEND',b''))
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055); GAIN=.84/np.array([.68,.60,.535])
for i,(c,n) in enumerate(M['IM']):
    k=c.shape[0]//1024; ds=lambda a:a.reshape(1024,k,1024,k,-1).mean((1,3)); c=ds(c)[...,:3].astype(float); n=ds(n).astype(float); al=np.zeros((1024,1024)); v=(np.arange(1024)+.5)/1024; V,Ux=np.meshgrid(v,v,indexing='ij')
    if i==0: eye=(Ux>.655)&(Ux<.965)&(V>.195)&(V<.505); c=np.where(eye[...,None],c,c*GAIN)
    if i==1: c=np.where((V>.3575)[...,None],c*GAIN,c)
    if i==2: al[:]=1; lo=V<.5; c=np.where(lo[...,None],c/.021*np.array([.037,.051,.091]),c)
    if i==0: n[...,3]=.45+.55*n[...,3]
    nn=nz(n[...,:3]); nn=np.stack([nn[...,0],nn[...,2],-nn[...,1]],-1); q=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8)
    png(OUT+f'hoc-{i}-c.png',np.concatenate([q(srgb(np.clip(c,0,1))),q(al)[...,None]],-1)); png(OUT+f'hoc-{i}-n.png',np.concatenate([q(nn*.5+.5),q(np.clip(n[...,3:],0,1))],-1))
print('XONG HINH')
