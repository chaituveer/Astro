"""Open screens of the app and take pictures. tour.py <size> <name...>"""
import sys,json
from playwright.sync_api import sync_playwright
SIZES={'phone':(390,844),'tablet':(1180,820),'tabletp':(820,1180),'laptop':(1440,900),'small':(360,640),'phonel':(844,390)}
def store(**k):
    s=dict(v=3,acc='us',accSet=True,sid='s',fr={'s':dict(xp=3,lv=1,up=0,seen={})},stars=0,stk=[],log=[],lock=False,quiet=True,sfx=True,score=False,breakMin=20,last='',days=0,games={},read={},mic='no',big=True,fix=1); s.update(k); return s
def run(size,steps,st=None,out='shots',prefix='',mic=False):
    w,h=SIZES[size]
    with sync_playwright() as p:
        args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']+(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] if mic else [])
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=args); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=size!='laptop'); g=c.new_page(); errs=[]
        g.on('pageerror',lambda e:errs.append('PAGE '+str(e)[:400])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
        g.add_init_script("if(!sessionStorage.t){localStorage.clear();"+(f"localStorage.setItem('astro-3',{json.dumps(json.dumps(st))});" if st else "")+"sessionStorage.t=1}")
        g.goto('http://127.0.0.1:8123/'); g.wait_for_timeout(900)
        for s in steps:
            try:
                if s[0]=='shot': g.wait_for_timeout(s[2] if len(s)>2 else 450); g.screenshot(path=f'{out}/{prefix}{size}-{s[1]}.png')
                elif s[0]=='tap': g.get_by_role('button',name=s[1],exact=len(s)>2 and s[2]=='exact').first.click(timeout=4000)
                elif s[0]=='css': g.locator(s[1]).nth(s[2] if len(s)>2 else 0).click(timeout=4000,force=True)
                elif s[0]=='wait': g.wait_for_timeout(s[1])
                elif s[0]=='eval': print(g.evaluate(s[1]))
                elif s[0]=='tab': g.get_by_role('tab',name=s[1]).first.click(timeout=4000)
                elif s[0]=='gate':
                    import re; t=g.locator('.gatecard').inner_text(); a,b_=map(int,re.search(r'(\d+)\s*\+\s*(\d+)',t).groups()); g.keyboard.type(str(a+b_))
                elif s[0]=='type': g.keyboard.type(s[1])
            except Exception as e: errs.append(f'{s}: {str(e)[:160]}')
        print(size,errs[:12] or 'no errors'); b.close()
if __name__=='__main__':
    sz=sys.argv[1]
    if sys.argv[2]=='first': run(sz,[('shot','hello'),('css','.duo .bigcard',1),('shot','hello2',300),('css','.english .pill'),('shot','first',700),('css','.pal',12),('shot','friend',700),('css','.friendcard .pill'),('shot','home',900)],None)
    if sys.argv[2]=='grown':
        from datetime import date,timedelta as D
        log=[dict(d=str(date.today()-D(days=9-k)),s='s as in sun',lv='Words',n=52+k*4,got=30+k*3,close=8,again=6,sec=560,full=True,feel='half' if k%3 else 'easy') for k in range(8)]
        run(sz,[('eval',"(()=>{const f=p=>setTimeout(()=>{},0)})()"),('css','.corner button',-1),('wait',400),('gate',),('wait',500),('shot','gr0'),('css','.sec summary',2),('eval',"document.querySelector('.grown').scrollTo(0,innerHeight*.9)"),('shot','gr1'),('eval',"document.querySelector('.grown').scrollTo(0,innerHeight*1.8)"),('shot','gr2'),('eval',"document.querySelector('.grown').scrollTo(0,99999)"),('shot','gr3'),('eval',"JSON.stringify([document.querySelector('.grown').scrollHeight,document.documentElement.scrollWidth,innerWidth])")],store(log=log,days=8,fr={'s':dict(xp=8,lv=2,up=0,seen={})}))
    if sys.argv[2]=='check': run(sz,[('css','.corner button',-1),('wait',400),('gate',),('wait',500),('tap','Not sure which sound'),('css','.check main button',3),('shot','ck1',700),('eval',"(async()=>{const S=n=>new Promise(r=>setTimeout(r,n));let k=0,w=[];while(k<90&&document.querySelector('.ask1')){const t=document.querySelector('.tell b').textContent,g=document.querySelector('.snd').textContent;w.push(g+':'+t);const no=/^(r|s|k or c|br or tr or .*|th)$/.test(g);document.querySelector('.ask1 .gbtn'+(no?'.no':'.yes')).click();k++;await S(60)}return w.join(' | ')})()"),('shot','ck3',600)],store())
    if sys.argv[2]=='menus': run(sz,[('shot','home'),('tap','Games'),('shot','games'),('tap','Go home'),('tap','Explore'),('shot','explore'),('tap','Go home'),('tap','Stories'),('shot','stories',900),('tap','Go home'),('tap','Stickers'),('shot','album',700)],store(stk=[{'i':i,'pg':(0 if i<6 else None),'x':12+i*14,'y':30+(i%3)*20} for i in range(11)]))
    G=['Feed me','Bubbles','Rocket','River hop','Hide and seek','Eggs','Pairs','Moon race','Train','Web','Silly machine','Which one?','Right or silly?','Is it in there?']
    if sys.argv[2]=='games':
        for k,n in enumerate(G):
            if len(sys.argv)>3 and str(k) not in sys.argv[3].split(','): continue
            H=('css','.ear')
            act={1:[('css','.bubble',2),('wait',500),H,('wait',300),H],4:[('eval',"(()=>{const d=document.querySelector('.dark'),r=d.getBoundingClientRect();const x=r.left+r.width*(innerHeight>innerWidth?.2:.12),y=r.top+r.height*(innerHeight>innerWidth?.2:.3);d.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true,pointerId:1}));return 1})()"),('wait',500),H,('wait',400)],
                 6:[('css','.flip',0),('wait',500),H,('wait',600),('css','.flip',3),('wait',500)],7:[('css','.die'),('wait',1100),H,('wait',600)],10:[('css','.foot .round'),('wait',2000)],11:[('wait',300)],12:[('wait',300)],13:[('wait',300)]}.get(k,[H,('wait',2200),H,('wait',2100)])
            run(sz,[('tap','Games'),('wait',300),('css','.tile',k),('shot',f'g{k}a',700)]+act+[('shot',f'g{k}b',350)],store())
    E=['Letters','Riddles','Knock','Picture talk','Echo Cave','Volume Volcano','Turtle Lagoon','Mouth mirror']
    if sys.argv[2]=='explore':
        for k,n in enumerate(E):
            if len(sys.argv)>3 and str(k) not in sys.argv[3].split(','): continue
            act={0:[('css','.ltile',1),('wait',500),('css','.ear'),('wait',300),('css','.earpair .round',2),('wait',600)],1:[('wait',500)],2:[('wait',2600),('css','.ear'),('wait',2500),('css','.ear'),('wait',1500)],3:[('wait',500)],4:[('wait',300)],5:[('css','.foot .round'),('wait',2200)],6:[('css','.picks .bigcard',1),('wait',700)],7:[('css','.foot .pill'),('wait',500)]}[k]
            run(sz,[('tap','Explore'),('wait',300),('css','.tile',k),('shot',f'e{k}a',900)]+act+[('shot',f'e{k}b',400)],store())
    if sys.argv[2]=='story':
        run(sz,[('tap','Stories'),('wait',500),('css','.book',0),('shot','st0',900),('css','.titlebox .round',1),('shot','st1',1500),('css','.pagenav .round',-1),('shot','st2',1500)]+[('css','.pagenav .round',-1),('wait',500)]*8+[('shot','st3',900),('css','.trio .bigcard',0),('wait',300),('css','.trio .bigcard',1),('wait',300),('css','.trio .bigcard',2),('shot','st4',250)],store())
    if sys.argv[2]=='play':
        run(sz,[('css','.play'),('shot','a0',1200),('css','.nextgame'),('shot','a1',700)],store(fr={'s':dict(xp=0,lv=1,up=0,seen={})}))
        run(sz,[('tap','For grown-ups'),('shot','gate',500)],store())
        run(sz,[('shot','lock',500)],store(lock=True))
    if sys.argv[2]=='quiz':
        run(sz,[('tap','Stories'),('wait',400),('css','.book',0),('wait',500),('css','.titlebox .round',1),('wait',600)]+[('css','.pagenav .round',-1),('wait',250)]*10+[('shot','q1',800),('css','.trio .bigcard',0),('wait',250),('css','.trio .bigcard',1),('wait',250),('css','.trio .bigcard',2),('shot','q2',250),('wait',1200),('css','.trio .bigcard',0),('wait',250),('css','.trio .bigcard',1),('wait',250),('css','.trio .bigcard',2),('wait',1400),('css','.trio .bigcard',0),('wait',250),('css','.trio .bigcard',1),('wait',250),('css','.trio .bigcard',2),('shot','q3',1900)],store())
