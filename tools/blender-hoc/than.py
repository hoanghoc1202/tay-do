# thân người: đưa mẫu MPFB về bộ xương game, chia mịn, cắt may áo quần. Trả về các mảnh dạng mảng numpy
from chung import *
from mathutils.kdtree import KDTree
RIG=os.environ.get('MPFB','mpfb')+r'\data\rigs\standard\weights.game_engine.json'
B=dict(PEL=0,SPI=1,CHE=2,NEK=3,HED=4,CLL=5,ARL=6,FOL=7,HAL=8,FIL=9,CLR=10,ARR=11,FOR=12,HAR=13,FIR=14,THL=15,SHL=16,FTL=17,TOL=18,THR=19,SHR=20,FTR=21,TOR=22)
SB=.972; AD=np.array([math.sin(.64),0,-math.cos(.64)])
def rot(a,b):
    a,b=a/np.linalg.norm(a),b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K_=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K_+K_@K_/(1+c)
def seg(a,b,a2,b2,s=SB):
    """biến đổi đoạn xương a-b thành a2-b2, bề ngang nhân s"""
    R=rot(b-a,b2-a2); u=(b2-a2)/np.linalg.norm(b2-a2); k=np.linalg.norm(b2-a2)/np.linalg.norm(b-a); S=np.eye(3)*s+np.outer(u,u)*(k-s); M=S@R; return M,a2-M@a
def body_to_game(co,E0,J,KH=.985):
    n=len(co); W=json.load(open(RIG))['weights']; w={}
    for b,l in W.items():
        a=np.zeros(n); 
        for i,x in l: a[i]=x
        w[b]=a
    j=lambda k:np.array(J['joint-'+k]); hip=j('l-upper-leg')[2]; nk=j('neck')
    T=(np.eye(3)*SB,np.array([0,0,.915-hip*SB])); shy=(.020-nk[1]*SB)/(nk[2]-hip)
    def trunk(p): q=p@T[0].T+T[1]; q[:,1]+=np.maximum(0,p[:,2]-hip)*shy; return q
    def head(p): return (p-np.array([0,E0[1],E0[2]]))*KH+np.array([0,-.081,1.624])
    t=ss(nk[2]-.035,nk[2]+.070,co[:,2]+.35*(co[:,1]+.02))[:,None]; base=trunk(co)*(1-t)+head(co)*t
    out=np.zeros_like(co); tot=np.zeros(n); fin=['thumb','index','middle','ring','pinky']
    for s,sx in(('l',1.),('r',-1.)):
        m=np.array([sx,1,1]); S,E_,H_=[np.array([.195,.013,1.384]),None,None]; E_=S+AD*.283; H_=E_+AD*.257
        jj=lambda k:j('l-'+k)
        up=seg(jj('shoulder'),jj('elbow'),S,E_); fo=seg(jj('elbow'),jj('hand'),E_,H_); mid=(jj('finger-3-1')+jj('finger-4-1'))/2; ha=seg(jj('hand'),mid,H_,H_+AD*np.linalg.norm(mid-jj('hand'))*SB)
        th=seg(jj('upper-leg'),jj('knee'),np.array([.098,0,.915]),np.array([.106,-.012,.500])); ca=seg(jj('knee'),jj('ankle'),np.array([.106,-.012,.500]),np.array([.110,.018,.085])); fm=(np.eye(3)*SB,np.array([.110,.018,.085])-SB*jj('ankle'))
        for bs,M in((['upperarm'],up),(['lowerarm'],fo),(['hand']+[f'{f}_0{k}' for f in fin for k in(1,2,3)],ha),(['thigh'],th),(['calf'],ca),(['foot','ball'],fm)):
            a=sum(w[b+'_'+s] for b in bs); q=(co*m)@M[0].T+M[1]; out+=a[:,None]*q*m; tot+=a
    out+=np.clip(1-tot,0,1)[:,None]*base; out/=np.maximum(tot,1)[:,None]
    G=np.zeros((n,26)); 
    def put(k,a): G[:,B[k]]+=a
    put('PEL',w['pelvis']+w['Root']+.35*w['spine_01']); put('SPI',.65*w['spine_01']+.55*w['spine_02']); put('CHE',.45*w['spine_02']+w['spine_03'])
    y=(out[:,2]-1.624)*1000; a=ss(-58,-112,y+np.where(out[:,1]>0,-8,14)); b=ss(-122,-168,y); hn=w['head']+w['neck_01']; put('HED',hn*(1-a)); put('NEK',hn*a*(1-b)); put('CHE',hn*a*b)
    for s,c in(('l','L'),('r','R')):
        put('CL'+c,w['clavicle_'+s]); put('AR'+c,w['upperarm_'+s]); put('FO'+c,w['lowerarm_'+s]); put('HA'+c,w['hand_'+s]+sum(w[f'thumb_0{k}_{s}'] for k in(1,2,3))); put('FI'+c,sum(w[f'{f}_0{k}_{s}'] for f in fin[1:] for k in(1,2,3))); put('TH'+c,w['thigh_'+s]); put('SH'+c,w['calf_'+s]); put('FT'+c,w['foot_'+s]); put('TO'+c,w['ball_'+s])
    return out,G/np.maximum(G.sum(1,keepdims=True),1e-6)
