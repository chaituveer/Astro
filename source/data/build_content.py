"""Turn the text files in this folder into content.json (for the app), voice jobs for each accent, and a list of pictures to draw."""
import re,json,hashlib,os,sys,glob
D='/home/claude/v2/data/'; sl=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
names={sl(l.strip()):l.strip() for l in open(D+'../pics/names.txt') if l.strip()}
drawn=set(f[:-5] for f in os.listdir(D+'../pics/out'))
lex=json.load(open(D+'lexicon.json')); err=[]
raw=[l.strip().split(';') for l in open(D+'lexicon.txt') if ';' in l and not l.startswith('#')]
ASSET={}                       # word -> picture
for r in raw: ASSET[r[0]]=sl(r[1].replace('+','')) if not r[1].startswith('+') else sl(r[1])
need=set(); CUSTOM={'big-bubble','zigzags','sunset','bun','rug','silky'}
def pic(n,where=''):
    n=n.strip()
    if '=' in n: n=n.split('=')[1]
    if ':' in n: n=n.split(':')[-1]
    if n in CUSTOM: return n
    a=ASSET.get(n) or (sl(n) if sl(n) in names or sl(n) in drawn else None)
    if a is None: err.append(('no picture',n,where)); return 'star'
    need.add(a); return a
def var(t,acc): return re.sub(r'\{([^|{}]*)\|([^{}]*)\}',lambda m:m.group(1 if acc=='uk' else 2),t)
J={'us':{},'uk':{}}            # voice jobs
def lid(s): return hashlib.md5(s.encode()).hexdigest()[:7]
def say(text,pack,speed=.85,style='n',ph=None,keep=''):
    """register a line to record; returns its id (the same id in both accents)"""
    i=lid(style+'|'+str(speed)+'|'+text+'|'+(json.dumps(ph) if ph else ''))
    for acc in('us','uk'):
        j=J[acc].setdefault(i,{'id':i,'text':var(text,acc),'speed':speed,'style':style,'pack':pack,**({'ph':ph[acc]} if ph else {}),**({'keep':keep} if keep else {})})
        if j['pack']!=pack: j['pack']=min(j['pack'],pack,key=lambda p:(p!='core',p!='words',p))
    return i
def T(t): return var(t,'us') if var(t,'us')==var(t,'uk') else [var(t,'uk'),var(t,'us')]
def sp(l): return re.split(r'\|(?![^{}]*\})',l)
def rd(f): return [l.rstrip('\n') for l in open(D+f) if l.strip() and not l.startswith('#')]
C={}
# ── words ──
VERB='clap climb cry dance drive giggle juggle laugh peek ride run scream shake shout ski sleep smile sneeze surf swim think throw walk wink write yawn stop zip'.split()
PLAY='bowling chess cricket hockey karate tennis fishing golf yoga math'.split()
words=[]
for r,l in zip(raw,lex):
    w,asset,art,grp=r[:4]
    k={'a':'a','s':'s','t':'t'}.get(art)
    if not k: k='v' if w in VERB else 'x' if w in PLAY else 'g' if w in('grandma','grandpa') else 'y' if w=='yummy' else 'f' if grp=='fe' else 'u' if grp=='nu' else 'c' if grp=='co' else 'i'
    us,uk=l['us'],l['uk']; t='{%s|%s}'%(uk['w'],us['w']) if uk['w']!=us['w'] else us['w']
    if grp=='pe' and k=='g': t=t[0].upper()+t[1:]
    e={'w':T(t),'p':pic(w),'k':k,'g':grp,'a':say(t,'words',.8,'w')}
    pl=[{a:''.join({'start':'s','mid':'m','end':'e'}[z] for z in b) for a,b in x['pl'].items()} for x in(uk,us)]
    e['t']=pl[0] if pl[0]==pl[1] else pl
    if uk['art']!=us['art']: e['k']=[{'a':'a','s':'s','t':'t'}.get(uk['art'],k),{'a':'a','s':'s','t':'t'}.get(us['art'],k)]
    vow=[var(t,a)[0].lower() in 'aeiou' and not var(t,a).lower().startswith(('uni','one','eu','use')) for a in('uk','us')]
    if any(vow): e['v']=1 if all(vow) else [int(x) for x in vow]
    words.append(e)
