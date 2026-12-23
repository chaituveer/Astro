import onnx,json,os,time,numpy as np,sys
from onnx.utils import Extractor
P='/home/claude/v2/dl/kokoro-dur.onnx'; s=json.load(open('/tmp/split.json')); D='/home/claude/v2/dl/'
m=onnx.load(P); 
def cut(ins,outs,fn):
    """a plain cut: keep the nodes on the way from outs back to ins"""
    g=m.graph; prod={o:n for n in g.node for o in n.output}; ini={i.name:i for i in g.initializer}; keep=set(); used=set(); st=list(outs); seen=set()
    while st:
        t=st.pop()
        if t in seen or not t: continue
        seen.add(t)
        if t in ins: continue
        if t in ini: used.add(t); continue
        if t in prod: keep.add(id(prod[t])); st+=list(prod[t].input)
    vi={v.name:v for v in list(g.value_info)+list(g.input)+list(g.output)}
    from onnx import helper as h,TensorProto as T
    rank=json.load(open('/tmp/ranks.json')) if os.path.exists('/tmp/ranks.json') else {}
    def info(n):
        if n in vi and n not in rank: return vi[n]
        t,r=rank[n]; return h.make_tensor_value_info(n,t,r)
    ng=h.make_graph([n for n in g.node if id(n) in keep],'cut',[info(i) for i in ins],[info(o) for o in outs],[ini[u] for u in used])
    mm=h.make_model(ng,opset_imports=list(m.opset_import)); mm.ir_version=m.ir_version; onnx.save(mm,D+fn); print(fn,len(ng.node),'nodes',round(os.path.getsize(D+fn)/1e6),'MB')
G=[t for t in s['need'] if t!=s['har']]
if sys.argv[1]=='ranks':
    import onnxruntime as ort
    from onnx import helper as h,TensorProto as T
    mm=onnx.load(P); ex=[*G,s['har'],s['end']]
    for t in ex: mm.graph.output.append(onnx.ValueInfoProto(name=t))
    so=ort.SessionOptions(); S=ort.InferenceSession(mm.SerializeToString(),so,providers=['CPUExecutionProvider'])
    sys.path.insert(0,'.'); import tts
    V=tts.VOCAB; R=[]
    for ph in('sˈIli snˈAk.','ðə sˈɪli snˈAk sˈæt ɪn ðə sˈʌn ænd sˈæŋ ə sˈɔŋ.'):
        ids=[V[c] for c in ph if c in V]; o=S.run(ex,{'tokens':np.array([[0,*ids,0]],dtype=np.int64),'style':tts.V['af_heart'][len(ids)].astype(np.float32),'speed':np.array([.9],dtype=np.float32),'dur_add':np.zeros(len(ids)+2,dtype=np.float32)}); R.append([(x.shape,x.dtype) for x in o])
    r={}
    for k,t in enumerate(ex):
        a,b=R[0][k],R[1][k]; print(t,a,b); r[t]=[1 if a[1]==np.float32 else 7,[p if p==q else None for p,q in zip(a[0],b[0])]]
    json.dump(r,open('/tmp/ranks.json','w'))
else:
    cut(['tokens','style','speed','dur_add'],[*G,s['har'],'/encoder/Clip_output_0'],'kd-a.onnx')
    cut([*G,s['har']],[s['end']],'kd-b.onnx')
    cut([s['end']],['audio'],'kd-c.onnx')
    json.dump({'G':G,'har':s['har'],'end':s['end']},open(D+'kd.json','w'))
