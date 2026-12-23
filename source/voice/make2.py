"""Record every line of the app in one accent.   make2.py <us|uk> [only-styles, e.g. w,n] [limit]
Styles: w = one word (several takes, a recogniser picks the clean one), n = sentence, pg = story page with character voices."""
import sys,json,os,re,hashlib,time,numpy as np,soundfile as sf
sys.path.insert(0,'/home/claude/v2/voice')
import tts
from make import level
from endcut import clean
from scipy.signal import resample_poly
from fractions import Fraction
SR=24000
PUN=set(' .!?,…;:—"“”()')
# who speaks: (voice, pitch factor, speed factor)
CAST={'us':{'n':('af_heart',1,1),'k':('af_bella',1.13,1),'s':('af_sarah',1.24,1),'b':('am_michael',.86,.97),'m':('am_puck',1,1),'w':('af_kore',1,1),'o':('am_fenrir',.93,.95),'q':('af_aoede',.92,.95)},
      'uk':{'n':('bf_emma',1,1),'k':('bf_isabella',1.15,1),'s':('bf_isabella',1.28,1),'b':('bm_george',.86,.97),'m':('bm_fable',1,1),'w':('bf_isabella',1,1),'o':('bm_lewis',.96,.95),'q':('bf_isabella',.88,.95)}}
