"""Listen back to recordings with two speech recognisers. A line passes if either hears the same sounds as we asked for.
usage: check.py <wavdir> <us|uk> [prefix]"""
import sys,json,os,re,numpy as np,soundfile as sf,sherpa_onnx,time
sys.path.insert(0,'/home/claude/v2/voice')
import tts
from num2words import num2words
from scipy.signal import resample_poly
DL='/home/claude/v2/dl/'
P=DL+'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/'
W=DL+'sherpa-onnx-whisper-small.en/'
def par():
    return sherpa_onnx.OfflineRecognizer.from_transducer(encoder=P+'encoder.int8.onnx',decoder=P+'decoder.int8.onnx',joiner=P+'joiner.int8.onnx',tokens=P+'tokens.txt',num_threads=int(os.environ.get('TH','2')),model_type='nemo_transducer')
def whi():
    return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W+'small.en-encoder.int8.onnx',decoder=W+'small.en-decoder.int8.onnx',tokens=W+'small.en-tokens.txt',num_threads=int(os.environ.get('TH','2')),language='en',task='transcribe')
def hear(rec,x):
    x=resample_poly(np.concatenate([np.zeros(9600,np.float32),x,np.zeros(9600,np.float32)]),2,3).astype(np.float32)
    s=rec.create_stream(); s.accept_waveform(16000,x); rec.decode_stream(s); return s.result.text.strip()
def norm(t):
    t=re.sub(r"[^a-z0-9' ]+",' ',t.lower().replace('-',' ')); t=re.sub(r'\d+',lambda m:num2words(int(m.group())),t).replace('-',' ')
    return re.sub(' +',' ',t).strip()
_c={}
def sounds(t):
    t=norm(t)
    if t not in _c:
        ph=tts.g2p(t,False)[0] if t else ''
        _c[t]=re.sub('[ˈˌ .,!?ː]','',ph).replace('ᵊ','ə').replace('ɾ','t').replace('T','t').replace('ᵻ','ɪ').replace('ɐ','ə').replace('ʌ','ə').replace('ɜ','ə').replace('ɔ','ɑ')
    return _c[t]
def dist(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
if __name__=='__main__':
    D,acc=sys.argv[1],sys.argv[2]; pre=sys.argv[3] if len(sys.argv)>3 else ''
    idx=json.load(open(D+'/index.json')); cp=D+'/checked.json'; ck=json.load(open(cp)) if os.path.exists(cp) else {}
    ids=[i for i in idx if i.startswith(pre) and (i not in ck or ck[i]['key']!=idx[i]['key'])]
    r1=par(); r2=None; t=time.time(); bad=[]
    for n,i in enumerate(ids):
        e=idx[i]; x,_=sf.read(D+'/'+e['file'],dtype='float32'); want=e.get('text')
        h=hear(r1,x); d=dist(sounds(h),sounds(want)); h2=None
        if d>0:
            r2=r2 or whi(); h2=hear(r2,x); d2=dist(sounds(h2),sounds(want)); d=min(d,d2)
        L=max(1,len(sounds(want))); ck[i]={'key':e['key'],'d':d,'r':round(d/L,2),'h':h,'h2':h2}
        if n%100==99: json.dump(ck,open(cp,'w')); print(n+1,'%.0fs'%(time.time()-t),flush=True)
    json.dump(ck,open(cp,'w'))
    A=[(i,ck[i]) for i in idx if i.startswith(pre) and i in ck]; b=[(i,c) for i,c in A if c['d']>0]
    print(len(A),'checked,',len(A)-len(b),'heard exactly,',len(b),'to look at')
    for i,c in sorted(b,key=lambda z:-z[1]['r'])[:90]: print(i,'| heard:',c['h'],'|',c['h2'],'|',c['r'])
