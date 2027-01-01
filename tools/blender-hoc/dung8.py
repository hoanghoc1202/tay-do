# blender -b -P dung8.py -- [cỡ hình]   từ manh.pkl: phụ kiện, hình da và vải, tóc, ánh sáng -> hoc.blend + xong.pkl
import sys,os,pickle; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from than import *
KINH=os.environ.get('KINH')=='1'
TS=int(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 2048
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
M=pickle.load(open(D+'/manh7.pkl','rb')); E,R,G=M['E'],M['R'],M['G']; rng=np.random.default_rng(7)
bvh=lambda *a:BVHTree.FromPolygons([tuple(p) for m in a for p in m['P']],[tuple(int(i+o) for i in f) for m,o in zip(a,np.cumsum([0]+[len(m['P']) for m in a[:-1]])) for f in m['F']])
hd,ar,sh,tr=M['dau'],M['tay'],M['ao'],M['quan']; sh=hem(sh,lambda p:p[2]>.99); tr=hem(tr,lambda p:p[2]<.11,.02)
tD,tA,tS,tQ=bvh(hd),bvh(ar),bvh(sh),bvh(tr); arm=lambda P:(np.abs(P[:,0])-.195)*AD[0]+(P[:,2]-1.384)*AD[2]
OUT=np.array([math.cos(.64),0,math.sin(.64)])
# ---------- mảnh rời tô màu theo đỉnh (không dùng hình)
PK=[]
def grid(Q,closed=False,flip=False):
    a,b=Q.shape[:2]; F=[]
    for i in range(a if closed else a-1):
        for j in range(b-1): p,q,r,s=i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+j+1,i*b+j+1; F+=[(p,q,r),(p,r,s)] if not flip else [(p,r,q),(p,s,r)]
    m=dict(P=Q.reshape(-1,3),F=np.array(F)); m['id']=np.arange(len(m['P'])); m['UV']=np.zeros((len(m['P']),2)); return normals(m)
def near_w(P,src):
    k=KDTree(len(src['P'])); [k.insert(Vector(p),i) for i,p in enumerate(src['P'])]; k.balance(); return src['W'][[k.find(Vector(p))[1] for p in P]]
def piece(name,m,col,W,rough=.5,metal=0,fl=0,pal=0,gl=90,part=0,tint=None):
    n=len(m['P']); m['C']=np.tile(col,(n,1)).astype(float) if np.ndim(col)==1 else np.asarray(col,float); m['W']=W if np.ndim(W)==2 else np.tile(W,(n,1)); m.update(name=name,rough=rough,metal=metal,fl=fl,pal=pal,gl=gl,part=part,tint=tint); PK.append(m); return m
def onehot(**k):
    w=np.zeros(26); 
    for a,b in k.items(): w[B[a]]=b
    return w
def outw(m,c):
    """lật nếu mặt quay vào trong tâm c"""
    if np.mean(np.sum(m['N']*(m['P']-c),1))<0: m['F']=m['F'][:,::-1]; m['N']=-m['N']
    return m
# ---- cổ áo polo bẻ
ax0=np.array([0,.012,0]); ns=61; sv=np.linspace(-1,1,ns); ROW=[]
def ray_out(t,z,dirx,diry,o=ax0):
    p=Vector((o[0],o[1],z)); best=None
    a,n,i,d=t.ray_cast(p,Vector((dirx,diry,0)),.4); return np.array(a) if a is not None else None
body_bt=bvh(hd)
for s in sv:
    a=s*(math.pi-.60); dx,dy=math.sin(a),math.cos(a); k=abs(s); zb=1.503-.033*ss(.25,1,k); rs=[]
    for z in(zb,zb+.022,zb+.030): 
        q=ray_out(body_bt,z,dx,dy); rs.append(np.hypot(*(q[:2]-ax0[:2])) if q is not None else .072)
    r0=min(max(rs[1],.050),.100); pt=lambda r,z:np.array([dx*r,ax0[1]+dy*r,z]); h_=.023-.007*ss(.5,1,k)
    lean=.006*ss(.6,1,k); rt=min(max(rs[2],.048),r0+.002); prof=[pt(r0+.0030+lean,zb-.004),pt((r0+rt)/2+.0035+lean,zb+h_*.5),pt(rt+.0040+lean,zb+h_),pt(rt+.0062+lean,zb+h_+.0030),pt(rt+.0092+lean,zb+h_+.0004)]
    L=.060+.012*ss(.60,1,k)**1.5; p=prof[-1].copy(); e_=float(ss(.72,1,k)); dr=np.array([dx*.80*(1-e_)+math.copysign(.62,s)*e_,dy*.80*(1-e_)-.30*e_,-1.]); dr/=np.linalg.norm(dr)
    for q in range(8):
        p=p+dr*L/8; c,n,i,d=tS.find_nearest(Vector(p)); c,n=np.array(c),np.array(n); h=(p-c)@n
        p=p+n*(max(.0046-h,0)+min(.0052-h,0)*min(1.,.15+.22*q))
        prof.append(p.copy())
    c,n,i,d=tS.find_nearest(Vector(p)); prof.append(p-np.array(n)*.0022); ROW.append(prof)
Q=np.array(ROW); 
for _ in range(6): 
    for e0 in(0,1,-2,-1): Q[e0,1:-1]=Q[e0,1:-1]*.5+(Q[e0,:-2]+Q[e0,2:])*.25
for _ in range(8): Q[1:-1]=Q[1:-1]*.5+(Q[:-2]+Q[2:])*.25
for i_ in range(ns):   # mép trước lá cổ thẳng từ nếp gấp xuống đầu nhọn
    w_=float(ss(.80,.97,abs(sv[i_]))); A_,B_=Q[i_,4].copy(),Q[i_,12].copy()
    w2=float(ss(.84,.96,abs(sv[i_]))); Q[i_,:3]=Q[i_,:3]*(1-w2)+(Q[i_,3]*np.array([.6,.5,.3])[:,None]+Q[i_,5]*np.array([.4,.5,.7])[:,None]-np.array([0,-.0012,.0006]))*w2
    for j_ in range(5,12):
        p=Q[i_,j_]*(1-w_)+(A_+(B_-A_)*(j_-4)/8)*w_; c,n,i,d=tS.find_nearest(Vector(p)); c,n=np.array(c),np.array(n); h=(p-c)@n; Q[i_,j_]=p+n*max(.0044-h,0)
m=grid(Q); m=outw(m,np.array([0,.012,1.50])); piece('CoAo',m,[.84,.84,.84],near_w(m['P'],sh)*.0+np.array(onehot(CHE=.55,NEK=.45)),.9,fl=32,pal=1,gl=25,tint='ao')
# nẹp áo và nút
for z in(1.372,1.335):
    a,n,i,d=tS.ray_cast(Vector((.0,-.5,z)),Vector((0,1,0))); a,n=np.array(a),np.array(n); u=nz(np.cross(n,[0,0,1.])); v=np.cross(u,n); th=np.linspace(0,2*np.pi,17)[:-1]
    Qb=np.array([[a+n*.0032+(u*math.cos(t)+v*math.sin(t))*r_+n*h2 for r_,h2 in((0.00001,.0004),(.0032,.0002),(.0048,.0009),(.0055,.0002),(.0055,-.002))] for t in th]); m=outw(grid(Qb,True),a-n*.01); piece('Nut',m,[.022,.020,.019],near_w(m['P'],sh),.25,gl=220)
# ---- thắt lưng
def waist(z,n=96):
    r=[]; c=np.array([0,.012,0])
    for i in range(n):
        a=i*2*math.pi/n; b=max((np.hypot(*(np.array(q)[:2]-c[:2])) for t in(tQ,tS) for q in[t.ray_cast(Vector((math.sin(a)*.4,c[1]-math.cos(a)*.4,z)),Vector((-math.sin(a),math.cos(a),0)))[0]] if q is not None),default=.14); r.append(b)
    r=np.array(r); 
    for _ in range(8): r=np.maximum(r,(np.roll(r,1)+np.roll(r,-1))/2)*.5+(np.roll(r,1)+np.roll(r,-1))*.25
    return r
r1=np.maximum(waist(.956),waist(.980)); Q=[]
for i in range(96):
    a=i*2*math.pi/96; p=lambda r,z:np.array([math.sin(a)*r,.012-math.cos(a)*r,z]); r=r1[i]+.0012; Q.append([p(r-.004,.9485),p(r+.0028,.9485),p(r+.0036,.951),p(r+.0036,.983),p(r+.0028,.9855),p(r-.004,.9855)])
m=outw(grid(np.array(Q),True),np.array([0,.012,.967])); WL=onehot(PEL=.8,SPI=.2); piece('ThatLung',m,[.030,.016,.010],WL,.38,gl=190)
yb=-r1[0]+.012-.0040; 
def box(c,sx,sy,sz,u=np.array([1.,0,0]),v=np.array([0,1.,0]),w=np.array([0,0,1.]),bev=.18):
    import itertools; P=[];F=[]
    o=bpy.data.meshes.new('b'); import bmesh; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1.); [setattr(q,'co',Vector((q.co.x*sx,q.co.y*sy,q.co.z*sz))) for q in bm.verts]; bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(sx,sy,sz)*bev,segments=2,affect='EDGES'); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bm.verts.ensure_lookup_table(); P=np.array([tuple(q.co) for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free(); P=c+P[:,:1]*u+P[:,1:2]*v+P[:,2:]*w; m=dict(P=P,F=F,id=np.arange(len(P)),UV=np.zeros((len(P),2))); return outw(normals(m),c)
ST=[.62,.60,.57]
for c,s in(((0,yb-.003,.9855),(.046,.004,.0045)),((0,yb-.003,.9485),(.046,.004,.0045)),((-.0215,yb-.003,.967),(.0045,.004,.041)),((.0215,yb-.003,.967),(.0045,.004,.041)),((.008,yb-.0042,.967),(.030,.0026,.0032))): piece('Khoa',box(np.array(c),*s),ST,WL,.22,1,gl=250)
# ---- đồng hồ tay trái, vòng tay phải
def around(t,at,n,side):
    c=np.array([side*(.195+AD[0]*at),.013,1.384+AD[2]*at]); u=OUT*[side,1,1]; v=np.array([0,-1.,0]); w=AD*[side,1,1]; r=[]
    for i in range(n):
        a=i*2*math.pi/n; d=u*math.cos(a)+v*math.sin(a); q=t.ray_cast(Vector(c),Vector(d),.12)[0]; r.append(np.linalg.norm(np.array(q)-c) if q is not None else .03)
    r=np.array(r); [r.__setitem__(slice(None),r*.5+(np.roll(r,1)+np.roll(r,-1))*.25) for _ in range(5)]; return c,u,v,w,r
c,u,v,w,r=around(tA,.508,60,1); Q=[];C=[]
for i in range(60):
    a=i*2*math.pi/60; d=u*math.cos(a)+v*math.sin(a); j=.0006*(i%3==0); wd=.0085 if math.cos(a)<.6 else .0105
    Q.append([c+d*(r[i]+.0005)-w*wd,c+d*(r[i]+.0034-j)-w*wd,c+d*(r[i]+.0040-j)-w*wd*.38,c+d*(r[i]+.0036-j)-w*wd*.30,c+d*(r[i]+.0036-j)+w*wd*.30,c+d*(r[i]+.0040-j)+w*wd*.38,c+d*(r[i]+.0034-j)+w*wd,c+d*(r[i]+.0005)+w*wd])
m=outw(grid(np.array(Q),True),c); Wt=onehot(FOL=.7,HAL=.3); piece('DayDongHo',m,ST,Wt,.25,1,gl=250)
o=c+u*(r[0]+.0035); th=np.linspace(0,2*np.pi,49)[:-1]; pr=[(.00001,.0052),(.0105,.0052),(.0135,.0052),(.0150,.0066),(.0172,.0062),(.0186,.0046),(.0188,.0005),(.0180,-.003)]
Qd=np.array([[o+(v*math.cos(t)+w*math.sin(t))*q+u*hh for q,hh in pr] for t in th]); m=outw(grid(Qd,True),o-u*.01); C=[]
for t in th:
    for q,hh in pr: C.append([.010,.016,.030] if q<.014 else [.02,.03,.055] if q<.0165 else ST)
piece('MatDongHo',m,np.array(C),Wt,.16,1,gl=250)
for a,l,wd in((.9,.0085,.0011),(-2.1,.0062,.0014)): dd=v*math.cos(a)+w*math.sin(a); piece('Kim',box(o+u*.0056+dd*l*.5,l,wd,.0005,dd,np.cross(u,dd),u),[.8,.8,.78],Wt,.3,gl=230)
for k in range(12): a=k*math.pi/6; dd=v*math.cos(a)+w*math.sin(a); piece('Vach',box(o+u*.0055+dd*.0115,.0026,.0009,.0005,dd,np.cross(u,dd),u),[.75,.75,.72],Wt,.3,gl=230)
def chain(pts,rr,col,W,name,n=6):
    pts=np.array(pts); N=len(pts); T=nz(np.roll(pts,-1,0)-np.roll(pts,1,0)); A=nz(np.cross(T,[.3,.2,.93])); B_=np.cross(T,A); Q=np.array([[pts[i]+(A[i]*math.cos(t)*(1.25 if i%4<2 else .8)+B_[i]*math.sin(t)*(.8 if i%4<2 else 1.25))*rr for t in np.linspace(0,2*np.pi,n+1)] for i in range(N)]); m=grid(Q,True); m['id']=np.array([i*(n+1)+j%n for i in range(N) for j in range(n+1)]); m=normals(m); c0=np.repeat(pts,n+1,0); s=np.sum(m['N']*(m['P']-c0)); 
    if s<0: m['F']=m['F'][:,::-1]; m['N']=-m['N']
    return piece(name,m,col,W(m['P']) if callable(W) else W,.22,1,gl=250)
c,u,v,w,r=around(tA,.500,100,-1); chain([c+(u*math.cos(i*2*math.pi/100)+v*math.sin(i*2*math.pi/100))*(r[i]+.0022)+w*(.004*math.cos(i*2*math.pi/100)) for i in range(100)],.0019,ST,onehot(FOR=.75,HAR=.25),'VongTay')
pts=[]
for i in range(170):
    a=i*2*math.pi/170; dx,dy=math.sin(a),-math.cos(a); z=1.492-.040*ss(-.2,1,math.cos(a))+.018*ss(.3,-1,math.cos(a)); q=ray_out(body_bt,z,dx,dy,np.array([0,.018,0])); q=q if q is not None else np.array([dx*.07,.018+dy*.07,z]); q[2]=z; pts.append(q+np.array([dx,dy,.15])*.0024)
pts=np.array(pts); [pts.__setitem__(slice(None),pts*.5+(np.roll(pts,1,0)+np.roll(pts,-1,0))*.25) for _ in range(4)]; chain(pts,.0017,ST,onehot(CHE=.6,NEK=.4),'DayChuyen')
# ---- kính râm (bộ phận riêng để bật tắt)
GL=[]
gx,gz=.0335,1.6225; yf=E[1]-R-.0165
def lens(sx,k): # vòng gọng kiểu phi công bo góc
    P=[]
    for t in np.linspace(0,2*np.pi,57)[:-1]:
        c_,s_=math.cos(t),math.sin(t); w_=.0272; h_=.0205 if s_<0 else .0190; n_=3.0; x_=np.sign(c_)*abs(c_)**(2/n_)*w_*k+(-.0022 if s_<0 else .001)*abs(s_); z_=np.sign(s_)*abs(s_)**(2/n_)*h_*k; x=gx+x_; P.append([sx*x,yf+.30*max(0,x-.012)**1.0*.16+1.9*(max(0,x-.02))**2*.9,gz+z_])
    return np.array(P)
HW=onehot(HED=1)
for sx in(1,-1):
    a=lens(sx,1.); b=lens(sx,.93); c0=a.mean(0); n=np.array([0,-1.,0])
    Q=np.array([[a[i]+n*-.0012,a[i]+n*.0016,b[i]+n*.0016,b[i]+n*-.0012] for i in range(len(a))]); m=outw(grid(Q,True),c0-n*.02); piece('Gong',m,[.012,.012,.013],HW,.28,0,gl=235,part=5)
    Q=np.array([[c0+(b[i]-c0)*k+n*(.0035*(1-k*k)) for k in(.0001,.35,.7,1.)] for i in range(len(b))]); m=outw(grid(Q,True),c0-n*.05); g_=(m['P'][:,2]-gz)/.02; piece('Trong',m,np.clip(np.stack([.050-.034*g_,.019-.013*g_,.010-.006*g_],1),.002,1),HW,.05,0,gl=250,part=5)
    h0=a[np.argmax(a[:,0]*sx)]; h0=np.array([h0[0],h0[1],gz+.009]); ex=sx*.0745
    pth=[h0,np.array([sx*.0705,h0[1]+.010,gz+.010]),np.array([ex,h0[1]+.045,gz+.008]),np.array([ex+sx*.001,E[1]+.062,gz+.006]),np.array([ex,E[1]+.082,gz+.001]),np.array([ex-sx*.001,E[1]+.100,gz-.016])]
    Q=np.array([[p+np.array([sx*a_,0,b_]) for a_,b_ in((-.001,-.0022),(.001,-.0022),(.001,.0022),(-.001,.0022),(-.001,-.0022))] for p in pth]); m=grid(Q); m=outw(m,np.array([0,-.03,gz])) ; piece('Cang',m,[.012,.012,.013],HW,.3,0,gl=235,part=5)
for z_ in(.0062,.0120): piece('Cau',box(np.array([0,yf-.0002,gz+z_]),.018 if z_<.01 else .030,.0022,.0022),[.012,.012,.013],HW,.28,0,gl=235,part=5)
# ---------- giày da đen: lấy khuôn giày cũ
o=old_parts(); s=(o['lay']==201)&(o['pal']==0); f=o['I'][s[o['I']].all(1)]; u_,inv=np.unique(f,return_inverse=True); g3=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1); gi=dict(P=g3(o['P'][u_]),N=g3(o['N'][u_]),UV=o['UV'][u_].astype(float),F=inv.reshape(-1,3)); S_=o['S'][u_]; gi['W']=np.zeros((len(u_),26)); [np.add.at(gi['W'],(np.arange(len(u_)),S_[:,k]),S_[:,4+k]/255.) for k in range(4)]; gi['id']=np.arange(len(u_))
gb=bvh(gi)
for sx in(1,-1):
    for dx_,w_ in((-.011,.0042),(.011,.0042),(0,.022)):
        q=gb.ray_cast(Vector((sx*.116+dx_,-.062,.3)),Vector((0,0,-1)))
        if q[0] is not None: n_=np.array(q[1]); n_=n_ if n_[2]>0 else -n_; u_x=nz(np.cross([0,1.,0],n_)); piece('KhoaGiay',box(np.array(q[0])+n_*.0016,w_,.0085 if w_<.01 else .0036,.0032,u_x,nz(np.cross(n_,u_x)),n_),[.55,.36,.12],gi['W'][np.argmin(np.linalg.norm(gi['P']-np.array(q[0]),axis=1))],.25,1,gl=240)
# ---------- hình: trải từng mảnh vào ba tấm
def rm(U,a,b,c,d): return np.stack([c[0]+(U[:,0]-a[0])/(b[0]-a[0])*(d[0]-c[0]),c[1]+(U[:,1]-a[1])/(b[1]-a[1])*(d[1]-c[1])],1)
def isl(m,pred): # đảo theo tam giác
    c=m['UV'][m['F']].mean(1); return pred(c)
U=hd['UV'].copy(); n=len(U); lab=np.zeros(n,int); c=U[hd['F']].mean(1); L1=np.where((c[:,0]>.63)&(c[:,1]>.143),1,np.where(c[:,1]>.70,2,np.where(c[:,0]<.2,3,np.where(c[:,0]>.72,4,5)))); [lab.__setitem__(hd['F'][:,k],L1) for k in range(3)]; V=U.copy()
V[lab==1]=np.stack([np.interp(U[:,0],[.638,.80,.9955],[.005,.15,.625]),.01+(U[:,1]-.145)/.682*.98],1)[lab==1]; V[lab==2]=rm(U,(.15,.78),(.61,.985),(.645,.70),(.99,.99))[lab==2]; V[lab==3]=rm(U,(.0,.52),(.16,.655),(.645,.55),(.83,.685))[lab==3]; V[lab==4]=rm(U,(.75,.0),(.93,.143),(.845,.55),(.99,.685))[lab==4]; print('NHAN',np.bincount(lab)); hd['UV']=V; hd['layer']=0
U=ar['UV'].copy(); c=U[ar['F']].mean(1); L1=np.where(c[:,1]<.4,np.where(c[:,0]>.563,3,4),np.where(c[:,0]>.4,1,2)); lab=np.zeros(len(U),int); [lab.__setitem__(ar['F'][:,k],L1) for k in range(3)]; V=U.copy()
V[lab==1]=rm(U,(.54,.72),(.762,.91),(.005,.665),(.495,.995))[lab==1]; V[lab==2]=rm(U,(0,.72),(.22,.91),(.505,.665),(.995,.995))[lab==2]; V[lab==3]=rm(U,(.563,.005),(.772,.205),(.005,.365),(.325,.655))[lab==3]; V[lab==4]=rm(U,(.355,.005),(.563,.205),(.335,.365),(.655,.655))[lab==4]; ar['UV']=V; ar['layer']=1
gi['UV']=rm(gi['UV'],(0,.205),(1,.355),(.005,.20),(.995,.355)); gi['layer']=1
sh['UV']=rm(sh['UV'],(.06,.46),(.70,.985),(.005,.505),(.995,.995)); sh['layer']=2; U=tr['UV'].copy(); lb=np.arange(len(U))
while 1:
    o_=lb.copy(); mn=lb[tr['F']].min(1); [np.minimum.at(lb,tr['F'][:,k],mn) for k in range(3)]; lb=lb[lb]
    if (o_==lb).all(): break
V=U.copy(); isls=[lb==q for q in np.unique(lb)]; big=[q for q in isls if U[q,1].max()-U[q,1].min()>.2]; sm_=[q for q in isls if U[q,1].max()-U[q,1].min()<=.2]; print('DAO',[(int(q.sum()),U[q].min(0).round(3).tolist(),U[q].max(0).round(3).tolist()) for q in isls])
bq=np.any(big,0); V[bq]=rm(U,U[bq].min(0),U[bq].max(0),(.005,.085),(.995,.495))[bq]
for i_,q in enumerate(sm_): w0=.99/len(sm_); V[q]=rm(U,U[q].min(0),U[q].max(0)+1e-6,(.005+i_*w0,.005),(.005+(i_+1)*w0-.006,.078))[q]
tr['UV']=V; tr['layer']=2
for k,m in(('dau',hd),('tay',ar),('giay',gi),('ao',sh),('quan',tr)): print('TRAI',k,m['UV'].min(0).round(3),m['UV'].max(0).round(3))
# ---- bóng khe
allb=bvh(hd,ar,sh,tr,gi); dirs=nz(np.random.default_rng(1).normal(size=(28,3)))
def ao(m,dist=.07,pw=1.):
    A=np.empty(len(m['P']))
    for i,(p,n_) in enumerate(zip(m['P'],m['N'])):
        q=Vector(p+n_*.0016); s=0;w_=0
        for d in dirs:
            c_=d@n_
            if c_<0: d=-d; c_=-c_
            hit=allb.ray_cast(q,Vector(d),dist)[3]; w_+=c_; s+=c_*(1 if hit is None else (hit/dist)**.7)
        A[i]=(s/w_)**pw
    i_,n2,f_,e_,be=topo(m); a=np.zeros(n2); a[i_]=A
    for _ in range(2): s=np.zeros(n2); k=np.zeros(n2); np.add.at(s,e_[:,0],a[e_[:,1]]); np.add.at(s,e_[:,1],a[e_[:,0]]); np.add.at(k,e_.ravel(),1); a=a*.5+s/np.maximum(k,1)*.5
    return np.clip(a[i_],.12,1)
for m in(hd,ar,sh,tr,gi): m['ao']=ao(m)
hd['aon']=ao(hd,.016)
# ---- nhiễu
_h=np.random.default_rng(5).random((64,64,64))
def vn(p):
    i=np.floor(p).astype(int); f=p-i; f=f*f*(3-2*f); r=0
    for a in(0,1):
        for b in(0,1):
            for c_ in(0,1): r=r+_h[(i[:,0]+a)&63,(i[:,1]+b)&63,(i[:,2]+c_)&63]*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c_ else 1-f[:,2])
    return r
