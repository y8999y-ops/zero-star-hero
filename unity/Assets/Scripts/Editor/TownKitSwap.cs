// 碎星鎮：換成「頂端＋中段重複＋底端」三段的零件（2026-12-01，使用者通過 art/2-草稿/kits-look 的新零件）。
// 原本梯子、石柱、鷹架、鐵鍊是一張圖（拉長版或整張重複），疊起來會重複出現繩結、柱頭、底座、接縫黑線。
// 每一個舊的擺放物換成三個 PaintedDetail：頂端（不重複）、中段（上下重複；sourceTop 讓重複從上面開始被切，下面剛好接底端）、底端。
//   三張圖同寬、左右對齊（kit_finish.py 輸出），水平中心對齊舊圖的中心；高度＝舊的擺放物（頂端蓋在原本頂端、底端蓋在原本底端）。
// List()：列出要換的擺放物；Apply()：換掉。碰撞、梯子可爬範圍、平台都不動（那些是別的擺放物）。
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEngine;

namespace ZeroStar.Tests
{
    public static class TownKitSwap
    {
        const string PrefabPath = "Assets/Resources/StageLayouts/town.prefab";
        const string Folder = "Assets/StagePieces/World/TownKits/";
        // 舊圖檔名 → 新零件
        static readonly Dictionary<string, string> Map = new Dictionary<string, string>
        {
            { "rope-ladder", "rope-ladder" }, { "tree-ladder-tile", "wood-ladder" }, 
            { "pillar-moss", "pillar-moss" }, { "pillar-moss-89", "pillar-moss" }, { "pillar-tall", "pillar-tall" }, { "pillar-tall-126", "pillar-tall" },
            { "scaffold", "scaffold" }, { "scaffold-259", "scaffold" }, { "iron-chain", "chain" },
        };

        static IEnumerable<(WorldStamp s, string old, string kit)> Targets(GameObject root)
        {
            foreach (var s in root.GetComponentsInChildren<WorldStamp>(true))
            {
                var sr = s.GetComponent<SpriteRenderer>(); if (!sr || !sr.sprite) continue;
                string n = Path.GetFileNameWithoutExtension(AssetDatabase.GetAssetPath(sr.sprite));
                if (Map.TryGetValue(n, out var kit)) yield return (s, n, kit);
            }
        }

        public static void List()
        {
            var root = AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath); var sb = new StringBuilder();
            foreach (var (s, old, kit) in Targets(root))
            {
                var sr = s.GetComponent<SpriteRenderer>(); var p = s.Position(root.transform);
                sb.AppendLine($"{s.name}\t{s.kind}\t{old}\t{kit}\t{p.x},{p.y}\tsize {s.size.x}x{s.size.y}\tsprite {sr.sprite.rect.width}x{sr.sprite.rect.height}\ttop {s.sourceTop}\tproj {s.townProject}\tpreview {s.townPreview}\tabove {s.aboveStreet}");
            }
            foreach (var s in root.GetComponentsInChildren<WorldStamp>(true).Where(t => t.kind == StampKind.TownBridge))
            {
                var sr = s.GetComponent<SpriteRenderer>(); var p = s.Position(root.transform);
                sb.AppendLine($"{s.name}\tTownBridge\t{(sr && sr.sprite ? sr.sprite.name : "-")}\t\t{p.x},{p.y}\tsize {s.size.x}x{s.size.y}\tproj {s.townProject}");
            }
            File.WriteAllText(Path.GetFullPath(Path.Combine(Application.dataPath, "../Golden/town-kits.txt")), sb.ToString());
            Debug.Log("[TownKitSwap] listed");
        }

        static Sprite Import(string path)
        {
            AssetDatabase.ImportAsset(path);
            var imp = (TextureImporter)AssetImporter.GetAtPath(path);
            imp.textureType = TextureImporterType.Sprite; imp.spriteImportMode = SpriteImportMode.Single;
            imp.spritePixelsPerUnit = 1; imp.isReadable = true; imp.mipmapEnabled = false; imp.filterMode = FilterMode.Point;
            imp.alphaIsTransparency = false; imp.textureCompression = TextureImporterCompression.Uncompressed;
            var st = new TextureImporterSettings(); imp.ReadTextureSettings(st); st.spriteAlignment = (int)SpriteAlignment.TopLeft; st.spriteMeshType = SpriteMeshType.FullRect; imp.SetTextureSettings(st);
            imp.SaveAndReimport();
            var sp = AssetDatabase.LoadAssetAtPath<Sprite>(path); if (!sp) throw new System.Exception("讀不到 " + path);
            return sp;
        }

