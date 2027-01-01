# phần dùng chung: đưa người MPFB về khung của game (Blender: x trái, -y trước, z lên), đọc đồ cũ, mọc tóc
import bpy, json, math, os, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=os.path.dirname(os.path.abspath(__file__)); CU=D+'/../../build/people-cu/'
K=1.035
UP=[14750,14763,14766,14762,14761,14760,14743,14742,14744,14745,14746,14747,14748,14749]
LO=[14765,14759,14793,14758,14757,14756,14755,14754,14753,14752,14792,14751]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def nz(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def mix_co(h):
    k=h.shape_key_add(name='mix',from_mix=True); a=np.empty(len(k.data)*3); k.data.foreach_get('co',a); h.shape_key_remove(k); return a.reshape(-1,3)
def group(h,n):
    i=h.vertex_groups[n].index; w=np.zeros(len(h.data.vertices))
    for v in h.data.vertices:
        for q in v.groups:
            if q.group==i: w[v.index]=q.weight
    return w
def eye_of(h,co):
    e=co[group(h,'helper-l-eye')>0]; a,b=e.min(0),e.max(0); r=(b[0]-a[0])/2; return np.array([(a[0]+b[0])/2,b[1]-r,(a[2]+b[2])/2]),r
def to_game(co,E):
    # mắt về đúng chỗ của bộ xương game: cao 1.624, tâm tròng mắt phía trước 0.081
    return (co-np.array([0,E[1],E[2]]))*K+np.array([0,-.081,1.624])
def neck_fit(p):
    # cổ game đứng thẳng hơn: kéo phần dưới hàm tới trước cho lọt giữa cổ áo
    q=p.copy(); t=ss(1.565,1.475,p[:,2]); q[:,1]-=t*.018; return q
def mesh(name,co,faces,mat=None,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(c) for c in co],[],[tuple(int(i) for i in f) for f in faces]); m.update(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if mat: m.materials.append(mat)
    return o
def pmat(n,c=(.5,.5,.5),r=.5,**kw):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    return m
def old_parts(lod=0):
    j=json.load(open(CU+'hoc.json')); b=open(CU+'hoc.bin','rb').read(); o=0
    for l,(nv,ni) in enumerate(j['lods']):
        if l==lod: break
        o+=nv*32+ni*2
    V=np.frombuffer(b,np.uint8,nv*24,o).reshape(nv,24); S=np.frombuffer(b,np.uint8,nv*8,o+nv*24).reshape(nv,8); I=np.frombuffer(b,np.uint16,ni,o+nv*32).reshape(-1,3).astype(int)
    P=V[:,:6].copy().view(np.int16).reshape(nv,3)/16000.; N=V[:,8:11].copy().view(np.int8)/127.; UV=V[:,12:16].copy().view(np.int16)/4096.
    return dict(V=V,S=S,I=I,P=P,N=N,UV=UV,part=V[:,11].copy().view(np.int8).ravel(),lay=V[:,20],fl=V[:,21],pal=V[:,23],col=V[:,16:20])
def old_clothes():
    o=old_parts(); out=[]
    for name,lay,pal,tint,rough in (('Ao',201,1,(.86,.82,.74),.9),('Quan',202,2,(1,1,1),.85),('Giay',201,0,(1,1,1),.5)):
        s=(o['lay']==lay)&(o['pal']==pal); f=o['I'][s[o['I']].all(1)]; u,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3); p=o['P'][u]; co=np.stack([p[:,0],-p[:,2],p[:,1]],1)
        m=pmat(name,tint,rough); nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(CU+f'hoc-{lay-200}-c.png',check_existing=True); t.image.alpha_mode='CHANNEL_PACKED'; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tint,1); nt.links.new(t.outputs[0],mx.inputs[6]); nt.links.new(mx.outputs[2],b.inputs['Base Color']); b.inputs['Sheen Weight'].default_value=.25 if name!='Giay' else 0
        ob=mesh(name,co,f,m); uv=ob.data.uv_layers.new(name='UV'); uv.data.foreach_set('uv',o['UV'][u][f.ravel()].ravel())
        n=o['N'][u]; ob.data.normals_split_custom_set_from_vertices([(a[0],-a[2],a[1]) for a in n]); out.append(ob)
    return out
# ---------- tóc
LINE=np.array([[0,58],[.12,60],[.24,62],[.36,63],[.48,61],[.6,54],[.72,43],[.83,32],[.93,16],[1.02,2],[1.1,-8],[1.18,-14],[1.32,-15],[1.42,-4],[1.52,8],[1.8,10],[1.98,0],[2.12,-30],[2.3,-52],[2.7,-62],[3.15,-64]])
def hairline(p):
    az=np.arctan2(np.abs(p[:,0]),-p[:,1]-.004); return (p[:,2]-1.624)*1000-np.interp(az,LINE[:,0],LINE[:,1]),az
