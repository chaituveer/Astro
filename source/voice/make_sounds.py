"""Single speech sounds (sss, mmm, p p p ...) for the sound friends and the letters.
Long hisses are woven from the endings of real recorded words, so they stay true to the voice.   make_sounds.py <us|uk>"""
import os,sys,json; os.environ.setdefault('TH','1')
sys.path.insert(0,'/home/claude/v2/voice')
import tts,numpy as np,soundfile as sf
from make import level
from make2 import render,LEAD,lv,CAST
from scipy.signal import butter,sosfiltfilt
SR=24000; acc=sys.argv[1]; O=f'out-{acc}/'; idx=json.load(open(O+'index.json')); V=CAST[acc]['n'][0]; D=f'snd-{acc}/'; os.makedirs(D,exist_ok=True); rng=np.random.default_rng(11)
by={e['text'].lower():i for i,e in idx.items() if e['style']=='w'}
def wav(w): return sf.read(O+by[w]+'.wav',dtype='float32')[0]
def frames(x,n=480,h=120):
    k=max(1,(len(x)-n)//h+1); win=np.hanning(n); f=np.fft.rfftfreq(n,1/SR); out=[]
    for i in range(k):
        s=x[i*h:i*h+n]; X=np.abs(np.fft.rfft(s*win))**2; e=X.sum()+1e-12; c=(f*X).sum()/e
        s0=s-s.mean(); ac=np.correlate(s0,s0,'full')[n-1:]; lo,hi=SR//420,SR//110; r=ac[lo:hi].max()/(ac[0]+1e-9); out.append((10*np.log10(e/n+1e-12),c,r))
    return np.array(out),h
def tail_noise(w,cmin):
    """the hiss at the end of a word"""
    x=wav(w); F,h=frames(x); pk=F[:,0].max(); ok=(F[:,1]>cmin)&(F[:,0]>pk-42)&(F[:,2]<.55); best=(0,0); i=0
    while i<len(ok):
        if ok[i]:
            j=i
            while j<len(ok) and ok[j]: j+=1
            if j-i>best[1]-best[0]: best=(i,j)
            i=j
        else: i+=1
    a,b=best[0]*h+240,best[1]*h; m=(b-a)//8; return x[a+m:b-m] if b-a>1200 else None
def head_noise(w):
    """everything before the voice starts: a burst and its puff of air"""
    x=wav(w); F,h=frames(x); pk=F[:,0].max(); on=np.nonzero(F[:,0]>pk-40)[0][0]; v=on
    while v<len(F) and not (F[v,2]>.62 and F[v,1]<2600 and F[v,0]>pk-22): v+=1
    return x[max(0,on*h-60):v*h+200]
def weave(parts,dur,g=1100):
    parts=[p/np.sqrt(np.mean(p**2)+1e-12) for p in parts if p is not None and len(p)>g+50]; assert parts; n=int(dur*SR); y=np.zeros(n+g); w=np.zeros(n+g); win=np.sqrt(np.hanning(g)+1e-6); t=0
    while t<n: p=parts[rng.integers(len(parts))]; s=rng.integers(len(p)-g); y[t:t+g]+=p[s:s+g]*win; w[t:t+g]+=win**2; t+=g//4
    return (y/np.sqrt(w+1e-6))[:n]
def env(x,a=.05,r=.14): n=len(x); e=np.ones(n); i=int(a*SR); j=int(r*SR); e[:i]=np.sin(np.linspace(0,np.pi/2,i))**2; e[-j:]=np.cos(np.linspace(0,np.pi/2,j))**2; return x*e
def say(ph): return render(['x'],V,.8,LEAD['w'],[ph+'.'])[0][0]
def times(x,n=3,gap=.34): z=np.zeros(int(gap*SR),np.float32); return np.concatenate([q for k in range(n) for q in((x,z) if k<n-1 else (x,))])
def short(x,d,r=.05): return env(x[:int(d*SR)],.003,r)
FR_={'s':('bus house mouse dress goose juice horse ice'.split(),5200),'sh':('fish dish crash splash paintbrush toothbrush'.split(),2900),'f':('leaf giraffe laugh scarf elf'.split(),2600),'th':('bath mouth teeth tooth earth sloth'.split(),2600)}
tex={k:[q for q in(tail_noise(w,c) for w in W if w in by) if q is not None] for k,(W,c) in FR_.items()}
S={}
for k in FR_: S[k]=env(weave(tex[k],1.0),.07,.22)
def hum(ph,d=.85):   # only the steady part; it ends before the voice lets go, so there is no puff of air after it
    x=say(ph); L=lv(x); on=np.nonzero(L>L.max()-14)[0]; a=on[0]*240; b=min((on[-1]-2)*240,a+int(d*SR)); return env(x[a:b],.04,.16)
S['m']=hum('m'*9); S['n']=hum('n'*9); S['ng']=hum('ŋ'*9); S['l']=hum('l'*9); S['r']=hum('ɹ'*5,.62)
low=butter(4,650,'low',fs=SR,output='sos'); raw=say('m'*9); Lr=lv(raw); on=np.nonzero(Lr>Lr.max()-10)[0]; bar=sosfiltfilt(low,raw[on[0]*240:(on[-1]-2)*240])[:SR]; bar/=np.sqrt(np.mean(bar**2)); NB=len(bar); DB=NB/SR+.001; a=np.maximum(0,bar); a=a/np.percentile(a,95)
S['z']=env((bar*.62+weave(tex['s'],DB)[:NB]*(.35+.65*np.minimum(1,a))*.62),.05,.2); S['v']=env((bar*.9+weave(tex['f'],DB)[:NB]*(.3+.7*np.minimum(1,a))*.34),.05,.2)
def burst(ws,mn,mx):
    L=[(len(b),b) for b in(head_noise(w) for w in ws if w in by) if mn*SR<=len(b)<=mx*SR]; L.sort(key=lambda z:z[0]); return env(L[len(L)//2][1],.002,.03) if L else None
S['p']=times(burst('pig pan pen pie pea pear peach pizza'.split(),.03,.13)); S['t']=times(burst('ten tent two tiger tea tie teddy taxi'.split(),.03,.15)); S['k']=times(burst('cat key cup car cake cow kite king'.split(),.03,.15)); S['ch']=times(burst('chair cheese chick chess chicken cherries'.split(),.06,.24))
for k,p in(('b','bˈʌ'),('d','dˈʌ'),('g','ɡˈʌ'),('j','ʤˈʌ'),('w','wˈʌ'),('y','jˈʌ')): S[k]=times(short(say(p),.2 if k in 'bdg' else .27 if k!='j' else .25,.07),3 if k not in 'wy' else 2,.36)
h=[b for b in(head_noise(w) for w in 'hat house hot hand horse hippo hammer heart'.split() if w in by) if len(b)>1000]
S['h']=times(env(weave([q[60:] for q in h],.34,700),.03,.14),2,.3)
S['sbl']=np.concatenate([env(weave(tex['s'],.6),.06,.03),np.zeros(int(.05*SR)),S['t'][:int(.1*SR)]]); S['lbl']=times(short(say('blˈu' if acc=='us' else 'blˈuː'),.42,.1),2,.36); S['rbl']=times(short(say('ɡɹˈi' if acc=='us' else 'ɡɹˈiː'),.42,.1),2,.36)
VOW={'us':dict(a='æ',e='ɛ',i='ɪ',o='ɑ',u='ʌ',ai='A',ee='i',igh='I',ie='I',oa='O',oo='u',oo2='ʊ',ou='W',ow='W',oi='Y',aw='ɔ',ar='ɑɹ',**{'or':'ɔɹ'},ur='ɜɹ',er='ɜɹ',ear='ɪɹ',air='ɛɹ'),
     'uk':dict(a='a',e='ɛ',i='ɪ',o='ɒ',u='ʌ',ai='A',ee='iː',igh='I',ie='I',oa='Q',oo='uː',oo2='ʊ',ou='W',ow='W',oi='Y',aw='ɔː',ar='ɑː',**{'or':'ɔː'},ur='ɜː',er='ə',ear='ɪə',air='ɛː')}[acc]
L={k:say('ˈ'+p) for k,p in VOW.items()}
for k in 'b d f g h j k l m n p r s t v w y z sh ch th ng'.split(): L[k]=S[k]
L['c']=S['k'];L['ck']=S['k'];L['ph']=S['f'];L['wh']=S['w'];L['qu']=times(short(say('kwˈʌ'),.3,.08),2,.36); L['x']=np.concatenate([S['k'][:int(.09*SR)],env(weave(tex['s'],.4),.01,.15)])
for n,G in(('snd-',S),('ltr-',L)):
    for k,x in G.items(): sf.write(D+n+k+'.wav',level(np.asarray(x,np.float32),-21 if k in('p','t','k','ch','h','f','th') else -20),SR,subtype='PCM_16')
def c(x): X=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; f=np.fft.rfftfreq(len(x),1/SR); return int((f*X).sum()/X.sum())
print(acc,'textures',{k:[round(len(q)/SR,2) for q in v] for k,v in tex.items()}); print({k:(round(len(x)/SR,2),c(np.asarray(x))) for k,x in S.items()}); print(len(L),'letter sounds')
