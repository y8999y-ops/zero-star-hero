// 碎星鎮擴建的新建築晚上的光（Unity 版自己的）。scene-fx skill §8。
// 舊的公會、旅館、工坊的光是烘焙在城鎮資料裡的（TownArt.LIGHTS）；擴建的建築沒有，在這裡一棟一棟標：
// 位置是建築圖裡的座標（左上角＝0,0），跟著 TownStructure 找到的位置走（建築被擺放工具移動、同一棟放兩次都會跟著）。
// 只標「看起來本來就會亮的地方」：點著燈的窗戶、門燈、鐘面、發光的星星和水晶。玻璃是藍色的窗戶不標。
// 光暈（DrawGlow）：場景的光只照在物件上、混得很淡，窗戶旁邊的空氣看不出亮；晚上每個光源（舊街的路燈、店家也算）
//   另外在畫面上加一圈暖色的柔光，連天空、背景都亮一點（Ori 那種燈在霧裡暈開的感覺）。分成幾階，不會糊成漸層。
using System;
using System.Collections.Generic;
using PixelFX;

namespace ZeroStar
{
    public static class TownNightLights
    {
        const string WARM = "#ffdc93", CANDLE = "#ffc870", STAR = "#ffd27a", CLOCK = "#fff0c8";
        static readonly Dictionary<string, (int x, int y, double r, double lv, string col)[]> LIGHTS = new Dictionary<string, (int, int, double, double, string)[]>
        {
            ["gate"] = new[] { (77, 95, 22.0, 0.5, CANDLE) },                                         // 拱門裡掛的燈
            ["plaza"] = new[] { (90, 16, 46.0, 0.85, STAR), (90, 84, 16.0, 0.4, STAR) },             // 噴水池頂上的星星、池子上的小星星
            ["bell-tower"] = new[] { (43, 170, 36.0, 0.75, CLOCK), (43, 60, 16.0, 0.5, WARM), (32, 207, 18.0, 0.55, WARM), (59, 237, 18.0, 0.55, WARM), (28, 277, 18.0, 0.55, WARM) },   // 鐘面、尖頂小窗、三扇窗
            ["mayor"] = new[] { (74, 56, 42.0, 0.8, WARM), (24, 79, 20.0, 0.55, WARM), (132, 79, 20.0, 0.55, WARM), (174, 69, 20.0, 0.55, WARM), (174, 102, 20.0, 0.55, WARM), (26, 127, 20.0, 0.55, WARM), (74, 106, 28.0, 0.9, CANDLE) },   // 大圓窗、五扇窗、門口的燈
            ["big-tree"] = new[] { (157, 118, 24.0, 0.6, WARM), (73, 203, 22.0, 0.55, WARM), (118, 203, 22.0, 0.55, WARM) },   // 兩間樹屋的窗
            ["house-b"] = new[] { (6, 92, 24.0, 0.8, CANDLE) },                                     // 牆上的燈
            ["house-c"] = new[] { (66, 73, 26.0, 0.8, CANDLE) },                                    // 傘下的兩盞燈
            ["star-wreck"] = new[] { (64, 32, 72.0, 0.55, STAR), (23, 75, 30.0, 0.4, STAR) },       // 墜星殘骸的水晶
        };

        /// 比街上的路燈亮一點：窗戶的光暈要看得出來（路燈本身有畫亮的燈頭，窗戶只有窗格）
        public static double Gain = 1.3;
        /// 把找到的建築的光加進清單（dl＝晚上多亮，跟其他光源一樣）
        public static void Append(List<LightSrc> list, double dl)
        {
            foreach (var p in TownStructure.Placed)
            {
                if (!LIGHTS.TryGetValue(p.name, out var ls)) continue;
                foreach (var l in ls) list.Add(new LightSrc(p.x + l.x, p.y + l.y, l.r, l.lv * Gain * dl, l.col));
            }
        }