fb=lambda p,o=3:sum(vn(p*2**k+k*7.3)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def samp(im,x,y):
    h_,w=im.shape; x=np.clip(x,0,w-1.001); y=np.clip(y,0,h_-1.001); i,j=y.astype(int),x.astype(int); fy,fx=y-i,x-j; return (im[i,j]*(1-fx)+im[i,j+1]*fx)*(1-fy)+(im[i+1,j]*(1-fx)+im[i+1,j+1]*fx)*fy
IM=[dict(c=np.zeros((TS,TS,4),np.float32),n=np.zeros((TS,TS,4),np.float32),on=np.zeros((TS,TS),bool)) for _ in range(3)]
def texels(m):
    """mọi điểm hình nằm trong mảnh: trả toạ độ và trọng số"""
    X=m['UV'][m['F']]*TS-.5; a,b,c=X[:,0],X[:,1],X[:,2]; lo=np.floor(X.min(1)).astype(int)-1; hi=np.ceil(X.max(1)).astype(int)+1; DD=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]); ok=np.abs(DD)>1e-9; sz=(hi-lo+1).max(1); res=[]
    for s in np.unique(sz[ok]):
        t=np.where(ok&(sz==s))[0]; gx_,gy_=np.meshgrid(np.arange(s),np.arange(s)); 
        for q in np.array_split(t,max(1,len(t)*s*s//4000000)):
            x=lo[q,0][:,None]+gx_.ravel()[None]; y=lo[q,1][:,None]+gy_.ravel()[None]; A,B_,C_=a[q][:,None],b[q][:,None],c[q][:,None]; w1=((x-A[...,0])*(C_[...,1]-A[...,1])-(C_[...,0]-A[...,0])*(y-A[...,1]))/DD[q][:,None]; w2=((B_[...,0]-A[...,0])*(y-A[...,1])-(x-A[...,0])*(B_[...,1]-A[...,1]))/DD[q][:,None]; w0=1-w1-w2; mn=np.minimum(np.minimum(w0,w1),w2); k=(mn>-1e-4)&(x>=0)&(y>=0)&(x<TS)&(y<TS); r_,_c=np.where(k); res.append((x[k],y[k],q[r_],np.stack([w0[k],w1[k],w2[k]],1)))
    return [np.concatenate(z) for z in zip(*res)]
def paint(m,fn,eps=.0003):
    x,y,t,w_=texels(m); F=m['F'][t]; g=lambda k:np.einsum('ij,ij...->i...',w_,m[k][F]); P,N=g('P'),nz(g('N')); ctx={k:g(k) for k in('ao','moi','tai','W','num','mong','aon') if k in m}; C,hf=fn(P,N,ctx); T=nz(np.cross(N,np.where(np.abs(N[:,2:])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])))); B_=np.cross(N,T); h0=hf(P); gu=(hf(P+T*eps)-h0)/eps; gv=(hf(P+B_*eps)-h0)/eps; n_=nz(N-T*np.clip(gu,-1,1)[:,None]-B_*np.clip(gv,-1,1)[:,None]); I=IM[m['layer']]; I['c'][y,x,:C.shape[1]]=C; I['n'][y,x,:3]=n_; I['n'][y,x,3]=ctx['ao']; I['on'][y,x]=True
