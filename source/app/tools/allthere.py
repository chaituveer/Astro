"""is there a voice clip for every line the app can say, in both accents, and does it decode?"""
import json,struct,glob,os,re,io,subprocess,random
W='/home/claude/v2/app/web/'; C=json.load(open('/home/claude/v2/data/content.json')); snd={f['snd'] for f in C['friends']}|{l['snd'] for l in C['letters']}
ids=set(re.findall(r'"([0-9a-f]{7})"',json.dumps(C)))|snd
for a in('us','uk'):
    H={}; tot=0
    for f in glob.glob(W+f'audio/{a}/*.pack'):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); tot+=len(b)
        for i,e in h.items(): H[i]=(f,4+n+e[0],e[1],len(b)); assert 4+n+e[0]+e[1]<=len(b),(f,i)
    miss=[i for i in ids if i not in H]; small=[i for i,(f,o,l,_) in H.items() if l<500]
    bad=0
    for i in random.Random(1).sample(sorted(H),40):
        f,o,l,_=H[i]; d=open(f,'rb').read()[o:o+l]; r=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','null','-'],input=d,capture_output=True); bad+=bool(r.stderr)
    print(a,'lines the app can say',len(ids),'missing',len(miss),miss[:5],'| clips',len(H),'very short',len(small),'| decode errors',bad,'| %.1f MB'%(tot/1e6))
L=json.load(open(W+'files.json')); gone=[f for f,n,*_ in L if not os.path.exists(W+f) or os.path.getsize(W+f)!=n]; print('files list',len(L),'wrong or missing',gone[:5])
P={p for s in C['stories'] for q in s['pg'] for p in [x[0] for x in q['sc']['it']]}; print('story pictures without a file (drawn by the app itself):',sorted(p for p in P if not os.path.exists(W+f'pics/{p}.webp'))[:20])
