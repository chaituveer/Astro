import sys,json; sys.path.insert(0,'/home/claude/v2/app/tools'); import versions, reach; from tour import store
L=[]
for nm,(start,steps) in reach.PL.items():
    st=store(stk=[dict(i=i,pg=None if i<3 else i%6,x=30,y=40) for i in range(9)],log=[dict(d='2026-12-2%d'%k,s='s as in sun',lv='Words',n=40+k,got=30,close=5,again=5,sec=400,full=True) for k in range(5)],fr={'s':dict(xp=5,lv=2,up=0,seen={})},score=start=='score',mic='' if start=='micask' else 'no') if start!='new' else None
    L.append([nm,start,steps,st,versions.slug(nm)])
json.dump(dict(plan=L,PLAY=reach.PLAY,JS=reach.JS,FIX=versions.FIX,STILL=versions.STILL,RECT=versions.RECT,SIZES=reach.SIZES),open('/tmp/plan.json','w')); print(len(L))