WI={r[0]:i for i,r in enumerate(raw)}
C['words']=words
# ── carriers ──
CAR={'a':['I see a','I have a','I want a','I found a','I can draw a','Here is a','Can I have a','My silly','A big','A little','Look at the','Where is the','Give me the'],
 's':['I see some','I have some','I want some','I found some','Can I have some','Look at the','Give me the','A lot of','My silly','I like'],
 't':['I see the','Look at the','I can draw the','Where is the','I like the'],
 'v':['I can','Let us','Watch me','I like to','Can you'],'x':['I like','I love','It is time for','Can we do'],'g':['I see','I love','Where is','Look at'],
 'f':['I feel','I am so','Are you'],'y':['It is so','This is'],'u':['I can count to','Here is number','Look, it is number'],'c':['I like','I can see','My hat is','My shoe is'],'i':['I can say','Can you say']}
C['car']={}
for k,L in CAR.items():
    C['car'][k]=[]
    for c in L:
        e=[c,say(c+'~','core',.85,'n',keep='pie')]
        if c.endswith(' a'): e+=[c+'n',say(c+'n~','core',.85,'n',keep='apple')]
        elif c.endswith(' the'): e+=[c,say(c+' ~','core',.85,'n',keep='apple')]
        C['car'][k].append(e)
# ── friends (the 25 sounds) ──
FR=[]
for l in rd('friends.txt'):
    i,lab,name,nick,age,tip,syl=sp(l)
    FR.append({'id':i,'g':lab,'n':name,'nick':nick,'age':int(age),'tip':T(tip),'ta':say(tip,'core'),'hi':say("Hello! I am %s. I love the %s!"%(name,nick),'core'),'na':say(name,'core',.8,'w'),'snd':'snd-'+i,
      'syl':[[s.strip(),say(s.strip(),'core',.75,'w')] for s in syl.split(',')]})
C['friends']=FR
# ── sentences ──
def pics(p,where):
    out=[];s=p.strip()
    for w in sorted(ASSET,key=len,reverse=True):
        m=re.search(r'(^| )'+re.escape(w)+r'(?= |$)',s)
        if m: out.append((p.find(w),pic(w))); s=s[:m.start()]+' '+s[m.end():]
    for w in s.split(): 
        if sl(w) in names or sl(w) in drawn: out.append((p.find(w),pic(w)))
        else: err.append(('tag',w,where))
    return [x[1] for x in sorted(out)]
C['sent']={}; cur=None
fix=lambda t:re.sub(r'\bmum\b','{mum|mom}',re.sub(r'\bMum\b','{Mum|Mom}',t))
for l in rd('sentences.txt'):
    if l[0]=='@': cur=l[1:]; C['sent'][cur]=[]; continue
    t,p=sp(l); h=t.startswith('*'); t=fix(t.lstrip('*'))
    C['sent'][cur].append({'t':T(t),'a':say(t,'s-'+cur),'p':pics(p,t),**({'h':1} if h else {})})
# ── silly machine ──
C['reels']={}
for l in rd('reels.txt'):
    s,a,b,c=l.split('|'); f=lambda x,e:(lambda t,p:[T(fix(t)),say(fix(t)+e,'s-'+s,.85),pic(p)])(*x.split('>'))
    C['reels'][s]=[[f(x,',') for x in a.split(';')],[[x,say(x+',','s-'+s,.85)] for x in b.split(';')],[f(x,'.') for x in c.split(';')]]
# ── words said wrongly, for "right or silly?" ──
SW={'p':('p','t','pig pan peach panda penguin potato puppy pencil'),'b':('b','d','bee bear bus book banana baby bag boat'),'m':('m','b','moon monkey milk mouse mango map mushroom money'),
 't':('t','k','tiger tent turtle teddy tomato tea taxi ten'),'d':('d','ɡ','dog duck door dinosaur doctor dish dolphin donkey'),'n':('n','d','nose nut nest net nine needle noodles night'),
 'k':('k','t','cat cup car key cake cow kite king'),'g':('ɡ','d','goat gift girl ghost guitar game goose garden'),'ng':('ŋ','n','ring king wing strong wedding fishing bowling singer'),
 'f':('f','p','fish fox fan foot four five feather fairy'),'v':('v','b','van vest violin volcano vase glove five vampire'),'th':('θ','f','thumb three bath tooth mouth think panther thunder'),
 's':('s','θ','sun soap seal seven bus house sandwich soup'),'z':('z','d','zebra zoo zip puzzle zero lizard wizard scissors'),'sh':('ʃ','s','ship shoe sheep shell shark shop fish mushroom'),
 'ch':('ʧ','ʃ','chicken chair cheese chocolate cherries peach watch chess'),'j':('ʤ','d','jeep jar juice jellyfish jet giraffe jeans juggle'),'l':('l','w','lion leaf lemon lamp leg balloon yellow lollipop'),
 'r':('ɹ','w','rabbit rocket ring robot rainbow red carrot parrot'),'w':('w','v','watch window water web wolf whale wizard witch'),'y':('j','l','yellow yo-yo yes yawn yoga yummy you unicorn'),
 'h':('h','','hat house horse hippo hand honey heart hot'),'sbl':('s','','snake star snail spider snow smile sleep skate'),'lbl':('l','w','black blue flag plane clock glove fly cloud'),'rbl':('ɹ','w','green frog tree train crab bread drum grapes')}