        static readonly Dictionary<string, uint> colCache = new Dictionary<string, uint>();
        /// 晚上的光暈：場景畫完、天氣遮罩開始之前叫（角色、雨畫在光暈前面）。night＝晚上程度 0～1
        /// 開發用：光暈花了多少時間（截圖工具印出來）
        public static double GlowMs; public static int GlowCalls; public static readonly List<double> GlowTimes = new List<double>();
        public static void DrawGlow(Frame frame, List<LightSrc> lights, double night, double elevated)
        {
            if (night < 0.05) return;
            var sw = System.Diagnostics.Stopwatch.StartNew();
            try { Glow(frame, lights, night, elevated); } finally { GlowMs += sw.Elapsed.TotalMilliseconds; GlowCalls++; if (GlowTimes.Count < 4096) GlowTimes.Add(sw.Elapsed.TotalMilliseconds); }
        }
        static readonly Dictionary<long, double[]> lutCache = new Dictionary<long, double[]>();
        static readonly List<(int sx, int sy, int ir, double[] lut, double r, double g, double b)> vis = new List<(int, int, int, double[], double, double, double)>();
        static void Glow(Frame frame, List<LightSrc> lights, double night, double elevated)
        {
            int W = frame.W, Hh = frame.H, cx = frame.Ox, cy = frame.Oy; var C = frame.Color;
            vis.Clear();
            foreach (var L in lights)
            {
                if (L.Par != 1 || L.Lv <= 0.02 || L.R > 90 || L.R < 14) continue;          // 遠景的大星星（有視差）、太大的、燈串的小燈泡不做
                double R = Math.Min(L.R * 0.8, 44), k0 = Math.Min(0.42, 0.24 * L.Lv) * night;
                int sx = (int)Math.Round(L.X) - cx, sy = (int)Math.Round(L.Y) - cy, ir = (int)Math.Ceiling(R * 0.67);   // 再外面亮度是 0（第一階在 0.66 倍半徑）
                if (sx + ir < 0 || sx - ir >= W || sy + ir < 0 || sy - ir >= Hh) continue;
                if (!TownArt.WeatherSurfaceVisible((int)L.X, (int)L.Y, elevated)) continue;  // 在街上時看不到的上層建築
                // 每個距離²的亮度先算好（不用每格開根號）；同樣大小、亮度的光共用一張
                long key = ((long)Math.Round(R * 8) << 20) | (long)Math.Round(k0 * 1000);
                if (!lutCache.TryGetValue(key, out var lut))
                {
                    if (lutCache.Count > 256) lutCache.Clear();
                    lut = new double[ir * ir + 1];
                    for (int q = 0; q < lut.Length; q++) { double d = Math.Sqrt(q) / R; lut[q] = d >= 1 ? 0 : Math.Floor((1 - d) * (1 - d) * (1 - d * 0.5) * 12) / 12 * k0; }   // 十二階：外圈很淡不會看到一條圓邊
                    lutCache[key] = lut;
                }
                string ck = L.Col ?? "#ffdc93";
                if (!colCache.TryGetValue(ck, out uint lc)) colCache[ck] = lc = Col.Hex(ck);
                vis.Add((sx, sy, ir, lut, lc & 255, (lc >> 8) & 255, (lc >> 16) & 255));
            }
            if (vis.Count == 0) return;
            const int BANDS = 8; int per = (Hh + BANDS - 1) / BANDS;
            Par.For(BANDS, band =>
            {
                int ya = band * per, yb = Math.Min(Hh, ya + per);
                foreach (var v in vis)
                {
                    int n2 = v.lut.Length;
                    for (int y = Math.Max(ya, v.sy - v.ir); y < Math.Min(yb, v.sy + v.ir + 1); y++)
                    {
                        int dy2 = (y - v.sy) * (y - v.sy), row = y * W;
                        for (int x = Math.Max(0, v.sx - v.ir); x <= Math.Min(W - 1, v.sx + v.ir); x++)
                        {
                            int q2 = (x - v.sx) * (x - v.sx) + dy2; if (q2 >= n2) continue;
                            double f = v.lut[q2]; if (f <= 0) continue;
                            int i = row + x; uint c = C[i];
                            double r = (c & 255) + v.r * f, g = ((c >> 8) & 255) + v.g * f, b = ((c >> 16) & 255) + v.b * f;
                            C[i] = (c & 0xff000000u) | ((uint)Math.Min(255, b) << 16) | ((uint)Math.Min(255, g) << 8) | (uint)Math.Min(255, r);
                        }
                    }
                }
            });
        }
    }
}
