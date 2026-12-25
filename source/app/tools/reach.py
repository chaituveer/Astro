"""Can a real finger reach every button? Opens every screen, in many window sizes, and lists buttons that are cut off by the edge, covered by something else, or missing a way out.
reach.py [size,size,...] [place,place,...]"""
import sys,json,re,time
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store
SIZES={'phone':(390,844),'smallphone':(360,640),'tinyphone':(320,568),'phone-side':(844,390),'small-side':(667,331),'laptop':(1366,650),'laptop-low':(1280,580),'mac':(1440,789),'big':(1920,950),'wide-low':(1500,600),'pane':(1024,768),'narrowpane':(720,820),'square':(900,860),'tablet':(1180,820),'tablet-up':(820,1180),'slim':(500,950)}
JS="""()=>{const W=innerWidth,H=innerHeight,out=[];const scroll=e=>{for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2)return true}return false};
const name=e=>(e.getAttribute('aria-label')||e.textContent||e.className||'').toString().trim().slice(0,38);
const box=document.querySelector('.sheetwrap')||document;for(const e of box.querySelectorAll('button,select,input,summary,a[href],.ear')){const r=e.getBoundingClientRect(),cs=getComputedStyle(e);if(r.width<4||r.height<4||cs.visibility==='hidden'||cs.display==='none'||cs.pointerEvents==='none'||+cs.opacity===0)continue;if(scroll(e))continue;
 const vis=Math.max(0,Math.min(r.right,W)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,H)-Math.max(r.top,0))/(r.width*r.height);if(vis<.88){out.push(['cut off',name(e),Math.round(vis*100)+'% visible']);continue}
 let hit=0,n=0,by='';for(const [fx,fy] of [[.5,.5],[.3,.5],[.7,.5],[.5,.3],[.5,.7]]){const x=r.left+r.width*fx,y=r.top+r.height*fy,t=document.elementFromPoint(x,y);n++;if(t&&(t===e||e.contains(t)))hit++;else if(t)by=(t.closest('button')?name(t.closest('button')):t.className&&t.className.baseVal===undefined?t.className:t.tagName)}
 if(hit<3&&!e.disabled)out.push(['covered',name(e),'by '+String(by).slice(0,40)])}
const txt=[...document.querySelectorAll('.speech,h1,h2,.saycard .word,.lead,.fb,.pagetext p,.saycard b')].filter(e=>{if(scroll(e))return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>4&&r.height>4&&c.visibility!=='hidden'&&+c.opacity>.05&&(r.top<-3||r.left<-3||r.bottom>H+3||r.right>W+3)}).map(e=>['text cut',e.className+': '+e.textContent.trim().slice(0,30),'']);
const exit=[...document.querySelectorAll('button')].some(e=>/^(Stop|Go home|Close|Back|All the|Home|Go on|Tap again|Carry on)/.test(name(e))||/^Home/.test(e.textContent.trim()));
const scr=(document.querySelector('.sheetwrap,.grown,.board,.gate,.screen')||{className:'NOTHING'}).className;
return {out:out.concat(txt),exit,scr,side:document.documentElement.scrollWidth>W+2}}"""
C=lambda q,k=0:("(()=>{const e=document.querySelectorAll('%s');const x=e[%d<0?e.length+%d:%d];if(x)x.click();return !!x})()"%(q,k,k,k))
PL={}
PL['hello']=('new',[]); PL['pick a friend']=('new',[C('.duo .bigcard',1),C('.english .pill')]); PL['friend card']=('new',[C('.duo .bigcard',1),C('.english .pill'),C('.pal',24)])
PL['home']=('',[]); PL['home night']=('night',[]); PL['change english']=('',[C('.langchip')]); PL['friends']=('',[C('.friendchip')]); PL['friend']=('',[C('.friendchip'),C('.pal',22)])
PL['gate']=('',[C('.corner button',-1)]); PL['adventure start']=('',[C('.play')]); PL['adventure first']=('',[C('.play'),C('.nextgame, .pathway .pill, .pathway button',-1)])
for e in('grow','gift','album','ask','bye','won','rest','oops'): PL['end '+e]=('#end='+e,[])
PL['end gift opened']=('#end=gift',[C('.giftbtn',1)]); PL['end grown up']=('#end=grow',['wait 2600'])
for d,n in((0,'stories'),(1,'games'),(2,'explore'),(3,'stickers')): PL[n]=('',[C('.door',d)])
PL['stories letters']=('',[C('.door',0),C('.tabs button',1)]); PL['story title']=('',[C('.door',0),C('.book',2)]); PL['story page']=('#story=s_sh,3',[]); PL['story last']=('#story=s_sh,9',[]); PL['story quiz']=('#story=s_sh,9',[C('.pagenav button',-1),'wait 500']); PL['story quiz answered']=('#story=s_sh,9',[C('.pagenav button',-1),'wait 500',C('.trio .bigcard',0),'wait 900']); PL['story end']=('#story=s_sh,9',[C('.pagenav button',-1)]+['wait 500','quiz']*8)
G=['Feed me','Bubbles','Rocket','River hop','Torch','Eggs','Pairs','Moon race','Train','Web','Silly machine','Which one','Right or silly','Is it in there']
for k,n in enumerate(G): PL['game '+n]=('',[C('.door',1),C('.tile',k),'wait 700']); PL['game '+n+' later']=('',[C('.door',1),C('.tile',k),'wait 700','play','play','play'])
for k,n in enumerate(['Letters','Riddles','Knock','Picture talk','Echo','Volcano','Turtle','Mouth']): PL['explore '+n]=('',[C('.door',2),C('.tile',k),'wait 700']); PL['explore '+n+' later']=('',[C('.door',2),C('.tile',k),'wait 700','play','play'])
PL['letters two']=('',[C('.door',2),C('.tile',0),'wait 300',C('.tabs button',1)]); PL['letters teams']=('',[C('.door',2),C('.tile',0),'wait 300',C('.tabs button',2)]); PL['letter page']=('',[C('.door',2),C('.tile',0),'wait 300',C('.ltile',16),'wait 300']); PL['turtle phrases']=('',[C('.door',2),C('.tile',6),'wait 400',C('.picks .bigcard',1),'wait 500']); PL['turtle stories']=('',[C('.door',2),C('.tile',6),'wait 400',C('.picks .bigcard',3),'wait 500']); PL['turtle story']=('',[C('.door',2),C('.tile',6),'wait 400',C('.picks .bigcard',3),'wait 500',C('.book',1),'wait 500'])
PLAY="""(()=>{const q=s=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.width>4&&!e.disabled});const e=q('.stop.go,.mebtn,.saycard .mic, .saybtn')[0]||q('button[aria-label="I said it"]')[0]||q('.die,button[aria-label^="Spin"]')[0]||q('.bubble,.egg,.flip,.memcard,.trio .bigcard,.spin,.dice,.lever,.faces button,.sillygame .face,.cavemouth')[0];if(e){if(e.click)e.click();else e.dispatchEvent(new MouseEvent('click',{bubbles:true}));return String(e.className.baseVal===undefined?e.className:e.className.baseVal)||e.getAttribute('aria-label')}const b=q('button').filter(x=>!/^(Stop|Go home|Close|Back)/.test(x.getAttribute('aria-label')||x.textContent));if(b.length){b[b.length-1].click();return 'last '+(b[b.length-1].getAttribute('aria-label')||b[b.length-1].textContent).slice(0,20)}return 0})()"""
for k,n in((0,'Feed me'),(1,'Bubbles'),(4,'Torch'),(5,'Eggs'),(7,'Moon race'),(10,'Silly machine')): PL['scored '+n]=('score',[C('.door',1),C('.tile',k),'wait 700']+['untilhand',C('.ear.hand'),'wait 300'])
for q in('play','door'): PL['mic question '+q]=('micask',[C('.play'),'wait 600',C('.nextgame, .pathway .pill, .pathway button',-1),'wait 700'] if q=='play' else [C('.door',2),C('.tile',5),'wait 500'])
PL['scored warm up']=('score',[C('.door',2),C('.tile',7),'wait 500',C('.foot .pill'),'wait 300',C('.ear.hand'),'wait 300'])
MIC='mic' in sys.argv[3:]
if __name__=='__main__':
    want=[s for s in(sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else SIZES)]; only=sys.argv[2].split(',') if len(sys.argv)>2 else None; T={}; n=0; t0=time.time()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']+(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] if MIC else []))
        for z in want:
            w,h=SIZES[z]; c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:160]))
            for name,(start,steps) in PL.items():
                if only and not any(o in name for o in only): continue
                st=store(stk=[dict(i=i,pg=None if i<3 else i%6,x=30,y=40) for i in range(9)],log=[dict(d='2026-12-2%d'%k,s='s as in sun',lv='Words',n=40+k,got=30,close=5,again=5,sec=400,full=True) for k in range(5)],fr={'s':dict(xp=5,lv=2,up=0,seen={})},score=start=='score',mic='' if start=='micask' else 'yes' if MIC else 'no') if start!='new' else None
                g.goto('about:blank'); g.goto('http://127.0.0.1:8123/404.txt'); g.evaluate("s=>{localStorage.clear();if(s)localStorage.setItem('astro-3',s)}",json.dumps(st) if st else None); g.goto('http://127.0.0.1:8123/'+(start if start.startswith('#') else '')); g.wait_for_timeout(330)
                ok=True
                for s in steps:
                    if s.startswith('wait'): g.wait_for_timeout(int(s.split()[1]))
                    elif s=='play': g.evaluate(PLAY); g.wait_for_timeout(700)
                    elif s=='untilhand':
                        for _ in range(14):
                            if g.evaluate("!!document.querySelector('.ear.hand:not([disabled])')"): break
                            if g.evaluate("!!document.querySelector('.dark')"): g.evaluate("(()=>{const d=document.querySelector('.dark'),h=document.querySelector('.hid:not(.lit)');if(!h)return;const r=h.getBoundingClientRect();for(const t of['pointerdown','pointermove','pointerup','click'])d.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerId:1,isPrimary:true}));h.click&&h.click()})()")
                            else: g.evaluate(PLAY)
                            g.wait_for_timeout(450)
                    elif s=='quiz': g.evaluate("(()=>{const a=document.querySelectorAll('.trio .bigcard:not([disabled])');if(a.length){for(const x of a)x.click();return}const b=[...document.querySelectorAll('button')].filter(x=>/Next|Go on|arrow/i.test(x.getAttribute('aria-label')||x.textContent));if(b.length)b[b.length-1].click()})()"); g.wait_for_timeout(350)
                    else: ok=g.evaluate(s) and ok; g.wait_for_timeout(260)
                g.wait_for_timeout(260); r=g.evaluate(JS); n+=1
                if not ok: T.setdefault((name,'test could not get there',''),[]).append(z)
                if r['out'] or E: print('  ..',z,'|',name,'|',r['out'][:4],E[:1],flush=True)
                for kind,who,how in r['out']: T.setdefault((name,kind,who),[]).append(z+(' '+how if kind!='text cut' else ''))
                if not r['exit'] and name not in('home','home night','hello'): T.setdefault((name,'NO WAY OUT',r['scr'][:30]),[]).append(z)
                if r['side']: T.setdefault((name,'page wider than window',''),[]).append(z)
                if E: T.setdefault((name,'ERROR',E[0]),[]).append(z); E.clear()
                if name!='end oops' and g.evaluate("/Oops/.test(document.body.innerText)"): T.setdefault((name,'CRASHED',''),[]).append(z); print('  ..',z,'|',name,'| CRASHED',flush=True)
            c.close()
        b.close()
    print(n,'screens looked at in %.0fs,'%(time.time()-t0),len(T),'kinds of problem')
    for (a,k,w),L in sorted(T.items()): print(f'{a} | {k} | {w} | {len(L)}x: {"; ".join(L[:5])}')
