# 戰鬥特效的分格圖：把拍好的幾格排成一張。用法：python tools/battle-fx-sheet.py 輸出.png 每列幾格 縮放 資料夾 格號,格號… [資料夾 格號…]
import sys
from PIL import Image
out, cols, k = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
ims = []
for d, ns in zip(sys.argv[4::2], sys.argv[5::2]):
    for n in ns.split(","):
        im = Image.open(f"{d}/{int(n):02d}.png").convert("RGB"); ims.append(im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST if k >= 1 else Image.LANCZOS))
w, h = ims[0].size; rows = -(-len(ims) // cols)
sheet = Image.new("RGB", (cols * (w + 4), rows * (h + 4)), (17, 16, 26))
for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * (w + 4), (i // cols) * (h + 4)))
sheet.save(out); print(sheet.size)
