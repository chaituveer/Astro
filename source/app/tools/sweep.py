"""every place in the app gets a few seconds of random tapping   sweep.py seconds-each size acc seed [mic]"""
import sys,json,random,time
from playwright.sync_api import sync_playwright
_a=sys.argv[:]; sys.argv=['x']; src=open('/home/claude/v2/app/tools/mictest2.py').read().split("with sync_playwright() as p:\n    for f in")[0]; exec(src); sys.argv=_a
sec,size,acc,seed=float(sys.argv[1]),sys.argv[2],sys.argv[3],int(sys.argv[4]); mic='mic' in sys.argv; random.seed(seed)
SID='p b m t d n k g ng f v th s z sh ch j l r w y h sbl lbl rbl'.split()

DEST=[('game %d'%k,[('.door',1),('.tile',k)]) for k in range(14)]+[('explore %d'%k,[('.door',2),('.tile',k)]) for k in range(8)]+[('story',[('.door',0),('.book',2),('.titlebox .round',1)]),('story2',[('.door',0),('.tabs button',1),('.book',3),('.titlebox .round',1)]),('adventure',[('.play',0),('.nextgame',0)]),('album',[('.door',3)]),('grown',[('.corner button',-1)]),('friends',[('.friendchip',0)])]
def tapper(g,sec,size,mic):
    import re; t=time.time(); acts=[]; W,H=SIZES[size]
    while time.time()-t<sec and not g.E:
        scr=g.evaluate("(document.querySelector('.screen,.grown,.sheetwrap,.board,.gate')||{className:'NOTHING'}).className")
        if scr=='NOTHING': g.wait_for_timeout(60); scr=g.evaluate("(document.querySelector('.screen,.grown,.sheetwrap,.board,.gate')||{className:'NOTHING'}).className")
        if scr=='NOTHING': g.E.append('blank page'); break
        if 'Oops' in (g.evaluate("(document.querySelector('.lead')||{}).textContent||''")): g.E.append('safety screen'); break
        if 'home' in scr.split(): break
        if g.query_selector('.gatecard'):
            m=re.search(r'(\d+)\s*\+\s*(\d+)',g.inner_text('.gatecard')); g.keyboard.type(str(int(m[1])+int(m[2]))); g.wait_for_timeout(300); acts.append('gate'); continue
        r=random.random()
        if mic and r<.3: v=random.choice([.04,.12,.3,.8]); k=random.choice(list(CL)); acts.append(f'say {k} {v}'); g.evaluate(f"void __say('{k}',{v})"); g.wait_for_timeout(random.randint(200,1300)); continue
        if r<.4: g.mouse.move(random.random()*W,random.random()*H*.75); g.mouse.down(); g.mouse.move(random.random()*W,random.random()*H,steps=4); g.wait_for_timeout(random.choice([0,150,700])); g.mouse.up(); acts.append('drag'); continue
        L=g.evaluate("""()=>[...document.querySelectorAll('button,select,summary,input')].map((e,i)=>{e.dataset.mk=i;const r=e.getBoundingClientRect();return [i,(e.getAttribute('aria-label')||e.textContent||e.className||'').toString().slice(0,40),!e.disabled&&r.width>4]}).filter(x=>x[2])""")
        L=[q for q in L if not re.match(r'(Stop|Go home|Close|Back|All the|Tap again|Start again from)',q[1])]
        if L: q=random.choice(L); acts.append(q[1]); g.evaluate(f"document.querySelector('[data-mk=\"{q[0]}\"]')?.click()")
        g.wait_for_timeout(random.choice([20,60,150,350]))
    return acts
with sync_playwright() as p:
    bad=0
    for name,path in DEST:
        sid=random.choice(SID); st=dict(acc=acc,sid=sid,lock=False,quiet=random.random()<.7,score=random.random()<.4,fr={k:dict(xp=random.randint(0,14),lv=random.randint(0,6),up=0,seen={}) for k in SID},stk=[dict(i=i,pg=None if i%2 else i%6,x=30,y=40) for i in range(random.randint(0,20))])
        b,g=page(p,size,**st)
        if not mic: g.evaluate("localStorage.setItem('astro-3',JSON.stringify({...JSON.parse(localStorage.getItem('astro-3')),mic:'no'}))"); g.evaluate("sessionStorage.x=1")
        g.on('console',lambda m:m.type=='error' and g.E.append('console: '+m.text[:500]))
        try:
            for q,k in path: g.locator(q).nth(k).click(force=True,timeout=4000); g.wait_for_timeout(450)
            acts=tapper(g,sec,size,mic)
        except Exception as e: g.E.append('test: '+str(e)[:200]); acts=[]
        if g.E: bad+=1; print('  ',name,sid,'lv',st['fr'][sid]['lv'],'ERROR',g.E[:2],'last',acts[-5:],flush=True); g.screenshot(path=f"shots/bad-{name.replace(' ','')}.png")
        b.close()
    print(size,acc,'mic' if mic else 'no mic','seed',seed,':',len(DEST),'places,',bad,'with errors',flush=True)
