"""trim the ends of all single words of one accent, once   cleanw.py <us|uk> [source folder]"""
import sys,json,os,re,numpy as np,soundfile as sf; sys.path.insert(0,'.')
from endcut import clean; import tts_g as G, collections
acc=sys.argv[1]; O=f'out-{acc}/'; D=sys.argv[2] if len(sys.argv)>2 else O; I=json.load(open(O+'index.json')); B=json.load(open(D+'index.json')); J={j['id']:j for j in json.load(open(f'jobs-{acc}.json'))}; n=0; S=collections.defaultdict(list)
for i,e in I.items():
    if e['style']!='w' or e.get('end') or i not in J or not e.get('v'): continue
    src=D if i in B and B[i]['key']==e['key'] else O; x,sr=sf.read(src+i+'.wav',dtype='float32'); last=G.last(J[i]['text'],acc=='uk',J[i].get('ph')); y,why=clean(x,e['v'][-1][1],last)
    sf.write(O+i+'.wav',y,sr,subtype='PCM_16'); e['dur']=round(len(y)/sr,3); e['end']=1; e.pop('tail',None); n+=1; S[(why or 'vowel').split()[0]].append(len(x)/sr-len(y)/sr)
json.dump(I,open(O+'index.json.t','w'),ensure_ascii=False); os.replace(O+'index.json.t',O+'index.json'); print(acc,n,{k:(len(v),'median cut %.2f s'%np.median(v)) for k,v in S.items()})
