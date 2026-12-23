"""A tireless child: plays today's adventure to the end by tapping whatever there is to tap."""
import sys,json,random,time
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store,SIZES
JS=r"""()=>{
 const q=s=>[...document.querySelectorAll(s)].filter(e=>!e.disabled&&e.offsetParent!==null), c=(e)=>{e.click();return true}, r=a=>a[Math.floor(Math.random()*a.length)];
 const by=n=>q('button').find(b=>(b.getAttribute('aria-label')||'').startsWith(n));
 if(document.querySelector('.home')) return 'HOME';
 let e;
 if(e=q('.nextgame')[0]){const t=e.querySelector('b').textContent;c(e);return 'game '+t}
 if(e=q('.askcard .bigcard')[0]) {c(e);return 'checkin'}
 if(e=q('.giftbtn')[0]) {c(e);return 'gift'}
 if(document.querySelector('.present')&&(e=q('.present .pill')[0])) {c(e);return 'sticker'}
 if(document.querySelector('.album')){const st=q('.tray .stick')[0];if(st){const b=st.getBoundingClientRect(),o={bubbles:true,clientX:b.left+9,clientY:b.top+9,isPrimary:true};st.dispatchEvent(new PointerEvent('pointerdown',o));window.dispatchEvent(new PointerEvent('pointerup',o));return 'place'} if(e=by('Go on')){c(e);return 'album'}}
 if(document.querySelector('.grow,.bye')&&(e=q('.screen .pill')[0])) {c(e);return 'pill'}
 if(e=q('.ear.hand')[0]) {c(e);return 'say'}
 if(e=by('Spin')) {if(!document.querySelector('.reel.spin')){c(e);return 'spin'}}
 if(e=q('.die')[0]) {if(!document.querySelector('.rolling')){c(e);return 'roll'}}
 if(e=q('.bubble:not(.sel)')[0]) {if(!document.querySelector('.bubble.sel')){c(e);return 'bubble'}}
 const d=document.querySelector('.dark'); if(d&&!document.querySelector('.hid.cur:not(.lit)')){const h=[...document.querySelectorAll('.hid:not(.lit):not(.top)')][0]; if(h){const b=h.getBoundingClientRect();d.dispatchEvent(new PointerEvent('pointerdown',{clientX:b.left+b.width/2,clientY:b.top+b.height/2,bubbles:true,pointerId:1}));return 'torch'}}
 const f=q('.flip:not(.up)'); if(f.length&&document.querySelectorAll('.flip.up:not(.won)').length<2){c(r(f));return 'flip'}
 if((e=q('.whichgame .duo .bigcard:not(.no)')).length) {c(r(e));return 'which'}
 if((e=q('.sillygame .face, .sortgame .face')).length) {c(r(e));return 'judge'}
 if(e=q('.meet .foot .pill')[0]) {c(e);return 'turn'}
 return ''
}"""
import os
SHOT=os.environ.get('SHOT')
def play(size,sid,lv,mic='no',xp=0,acc='us'):
    w,h=SIZES[size]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport={'width':w,'height':h}); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)[:300]))
        g.add_init_script(f"if(!localStorage.getItem('astro-3'))localStorage.setItem('astro-3',{json.dumps(json.dumps(store(sid=sid,acc=acc,sfx=False,lock=True,fr={sid:dict(xp=xp,lv=lv,up=0,seen={})})))})"); g.goto('http://127.0.0.1:8123/'); g.wait_for_timeout(500); g.locator('.play').click(force=True)
        t=time.time(); done=set(); seen=[]; last=time.time(); n=0; prev=''
        while time.time()-t<240:
            a=''
            if SHOT:
                for q in('.screen.grow','.present','.album','.askcard','.bye','.pathway'):
                    if q not in done and g.query_selector(q): done.add(q); g.wait_for_timeout(1900 if q in('.screen.grow','.bye') else 900); g.screenshot(path=f'shots/{size}-end{q}.png')
                if '.present' in done and '.present2' not in done and g.query_selector('.present .pill'): done.add('.present2'); g.wait_for_timeout(700); g.screenshot(path=f'shots/{size}-end.present2.png')
            a=g.evaluate(JS); 
            if a=='HOME': break
            if a:
                last=time.time()
                if a.startswith('game') or a in('gift','checkin','sticker','place','album'): seen.append(a.replace('game ',''))
            elif time.time()-last>14: g.screenshot(path=f'shots/stuck-{sid}{lv}.png'); seen.append('STUCK'); break
            g.wait_for_timeout(130)
        s=json.loads(g.evaluate("localStorage.getItem('astro-3')")); f=s['fr'][sid]
        print(f'{size} {sid} level {lv}: {time.time()-t:.0f}s',seen,'| log',s['log'],'| xp',f['xp'],'lv',f['lv'],'up',f['up'],'seen',len(f['seen']),'| stickers',len(s['stk']),'last',s['last'],errs[:3],flush=True); b.close()
if __name__=='__main__':
    for a in sys.argv[1:]: z=a.split(':'); play(z[0],z[1],int(z[2]),xp=int(z[3]) if len(z)>3 else 0)
