# reads data/lines.json with the local voice model -> build/voice/<id>.wav
import json,os,sys; k,n=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('build/voice',exist_ok=True)
from vieneu import Vieneu
L=json.load(open('data/lines.json',encoding='utf-8')); tts=Vieneu(); P={}
for i,x in enumerate(L):
    p=f"build/voice/{x['id']}.wav"
    if i%n!=k or os.path.exists(p): continue
    v=P.setdefault(x['v'],tts.get_preset_voice(x['v']))
    try: tts.save(tts.infer(x['t'],voice=v,temperature=.85),p)
    except Exception as e: print('ERR',x['id'],repr(e)[:120],flush=True)
print('done',k)
