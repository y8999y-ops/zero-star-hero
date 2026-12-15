// game/src/quests.js 的公會任務（支線）一行一行翻成 C#：任務板一次 4 張，照解鎖的關卡隨機產生。
// 種類：kill 討伐指定魔物、junk 拾荒、clear 通關指定關卡（可能要求不死）、core 吸收魔物核。Math.random 一律 Rnd.Next()，順序照原本。
// 系統任務（主線）在 GameStage 的 SYSTEM。任務視窗在階段 4c。
using System;
using System.Collections.Generic;
using System.Linq;
using PixelFX;

namespace ZeroStar
{
    public class Quest
    {
        public string Id, Kind, Enemy, Stage, Title, Desc; public bool NoDeath; public int Need, Have;
        public int Coins, Scrap, Xp;
        public bool Ready => Have >= Need;
    }
    public class QuestBook
    {
        public readonly List<Quest> Active = new List<Quest>(), Board = new List<Quest>();
        public List<string> Tracked = new List<string>();   // 追蹤中的支線（最多 1 個）
        public int EnhanceMax, Meals, Rerolls;

        static readonly Dictionary<string, string> ENEMY_NAME = new Dictionary<string, string> { ["slime"] = "狂化史萊姆", ["bat"] = "蝙蝠", ["trash"] = "垃圾桶怪", ["hog"] = "刺蝟", ["boar"] = "衝撞野豬", ["shroom"] = "毒菇怪", ["wisp"] = "霧中鬼火", ["vine"] = "食人藤", ["squirrel"] = "狂化松鼠", ["pecker"] = "狂化啄木鳥", ["elite"] = "菁英（紅色）魔物" };
        static readonly Dictionary<string, string[]> STAGE_ENEMIES = new Dictionary<string, string[]> { ["1-1"] = new[] { "slime", "bat", "trash" }, ["1-2"] = new[] { "slime", "trash", "elite" }, ["1-3"] = new[] { "bat", "elite", "trash" }, ["1-4"] = new[] { "slime" }, ["2-1"] = new[] { "boar", "hog", "elite" }, ["2-2"] = new[] { "shroom", "wisp", "vine", "elite" }, ["2-3"] = new[] { "squirrel", "pecker", "elite" } };
        public static readonly Dictionary<string, string> LAYOUT_NAME = new Dictionary<string, string> { ["1-1"] = "墜落之底", ["1-2"] = "垃圾山", ["1-3"] = "蝙蝠洞窟", ["1-4"] = "大胃王的巢穴", ["2-1"] = "森林入口", ["2-2"] = "濃霧深林", ["2-3"] = "巨木樹頂", ["2-4"] = "熊老闆的巢" };
        static readonly string[] STAGE_ORDER = { "1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "2-4" };
        static bool BossStage(string s) => s == "1-4" || s == "2-4";
        static double Pay(string s) => s.StartsWith("2-") ? 1.5 : 1;   // 第 2 章的任務報酬 ×1.5
        static int seq;
        static int RInt(int a, int b) => a + (int)Math.Floor(Rnd.Next() * (b - a + 1));
        static T Pick<T>(IList<T> a) => a[(int)Math.Floor(Rnd.Next() * a.Count)];

        /// 依照已解鎖的關卡產生一張任務
        static Quest MakeOffer(IList<string> unlocked)
        {
            string stage = Pick(unlocked); double k = Rnd.Next();
            string id = "q" + (seq++);
            if (k < 0.45 && stage != "2-4")   // 2-4 只有熊老闆：不出討伐任務
            {
                string enemy = Pick(STAGE_ENEMIES.TryGetValue(stage, out var es) ? es : new[] { "slime" });
                int need = enemy == "elite" ? RInt(2, 3) : enemy == "trash" ? RInt(5, 8) : RInt(10, 18);
                if (stage.StartsWith("2-") && enemy != "elite") need = RInt(8, 14);   // 第 2 章的魔物比較硬：數量少一點
                return new Quest { Id = id, Kind = "kill", Enemy = enemy, Need = need, Title = $"討伐：{ENEMY_NAME[enemy]}", Desc = $"打倒 {need} 隻{ENEMY_NAME[enemy]}（{stage} {LAYOUT_NAME[stage]}比較多）", Coins = (int)(need * (enemy == "elite" ? 30 : 6) * Pay(stage)), Scrap = (int)Math.Ceiling(need / 3.0 * Pay(stage)), Xp = (int)(need * (enemy == "elite" ? 20 : 4) * Pay(stage)) };
            }
            if (k < 0.65)
            {
                int need = RInt(4, 8);
                return new Quest { Id = id, Kind = "junk", Need = need, Title = "拾荒：回收委託", Desc = $"撿 {need} 件垃圾回來。……對，就是垃圾。", Coins = need * 10, Scrap = need, Xp = need * 5 };
            }
            if (k < 0.9 || BossStage(stage))
            {
                bool nodeath = Rnd.Next() < 0.35 && !BossStage(stage);
                int si = Array.IndexOf(STAGE_ORDER, stage);
                return new Quest { Id = id, Kind = "clear", Stage = stage, NoDeath = nodeath, Need = 1, Title = $"{(BossStage(stage) ? "討伐王" : "探索")}：{LAYOUT_NAME[stage]}", Desc = $"通關 {stage} {LAYOUT_NAME[stage]}{(nodeath ? "，而且一次都不能死" : "")}", Coins = (int)(((nodeath ? 120 : 70) + si * 40) * Pay(stage)), Scrap = stage.StartsWith("2-") ? 9 : 6, Xp = (int)((60 + si * 30) * Pay(stage)) };
            }
            return new Quest { Id = id, Kind = "core", Need = 1, Title = "研究：靈核", Desc = stage.StartsWith("2-") ? "吸收 1 顆魔物的靈核（森林的魔物也會掉）" : "吸收 1 顆魔物的靈核（史萊姆、垃圾桶怪、蝙蝠都會掉）", Coins = (int)(90 * Pay(stage)), Scrap = 8, Xp = (int)(50 * Pay(stage)) };
        }
        public bool Accept(string id)
        {
            int i = Board.FindIndex(q => q.Id == id);
            if (i < 0) return false;
            Active.Add(Board[i]); Board.RemoveAt(i);
            return true;
        }
        public void Abandon(string id) { Active.RemoveAll(q => q.Id == id); Tracked.Remove(id); }
        /// 交付：回傳那張任務（呼叫的人發獎勵）
        public Quest TurnIn(string id)
        {
            int i = Active.FindIndex(q => q.Id == id && q.Ready);
            if (i < 0) return null;
            var q = Active[i]; Active.RemoveAt(i); Tracked.Remove(id);
            return q;
        }
        /// 進度事件（quests.js 的 questEvent 公會那半）：回傳剛做完的
        public List<Quest> Event(string ev, string kind = null, bool elite = false, string stage = null, int deaths = 0)
        {
            var done = new List<Quest>();
            foreach (var q in Active)
            {
                if (q.Ready) continue;
                bool add = ev == "kill" && q.Kind == "kill" && (q.Enemy == "elite" ? elite : q.Enemy == kind)
                    || ev == "junk" && q.Kind == "junk" || ev == "core" && q.Kind == "core"
                    || ev == "clear" && q.Kind == "clear" && q.Stage == stage && (!q.NoDeath || deaths == 0);
                if (add) { q.Have = Math.Min(q.Need, q.Have + 1); if (q.Ready) done.Add(q); }
            }
            return done;
        }
        /// 任務板沒了或要換新時：補到 4 張
        public void RefreshBoard(IList<string> unlocked, bool force = false)
        {
            if (force) Board.Clear();
            while (Board.Count < 4) Board.Add(MakeOffer(unlocked));
        }
    }
}
