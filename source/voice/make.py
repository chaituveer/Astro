"""Record a list of lines with the voice model, cut and level them, and keep the timing of every sound.
usage: make.py <jobs.json> <outdir>    jobs: [{id, text, voice, speed, ph?, batch?}]"""
import sys, json, os, re, hashlib, time, numpy as np, soundfile as sf
sys.path.insert(0,'/home/claude/v2/voice')
import tts
SR=24000
def level(a,target=-20.0,peak=-1.5):
    x=a.astype(np.float64)
    # loudness of the voiced part only (frames within 25 dB of the loudest)
    n=480; f=np.sqrt(np.mean(x[:len(x)//n*n].reshape(-1,n)**2,axis=1)+1e-12) if len(x)>=n else np.array([np.sqrt(np.mean(x**2)+1e-12)])
    act=f[f>f.max()*10**(-25/20)]; r=20*np.log10(np.sqrt(np.mean(act**2)))
    g=10**((target-r)/20); pk=np.max(np.abs(x))*g; lim=10**(peak/20)
    if pk>lim: g*=lim/pk
    return (x*g).astype(np.float32)
def cut(a,t0,t1,lo,hi):
    """clip one line out of a longer recording. lo/hi: how far it may reach without touching its neighbours.
    The edges follow the sound itself, so a soft first F or a final K is never chopped."""
    s=max(0,int(max(lo,t0-0.14)*SR)); e=min(len(a),int(min(hi,t1+0.50)*SR)); x=a[s:e].copy()
    n=120; fr=x[:len(x)//n*n].reshape(-1,n); f=np.sqrt(np.mean(fr**2,axis=1)+1e-12); on=np.nonzero(f>f.max()*10**(-47/20))[0]
    i0=max(0,on[0]*n-int(0.020*SR)); i1=min(len(x),(on[-1]+1)*n+int(0.050*SR)); x=x[i0:i1]
    fi=int(0.006*SR); fo=min(len(x)//4,int(0.030*SR)); x[:fi]*=np.linspace(0,1,fi); x[-fo:]*=np.linspace(1,0,fo)
    return x, (s+i0)/SR
def words_of(text,toks_ph):
    return text.split()
def synth_group(items,voice,speed):
    """several short items in one pass, each its own sentence"""
    phs=[]
    for it in items:
        ph=it.get('ph') or tts.g2p(it['text'],voice[0]=='b')[0]
        ph=ph.strip(); ph=ph if ph[-1] in '.!?…' else ph+'.'
        phs.append(ph)
    full=' '.join(phs); add={}; k=0
    if len(items)>1:                      # a clear 0.4 s of silence after every line
        for ph in phs:
            k+=len(ph); add[k-1]=16; k+=1
    a,tim=tts.run(full,voice,speed,add)
    out=[]; k=0; spans=[]
    for it,ph in zip(items,phs):
        kept=[c for c in ph if c in tts.VOCAB]
        seg=tim[k:k+len(kept)]; k+=len(kept)
        if k<len(tim) and tim[k][0]==' ': k+=1
        snd=[x for x in seg if x[0] not in ' .!?,…;:—"“”()']
        spans.append((it,ph,seg,snd[0][1],snd[-1][2]))
    for q,(it,ph,seg,t0,t1) in enumerate(spans):
        lo=spans[q-1][4]+0.22 if q else 0; hi=spans[q+1][3]-0.17 if q+1<len(spans) else len(a)/SR
        x,off=cut(a,t0,t1,lo,hi); L=len(x)/SR
        out.append((it,ph,level(x),[(c,round(min(L,max(0,s-off)),3),round(min(L,max(0,e-off)),3)) for c,s,e in seg if c not in 'ˈˌ']))
    return out
def main(jobs,outdir):
    os.makedirs(outdir,exist_ok=True)
    J=json.load(open(jobs)); idx={}
    ip=os.path.join(outdir,'index.json')
    if os.path.exists(ip): idx=json.load(open(ip))
    todo=[j for j in J if j['id'] not in idx or idx[j['id']]['key']!=key(j)]
    print(len(J),'lines,',len(todo),'to record',flush=True)
    from itertools import groupby
    todo.sort(key=lambda j:(j['voice'],j['speed'],j.get('batch',10),0))
    t=time.time(); n=0
    for (v,sp,b),g in groupby(todo,key=lambda j:(j['voice'],j['speed'],j.get('batch',10))):
        g=list(g)
        i=0
        while i<len(g):
            grp=[]; chars=0
            while i<len(g) and len(grp)<b and chars<330: grp.append(g[i]); chars+=len(g[i].get('ph') or g[i]['text'])+2; i+=1
            for it,ph,x,tm in synth_group(grp,v,sp):
                fn=hashlib.md5(it['id'].encode()).hexdigest()[:16]+'.wav'
                sf.write(os.path.join(outdir,fn),x,SR,subtype='PCM_16')
                idx[it['id']]={'key':key(it),'file':fn,'text':it['text'],'ph':ph,'dur':round(len(x)/SR,3),'t':tm,'voice':v}
                n+=1
            if n%60<b:
                json.dump(idx,open(ip+'.tmp','w'),ensure_ascii=False); os.replace(ip+'.tmp',ip); print(n,'done, %.0fs'%(time.time()-t),flush=True)
    json.dump(idx,open(ip+'.tmp','w'),ensure_ascii=False); os.replace(ip+'.tmp',ip); print('finished',n,'%.0fs'%(time.time()-t),flush=True)
def key(j): return hashlib.md5(json.dumps([j['text'],j['voice'],j['speed'],j.get('ph'),j.get('v',1),'cut2']).encode()).hexdigest()[:12]
if __name__=='__main__': main(sys.argv[1],sys.argv[2])
