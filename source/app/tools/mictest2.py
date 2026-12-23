"""A pretend child with a real voice: speaks into the microphone at the right moment, loud or soft, and checks what each game does."""
import sys,json,base64,io,numpy as np,soundfile as sf
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/v2/app/tools'); from tour import store,SIZES
A='us'; V=f'/home/claude/v2/voice/out-{A}/'; idx=json.load(open(V+'index.json')); by={e['text']:i for i,e in idx.items()}
def b64(t): x,sr=sf.read(V+by[t]+'.wav',dtype='float32'); f=io.BytesIO(); sf.write(f,x,sr,format='WAV',subtype='PCM_16'); return base64.b64encode(f.getvalue()).decode()
long=[t for t in by if idx[by[t]]['style']=='n' and 38<len(t)<70][:2]
CL={'sun':b64('sun'),'soap':b64('soap'),'hello':b64('sandwich'),'long':b64(long[0])}
INIT="""(()=>{const C=%s;let ctx,dest,bufs={};
async function up(){if(ctx)return;ctx=new AudioContext();dest=ctx.createMediaStreamDestination();const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.0012;const s=ctx.createBufferSource();s.buffer=n;s.loop=true;s.connect(dest);s.start();for(const k in C){const b=Uint8Array.from(atob(C[k]),c=>c.charCodeAt(0)).buffer;bufs[k]=await ctx.decodeAudioData(b)}}
navigator.mediaDevices.getUserMedia=async()=>{await up();await ctx.resume();return dest.stream};
window.__say=(k,g=.3)=>new Promise(async r=>{await up();const s=ctx.createBufferSource(),q=ctx.createGain();q.gain.value=g;s.buffer=bufs[k];s.connect(q);q.connect(dest);s.onended=r;s.start()});
window.__out=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.context!==ctx&&this.buffer)window.__out+=this.buffer.duration;return o.apply(this,a)}})()"""%json.dumps(CL)
def page(p,size='phone',**st):
    w,h=SIZES[size]; b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport={'width':w,'height':h}); g.E=[]; g.on('pageerror',lambda e:g.E.append(str(e)[:300]))
    g.add_init_script(INIT); g.add_init_script(f"localStorage.setItem('astro-3',{json.dumps(json.dumps(store(mic='yes',sfx=False,**st)))})"); g.goto('http://127.0.0.1:8123/'); g.wait_for_timeout(700); return b,g
def go(g,door,tile): g.locator('.door').nth(door).click(force=True); g.wait_for_timeout(300); g.locator('.tile').nth(tile).click(force=True); g.wait_for_timeout(1800)
say=lambda g,k,v=.3: g.evaluate(f"__say('{k}',{v})")
def bubbles(p):
    b,g=page(p); go(g,1,1); g.locator('.bubble').nth(1).dispatch_event('click'); g.wait_for_timeout(700); n0=g.locator('.bubble').count(); print('chosen',g.locator('.bubble.sel').count(),'card',g.locator('.saycard').count())
    for _ in range(3): say(g,'sun'); g.wait_for_timeout(1100); print('  tries shown',g.evaluate("document.querySelector('.saycard')?.innerText?.slice(0,40)+' '+document.querySelectorAll('.saycard .on, .reps .on').length"))
    g.wait_for_timeout(1200); g.screenshot(path='shots/mic2-bubbles.png'); print('bubbles:',n0,'->',g.locator('.bubble').count(),'dots',g.locator('.dots i.on').count(),g.E); b.close()
def eggs(p):
    b,g=page(p); go(g,1,5); D=[]
    for _ in range(6): say(g,'soap'); g.wait_for_timeout(1500); D.append(g.locator('.dots i.on').count())
    print('eggs: progress after each word',D,g.E); g.screenshot(path='shots/mic2-eggs.png'); b.close()
