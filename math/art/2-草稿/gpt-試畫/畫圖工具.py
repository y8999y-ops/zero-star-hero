# 畫圖工具.py：把手寫的像素文字轉成圖，並列出哪裡有問題。只轉檔、只回報，不會自己改像素。
# 用法：python 畫圖工具.py 題目-星星燈
# 需要：Python 3、Pillow。讀 <資料夾>/製作/棟.json 和裡面 files 列的 txt；輸出放回 <資料夾>/。
import json, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
D4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); D8 = D4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))
BG = (78, 88, 112, 255)  # 看稿用的底色，不是成品的一部分
STUDY = {'L': '#d5d5d5', 'D': '#393939'}  # 二分稿：L＝亮、D＝暗


def stamps(folder):
    """零件.txt：@名字 開頭，下面每行一列，一個字母一格，「.」＝不寫。"""
    p, out, name = os.path.join(folder, '零件.txt'), {}, None
    if os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            line = line.rstrip()
            if line[:1] == '@': name = line[1:]; out[name] = []
            elif line and line[0] != '#': out[name].append(line)
    return out


def read(path, W, H, err):
    """讀一個 txt，回傳 [(構件名, {列: [每格的代號]})]，由後往前。寫錯的列記進 err，跳過不畫。"""
    parts, cur, ox, oy, S = [], None, 0, 0, stamps(os.path.dirname(path))

    def put(name, x0, y0, swap):
        if name not in S: raise ValueError(f'零件.txt 裡沒有「{name}」')
        for j, row in enumerate(S[name]):
            for i, c in enumerate(row):
                if c == '.': continue
                x, y = x0 + i, y0 + j
                if 0 <= x < W and 0 <= y < H: cur.setdefault(y, ['_'] * W)[x] = swap.get(c, c)
                else: err.append(f'{os.path.basename(path)} 第{n}行：零件 {name} 超出畫布 ({x},{y})')

    for n, t in enumerate(open(path, encoding='utf-8'), 1):
        t = t.strip()
        if not t or t[0] == '#': continue
        if t[:2] == '==': cur = {}; parts.append((t[2:].strip(), cur)); continue
        try:
            w = t.split()
            if w[0] == '移': ox, oy = int(w[1]), int(w[2]); continue
            if w[0] == '貼': put(w[1], int(w[2]) + ox, int(w[3]) + oy, dict(m.split('=') for m in w[4].split(',')) if len(w) > 4 else {}); continue
            if w[0] == '排':
                for x in w[3:]: put(w[1], int(x) + ox, int(w[2]) + oy, {})
                continue
            if w[0] == '鏡':
                swap = dict(m.split('=') for m in w[3].split(',')) if len(w) > 3 else {}
                src = next(R for q, R in parts[:-1] if q.rstrip('*') == w[1])
                for y, r in src.items():
                    for x, c in enumerate(r):
                        X = int(w[2]) - x
                        if c != '_' and 0 <= X < W: cur.setdefault(y, ['_'] * W)[X] = swap.get(c, c)
                continue
            q = [(k[0], int(k[1:]) + ox) for k in w[1:]]
            a, b = (w[0].split('-') + [w[0]])[:2]
            if q[-1][0] not in '_.': raise ValueError('最後要用 _格號 收尾')
            if any(p[1] >= r[1] for p, r in zip(q, q[1:])): raise ValueError('格號要由小到大')
            if q[-1][1] > W or int(b) + oy >= H: raise ValueError(f'超出畫布 {W}×{H}')
            row = ['_'] * W
            for (c, s), nx in zip(q, q[1:] + [('', W)]): row[s:nx[1]] = [c] * (nx[1] - s)
            for y in range(int(a) + oy, int(b) + 1 + oy):
                if y in cur and '*' not in parts[-1][0]: raise ValueError(f'同一個構件重複寫第 {y} 列（要分兩次寫，構件名後面加 *）')
                cur[y] = [new if new != '_' else old for old, new in zip(cur.get(y, ['_'] * W), row)]
        except Exception as e: err.append(f'{os.path.basename(path)} 第{n}行：{t}　→ {e}')
    return parts


def compose(parts, W, H):
    G = [['.'] * W for _ in range(H)]
    for _, R in parts:
        for y, r in R.items():
            for x, c in enumerate(r):
                if c != '_': G[y][x] = c
    return G


