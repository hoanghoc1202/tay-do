# blender -b hoc-nan.blend -P dung7.py   thân trần săn chắc + quần đùi bóng rổ + quần bó -> manh.pkl
import sys,os,pickle; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from than import *
h=bpy.data.objects['Hoc']; co=mix_co(h); E0,R0=eye_of(h,co); J=json.load(open(D+'/khop.json')); isb=group(h,'body')>0
AT0=dict(moi=group(h,'lips'),tai=group(h,'ears'),num=np.maximum(group(h,'nipple')*.6,group(h,'nippleTip')),mong=np.maximum(group(h,'fingernails'),group(h,'toenails')))
G,W=body_to_game(co,E0,J); uvl=h.data.uv_layers[0].data; KH=.985; E=np.array([E0[0]*KH,-.081,1.624]); R=R0*KH
FA=[(tuple(p.vertices),[tuple(uvl[i].uv) for i in p.loop_indices]) for p in h.data.polygons if isb[list(p.vertices)].all()]; bpy.data.objects.remove(h)
AT=dict(W=W,**AT0); arm=lambda P:(np.abs(P[:,0])-.195)*AD[0]+(P[:,2]-1.384)*AD[2]; AW=[6,7,8,9,11,12,13,14]
A=dense('a',G,[q[0] for q in FA],[q[1] for q in FA],AT,2); print('THAN',len(A['P']))
# nhấn khối cơ: phóng phần lồi lõm so với bản đã là phẳng
i_,n_,f_,e_,be_=topo(A); P0=np.zeros((n_,3)); P0[i_]=A['P']; N0=np.zeros((n_,3)); N0[i_]=A['N']; k_=np.maximum(np.bincount(e_.ravel(),minlength=n_),1)[:,None]
def lam(Q,it):
    for _ in range(it): S=np.stack([np.bincount(e_[:,0],Q[e_[:,1],c],n_)+np.bincount(e_[:,1],Q[e_[:,0],c],n_) for c in range(3)],1)/k_; Q=Q*.45+S*.55
    return Q
