"""Feed real recorded speech to the microphone and see what the games make of it."""
import sys,json,numpy as np,soundfile as sf,random
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store
idx=json.load(open('/home/claude/v2/voice/out-us/index.json')); V='/home/claude/v2/voice/out-us/'
by={e['text']:i for i,e in idx.items() if e['style']=='w'}
SR=24000; rng=np.random.default_rng(3)
def wav(t): return sf.read(V+by[t]+'.wav',dtype='float32')[0]
def track(parts,noise=-58):
    out=[]
    for p in parts:
        if isinstance(p,(int,float)): out.append(np.zeros(int(p*SR),np.float32))
        elif isinstance(p,str): out.append(wav(p)*.35)
        else: out.append(p)
    x=np.concatenate(out); x=x+rng.normal(0,10**(noise/20),len(x)).astype(np.float32); return x
def clap(): n=int(.05*SR); return (rng.normal(0,.5,n)*np.exp(-np.arange(n)/(.008*SR))).astype(np.float32)
def run(name,parts,steps,read,wait,noise=-58,st=None):
    f='/tmp/mic.wav'; x=track(parts,noise); sf.write(f,x,SR,subtype='PCM_16')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-audio-capture={f}%noloop'])
        c=b.new_context(viewport={'width':390,'height':844},permissions=['microphone']); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300]))
        s=store(mic='yes',sfx=False); s.update(st or {})
        g.add_init_script(f"localStorage.setItem('astro-3',{json.dumps(json.dumps(s))})"); g.goto('http://127.0.0.1:8123/'); g.wait_for_timeout(700)
        for s in steps: g.locator(s[0]).nth(s[1]).click(force=True,timeout=5000); g.wait_for_timeout(s[2] if len(s)>2 else 250)
        log=[]
        for k in range(int(wait*2)): g.wait_for_timeout(500); log.append(g.evaluate(read))
        print(name,'|',log,errs); g.screenshot(path='/home/claude/v2/app/shots/mic-'+name.split()[0]+'.png'); b.close()
if __name__=='__main__':
    dots="document.querySelectorAll('.dots i.on').length"
    G=lambda k:[('.door',1,300),('.tile',k,300)]
    W=['sun','soap','seal','socks','seven','sandwich','bus','house']
    run('munch: 6 words, 2.2 s apart',[4]+[q for w in W[:6] for q in(w,2.2)],G(0),dots,19)
    run('silence: room noise only',[20],G(0),dots,8,noise=-45)
    run('claps: 8 claps',[4]+[q for _ in range(8) for q in(clap(),1.2)],G(0),dots,14)
