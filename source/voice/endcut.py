"""Clean ends for single words. Finds where the last sound is really over and fades out there, so "tent" does not become "tent-uh".
end_of(x, t, last): x = the word, t = where its last sound starts (s), last = that sound"""
import numpy as np
from scipy.signal import butter,sosfiltfilt
SR=24000; H=60
_b={k:butter(4,f,'band',fs=SR,output='sos') for k,f in {'lo':[80,700],'mid':[1200,4000],'hi':[4000,11000],'top':[2500,11000]}.items()}
def lev(x,b,win=3):
    y=sosfiltfilt(_b[b],x); n=len(y)//H; e=np.mean(y[:n*H].reshape(n,H).astype(float)**2,axis=1); e=np.convolve(e,np.ones(win)/win,'same'); return 10*np.log10(e+1e-12)
def end_of(x,t,last):
    f=lambda s:int(s*SR/H); n=len(x)//H; a=max(0,f(t-.04)); lo=lev(x,'lo'); hi=lev(x,'hi'); top=lev(x,'top',2); mid=lev(x,'mid'); pk=lo.max()
    if last in 'ptkbdɡʧʤTɾ':            # a stop: the burst is the steepest rise in the high sounds after the mouth closes
        z=min(n-3,a+f(.30)); d=top[a+2:z+2]-np.minimum(top[a:z],top[a-1 if a else 0:z-1 if a else z]) if z>a+3 else np.array([0.]); b=a+int(np.argmax(d))+1
        keep={'p':.065,'t':.075,'k':.08,'T':.05,'ɾ':.05,'b':.04,'d':.045,'ɡ':.05,'ʧ':.17,'ʤ':.13}[last]; e=b*H/SR+keep
        return e,.035,'burst %.2f'%(b*H/SR)
    if last in 'szʃʒfvθð':               # a hiss: over when the hiss has dropped well below its own level
        band=hi if last in 'szfvθð' else mid; z=min(n,a+f(.45)); s=band[a:z]; 
        if len(s)<6: return None
        k=int(np.argmax(np.convolve(s,np.ones(5)/5,'same')[:max(3,f(.2))])); ref=np.median(np.sort(s[max(0,k-6):k+12])[-10:]); g=[i for i in range(k,len(s)) if s[i]<ref-9]; e=(a+(g[0] if g else len(s)))*H/SR
        return e-.015,.05,'hiss %.2f'%e
    if last in 'mnŋlɫ':                  # a hum: over when the mouth opens (the middle sounds jump up) or the voice stops
        s=mid[a:min(n,a+f(.5))]; l=lo[a:min(n,a+f(.5))]; c=f(.09)
        if len(s)<c+6: return None
        base=np.median(s[f(.04):f(.13)]); lref=np.median(l[f(.05):f(.13)]); g=[i for i in range(c,len(s)-3) if (s[i:i+3]>base+7).all() or (l[i:i+3]<lref-6).all()]; e=(a+(g[0] if g else len(s)))*H/SR
        return max(e-.02,t+.07),.055,'hum %.2f'%e
    return None
def quiet_end(x):
    n=len(x)//H; L=10*np.log10(np.mean(x[:n*H].reshape(n,H).astype(float)**2,axis=1)+1e-12); k=np.nonzero(L>L.max()-42)[0][-1]; return min(len(x),int((k+1)*H+.05*SR))
def clean(x,t,last):
    x=x[:quiet_end(x)]; r=end_of(x,t,last)
    if not r: return x,None
    e,fade,why=r; b=int(e*SR); f=int(fade*SR)
    if b+f>=len(x): return x,why+' end'
    y=x[:b+f].copy(); y[b:]*=np.cos(np.linspace(0,np.pi/2,f))**2; return y,why
if __name__=='__main__':
    import sys,json,soundfile as sf
    sys.path.insert(0,'.')
