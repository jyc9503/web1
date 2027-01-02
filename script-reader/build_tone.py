# 큰 그림 옆에 까는 바탕색을 뽑는다. 이미지를 바꾸면 다시 돌려 src/11-read.js 의 TONE 에 붙여 넣는다
# 그림마다 바탕색 하나: 넓게 깔린 색 가운데 채도가 있는 것을 고르고, 흰 글자가 읽히는 밝기로 낮춘다
from PIL import Image;import glob,colorsys,os,json
def lum(c):
    f=[(x/12.92 if x<=.03928 else((x+.055)/1.055)**2.4) for x in c];return .2126*f[0]+.7152*f[1]+.0722*f[2]
def pick(p):
    im=Image.open(p).convert('RGB').resize((120,60)).quantize(10,kmeans=3);P=im.getpalette();best=None
    for n,i in im.getcolors():
        r,g,b=[v/255 for v in P[i*3:i*3+3]];h,l,s=colorsys.rgb_to_hls(r,g,b);chroma=max(r,g,b)-min(r,g,b)
        w=(n/7200)**.7*(.12+chroma)
        if best is None or w>best[0]:best=(w,h,l,s)
    _,h,l,s=best;s=min(s,.42);l=.5
    y=sum(Image.open(p).convert('L').resize((40,20)).getdata())/800/255;want=7.2+max(0,.55-y)*14   # 어두운 그림은 바탕도 어둡게
    while 1.05/(lum(colorsys.hls_to_rgb(h,l,s))+.05)<want:l-=.005
    return '%02x%02x%02x'%tuple(round(v*255) for v in colorsys.hls_to_rgb(h,l,s))
C={}
for d in('art','cover','key'):
    for p in sorted(glob.glob(f'img/{d}/*')):
        k=os.path.basename(p)[:-5];k='k'+k if d=='key' else k
        if k not in C:C[k]=pick(p)
print(json.dumps(C,separators=(',',':')))
