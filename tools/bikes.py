"""python tools/bikes.py <folder with hangfire-flow-2..5.webp>: cuts the bikes out of their blue sky"""
import sys, pathlib
import numpy as np, cv2
src=pathlib.Path(sys.argv[1]); out=pathlib.Path(__file__).parent.parent/'img/bikes'; out.mkdir(parents=True,exist_ok=True)
for n,name in ((2,'drop'),(3,'hush'),(4,'skip'),(5,'long')):
    a=cv2.imread(str(src/f'hangfire-flow-{n}.webp')).astype(np.float32); h,w=a.shape[:2]
    # the sky is smooth: fit it from pixels that are surely sky, then measure distance from it
    y,x=np.mgrid[0:h,0:w].astype(np.float32); x=x/w; y=y/h
    b,g,r=a[...,0],a[...,1],a[...,2]
    sure=(b-r>45)&(b>150)&(g>r)
    for _ in range(3):
        A=np.stack([np.ones_like(x),x,y,x*y,x*x,y*y,y**3],-1); m=sure[::4,::4]
        c,_r,_k,_s=np.linalg.lstsq(A[::4,::4][m],a[::4,::4][m],rcond=None); sky=A@c
        dist=np.abs(a-sky).max(-1); sure=sure&(dist<12)
    # alpha: how far the pixel has moved from the sky; small specks of sky noise go to zero
    al=np.clip((dist-9)/34,0,1)
    inside=cv2.blur(al,(17,17)); al=np.maximum(al,np.clip((inside-.8)/.08,0,1))  # patches of bare aluminium that mirror the sky
    num,lab,st,_=cv2.connectedComponentsWithStats((al>.12).astype(np.uint8))
    keep=1+np.argmax(st[1:,4]); al*= (lab==keep)
    col=np.where(al[...,None]>.02,(a-sky*(1-al[...,None]))/np.maximum(al[...,None],.02),a); col=np.clip(col,0,255)
    ys,xs=np.where(al>.1); y0,y1,x0,x1=max(ys.min()-6,0),min(ys.max()+7,h),max(xs.min()-6,0),min(xs.max()+7,w)
    o=np.dstack([col,al*255])[y0:y1,x0:x1].round().astype(np.uint8)
    W=1000; o=cv2.resize(o,(W,round(o.shape[0]*W/o.shape[1])),interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(out/f'{name}.webp'),o,[cv2.IMWRITE_WEBP_QUALITY,86]); print(name,o.shape,(out/f'{name}.webp').stat().st_size//1024,'KB')
