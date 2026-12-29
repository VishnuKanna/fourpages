import cv2,numpy as np,onnxruntime as ort,glob,os
o=ort.SessionOptions();o.intra_op_num_threads=4
s=ort.InferenceSession('/tmp/m/seg.onnx',o);n=s.get_inputs()[0].name
os.makedirs('/tmp/mask',exist_ok=True)
for f in sorted(glob.glob('/tmp/f/*.png')):
    a=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB);h,w=a.shape[:2]
    x=cv2.resize(a,(320,320),interpolation=cv2.INTER_AREA).astype('f4');x/=max(x.max(),1e-6)
    x=(x-[.485,.456,.406])/[.229,.224,.225]
    m=s.run(None,{n:x.transpose(2,0,1)[None].astype('f4')})[0][0,0]
    m=(m-m.min())/(m.max()-m.min()+1e-6)
    cv2.imwrite(f.replace('/tmp/f','/tmp/mask'),(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)*255).astype('u1'))
print('done')
