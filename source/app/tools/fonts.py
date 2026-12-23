from fontTools import subset
import os
G='/home/claude/google/fonts/ofl/'; O='/home/claude/v2/app/web/fonts/'; os.makedirs(O,exist_ok=True)
U='U+0020-007E,U+00A0,U+00A9,U+00B7,U+00D7,U+00E8-00EB,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+0251,U+0259,U+03B8,U+00F0,U+0283,U+0292,U+014B,U+02A7,U+02A4,U+0279'
for src,out in(('andika/Andika-Regular.ttf','andika'),('andika/Andika-Bold.ttf','andika-bold'),('bagelfatone/BagelFatOne-Regular.ttf','bagel')):
    subset.main([G+src,'--unicodes='+U,'--layout-features=kern,liga,mark,mkmk,ccmp,locl','--flavor=woff2','--output-file='+O+out+'.woff2'])
    print(out,os.path.getsize(O+out+'.woff2')//1024,'KB')
# Andika is a reserved name: a shortened copy has to carry a name of its own
from fontTools.ttLib import TTFont
for src,out,st in(('andika','reading','Regular'),('andika-bold','reading-bold','Bold')):
    t=TTFont(O+src+'.woff2')
    for n in list(t['name'].names):
        v={1:'Astro Reading',3:'Astro Reading '+st,4:'Astro Reading '+st,6:'AstroReading-'+st,16:'Astro Reading'}.get(n.nameID)
        if v: t['name'].setName(v,n.nameID,n.platformID,n.platEncID,n.langID)
    t.flavor='woff2'; t.save(O+out+'.woff2'); os.remove(O+src+'.woff2'); print(out,os.path.getsize(O+out+'.woff2')//1024,'KB')
