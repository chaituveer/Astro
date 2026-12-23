"""Copy just the pictures the app uses into web/pics."""
import json,os,re,shutil
D='/home/claude/v2/'; O=D+'app/web/pics/'; os.makedirs(O,exist_ok=True)
used=set(json.load(open(D+'data/pics-used.json')))
src=''.join(open(D+'app/src/'+f).read() for f in os.listdir(D+'app/src') if f.endswith(('.jsx','.js')) and f!='gallery.jsx')
have={f[:-5] for f in os.listdir(D+'pics/out')}
used|={w for w in set(re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*",src)) if w in have and re.search(r"['\" =]"+re.escape(w)+r"['\" ]",src)}
miss=[u for u in used if u not in have and u not in('big-bubble','zigzags','sunset','bun','rug','silky')]
for f in os.listdir(O):
    if f[:-5] not in used: os.remove(O+f)
n=0
for u in sorted(used):
    if u in have:
        a,b=D+f'pics/out/{u}.webp',O+u+'.webp'
        if not os.path.exists(b) or os.path.getmtime(a)>os.path.getmtime(b): shutil.copy2(a,b)
        n+=os.path.getsize(b)
print(len(os.listdir(O)),'pictures %.1f MB'%(n/1e6),'missing',miss)
