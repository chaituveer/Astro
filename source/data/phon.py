"""Work out, for every library word and each accent, which target sounds it holds and where (start / middle / end)."""
import sys, re, json
sys.path.insert(0,'/home/claude/v2/voice'); sys.path.insert(0,'/home/claude/v2/dl/mis/mk')
VOW=set('AIOQWYaeiouæɑɒɔəɛɜɪʊʌɐᵊᵻɚɝ')
CON='pbtdkɡmnŋfvθðszʃʒʧʤlɹwjhɾʔT'
TARGETS={ # id: phonemes that count
 'p':'p','b':'b','m':'m','t':'t','d':'d','n':'n','k':'k','g':'ɡ','ng':'ŋ','f':'f','v':'v','th':'θ','s':'s','z':'z','sh':'ʃ','ch':'ʧ','j':'ʤ','l':'l','r':'ɹ','w':'w','y':'j','h':'h'}
def segs(ph):
    ph=re.sub('[ˈˌː]','',ph)
    return [c for c in ph if c in VOW or c in CON or c==' ']
def places(ph):
    """returns {target: set(positions)}; clusters go to sbl/lbl/rbl and are not counted as single sounds at the start"""
    out={}
    def add(t,p): out.setdefault(t,set()).add(p)
    words=''.join(segs(ph)).split(' ')
    # start cluster of the first word
    w=words[0]; k=0
    while k<len(w) and w[k] not in VOW: k+=1
    on=w[:k]
    if len(on)>=2:
        if on[0]=='s' and on[1] in 'ptkmnlwk': add('sbl','start')
        if on[1]=='l' or on[2:3]=='l': add('lbl','start')
        if 'ɹ' in on[1:]: add('rbl','start')
        if on[0]=='s' and 'ɹ' in on: add('sbl','start')
        if on[1]=='j' and on[0] in 'mhpfkbv': # music, huge: keep the first sound
            for t,s in TARGETS.items():
                if on[0]==s: add(t,'start')
        if on=='kw' : add('k','start')
    elif len(on)==1:
        for t,s in TARGETS.items():
            if on==s: add(t,'start')
    # end: last sound of last word (single consonant after a vowel, or n/l + consonant)
    e=words[-1]
    last=e[-1] if e else ''
    if last in CON:
        for t,s in TARGETS.items():
            if last==s: add(t,'end')
    # middle: single consonant between vowels anywhere (or after n/m/l/ŋ/s before a vowel)
    full=''.join(words)
    # rarer sounds: any place inside the word counts as the middle (birTHday, muSHroom)
    for t in('th','v','z','sh','ch','j','g','f'):
        s=TARGETS[t]
        for i in range(max(1,len(on)),len(full)-1):
            if full[i]==s and any(c in VOW for c in full[:i]) and any(c in VOW for c in full[i+1:]): add(t,'mid')
    if w[:2]=='θɹ': add('th','start')
    for i in range(1,len(full)-1):
        c=full[i]
        if c in CON and full[i+1] in VOW and (full[i-1] in VOW or full[i-1] in 'nmlŋɹsk') and i>=len(on):
            for t,s in TARGETS.items():
                if c==s or (t=='t' and c in 'ɾT'): add(t,'mid')
    return {t:sorted(p) for t,p in out.items()}
if __name__=='__main__':
    import tts
    L=[l.strip().split(';') for l in open('/home/claude/v2/data/lexicon.txt') if l.strip() and not l.startswith('#')]
    from collections import defaultdict
    res=[]; cnt={'us':defaultdict(lambda:defaultdict(list)),'uk':defaultdict(lambda:defaultdict(list))}
    bad=[]
    for w,asset,art,grp,*ex in L:
        alt={'us':(w,art),'uk':(w,art)}
        for x in ex:
            k,v=x.split('='); v,_,a=v.partition(':'); alt[k]=(v,a or art)
        ent={'pic':asset,'grp':grp}
        for acc,br in(('us',False),('uk',True)):
            ww,aa=alt[acc]
            ph,tk=tts.g2p(ww,br)
            if '❓' in ph or not ph: bad.append((acc,ww,ph))
            pl=places(ph); ent[acc]={'w':ww,'art':aa,'ph':ph,'pl':pl}
            for t,ps in pl.items():
                for p in ps: cnt[acc][t][p].append(ww)
        res.append(ent)
    json.dump(res,open('/home/claude/v2/data/lexicon.json','w'),ensure_ascii=False,indent=0)
    print('unknown:',bad)
    for t in list(TARGETS)+['sbl','lbl','rbl']:
        c=cnt['us'][t]; u=cnt['uk'][t]
        print(t.ljust(4),'US',{p:len(c[p]) for p in('start','mid','end')},'UK',{p:len(u[p]) for p in('start','mid','end')})
    import sys as _s
    if len(_s.argv)>1:
        for t in _s.argv[1:]: print(t,{p:' '.join(v) for p,v in cnt['us'][t].items()})
