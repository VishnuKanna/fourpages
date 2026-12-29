import sys,cv2,numpy as np
D,OUT=sys.argv[1:3]; X,Y,W,H=560,270,500,400
f=[cv2.resize(cv2.imread(f'{D}/{i:02d}.png')[Y:Y+H,X:X+W],(375,300),interpolation=cv2.INTER_AREA) for i in range(25)]
cv2.imwrite(OUT,np.vstack([np.hstack(f[r*5:r*5+5]) for r in range(5)]),[cv2.IMWRITE_JPEG_QUALITY,84])
