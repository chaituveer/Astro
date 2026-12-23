"""A very busy monkey: taps anything on any screen, shouts and whispers at random, and reports every error.   monkey.py seconds size acc seed [mic]"""
import sys,json,random,time
from playwright.sync_api import sync_playwright
_a=sys.argv[:]; sys.argv=['x']; src=open('/home/claude/v2/app/tools/mictest2.py').read().split("with sync_playwright() as p:\n    for f in")[0]; exec(src); sys.argv=_a
sec,size,acc,seed=float(sys.argv[1]),sys.argv[2],sys.argv[3],int(sys.argv[4]); mic='mic' in sys.argv; random.seed(seed)
SID='p b m t d n k g ng f v th s z sh ch j l r w y h sbl lbl rbl'.split()
with sync_playwright() as p:
    b,g=page(p,size,acc=acc,sid=random.choice(SID),lock=False,quiet=random.random()<.7,score=random.random()<.4,fr={k:dict(xp=random.randint(0,14),lv=random.randint(0,6),up=0,seen={}) for k in SID},stk=[dict(i=i,pg=None if i%2 else i%6,x=30,y=40) for i in range(random.randint(0,20))])
    if not mic: g.evaluate("localStorage.setItem('astro-3',JSON.stringify({...JSON.parse(localStorage.getItem('astro-3')),mic:'no'}))")
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and g.E.append('console: '+m.text[:400]))
    acts=[]; seen={}; t=time.time(); n=0; g.on('dialog',lambda d:d.dismiss()); stuck=0
    while time.time()-t<sec:
        if g.E: break
        scr=g.evaluate("(document.querySelector('.screen,.grown,.sheetwrap,.board,.gate')||{className:'NOTHING'}).className").replace('screen ','').split(' popin')[0]; seen[scr]=seen.get(scr,0)+1
        if scr=='NOTHING': g.E.append('blank page'); break
        r=random.random()
        if scr.startswith('sheetwrap') and r<.6:
            import re; m=re.search(r'(\d+)\s*\+\s*(\d+)',g.inner_text('.gatecard')); g.keyboard.type(str(int(m[1])+int(m[2]))); acts.append('gate'); g.wait_for_timeout(200); continue
        if mic and r<.16: v=random.choice([.04,.12,.3,.8]); k=random.choice(list(CL)); acts.append(f'say {k} {v}'); g.evaluate(f"void __say('{k}',{v})"); g.wait_for_timeout(random.randint(100,900)); continue
        W,H=SIZES[size]
        if r<.24:   # press, drag, let go somewhere
            x,y=random.random()*W,random.random()*H; g.mouse.move(x,y); g.mouse.down(); g.mouse.move(random.random()*W,random.random()*H,steps=4); g.wait_for_timeout(random.choice([0,200,900])); g.mouse.up(); acts.append('drag'); continue
        L=g.evaluate("""()=>[...document.querySelectorAll('button,select,summary,input,svg [data-tap],.dark')].map((e,i)=>{e.dataset.mk=i;const r=e.getBoundingClientRect();return [i,(e.getAttribute('aria-label')||e.textContent||e.className||'').toString().slice(0,40),!e.disabled&&r.width>4]}).filter(x=>x[2])""")
        L=[q for q in L if not ('erase' in q[1] or 'Start again from' in q[1])]
        home=[q for q in L if q[1].startswith(('Stop','Go home','Close','Back','All the'))]; rest=[q for q in L if q not in home]
        q=random.choice(home) if home and (random.random()<.05 or not rest) else random.choice(rest) if rest else None
        if q: acts.append(scr[:14]+'>'+q[1]); g.evaluate(f"document.querySelector('[data-mk=\"{q[0]}\"]')?.click()"); n+=1
        g.wait_for_timeout(random.choice([20,60,150,400]))
    print(f'{size} {acc} seed {seed}:',n,'taps',len(seen),'kinds of screen','| ERRORS' if g.E else '| no errors',g.E[:2],'| last:',acts[-8:] if g.E else ''); 
    if '-v' in sys.argv: print(seen)
    b.close()
