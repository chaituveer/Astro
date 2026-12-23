"""Find every pair of picture words that differ by exactly one sound, for each accent and target sound."""
import json,re,sys
sys.path.insert(0,'/home/claude/v2/data')
from phon import segs,TARGETS
L=json.load(open('/home/claude/v2/data/lexicon.json')); CON=set('pbtdkɡmnŋfvθðszʃʒʧʤlɹwjh')
KEEP={'thought','video','movie','bank','track','gear','dish','math','maths','leaf','give','fog','barrel','badge','chain','film'}
FIX={'boy','girl','man','woman','child'}
def one(a,b):
    """position where two sound lists differ by one consonant (swap, or one extra), else None"""
    if len(a)==len(b):
        d=[i for i in range(len(a)) if a[i]!=b[i]]
        return (a[d[0]],b[d[0]]) if len(d)==1 and a[d[0]] in CON and b[d[0]] in CON else None
    if abs(len(a)-len(b))!=1: return None
    x,y=(a,b) if len(a)>len(b) else (b,a)
    for i in range(len(x)):
        if x[:i]+x[i+1:]==y and x[i] in CON: return (x[i],'') if x is a else ('',x[i])
    return None
out={}
for acc in('us','uk'):
    W=[(i,l[acc]['w'],segs(l[acc]['ph'].replace('ɾ','t').replace('T','t')),l[acc]['pl']) for i,l in enumerate(L)]
    W=[w for w in W if w[1] not in KEEP and ' ' not in w[1]]
    res={}
    for x in range(len(W)):
        for y in range(x+1,len(W)):
            r=one(W[x][2],W[y][2])
            if not r or W[x][2]==W[y][2]: continue
            for t,s in list(TARGETS.items())+[('sbl','s'),('lbl','l'),('rbl','ɹ')]:
                for a,b,(p,q) in((W[x],W[y],r),(W[y],W[x],r[::-1])):
                    if t in('sbl','lbl','rbl'):
                        if t in a[3] and t not in b[3] and p==s: res.setdefault(t,[]).append([a[0],b[0]])
                    elif p==s and t in a[3]: res.setdefault(t,[]).append([a[0],b[0]])
    out[acc]=res
    print(acc,{t:len(v) for t,v in res.items()})
    nm={i:l[acc]['w'] for i,l in enumerate(L)}
    if acc=='uk':
        for t in('s','r','l','th','sh','k','v','z','y','ng','sbl','lbl'): print(t,[nm[a]+'/'+nm[b] for a,b in res.get(t,[])][:14])
json.dump(out,open('/home/claude/v2/data/pairs.json','w'),separators=(',',':'))