SK=np.array([.540,.308,.202]); U,Lw=G[UP],G[LO]
def skinH(P,k=1.7): return k*(.00005*vn(P*1500)+.00004*vn(P*2600)+.00006*vn(P*700))
def skinC(P,c): # màu da chung cho mọi mảnh, liền nhau ở chỗ nối
    C=np.tile(SK,(len(P),1))*(1+.10*(fb(P*45)-.5)+.06*(fb(P*240)-.5))[:,None]*(1+np.array([0,-.16,-.20])*(fb(P*30+9)-.5)[:,None]); C*=(1-np.array([.10,.30,.36])*np.clip(1-c['ao'],0,1)[:,None]**1.3); return C
def mixc(C,w_,col): w_=np.clip(w_,0,1)[:,None]; return C*(1-w_)+np.array(col)*w_
def face(P,N,c):
    mm=(P-np.array([0,0,1.624]))*1000; x,y,z=np.abs(mm[:,0]),-mm[:,1],mm[:,2]; C=skinC(P,c); 
    def tint(w_,col): nonlocal C; w_=np.clip(w_,0,1)[:,None]; C=C*(1-w_)+np.array(col)*w_
    g=lambda cx,cz,sx,sz:np.exp(-((x-cx)/sx)**2-((z-cz)/sz)**2)*(y>30)
    tint(.22*g(37,-28,17,15),(.60,.25,.17)); tint(.22*g(0,-36,11,9),(.58,.24,.17)); tint(.30*c['tai'][:,0],(.58,.24,.17))
    dd=lambda K_:np.min(np.hypot(x[:,None]-K_[None,:,0]*1000,z[:,None]-(K_[None,:,2]-1.624)*1000),axis=1)
    near=(y>55)&(np.abs(z)<26)&(x<62); du=np.full(len(P),99.); dl=du.copy(); ix=np.where(near)[0]
    den=lambda K_:np.stack([np.interp(np.linspace(0,1,70),np.linspace(0,1,len(K_)),K_[:,k]) for k in range(3)],1)
    x_,z_=x,z; x,z=x[ix],z[ix]; du[ix]=dd(den(U)); dl[ix]=dd(den(Lw)); x,z=x_,z_; dr=np.minimum(du,dl); ex=E[0]*1000
    tint(.34*ss(7,.5,dr),(.34,.145,.10)); tint(.22*g(ex,9,18,6),(.38,.19,.13)); tint(.12*g(ex,-13,15,5),(.44,.22,.16)); tint(.80*ss(1.7,.3,du),(.030,.016,.012)); tint(.30*ss(1.2,.3,dl),(.20,.08,.06))
    fa_=np.clip(1-c['aon'],0,1); C=C*(1-np.array([.42,.66,.72])*ss(.10,.75,fa_)[:,None]*(y>20)[:,None]); tint(.85*ss(.55,.85,fa_)*(np.hypot(x-7,(z+42)*1.0)<9)*(y>40),(.055,.022,.016)); tint(.20*g(13,-44,3.5,8),(.36,.16,.11)); tint(.16*g(0,LZ-15,13,4),(.38,.18,.125))
    # môi
    wl=c['moi'][:,0]; xx,zz=x,z-LZ; hh=np.sqrt(np.clip(1-(xx/(MW_*.93))**2,0,1)); cup=1-.16*np.exp(-(xx/2.6)**2); li=ss(.1,.7,wl)*np.where(zz>0,ss(6.6*hh*cup+.8,6.6*hh*cup-.9,zz),ss(-9.4*hh-.8,-9.4*hh+1.4,zz)); tint(.80*li,(.430,.150,.125)); tint(.35*li*(zz>0),(.33,.105,.088)); tint(.22*li*np.exp(-((zz+4.5)/1.8)**2-(xx/12)**2),(.60,.30,.26)); tint(.80*ss(MW_+1,MW_-3,x)*(y>40)*np.exp(-((zz+.15)/.85)**2),(.13,.040,.034)); 
    t=np.clip((x-13.5)/43,0,1); bz=np.interp(x,BR[:,0],BR[:,1]); bw=np.interp(t,np.linspace(0,1,6),BW); mb=ss(1.1,.1,np.abs(z-bz)/np.maximum(bw*.5,.3))*ss(12.5,18,x)*ss(57.5,52,x)*(y>20); tint(.34*mb,(.060,.038,.030))
    q,az=hairline(P); sc=ss(-2,9,q+12*(fb(P*260)-.5))*(1-ss(.15,.5,c['tai'][:,0])); tint(.90*sc,(.018,.013,.011))
    for px,pz,r_ in((-27,-52,.7),): tint(.7*ss(r_+.5,r_*.5,np.hypot(mm[:,0]-px,z-pz))*(y>30),(.14,.06,.04))
    return np.concatenate([C,np.zeros((len(P),1))],1),lambda Q:skinH(Q)+philt(Q)+li*.00006*np.sin(Q[:,0]*2*np.pi/.0017+6*vn(Q*300))