def volcano(p):
    b,g=page(p); go(g,2,5); say(g,'hello',.2); g.wait_for_timeout(1500); L=[]
    for k in range(8):
        if not g.query_selector('.volcano'): break
        z=g.evaluate("(()=>{const e=document.querySelector('.zn.want');return e?[...e.classList].find(c=>c.startsWith('z-')).slice(2):'none'})()"); d0=g.locator('.dots i.on').count()
        if z=='none': g.wait_for_timeout(5200)
        else:
            say(g,'hello',{'soft':.045,'talk':.2,'big':.75}[z]); g.wait_for_timeout(1300)
        L.append((z,d0,g.locator('.dots i.on').count())); g.wait_for_timeout(1700)
    print('volcano right size each time:',L,g.E)
    b.close(); b,g=page(p); go(g,2,5); say(g,'hello',.2); g.wait_for_timeout(1500); z=g.evaluate("(()=>{const e=document.querySelector('.zn.want');return e?[...e.classList].find(c=>c.startsWith('z-')).slice(2):'none'})()")
    say(g,'hello',{'soft':.7,'talk':.75,'big':.05}.get(z,.2)); g.wait_for_timeout(900); print('volcano wrong size for',z,': message',g.evaluate("document.querySelector('.fb')?.textContent"),'dots',g.locator('.dots i.on').count()); b.close()
def turtle(p):
    b,g=page(p); go(g,2,6); g.locator('.picks .bigcard').nth(1).click(force=True); g.wait_for_timeout(600); w=g.locator('.walker'); q=w.bounding_box(); L=[]
    pos=lambda: round(float(g.evaluate("parseFloat(document.querySelector('.sandtrack>i')?.style.width||'-1')")))
    say(g,'long'); L.append(('talk, not holding',pos())); g.mouse.move(q['x']+q['width']/2,q['y']+q['height']/2); g.mouse.down(); g.wait_for_timeout(1500); L.append(('hold, silent',pos())); say(g,'long'); L.append(('hold and talk',pos())); say(g,'long'); L.append(('more',pos(),'dots',g.locator('.dots i.on').count())); g.mouse.up(); print('turtle:',L,g.E); g.screenshot(path='shots/mic2-turtle.png'); b.close()
def echo(p):
    b,g=page(p); go(g,2,4); g.evaluate("__out=0"); say(g,'long'); g.wait_for_timeout(2500); print('echo: seconds played back',round(g.evaluate('__out'),1),g.E); b.close()
def story(p):
    """read a page aloud, follow the highlight, then say the line when it is the child's turn"""
    import os; have=sorted(f[3:-5] for f in os.listdir('web/audio/us') if f.startswith('st-')); S=json.load(open('/home/claude/v2/data/content.json'))['stories']; I=json.load(open(V+'index.json')); ok=[s for s in S if all(p_['a'] in I for p_ in s['pg'])]; print('stories ready',len(ok)); s=ok[0]
    b,g=page(p); g.goto('http://127.0.0.1:8123/#story='+s['id']+',-1'.replace(',-1',',0')); g.reload(); g.wait_for_timeout(900); g.evaluate('__out=0'); g.locator('.pagenav .round').nth(1).click(force=True); H=[]
    for k in range(60):
        g.wait_for_timeout(500); h=g.evaluate("[...document.querySelectorAll('.pagetext .w')].findIndex(e=>e.classList.contains('hit'))"); H.append(h)
        if k==5: g.screenshot(path='shots/story-read.png')
        if g.query_selector('.reader.myturn'): break
        if k>6 and h<0 and g.evaluate("!document.querySelector('.reader.myturn')") and H[-3:]==[-1,-1,-1]: break
    n=len(g.query_selector_all('.pagetext .w')); print(s['id'],'words',n,'highlight went',H,'voice %.1fs'%g.evaluate('__out')); g.wait_for_timeout(400); t=bool(g.query_selector('.reader.myturn')); g.screenshot(path='shots/story-turn.png'); print('my turn',t)
    if t: g.wait_for_timeout(700); say(g,'long'); g.wait_for_timeout(1500); print('after speaking, turn over:',not g.query_selector('.reader.myturn'))
    print(g.E); b.close()
with sync_playwright() as p:
    for f in(sys.argv[1:] or ['bubbles','eggs','volcano','turtle','echo']): globals()[f](p)
