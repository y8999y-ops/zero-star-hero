# 開景.py 名稱 原圖(相對 math/) 格寬 格高 X0 Y0 寬 高 [現版圖(相對 math/) 現版左上x 現版左上y]
# 場景層用（原圖自己有像素格的）：照原圖的格子對位。做 依據/原圖裁切.png、依據/縮到遊戲格.png（每格中間取中位數，只拿來對位置）、格線-*.png（每 5 格一線）、現版縮到同大.png
import sys, os, json, numpy as np
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont
n, src = sys.argv[1:3]; cx, cy, X0, Y0 = map(float, sys.argv[3:7]); W, H = map(int, sys.argv[7:9]); M='C:/Users/USER/Desktop/像素小遊戲/math/'; O=look(n)
for d in ('製作','檢查','對照','依據'): os.makedirs(O+d, exist_ok=True)
i=Image.open(M+src).convert('RGB'); a=np.asarray(i); r=np.zeros((H,W,4),np.uint8)
for y in range(H):
    for x in range(W):
        u=X0+x*cx; v=Y0+y*cy; q=a[max(0,round(v+cy*.25)):max(1,round(v+cy*.8)), max(0,round(u+cx*.25)):max(1,round(u+cx*.8))].reshape(-1,3); r[y,x]=[*np.median(q,axis=0),255] if len(q) else 0
Image.fromarray(r).save(O+'依據/縮到遊戲格.png')
i.crop((round(X0),round(Y0),round(X0+W*cx),round(Y0+H*cy))).save(O+'依據/原圖裁切.png')
if len(sys.argv) > 9:
    o=Image.open(M+sys.argv[9]).convert('RGBA'); x,y=map(int,sys.argv[10:12]); o.crop((x,y,x+W,y+H)).save(O+'依據/現版縮到同大.png')
F=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc',14); k=20; b=i.transform((W*k,H*k),Image.AFFINE,(cx/k,0,X0,0,cy/k,Y0),Image.BICUBIC); d=ImageDraw.Draw(b,'RGBA')
for x in range(0,W,5): d.line((x*k,0,x*k,H*k),fill=(0,0,0,130 if x%10==0 else 50))
for y in range(0,H,5): d.line((0,y*k,W*k,y*k),fill=(0,0,0,130 if y%10==0 else 50))
for x in range(0,W,10):
    for y in range(0,H,10): d.text((x*k+2,y*k+1),f'{x},{y}',font=F,fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0))
nx=max(1,round(W/50)); ny=max(1,round(H/50))
for v in range(ny):
    for u in range(nx):
        x0,x1=max(0,W*u//nx-3),min(W,W*(u+1)//nx+3); y0,y1=max(0,H*v//ny-3),min(H,H*(v+1)//ny+3); b.crop((x0*k,y0*k,x1*k,y1*k)).save(O+f'依據/格線-{v}{u}.png')
if not os.path.exists(O+'製作/棟.json'): json.dump(dict(size=[W,H],files=[],lines='vsz',pal=dict(K='#11102e')),open(O+'製作/棟.json','w',encoding='utf-8'))
