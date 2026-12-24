"""python tools/join.py <png folder>: 48 frames that carry the bike from the end of the orbit to the start of the landing"""
import sys, pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src=sorted(pathlib.Path(sys.argv[1]).glob('*.png')); out=pathlib.Path(__file__).parent.parent/'img/join'
pick=list(range(0,26))+list(range(26,46,2))+list(range(46,68,2))+[71]; assert len(pick)==48,len(pick)  # the change of ground goes by at double speed
for d in 'hls': (out/d).mkdir(parents=True,exist_ok=True)
def one(a):
    n,k=a; i=Image.open(src[k]).convert('RGB')
    i.save(out/f'h/{n:02d}.webp',quality=80,method=5)
    i.resize((1440,810),Image.LANCZOS).save(out/f'l/{n:02d}.webp',quality=64,method=5)
    i.resize((800,450),Image.LANCZOS).save(out/f's/{n:02d}.webp',quality=60,method=5)
with ThreadPoolExecutor(8) as ex: list(ex.map(one,enumerate(pick)))
for d in 'hls': print(d,sum(f.stat().st_size for f in (out/d).glob('*'))//1024,'KB')
