// 碎星鎮的「地面」與「受雨的頂面」（Unity 版自己的）。scene-fx skill §4e。
// 擴大後的碎星鎮有四層（街道、中層石台地、上層觀星台／樹屋、地下），地面不再只有第 FLOOR 列：
//  1. 地面（Floors）：照碰撞資料（實心方塊、平台的上緣），積水和地面積雪鋪在上面。
//     只收畫出來是平的、夠寬、在天空下的（地下水道不算；看不到的牆、還沒蓋的擋路不算；吊橋先不算）。
//  2. 受雨的頂面（Top）：在街上和在上層看到的是兩張不同的城鎮圖（上層的擺設在街上時不畫），
//     所以分兩層找：街道那層只看街道圖（吊橋、石台地不會擋到街上的屋頂），上層那層看完整的圖。每一欄最多兩個頂面。
using System;
using System.Collections.Generic;

namespace ZeroStar
{
    public static class TownFloors
    {
        static int FLOOR => TownArt.FLOOR;
        static int TOWN_W => TownArt.TOWN_W; static int H => TownArt.H;

        public struct Floor { public int x0, x1, y; public bool street; }
        /// 有積水、積雪的地面（y＝最上面那一列畫出來的地面）
        public static readonly List<Floor> All = new List<Floor>();
        static int[][] colFloors = new int[0][];   // 每一欄有哪些地面（y，由上往下）
        static readonly int[] none = new int[0];

        /// 街道層與上層：每一欄受雨的頂面（-1＝沒有）
        public static int[] TopStreet, TopUpper;
        static uint[] main, street;
        /// 這一格屬於上層（只有在上層時看得到）
        public static bool Upper(int k) => street != null && main[k] != street[k];
        /// 這一格屬於上層 → 用完整的圖；屬於街道 → 用街道圖（判斷擋不擋雨用）
        public static uint[] ArrayFor(bool upper) => upper || street == null ? main : street;

        public static int[] At(int x) => x >= 0 && x < colFloors.Length ? colFloors[x] : none;
        /// 會積雪的地面：At(x)＋平的吊橋踏面（木板有縫，只積雪不積水）
        public static int[] SnowAt(int x) => x >= 0 && x < colSnow.Length ? colSnow[x] : none;
        static int[][] colSnow = new int[0][];
        /// (x, y) 附近（上下 2 格內）有沒有地面；有就回傳地面的 y
        public static int FloorNear(int x, int y)
        {
            foreach (int f in At(x)) if (Math.Abs(f - y) <= 2) return f;
            return int.MinValue;
        }