def philt(Q):
    a=np.abs(Q[:,0])*1000; b=(Q[:,2]-1.624)*1000-LZ; return ss(7,10,b)*ss(24,18,b)*(-Q[:,1]>.06)*(.00040*np.exp(-((a-5.2)/2.0)**2)-.00042*np.exp(-(a/2.6)**2))
mm=(hd['P']-np.array([0,0,1.624]))*1000; q_=hd['moi'][:,0]>.9; LZ=float(mm[q_,2].mean())-.3; MW_=float(np.abs(mm[q_,0]).max()); print('MOI',LZ,MW_)
BR=np.array([[13.5,10.2],[22,12.2],[31,14.0],[40,15.2],[48.5,14.8],[57,12.0]]); BW=[5.0,7.4,7.6,6.6,4.8,1.8]
paint(hd,face)
def armskin(P,N,c):
    C=skinC(P,c); t=arm(P); kn=ss(.545,.60,t)*ss(.66,.60,t); C=mixc(C,.25*kn+.18*ss(.66,.72,t),(.58,.26,.19)); mo=ss(.3,.7,c['mong'][:,0]); C=mixc(C,.6*mo,(.66,.40,.32)); vm=ss(.30,.42,t)*ss(.66,.60,t)
    def H_(Q):
        v=np.abs(fb(Q*np.array([26,26,16])+3.,2)-.5); return skinH(Q)+.00038*np.exp(-(v/.026)**2)*vm*(1-mo)
    return np.concatenate([C,np.zeros((len(P),1))],1),H_
