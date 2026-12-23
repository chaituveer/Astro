"""first visit online, wait until everything is saved, then pull the plug: does it still open, show pictures and talk?"""
import json,sys,time
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8123/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1180,'height':820}); g=c.new_page(); E=[]; bad=[]
    g.on('pageerror',lambda e:E.append(str(e)[:200])); g.on('requestfailed',lambda r:bad.append(r.url[-60:]))
    g.add_init_script(f"if(!localStorage.getItem('astro-3'))localStorage.setItem('astro-3',{json.dumps(json.dumps(store(fr={'s':dict(xp=3,lv=1,up=0,seen={})})))})")
    g.goto(URL); t=time.time(); n=0
    while time.time()-t<float(sys.argv[2] if len(sys.argv)>2 else 120):
        g.wait_for_timeout(3000); s=g.evaluate("""async()=>{const c=await caches.open('astro-media-1'),k=(await c.keys()).length,a=(await (await fetch('files.json')).json()).filter(([f])=>!f.startsWith('audio/')||f.startsWith('audio/us/')).length;return [k,a,!!navigator.serviceWorker.controller,(await caches.keys()).join()]}""")
        if s[0]>=s[1]: break
    print('saved',s,'in %.0fs'%(time.time()-t)); bad.clear()
    c.set_offline(True); g.reload(); g.wait_for_timeout(1500); print('offline home:',g.evaluate("!!document.querySelector('.home .play')"),'broken pictures:',g.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length"))
    g.get_by_role('button',name='Games').first.click(); g.wait_for_timeout(400); g.locator('.tile').nth(0).click(force=True); g.wait_for_timeout(700)
    try: g.get_by_role('button',name='No microphone').first.click(timeout=800)
    except Exception: pass
    g.evaluate("()=>{window.__n=0;const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){window.__n+=this.buffer?this.buffer.duration:0;return s.apply(this,a)}}"); g.locator('.hearbtn').first.click(force=True); g.wait_for_timeout(1500)
    print('offline game open:',g.evaluate("!!document.querySelector('.saycard')"),'seconds of voice played:',round(g.evaluate('window.__n'),2),'broken pictures:',g.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length"),'failed',bad[:5],E[:3])
    g.screenshot(path='shots/offline.png'); b.close()
