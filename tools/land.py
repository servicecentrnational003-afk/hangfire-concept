"""python tools/land.py <png folder>: 72 landing frames for drop-450.html"""
import sys, pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np, cv2
src=sorted(pathlib.Path(sys.argv[1]).glob('*.png')); out=pathlib.Path(__file__).parent.parent/'img/land'
# the AI drew two marks on the kit that resemble a real brand; paint them over. x, y at 1440x810, picture is 1920x1080
F=[0,12,24,36,44,52,60,66,71]
THIGH=[847,836,820,807,807,808,803,803,800],[241,298,375,375,359,345,336,334,332]
BACK=[806,792,770,770,770,771,771,773,773],[124,164,221,232,214,194,176,168,164]  # frame 30 sits lower
B=[0,12,24,30,36,44,52,60,66,71]; BACK=BACK[0][:3]+[773]+BACK[0][3:],BACK[1][:3]+[239]+BACK[1][3:]
def clean(i,n):
    a=np.asarray(i).astype(np.uint8).copy()
    for T,(X,Y),(rx,ry),ang in ((F,THIGH,(24,17),-20),(B,BACK,(18,18),0)):
        x,y=int(np.interp(n,T,X)*4/3),int(np.interp(n,T,Y)*4/3); rx,ry=rx*4//3,ry*4//3; f=a.astype(int); lum=f.max(2)
        zone=np.zeros(lum.shape,np.uint8); cv2.ellipse(zone,(x,y),(rx,ry),ang,0,360,255,-1)
        sky=(f[...,2]-f[...,0]>45)&(f[...,2]>95)
        light=((lum>78)&~sky).astype(np.uint8)
        if ang:  # thin strokes only: the wide white panel above the mark stays
            light&=~cv2.dilate(cv2.morphologyEx(light,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))),np.ones((7,7),np.uint8))&1
        m=light&(zone>0); m=cv2.dilate(m.astype(np.uint8),np.ones((7,7),np.uint8))&(zone>0)&~cv2.dilate(sky.astype(np.uint8),np.ones((3,3),np.uint8))&1
        cloth=(zone>0)&(lum<62); c=np.median(a[cloth],0) if cloth.any() else np.array((40,36,40))
        w=cv2.GaussianBlur(m.astype(float),(0,0),1.5)[...,None]*(1-cv2.GaussianBlur(sky.astype(float),(0,0),.8))[...,None]
        a=(a*(1-w)+c*w).round().astype(np.uint8)
    return Image.fromarray(a)
def one(p):
    n=int(p.stem)-1; i=clean(Image.open(p).convert('RGB'),n)
    i.save(out/f'h/{n:02d}.webp',quality=80,method=5)
    i.resize((1440,810),Image.LANCZOS).save(out/f'l/{n:02d}.webp',quality=64,method=5)
    i.resize((800,450),Image.LANCZOS).save(out/f's/{n:02d}.webp',quality=60,method=5)
for d in 'hls': (out/d).mkdir(parents=True,exist_ok=True)
with ThreadPoolExecutor(8) as ex: list(ex.map(one,src))
for d in 'hls': print(d,sum(f.stat().st_size for f in (out/d).glob('*'))//1024,'KB')
