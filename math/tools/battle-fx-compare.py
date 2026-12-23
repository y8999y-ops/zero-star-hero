# 原版和新版的對照圖：每一級兩列（上原版、下新版）。
# 用法：python tools/battle-fx-compare.py 輸出.png "火球|原版資料夾|13,16,20,26|新版資料夾|18,24,27,34" …
# 原版用 art/2-草稿/fx-cel-look/製作/現在.mjs 拍（BOX=0,14,384,176）；新版用 battle-fx.mjs 拍（0,0,384,176）
import sys
from PIL import Image, ImageDraw, ImageFont
F = lambda n: ImageFont.truetype("C:/Windows/Fonts/msjhbd.ttc", n); BG, GOLD, INK = (21, 18, 31), (255, 214, 110), (185, 176, 208); W, H, L = 480, 203, 62
out, items = sys.argv[1], [a.split("|") for a in sys.argv[2:]]; cols = len(items[0][2].split(",")); im = Image.new("RGB", (L + cols * (W + 4), len(items) * (H * 2 + 48)), BG); d = ImageDraw.Draw(im)
def fit(p):                                                        # 只留地面以上那一段，兩邊對齊
    p = Image.open(p).convert("RGB"); return p.crop((0, p.height - 648, 1536, p.height) if p.height == 648 else (0, 56, 1536, 704)).resize((W, H), Image.LANCZOS)
for i, (name, a, an, b, bn) in enumerate(items):
    y = i * (H * 2 + 48); d.text((L, y + 20), name if name.startswith("大招") else f"第 {i + 1} 級 {name}", font=F(22), fill=GOLD, anchor="lm")
    for r, (dr, ns, t, c) in enumerate(((a, an, "原版", INK), (b, bn, "新版", GOLD))):
        yy = y + 38 + r * (H + 4); d.text((L // 2, yy + H // 2), t, font=F(20), fill=c, anchor="mm")
        for k, n in enumerate(ns.split(",")): im.paste(fit(f"{dr}/{int(n):02d}.png"), (L + k * (W + 4), yy))
im.save(out); print(im.size)