C['wrong']={}
for s,(a,b,L) in SW.items():
    C['wrong'][s]=[]
    for w in L.split():
        l=lex[WI[w]]; ph={}
        for acc in('us','uk'):
            x=l[acc]['ph']
            if s=='sbl': y=re.sub(r'^s','',x)
            elif s in('p','b','m','t','d','n','h','lbl','rbl','w','y') : y=x.replace(a,b,1) if s!='y' else x.replace(a,b)
            elif s=='z': y=x.replace('z','d')
            else: y=x.replace(a,b)
            if y==x: err.append(('wrong same',s,w,x))
            ph[acc]=y+'.'
        C['wrong'][s].append([WI[w],say('silly '+w,'s-'+s,.8,'w',ph)])
# ── letters ──
C['letters']=[]; extra={}
for l in rd('letters.txt'):
    g,grp,ws,*ss=l.split(';'); W=[]
    for w in ws.split(','):
        if '=' in w: p,t=w.split('=') if w.split('=')[0] in ASSET else (w.split('=')[1],w.split('=')[0]); W.append([t,say(t,'words',.8,'w'),pic(p)])
        else: W.append(WI[w] if w in WI else err.append(('letter word',g,w)))
    C['letters'].append({'g':g.rstrip('2'),'id':g,'grp':grp,'w':W,'snd':'ltr-'+g,'s':[(lambda t,p:{'t':T(t),'a':say(t,'letters'),'p':pics(p,t)})(*sp(x)) for x in ss]})
# ── slow talking, voice places, jokes, riddles, picture talk ──
C['turtle']=[];sec=-1
for l in open(D+'turtle.txt'):
    l=l.strip()
    if l.startswith('#'): sec+=1; C['turtle'].append([]); continue
    if l: t,p=sp(l); C['turtle'][sec].append({'t':T(t),'a':say(t,'talk',.62),'p':pics(p,t) if p else []})
BG=set('farm field forest jungle beach sea ocean river snow space moon room bedroom kitchen town garden school shop castle hall stage desert cave hill sky road zoo ship'.split())
def scene(s,where):
    head,items=s.split(':',1); h=head.split(); bg=h[0]; fl=[x[1:] for x in h[1:]]
    if bg not in BG: err.append(('background',bg,where))
    for f in fl:
        if f not in('night','dark','rain','fog','wind','snow','wave','stars'): err.append(('flag',f,where))
    out=[]
    for x in items.split():
        m=re.match(r'^(.+?)(?:@(-?[\d.]+)(?:,(-?[\d.]+))?)?(?:\*([\d.]+))?$',x)
        n,X,Y,S=m.groups(); out.append([pic(n,where),float(X or 50),float(Y or 0),float(S or 1)])
    return {'bg':bg,**({'fl':fl} if fl else {}),'it':[[a,*(int(v) if v==int(v) else v for v in r)] for a,*r in out]}
C['volcano']=[]
for l in rd('volcano.txt'):
    z,pl,t,sc=l.split(';'); C['volcano'].append({'z':z,'pl':pl,'pa':say('You are '+pl+'.','talk'),**({'t':T(t),'a':say(t,'talk')} if t else {}),'sc':scene(sc,pl)})
