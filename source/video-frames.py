"""Page 4: the video as one sheet of small graded frames. usage: python video-frames.py FRAMES_DIR MASKS_DIR OUT.jpg  (15 fps; masks = people, white)"""
import sys,glob,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor
F,MK,OUT=sys.argv[1:4]; CW,CH,COLS=200,356,18
START=9   # seconds into the video
fs=sorted(glob.glob(F+'/*.png'))[START*15:]
def one(f):
    a=cv2.imread(f).astype('f4'); m=cv2.imread(MK+f[len(F):],0); h,w=m.shape
    g=a.mean(2); sat=cv2.GaussianBlur(a[...,2]-a[...,1],(0,0),1.2); heart=np.clip((sat-9)/8,0,1)
    hd=cv2.dilate((heart>.4).astype('u1'),np.ones((9,9),'u1'))
    fg=(((m>110)&(hd==0))|(cv2.GaussianBlur(g,(0,0),5)<50)).astype('u1')
    fg=cv2.morphologyEx(cv2.copyMakeBorder(fg,60,60,60,60,cv2.BORDER_REPLICATE),cv2.MORPH_CLOSE,np.ones((15,15),'u1'))[60:-60,60:-60]
    n,lab=cv2.connectedComponents(1-fg); top=set(np.unique(lab[0]))
    b2=cv2.GaussianBlur(g,(0,0),4); bg=np.isin(lab,[k for k in range(1,n) if k in top or ((lab==k).sum()>60 and b2[lab==k].mean()>74)])
    bg=cv2.dilate(bg.astype('u1'),np.ones((5,5),'u1'))>0
    return a,g,heart,(~bg).astype('f4')
def finish(q):
    a,g,heart,fg=q; fg=cv2.GaussianBlur(fg,(0,0),2)
    base=cv2.GaussianBlur(g,(0,0),26); p=g+(g-base)*.45+(g-cv2.GaussianBlur(g,(0,0),3))*1.5
    v=np.clip((p-11)/(114-11),0,1)**.95*fg+.085*(1-fg)
    rgb=np.stack([v*172,v*216,v*255],2)                           # warm white (BGR)
    pink=np.array([112,96,255.])*np.clip(g/125,.35,1)[...,None]
    return cv2.resize(rgb*(1-heart[...,None])+pink*heart[...,None],(CW,CH),interpolation=cv2.INTER_AREA).clip(0,255).astype('u1')
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: fr=list(ex.map(finish,ex.map(one,fs,chunksize=8),chunksize=8))
    rows=-(-len(fr)//COLS); S=np.zeros((rows*CH,COLS*CW,3),'u1')
    for i,x in enumerate(fr): S[i//COLS*CH:(i//COLS+1)*CH,i%COLS*CW:(i%COLS+1)*CW]=x
    cv2.imwrite(OUT,S,[cv2.IMWRITE_JPEG_QUALITY,62]); print(len(fr),S.shape)