paint(ar,armskin)
# ---- vải: áo gân dọc, quần tây có ly
aw=lambda W_:W_[:,[6,7,11,12]].sum(1)
def polo(P,N,c):
    t=arm(P); w_=ss(.3,.6,aw(c['W'])); W_=w_
    fa=ss(.35,.65,np.hypot(N[:,1],N[:,2]))
    def rib(Q):
        s=np.sign(Q[:,0]); rel=Q*np.stack([s,np.ones_like(s),np.ones_like(s)],1)-np.array([.195,.013,1.384]); pa=np.arctan2(-rel[:,1],rel@OUT); pb=np.arctan2(Q[:,0],-Q[:,1]+.01); return np.where(W_>.5,np.cos(pa*34),np.cos(Q[:,0]*2*np.pi/.0092)*fa+np.cos(Q[:,1]*2*np.pi/.0092)*(1-fa))
    def H_(Q):
        t2=arm(Q); r_=rib(Q); cu=np.where(W_>.5,ss(.137,.139,t2),0); base=.00045*np.clip(r_*1.3+.55,-1,1)*(1-cu)+cu*(.0006+.00012*np.sin(t2*2*np.pi/.0022)); pl=(np.abs(Q[:,0])<.0155)&(Q[:,1]<0)&(Q[:,2]>1.312)&(Q[:,2]<1.41); return base+.0007*pl-.0006*np.exp(-((np.abs(Q[:,0])-.0135)/.0008)**2)*pl+.00005*vn(Q*2500)
    r_=rib(P); k=.84*(1-.28*ss(-.3,-1,r_))*(.94+.12*fb(P*25)); k=k*(1-.25*np.exp(-((t-.138)/.0012)**2)*(W_>.5)); return np.concatenate([np.repeat(k[:,None],3,1),np.ones((len(P),1))],1),H_
