// 哪些圖在遊戲裡是「重複接起來」用的（2026-12-01，使用者：「原本的沒辦法左右與上下接續」）。
// WorldComposition 對 PaintedGround／PaintedPlatform／PaintedDetail／TownPathArt 會照 stamp.size 重複貼圖：
//   左右：x % (圖寬 - 2×sourceInsetX)，從 sourceInsetX 開始；上下：(y + sourceTop) % 圖高。
// 輸出 Golden/tile-usage.json：每張圖（去重）用在哪幾關、哪個方向有重複、重複的寬高、inset、sourceTop。
// 執行：Unity -batchmode -executeMethod ZeroStar.Tests.TileUsageReport.Run -quit
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEngine;

namespace ZeroStar.Tests
{
    public static class TileUsageReport
    {
        public static void Run()
        {
            var rows = new Dictionary<string, (HashSet<string> stages, bool x, bool y, int inset, int top, int w, int h, int maxW, int maxH, HashSet<string> names)>();
            foreach (var path in AssetDatabase.FindAssets("t:Prefab", new[] { "Assets/Resources/StageLayouts" }).Select(AssetDatabase.GUIDToAssetPath))
            {
                var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(path); string stage = Path.GetFileNameWithoutExtension(path);
                foreach (var s in prefab.GetComponentsInChildren<WorldStamp>(true))
                {
                    if (s.kind != StampKind.PaintedGround && s.kind != StampKind.PaintedPlatform && s.kind != StampKind.PaintedDetail && s.kind != StampKind.TownPathArt) continue;
                    var sr = s.GetComponent<SpriteRenderer>(); if (!sr || !sr.sprite) continue;
                    var r = sr.sprite.rect; int W = (int)r.width, H = (int)r.height;
                    int inset = Mathf.Max(0, Mathf.Min(s.sourceInsetX, (W - 1) / 2)), period = W - inset * 2;
                    bool tx = s.size.x > period, ty = s.size.y + s.sourceTop > H;
                    if (!tx && !ty) continue;
                    string key = AssetDatabase.GetAssetPath(sr.sprite) + "|" + inset + "|" + s.sourceTop;
                    if (!rows.TryGetValue(key, out var e)) e = (new HashSet<string>(), false, false, inset, s.sourceTop, W, H, 0, 0, new HashSet<string>());
                    e.stages.Add(stage); e.names.Add(s.name); e.x |= tx; e.y |= ty; e.maxW = Mathf.Max(e.maxW, s.size.x); e.maxH = Mathf.Max(e.maxH, s.size.y);
                    rows[key] = e;
                }
            }
            // 同一張圖擺好幾份、剛好頭尾相接（x 差圖寬、或 y 差圖高，容許 ±2）也算重複接起來
            foreach (var path in AssetDatabase.FindAssets("t:Prefab", new[] { "Assets/Resources/StageLayouts" }).Select(AssetDatabase.GUIDToAssetPath))
            {
                var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(path); string stage = Path.GetFileNameWithoutExtension(path);
                var all = prefab.GetComponentsInChildren<WorldStamp>(true).Select(s => (s, sr: s.GetComponent<SpriteRenderer>())).Where(t => t.sr && t.sr.sprite).ToList();
                foreach (var g in all.GroupBy(t => t.sr.sprite))
                {
                    var list = g.ToList(); if (list.Count < 2) continue;
                    var r = g.Key.rect; int W = (int)r.width, H = (int)r.height; bool ax = false, ay = false;
                    foreach (var a in list) foreach (var b in list)
                    {
                        if (a.s == b.s) continue;
                        var pa = a.s.Position(prefab.transform); var pb = b.s.Position(prefab.transform);
                        if (Mathf.Abs(pb.y - pa.y) <= 2 && Mathf.Abs(pb.x - pa.x - W) <= 2) ax = true;
                        if (Mathf.Abs(pb.x - pa.x) <= 2 && Mathf.Abs(pb.y - pa.y - H) <= 2) ay = true;
                    }
                    if (!ax && !ay) continue;
                    string key = AssetDatabase.GetAssetPath(g.Key) + "|adjacent";
                    if (!rows.TryGetValue(key, out var e)) e = (new HashSet<string>(), false, false, 0, 0, W, H, W, H, new HashSet<string>());
                    e.stages.Add(stage); foreach (var t in list) e.names.Add(t.s.name); e.x |= ax; e.y |= ay; rows[key] = e;
                }
            }
            var sb = new StringBuilder("[\n");
            foreach (var kv in rows.OrderBy(k => k.Key))
            {
                var e = kv.Value; string sprite = kv.Key.Split('|')[0];
                sb.Append($"  {{\"sprite\":\"{sprite}\",\"stages\":\"{string.Join(",", e.stages)}\",\"names\":\"{string.Join(",", e.names.Take(6))}\",\"x\":{(e.x ? "true" : "false")},\"y\":{(e.y ? "true" : "false")},\"inset\":{e.inset},\"top\":{e.top},\"w\":{e.w},\"h\":{e.h},\"maxW\":{e.maxW},\"maxH\":{e.maxH}}},\n");
            }
            sb.Append("  null\n]\n");
            string dir = Path.GetFullPath(Path.Combine(Application.dataPath, "../Golden")); Directory.CreateDirectory(dir);
            File.WriteAllText(Path.Combine(dir, "tile-usage.json"), sb.ToString());
            Debug.Log($"[TileUsage] {rows.Count} tiled images");
        }
    }
}
