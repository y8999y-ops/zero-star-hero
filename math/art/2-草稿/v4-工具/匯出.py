# 匯出.py 棟：成品 PNG、二分（照色的角色收邊）、色盤、分層 Aseprite（回開核對）、對照圖。不改像素。
import json, os, shutil, subprocess, sys
from 檢查 import *
from PIL import ImageDraw, ImageFont
n = sys.argv[1]; J = json.load(open(B+f'{n}-v4-look/製作/棟.json', encoding='utf-8')); X, Y = J['size']; CF = {'亮色': J['lit'], '用途': J['use'], '現版': f'{n}-v4-look/依據/現版縮到同大.png', '上一稿': f'{n}-v4-look/依據/現版縮到同大.png', '上一稿名': '遊戲現版', '局部': [(0, 0, X//2+3, Y//2+3), (X//2-3, 0, X, Y//2+3), (0, Y//2-3, X//2+3, Y), (X//2-3, Y//2-3, X, Y)]}; W, H = SIZE[n]; pal = PAL[n]; O = B+f'{n}-v4-look/'; t = f'C:/Users/USER/AppData/Local/Temp/claude/lay-{n}/'; ASE = 'C:/Users/USER/Desktop/aseprite/build/bin/aseprite.exe'
LIT = set(J['lit']); LN = LINES[n]; 用途 = J['use']
shutil.rmtree(t, ignore_errors=True); os.makedirs(t); P = load(n); G = compose(P, W, H); to_png(G, pal, O+f'{n}.png')
st = np.full((H, W), -1)
for y in range(H):
    for x in range(W):
        if G[y][x] not in LN | {'.'}: st[y, x] = int(G[y][x] in LIT)
for y in range(H):
    for x in range(W):
        if G[y][x] in LN: v = [st[y+j, x+i] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y+j < H and 0 <= x+i < W and G[y+j][x+i] not in LN | {'.'}]; st[y, x] = int(sum(v)*2 > len(v)) if v else 0
im = np.zeros((H, W, 4), np.uint8); im[st == 0] = (57, 57, 57, 255); im[st == 1] = (213, 213, 213, 255); Image.fromarray(im).save(O+f'對照/{n}-二分.png')
open(O+f'{n}.gpl', 'w', encoding='utf-8').write(f'GIMP Palette\nName: {n} V4\nColumns: 7\n#\n'+''.join('%3d %3d %3d\t%s\n' % (*[int(c[i:i+2], 16) for i in (1, 3, 5)], 用途[k]) for k, c in pal.items()))
L = []
for i, (nm, R) in enumerate(P):
    q = [['_']*W for _ in range(H)]
    for y, r in R.items(): q[y] = list(r)
    for _, R2 in P[i+1:]:  # 後面的構件寫了「.」＝挖空，前面的圖層同一格也要挖掉
        for y, r in R2.items():
            for x, c in enumerate(r):
                if c == '.': q[y][x] = '_'
    to_png(q, pal, t+f'{i}.png'); L.append(dict(f=t+f'{i}.png', n=nm, v=True))
L.append(dict(f=O+f'對照/{n}-二分.png', n='明暗二分', v=False)); json.dump(dict(w=W, h=H, gpl=O+f'{n}.gpl', out=O+f'{n}.aseprite', layers=L), open(t+'j.json', 'w', encoding='utf-8'), ensure_ascii=False)
open(t+'m.lua', 'w', encoding='utf-8').write('''local f=assert(io.open(app.params["j"],"rb"));local j=json.decode(f:read("*a"));f:close()
local s=Sprite(j.w,j.h,ColorMode.RGB);s:setPalette(Palette{fromFile=j.gpl});local first=s.layers[1]
for _,l in ipairs(j.layers) do local y=s:newLayer();y.name=l.n;s:newCel(y,1,Image{fromFile=l.f},Point(0,0));y.isVisible=l.v end
s:deleteLayer(first);s:saveAs(j.out)''')
subprocess.run([ASE, '-b', '--script-param', 'j='+t+'j.json', '--script', t+'m.lua'], timeout=50); subprocess.run([ASE, '-b', O+f'{n}.aseprite', '--save-as', t+'back.png'], timeout=50)
a, b = (np.asarray(Image.open(f).convert('RGBA')).astype(int) for f in (O+f'{n}.png', t+'back.png')); d = int((a != b).any(-1).sum()); json.dump(dict(圖層=len(L), 回開差異格數=d), open(O+'檢查/回開核對.json', 'w', encoding='utf-8'), ensure_ascii=False); print('圖層', len(L), '回開差異', d)
op = lambda f: Image.open(f).convert('RGBA'); F = lambda k: ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', k); BG = (78, 88, 112)
def fit(i):  # 同畫布：底對齊、水平置中
    if i.size == (W, H): return i
    o = Image.new('RGBA', (W, H)); bx = i.getbbox(); c = i.crop(bx); o.alpha_composite(c, (max(0, (W-c.width)//2), max(0, H-c.height))); return o
now = old = fit(op(B+CF['現版'])); oldn = '遊戲現版'
rd, new, two = source(n), op(O+f'{n}.png'), op(O+f'對照/{n}-二分.png')
def row(items, k, f, cols=9):
    rs = [items[i:i+cols] for i in range(0, len(items), cols)]; w = max(sum(i.width*k+16 for _, i in r)+16 for r in rs); h = sum(max(i.height for _, i in r)*k+50 for r in rs); o = Image.new('RGB', (w, h), (20, 24, 40)); dr = ImageDraw.Draw(o); y = 0
    for r in rs:
        x = 16
        for nm, i in r: dr.text((x, y+8), nm, font=F(20), fill=(255, 224, 150)); ww, hh = i.width*k, i.height*k; o.paste(BG, (x, y+40, x+ww, y+40+hh)); j = i.resize((ww, hh), 0); o.paste(j, (x, y+40), j); x += ww+16
        y += max(i.height for _, i in r)*k+50
    o.save(f)
row([(oldn, old), ('這次逐格重繪', new)], 4 if n == 'guild' else 6, O+'前後對照.png', 1 if n == 'guild' else 2); row([('原圖讀回', rd), ('遊戲現版', now), (oldn, old), ('這次逐格重繪', new)], 3 if n == 'guild' else 4, O+'四欄對照.png', 2)
row([('原圖讀回', rd), ('遊戲現版', now), (oldn, old), ('這次', new)], 1, O+'對照/原寸-1x.png'); row([(oldn, old), ('這次', new)], 3, O+'對照/前後-3x.png'); row([('明暗二分', two), ('成品', new)], 4, O+'對照/二分與成品-4x.png', 1 if n == 'guild' else 2); row([('這次逐格重繪', new)], 7 if n == 'guild' else 10, O+f'{n}-大圖.png')
boxes = CF['局部']
for i, b in enumerate(boxes): row([(oldn, old.crop(b)), ('這次', new.crop(b))], 8, O+f'對照/局部{i+1}-8x.png')
