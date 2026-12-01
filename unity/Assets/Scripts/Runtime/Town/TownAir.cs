// 碎星鎮上層的空氣感（Unity 版自己的）。scene-fx skill §4g。
//  1. 風（Wind）：鏡頭越高風越大（街道 0，最上層 1），雨越斜、雪飄得越橫。跟著時間慢慢變，爬梯子時雨雪不會突然換方向。
//  2. 層和層之間飄的霧（DrawMist）：爬到上層往下看，街道屋頂和中層石台地之間、中層和上層之間有一條條慢慢飄的霧；
//     只蓋在背景上（建築、平台、地面在霧前面），晚上偏藍偏暗。分幾階加 4×4 抖動，是像素的霧不是糊的漸層。
// 效能：霧的雜訊先算在粗格子上（28×6 格一個值），每格只內插、查表；畫面切 8 段同時算。
using System;
using PixelFX;

namespace ZeroStar
{
    public static class TownAir
    {
        static int FLOOR => TownArt.FLOOR;
        static double wind = -1, lastT = -1;
        /// 現在的風（0～1），每格由 DrawMist 更新
        public static double Wind => Math.Max(0, wind);
        /// 這個鏡頭該有多大的風：畫面中間在街道（FLOOR-76）＝0，往上 256 格＝1
        static double Target(Frame f) => Math.Max(0, Math.Min(1, (FLOOR - 76 - (f.Oy + f.H * 0.5)) / 256.0));
        /// 雨、雪用：還沒更新過就直接照鏡頭算
        public static double WindK(Frame f) => wind < 0 ? Target(f) : wind;
        public static void Reset() { wind = -1; lastT = -1; }
        /// 開發用：false＝不畫霧（截圖比較）
        public static bool MistOn = true;

        static double Hash(int i, int s) { unchecked { uint h = (uint)(i * 374761393 + s * 668265263); h = (h ^ (h >> 13)) * 1274126177; h ^= h >> 16; return (h & 0xffffff) / 16777216.0; } }
        static readonly int[] BAYER = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
        static double[] grid = new double[0];

        /// 場景畫完、天氣遮罩之前叫（角色、雨雪畫在霧前面）。elevated＝上層顯示的程度（在街上＝0），day＝白天程度
        public static void DrawMist(Frame frame, double time, double elevated, double day)
        {
            double dt = lastT < 0 ? 0 : Math.Max(0, Math.Min(0.1, time - lastT)); lastT = time;
            double target = Target(frame);
            wind = wind < 0 ? target : wind + (target - wind) * Math.Min(1, dt * 0.8);   // 慢慢跟上
            if (!MistOn || elevated <= 0.02 || TownArt.StreetMain == null) return;   // 沒有擴建（只有一條街）不畫
            var main = TownFloors.ArrayFor(true); if (main == null) return;
            int W = frame.W, Hh = frame.H, cx = frame.Ox, cy = frame.Oy, TW = TownArt.TOWN_W, TH = TownArt.H;
            // 霧帶（世界 y）：街道屋頂和中層之間、中層和上層之間
            double Band(double wy) { double a = (wy - 362) / 34, b = (wy - 214) / 24; return Math.Min(1, Math.Exp(-a * a) + Math.Exp(-b * b)); }
            // 粗格子的雜訊：16×8 一格，往風的方向飄
            const int GX = 28, GY = 6;   // 橫的長、直的扁：一條條的霧
            int gw = W / GX + 3, gh = Hh / GY + 3;
            if (grid.Length < gw * gh) grid = new double[gw * gh];
            double drift = time * (5 + 14 * Wind);
            int gx0 = (int)Math.Floor((cx + drift) / GX), gy0 = (int)Math.Floor((double)cy / GY);
            for (int j = 0; j < gh; j++) for (int i = 0; i < gw; i++)
            {
                int ix = gx0 + i, iy = gy0 + j;
                double n = Hash(ix * 7 + iy * 131, 61) * 0.55 + Hash((ix >> 2) * 13 + (iy >> 1) * 197, 62) * 0.45;   // 小塊＋大塊
                grid[j * gw + i] = n;
            }
            double fx0 = (cx + drift) / GX - gx0, fy0 = (double)cy / GY - gy0;
            double nightK = 1 - day;
            double mr = 218 - 150 * nightK, mg = 226 - 150 * nightK, mb = 238 - 124 * nightK;   // 白天淡灰白、晚上暗藍
            double aMax = 0.3 * elevated;
            var C = frame.Color;
            const int BANDS = 8; int per = (Hh + BANDS - 1) / BANDS;
            Par.For(BANDS, band =>
            {
                for (int y = band * per, ye = Math.Min(Hh, y + per); y < ye; y++)
                {
                    int wy = y + cy; if (wy < 0 || wy >= TH) continue;
                    double prof = Band(wy); if (prof < 0.05) continue;
                    double gyf = fy0 + (double)y / GY; int gj = (int)gyf; double ty = gyf - gj; ty = ty * ty * (3 - 2 * ty);
                    int row = y * W, wrow = wy * TW;
                    for (int x = 0; x < W; x++)
                    {
                        int wx = x + cx; if (wx < 0 || wx >= TW) continue;
                        if (main[wrow + wx] != 0) continue;   // 建築、平台、地面在霧前面
                        double gxf = fx0 + (double)x / GX; int gi = (int)gxf; double tx = gxf - gi; tx = tx * tx * (3 - 2 * tx);
                        int g = gj * gw + gi;
                        double a0 = grid[g] + (grid[g + 1] - grid[g]) * tx, a1 = grid[g + gw] + (grid[g + gw + 1] - grid[g + gw]) * tx;
                        double d = (a0 + (a1 - a0) * ty) * prof - 0.38; if (d <= 0) continue;   // 門檻高一點：一塊一塊，不是整片
                        double a = Math.Min(1, d * 2.6) + (BAYER[(y & 3) * 4 + (x & 3)] / 16.0 - 0.5) * 0.18;
                        a = Math.Floor(Math.Max(0, a) * 4) / 4 * aMax; if (a <= 0) continue;   // 四階
                        uint c = C[row + x];
                        double r = (c & 255) + (mr - (c & 255)) * a, gg = ((c >> 8) & 255) + (mg - ((c >> 8) & 255)) * a, b = ((c >> 16) & 255) + (mb - ((c >> 16) & 255)) * a;
                        C[row + x] = (c & 0xff000000u) | ((uint)b << 16) | ((uint)gg << 8) | (uint)r;
                    }
                }
            });
        }
    }
}