Ps=lam(P0.copy(),150); dh=np.sum((P0-Ps)*N0,1); aw=np.zeros(n_); aw[i_]=A['W'][:,AW].sum(1); hw=np.zeros(n_); hw[i_]=A['W'][:,[8,9,13,14,3,4]].sum(1); x,y,z=P0.T; ax=np.abs(x)
wt=(ss(.86,.96,z)*ss(1.46,1.40,z)*(1-aw)*.75+aw*.55+ss(.78,.70,z)*ss(.12,.2,z)*.5)*(1-np.clip(hw,0,1)); nip=np.zeros(n_); nip[i_]=A['num'][:,0]; wt*=1-.8*ss(0,.4,nip)
P1=P0+N0*(np.clip(dh,-.012,.012)*wt)[:,None]
# sáu múi
fr=ss(.25,.75,-N0[:,1])*(1-aw); zz=z+.10*np.maximum(ax-.01,0); rows=[.985,1.052,1.108,1.163,1.222]; bz=np.zeros(n_)
for a,b in zip(rows[:-1],rows[1:]): t=(zz-a)/(b-a); bz=np.maximum(bz,np.where((t>0)&(t<1),np.clip(1-np.abs(2*t-1)**3.2,0,1),0))
wd=np.interp(z,[.98,1.05,1.22],[.050,.060,.066]); bx=np.clip(1-np.abs(2*(ax-.003)/(wd-.003)-1)**3.0,0,1)*(ax>.003)*(ax<wd)
m6=fr*ss(.965,1.00,z)*ss(1.245,1.215,z); hgt=.0062*bx*bz-.0018*np.exp(-(ax/.0035)**2)-.0026*np.exp(-((ax-wd-.004)/.007)**2)
hgt*=m6; hgt+=-.0030*np.exp(-(ax/.006)**2)*fr*ss(1.235,1.26,z)*ss(1.40,1.37,z)   # rãnh giữa ngực
nv=np.array([0,1.047]); hgt+=-.0075*np.exp(-(x/.0045)**2-((z-nv[1])/.0055)**2)*fr
lo=-.0024*np.exp(-((z-(.955+1.05*(ax-.035)))/.007)**2)*fr*ss(.035,.055,ax)*ss(.135,.11,ax); hgt+=lo # đường V hông
bk=ss(.3,.8,N0[:,1])*(1-aw); hgt+=-.0042*np.exp(-(x/.008)**2)*bk*ss(.97,1.02,z)*ss(1.42,1.34,z)+.0030*np.exp(-((ax-.034)/.018)**2)*bk*ss(.97,1.02,z)*ss(1.20,1.12,z)
P1=P1+N0*hgt[:,None]; P1=lam(P1,2)*.6+P1*.4; A['P']=P1[i_]; A=normals(A)
np.save(D+'/num.npy',A['P'][A['num'][:,0]>.5]); bt=BVHTree.FromPolygons([tuple(p) for p in A['P']],[tuple(int(i) for i in f) for f in A['F']])
# khép miệng: bóp khe hở giữa hai môi
L_=A['moi'][:,0]; q=L_>.9; zl=A['P'][q,2].mean()-.0003; mw=np.abs(A['P'][q,0]).max(); dz=(A['P'][:,2]-zl)*1000; g_=.95*ss(mw,mw*.7,np.abs(A['P'][:,0])); near=(L_>.15)&(np.abs(dz)<4)&(A['P'][:,1]<-.07); A['P'][near,2]=zl+(np.sign(dz)*np.maximum(np.abs(dz)-g_,0)*4/(4-g_)/1000)[near]; A=normals(A)
AA=A; zone=W[:,AW].sum(1); body=A; sel=None
rn=np.random.default_rng(2); nph=rn.random((40,4))
def fold(p,amp,fr,seed=0):
    r=np.random.default_rng(seed); s=0
    for _ in range(14): k=r.normal(0,1,3); k=k/np.linalg.norm(k)*fr*(.5+r.random()); s=s+np.sin(p@k+r.random()*6.3)
    s=s/3.7; return amp*(1-np.abs(s))*2-amp