C['jokes']=[(lambda a,b,p:{'a':[a,say(a+'.','talk')],'b':[b,say(b,'talk')],'p':pic(p)})(*sp(l)) for l in rd('jokes.txt')]
C['riddles']=[(lambda t,*o:{'t':T(t),'a':say(t,'talk'),'o':[WI[x] for x in o]})(*sp(l)) for l in rd('riddles.txt')]
C['talk']=[]
for l in open(D+'talk.txt'):
    l=l.strip()
    if l.startswith('#'): C['talk'].append({'n':l[1:].strip(),'q':[]})
    elif l.startswith('~'): C['talk'][-1]['sc']=scene(l[1:].strip(),l)
    elif l.startswith('?'):
        q,p,a=sp(l[1:].strip()); p=pic(p)
        if p not in [x[0] for x in C['talk'][-1]['sc']['it']]: err.append(('talk answer not in scene',q,p))
        C['talk'][-1]['q'].append({'q':q,'qa':say(q,'talk'),'p':p,'t':a,'a':say(a,'talk')})
# ── what Astro says ──
C['ui']={}
for l in rd('ui.txt'): k,t=sp(l); C['ui'][k]=[T(t),say(t,'core',.9)]
# ── stories ──
VT={'n':'n'}; OLDW={'an','ng','y','v','rbl'}
C['stories']=[]
for f in sorted(glob.glob(D+'stories/*.txt'),key=lambda f:('speech' not in f,f)):
    S=None
    for l in open(f):
        l=l.rstrip('\n')
        if not l.strip(): continue
        c,b=l[0],l[1:].strip()
        if c=='#':
            i,title,kk,cover=[x.strip() for x in b.split('|')]; kind,key=kk.split(':')
            S={'id':('s_' if kind=='say' else 'p_')+i,'t':title,'ta':None,'kind':kind,'key':key,'pg':[],'q':[]}; pk='st-'+S['id']; S['ta']=say(title+'.','core',.85); S['cv']=pic(cover,title); C['stories'].append(S)
        elif c=='~': S['pg'].append({'sc':scene(b,title)})
        elif c=='>':
            P=S['pg'][-1]; P['r']=[T(b),say(b,pk,.8)]
        elif c=='?':
            q,*o=[x.strip() for x in sp(b)]; S['q'].append([q,say(q,pk,.85),[pic(x,q) for x in o]])
            if len(o)!=3 or len(set(pic(x) for x in o))!=3: err.append(('question options',title,q))
        else:
            P=S['pg'][-1]; t=l.strip()
            segs=[]; pos=0
            for m in re.finditer(r'\[([a-z]):"(.*?)" ?\]',t):
                if t[pos:m.start()].strip(): segs.append(['n',t[pos:m.start()].strip()])
                v=m.group(1); v='q' if v=='o' and i in OLDW else v
                if v not in 'mskbowq': err.append(('voice',v,title))
                segs.append([v,m.group(2).strip()]); pos=m.end()
            if t[pos:].strip(): segs.append(['n',t[pos:].strip()])
            if '[' in ''.join(s[1] for s in segs) or ']' in ''.join(s[1] for s in segs): err.append(('bracket',title,t[:60]))
            shown=re.sub(r'\[[a-z]:"(.*?)" ?\]',r'“\1”',t)
            if 't' in P: err.append(('two texts on a page',title,t[:50]))
            P['t']=T(shown); key='pg|'+t; P['a']=lid(key)
            for acc in('us','uk'): J[acc][P['a']]={'id':P['a'],'segs':[[v,var(s,acc)] for v,s in segs],'text':var(shown,acc),'speed':.85,'style':'pg','pack':pk}
    pass
for S in C['stories']:
    for n,p in enumerate(S['pg']):
        if 't' not in p: err.append(('page without text',S['t'],n))
# isolated sounds come from make_sounds.py
json.dump(C,open(D+'content.json','w'),ensure_ascii=False,separators=(',',':'))
for acc in J: json.dump(list(J[acc].values()),open(D+'../voice/jobs-%s.json'%acc,'w'),ensure_ascii=False,indent=0)
miss=sorted(a for a in need if a not in drawn); open(D+'../pics/want2.txt','w').write('\n'.join(names.get(a,a) for a in miss))
json.dump(sorted(need),open(D+'pics-used.json','w'))
if __name__=='__main__':
    print('problems:',len(err)); [print('  ',e) for e in err[:60]]
    print('to draw:',len(miss),miss)
    import collections
    pk=collections.Counter(j['pack'].split('-')[0] for j in J['us'].values()); print('lines',len(J['us']),dict(pk))
    print('words of speech',sum(len(j['text'].split()) for j in J['us'].values()),'content.json',os.path.getsize(D+'content.json')//1024,'KB; stories',len(C['stories']),'pages',sum(len(s['pg']) for s in C['stories']))
