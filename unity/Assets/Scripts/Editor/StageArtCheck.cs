// 換了關卡美術之後的檢查：一次開 Unity 就把該跑的測試跑完、把每一關的畫面拍下來，給人跟新圖比對。
//   SHOT_OUT：截圖放哪（預設 build/outputs/stage-art）；SHOTS：要拍哪些，「關卡:x:low|high|數字」用逗號隔開（low＝最下面的地、high＝最上面的地、數字＝直接擺在那個高度，看跳到高處的畫面）
//   TESTS：要跑哪些測試，「類別.方法」用逗號隔開；none＝只拍照；其中一個失敗會記下來，其他照跑，最後一起報
// 執行：Unity -batchmode -quit -executeMethod ZeroStar.Tests.StageArtCheck.Run
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using PixelFX;
using UnityEngine;

namespace ZeroStar.Tests
{
    public static class StageArtCheck
    {
        static string Env(string k, string d) => Environment.GetEnvironmentVariable(k) ?? d;
        public static void Run()
        {
            var failed = new List<string>();
            foreach (var name in Env("TESTS", "ZeroStar.Tests.WorldLayoutEditor.Verify,ZeroStar.Tests.StageRegressionTest.Run,ZeroStar.Tests.ParallaxMotionTest.Run,PixelFX.Tests.IntroShots.Run").Split(',').Where(n => n != "none"))
            {
                int dot = name.LastIndexOf('.');
                var m = typeof(StageArtCheck).Assembly.GetType(name.Substring(0, dot))?.GetMethod(name.Substring(dot + 1), BindingFlags.Public | BindingFlags.Static);
                if (m == null) { Debug.LogWarning("[StageArtCheck] 沒有這個測試：" + name); failed.Add(name + "（找不到）"); continue; }
                var watch = System.Diagnostics.Stopwatch.StartNew();
                try { m.Invoke(null, null); Debug.Log($"[StageArtCheck] 通過 {name}（{watch.Elapsed.TotalSeconds:F0} 秒）"); }
                catch (TargetInvocationException e) { failed.Add(name); Debug.LogWarning($"[StageArtCheck] 失敗 {name}：{e.InnerException}"); }
            }
            Shots();
            if (failed.Count > 0) throw new Exception("[StageArtCheck] 有 " + failed.Count + " 項沒過：" + string.Join("、", failed));
            Debug.Log("[StageArtCheck] PASS");
        }

        static void Shots()
        {
            string outDir = Env("SHOT_OUT", Path.GetFullPath(Path.Combine(Application.dataPath, "../build/outputs/stage-art")));
            Directory.CreateDirectory(outDir);
            var rng = Rnd.R; int width = Game.W;
            try
            {
                Game.W = 384;
                foreach (var set in Env("SHOTS", "1-1:220:low,1-1:900:low,1-1:1700:low,1-1:2500:low,1-1:900:high,1-1:1700:high,1-2:700:low,1-3:700:low,1-4:900:low,endless:700:low").Split(',').GroupBy(s => s.Split(':')[0]))
                {
                    Rnd.R = new Rng(12345);
                    var g = new Game(set.Key); g.StartStage();
                    var frame = new Frame(Game.W, Game.H); var rgba = new byte[Game.W * Game.H * 4];
                    g.Warm(frame);
                    foreach (var s in set)
                    {
                        var a = s.Split(':'); double x = double.Parse(a[1]); bool high = a[2] == "high", free = double.TryParse(a[2], out double height);
                        var floors = g.Data.Solids.Where(r => r.X <= x && r.X + r.W >= x && r.Y > 20).OrderBy(r => r.Y).ToList();
                        if (floors.Count == 0) { Debug.LogWarning("[StageArtCheck] 這裡沒有地：" + s); continue; }
                        g.SetTestPosition(new Vector2((float)x, (float)(free ? height : high ? floors[0].Y : floors[floors.Count - 1].Y)));
                        for (int i = 0; i < (free ? 1 : 40); i++) { g.Tick(Game.STEP); g.SimMs += 1000.0 / 60; }
                        var watch = System.Diagnostics.Stopwatch.StartNew();
                        frame.Clear(); g.Render(frame); frame.SoftLight = true; frame.Composite(rgba, null, 0.8);
                        Debug.Log($"[StageArtCheck] {s} 鏡頭 ({g.CamX:F0},{g.CamY:F0}) 畫一張 {watch.Elapsed.TotalMilliseconds:F1} 毫秒");
                        var flipped = new byte[rgba.Length];
                        for (int y = 0; y < Game.H; y++) Buffer.BlockCopy(rgba, y * Game.W * 4, flipped, (Game.H - 1 - y) * Game.W * 4, Game.W * 4);
                        var t = new Texture2D(Game.W, Game.H, TextureFormat.RGBA32, false);
                        t.LoadRawTextureData(flipped); t.Apply();
                        File.WriteAllBytes(Path.Combine(outDir, s.Replace(':', '_') + ".png"), t.EncodeToPNG());
                        UnityEngine.Object.DestroyImmediate(t);
                    }
                }
            }
            finally { Rnd.R = rng; Game.W = width; }
        }
    }
}