        /// 樹根那段梯子（接到地面的繩梯）是從大樹原圖自己畫的梯子抽出來的延長段，跟大樹的梯子一模一樣才接得起來 → 換回原本的 tree-ladder-ext
        public static void RestoreTreeExt()
        {
            var ext = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/StagePieces/World/TownExpansion/tree-ladder-ext.png");
            var root = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                var parts = root.GetComponentsInChildren<WorldStamp>(true).Where(t => t.name.StartsWith("接到地面的繩梯-")).ToList();
                if (parts.Count == 0) throw new System.Exception("找不到 接到地面的繩梯-*");
                var keep = parts[0]; foreach (var t in parts.Skip(1)) Object.DestroyImmediate(t.gameObject);
                keep.name = "接到地面的繩梯"; keep.GetComponent<SpriteRenderer>().sprite = ext; keep.size = new Vector2Int(18, 53); keep.sourceTop = 0;
                var q = keep.Position(root.transform); keep.transform.position += new Vector3(2159 - q.x, -(387 - q.y), 0); keep.original = keep.Position(root.transform);
                PrefabUtility.SaveAsPrefabAsset(root, PrefabPath); Debug.Log("[TownKitSwap] tree ext restored");
            }
            finally { PrefabUtility.UnloadPrefabContents(root); }
        }

        /// 2026-12-01 特效 session 在遊戲裡看過後回報兩處：
        ///   1. 城門的高石柱立在拱洞正中間（從中層往下看像把城門堵住）。城牆步道台地本來就壓在城門屋頂上，這根柱子不撐任何東西 → 拿掉。
        ///   2. 大樹上段的木梯（新零件）橫木密、顏色深，跟正下方大樹原圖畫的梯子接在一起差很多 → 換回從大樹原圖梯子抽出來的 tree-ladder-tile。
        public static void FixGateAndTree()
        {
            var tile = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/StagePieces/World/TownExpansion/tree-ladder-tile.png");
            var root = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                var all = root.GetComponentsInChildren<WorldStamp>(true).ToList();
                var gate = all.Where(t => t.name.StartsWith("pillar-tall-") && t.Position(root.transform).x < 150).ToList();
                if (gate.Count == 0) throw new System.Exception("找不到城門的高石柱");
                foreach (var t in gate) Object.DestroyImmediate(t.gameObject);
                foreach (var (name, y, h) in new[] { ("樹冠繩梯", 140, 62), ("樹屋之間的繩梯", 202, 85) })
                {
                    var parts = all.Where(t => t && t.name.StartsWith(name + "-")).ToList();
                    if (parts.Count == 0) throw new System.Exception("找不到 " + name);
                    var keep = parts[0]; foreach (var t in parts.Skip(1)) Object.DestroyImmediate(t.gameObject);
                    keep.name = name; keep.kind = StampKind.TownPathArt; keep.GetComponent<SpriteRenderer>().sprite = tile;
                    keep.size = new Vector2Int(18, h); keep.sourceTop = 0; keep.sourceInsetX = 0;
                    var q = keep.Position(root.transform); keep.transform.position += new Vector3(2183 - q.x, -(y - q.y), 0); keep.original = keep.Position(root.transform);
                }
                PrefabUtility.SaveAsPrefabAsset(root, PrefabPath); Debug.Log($"[TownKitSwap] gate pillar removed ({gate.Count}), tree ladders restored");
            }
            finally { PrefabUtility.UnloadPrefabContents(root); }
        }

        /// 吊橋：每座橋的圖換成三段零件 bridge-kit（左橋頭｜中段｜右橋頭），畫法在 TownBridgeShape（中段重複、橋柱對齊原本的位置、踏面平的）
        [MenuItem("ZeroStar/場景擺設/碎星鎮：吊橋換成三段零件")]
        public static void SwapBridges()
        {
            var kit = Import(Folder + "bridge-kit.png");
            var root = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                int n = 0;
                foreach (var s in root.GetComponentsInChildren<WorldStamp>(true).Where(t => t.kind == StampKind.TownBridge))
                {
                    var sr = s.GetComponentInChildren<SpriteRenderer>(true); if (!sr) continue;
                    sr.sprite = kit; n++;
                }
                PrefabUtility.SaveAsPrefabAsset(root, PrefabPath); Debug.Log($"[TownKitSwap] bridges {n}");
            }
            finally { PrefabUtility.UnloadPrefabContents(root); }
        }

        [MenuItem("ZeroStar/場景擺設/碎星鎮：換成三段零件")]
        public static void Apply()
        {
            var sprites = new Dictionary<string, Sprite>();
            foreach (var kit in Map.Values.Distinct()) foreach (var part in new[] { "top", "tile", "bottom" })
                sprites[kit + "/" + part] = Import($"{Folder}{kit}-{part}.png");
            var root = PrefabUtility.LoadPrefabContents(PrefabPath);
            try
            {
                int n = 0;
                // 城牆的高石柱底下原本墊了一塊「接地石基」（青苔柱）一路接到地面：新的高石柱自己有柱腳，直接拉到地面、拿掉石基
                var all = Targets(root).ToList();
                var wallBase = all.FirstOrDefault(t => t.s.name == "接地石基" && t.s.Position(root.transform) == new Vector2Int(100, 381));
                var wallPillar = all.FirstOrDefault(t => t.kit == "pillar-tall" && t.s.Position(root.transform) == new Vector2Int(97, 311));
                if (wallBase.s && wallPillar.s)
                {
                    wallPillar.s.size = new Vector2Int(wallPillar.s.size.x, 381 + wallBase.s.size.y - 311);
                    Object.DestroyImmediate(wallBase.s.gameObject); all.Remove(wallBase);
                }
                // 上下疊在一起的同一種零件（城牆梯子上段＋城牆步道梯子）當成一整支：只有最上面有頂端、最下面有底端
                var rects = all.Select(t => { var p = t.s.Position(root.transform); int w = (int)t.s.GetComponent<SpriteRenderer>().sprite.rect.width; return (t.s, t.kit, cx: p.x + w / 2, y0: p.y, y1: p.y + t.s.size.y); }).OrderBy(r => r.y0).ToList();
                var chains = new List<List<(WorldStamp s, string kit, int cx, int y0, int y1)>>();
                foreach (var r in rects)
                {
                    var c = chains.FirstOrDefault(ch => ch[0].kit == r.kit && Mathf.Abs(ch[^1].cx - r.cx) <= 3 && Mathf.Abs(ch[^1].y1 - r.y0) <= 2);
                    if (c != null) c.Add(r); else chains.Add(new List<(WorldStamp, string, int, int, int)> { r });
                }
                foreach (var ch in chains)
                {
                    string kit = ch[0].kit;
                    Sprite top = sprites[kit + "/top"], tile = sprites[kit + "/tile"], bot = sprites[kit + "/bottom"];
                    int W = (int)tile.rect.width, ht = (int)top.rect.height, hb = (int)bot.rect.height, p0 = (int)tile.rect.height;
                    int Y0 = ch[0].y0, Y1 = ch[^1].y1, x = ch[0].cx - W / 2;
                    // 三段在整支上的範圍（太短就只放頂端＋底端，底端蓋在下面）
                    int mid = Mathf.Max(0, Y1 - Y0 - ht - hb);
                    var pieces = new List<(Sprite sp, string tag, int y0, int y1, int phase, int period)>
                    {
                        (top, "頂", Y0, Y0 + ht, 0, ht),
                        (tile, "中", Y0 + ht, Y0 + ht + mid, mid % p0 == 0 ? 0 : p0 - mid % p0, p0),
                        (bot, "底", Y1 - hb, Y1, 0, hb),
                    };
                    foreach (var (sp, tag, py0, py1, phase, period) in pieces)
                    {
                        if (py1 <= py0) continue;
                        // 每段照疊起來的哪一個擺放物蓋住它來切（保留各自的工程、登高顯示設定）
                        foreach (var r in ch)
                        {
                            int a0 = Mathf.Max(py0, r.y0), a1 = Mathf.Min(py1, r.y1);
                            if (r == ch[^1]) a1 = py1; if (r == ch[0]) a0 = py0;
                            if (a1 <= a0) continue;
                            var go = Object.Instantiate(r.s.gameObject, r.s.transform.parent); go.name = r.s.name + "-" + tag;
                            foreach (Transform c in go.transform.Cast<Transform>().ToList()) Object.DestroyImmediate(c.gameObject);
                            var t = go.GetComponent<WorldStamp>(); t.kind = StampKind.PaintedDetail;
                            go.GetComponent<SpriteRenderer>().sprite = sp; t.size = new Vector2Int(W, a1 - a0); t.sourceInsetX = 0;
                            t.sourceTop = (phase + a0 - py0) % period;
                            var q = t.Position(root.transform); go.transform.position += new Vector3(x - q.x, -(a0 - q.y), 0); t.original = t.Position(root.transform);
                        }
                    }
                    foreach (var r in ch)
                    {
                        if (r.s.transform.childCount == 0) Object.DestroyImmediate(r.s.gameObject);
                        else { r.s.GetComponent<SpriteRenderer>().enabled = false; r.s.size = Vector2Int.zero; }
                        n++;
                    }
                }
                PrefabUtility.SaveAsPrefabAsset(root, PrefabPath);
                Debug.Log($"[TownKitSwap] replaced {n}");
            }
            finally { PrefabUtility.UnloadPrefabContents(root); }
        }
    }
}