# ---- mảnh: dict P,UV,W,F(tam giác), đỉnh đã tách theo đường trải
def dense(name,co,faces,uvs,attrs,lev):
    used=sorted({i for f in faces for i in f}); ix={v:i for i,v in enumerate(used)}; o=mesh(name,co[used],[[ix[i] for i in f] for f in faces]); me=o.data; uv=me.uv_layers.new(name='UV'); uv.data.foreach_set('uv',np.array([q for u in uvs for q in u],np.float32).ravel())
    ks=[]
    for k,a in attrs.items():
        a=np.asarray(a)[used]; a=a.reshape(len(used),-1)
        for c in range(a.shape[1]):
            if not a[:,c].any(): continue
            at=me.attributes.new(f'{k}{c}','FLOAT','POINT'); at.data.foreach_set('value',a[:,c].astype(np.float32)); ks.append((k,c))
    if lev: s=o.modifiers.new('s','SUBSURF'); s.levels=lev; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='s')
    me=o.data; n=len(me.vertices); gv=lambda a,k,m:(lambda b:(a.foreach_get(k,b),b.reshape(-1,m))[1])(np.empty(len(a)*m,np.float32)); P=gv(me.vertices,'co',3).astype(float); N=gv(me.vertices,'normal',3).astype(float)
    nl=len(me.loops); lv=np.empty(nl,int); me.loops.foreach_get('vertex_index',lv); uv=gv(me.uv_layers[0].data,'uv',2); me.calc_loop_triangles(); tl=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',tl)
    key=np.round(uv*40000).astype(np.int64); _,f1,inv=np.unique(np.stack([lv,key[:,0],key[:,1]],1),axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    M=dict(P=P[lv[f1]],N=N[lv[f1]],UV=uv[f1].astype(float),F=inv[tl].reshape(-1,3),id=lv[f1])
    for k,a in attrs.items():
        d=np.asarray(a).reshape(len(co),-1).shape[1]; A=np.zeros((n,d))
        for c in range(d):
            if (k,c) in ks: b=np.empty(n,np.float32); me.attributes[f'{k}{c}'].data.foreach_get('value',b); A[:,c]=b
        M[k]=A[lv[f1]]
    bpy.data.objects.remove(o); return M
def clip(M,f):
    """giữ phần f>=0, cắt tam giác đúng đường"""
    F=M['F']; s=f>=0; c=s[F].sum(1); out=[F[c==3]]; new={}; extra=[]; n=len(f)
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new: new[k]=n+len(extra); extra.append((k[0],k[1],f[k[0]]/(f[k[0]]-f[k[1]])))
        return new[k]
    T=[]
    for t in F[(c==1)|(c==2)]:
        k=[s[i] for i in t]
        if sum(k)==1: i=k.index(True); a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]; T.append((a,cut(a,b),cut(a,d)))
        else: i=k.index(False); a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]; p,q=cut(a,b),cut(a,d); T+=[(p,b,d),(p,d,q)]
    F=np.concatenate([out[0],np.array(T,int).reshape(-1,3)]); R={}
    ex=np.array(extra) if extra else np.zeros((0,3)); i0,i1,t=ex[:,0].astype(int),ex[:,1].astype(int),ex[:,2][:,None]
    for k,a in M.items():
        if k in('F','id'): continue
        R[k]=np.concatenate([a,a[i0]*(1-t)+a[i1]*t])
    R['id']=np.concatenate([M['id'],10**7+np.arange(len(ex))]); 
    # điểm cắt trùng chỗ ở hai bên đường trải phải cùng một số
    if len(ex): q=np.round(R['P'][n:]*1e6).astype(np.int64); _,inv=np.unique(q,axis=0,return_inverse=True); R['id'][n:]=10**7+inv.ravel()
    u,inv=np.unique(F,return_inverse=True); F=inv.reshape(-1,3)
    return {**{k:a[u] for k,a in R.items()},'F':F}
