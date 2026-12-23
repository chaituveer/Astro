"""Kokoro v1.0 (Apache 2.0) speech synthesis with per-sound timing.
speak(text) -> audio (24 kHz float32) and a list of (phoneme, start_s, end_s)."""
import sys, json, numpy as np, onnx, os
sys.path.insert(0,'/home/claude/v2/dl/mis/mk')
import onnxruntime as ort
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except Exception: os.environ['ESPEAK_DATA_PATH']=espeakng_loader.get_data_path()
from misaki import en, espeak
DL='/home/claude/v2/dl/'
SR=24000; HOP=600
VOCAB=json.load(open(DL+'mis/ko/kokoro_onnx/config.json'))['vocab']
P=DL+'kokoro-dur.onnx'   # made by patch_model.py
so=ort.SessionOptions(); so.intra_op_num_threads=int(os.environ.get('TH','2'))
KD=json.load(open(DL+'kd.json')); _cpu=['CPUExecutionProvider']   # the model in three parts (split2.py); the heavy middle runs on OpenVINO
SA=ort.InferenceSession(DL+'kd-a.onnx',so,providers=_cpu); SC=ort.InferenceSession(DL+'kd-c.onnx',so,providers=_cpu)
import openvino as _ov
SB=_ov.Core().compile_model(DL+'kd-b.onnx','CPU',{'INFERENCE_NUM_THREADS':so.intra_op_num_threads,'PERFORMANCE_HINT':'LATENCY','INFERENCE_PRECISION_HINT':'f32','CPU_RUNTIME_CACHE_CAPACITY':'0'})
class S:
    @staticmethod
    def run(_,feed):
        *x,d=SA.run(None,feed); e=SB(dict(zip([*KD['G'],KD['har']],x)))[0]
        return SC.run(None,{KD['end']:np.asarray(e)})[0],d
V=np.load(DL+'voices-v1.0.bin')
_g={}
def g2p(text,brit=False):
    if brit not in _g: _g[brit]=en.G2P(trf=False,british=brit,fallback=espeak.EspeakFallback(british=brit))
    ph,toks=_g[brit](text)
    return ph,toks
def run(ph,voice='af_heart',speed=1.0,add=None):
    """add: {index into ph: extra frames of 25 ms}"""
    ids=[];kept=[];ex=[]
    for i,c in enumerate(ph):
        if c in VOCAB: ids.append(VOCAB[c]); kept.append(c); ex.append(float((add or {}).get(i,0)))
    st=V[voice][min(len(ids),509)]
    a,d=S.run(None,{'tokens':np.array([[0,*ids,0]],dtype=np.int64),'style':st.astype(np.float32),'speed':np.array([speed],dtype=np.float32),'dur_add':np.array([0,*ex,0],dtype=np.float32)})
    a=np.asarray(a).squeeze(); d=np.asarray(d).squeeze().astype(float)
    t=np.concatenate([[0],np.cumsum(d)])*HOP/SR
    tim=[(c,float(t[i+1]),float(t[i+2])) for i,c in enumerate(kept)]
    return a,tim
def speak(text,voice='af_heart',speed=1.0,brit=None):
    brit=voice[0]=='b' if brit is None else brit
    ph,_=g2p(text,brit)
    return (*run(ph,voice,speed),ph)
if __name__=='__main__':
    import time, soundfile as sf
    for v in('af_heart','bf_emma'):
        for w in ['Snake.','Listen. Thumb.','The silly snake sat in the sun and sang a song.','A cat ran across the grass to the bath.']:
            t0=time.time(); a,tim,ph=speak(w,v,0.9); dt=time.time()-t0
            print(v,repr(w),ph,'len %.2fs'%(len(a)/SR),'took %.2fs'%dt,'dur sum %.2f'%tim[-1][2])
            print('   ',[(c,round(s,2)) for c,s,e in tim][:14])