# ---- áo polo
sh=dense('d',G,[q[0] for q in FA if G[list(q[0])][:,2].min()>.88 and G[list(q[0])][:,2].max()<1.60 and W[list(q[0])][:,[7,8,9,12,13,14]].sum(1).max()<.9],[q[1] for q in FA if G[list(q[0])][:,2].min()>.88 and G[list(q[0])][:,2].max()<1.60 and W[list(q[0])][:,[7,8,9,12,13,14]].sum(1).max()<.9],AT,2)
SLV=.165; P=sh['P']; az=np.arctan2(np.abs(P[:,0]),-P[:,1]+.02); th=np.arctan2(P[:,0],-P[:,1]+.02)
vn=1.500-.0*az+.020*ss(.6,2.4,az)-.105*np.clip(1-np.abs(P[:,0])/(.050*np.clip((P[:,2]-1.392)/.11,.0,1)+.0001),0,1)*(P[:,1]<.0)
# cổ chữ V mở: bề rộng tăng dần từ dưới lên
neck=np.where(P[:,1]<-.0,np.where(P[:,2]>1.396,np.abs(P[:,0])-.052*np.clip((P[:,2]-1.396)/.095,0,2)**.9-.0015,.05),.05); ring=(1.474+.028*ss(1.0,2.6,az)-P[:,2])
f=np.minimum(np.minimum(neck,ring*1.),np.where(zone@np.zeros(len(zone))==0,1,1)); aw=sh['W'][:,[6,11]].sum(1)+sh['W'][:,[7,12]].sum(1); f=np.minimum(f,np.where(aw>.3,SLV-arm(P),.05)); f=np.minimum(f,P[:,2]-.962)
sh=clip(sh,f); nrm0=sh['N'].copy(); P=sh['P']; t_=arm(P); aw=sh['W'][:,[6,7,11,12]].sum(1); sh['P']=P+nz(nrm0)*(.0062+.005*ss(1.20,1.05,P[:,2])-.004*ss(1.0,.97,P[:,2])+.005*aw*ss(.06,SLV,t_))[:,None]; sh=smooth(sh,34,.5,hold=.35+.65*ss(1.42,1.34,sh['P'][:,2])); sh=away(sh,bt,.0055); sh=normals(smooth(sh,3,.4))
P=sh['P']; aw=sh['W'][:,[6,7,11,12]].sum(1); wa=.0032*ss(1.10,.985,P[:,2])+.0022*np.exp(-((np.abs(P[:,0])-.17)/.05)**2)*ss(1.20,1.32,P[:,2])+.0010+.0016*aw; sh['P']=P+sh['N']*(fold(P*[1,1,.55],1,34,5)*wa)[:,None]; sh=normals(smooth(sh,2,.4)); print('AO',len(sh['P']),len(sh['F']))
# ---- quần tây
tr=dense('e',G,[q[0] for q in FA if G[list(q[0])][:,2].max()<1.06 and W[list(q[0])][:,[6,7,8,9,11,12,13,14,18,22]].sum(1).max()<.5 and G[list(q[0])][:,2].min()>.03],[q[1] for q in FA if G[list(q[0])][:,2].max()<1.06 and W[list(q[0])][:,[6,7,8,9,11,12,13,14,18,22]].sum(1).max()<.5 and G[list(q[0])][:,2].min()>.03],AT,2)
tr=clip(tr,np.minimum(.985-tr['P'][:,2],tr['P'][:,2]-.060)); P=tr['P']; z=P[:,2]; sx=np.sign(P[:,0]); ax=np.abs(P[:,0]); cx=np.interp(z,[.06,.5,.86],[.114,.107,.102]); cy=np.interp(z,[.06,.5,.86],[.004,-.006,.004]); dx,dy=ax-cx,P[:,1]-cy; r=np.hypot(dx,dy); leg=ss(.86,.70,z); rm=np.interp(z,[.06,.2,.5,.72,.86],[.074,.070,.073,.087,.096]); r2=np.maximum(r+.009,rm*leg); k=r2/np.maximum(r,1e-4); L_=np.stack([sx*(cx+dx*k),cy+dy*k,z],1); nn=P+tr['N']*(.0085)[...] if False else P+tr['N']*(.0095+.004*ss(.93,.97,z))[:,None]; tr['P']=nn*(1-leg[:,None])+L_*leg[:,None]; tr['P'][:,2]-=.022*ss(.20,.06,z)
tr=smooth(tr,18,.5); tr=away(tr,bt,.006); tr=normals(smooth(tr,3,.4)); P=tr['P']; z=P[:,2]; wa=.0022+.0042*np.exp(-((z-.10)/.09)**2)+.0030*np.exp(-((z-.50)/.10)**2)+.0028*np.exp(-((z-.87)/.06)**2); tr['P']=P+tr['N']*(fold(P*[.9,1.5,1.25],1,24,9)*wa*.55)[:,None]; tr=normals(smooth(tr,2,.4)); print('QUAN',len(tr['P']),len(tr['F']))
# ống quần từ mắt cá trở xuống: dựng lại cho tròn, lai phủ lên giày
tr=clip(tr,tr['P'][:,2]-.125); i_,n_,f_,e_,be=topo(tr); rep={}; [rep.setdefault(v,k) for k,v in enumerate(i_)]; low=sorted({v for q in be for v in q if tr['P'][rep[v],2]<.14}); AD_={k:[a] for k,a in tr.items() if k!='F'}; NF=[tr['F']]; n0=len(tr['P']); nr=13
for s in(1,-1):
    L=np.array([rep[v] for v in low if tr['P'][rep[v],0]*s>0]); p=tr['P'][L]; c=np.array([s*.113,.006]); a=np.arctan2(p[:,0]-c[0],p[:,1]-c[1]); o=np.argsort(a); L=np.r_[L[o],L[o][:1]]; p=tr['P'][L]; d=p[:,:2]-c; r=np.linalg.norm(d,axis=1); d/=r[:,None]; m=len(L); an_=np.arctan2(d[:,0],d[:,1]); dm=np.abs((an_[:,None]-an_[None]+np.pi)%(2*np.pi)-np.pi)
    r=np.where(dm<.16,r[None],0).max(1); wg=np.exp(-(dm/.12)**2); r=(wg*r[None]).sum(1)/wg.sum(1); zt_=float(p[:,2].max()); p=p.copy(); p[:,2]=zt_; ra=r.copy()
    for _ in range(12): ra[:-1]=ra[:-1]*.5+(np.roll(ra[:-1],1)+np.roll(ra[:-1],-1))*.25; ra[-1]=ra[0]
    Rg=[];aa=np.r_[a[o],a[o][0]+2*np.pi]; fr_=np.clip(-d[:,1],0,1)
    for k in range(nr):
        t=k/(nr-1); z1=.050+.020*fr_**1.2; z=p[:,2]*(1-t)+z1*t; g=ss(0,.5,t); rr=(r*(1-g)+ra*g)*(1-ss(0,1,t))+np.maximum(ra+.004,.071+.012*fr_**2)*ss(0,1,t); w=.0028*np.sin(t*9.5+1.3*np.sin(aa+s)+.8)*np.sin(np.pi*min(1,t*1.1))*(.4+.9*fr_); rr=rr+w; Rg.append(np.stack([c[0]+d[:,0]*rr,c[1]+d[:,1]*rr,z],1))
    Rg=np.array(Rg); Rg[0,:,2]+=.004; Rg[0,:,:2]+=d*.0016; Rg[1,:,:2]+=d*.0014; b0=sum(len(q) for q in AD_['P'])
    for k in AD_:
        v=tr[k][L]; q=np.tile(v,(nr,)+(1,)*(v.ndim-1))
        if k=='P': q=Rg.reshape(-1,3)
        if k=='UV': q=np.stack([np.tile((aa-aa[0])/(2*np.pi)*.4+(3 if s>0 else 5),nr),np.repeat(np.linspace(.1,0,nr),m)],1)
        if k=='id': ids=3*10**7+(s>0)*10**6+np.repeat(np.arange(nr),m)*5000+np.tile(np.r_[np.arange(m-1),0],nr); q=ids
        AD_[k].append(q)
    F=[]
    for k in range(nr-1):
        for j_ in range(m-1): A,B_,C_,D_=b0+k*m+j_,b0+k*m+j_+1,b0+(k+1)*m+j_+1,b0+(k+1)*m+j_; F+=[(A,B_,C_),(A,C_,D_)]
    F=np.array(F); P_=np.concatenate(AD_['P']); nn=np.cross(P_[F[:,1]]-P_[F[:,0]],P_[F[:,2]]-P_[F[:,0]]); cc=P_[F].mean(1); cc[:,:2]-=c; cc[:,2]=0
    if np.sum(nn*cc)<0: F=F[:,::-1]
    NF.append(F)
tr={k:np.concatenate(a) for k,a in AD_.items()}; tr['F']=np.concatenate(NF); tr=normals(tr); print('XONG ONG',len(tr['P']))
A=AA; ar=clip(A,np.where(A['W'][:,AW].sum(1)>.3,arm(A['P'])-(SLV-.045),-.1)); hd=clip(A,np.where(A['W'][:,AW].sum(1)>.5,-.1,A['P'][:,2]-(1.345+.115*ss(-.03,.06,A['P'][:,1])+.10*ss(.050,.10,np.abs(A['P'][:,0])))))
pickle.dump(dict(dau=hd,tay=ar,ao=sh,quan=tr,E=E,R=R,G=G),open(D+'/manh7.pkl','wb')); print('XONG 7',{k:len(m['F']) for k,m in(('dau',hd),('tay',ar),('ao',sh),('quan',tr))})