def topo(M):
    u,inv=np.unique(M['id'],return_inverse=True); f=inv.ravel()[M['F']]; e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); e,c=np.unique(e,axis=0,return_counts=True); return inv.ravel(),len(u),f,e,e[c==1]
def smooth(M,it,lam=.5,hold=None,bnd=True):
    i,n,f,e,be=topo(M); P=np.zeros((n,3)); P[i]=M['P']; b=np.zeros(n,bool); b[be.ravel()]=True; h=np.ones(n) if hold is None else (lambda a:(a.__setitem__(i,hold),a)[1])(np.ones(n))
    for _ in range(it):
        S=np.zeros((n,3)); c=np.zeros(n); E_=e if not bnd else None
        for (ed,msk) in((e,~b),(be,b)):
            s=np.zeros((n,3)); k=np.zeros(n); np.add.at(s,ed[:,0],P[ed[:,1]]); np.add.at(s,ed[:,1],P[ed[:,0]]); np.add.at(k,ed[:,0],1); np.add.at(k,ed[:,1],1); S[msk]=s[msk]; c[msk]=k[msk]
        P+=(S/np.maximum(c,1)[:,None]-P)*lam*h[:,None]
    M['P']=P[i]; return M
def normals(M):
    i,n,f,e,be=topo(M); P=np.zeros((n,3)); P[i]=M['P']; a=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); N=np.zeros((n,3)); [np.add.at(N,f[:,k],a) for k in range(3)]; M['N']=nz(N)[i]; return M
def away(M,t,d):
    """không để vải lún vào người"""
    for k in range(len(M['P'])):
        p=M['P'][k]; a,n,_,_=t.find_nearest(Vector(p)); a=np.array(a); n=np.array(n); h=(p-a)@n
        if h<d: M['P'][k]=p+n*(d-h)
    return M
def hem(M,which,dep=.010,inn=.0026):
    """gấp mép vào trong cho vải có bề dày"""
    i,n,f,e,be=topo(M); rep={}; 
    for k,v in enumerate(i): rep.setdefault(v,k)
    nb={}; 
    P=M['P']; ed=[(rep[a],rep[b]) for a,b in be if which(P[rep[a]]) and which(P[rep[b]])]; vs=sorted({v for q in ed for v in q})
    if not vs: return M
    # hướng vào trong mảnh
    cen={}; fi=i[M['F']]; 
    inv={}; 
    for q in fi: 
        for a in q: inv.setdefault(a,[]).append(q)
    R={k:[a] for k,a in M.items() if k!='F'}; n0=len(P); rows=[]; 
    D_=[]
    for v in vs:
        c=np.mean([P[rep[x]] for q in inv[i[v]] for x in q],0)-P[v]; N=M['N'][v]; c-=N*(c@N); D_.append(c/max(np.linalg.norm(c),1e-9))
    D_=np.array(D_); N=M['N'][vs]; p0=P[vs]; 
    for off,ins,nn in((-inn,0,-D_),(-inn*1.6,dep,-N)):
        for k in R: R[k].append({'P':p0+N*off+D_*ins,'N':nn}.get(k,M[k][vs]))
    R={k:np.concatenate(a) for k,a in R.items()}; ix={v:q for q,v in enumerate(vs)}; L=len(vs); T=[]
    fo={}; 
    for t in fi:
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): fo[(a,b)]=1
    for a,b in ed:
        if (i[a],i[b]) not in fo: a,b=b,a
        A,B_=ix[a],ix[b]; T+=[(b,a,n0+A),(b,n0+A,n0+B_),(n0+B_,n0+A,n0+L+A),(n0+B_,n0+L+A,n0+L+B_)]
    R['F']=np.concatenate([M['F'],np.array(T)]); R['id']=np.arange(len(R['P']))+2*10**7; R['id'][:n0]=M['id']; return R
