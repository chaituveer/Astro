"""shot.py <url> <out.png> <w> <h> [full]"""
import sys
from playwright.sync_api import sync_playwright
u,o,w,h=sys.argv[1:5]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']); g=b.new_page(viewport={'width':int(w),'height':int(h)}); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300])); g.goto(u); g.wait_for_timeout(700); g.screenshot(path=o,full_page='full' in sys.argv); print(errs[:5]); b.close()
