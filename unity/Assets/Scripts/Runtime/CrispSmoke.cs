// 2026-12-03：烘好的動畫裡半透明的煙，透明度是一路慢慢變的，放大後看起來像暈開的霧團（關卡火盆上面那團）。
//   載入後把半透明像素的透明度收成 3 段（太淡的直接拿掉），煙變成一塊一塊、邊緣清楚。不透明的火和炭不動。
//   只改一次（動畫資料是共用的）。
using System.Collections.Generic;

namespace ZeroStar
{
    public static class CrispSmoke
    {
        static readonly HashSet<string> done = new HashSet<string>();
        public static Anim Apply(Anim a)
        {
            if (a == null || !done.Add(a.Name)) return a;
            foreach (var f in a.Frames)
            {
                if (f.Color == null) continue;
                var px = f.Color;
                for (int i = 0; i < px.Length; i++)
                {
                    uint c = px[i]; int al = (int)(c >> 24);
                    if (al == 0 || al >= 230) continue;
                    int q = al < 50 ? 0 : al < 140 ? 110 : 190;
                    if (q == 0) { px[i] = 0; continue; }
                    // 顏色也只留 3 種深淺（保留色調）：原本每格深淺都不同，看起來像漸層
                    int r = (int)(c & 255), g = (int)((c >> 8) & 255), b = (int)((c >> 16) & 255);
                    double lum = 0.3 * r + 0.59 * g + 0.11 * b;
                    if (lum > 1)
                    {
                        double t = lum < 75 ? 56 : lum < 130 ? 100 : 150, k = t / lum;
                        r = Clamp(r * k); g = Clamp(g * k); b = Clamp(b * k);
                    }
                    px[i] = (uint)r | ((uint)g << 8) | ((uint)b << 16) | ((uint)q << 24);
                }
            }
            return a;
        }
        static int Clamp(double v) => v < 0 ? 0 : v > 255 ? 255 : (int)(v + 0.5);
    }
}
