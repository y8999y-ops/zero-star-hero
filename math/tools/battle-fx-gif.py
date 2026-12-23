# 給使用者看的動圖和一覽圖。用法：python tools/battle-fx-gif.py 輸出資料夾 "火球=資料夾" "烈焰柱=資料夾" …（資料夾是 battle-fx.mjs 用 0,0,384,176 拍的，25 格一秒）
import sys, os
from PIL import Image, ImageDraw, ImageFont
out, items = sys.argv[1], [a.split("=", 1) for a in sys.argv[2:]]; F = lambda n: ImageFont.truetype("C:/Windows/Fonts/msjhbd.ttc", n); BG, GOLD = (21, 18, 31), (255, 214, 110)
W = int(os.environ.get("W", 768)); SKIP = int(os.environ.get("SKIP", 5)); label = lambda i, name: name if name.startswith("大招") else f"第 {i + 1} 級 {name}"; fr, du, rows = [], [], []      # W＝動圖多寬（太大就改小，例如 640）
for i, (name, d) in enumerate(items):
    fs = sorted(f for f in os.listdir(d) if f.endswith(".png")); o = lambda n: Image.open(f"{d}/{fs[min(n, len(fs) - 1)]}").convert("RGB")
    ims = []
    for n in range(2, len(fs)):
        if n % SKIP == SKIP - 1: continue                          # 25 格 → 20 格（SKIP=3 → 17 格），檔案小一點
        im = o(n); im = im.resize((W, round(im.height * W / im.width)), Image.BOX if im.width % W == 0 else Image.LANCZOS); ImageDraw.Draw(im).text((12, 8), label(i, name), font=F(20), fill=GOLD, stroke_width=3, stroke_fill=BG); ims.append(im)
    # 一招共用一套顏色：像素圖的平塊不會每格亂跳，檔案也小很多
    pick = ims[:: max(1, len(ims) // 14)]; m = Image.new("RGB", (ims[0].width, ims[0].height * len(pick)));
    for k, p in enumerate(pick): m.paste(p, (0, k * p.height))
    pal = m.quantize(255, method=Image.Quantize.MEDIANCUT)
    fr += [p.quantize(palette=pal, dither=Image.Dither.NONE) for p in ims]; du += [60 if SKIP == 3 else 50] * len(ims)
    rows.append((name, [o(k) for k in ([24, 40, 54, 62, 74] if name.startswith("大招") else ([12, 18, 23, 27, 34], [12, 20, 27, 31, 40], [13, 20, 25, 29, 36], [18, 30, 35, 40, 50])[i])]))
fr[0].save(f"{out}/2-四級動圖.gif", save_all=True, append_images=fr[1:], duration=du, loop=0, disposal=1)
w, h = 480, 220; im = Image.new("RGB", (w * 5 + 16, (h + 40) * len(rows)), BG)
for r, (name, ps) in enumerate(rows):
    ImageDraw.Draw(im).text((12, r * (h + 40) + 20), label(r, name), font=F(22), fill=GOLD, anchor="lm")
    for i, p in enumerate(ps): im.paste(p.resize((w, h), Image.LANCZOS), (i * (w + 4), r * (h + 40) + 38))
im.save(f"{out}/3-四級一覽.png"); print(len(fr), "格，動圖", round(os.path.getsize(f"{out}/2-四級動圖.gif") / 1e6, 1), "MB")
