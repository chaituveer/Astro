"""Pack the recordings: one .pack file per group and accent (header with offsets + mp3 clips end to end), plus where.json and files.json.
usage: pack.py [us uk]"""
import json,os,sys,struct,hashlib,glob,collections,re,numpy as np,soundfile as sf,lameenc
V='/home/claude/v2/voice/'; W='/home/claude/v2/app/web/'; SR=24000
C=json.load(open('/home/claude/v2/data/content.json'))
RATE=lambda p:48 if p in('words','core') else 40 if p.startswith('s-') else 40 if p in('letters','talk') else 32
B36='0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n,w):
    s=''
    for _ in range(w): s=B36[n%36]+s; n//=36
    return s
def mp3(x,br):
    e=lameenc.Encoder(); e.silence(); e.set_bit_rate(br); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2)
    d=bytes(e.encode((np.clip(x,-1,1)*32767).astype('<i2').tobytes())+e.flush()); return d
def packs(acc):
    idx=json.load(open(V+f'out-{acc}/index.json')); jobs={j['id']:j for j in json.load(open(V+f'jobs-{acc}.json'))}
    g=collections.defaultdict(list); miss=0
    for i,j in jobs.items():
        if i in idx: g[j['pack']].append((i,V+f'out-{acc}/{i}.wav',idx[i]))
        else: miss+=1
    for f in sorted(glob.glob(V+f'snd-{acc}/*.wav')): g['core'].append((os.path.basename(f)[:-4],f,{}))
    return g,miss
def build(acc,cache):
    g,miss=packs(acc); os.makedirs(W+'audio/'+acc,exist_ok=True); tot=0
    for p,L in sorted(g.items()):
        L.sort(key=lambda x:x[0]); head={}; body=b''
        for i,f,e in L:
            st=os.stat(f); ck=f'{f}|{st.st_mtime_ns}|{RATE(p)}'
            if ck not in cache:
                x,_=sf.read(f,dtype='float32'); cache[ck]=mp3(x,RATE(p))
            d=cache[ck]; h=[len(body),len(d)]
            w=''.join(b36(max(0,round(a*50)),3)+b36(max(0,round(b*50)),3) for a,b in e.get('w') or []); v=''.join(B36[q]+b36(min(1295,max(0,round(s*50))),2) for q,s in (e.get('v') or [])) if not p.startswith('st-') else ''
            if w or v: h.append(w)
            if v: h.append(v)
            head[i]=h; body+=d
        hj=json.dumps(head,separators=(',',':')).encode(); hj+=b' '*((-len(hj))%4)
        out=struct.pack('<I',len(hj))+hj+body; fn=W+f'audio/{acc}/{p}.pack'
        if not os.path.exists(fn) or open(fn,'rb').read()!=out: open(fn,'wb').write(out)
        tot+=len(out)
    keep={p+'.pack' for p in g}
    for f in os.listdir(W+'audio/'+acc):
        if f not in keep: os.remove(W+f'audio/{acc}/{f}')
    print(acc,len(g),'packs, %.1f MB,'%(tot/1e6),miss,'lines not recorded yet',{k:round(sum(len(cache[f"{f}|{os.stat(f).st_mtime_ns}|{RATE(k)}"]) for _,f,_ in L)/1e6,2) for k,L in g.items() if k in('core','words','letters','talk')})
    return g
if __name__=='__main__':
    import pickle; cp=V+'mp3cache.pkl'; cache=pickle.load(open(cp,'rb')) if os.path.exists(cp) else {}
    allp={}
    for acc in(sys.argv[1:] or ['us','uk']):
        if not os.path.exists(V+f'out-{acc}/index.json'): print(acc,'not started'); continue
        for p,L in build(acc,cache).items(): allp.setdefault(p,set()).update(i for i,_,_ in L)
    pickle.dump(cache,open(cp,'wb'))
    jobs={j['id']:j['pack'] for a in('us','uk') for j in json.load(open(V+f'jobs-{a}.json'))}
    by=collections.defaultdict(list)
    for i,p in jobs.items(): by[p].append(i)
    names=sorted(by); snd=sorted({f['snd'] for f in C['friends']}|{l['snd'] for l in C['letters']})
    ver=hashlib.md5()
    files=[]
    for f in sorted(glob.glob(W+'audio/*/*.pack')):
        h=hashlib.md5(open(f,'rb').read()).hexdigest()[:8]; files.append([f[len(W):],os.path.getsize(f),h])
    used=json.load(open('/home/claude/v2/data/pics-used.json'))
    json.dump({'p':names,'ids':[''.join(sorted(by[n])) for n in names],'x':{s:'core' for s in snd},'v':{f[0][6:-5]:f[2] for f in files}},open('/home/claude/v2/app/src/where.json','w'),separators=(',',':'))
    for f in sorted(os.listdir(W+'pics')): files.append(['pics/'+f,os.path.getsize(W+'pics/'+f),''])
    json.dump(files,open(W+'files.json','w'),separators=(',',':')); print(len(files),'media files, %.1f MB in all'%(sum(f[1] for f in files)/1e6))