def image(G, pal):
    im = Image.new('RGBA', (len(G[0]), len(G)))
    for y, r in enumerate(G):
        for x, c in enumerate(r):
            if c != '.': im.putpixel((x, y), tuple(int(pal[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def check(G, J):
    """回傳 (一定要修, 要自己看過)。座標是 (x, y)，左上角是 (0, 0)。"""
    W, H = J['size']; line = set(J['lines']) | {'K'}; C = [(x, y) for y in range(H) for x in range(W)]
    at = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'
    used = {c for r in G for c in r} - {'.'}; must, see = {}, {}
    if len(used) > J.get('max', 16): must[f"色數 {len(used)}，超過上限 {J.get('max', 16)}"] = sorted(used)
    if J.get('outline', True):
        must['外框缺口：顏色直接碰到透明，中間沒有黑框'] = [p for p in C if at(*p) not in '.K' and any(at(p[0] + i, p[1] + j) == '.' for i, j in D4)]
        must['黑框跑進內部：內線要改用材質深色'] = [p for p in C if at(*p) == 'K' and not any(at(p[0] + i, p[1] + j) == '.' for i, j in D8)]
        corner = []
        for x, y in C:
            if at(x, y) != 'K': continue
            h = [i for i in (1, -1) if at(x + i, y) == 'K']; v = [j for j in (1, -1) if at(x, y + j) == 'K']
            if len(h) == 1 and len(v) == 1 and at(x + h[0], y + v[0]) != 'K': corner.append((x, y))
        see['黑框的直角轉角：斜線可以只用對角相接，多的那格通常能拿掉'] = corner
    see['沒有同色鄰居的單格：確認是細節（眼睛亮點、釘頭）不是雜訊'] = [p for p in C if at(*p) != '.' and all(at(p[0] + i, p[1] + j) != at(*p) for i, j in D8)]
    see['色塊邊緣單獨凸出一格'] = [(x, y) for x, y in C if at(x, y) not in line | {'.'} and [at(x + i, y + j) for i, j in D4].count(at(x, y)) == 1 and len({at(x + i, y + j) for i, j in D4 if at(x + i, y + j) != at(x, y)}) == 1]
    out = {(x, y) for x, y in C if at(x, y) == '.' and (x in (0, W - 1) or y in (0, H - 1))}; todo = list(out)
    while todo:
        x, y = todo.pop()
        for i, j in D4:
            q = (x + i, y + j)
            if 0 <= q[0] < W and 0 <= q[1] < H and at(*q) == '.' and q not in out: out.add(q); todo.append(q)
    see['被包住的透明洞：確認是真的洞，不是漏畫'] = [p for p in C if at(*p) == '.' and p not in out]
    return {k: v for k, v in must.items() if v}, {k: v for k, v in see.items() if v}, used


def main(name):
    d = os.path.join(HERE, name); m = os.path.join(d, '製作'); J = json.load(open(os.path.join(m, '棟.json'), encoding='utf-8')); W, H = J['size']; pal = J['pal']; err = []
    G = compose([p for f in J['files'] for p in read(os.path.join(m, f + '.txt'), W, H, err)], W, H)
    bad = sorted({c for r in G for c in r} - {'.'} - set(pal))
    if bad: err.append(f'棟.json 的 pal 沒有這些代號：{bad}')
    if err: print('寫錯的地方，先修這些：'); [print('  ', e) for e in err]
    if bad: return 1
    art = image(G, pal); art.save(os.path.join(d, '成品.png')); must, see, used = check(G, J)
    two, st = None, os.path.join(m, '二分.txt')
    if os.path.exists(st):
        e2 = []; T = compose(read(st, W, H, e2), W, H); [print('  二分稿', e) for e in e2]
        if {c for r in T for c in r} <= {'.', 'L', 'D'}:
            two = image(T, STUDY); two.save(os.path.join(d, '二分.png'))
            diff = [(x, y) for y in range(H) for x in range(W) if (T[y][x] == '.') != (G[y][x] == '.')]
            if diff: must['二分稿和成品的剪影不一樣'] = diff
        else: print('  二分稿只能用 L（亮）和 D（暗）')
    else: print('還沒有 製作/二分.txt（交稿前一定要有）')
    k = max(2, 480 // H); ref = Image.open(os.path.join(d, '依據', '原圖裁切.png')).convert('RGBA'); s = H * k / ref.height
    cells = [ref.resize((round(ref.width * s), H * k), Image.LANCZOS)] + [i.resize((W * k, H * k), Image.NEAREST) for i in (two, art) if i] + [art.resize((W * 3, H * 3), Image.NEAREST), art]
    sheet = Image.new('RGBA', (sum(c.width + 16 for c in cells) + 16, H * k + 32), BG); x = 16
    for c in cells: sheet.alpha_composite(c, (x, 16 + H * k - c.height)); x += c.width + 16
    sheet.convert('RGB').save(os.path.join(d, '看稿.png'))
    print(f"{W}×{H}，用了 {len(used)} 色（上限 {J.get('max', 16)}）"); print('沒用到的顏色，請從 pal 拿掉：', sorted(set(pal) - used)) if set(pal) - used else None
    for title, D in (('一定要修', must), ('要自己看過', see)):
        print(f'【{title}】' + ('沒有' if not D else '')); [print(f'  {t}：{len(v)} 處 {v[:30]}') for t, v in D.items()]
    print('看稿.png 由左到右：原圖、二分稿（有寫才有）、成品放大、3 倍、1 倍')
    return 1 if err or must else 0


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) != 2: sys.exit('用法：python 畫圖工具.py 資料夾名稱')
    sys.exit(main(sys.argv[1]))
