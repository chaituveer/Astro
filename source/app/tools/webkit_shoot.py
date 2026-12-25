"""The same pictures as versions.py, taken in a Safari-type engine (WebKitGTK). WK=4.0|4.1 python3.12 webkit_shoot.py <name> <size> [places]; needs /tmp/plan.json from plan.py"""
import sys,json,os,time; sys.path.insert(0,'/opt/wk'); import wk
from wk import Page, W, GLib
P=json.load(open('/tmp/plan.json')); name,size=sys.argv[1:3]; only=sys.argv[3].split(',') if len(sys.argv)>3 else None; w,h=P['SIZES'][size]; d='/home/claude/v2/app/shots/ver/'+name; os.makedirs(d,exist_ok=True); R={}; t0=time.time(); n=0
QUIZ="(()=>{const a=document.querySelectorAll('.trio .bigcard:not([disabled])');if(a.length){for(const x of a)x.click();return 1}const b=[...document.querySelectorAll('button')].filter(x=>/Next|Go on|arrow/i.test(x.getAttribute('aria-label')||x.textContent));if(b.length)b[b.length-1].click();return 1})()"
def fresh():
    p=Page(w,h); m=p.v.get_user_content_manager(); m.add_script(W.UserScript.new("window.__e=[];addEventListener('error',e=>__e.push(String(e.message).slice(0,200)));addEventListener('unhandledrejection',e=>__e.push('promise: '+String(e.reason&&e.reason.message||e.reason).slice(0,200)));"+P['FIX'],W.UserContentInjectedFrames.TOP_FRAME,W.UserScriptInjectionTime.START,None,None)); return p
print('engine',wk.ver,flush=True); p=fresh()
for nm,start,steps,st,slug in P['plan']:
    if only and not any(o in nm for o in only): continue
    p.url('about:blank'); p.url('http://127.0.0.1:8123/404.txt'); p.js('localStorage.clear();'+('localStorage.setItem("astro-3",%s);'%json.dumps(json.dumps(st)) if st else '')+'1'); p.url('http://127.0.0.1:8123/'+(start if start.startswith('#') else '')); p.spin(450); ok=True
    for s in steps:
        if s.startswith('wait'): p.spin(int(s.split()[1]))
        elif s in('play','untilhand'):
            for _ in range(1 if s=='play' else 12):
                if s=='untilhand' and p.js("String(!!document.querySelector('.ear.hand:not([disabled])'))")=='true': break
                p.js('String('+P['PLAY']+')'); p.spin(700 if s=='play' else 450)
        elif s=='quiz': p.js('String('+QUIZ+')'); p.spin(350)
        else: ok=p.js('String('+s+')')=='true' and ok; p.spin(260)
    p.spin(500); p.js("(()=>{const s=document.createElement('style');s.textContent=%s;document.head.append(s);return 1})()"%json.dumps(P['STILL'])); p.spin(150)
    try: r=json.loads(p.js('JSON.stringify(('+P['JS']+')())')); rc=json.loads(p.js('JSON.stringify(('+P['RECT']+')())')); err=json.loads(p.js('JSON.stringify(window.__e||[])')); oops=p.js("String(/Oops/.test(document.body.innerText))")=='true'
    except Exception as e: print('  no answer:',nm,str(e)[:100],flush=True); p=fresh(); continue
    p.shot(f'{d}/{size}--{slug}.png'); R[nm]=dict(rect=rc,out=r['out'],exit=r['exit'],err=err[:3],ok=ok,oops=oops); n+=1
f=f'{d}/{size}.json'; old=json.load(open(f)) if only and os.path.exists(f) else {}; old.update(R); json.dump(old,open(f,'w')); print(name,size,n,'screens in %.0fs'%(time.time()-t0),flush=True)
