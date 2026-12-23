# 開棟.py：建立一棟的資料夾與對位參考圖。開棟.py 棟 原圖名 現版名 高 → 依據/縮到遊戲格.png、現版縮到同大.png、格線-*.png（每 5 格一線）
import sys, os, json, numpy as np
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont
n, src, hub, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]); M='C:/Users/USER/Desktop/像素小遊戲/math/'; O=look(n)
for d in ('製作','檢查','對照','依據'): os.makedirs(O+d, exist_ok=True)
i=Image.open(M+f'art/1-參考原圖/map/{src}.png').convert('RGBA'); i=i.crop(i.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox())
h=Image.open(M+f'assets/hub/{hub}.png').convert('RGBA'); W=round(h.width*H/h.height); print(n,(W,H),'原圖比',round(i.width/i.height,3),'現版比',round(h.width/h.height,3))
h.resize((W,H),Image.LANCZOS).save(O+'依據/現版縮到同大.png'); i=i.resize((W*12,H*12),Image.LANCZOS)
q=np.array(i).astype(float); al=q[...,3:]/255; pm=np.concatenate([q[...,:3]*al,al],-1).reshape(H,12,W,12,4).mean((1,3)); r=np.concatenate([pm[...,:3]/np.maximum(pm[...,3:],1e-6),(pm[...,3:]>.5)*255],-1)
Image.fromarray(r.clip(0,255).astype('uint8')).save(O+'依據/縮到遊戲格.png')
F=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc',14); k=20; b=Image.new('RGBA',i.size,(120,140,175,255)); b.alpha_composite(i); b=b.resize((W*k,H*k),Image.LANCZOS); d=ImageDraw.Draw(b,'RGBA')
for x in range(0,W,5): d.line((x*k,0,x*k,H*k),fill=(255,255,255,140 if x%10==0 else 50))
for y in range(0,H,5): d.line((0,y*k,W*k,y*k),fill=(255,255,255,140 if y%10==0 else 50))
for x in range(0,W,10):
    for y in range(0,H,10): d.text((x*k+2,y*k+1),f'{x},{y}',font=F,fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0))
nx=max(1,round(W/65)); ny=max(1,round(H/65)); c=0
for v in range(ny):
    for u in range(nx):
        x0,x1=max(0,W*u//nx-3),min(W,W*(u+1)//nx+3); y0,y1=max(0,H*v//ny-3),min(H,H*(v+1)//ny+3); b.crop((x0*k,y0*k,x1*k,y1*k)).convert('RGB').save(O+f'依據/格線-{v}{u}.png'); c+=1
if not os.path.exists(O+'製作/棟.json'): json.dump(dict(size=[W,H],files=[],lines='Kvxz',pal=dict(K='#11102e')),open(O+'製作/棟.json','w',encoding='utf-8'))
