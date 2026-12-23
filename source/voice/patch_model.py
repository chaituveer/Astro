"""Give the voice model one extra input: how many frames (25 ms each) to add to every sound. Used for clean pauses and for held sounds."""
import onnx
from onnx import helper, TensorProto
DL='/home/claude/v2/dl/'
m=onnx.load(DL+'kokoro-v1.0.onnx'); g=m.graph
i=[k for k,n in enumerate(g.node) if n.name=='/encoder/Clip'][0]; n=g.node[i]
out=n.output[0]; n.output[0]='dur_raw'
g.input.append(helper.make_tensor_value_info('dur_add',TensorProto.FLOAT,None))
# match the element type of the durations
import onnx.shape_inference as si
cast=helper.make_node('CastLike',['dur_add','dur_raw'],['dur_add_t'],name='dur_add_cast')
g.node.insert(i+1,cast); g.node.insert(i+2,helper.make_node('Add',['dur_raw','dur_add_t'],[out],name='dur_plus'))
g.output.append(helper.make_empty_tensor_value_info(out))
onnx.save(m,DL+'kokoro-dur.onnx'); print('ok',[(o.domain,o.version) for o in m.opset_import])
