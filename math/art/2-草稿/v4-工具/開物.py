# 開物.py 名稱 原圖(map/ 裡的檔名) x0 y0 x1 y1 高 現版名：小物件、人物用（人物：原圖寫 chars/檔名、現版寫完整路徑）。從一張多件的原圖切一件（框不含地上的影子），做 依據/格線-*.png（每 5 格一線）、縮到遊戲格.png（只拿來對位置）、現版縮到同大.png
import sys, os, json, numpy as np
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont
n, src = sys.argv[1:3]; box = tuple(map(int, sys.argv[3:7])); H = int(sys.argv[7]); M = 'C:/Users/USER/Desktop/像素小遊戲/math/'; O = look(n)
for d in ('製作', '檢查', '對照', '依據'): os.makedirs(O+d, exist_ok=True)
i = Image.open(M+f'art/1-參考原圖/{src if "/" in src else "map/"+src}.png').convert('RGBA').crop(box); W = round(i.width*H/i.height); print(n, (W, H), '一格', round(i.height/H, 2), '像素'); i.save(O+'依據/原圖裁切.png')
q = np.array(i.resize((W*12, H*12), Image.LANCZOS)).astype(float); al = q[..., 3:]/255; pm = np.concatenate([q[..., :3]*al, al], -1).reshape(H, 12, W, 12, 4).mean((1, 3)); r = np.concatenate([pm[..., :3]/np.maximum(pm[..., 3:], 1e-6), (pm[..., 3:] > .5)*255], -1)
Image.fromarray(r.clip(0, 255).astype('uint8')).save(O+'依據/縮到遊戲格.png')
h = Image.open(sys.argv[8] if '/' in sys.argv[8] else M+f'assets/hub/p/{sys.argv[8]}.png').convert('RGBA'); h.resize((round(h.width*H/h.height), H), Image.LANCZOS).save(O+'依據/現版縮到同大.png')
F = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', 14); k = 24; b = Image.new('RGBA', (W*k, H*k), (120, 140, 175, 255)); b.alpha_composite(i.resize((W*k, H*k), Image.LANCZOS)); d = ImageDraw.Draw(b, 'RGBA')
for x in range(W): d.line((x*k, 0, x*k, H*k), fill=(255, 255, 255, 190 if x % 10 == 0 else 90 if x % 5 == 0 else 28))
for y in range(H): d.line((0, y*k, W*k, y*k), fill=(255, 255, 255, 190 if y % 10 == 0 else 90 if y % 5 == 0 else 28))
for x in range(0, W, 10):
    for y in range(0, H, 5): d.text((x*k+2, y*k+1), f'{x},{y}', font=F, fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0))
nx = max(1, round(W/50)); ny = max(1, round(H/50))
for v in range(ny):
    for u in range(nx):
        x0, x1 = max(0, W*u//nx-2), min(W, W*(u+1)//nx+2); y0, y1 = max(0, H*v//ny-2), min(H, H*(v+1)//ny+2); b.crop((x0*k, y0*k, x1*k, y1*k)).convert('RGB').save(O+f'依據/格線-{v}{u}.png')
if not os.path.exists(O+'製作/棟.json'): json.dump(dict(size=[W, H], files=['1本體', '9外框'], lines='Kvxz', pal=dict(K='#11102e')), open(O+'製作/棟.json', 'w', encoding='utf-8'))
