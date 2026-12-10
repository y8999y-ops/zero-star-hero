using System;
// 關卡、城鎮物件的通過圖（2026-12-01，使用者：「把你用程式畫的靜態美術都改掉」；原圖 art/1-參考原圖/replace，照 pixel-redraw 讀回，
//   art/3-已通過/objects ＝ Resources/Art/objects/<名稱>.png）。原本 FeatureArt、StageArt、Props、Hazards、Scenery、TownActivityArt 用程式一格一格畫，
//   現在先試著貼圖：Draw 回傳 false（沒有這張圖）時，呼叫端照舊用程式畫。
// 錨點：(x, y)＝物件底邊的中間（跟原本各個 Draw 的 x, y 一樣）。glow：亮的格子（金、青、火光）也寫進光照層，晚上看得到。
using System.Collections.Generic;
using PixelFX;
using UnityEngine;

namespace ZeroStar
{
    public static class ObjArt
    {
        sealed class Pic { public int W, H; public uint[] Px; }
        static readonly Dictionary<string, Pic> cache = new Dictionary<string, Pic>();

        static Pic Load(string name)
        {
            if (cache.TryGetValue(name, out var p)) return p;
            var t = Resources.Load<Texture2D>("Art/objects/" + name);
            if (t && t.isReadable)
            {
                var c = t.GetPixels32(); p = new Pic { W = t.width, H = t.height, Px = new uint[t.width * t.height] };
                for (int y = 0; y < t.height; y++) for (int x = 0; x < t.width; x++)
                {
                    var q = c[(t.height - 1 - y) * t.width + x];
                    if (q.a > 0) p.Px[y * t.width + x] = 0xff000000u | ((uint)q.b << 16) | ((uint)q.g << 8) | q.r;
                }
            }
            cache[name] = p; return p;
        }

        public static bool Has(string name) => Load(name) != null;
        public static int Width(string name) => Load(name)?.W ?? 0;
        public static int Height(string name) => Load(name)?.H ?? 0;

        static bool Bright(uint c)
        {
            int r = (int)(c & 255), g = (int)((c >> 8) & 255), b = (int)((c >> 16) & 255);
            int mx = Mathf.Max(r, Mathf.Max(g, b)), mn = Mathf.Min(r, Mathf.Min(g, b));
            return mx > 200 && mx - mn > 70;   // 亮而且有彩度（金、青、火光）；白、灰不算
        }

        /// 貼圖：底邊中間在 (x, y)。clipTop：只畫 y 大於等於這個值的列（封印門往上收進去用）；alpha 0～1 以下的格子跳過（淡出）
        public static bool Draw(Frame frame, string name, double x, double y, bool glow = false, double clipTop = double.MinValue, bool flip = false)
            => DrawRows(frame, name, x, y, -1, 0, 0, glow, clipTop, flip);
        /// 拉高到 h 格：多出來的高度重複原圖的第 b0～b1-1 列（例如封印門頂上那塊石磚）
        public static bool DrawTall(Frame frame, string name, double x, double y, int h, int b0, int b1, bool glow = false, double clipTop = double.MinValue)
            => DrawRows(frame, name, x, y, h, b0, b1, glow, clipTop, false);
        static bool DrawRows(Frame frame, string name, double x, double y, int h, int b0, int b1, bool glow, double clipTop, bool flip)
        {
            var p = Load(name); if (p == null) return false;
            int H = h < p.H ? p.H : h, extra = H - p.H, band = Math.Max(1, b1 - b0);
            int x0 = (int)Pf.Round(x - p.W / 2.0) - frame.Ox, y0 = (int)Pf.Round(y - H) - frame.Oy, ct = clipTop == double.MinValue ? int.MinValue : (int)Pf.Round(clipTop) - frame.Oy;
            for (int r = 0; r < H; r++)
            {
                int Y = y0 + r; if (Y < 0 || Y >= frame.H || Y < ct) continue;
                int j = extra == 0 || r < b0 ? r : r < b1 + extra ? b0 + (r - b0) % band : r - extra;
                for (int i = 0; i < p.W; i++)
                {
                    uint c = p.Px[j * p.W + (flip ? p.W - 1 - i : i)]; if (c == 0) continue;
                    int X = x0 + i; if (X < 0 || X >= frame.W) continue;
                    int k = Y * frame.W + X; frame.Color[k] = c;
                    if (glow && Bright(c)) frame.Light[k] = c;
                }
            }
            return true;
        }

        /// 跟場景光一起畫（Props 的木箱、垃圾堆、小水晶）：lv＝畫布座標的亮度（跟原本程式畫的色階一樣吃光），暗的地方壓暗一半
        public static bool DrawLit(Frame frame, float[] lv, string name, double x, double y, bool glow = false)
        {
            var p = Load(name); if (p == null) return false;
            int x0 = (int)Pf.Round(x - p.W / 2.0) - frame.Ox, y0 = (int)Pf.Round(y - p.H) - frame.Oy;
            for (int j = 0; j < p.H; j++)
            {
                int Y = y0 + j; if (Y < 0 || Y >= frame.H) continue;
                for (int i = 0; i < p.W; i++)
                {
                    uint c = p.Px[j * p.W + i]; if (c == 0) continue;
                    int X = x0 + i; if (X < 0 || X >= frame.W) continue;
                    int k = Y * frame.W + X; double l = lv != null ? lv[k] : 1, f = glow && Bright(c) ? 1 : Mathf.Clamp((float)(0.5 + 0.45 * l), 0.5f, 1.15f);
                    uint r = (uint)Mathf.Min(255, (c & 255) * (float)f), g = (uint)Mathf.Min(255, ((c >> 8) & 255) * (float)f), b = (uint)Mathf.Min(255, ((c >> 16) & 255) * (float)f);
                    frame.Color[k] = 0xff000000u | (b << 16) | (g << 8) | r;
                    if (glow && Bright(c)) frame.Light[k] = c;
                }
            }
            return true;
        }
    }
}
