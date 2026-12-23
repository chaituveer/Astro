import onnx,collections
P='/home/claude/v2/dl/kokoro-dur.onnx'; m=onnx.load(P); g=m.graph
prod={o:n for n in g.node for o in n.output}; ini={i.name for i in g.initializer}
cons=collections.defaultdict(list)
for n in g.node:
    for i in n.input: cons[i].append(n)
nc=[n for n in g.node if n.op_type=='Conv' and 'noise_convs' in n.name]; print([(n.name,n.input[0],prod[n.input[0]].op_type) for n in nc])
post=[n for n in g.node if n.op_type=='Conv' and 'conv_post' in n.name]; print([(n.name,n.output[0],[c.name for c in cons[n.output[0]]]) for n in post])
har=nc[0].input[0]; end=post[0].output[0]
# what the heavy part needs from outside: walk back from `end`, stop at har
need=set(); seen=set(); st=[end]; heavy=[]
def is_dec(n): return n.name.startswith('/decoder/decoder/')
while st:
    t=st.pop()
    if t in seen or not t or t in ini: continue
    seen.add(t)
    if t==har or t not in prod or not is_dec(prod[t]) and prod[t].op_type!='Constant': need.add(t); continue
    n=prod[t]; heavy.append(n); st+=list(n.input)
print('heavy nodes',len(heavy),'needs',[(t,prod[t].op_type if t in prod else 'input') for t in need])
# the last part: from end to audio
need2=set(); seen=set(); st=['audio']; hv={o for n in heavy for o in n.output}
while st:
    t=st.pop()
    if t in seen or not t or t in ini: continue
    seen.add(t)
    if t in hv and prod[t].op_type!='Constant': need2.add(t); continue
    if t in prod: st+=list(prod[t].input)
    else: need2.add(t)
print('tail needs',need2, [n.op_type for n in g.node if set(n.output)&seen and not n.name.startswith('/encoder')][:60])
import json; json.dump({'har':har,'end':end,'need':sorted(need)},open('/tmp/split.json','w'))
