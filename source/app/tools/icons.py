from playwright.sync_api import sync_playwright
from PIL import Image
O='/home/claude/v2/app/web/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']); g=b.new_page(viewport={'width':1024,'height':1024})
    for q,n in(('icon','i'),('icon&m=1','m')): g.goto(f'file:///home/claude/v2/app/shots/gallery.html?p={q}'); g.wait_for_timeout(500); g.screenshot(path=f'/tmp/{n}.png')
    b.close()
i=Image.open('/tmp/i.png').convert('RGB'); m=Image.open('/tmp/m.png').convert('RGB')
from PIL import ImageDraw
def rounded(im,s,r):
    k=im.resize((s*2,s*2),Image.LANCZOS).convert('RGBA'); a=Image.new('L',(s*2,s*2),0); ImageDraw.Draw(a).rounded_rectangle((0,0,s*2-1,s*2-1),r*2,fill=255); k.putalpha(a); return k.resize((s,s),Image.LANCZOS)
rounded(i,192,42).save(O+'icon-192.png'); rounded(i,512,112).save(O+'icon-512.png'); m.resize((512,512),Image.LANCZOS).save(O+'icon-maskable-512.png'); i.resize((180,180),Image.LANCZOS).save(O+'apple-touch-icon.png'); i.resize((180,180),Image.LANCZOS).save(O+'icon-180.png')
s=Image.new('RGB',(1100,520),(240,240,240)); s.paste(Image.open(O+'icon-512.png'),(0,0),Image.open(O+'icon-512.png')); s.paste(Image.open(O+'icon-maskable-512.png'),(560,0)); s.save('/home/claude/v2/app/shots/icons.png')
