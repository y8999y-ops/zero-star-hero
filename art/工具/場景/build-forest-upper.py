# 森林「往上」的背景（暫代版，2026-12-15，2-3 巨木樹頂用）：高地圖往上爬時，遠景、中景上面要接的圖（level.js 的 UP_FAR、UP_MID）。
#   forest-upfar：全透明——遠方樹林的剪影只在地圖頂端和底部出現，中間露出最後面那層（暗暗的森林）。
#   forest-upmid：中景（2026-11-17 通過的 forest-mid）樹幹那一段（第 10～70 列）往上重複＝爬的時候旁邊是一直往上長的大樹幹。
#   正式版要另外生圖（提示詞在 docs/美術/提示詞-第2章場景.md），通過後蓋掉這兩張。
# 用法：python art/工具/場景/build-forest-upper.py
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
T = os.path.join(ROOT, 'art/3-已通過/themes')
W, H = 539, 360   # 6 段樹幹，剛好整數段

Image.new('RGBA', (488, H)).save(os.path.join(T, 'forest-upfar.png'))
mid = Image.open(os.path.join(T, 'forest-mid.png')).convert('RGBA')
# level.js：上層圖的最下面一列接在中景（補成 216 高之後）的第 100 列上面＝原圖第 70 列 → 樹幹段取第 10～69 列，最下面一列剛好是第 69 列
band = mid.crop((0, 10, mid.width, 70))
up = Image.new('RGBA', (mid.width, H))
for y in range(H - band.height, -band.height, -band.height): up.alpha_composite(band, (0, y)) if y >= 0 else None
up.save(os.path.join(T, 'forest-upmid.png'))
print('ok', up.size)
