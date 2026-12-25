"""Does the app look the same in older browsers? Opens every screen in one Chrome version, with chance switched off, and saves a picture and the place of everything on it.
versions.py shoot <name> <path to chrome> <size> [places]      versions.py compare <name> <name> <size>"""
import sys,json,re,os,time; sys.path.insert(0,'/home/claude/v2/app/tools')
import reach; from tour import store
OUT='/home/claude/v2/app/shots/ver'; reach.SIZES.update(air=(1440,900),air11=(1366,768),airbar=(1440,776),ipad9=(1080,810))
FIX="""(()=>{let k=0,w=false;Math.random=()=>{if(!w){w=true;queueMicrotask(()=>{k=0;w=false})}k++;return(.42+k*.6180339887)%1}})()"""
STILL="*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
RECT="""()=>{const o=[];for(const e of document.querySelectorAll('.stage *, .grown *, .sheetwrap *')){if(e.ownerSVGElement)continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(r.width<3||r.height<3||c.visibility==='hidden'||c.display==='none'||+c.opacity===0)continue;o.push([(e.tagName.toLowerCase()+'.'+(e.className.baseVal===undefined?e.className:e.className.baseVal)).slice(0,48),Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)])}return o}"""
def slug(s): return re.sub(r'\W+','-',s).strip('-')
def shoot(name,path,size,only):
    from playwright.sync_api import sync_playwright
    d=f'{OUT}/{name}'; os.makedirs(d,exist_ok=True); w,h=reach.SIZES[size]; t0=time.time(); n=0; R={}
    with sync_playwright() as p:
        b=None
        def fresh():
            nonlocal b
            try: b and b.close()
            except Exception: pass
            b=p.chromium.launch(executable_path=path,args=['--no-sandbox','--no-zygote','--disable-gpu','--autoplay-policy=no-user-gesture-required'],timeout=30000); c=b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',locale='en-US'); g=c.new_page(); g.E=[]; g.on('pageerror',lambda e:g.E.append(str(e)[:200])); g.add_init_script(FIX); return g
        g=fresh()
        for nm,(start,steps) in reach.PL.items():
            if only and not any(o in nm for o in only): continue
            for turn in range(2):
                try:
                    st=store(stk=[dict(i=i,pg=None if i<3 else i%6,x=30,y=40) for i in range(9)],log=[dict(d='2026-12-2%d'%k,s='s as in sun',lv='Words',n=40+k,got=30,close=5,again=5,sec=400,full=True) for k in range(5)],fr={'s':dict(xp=5,lv=2,up=0,seen={})},score=start=='score',mic='' if start=='micask' else 'no') if start!='new' else None
                    g.goto('about:blank'); g.goto('http://127.0.0.1:8123/404.txt'); g.evaluate("s=>{localStorage.clear();if(s)localStorage.setItem('astro-3',s)}",json.dumps(st) if st else None); g.goto('http://127.0.0.1:8123/'+(start if start.startswith('#') else '')); g.wait_for_timeout(420); ok=True
                    for s in steps:
                        if s.startswith('wait'): g.wait_for_timeout(int(s.split()[1]))
                        elif s in('play','untilhand'):
                            for _ in range(1 if s=='play' else 12):
                                if s=='untilhand' and g.evaluate("!!document.querySelector('.ear.hand:not([disabled])')"): break
                                g.evaluate(reach.PLAY); g.wait_for_timeout(700 if s=='play' else 450)
                        elif s=='quiz': g.evaluate("(()=>{const a=document.querySelectorAll('.trio .bigcard:not([disabled])');if(a.length){for(const x of a)x.click();return}const b=[...document.querySelectorAll('button')].filter(x=>/Next|Go on|arrow/i.test(x.getAttribute('aria-label')||x.textContent));if(b.length)b[b.length-1].click()})()"); g.wait_for_timeout(350)
                        else: ok=g.evaluate(s) and ok; g.wait_for_timeout(260)
                    g.wait_for_timeout(500); g.add_style_tag(content=STILL); g.wait_for_timeout(120); r=g.evaluate(reach.JS); rc=g.evaluate(RECT); g.screenshot(path=f'{d}/{size}--{slug(nm)}.png'); R[nm]=dict(rect=rc,out=r['out'],exit=r['exit'],err=g.E[:2],ok=bool(ok),oops=bool(g.evaluate("/Oops/.test(document.body.innerText)"))); g.E.clear(); n+=1; break
                except Exception as e:
                    print('  again:',nm,str(e)[:120].replace('\n',' '),flush=True); g=fresh()
        try: b.close()
        except Exception: pass
    f=f'{d}/{size}.json'; old=json.load(open(f)) if only and os.path.exists(f) else {}; old.update(R); json.dump(old,open(f,'w')); print(name,size,n,'screens in %.0fs'%(time.time()-t0),flush=True)
def compare(a,b,size):
    import numpy as np; from PIL import Image,ImageFilter
    A=json.load(open(f'{OUT}/{a}/{size}.json')); B=json.load(open(f'{OUT}/{b}/{size}.json')); w,h=reach.SIZES[size]; L=[]
    for nm in A:
        if nm not in B: continue
        x,y=A[nm],B[nm]
        for q in(y['out'] if nm!='end oops' else []): print('   reach |',nm,q)
        if y['err']: print('   ERROR |',nm,y['err'])
        if y['oops'] and not x['oops']: print('   CRASHED |',nm)
        P,Q=[Image.open(f'{OUT}/{z}/{size}--{slug(nm)}.png').convert('RGB').resize((w//4,h//4),Image.BOX).filter(ImageFilter.GaussianBlur(1)) for z in(a,b)]
        D=np.abs(np.asarray(P,dtype=np.int16)-np.asarray(Q,dtype=np.int16)).max(axis=2); px=float((D>28).mean()*100)
        ma,mb={}, {}
        for M,Z in((ma,x),(mb,y)):
            for c,l,t,ww,hh in Z['rect']: M.setdefault(c,[]).append((l,t,ww,hh))
        mv=[]
        for c in ma:
            if c in mb and len(ma[c])==len(mb[c]):
                for u,v in zip(ma[c],mb[c]):
                    m=max(abs(i-j) for i,j in zip(u,v))
                    if m>max(6,.008*w): mv.append((m,c,u,v))
            elif c not in mb or len(ma[c])!=len(mb[c]): mv.append((0,'number of '+c,len(ma[c]),len(mb.get(c,[]))))
        mv.sort(key=lambda t:-t[0]); L.append((px,nm,mv[:3]))
    L.sort(key=lambda t:-t[0]); bad=[q for q in L if q[0]>1.2 or (q[2] and q[2][0][0]>0)]
    print(f'{a} against {b}, {size}: {len(L)} screens, {len(bad)} look different')
    for px,nm,mv in bad[:40]: print('  %5.1f%% | %s | %s'%(px,nm,'; '.join(f'{c[:34]} {u}->{v}' for m,c,u,v in mv[:2])))
if __name__=='__main__':
    if sys.argv[1]=='shoot': shoot(sys.argv[2],sys.argv[3],sys.argv[4],sys.argv[5].split(',') if len(sys.argv)>5 else None)
    else: compare(*sys.argv[2:5])
