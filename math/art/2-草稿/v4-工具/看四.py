# 看四.py 輸出.png 倍率 名稱…：每件一格，左＝生成原圖、右＝手寫稿（現在的圖層）
import sys; from 手寫 import *; from 色盤 import FILES
out, k = sys.argv[1], int(sys.argv[2]); I = []
for n in sys.argv[3:]:
    W, H = SIZE[n]; d = B+f'{n}-v4-look/'; P = sum((read_parts(d+f'製作/{f}.txt', W, H) for f in FILES[n] if os.path.exists(d+f'製作/{f}.txt')), []); new = on(to_png(compose(P, W, H), PAL[n]), k, bg=(150, 170, 200, 255))
    o = Image.open(d+'依據/原圖裁切.png').convert('RGBA'); b = Image.new('RGBA', o.size, (150, 170, 200, 255)); b.alpha_composite(o); b = b.convert('RGB').resize((round(o.width*H*k/o.height), H*k), Image.LANCZOS)
    c = Image.new('RGB', (b.width+new.width+10, H*k), (20, 24, 40)); c.paste(b, (0, 0)); c.paste(new, (b.width+10, 0)); I.append(c)
rows = [[]]; x = 0
for i in I:
    if x+i.width > 1900 and rows[-1]: rows.append([]); x = 0
    rows[-1].append(i); x += i.width+24
S = Image.new('RGB', (max(sum(i.width+24 for i in r) for r in rows), sum(max(i.height for i in r)+16 for r in rows)), (20, 24, 40)); y = 0
for r in rows:
    x = 0
    for i in r: S.paste(i, (x, y)); x += i.width+24
    y += max(i.height for i in r)+16
S.save(out); print(S.size)
