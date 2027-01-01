# blender -b -P nan.py -- ra.png   nặn đầu và người Học từ mẫu MPFB, ghi hoc-nan.blend
import bpy, sys, os, json, math, importlib
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
HS=importlib.import_module('bl_ext.user_default.mpfb.services.humanservice').HumanService
TS=importlib.import_module('bl_ext.user_default.mpfb.services.targetservice').TargetService
DATA=os.environ.get('MPFB','mpfb')+r'\data\targets'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
m=TS.get_default_macro_info_dict()
m.update(gender=1.0,age=.52,muscle=1.0,weight=.42,proportions=1.0,height=.62,cupsize=.5,firmness=.5)
m['race'].update(asian=.86,caucasian=.14,african=0.)
h=HS.create_human(mask_helpers=True,detailed_helpers=True,extra_vertex_groups=True,feet_on_ground=True,scale=.1,macro_detail_dict=m)
h.name='Hoc'
cfg=json.load(open(D+'/mat.json'))
for k,w in cfg.items():
    if not w: continue
    for n in ([k.replace('*-',s+'-') for s in 'lr'] if '*' in k else [k]):
        TS.load_target(h,os.path.join(DATA,n+'.target.gz'),weight=w)
g={v.index:v.name for v in h.vertex_groups}
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
k=h.shape_key_add(name='mix',from_mix=True); P=[v.co.copy() for v in k.data]; h.shape_key_remove(k)
E={}
for v in h.data.vertices:
    for q in v.groups:
        n=g[q.group]
        if n in('helper-l-eye','helper-r-eye','joint-head','joint-neck','joint-l-shoulder','joint-l-elbow','joint-l-hand','joint-ground','joint-mouth'): E.setdefault(n,[]).append(P[v.index])
info={n:[[min(p[i] for p in a) for i in range(3)],[max(p[i] for p in a) for i in range(3)]] for n,a in E.items()}
print('INFO',json.dumps({n:[[round(x,4) for x in r] for r in b] for n,b in info.items()}))
print('CAO',max(p.z for p in P),min(p.z for p in P))
np_=__import__('numpy'); js={}
for v in h.data.vertices:
    for q in v.groups:
        n=g[q.group]
        if n.startswith('joint-'): js.setdefault(n,[]).append(P[v.index])
js={n:[sum(p[i] for p in a)/len(a) for i in range(3)] for n,a in js.items()}; json.dump(js,open(D+'/khop.json','w'))
uv=h.data.uv_layers[0].data
np_.savez(D+'/uv.npz',F=np_.array([tuple(p.vertices) for p in h.data.polygons]),UV=np_.array([[tuple(uv[i].uv) for i in p.loop_indices] for p in h.data.polygons]),P=np_.array([tuple(p) for p in P]),B=np_.array([any(g[q.group]=='body' for q in v.groups) for v in h.data.vertices]))
json.dump(info,open(D+'/moc.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=D+'/hoc-nan.blend')
