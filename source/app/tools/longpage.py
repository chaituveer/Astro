"""the longest story pages on every screen size: does all of the text fit?"""
import json,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store,SIZES
S=json.load(open('/home/claude/v2/data/content.json'))['stories']; L=[]
for s in S:
    for k,p in enumerate(s['pg']):
        t=p['t'] if isinstance(p['t'],str) else p['t'][1]; r=p.get('r'); L.append((len(t)+(len(r[0] if isinstance(r[0],str) else r[0][1])*1.4+40 if r else 0),s['id'],k))
L.sort(reverse=True); print(L[:6]); top={}
for n,i,k in L: top.setdefault(i,(k,n))
pick=sorted(((n,i,k) for i,(k,n) in top.items()),reverse=True)[:3]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for z,(w,h) in list(SIZES.items())+[('ipad',(1024,768)),('wide',(932,430)),('tiny',(320,568))]:
        g=b.new_page(viewport={'width':w,'height':h}); g.add_init_script(f"localStorage.setItem('astro-3',{json.dumps(json.dumps(store()))})"); out=[]
        for n,i,k in pick:
            g.goto('http://127.0.0.1:8123/#story='+i+','+str(k)); g.reload(); g.wait_for_timeout(700)
            out.append(g.evaluate("()=>{const e=document.querySelector('.pagetext');if(!e)return 'no page';const n=document.querySelector('.pagenav').getBoundingClientRect(),r=e.getBoundingClientRect(),a=document.querySelector('.pageart').getBoundingClientRect();return [Math.round(r.top),Math.round(n.top-r.bottom),Math.round(parseFloat(getComputedStyle(e).fontSize)),Math.round(a.height)].join('/')}"))
        g.screenshot(path=f'shots/long-{z}.png'); print(z,w,h,out,'top / space under the text / font px / picture height'); g.close()
    b.close()
