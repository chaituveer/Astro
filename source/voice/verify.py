"""Listen to finished lines and list the ones that are not heard as written.   verify.py <us|uk> <styles n,pg> [limit] [only ids after: newest]"""
import sys,json,os,time,numpy as np,soundfile as sf
sys.path.insert(0,'/home/claude/v2/voice'); import check
acc=sys.argv[1]; st=sys.argv[2].split(','); lim=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
O=f'out-{acc}/'; idx=json.load(open(O+'index.json')); fp=f'heard-{acc}.json'; H=json.load(open(fp)) if os.path.exists(fp) else {}
rec=check.par(); t0=time.time(); L=[(os.path.getmtime(O+i+'.wav'),i) for i,e in idx.items() if e['style'] in st and H.get(i,{}).get('key')!=e['key'] and os.path.exists(O+i+'.wav')]; L.sort(reverse=True); L=L[:lim]; tot=0
def lv(x,n=240): f=x[:len(x)//n*n].reshape(-1,n); return 20*np.log10(np.sqrt(np.mean(f**2,axis=1))+1e-6)
for k,(m,i) in enumerate(L):
    e=idx[i]; x,sr=sf.read(O+i+'.wav',dtype='float32'); tot+=len(x)/sr; txt=e['text']
    if e['style']=='pg' and len(x)/sr>28:   # long pages: listen in two halves, split at the quietest pause
        l=lv(x); a=len(l)//2; w=l[a-250:a+250]; q=np.convolve(w,np.ones(15)/15,'same'); c=(a-250+int(np.argmin(q)))*240; h=check.hear(rec,x[:c])+' '+check.hear(rec,x[c:])
    else: h=check.hear(rec,x)
    s0,s1=check.sounds(h),check.sounds(txt); d=check.dist(s0,s1); H[i]={'key':e['key'],'d':round(d,3) if isinstance(d,float) else d,'n':len(s1),'h':h}
    if k%50==49: json.dump(H,open(fp,'w'),ensure_ascii=False); print(k+1,'of',len(L),'%.0fs'%(time.time()-t0),flush=True)
json.dump(H,open(fp,'w'),ensure_ascii=False)
R=sorted(((H[i]['d']/max(1,H[i]['n']) if H[i]['d']>=1 else H[i]['d'],i) for m,i in L),reverse=True); print(len(L),'lines',round(tot),'s of speech, checked in %.0fs'%(time.time()-t0),'| exact',sum(r==0 for r,_ in R),'| over .15:',sum(r>.15 for r,_ in R))
for r,i in R[:24]: print('%.2f %s | %s | %s'%(r,i,idx[i]['text'][:90],H[i]['h'][:90]))