paint(sh,polo)
def slack(P,N,c):
    def H_(Q):
        ax=np.abs(Q[:,0]); z=Q[:,2]; cx=np.interp(z,[.06,.5,.86],[.114,.107,.100]); cr=np.exp(-((ax-cx)/.0022)**2)*ss(.90,.80,z)*.0011; po=-.0009*np.exp(-((ax-.118-(.955-z)*.25)/.0012)**2)*(z>.83)*(z<.955)*(Q[:,1]<.03); fly=-.0008*np.exp(-((Q[:,0]-.024)/.0012)**2)*(z>.86)*(Q[:,1]<-.05); bk=-.0009*np.exp(-((z-.885)/.0011)**2)*(np.abs(ax-.075)<.055)*(Q[:,1]>.04); sm=-.0007*np.exp(-(Q[:,0]/.0011)**2)*(z>.80); return cr+po+fly+bk+sm+.00006*vn(Q*1800)
    k=.021*(.90+.20*fb(P*30))*(1+.14*(vn(P*1400)-.5)); return np.concatenate([np.stack([k,k*.985,k*1.03],1),np.zeros((len(P),1))],1),H_
paint(tr,slack)
def shoe(P,N,c):
    z=P[:,2]; sole=z<.030; k=np.where(sole,.022,.018)*(.9+.2*fb(P*60)); C=np.stack([k*1.05,k*.96,k*.90],1); C[z<.006]=[.05,.03,.02]
    return np.concatenate([C,np.zeros((len(P),1))],1),lambda Q:.0003*np.exp(-((Q[:,2]-.032)/.0008)**2)*-1+.00005*vn(Q*900)
paint(gi,shoe)
# ---- mắt: vẽ thẳng vào ô trống của tấm mặt
EU=(.66,.20,.30); n=int(EU[2]*TS); x0,y0=int(EU[0]*TS),int(EU[1]*TS); yy,xx=np.mgrid[0:n,0:n]; X,Z=((xx+.5)/n*2-1)*16.5,((yy+.5)/n*2-1)*16.5; rr=np.hypot(X,Z); IR=6.0; fr=rr/IR; th=np.arctan2(Z,X); sp=np.zeros_like(rr); r2=np.random.default_rng(3)
for _ in range(60): fq=r2.integers(8,70); sp+=np.cos(th*fq+r2.random()*6.28+fr*r2.normal()*2)*.13
sp=np.clip(.5+sp*.45,0,1); ir=np.stack([.026+.038*sp,.013+.018*sp,.008+.009*sp],-1); ir*=(1+.9*ss(.35,-1,Z/IR))[...,None]; ir*=(.30+.70*ss(1.0,.78,fr))[...,None]; ir*=(.6+.4*ss(.38,.5,fr))[...,None]; pu=ss(.42,.37,fr)[...,None]; ir=ir*(1-pu)+.0012*pu
wh=np.tile([.58,.535,.50],(n,n,1)); wh=wh*(1-.34*ss(8,14,np.abs(X))[...,None]*np.array([.3,1,1])); kk=ss(1.06,.92,fr)[...,None]; EY=wh*(1-kk)+ir*kk; IM[0]['c'][y0:y0+n,x0:x0+n,:3]=EY; IM[0]['n'][y0:y0+n,x0:x0+n]=[0,0,0,1]; IM[0]['on'][y0:y0+n,x0:x0+n]=True
eyes=[]
for sx in(1,-1):
    nn=26; t=np.linspace(0,np.pi*.40,nn); a=np.linspace(0,2*np.pi,41); Q=[]
    for A_ in a[:-1]:
        row=[]
        for T_ in t: X_,Z_,Y_=math.sin(T_)*math.cos(A_),math.sin(T_)*math.sin(A_),math.cos(T_); k=1+.050*max(0,1-(math.hypot(X_,Z_)*R*1000/6.9)**2); row.append([X_*k*R*.995,-Y_*k*R*.995,Z_*k*R*.995])
        Q.append(row)
    Q=np.array(Q); c=E.copy(); c[0]*=sx; c[2]=E[2]; m=grid(Q+c,True); m['UV']=np.stack([EU[0]+EU[2]*(Q[...,0].ravel()*1000/16.5*.5+.5),EU[1]+EU[2]*(Q[...,2].ravel()*1000/16.5*.5+.5)],1); m=outw(m,c); m['W']=np.tile(HW,(len(m['P']),1)); m['layer']=0; m['ao']=np.ones(len(m['P'])); eyes.append(m)
# ---- loang mép
for I in IM:
    on=I['on']
    for _ in range(int(TS/2048*14)+4):
        s=np.zeros_like(I['c']); sn=np.zeros_like(I['n']); k=np.zeros(on.shape,np.float32)
        for ax_,d in((0,1),(0,-1),(1,1),(1,-1)): o_=np.roll(on,d,ax_); s+=np.roll(I['c'],d,ax_)*o_[...,None]; sn+=np.roll(I['n'],d,ax_)*o_[...,None]; k+=o_
        q=(~on)&(k>0); I['c'][q]=s[q]/k[q][:,None]; I['n'][q]=sn[q]/k[q][:,None]; on=on|q
    for c_ in range(4): I['c'][...,c_][~on]=I['c'][...,c_][on].mean(); 
    I['n'][~on]=[0,0,1,1]

def bim(name,a,cs):
    im=bpy.data.images.new(name,TS,TS,alpha=True,float_buffer=True,is_data=(cs=='d')); im.pixels.foreach_set(a.astype(np.float32).ravel()); im.pack(); return im
IC=[bim(f'mau{i}',np.concatenate([I['c'][...,:3],np.ones((TS,TS,1),np.float32)],-1),'c') for i,I in enumerate(IM)]; IN=[bim(f'phap{i}',np.concatenate([I['n'][...,:3]*.5+.5,np.ones((TS,TS,1),np.float32)],-1),'d') for i,I in enumerate(IM)]
def tmat(n,layer,r,tint=(1,1,1),**kw):
    m=pmat(n,r=r,**kw); nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=IC[layer]; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tint,1); nt.links.new(t.outputs[0],mx.inputs[6]); nt.links.new(mx.outputs[2],b.inputs['Base Color']); q=nt.nodes.new('ShaderNodeTexImage'); q.image=IN[layer]; nm=nt.nodes.new('ShaderNodeNormalMap'); nt.nodes.remove(nm); vm=lambda op:(lambda z:(setattr(z,'operation',op),z)[1])(nt.nodes.new('ShaderNodeVectorMath')); s2=vm('MULTIPLY_ADD'); s2.inputs[1].default_value=(2,2,2); s2.inputs[2].default_value=(-1,-1,-1); nt.links.new(q.outputs[0],s2.inputs[0]); cb=nt.nodes.new('ShaderNodeCombineXYZ')
    for k_ in range(3): at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name=f'xoay{k_}'; dt=vm('DOT_PRODUCT'); nt.links.new(s2.outputs[0],dt.inputs[0]); nt.links.new(at.outputs['Vector'],dt.inputs[1]); nt.links.new(dt.outputs['Value'],cb.inputs[k_])
    nn_=vm('NORMALIZE'); nt.links.new(cb.outputs[0],nn_.inputs[0]); nt.links.new(nn_.outputs[0],b.inputs['Normal']); return m
