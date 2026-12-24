"""Orbit frames -> webp, desktop and phone sets. usage: frames.py <folder with png>"""
import sys, pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np, cv2
src=pathlib.Path(sys.argv[1]); out=pathlib.Path(__file__).parent.parent/'img'/'orbit'
# the AI drew a mark on the rider's trousers that resembles a real brand; paint it over. x, y at 1920x1080
F=[0,9,19,28,38,47,57,66,76,85,90,95]
X=[1404,1380,1356,1322,1257,1201,1148,1114,1082,1065,1052,1044]; Y=[348,338,326,321,328,335,342,355,363,371,374,384]
def clean(i,n):
    a=np.asarray(i).copy(); x,y=int(np.interp(n,F,X)),int(np.interp(n,F,Y))
    # opening removes strokes thinner than the kernel and leaves the wide white panels alone
    zone=np.zeros(a.shape[:2],np.uint8); cv2.ellipse(zone,(x,y),(36,21),-14,0,360,255,-1)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)); o=cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_OPEN,k),(0,0),1.2)
    o=np.maximum(o.min(2,keepdims=True)*np.ones(3),(45,37,38))  # cloth colour, never darker than the cloth, no blue from the sky
    w=(cv2.GaussianBlur(zone,(0,0),3)/255.)[...,None]
    # touch only pixels the opening darkened, so folds and edges keep their detail
    d=np.clip((a.max(2).astype(float)-o.max(2)-10)/22,0,1); d=cv2.GaussianBlur(cv2.dilate(d,np.ones((3,3))),(0,0),1)[...,None]
    f=a.astype(int); sky=((f[...,2]-f[...,0]>45)&(f[...,2]>95)).astype(np.uint8)  # leave the sky and its edge alone
    d=d*(1-cv2.GaussianBlur(cv2.dilate(sky,np.ones((3,3),np.uint8)).astype(float),(0,0),1))[...,None]
    return Image.fromarray((a*(1-w*d)+o*w*d).round().astype(np.uint8))
def one(p):
    n=int(p.stem)-1; i=clean(Image.open(p).convert('RGB'),n)
    if not n: i.resize((1600,900),Image.LANCZOS).save(out.parent/'still.webp',quality=80)
    for name,w,q in (('l',1440,66),('s',800,60)):
        d=out/name; d.mkdir(parents=True,exist_ok=True)
        i.resize((w,round(w*9/16)),Image.LANCZOS).save(d/f'{n:02d}.webp',quality=q,method=5)
with ThreadPoolExecutor(6) as ex: list(ex.map(one,sorted(src.glob('*.png'))))
for name in 'ls': print(name,sum(f.stat().st_size for f in (out/name).glob('*.webp'))//1024,'KB')
