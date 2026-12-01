// 開發用：怪物身上的元素（沾滿遮罩）與反應擴散的截圖。scene-fx skill §9。
// 不跑關卡（地形、火把會把怪弄亂）：素色背景上直接畫一排怪，自己推狀態的時鐘。
// 一排 6 隻：濕、黏液、油、毒、燒、黏液；STATUS_REACT=1 時在第 REACT_AT 格各觸發一種反應：
//   濕＋火＝蒸氣、黏液＋火＝大火、油＋火＝大火、毒＋火＝毒氣爆炸、火＋濕＝蒸氣、黏液＋電＝麻痺黏住。
// 環境變數：SHOT_OUT、SHOT_TICKS（哪幾格存圖，60 格＝1 秒）、STATUS_REACT、REACT_AT、STATUS_KIND（怪的種類，預設 shroom）。
// 執行：Unity -batchmode -quit -executeMethod ZeroStar.Tests.StatusShot.Run
using System;
using System.IO;
using System.Linq;
using PixelFX;
using UnityEngine;

namespace ZeroStar.Tests
{
    public static class StatusShot
    {
        static string Env(string k, string d) => Environment.GetEnvironmentVariable(k) ?? d;
        public static void Run()
        {
            string outDir = Env("SHOT_OUT", Path.Combine(Directory.GetParent(Application.dataPath).FullName, "Golden", "status"));
            Directory.CreateDirectory(outDir);
            int[] at = Env("SHOT_TICKS", "20,40,90").Split(',').Select(int.Parse).ToArray();
            bool react = Env("STATUS_REACT", "0") == "1"; int reactAt = int.Parse(Env("REACT_AT", "30"));
            Rnd.R = new Rng(12345);
            Game.W = 384;
            var g = new Game("1-3");
            g.Status.Allow = null;
            var frame = new Frame(Game.W, Game.H) { SoftLight = true };
            var rgba = new byte[Game.W * Game.H * 4];
            string kind = Env("STATUS_KIND", "shroom");
            string[][] sets = { new[] { "wet" }, new[] { "slime" }, new[] { "oil" }, new[] { "poison" }, new[] { "burn" }, new[] { "slime" } };
            string[] rx = { "burn", "burn", "burn", "burn", "wet", "shock" };
            const double FLOOR = 150;
            var es = new Enemy[sets.Length];
            for (int i = 0; i < sets.Length; i++) { es[i] = new Enemy(kind, 52 + i * 56, FLOOR); g.Enemies.Add(es[i]); }
            uint bg = Col.Hex(Env("STATUS_BG", "#2a2e44")), ground = Col.Hex("#1c1f2c");
            int last = at.Max(); const double dt = 1 / 60.0;
            for (int n = 0; n <= last; n++)
            {
                if (n == 2) for (int i = 0; i < es.Length; i++) foreach (var s in sets[i]) g.Status.Apply(es[i], s);
                if (react && n == reactAt) for (int i = 0; i < es.Length; i++) g.Status.Apply(es[i], rx[i]);
                foreach (var e in es) { e.Hp = e.MaxHp; e.Clock += dt; e.FlashT -= dt; }   // 受擊閃白跟遊戲一樣會退
                g.Status.Update(dt);
                g.RunTimers(); g.SimMs += 1000 * dt;
                frame.Clear(); frame.Ox = 0; frame.Oy = 0;
                for (int y = 0; y < frame.H; y++) for (int x = 0; x < frame.W; x++) frame.Color[y * frame.W + x] = y > FLOOR ? ground : bg;
                // 跟關卡一樣：收集光源、算光，照到的背景加上光的顏色（看反應照亮周圍）
                var lights = new System.Collections.Generic.List<LightSrc>(); g.Status.AppendLights(lights);
                var lv = SceneLight.Compute(frame, lights);
                for (int i = 0; i < frame.W * frame.H; i++) if (lv[i] > 0.02) frame.Light[i] = 0xff000000u | ((uint)Math.Min(255, SceneLight.Tb[i] * 0.9) << 16) | ((uint)Math.Min(255, SceneLight.Tg[i] * 0.9) << 8) | (uint)Math.Min(255, SceneLight.Tr[i] * 0.9);
                g.Status.DrawStains(frame);
                foreach (var e in es) e.Draw(frame, g.Fx, g.SimMs);
                frame.Composite(rgba, null, 0.8);
                if (Array.IndexOf(at, n) >= 0) Save(rgba, Path.Combine(outDir, $"status-{n:0000}.png"));
            }
            Debug.Log($"[StatusShot] {string.Join(",", at)} → {outDir}；包住身體每隻每格 {Status.DbgMs / Math.Max(1, Status.DbgCalls):0.000} ms（{Status.DbgCalls} 次）");
        }
        static void Save(byte[] rgba, string path)
        {
            // 只存怪那一條，放大 4 倍
            const int S = 4, Y0 = 110, Y1 = 160; int W = Game.W, H = Y1 - Y0;
            var tex = new Texture2D(W * S, H * S, TextureFormat.RGBA32, false);
            var px = new Color32[W * S * H * S];
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
            {
                int i = ((y + Y0) * W + x) * 4; var c = new Color32(rgba[i], rgba[i + 1], rgba[i + 2], 255);
                for (int dy = 0; dy < S; dy++) for (int dx = 0; dx < S; dx++) px[((H - 1 - y) * S + (S - 1 - dy)) * W * S + x * S + dx] = c;
            }
            tex.SetPixels32(px); tex.Apply(); File.WriteAllBytes(path, tex.EncodeToPNG()); UnityEngine.Object.DestroyImmediate(tex);
        }
    }
}
