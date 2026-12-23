import sys
from PIL import Image
out,h=sys.argv[1],int(sys.argv[2]); I=[Image.open(f'/home/claude/v2/app/shots/{n}.png').convert('RGB') for n in sys.argv[3:]]; I=[i.resize((round(i.width*h/i.height),h)) for i in I]
rows=[];r=[];w=0
for i in I:
    if w+i.width>2100 and r: rows.append(r); r=[]; w=0
    r.append(i); w+=i.width+8
rows.append(r); W=max(sum(i.width+8 for i in r) for r in rows); o=Image.new('RGB',(W,(h+8)*len(rows)),(60,60,60))
for y,r in enumerate(rows):
    x=0
    for i in r: o.paste(i,(x,y*(h+8))); x+=i.width+8
o.save('/home/claude/v2/app/shots/'+out,quality=86); print(o.size)