AOTINT=(.0155,.0155,.017)
# dáng đứng để chụp: tay buông, một chân bước
GM=np.tile(np.eye(3),(26,1,1)); GT=np.zeros((26,3))
def bone(k,R_,piv,par):
    j=B[k]; p=B[par]; w0=GM[p]@piv+GT[p]; GM[j]=R_; GT[j]=w0-R_@piv
dv=lambda x,y,z:nz(np.array([x,y,z],float))
for s_,c_ in((1,'L'),(-1,'R')):
    m_=np.array([s_,1,1]); ad=AD*m_; S0=np.array([.185,.013,1.384])*m_; E1=S0+ad*.283; H1=E1+ad*.257; F1=H1+ad*.088
    bone('AR'+c_,rot(ad,dv(s_*.24,.04,-1)),S0,'CHE'); bone('FO'+c_,rot(ad,dv(s_*.17,-.26 if s_>0 else -.20,-1)),E1,'AR'+c_); bone('HA'+c_,rot(ad,dv(s_*.08,-.22,-1)),H1,'FO'+c_); bone('FI'+c_,rot(ad,dv(-s_*.30,-.20,-1)),F1,'HA'+c_)
    h_0=np.array([s_*.098,0,.915]); k_0=np.array([s_*.106,-.012,.5]); a_0=np.array([s_*.110,.018,.085]); dn=dv(0,0,-1); f_=-.13 if s_>0 else .03; b_=.06 if s_>0 else .12
    bone('TH'+c_,rot(dn,dv(0,f_,-1)),h_0,'PEL'); bone('SH'+c_,rot(dn,dv(0,b_,-1)),k_0,'TH'+c_); bone('FT'+c_,np.eye(3),a_0,'SH'+c_); bone('TO'+c_,np.eye(3),a_0,'FT'+c_)
def posed(m):
    W_=m['W']/np.maximum(m['W'].sum(1,keepdims=True),1e-9); R_=np.einsum('ij,jkl->ikl',W_,GM); return np.einsum('ikl,il->ik',R_,m['P'])+W_@GT,nz(np.einsum('ikl,il->ik',R_,m['N'])),R_
def put(name,m,mat):
    Pz,Nz,Rz=posed(m); o=mesh(name,Pz,m['F'],mat); [o.data.attributes.new(f'xoay{k}','FLOAT_VECTOR','POINT') for k in range(3)]; o.data.uv_layers.new(name='UV'); [o.data.attributes[f'xoay{k}'].data.foreach_set('vector',Rz[:,k].astype(np.float32).ravel()) for k in range(3)]; o.data.uv_layers['UV'].data.foreach_set('uv',m['UV'][m['F'].ravel()].astype(np.float32).ravel()); na=o.data.attributes.new('custom_normal','FLOAT_VECTOR','POINT'); o.data.attributes['custom_normal'].data.foreach_set('vector',np.nan_to_num(Nz).astype(np.float32).ravel()); o.data.update(); return o
da=dict(Subsurface_Weight=1.,Subsurface_Scale=.0026,Subsurface_Radius=(1,.36,.2),Specular_IOR_Level=.38)
put('Dau',hd,tmat('Da',0,.52,**da)); put('Tay',ar,tmat('DaTay',1,.54,**da)); put('Giay',gi,tmat('DaGiay',1,.28,Coat_Weight=.3,Coat_Roughness=.2)); put('Ao',sh,tmat('VaiAo',2,.85,AOTINT,Sheen_Weight=.04,Specular_IOR_Level=.22)); put('Quan',tr,tmat('VaiQuan',2,.80,Sheen_Weight=.03,Specular_IOR_Level=.22))
em=tmat('Mat',0,.05,Coat_Weight=1.,Coat_Roughness=.02); [em.node_tree.links.remove(l) for l in list(em.node_tree.links) if l.to_socket.name=='Normal']
for i,m in enumerate(eyes): put(f'Mat{i}',m,em)
for i,m in enumerate(PK):
    mt=pmat(m['name'],r=m['rough'],Metallic=m['metal']); nt=mt.node_tree; a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='mau'; b=nt.nodes['Principled BSDF']; nt.links.new(a.outputs[0],b.inputs['Base Color'])
    o=put(m['name'],m,mt); ca=o.data.color_attributes.new('mau','FLOAT_COLOR','POINT'); C=m['C']*(np.array(AOTINT) if m['tint'] else 1); ca.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel())
    if m['part']==5: o['kinh']=1; o.hide_render=not KINH; (mt.node_tree.nodes['Principled BSDF'].inputs['Alpha'].__setattr__('default_value',.86) if m['name']=='Trong' else 0)
# ---- tóc tua tủa: từng lọn to, ngọn nhọn
H=Dau(hd['P'],hd['F'])
def spike(r,kind):
    a,n,_=H.near(r); z=(r[2]-1.624)*1000; fw=-r[1]; x=r[0]; az=math.atan2(abs(x),fw-.004); u=float(ss(60,105,z)); fr=float(ss(.9,.3,az))*(1-.55*u); bk=float(ss(1.9,2.6,az))*(1-u); sx=1. if x>0 else -1.
    L=dict(top=.060,front=.054,side=.032,nape=.033)[kind]*(1+.20*rng.normal()); hg=dict(top=.034,front=.018,side=.0085,nape=.0070)[kind]*(1+.35*rng.normal()); N_=14; ds=L/N_; p=a+n*.0004; jt=rng.normal(0,.40,3); fl=rng.uniform(.25,1.25); sw=rng.normal(.25,.45)
    v=nz(n*1.1+jt*.5+np.array([0,-.2*fr,.15])); P=[p.copy()]
    for i in range(N_):
        t=(i+1)/N_; a,n,d=H.near(p)
        if kind=='front': F=np.array([sw+x*3*(1-t),-.75*(1-t),-.35-1.1*t])
        elif kind=='top': F=np.array([x*9+.25,(r[1]-.045)*9,0]); F=F/max(1.,np.linalg.norm(F))*1.05+np.array([0,0,.42-.50*t])
        elif kind=='side': F=np.array([sx*.15,.30+.25*fl-.5*(az<1.2),-1.])
        else: F=np.array([sx*.10,.25,-1.])
        F=F+jt*(.5+.5*t); w_=F-n*(F@n); v=nz(v*(.84-.14*t)+nz(w_)*.40+n*.20*fl*float(ss(.55,1,t))*(0 if kind=='front' else 1)); p=p+v*ds; a,n,d=H.near(p); m_=hg*(.30+.70*math.sin(math.pi*min(1,.10+t*.62)))+.0015+.006*fl*t*t*(.4 if kind=='front' else 1); p=p+n*(m_-d)*(.5 if d<m_ else .18); P.append(p.copy())
    return np.array(P)