LONG='I will say a word, and then you say it too.'   # a longer way in gives a cleaner ending in the UK voice
LEAD={'n':'Can you say it with me?','w':'Can you say it with me?','x':'Well, let me tell you something.'}
def lv(x,n=240): f=x[:len(x)//n*n].reshape(-1,n); return 20*np.log10(np.sqrt(np.mean(f.astype(np.float64)**2,axis=1))+1e-6)
def trim(a,s,e,lo,hi,floor=34):
    """cut one line out: start at the quietest point just before it, stop where its own sound has died away"""
    i=int(max(lo,s-.16)*SR); j=int(min(hi,e+.38)*SR); x=a[i:j].copy(); n=240
    if len(x)<n*6: return x,i/SR
    L=lv(x); p=int((s-i/SR)*100); a0=max(0,p-14); q=a0+int(np.argmin(L[a0:p+1])) if p>0 else 0
    b=min(len(L)-1,int((e-i/SR)*100)); r=b+int(np.argmin(L[b:])); pk=L.max()
    for m in range(b,len(L)):
        if L[m]<pk-floor: r=m; break
    y=x[q*n:min(len(x),(r+2)*n)]; fi=120; fo=min(600,len(y)//4)
    if len(y)>400: y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.linspace(1,0,fo)
    return y,i/SR+q*n/SR
def g(text,brit):
    ph,toks=tts.g2p(text,brit); return ph,toks
def wordmap(text,ph,toks):
    """for each sound in ph: which written word it belongs to"""
    m=[];w=0
    for t in toks:
        p=(t.phonemes or '')+(t.whitespace or ''); m+= [w]*len(p)
        if t.whitespace: w+=1
    return (m if len(m)==len(ph) else None),w+1
def render(texts,voice,speed,lead=None,phs=None):
    """several lines in one breath, cut apart. Returns [(audio, [(sound,start,end,word)])]"""
    brit=voice[0]=='b'; parts=[]
    if lead: parts.append((g(lead,brit)[0],None))
    for k,t in enumerate(texts):
        if phs and phs[k]: parts.append((phs[k],None))
        else:
            ph,tk=g(t,brit); m,_=wordmap(t,ph,tk); 
            if ph.strip()[-1] not in '.!?…,;:—”"': ph=ph.rstrip()+'.'; m=(m[:len(ph)-1]+[m[-1]]) if m else None
            parts.append((ph,m))
    full='';pos=[]
    for ph,m in parts: pos.append(len(full)); full+=ph.rstrip()+' '
    full=full.rstrip(); a,tim=tts.run(full,voice,speed)
    kept=[i for i,c in enumerate(full) if c in tts.VOCAB]; at={i:n for n,i in enumerate(kept)}
    rng=[]
    for (ph,m),p in zip(parts,pos):
        sn=[at[p+i] for i,c in enumerate(ph) if p+i in at and c not in PUN]
        rng.append((tim[sn[0]][1],tim[sn[-1]][2],sn,m,p,ph))
    out=[]
    for k,(s,e,sn,m,p,ph) in enumerate(rng):
        if lead and k==0: continue
        lo=rng[k-1][1]+.02 if k else 0; hi=rng[k+1][0]-.06 if k+1<len(rng) else len(a)/SR
        y,off=trim(a,s,e,lo,hi); L=len(y)/SR; seq=[]
        for i,c in enumerate(ph):
            if p+i in at and c not in PUN and c not in 'ˈˌː':
                q=at[p+i]; seq.append((c,max(0,tim[q][1]-off),min(L,max(0,tim[q][2]-off)),m[i] if m and i<len(m) else 0))
        if k==len(rng)-1 and seq: y=clean(y,seq[-1][1],seq[-1][0])[0]      # the very last sound of a breath: no "uh" after it
        out.append((level(y),seq))
    return out
def pitch(x,seq,f):
    if f==1: return x,seq
    r=Fraction(f).limit_denominator(25); y=resample_poly(x,r.denominator,r.numerator).astype(np.float32); k=r.numerator/r.denominator
    return y,[(c,s/k,e/k,w) for c,s,e,w in seq]
def words(seq,n):
    W=[None]*n
    for c,s,e,w in seq:
        if w<n: W[w]=[min(s,W[w][0]),max(e,W[w][1])] if W[w] else [s,e]
    last=0
    for i in range(n):
        if W[i] is None: W[i]=[last,last]
        last=W[i][1]
    return [[round(a,2),round(b,2)] for a,b in W]
def page(j,acc):
    segs=j['segs']; by={}
    for k,(v,t) in enumerate(segs): by.setdefault(v,[]).append((k,t))
    got={}
    for v,L in by.items():
        voice,f,sp=CAST[acc][v]; i=0
        while i<len(L):
            grp=[];n=0
            while i<len(L) and (n<330 or not grp): grp.append(L[i]); n+=len(L[i][1]); i+=1
            short=n<45 and v!='n' or n<30
            for (k,t),(x,seq) in zip(grp,render([t for _,t in grp],voice,j['speed']*sp/f,LEAD['x'] if short else None)): got[k]=pitch(x,seq,f)
    out=[];W=[];t=0;prev=''
    for k,(v,txt) in enumerate(segs):
        x,seq=got[k]
        if k: 
            gap=.10 if (prev[-1] in ',' or txt[0].islower()) else .30
            if prev[-1] in '….': gap=max(gap,.30 if txt[0].isupper() else .16)
            out.append(np.zeros(int(gap*SR),np.float32)); t+=gap
        W+= [[round(a+t,2),round(b+t,2)] for a,b in words(seq,len(txt.split()))]; out.append(x); t+=len(x)/SR; prev=txt
    return np.concatenate(out),W
def key(j): return hashlib.md5(json.dumps([j.get('segs') or j['text'],j['speed'],j['style'],j.get('ph'),j.get('keep'),j.get('v',0),'m2' if j['style']=='w' else 'm1']).encode()).hexdigest()[:10]
VIS={**{c:1 for c in 'pbm'},**{c:2 for c in 'fv'},**{c:3 for c in 'θð'},**{c:4 for c in 'tdnTɾ'},**{c:5 for c in 'sz'},**{c:6 for c in 'ʃʒʧʤ'},**{c:7 for c in 'kɡŋh'},**{c:8 for c in 'ɹ'},**{c:9 for c in 'wuʊQOW'},**{c:10 for c in 'ɑIaæ'},**{c:11 for c in 'ɛAeɜ'},**{c:12 for c in 'iɪj'},**{c:13 for c in 'ɔɒY'},**{c:14 for c in 'əʌɐᵊᵻ'},'l':15}
def vis(seq):
    o=[]
    for c,s,e,w in seq:
        v=VIS.get(c)
        if v and (not o or o[-1][0]!=v): o.append([v,round(s,2)])
    return o
def main():
    acc=sys.argv[1]; only=sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2]!='all' else None; lim=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
    J=json.load(open('jobs-%s.json'%acc)); O='out-'+acc; os.makedirs(O,exist_ok=True); ip=O+'/index.json'
    idx=json.load(open(ip)) if os.path.exists(ip) else {}
    rank={'w':0,'n':1,'pg':2}; todo=[j for j in J if (not only or j['style'] in only) and idx.get(j['id'],{}).get('key')!=key(j)]
    todo.sort(key=lambda j:(rank[j['style']],j['pack'])); todo=todo[:lim]; print(acc,len(J),'lines,',len(todo),'to record',flush=True)
    nv=CAST[acc]['n'][0]; t0=time.time(); sec=0; n=0; rec=None
    def put(j,x,W=None,V=None,**kw):
        nonlocal sec,n
        fn=j['id']+'.wav'; sf.write(O+'/'+fn,x,SR,subtype='PCM_16'); sec+=len(x)/SR; n+=1
        idx[j['id']]={'key':key(j),'text':j['text'],'style':j['style'],'pack':j['pack'],'dur':round(len(x)/SR,3),**({'w':W} if W else {}),**({'v':V} if V else {}),**kw}
        if n%(10 if j['style']=='pg' else 40)==0: json.dump(idx,open(ip+'.t','w'),ensure_ascii=False); os.replace(ip+'.t',ip); print(n,'of',len(todo),'%.0fs work, %.0fs speech'%(time.time()-t0,sec),flush=True)
    ws=[j for j in todo if j['style']=='w']
    if ws:
        import check; rec=check.par(); G={}
        def want(j): 
            if j.get('ph'): return re.sub('[ˈˌ .,!?ː]','',j['ph']).replace('ᵊ','ə').replace('ɾ','t').replace('T','t').replace('ᵻ','ɪ').replace('ɐ','ə').replace('ʌ','ə').replace('ɜ','ə').replace('ɔ','ɑ')
            return check.sounds(j['text'])
        def judge(j,x): h=check.hear(rec,x); return check.dist(check.sounds(h),want(j)),h
        left=list(ws); best={}
        plans=[('ask',LONG,.8),('ask','Can you say it with me?',.8),('ask',LONG,.72),('ask','Here is a new word for you to say. Are you ready?',.8)] if acc=='uk' or os.environ.get('REDO') else [('ask','Can you say it with me?',.8),('ask','Can you say it with me?',.74),('ask','Here is a new word for you.',.8),('list','Here is a list of words.',.64),('ask!','Listen to me, and then you say it.',.82)]
        for pn,(kind,lead,sp) in enumerate(plans):
            nxt=[]; B=8 if kind=='list' else 1
            for i in range(0,len(left),B):
                grp=left[i:i+B]; mark='!' if kind=='ask!' else '.'
                tx=[j['text'].rstrip('.')+mark for j in grp]; phs=[(j.get('ph') or '').rstrip('.')+mark if j.get('ph') else None for j in grp]
                for j,(x,seq) in zip(grp,render(tx+(['And that is all.'] if kind=='list' else []),nv,sp*(j0(grp)),lead,phs+([None] if kind=='list' else []))):
                    d,h=judge(j,x)
                    if j['id'] not in best or d<best[j['id']][0]: best[j['id']]=(d,h,x,seq,pn)
                    if d==0 or (j.get('ph') and d<=(1 if len(want(j))<6 else 2)) or pn==len(plans)-1:
                        d,h,x,seq,k=best[j['id']]; put(j,x,None,vis(seq),d=d,h=h,take=k,end=1)
                    else: nxt.append(j)
            print('take',pn+1,kind,sp,':',len(left)-len(nxt),'good,',len(nxt),'left, %.0fs'%(time.time()-t0),flush=True); left=nxt
            if not left: break
    plain=[]
    for j in todo:
        if j['style']=='n':
            if j.get('keep'):         # the start of a phrase, cut just before the noun
                txt=j['text'].replace(' ~',' '+j['keep']).replace('~',' '+j['keep'])
                ph,tk=g(txt+'.',nv[0]=='b'); m,_=wordmap(txt,ph,tk); a,tim=tts.run(ph,nv,j['speed']); kept=[i for i,c in enumerate(ph) if c in tts.VOCAB]
                nw=len(txt.split())-1; end=max(tim[q][2] for q,i in enumerate(kept) if m[i]<nw and ph[i] not in PUN); beg=min(tim[q][1] for q,i in enumerate(kept) if ph[i] not in PUN)
                nx=min(tim[q][1] for q,i in enumerate(kept) if m[i]==nw and ph[i] not in PUN); L=lv(a); lo,hi=int(end*100)-2,int(nx*100)+3; cutp=(lo+int(np.argmin(L[lo:hi+1])))/100 if hi>lo else end
                s0=max(0,beg-.12); x=a[int(s0*SR):int((cutp+.01)*SR)].copy(); L2=lv(x); on=np.nonzero(L2>L2.max()-40)[0][0]; x=x[on*240:]; x[:120]*=np.linspace(0,1,120); x[-360:]*=np.linspace(1,0,360)
                seq=[(ph[i],max(0,tim[q][1]-s0-on/100),max(0,tim[q][2]-s0-on/100),m[i]) for q,i in enumerate(kept) if m[i]<nw and ph[i] not in PUN and ph[i] not in 'ˈˌː']
                put(j,level(x),words(seq,nw),vis(seq)); continue
            plain.append(j)
    k=0
    while k<len(plain):           # several sentences of one pack in one breath, then cut apart in the pauses
        grp=[]; n0=0
        while k<len(plain) and len(grp)<9 and (not grp or (n0<230 and plain[k]['speed']==grp[0]['speed'] and plain[k]['pack']==grp[0]['pack'])): grp.append(plain[k]); n0+=len(plain[k]['text']); k+=1
        for j,(x,seq) in zip(grp,render([j['text'] for j in grp],nv,grp[0]['speed'],LEAD['n'] if n0<26 else None)): put(j,x,words(seq,len(j['text'].split())),vis(seq))
    for j in todo:
        if j['style']=='pg':
            x,W=page(j,acc); put(j,x,W)
    json.dump(idx,open(ip+'.t','w'),ensure_ascii=False); os.replace(ip+'.t',ip); print('finished',n,'lines, %.0fs work, %.0fs speech'%(time.time()-t0,sec),flush=True)
def j0(grp): return grp[0]['speed']/.8
if __name__=='__main__': main()
