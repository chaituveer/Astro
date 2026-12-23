"""a family with the OLD app installed opens it again after the new one is published: do they get the new app, with their record, and does it work offline?"""
import json,os,shutil,subprocess,sys,time
from playwright.sync_api import sync_playwright
D='/tmp/up/Astro'; shutil.rmtree('/tmp/up',ignore_errors=True); os.makedirs('/tmp/up')
def put(src): 
    if os.path.exists(D): shutil.rmtree(D)
    shutil.copytree(src,D,ignore=shutil.ignore_patterns('.git','uk'))
put('/home/claude/astro'); srv=subprocess.Popen([sys.executable,'/home/claude/v2/app/tools/serve.py','8124','/tmp/up'])
time.sleep(1); URL='http://localhost:8124/Astro/'
old=dict(ver=2,lang='en-US',langSet=True,stars=87,lock=True,quiet=True,sound=True,breakMin=15,lastDone='2026-12-22',log=[dict(d='2026-12-%d'%k,t='s',done=30+k,got=20,close=5,again=5,secs=400,full=True) for k in range(17,23)])
try:
    with sync_playwright() as p:
        c=p.chromium.launch_persistent_context('/tmp/up/prof',executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],viewport={'width':1180,'height':820}); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200]))
        g.goto(URL); g.evaluate(f"localStorage.setItem('astro-speech-adventure-v1',{json.dumps(json.dumps(old))})"); g.evaluate("navigator.serviceWorker.register('sw.js')"); g.wait_for_timeout(2500); g.reload(); g.wait_for_timeout(2500); print('old app:',g.title(),'|',g.evaluate("document.body.innerText.slice(0,60).replace(/\\n/g,' ')"),'|',g.evaluate("(async()=>[!!navigator.serviceWorker.controller,(await caches.keys()).join()])()"))
        put('/home/claude/v2/app/web'); print('--- new version published ---')
        for k in range(3):
            g.goto(URL); g.wait_for_timeout(2500); print('open',k+1,':',g.evaluate("(document.querySelector('.screen')||{}).className||'old page'"),g.evaluate("(async()=>[!!navigator.serviceWorker.controller,(await caches.keys()).join()])()"),'record kept:',g.evaluate("(JSON.parse(localStorage.getItem('astro-3')||'{}').log||[]).length"),E)
        c.set_offline(True); g.reload(); g.wait_for_timeout(2000); print('offline:',g.evaluate("(document.querySelector('.screen')||{}).className||'nothing'")); c.close()
finally: srv.terminate()