class Dau:
    def __init__(s,co,f): s.co=co; s.f=f; s.t=BVHTree.FromPolygons([tuple(c) for c in co],[tuple(int(i) for i in q) for q in f])
    def near(s,p):
        a,n,i,d=s.t.find_nearest(Vector(p)); a=np.array(a); n=np.array(n); return a,n,float(np.dot(np.asarray(p)-a,n))
    def front(s,x,z):
        a,n,i,d=s.t.ray_cast(Vector((x,-.4,z)),Vector((0,1,0))); return np.array(a),np.array(n)
    def roots(s,n,rng,keep):
        f=s.f if s.f.shape[1]==3 else np.concatenate([s.f[:,[0,1,2]],s.f[:,[0,2,3]]]); a,b,c=s.co[f[:,0]],s.co[f[:,1]],s.co[f[:,2]]; ok=keep((a+b+c)/3); f=f[ok]; a,b,c=a[ok],b[ok],c[ok]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1); i=rng.choice(len(f),n,p=A/A.sum()); u,v=rng.random(n),rng.random(n); k=u+v>1; u[k],v[k]=1-u[k],1-v[k]; return a[i]+(b-a)[i]*u[:,None]+(c-a)[i]*v[:,None]
XP=-.014 # đường ngôi lệch
def grow(H,r,rng,steps=20,L=None,lift=1.):
    """một lọn tóc dài từ gốc r: dựng chân, tỏa khỏi đường ngôi rồi ôm theo đầu, ngọn cong"""
    a,n,_=H.near(r); z=(r[2]-1.624)*1000; fw=-r[1]; side=1. if r[0]>XP+rng.normal(0,.0025) else -1.
    fr=float(ss(.005,.075,fw)); up=float(ss(50,108,z)); cr=1-fr; lat=float(np.clip(abs(r[0]-XP)/.07,0,1))
    L=L or (.080+.034*fr*(1-.45*lat)+.006*up)*(1+.10*rng.normal()); L*=.50+.50*float(ss(15,80,z))
    top=(.0085+.0125*up*(1-.35*lat)+.004*fr*up)*lift*(1+.22*rng.normal()); ds=L/steps; p=a+n*.0005
    root=float(np.exp(-((r[0]-XP)/.02)**2)); v=nz(n*1.0+np.array([side*(.35+.3*fr),-.45*fr*(1-lat)+.35*cr,.1])); P=[p.copy()]; jit=rng.normal(0,.13,3); cv=rng.normal(.55,.25)
    for i in range(steps):
        t=(i+1)/steps; a,n,d=H.near(p); wh=p-np.array([.006,.045,0])
        out=nz(np.array([wh[0]*1.3,wh[1],0.])+1e-6)
        F=fr*np.array([side*(1.15-.75*t),-.62*(1-t)**1.2*(1-.5*lat)+cv*.55*t*t,-.30-1.1*t*t])+cr*(out*.9+np.array([side*.15,0,-.25-.8*t]))
        w=F+jit*.55; w=w-n*np.dot(w,n); v=nz(v*(.80-.25*t)+nz(w)*.42); p=p+v*ds
        a,n,d=H.near(p); m=top*(.25+.75*math.sin(math.pi*min(1,.12+t*.80)))+.0015+(.003*t if fr>.5 else 0)
        p=p+n*(m-d)*(.55 if d<m else .30+.25*t); P.append(p.copy())
    return np.array(P)
def mai(H,r,rng,steps=20):
    """vài lọn mái rủ cong xuống trán"""
    a,n,_=H.near(r); L=.088*(1+.12*rng.normal()); ds=L/steps; p=a+n*.0005; x1=np.clip(r[0]*.9+rng.normal(.010,.010),-.030,.046); v=nz(n*.9+np.array([.25,-.5,.35])); P=[p.copy()]
    for i in range(steps):
        t=(i+1)/steps; a,n,d=H.near(p); F=np.array([(x1-p[0])*22+.55*math.sin(t*3.1)*(1 if x1>0 else -.6),-.5*(1-t)**2,-.5-1.2*t]); w=F-n*np.dot(F,n); v=nz(v*.72+nz(w)*.42); p=p+v*ds; a,n,d=H.near(p); m=.014*math.sin(math.pi*min(1,.15+t*.72))+.0025; p=p+n*(m-d)*.45; P.append(p.copy())
    return np.array(P)
def clump(G,n,rng,spread=.0042,tip=.28):
    """nhiều sợi bám theo một lọn"""
    T=np.gradient(G,axis=0); T=nz(T); A=nz(np.cross(T,np.array([.31,.17,.93]))); B=np.cross(T,A); t=np.linspace(0,1,len(G))[:,None]; out=[]
    for _ in range(n):
        q=rng.normal(0,.55,2); w=spread*(1-(1-tip)*t**1.5); ph=rng.random()*6; cut=1-.28*rng.random()**2; wob=.0007*t*np.sin(t*9+ph)
        C=G+(A*q[0]+B*q[1])*w+A*wob
        if cut<1: s=np.linspace(0,cut*(len(G)-1),len(G)); i=np.minimum(s.astype(int),len(G)-2); C=C[i]+(C[i+1]-C[i])*(s-i)[:,None]
        out.append(C)
    return out
def curves(name,strands,mat,r0,r1):
    c=bpy.data.hair_curves.new(name); c.add_curves([len(s) for s in strands]); c.attributes['position'].data.foreach_set('vector',np.concatenate(strands).astype(np.float32).ravel())
    R=np.concatenate([np.linspace(r0,r1,len(s)) for s in strands]).astype(np.float32); a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',R); c.materials.append(mat); o=bpy.data.objects.new(name,c); bpy.context.scene.collection.objects.link(o); return o
