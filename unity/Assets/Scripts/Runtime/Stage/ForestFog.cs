// 2-2 濃霧深林的霧（2026-12-15 第 2 章第 2 批，企劃書 8b「霧很濃看不遠，主角的光撥開身邊的霧」）。
//   1. 霧幕：離主角越遠越霧，主角身邊一圈是清的；霧的濃淡分 5 階、用 4×4 網點交錯（像素畫，不是平滑漸層），霧本身慢慢起伏。
//   2. 霧帶：2026-11-17 通過的森林霧圖（Resources/Art/forest/mist.png，540×82）在畫面下半往右慢慢飄，比遊玩層快一點（前景）。
//   光照層（Light）不動：鬼火、藍蘑菇、火把在霧裡還是看得到光暈。
using System;
using System.Collections.Generic;
using PixelFX;
using UnityEngine;

namespace ZeroStar
{
    public static class ForestFog
    {
        static readonly HashSet<string> STAGES = new HashSet<string> { "2-2" };
        public static bool On(string stage) => STAGES.Contains(stage);

        const double R0 = 54, R1 = 170, MAX = 0.72;  // 清的半徑、全霧的距離、最濃的程度
        const int FR = 104, FG = 124, FB = 156;        // 霧的顏色（灰藍，跟森林霧圖同色系，暗一點才不會整片發白）
        const int STEPS = 8;                           // 霧的濃淡分 8 階（階數少的話網點太粗，像紗窗）
        static readonly int[] BAY = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
        static uint[] mist; static int mw, mh;

        static void LoadMist()
        {
            if (mist != null) return;
            var t = Resources.Load<Texture2D>("Art/forest/mist");
            if (t == null || !t.isReadable) { mist = new uint[0]; return; }
            var c = t.GetPixels32(); mw = t.width; mh = t.height; mist = new uint[mw * mh];
            for (int y = 0; y < mh; y++) for (int x = 0; x < mw; x++)
            {
                var q = c[(mh - 1 - y) * mw + x];
                if (q.a > 0) mist[y * mw + x] = 0xff000000u | ((uint)q.b << 16) | ((uint)q.g << 8) | q.r;
            }
        }

        static uint Mix(uint c, int r, int g, int b, double a)
        {
            int cr = (int)(c & 255), cg = (int)((c >> 8) & 255), cb = (int)((c >> 16) & 255);
            cr += (int)((r - cr) * a); cg += (int)((g - cg) * a); cb += (int)((b - cb) * a);
            return 0xff000000u | ((uint)cb << 16) | ((uint)cg << 8) | (uint)cr;
        }

        /// (px, py)＝主角身體中心（世界座標）；t＝場景時間（秒）
        public static void Draw(Frame f, double px, double py, double t)
        {
            LoadMist();
            int W = f.W, H = f.H; var col = f.Color; var light = f.Light;
            double sx = px - f.Ox, sy = py - f.Oy;
            for (int y = 0; y < H; y++)
            {
                double dy = (y - sy) * 1.25, wy = y + f.Oy;
                for (int x = 0; x < W; x++)
                {
                    double dx = x - sx, d = Math.Sqrt(dx * dx + dy * dy);
                    if (d <= R0) continue;
                    double k = Math.Min(1, (d - R0) / (R1 - R0)); k = k * k * (3 - 2 * k);
                    // 霧本身慢慢起伏（世界座標，跟著場景走，不是黏在畫面上）
                    double wx = x + f.Ox, wave = 0.86 + 0.14 * Math.Sin(wx * 0.031 + t * 0.35) * Math.Cos(wy * 0.047 - t * 0.21);
                    double a = k * MAX * wave;
                    // 5 階＋網點：a 落在兩階之間時，照 4×4 網點決定取上一階還是下一階
                    double lv = a * STEPS, fl = Math.Floor(lv);
                    if (lv - fl > (BAY[((y & 3) << 2) | (x & 3)] + 0.5) / 16) fl++;
                    if (fl <= 0) continue;
                    int i = y * W + x; double fa = fl / STEPS;
                    col[i] = Mix(col[i], FR, FG, FB, fa);
                    // 光照層也跟著被霧吃掉一部分（不然主角身上那團光的方形範圍會在霧上浮出一個框）；發光的東西還留一點光暈
                    uint L = light[i];
                    if (L != 0) { double kk = 1 - fa * 0.8; light[i] = (L & 0xff000000u) | ((uint)(((L >> 16) & 255) * kk) << 16) | ((uint)(((L >> 8) & 255) * kk) << 8) | (uint)((L & 255) * kk); }
                }
            }
            // 霧帶：畫面下半，往右飄（比遊玩層快一點），半透明疊上去
            if (mist.Length == 0) return;
            int top = H - mh + 14, ox = (int)Math.Floor(f.Ox * 1.2 - t * 9);
            for (int y = 0; y < mh; y++)
            {
                int Y = top + y; if (Y < 0 || Y >= H) continue;
                for (int x = 0; x < W; x++)
                {
                    int mx = ((x + ox) % mw + mw) % mw; uint m = mist[y * mw + mx]; if (m == 0) continue;
                    int i = Y * W + x;
                    double dd = Math.Sqrt((x - sx) * (x - sx) + (Y - sy) * (Y - sy) * 1.56), near = 0.26 * Math.Max(0.3, Math.Min(1, (dd - 16) / 50));   // 主角身邊的霧帶淡一點（圓的、慢慢變），不擋住自己
                    col[i] = Mix(col[i], (int)(m & 255), (int)((m >> 8) & 255), (int)((m >> 16) & 255), near);
                }
            }
        }
    }
}
