// 視窗開啟轉場用的門板（工坊的鐵門、旅館的木門）＋卷軸桿。用通過的像素零件拼成整片，放大 2 倍顯示。
using System;
using System.Collections.Generic;
using UnityEngine;

namespace ZeroStar.UI
{
    public static class DoorArt
    {
        static readonly Dictionary<string, Texture2D> made = new Dictionary<string, Texture2D>();

        /// kind：iron（side L／R）、wood、rod；回傳最近點取樣的貼圖
        public static Texture2D Get(string kind, int w, int h, string side = "L")
        {
            string key = $"{kind}{side}{w}x{h}";
            if (made.TryGetValue(key, out var t)) return t;
            var px = kind == "rod" ? Rod(w) : Door(kind, w, h, side);
            int ph = kind == "rod" ? RodH : h;
            t = new Texture2D(w, ph, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp };
            var buf = new Color32[w * ph];
            for (int y = 0; y < ph; y++) for (int x = 0; x < w; x++) buf[(ph - 1 - y) * w + x] = px[y * w + x];
            t.SetPixels32(buf); t.Apply(false);
            return made[key] = t;
        }

        // 2026-12-10：門板改用通過的像素零件（Resources/UIRaw/door-*.bytes，原圖在 art/3-已通過/ui-doors）拼：
        // 鐵門＝素面鐵板鋪底、上中下三條鉚釘鐵條、靠中間那一邊一條直的鐵邊、中間鐵條上一根紅色門閂；右半扇是左半扇左右翻。
        // 木門＝木板鋪底、兩條橫的木撐、上下框、右邊鐵把手。卷軸桿＝木桿中段重複、兩端金頭。外圍包一格黑 #11102e。
        sealed class Pc { public int W, H; public Color32[] Px; }   // 上到下
        static readonly Dictionary<string, Pc> pcs = new Dictionary<string, Pc>();
        static Pc Piece(string n)
        {
            if (pcs.TryGetValue(n, out var p)) return p;
            var t = RawPng.Load("door-" + n); p = new Pc { W = t != null ? t.width : 1, H = t != null ? t.height : 1 };
            p.Px = new Color32[p.W * p.H];
            if (t != null) { var src = t.GetPixels32(); for (int y = 0; y < p.H; y++) for (int x = 0; x < p.W; x++) p.Px[y * p.W + x] = src[(p.H - 1 - y) * p.W + x]; }
            return pcs[n] = p;
        }
        static readonly Color32 OUTL = new Color32(0x11, 0x10, 0x2e, 255);
        sealed class Cv
        {
            public int W, H; public Color32[] Px;
            public Cv(int w, int h) { W = w; H = h; Px = new Color32[w * h]; }
            public void Put(int x, int y, Color32 c) { if (c.a != 0 && x >= 0 && y >= 0 && x < W && y < H) Px[y * W + x] = c; }
            /// 零件的 (sx0..sx1, 全高) 那一段貼到 (x, y)
            public void Blit(Pc p, int x, int y, int sx0 = 0, int sx1 = -1) { if (sx1 < 0) sx1 = p.W; for (int j = 0; j < p.H; j++) for (int i = sx0; i < sx1; i++) Put(x + i - sx0, y + j, p.Px[j * p.W + i]); }
            /// 在 (x0,y0)-(x1,y1) 裡重複鋪
            public void Tile(Pc p, int x0, int y0, int x1, int y1) { for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) Put(x, y, p.Px[((y - y0) % p.H) * p.W + (x - x0) % p.W]); }
            /// 橫條：兩端用整條零件的頭尾 cap 格，中間鋪 mid
            public void Strip(Pc end, Pc mid, int y, int x0, int x1, int cap = 5)
            {
                Tile(mid, x0 + cap, y, x1 - cap, y + mid.H);
                Blit(end, x0, y, 0, cap); Blit(end, x1 - cap, y, end.W - cap, end.W);
            }
            public void Outline() { for (int x = 0; x < W; x++) { Px[x] = OUTL; Px[(H - 1) * W + x] = OUTL; } for (int y = 0; y < H; y++) { Px[y * W] = OUTL; Px[y * W + W - 1] = OUTL; } }
        }

        static Color32[] Door(string kind, int w, int h, string side)
        {
            var c = new Cv(w, h);
            if (kind == "iron")
            {
                Pc top = Piece("iron-top"), bot = Piece("iron-bot"), tm = Piece("iron-top-mid"), bm = Piece("iron-bot-mid"), edge = Piece("iron-edge"), bolt = Piece("iron-bolt");
                c.Tile(Piece("iron-plain"), 0, 0, w, h);
                c.Tile(edge, w - edge.W, top.H, w, h - bot.H);
                int my = h / 2 - top.H / 2;
                c.Strip(top, tm, 0, 0, w); c.Strip(bot, bm, h - bot.H, 0, w); c.Strip(top, tm, my, 0, w);
                c.Blit(bolt, w - bolt.W, my + (top.H - bolt.H) / 2);
                c.Outline();
                if (side == "R") { var f = new Color32[w * h]; for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) f[y * w + x] = c.Px[y * w + (w - 1 - x)]; return f; }
            }
            else
            {
                Pc top = Piece("wood-top"), bot = Piece("wood-bot"), tm = Piece("wood-top-mid"), bm = Piece("wood-bot-mid"), brace = Piece("wood-brace"), handle = Piece("wood-handle");
                c.Tile(Piece("wood-planks"), 0, 0, w, h);
                foreach (double k in new[] { 0.27, 0.73 }) { int by = (int)Math.Round(h * k) - brace.H / 2; c.Tile(brace, 0, by, w, by + brace.H); }
                c.Strip(top, tm, 0, 0, w); c.Strip(bot, bm, h - bot.H, 0, w);
                c.Blit(handle, w - handle.W - 8, h / 2 - handle.H / 2);
                c.Outline();
            }
            return c.Px;
        }
        // 卷軸桿：木桿中段重複＋兩端金頭（高 RodH）
        public const int RodH = 11;
        static Color32[] Rod(int w)
        {
            var c = new Cv(w, RodH); Pc l = Piece("rod-cap-l"), r = Piece("rod-cap-r"), mid = Piece("rod-mid");
            int my = (RodH - mid.H) / 2;
            c.Tile(mid, l.W / 2, my, w - r.W / 2, my + mid.H);
            c.Blit(l, 0, (RodH - l.H) / 2); c.Blit(r, w - r.W, (RodH - r.H) / 2);
            return c.Px;
        }
    }
}