zc=lambda p:(p[:,2]-1.624)*1000
k_top=lambda p:(lambda q,a:(q>4)&(zc(p)>64))(*hairline(p)); k_fr=lambda p:(lambda q,a:(q>-2)&(q<30)&(a<.78))(*hairline(p)); k_si=lambda p:(lambda q,a:(q>1)&(a>.72)&(a<2.05)&(zc(p)<78))(*hairline(p)); k_na=lambda p:(lambda q,a:(q>0)&(a>=1.95)&(zc(p)<76))(*hairline(p)); k_all=lambda p:hairline(p)[0]>-1
GD=[];KD=[]
for n_,k,kd in((330,k_top,'top'),(105,k_fr,'front'),(210,k_si,'side'),(210,k_na,'nape')):
    for r in H.roots(n_,rng,k): GD.append(spike(r,kd)); KD.append(kd)
st=[]
for q in GD: st+=clump(q,95,rng,.0058,.05)
for r in H.roots(9000,rng,k_all): # lớp chân tóc che da đầu
    c,n,_=H.near(r); f=np.array([0,.3 if r[1]>-.03 else -.5,-.7])+rng.normal(0,.3,3); f=nz(f-n*(f@n)); l=rng.uniform(.010,.020); st.append(np.array([c,c+nz(n*.8+f)*l*.35,c+nz(n*.4+f)*l*.7,c+nz(n*.25+f)*l]))
hm=bpy.data.materials.new('Toc'); hm.use_nodes=True; nt=hm.node_tree; nt.nodes.clear(); hb=nt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='ABSORPTION'; hb.inputs['Absorption Coefficient'].default_value=(7.,7.6,8.2); hb.inputs['Roughness'].default_value=.34; hb.inputs['Radial Roughness'].default_value=.45; hb.inputs['Random Roughness'].default_value=.2; ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(hb.outputs[0],ou.inputs[0]); dk=pmat('LongDen',(.009,.007,.0065),.6)
curves('TocDai',st,hm,.000050,.000014)
# ---- mày, mi, râu
br=[]; tt=np.linspace(0,1,6)
for sx in(1,-1):
    for i in range(1050):
        t=rng.random()**.95; w_=np.interp(t,tt,BW); v=rng.uniform(-1,1); X=np.interp(t,tt,BR[:,0]); Z=np.interp(t,tt,BR[:,1])+v*w_*.5
        if rng.random()>(.25+.75*ss(0,.25,t))*(1-.4*abs(v)**3): continue
        an=math.atan2(np.interp(t+.04,tt,BR[:,1])-np.interp(t-.04,tt,BR[:,1]),np.interp(t+.04,tt,BR[:,0])-np.interp(t-.04,tt,BR[:,0]))+(1.1*(1-ss(.0,.40,t))-.5*v*ss(.08,.4,t))+rng.normal(0,.13); l=rng.uniform(5.2,8.4)*(1-.42*t); pts=[]
        for k in range(6): s_=k/5; xx=X+math.cos(an-.45*s_)*l*s_; zz=Z+math.sin(an-.45*s_)*l*s_; c,n=H.front(sx*xx/1000,1.624+zz/1000); pts.append(c+n*(.0002+.0011*math.sin(math.pi*min(s_*.9+.05,1))))
        br.append(np.array(pts))
curves('LongMay',br,dk,.000050,.000014)
def along(C,t): s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; s/=s[-1]; return np.array([np.interp(t,s,C[:,k]) for k in range(3)])
la=[]
for sx in(1,-1):
    for C0,n_,l0,l1,up in((U,105,.0040,.0062,1),(Lw,46,.0020,.0032,-1)):
        for i in range(n_):
            t=(i+rng.random())/n_*.95+.03; c=along(C0,t); out=nz(c-E); d_=nz(np.array([out[0]*1.1+.35*(t-.35),-1.,-.28 if up>0 else -.42])+rng.normal(0,.08,3)); l=(l0+(l1-l0)*ss(0,.7,t))*(.75+.35*rng.random()); p=c+np.array([0,-.0005,0]); pts=[p*[sx,1,1]]; v=d_
            for k in range(7): v=nz(v+np.array([0,0,up*(.16 if up>0 else .05)])); p=p+v*l/7; pts.append(p*[sx,1,1])
            la.append(np.array(pts))
curves('LongMi',la,dk,.000060,.000012)
pickle.dump(dict(dau=hd,tay=ar,ao=sh,quan=tr,giay=gi,mat=eyes,pk=PK,toc=np.array([np.array(g) for g in GD]),loai=KD,IM=[(I['c'],I['n']) for I in IM],E=E,R=R,U=U,Lw=Lw,BR=BR,BW=BW),open(D+'/xong8.pkl','wb'))
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.use_denoising=True; S.cycles_curves.shape='RIBBONS'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
W_=S.world or bpy.data.worlds.new('w'); S.world=W_; W_.use_nodes=True; W_.node_tree.nodes['Background'].inputs[0].default_value=(.50,.52,.55,1); W_.node_tree.nodes['Background'].inputs[1].default_value=.26
bg=pmat('Nen',(0,0,0),1); nt=bg.node_tree; e_=nt.nodes.new('ShaderNodeEmission'); r_=nt.nodes.new('ShaderNodeValToRGB'); t_=nt.nodes.new('ShaderNodeTexCoord'); sp_=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(t_.outputs['Window'],sp_.inputs[0]); nt.links.new(sp_.outputs[1],r_.inputs[0]); nt.links.new(r_.outputs[0],e_.inputs[0]); nt.links.new(e_.outputs[0],nt.nodes['Material Output'].inputs[0]); r_.color_ramp.elements[0].color=(.20,.20,.205,1); r_.color_ramp.elements[1].color=(.085,.085,.09,1)
import bmesh; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=16,radius=9); me_=bpy.data.meshes.new('Nen'); bm.to_mesh(me_); pl=bpy.data.objects.new('Nen',me_); S.collection.objects.link(pl); me_.materials.append(bg); pl.visible_diffuse=pl.visible_glossy=pl.visible_shadow=pl.visible_transmission=False
def light(n,loc,e,size,col=(1,1,1),at=(0,-.07,1.60)):
    l=bpy.data.lights.new(n,'AREA'); l.energy=e; l.size=size; l.color=col; q=bpy.data.objects.new(n,l); S.collection.objects.link(q); q.location=loc; q.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
mesh('San',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],pmat('San',(.22,.22,.225),.7))
light('Chinh',(-1.5,-2.0,2.7),84,.55,(1,.955,.91),(0,0,1.3)); light('Phu',(1.9,-2.0,1.5),9,1.6,(.90,.95,1),(0,0,1.2)); light('Vien',(1.5,1.3,2.2),20,.9,(1,.98,.95),(0,0,1.3)); light('Vien2',(-1.6,1.2,2.0),18,.7,(.92,.96,1),(0,0,1.3)); light('Chan',(-.4,-3.0,1.0),26,1.6,(1,.98,.95),(0,0,.4))
c=bpy.data.cameras.new('May'); co_=bpy.data.objects.new('May',c); S.collection.objects.link(co_); S.camera=co_
bpy.ops.wm.save_as_mainfile(filepath=D+'/hoc8.blend'); print('XONG',len(st),len(PK),{k:len(m['F']) for k,m in (('dau',hd),('tay',ar),('ao',sh),('quan',tr))})
