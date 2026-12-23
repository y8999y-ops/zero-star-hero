# 送看物.py 輸出.png 倍率 名稱=現版名（或完整路徑，人物用）=中文…：每件三格：生成原圖｜遊戲現在｜新的（同一個高度）
import sys; from PIL import Image, ImageDraw, ImageFont; from 色盤 import look
M = 'C:/Users/USER/Desktop/像素小遊戲/math/'; F = lambda s: ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', s); out, k = sys.argv[1], int(sys.argv[2]); BG = (150, 170, 200, 255); C = []
for a in sys.argv[3:]:
    n, old, zh = a.split('='); d = look(n); N = Image.open(d+n+'.png').convert('RGBA'); H = N.height*k; I = []
    for f, m in ((d+'依據/原圖裁切.png', Image.LANCZOS), ((old, Image.NEAREST) if '/' in old else (M+f'assets/hub/p/{old}.png', Image.LANCZOS)), (d+n+'.png', Image.NEAREST)):
        i = Image.open(f).convert('RGBA'); i = i.resize((round(i.width*H/i.height), H), m); b = Image.new('RGBA', (i.width+16, H+16), BG); b.alpha_composite(i, (8, 8)); I.append(b.convert('RGB'))
    c = Image.new('RGB', (sum(b.width for b in I)+16, H+16+64), (30, 34, 54)); g = ImageDraw.Draw(c); g.text((2, 0), zh, font=F(26), fill=(255, 224, 150)); x = 0
    for b, t in zip(I, ('原圖', '現在', '新的')): g.text((x+4, 36), t, font=F(18), fill=(190, 205, 235)); c.paste(b, (x, 62)); x += b.width+8
    C.append(c)
R = [[]]; W = int(1500)
for c in C:
    if R[-1] and sum(i.width+36 for i in R[-1])+c.width > W: R.append([])
    R[-1].append(c)
S = Image.new('RGB', (max(sum(i.width+36 for i in r) for r in R)+4, sum(max(i.height for i in r)+26 for r in R)+14), (30, 34, 54)); y = 14
for r in R:
    x = 20
    for i in r: S.paste(i, (x, y)); x += i.width+36
    y += max(i.height for i in r)+26
S.save(out); print(S.size)