        public static void Build(uint[] mainLayer, WorldComposition layout)
        {
            main = mainLayer; street = TownArt.StreetMain;
            All.Clear();
            bool Solid(int x, int y) => x >= 0 && x < TOWN_W && y >= 0 && y < H && main[y * TOWN_W + x] != 0;
            var level = TownArt.Level(layout);
            var spans = new List<(int x0, int x1, int y)>();
            foreach (var r in level.Solids) spans.Add(((int)r.X, (int)(r.X + r.W), (int)r.Y));
            foreach (var p in level.Platforms) if (p.Deck == null) spans.Add(((int)p.X, (int)(p.X + p.W), (int)p.Y));
            foreach (var (sx0, sx1, sy) in spans)
            {
                int x0 = Math.Max(TownArt.WALL, sx0), x1 = Math.Min(TOWN_W - TownArt.WALL, sx1);
                if (x1 - x0 < 16 || sy < 4 || sy > FLOOR) continue;   // 太窄、牆、地下水道
                // 畫出來的地面：每一欄從碰撞上緣往上 3 格開始找第一個不透明的格子，取最多的那一列
                var count = new Dictionary<int, int>(); int solid = 0;
                for (int x = x0; x < x1; x++)
                    for (int y = sy - 3; y <= sy + 3; y++) if (Solid(x, y)) { count[y] = count.TryGetValue(y, out int c) ? c + 1 : 1; solid++; break; }
                if (solid < (x1 - x0) * 0.8) continue;   // 看不到的擋路、還沒蓋的
                int fy = sy, best = -1; foreach (var kv in count) if (kv.Value > best) { best = kv.Value; fy = kv.Key; }
                if (sy == FLOOR) fy = FLOOR;   // 街道：草葉凸出地面，照原本的第 FLOOR 列（跟擴建前一樣）
                All.Add(new Floor { x0 = x0, x1 = x1, y = fy, street = fy >= FLOOR - 4 });
            }
            // 同一列重疊的合併成一段
            All.Sort((a, b) => a.y != b.y ? a.y.CompareTo(b.y) : a.x0.CompareTo(b.x0));
            for (int i = All.Count - 1; i > 0; i--)
            {
                var a = All[i - 1]; var b = All[i];
                if (a.y == b.y && b.x0 <= a.x1) { a.x1 = Math.Max(a.x1, b.x1); All[i - 1] = a; All.RemoveAt(i); }
            }
            // 每一欄：地面那一列畫的真的是地面才算（上層地面在房子後面時，那一列是屋頂，不能在屋頂上鋪雪、積水）。
            // 地面最上面兩列常見的顏色（出現在 3% 以上的欄）＝地面的顏色；街道照舊每一欄都算（房子蓋在草皮後面）
            var lists = new List<int>[TOWN_W];
            var painted = layout == null ? new List<(int x, int y, int w, int h, Func<int, int, uint> art)>() : new List<(int x, int y, int w, int h, Func<int, int, uint> art)>(layout.PaintedFloors());
            foreach (var f in All)
            {
                var freq = new Dictionary<uint, int>();
                // 上面三列也常出現的顏色不算（屋頂蓋在地面那一列上時，屋頂的顏色往上也一直有）
                var above = new Dictionary<uint, int>();
                for (int x = f.x0; x < f.x1; x++)
                {
                    for (int y = f.y; y <= f.y + 1 && y < H; y++) { uint c = main[y * TOWN_W + x]; if (c != 0) freq[c] = freq.TryGetValue(c, out int n) ? n + 1 : 1; }
                    for (int y = Math.Max(0, f.y - 3); y < f.y; y++) { uint c = main[y * TOWN_W + x]; if (c != 0) above[c] = above.TryGetValue(c, out int n) ? n + 1 : 1; }
                }
                foreach (var kv in above) if (freq.TryGetValue(kv.Key, out int fv) && kv.Value * 2 > fv) freq[kv.Key] = 0;
                int need = Math.Max(2, (f.x1 - f.x0) * 3 / 100);
                var good = new bool[f.x1 - f.x0]; var exact = new bool[good.Length];
                for (int x = f.x0; x < f.x1; x++)
                {
                    bool ok = f.street;
                    // 畫出來的地面擺設：照它自己的圖比對，那一欄最上面兩列還是地面自己的顏色才算（最準）
                    foreach (var p in painted)
                    {
                        if (ok || x < p.x || x >= p.x + p.w || f.y < p.y || f.y + 1 >= p.y + p.h) continue;
                        exact[x - f.x0] = true;
                        for (int y = f.y; y <= f.y + 1 && !ok; y++) { uint a = p.art(x - p.x, y - p.y); ok = a != 0 && main[y * TOWN_W + x] == a; }
                    }
                    if (!exact[x - f.x0])   // 沒有擺設的圖可比：照顏色猜
                        for (int y = f.y; y <= f.y + 1 && y < H && !ok; y++) { uint c = main[y * TOWN_W + x]; ok = c != 0 && freq.TryGetValue(c, out int n2) && n2 >= need; }
                    good[x - f.x0] = ok;
                }
                // 照顏色猜的：兩邊都是地面、中間不到 24 格的缺口補起來（地面的石板跟房子底座有些顏色一樣）；整片屋頂蓋住的遠比這寬
                for (int i = 0; i < good.Length; i++)
                {
                    if (good[i]) continue;
                    int j = i; while (j < good.Length && !good[j]) j++;
                    bool guessed = true; for (int q = i; q < j; q++) if (exact[q]) guessed = false;
                    if (guessed && i > 0 && j < good.Length && j - i <= 24) for (int q = i; q < j; q++) good[q] = true;
                    i = j;
                }
                for (int x = f.x0; x < f.x1; x++) if (good[x - f.x0]) (lists[x] ?? (lists[x] = new List<int>())).Add(f.y);
            }
            colFloors = new int[TOWN_W][];
            for (int x = 0; x < TOWN_W; x++) colFloors[x] = lists[x] == null ? none : lists[x].ToArray();

            // 受雨的頂面：街道層只看街道圖；上層看完整的圖，第一個不透明的是街道的格子＝這一欄上層沒有東西淋得到雨
            TopStreet = new int[TOWN_W]; TopUpper = new int[TOWN_W];
            var sArr = ArrayFor(false);
            for (int x = 0; x < TOWN_W; x++)
            {
                TopStreet[x] = TopUpper[x] = -1;
                for (int y = 0; y < FLOOR - 6; y++) if (sArr[y * TOWN_W + x] != 0) { TopStreet[x] = y; break; }
                if (street == null) continue;
                for (int y = 0; y < FLOOR - 6; y++)
                {
                    int k = y * TOWN_W + x; if (main[k] == 0) continue;
                    if (Upper(k)) TopUpper[x] = y;
                    break;
                }
            }
 // 吊橋（2026-12-01 換成平的三段零件）：踏面平的就積雪；每一欄踏面那一列真的有木板才算
            var snowLists = new List<int>[TOWN_W]; int bridges = 0;
            foreach (var p in level.Platforms)
            {
                if (p.Deck == null) continue;
                bool flat = true; foreach (double d in p.Deck) if (Math.Abs(d) > 0.5) { flat = false; break; }
                if (!flat) continue;
                int x0 = Math.Max(0, (int)p.X), x1 = Math.Min(TOWN_W, (int)(p.X + p.W)), sy = (int)p.Y;
                var cnt = new Dictionary<int, int>();
                for (int x = x0; x < x1; x++) for (int y = sy - 3; y <= sy + 3; y++) if (Solid(x, y)) { cnt[y] = cnt.TryGetValue(y, out int c) ? c + 1 : 1; break; }
                if (cnt.Count == 0) continue;
                int fy = sy, best = -1; foreach (var kv in cnt) if (kv.Value > best) { best = kv.Value; fy = kv.Key; }
                for (int x = x0; x < x1; x++) if (Solid(x, fy)) (snowLists[x] ?? (snowLists[x] = new List<int>())).Add(fy);
                bridges++;
            }
            colSnow = new int[TOWN_W][];
            for (int x = 0; x < TOWN_W; x++)
            {
                if (snowLists[x] == null) { colSnow[x] = colFloors[x]; continue; }
                snowLists[x].AddRange(colFloors[x]); colSnow[x] = snowLists[x].ToArray();
            }
            if (TownRainHits.DebugLog) UnityEngine.Debug.Log($"[TownFloors] 吊橋踏面 {bridges} 座");
            if (TownRainHits.DebugLog) UnityEngine.Debug.Log("[TownFloors] 地面 " + string.Join("、", All.ConvertAll(f => $"{f.x0}～{f.x1}@{f.y}")));
        }
    }
}
