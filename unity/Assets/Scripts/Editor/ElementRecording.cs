// 錄影用：元素沾滿、液體流、地上痕跡、反應擴散與照亮周圍的示範（scene-fx skill §4h）。RecordPlay 在 REC_ELEMENTS=1 時開始。
// 在關卡裡找一塊夠寬、沒有火把的平台，主角站左邊，前面排一排怪，照時間沾元素、觸發反應。怪每格補滿血、定住（看得清楚）。
using System;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEngine;

namespace ZeroStar.EditorTools
{
    internal static class ElementRecording
    {
        static readonly FieldInfo CurrentGame = typeof(GameRoot).GetField("game", BindingFlags.Instance | BindingFlags.NonPublic);
        static int first, index; static float fps;
        static Enemy[] row = new Enemy[0];
        static double baseX, floorY;

        static readonly (float second, Action<Game> play)[] Steps =
        {
            (0.4f, g => Setup(g)),
            (0.6f, g => Row(g, 5, 24, "wet", "slime", "oil", "poison", "slime")),   // 沾上：包住身體、往下流、地上一攤
            (3.4f, g => { Hit(g, 0, "burn"); }),                                     // 濕＋火＝蒸氣
            (4.2f, g => { Hit(g, 3, "burn"); }),                                     // 毒＋火＝毒氣爆炸
            (5.0f, g => { Hit(g, 4, "shock"); }),                                    // 黏液＋電＝麻痺黏住
            (5.8f, g => { Hit(g, 1, "burn"); }),                                     // 黏液＋火＝大火（會燒到旁邊的油）
            (8.6f, g => Row(g, 4, 24, "wet", "wet", "wet", "wet")),                  // 一排濕的
            (10.4f, g => { Hit(g, 0, "shock"); }),                                   // 感電連鎖：跳到旁邊濕的
            (12.6f, g => Row(g, 4, 24, "oil", "oil", "oil", "oil")),                 // 一排油
            (14.4f, g => { Hit(g, 0, "burn"); }),                                    // 大火一路燒過去
        };

        internal static void Begin(int start, float rate)
        {
            first = start; fps = rate; index = 0;
            EditorApplication.update -= Advance;
            EditorApplication.update += Advance;
        }

        static void Advance()
        {
            if (!EditorApplication.isPlaying) { EditorApplication.update -= Advance; return; }
            var root = UnityEngine.Object.FindFirstObjectByType<GameRoot>();
            if (root == null || !(CurrentGame.GetValue(root) is Game game) || game.Town) return;
            foreach (var e in row) if (e != null && !e.Dead) { e.Hp = e.MaxHp; e.Stun = Math.Max(e.Stun, 0.3); e.Xp = e.X0; }   // 定住、不會死
            game.Player.Hp = game.Player.MaxHp;
            if (index == Steps.Length) return;
            if ((Time.frameCount - first) / fps < Steps[index].second) return;
            Steps[index++].play(game);
        }

        static void Setup(Game g)
        {
            g.Status.Allow = null;   // 每種元素都能沾
            // 找一塊最寬、上面沒有火把的實心地面（主角站左邊，怪排右邊）
            var best = g.Data.Solids.Where(r => r.W >= 200 && r.Y > 40 && !g.Data.Torches.Any(t => t.x > r.X - 60 && t.x < r.X + r.W + 60 && Math.Abs(t.y - r.Y) < 80))
                .OrderByDescending(r => r.W).FirstOrDefault();
            if (best.W <= 0) best = g.Data.Solids.OrderByDescending(r => r.W).First();
            baseX = best.X + Math.Min(140, best.W * 0.45); floorY = best.Y;   // 鏡頭跟著主角：主角站在平台中間偏左，整排怪都在畫面裡
            g.Input.ReleaseAll();
            g.SetTestPosition(new Vector2((float)baseX, (float)floorY));
            g.Player.Vx = g.Player.Vy = 0; g.Player.Face = 1;
            foreach (var e in g.Enemies) e.Hp = 0;   // 原本的怪清掉
            g.Enemies.RemoveAll(e => true);
            Debug.Log($"[ElementRecording] 平台 x {best.X}～{best.X + best.W} y {best.Y}");
        }

        static void Row(Game g, int n, int gap, params string[] elems)
        {
            foreach (var e in row) if (e != null) g.Enemies.Remove(e);
            row = new Enemy[n];
            for (int i = 0; i < n; i++)
            {
                var e = new Enemy("shroom", baseX + 26 + i * gap, floorY);   // 都用香菇怪（綠色史萊姆身上看不出黏液）；排在石頭、木箱後面一點
                e.X0 = e.X; g.Enemies.Add(e); row[i] = e;
                g.Status.Apply(e, elems[i]);
            }
        }

        static void Hit(Game g, int i, string elem)
        {
            if (i < row.Length && row[i] != null) g.Status.Apply(row[i], elem);
        }
    }
}
