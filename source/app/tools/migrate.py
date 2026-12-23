"""someone who used the old app opens the new one: is their record still there?"""
import json
from playwright.sync_api import sync_playwright
import datetime as D
d=lambda k:str(D.date(2026,12,23)-D.timedelta(days=k))
old=dict(ver=2,lang='en-GB',langSet=True,stars=87,lock=True,quiet=True,sound=True,breakMin=15,lastDone=d(1),log=[dict(d=d(k),t='s',done=30+k,got=20,close=5,again=5,secs=400,full=True) for k in range(6,0,-1)])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844}); E=[]; g.on('pageerror',lambda e:E.append(str(e)))
    g.add_init_script("if(!sessionStorage.t){localStorage.clear();localStorage.setItem('astro-speech-adventure-v1',%s);sessionStorage.t=1}"%json.dumps(json.dumps(old)))
    g.goto('http://127.0.0.1:8123/'); g.wait_for_timeout(900); print('first screen:',g.evaluate("document.querySelector('.screen').className"))
    g.locator('.pal').nth(12).click(force=True); g.wait_for_timeout(300); g.locator('.friendcard .pill').click(force=True); g.wait_for_timeout(500)
    s=json.loads(g.evaluate("localStorage.getItem('astro-3')")); print({k:(v if k!='log' else len(v)) for k,v in s.items() if k in('acc','accSet','stars','lock','quiet','breakMin','days','last','log','big')},'stickers',len(s['stk']),'old kept',g.evaluate("!!localStorage.getItem('astro-speech-adventure-v1')"),E)
    b.close()
