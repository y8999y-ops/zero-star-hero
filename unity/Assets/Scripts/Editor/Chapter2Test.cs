// 第 2 章第 1 批（2026-12-15）的檢查：2-1 載得起來、畫得出來（存幾張截圖）、衝撞野豬的動作順序、世界地圖第 2 章的開放條件、第 2 章的掉寶權重。
// 執行：Unity -batchmode -executeMethod ZeroStar.Tests.Chapter2Test.Run；截圖在 unity/build/outputs/audit/ch2-*.png
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;
using PixelFX;

namespace ZeroStar.Tests
{
    public static class Chapter2Test
    {
        [MenuItem("ZeroStar/Tests/Chapter 2")]
        public static void Run()
        {
            var rng = Rnd.R; int width = Game.W;
            try
            {
                Rnd.R = new Rng(2021);
                Game.W = 384;
                string output = Path.GetFullPath(Path.Combine(Application.dataPath, "../build/outputs/audit"));
                Directory.CreateDirectory(output);

                // 1. 世界地圖：打完 1-4 但公會不到 E 級＝還沒開；到 E 級＝開了，出發去 2-1
                var cl = new HashSet<string> { "1-1", "1-2", "1-3", "1-4" };
                if (WorldMap.Ch2Open(cl, 2)) throw new Exception("ch2 opened before guild rank E");
                if (!WorldMap.Ch2Open(cl, 3)) throw new Exception("ch2 not opened after 1-4 + rank E");
                var wm = new WorldMap(cl, true);
                if (!wm.Nodes["ch2"].Open || wm.Ch2Stage != "2-1") throw new Exception("ch2 node not open or wrong stage");
                if (new WorldMap(cl, false).Nodes["ch2"].Open) throw new Exception("ch2 node open without unlock");

                // 2. 2-1：載入、怪物、掉寶權重、往右走 8 秒畫幾張
                var g = new Game("2-1");
                g.StartStage();
                if (!g.Ch2 || Items.ChapterWeights == null) throw new Exception("2-1 not flagged as chapter 2");
                int boars = g.StageD.Spawns.Count(s => s.K.StartsWith("boar"));
                if (boars < 3) throw new Exception("2-1 has too few boars: " + boars);
                var frame = new Frame(Game.W, Game.H); var pixels = new byte[Game.W * Game.H * 4];
                g.Warm(frame);
                g.Input.KeyDown("KeyD");
                for (int i = 0; i < 600; i++)
                {
                    g.Tick(Game.STEP); g.SimMs += 1000.0 / 60;
                    if (i % 150 == 149) Shot(g, frame, pixels, Path.Combine(output, $"ch2-2-1-{i / 150}.png"));
                }

                // 3. 衝撞野豬：放在主角右邊，應該 刨地 → 衝撞 →（撞到人或時間到）煞車／撞牆暈
                var h = new Game("2-1"); h.StartStage();
                h.Enemies.Clear();
                double px = 300; h.Player.X = px; h.Player.Y = h.Map.FloorAt(px, 0);
                var b = new Enemy("boar", px + 120, h.Map.FloorAt(px + 120, 0)); h.Enemies.Add(b);
                if (b.MaxHp != EnemyKind.All["boar"].Hp * Enemy.HP_MUL * 2.4) throw new Exception("chapter 2 HP multiplier not applied");
                var seen = new List<string>();
                for (int i = 0; i < 60 * 6 && !b.Dead; i++)
                {
                    h.Player.Hp = h.Player.MaxHp;
                    h.Tick(Game.STEP); h.SimMs += 1000.0 / 60;
                    string st = b.Hog ?? "walk";
                    if (seen.Count == 0 || seen[seen.Count - 1] != st) seen.Add(st);
                }
                string order = string.Join(">", seen);
                Debug.Log("[Chapter2] boar states: " + order);
                if (!order.Contains("paw>charge")) throw new Exception("boar never charged: " + order);
                if (!(order.Contains("charge>skid") || order.Contains("charge>daze"))) throw new Exception("boar charge never ended: " + order);

                // 4. 撞牆：主角在右邊很遠（不會撞到人），野豬在左牆邊直接開始往左衝 → 撞牆要暈
                var w = new Game("2-1"); w.StartStage(); w.Enemies.Clear();
                w.Player.X = 600; w.Player.Y = w.Map.FloorAt(600, 0);
                var b2 = new Enemy("boar", 90, w.Map.FloorAt(90, 0)) { Awake = true, Hog = "charge", RollDir = -1, Face = -1 }; w.Enemies.Add(b2);
                bool dazed = false;
                for (int i = 0; i < 60 * 2 && !dazed; i++) { w.Tick(Game.STEP); w.SimMs += 1000.0 / 60; if (b2.Hog == "daze") dazed = true; }
                Debug.Log("[Chapter2] boar wall daze: " + dazed);
                if (!dazed) throw new Exception("boar did not daze after hitting the wall");

                // 4b. 2-2：有霧、畫幾張；鬼火 現身 → 飄 → 瞄準 → 衝；食人藤咬得到站在前面的主角
                if (!ForestFog.On("2-2") || ForestFog.On("2-1")) throw new Exception("fog stages wrong");
                var f2 = new Game("2-2"); f2.StartStage(); f2.Warm(frame); f2.Input.KeyDown("KeyD");
                for (int i = 0; i < 600; i++)
                {
                    f2.Tick(Game.STEP); f2.SimMs += 1000.0 / 60;
                    if (i % 150 == 149) Shot(f2, frame, pixels, Path.Combine(output, $"ch2-2-2-{i / 150}.png"));
                }
                var h2 = new Game("2-2"); h2.StartStage(); h2.Enemies.Clear();
                h2.Player.X = 300; h2.Player.Y = h2.Map.FloorAt(300, 0);
                var wisp = new Enemy("wisp", 380, 120); h2.Enemies.Add(wisp);
                var ws = new List<string>();
                for (int i = 0; i < 60 * 8 && !wisp.Dead; i++)
                {
                    h2.Player.Hp = h2.Player.MaxHp; h2.Tick(Game.STEP); h2.SimMs += 1000.0 / 60;
                    string st = wisp.Awake ? wisp.Hog ?? "appear" : "hidden";
                    if (ws.Count == 0 || ws[ws.Count - 1] != st) ws.Add(st);
                }
                string wo = string.Join(">", ws);
                Debug.Log("[Chapter2] wisp states: " + wo);
                if (!wo.Contains("appear>float") || !wo.Contains("aim>charge")) throw new Exception("wisp never charged: " + wo);
                var v2 = new Game("2-2"); v2.StartStage(); v2.Enemies.Clear();
                v2.Player.X = 300; v2.Player.Y = v2.Map.FloorAt(300, 0);
                var vine = new Enemy("vine", 330, v2.Map.FloorAt(330, 0)) { Awake = true }; v2.Enemies.Add(vine);
                double hp0 = v2.Player.Hp; bool bit = false;
                for (int i = 0; i < 60 * 3; i++) { v2.Player.X = 300; v2.Tick(Game.STEP); v2.SimMs += 1000.0 / 60; if (vine.Biting) bit = true; }
                Debug.Log($"[Chapter2] vine bite: started {bit}, hp {hp0} -> {v2.Player.Hp}");
                if (!bit || v2.Player.Hp >= hp0) throw new Exception("vine did not bite the player");
                if (Math.Abs(vine.X - 330) > 0.5) throw new Exception("vine moved: " + vine.X);

                // 4c. 2-3：往上爬的大地圖畫幾張（從底下、中間、樹冠）；松鼠丟松果；啄木鳥俯衝卡在地上；蜂窩打下來變蜂蜜；蜂蜜＋火＝焦糖
                var t3 = new Game("2-3"); t3.StartStage(); t3.Warm(frame);
                foreach (var (sx3, sy3, k) in new[] { (120.0, 600.0, 0), (420.0, 240.0, 1), (1460.0, 112.0, 2) })
                {
                    t3.Player.X = sx3; t3.Player.Y = sy3; t3.Player.Vy = 0;
                    for (int i = 0; i < 40; i++) { t3.Tick(Game.STEP); t3.SimMs += 1000.0 / 60; }
                    Shot(t3, frame, pixels, Path.Combine(output, $"ch2-2-3-{k}.png"));
                }
                var q3 = new Game("2-3"); q3.StartStage(); q3.Enemies.Clear();
                q3.Player.X = 640; q3.Player.Y = 600;   // 兩棵大樹中間的地面（360～440、900～980 是樹幹）
                var sq = new Enemy("squirrel", 780, 600) { Awake = true }; q3.Enemies.Add(sq);
                int maxAcorns = 0; double hpq = q3.Player.Hp;
                for (int i = 0; i < 60 * 4; i++) { q3.Player.X = 640; q3.Tick(Game.STEP); q3.SimMs += 1000.0 / 60; maxAcorns = Math.Max(maxAcorns, q3.AcornCount); }
                Debug.Log($"[Chapter2] squirrel acorns {maxAcorns}, hp {hpq} -> {q3.Player.Hp}");
                if (maxAcorns == 0) throw new Exception("squirrel never threw an acorn");
                var p3 = new Game("2-3"); p3.StartStage(); p3.Enemies.Clear();
                p3.Player.X = 700; p3.Player.Y = 600;
                var pk = new Enemy("pecker", 720, 520) { Awake = true }; p3.Enemies.Add(pk);
                var ps = new List<string>();
                for (int i = 0; i < 60 * 8; i++)
                {
                    p3.Player.Hp = p3.Player.MaxHp; p3.Tick(Game.STEP); p3.SimMs += 1000.0 / 60;
                    string st = pk.Hog ?? "fly"; if (ps.Count == 0 || ps[ps.Count - 1] != st) ps.Add(st);
                }
                string po = string.Join(">", ps);
                Debug.Log("[Chapter2] woodpecker states: " + po);
                if (!po.Contains("aim>dive")) throw new Exception("woodpecker never dived: " + po);
                var h3 = new Game("2-3"); h3.StartStage(); h3.Enemies.Clear();
                var hive = h3.Hazards.List.First(z => z.type == "hive");
                var boar3 = new Enemy("boar", hive.x, h3.Map.FloorAt(hive.x, hive.y + 40)) { Awake = true }; h3.Enemies.Add(boar3);
                h3.Hazards.Hit((hive.x - 4, hive.x + 4, hive.y + 20, hive.y + 30));
                for (int i = 0; i < 60 * 2 && hive.type != "honey"; i++) { h3.Tick(Game.STEP); h3.SimMs += 1000.0 / 60; }
                bool honeyed = boar3.St != null && boar3.St.Honey > 0;
                Debug.Log($"[Chapter2] hive -> {hive.type}, boar honey {honeyed}");
                if (hive.type != "honey" || !honeyed) throw new Exception("hive did not break into honey on the boar");
                h3.Status.Apply(boar3, "burn");
                Debug.Log($"[Chapter2] caramel: honey {boar3.St.Honey:F2}, stun {boar3.Stun:F2}, burn {boar3.St.Burn:F2}");
                if (boar3.St.Honey > 0 || boar3.Stun < 1.5) throw new Exception("honey + fire did not caramelise");

                // 4d. 2-4 熊老闆：開場 → 招式輪流（衝撞撞牆、拍地、丟東西）→ 半血吃蜂蜜 → 狂暴 → 打倒掉星箱
                var b4 = new Game("2-4"); b4.StartStage(); b4.Enemies.Clear(); b4.Warm(frame);
                b4.Player.X = 1180; b4.Player.Y = 184;
                var bear = (BearBoss)b4.SpawnEnemy("bear", 1440, null);
                var bs = new List<string>(); int shot4 = 0;
                for (int i = 0; i < 60 * 30; i++)
                {
                    b4.Player.Hp = b4.Player.MaxHp; b4.Tick(Game.STEP); b4.SimMs += 1000.0 / 60;
                    if (bs.Count == 0 || bs[bs.Count - 1] != bear.State)
                    {
                        bs.Add(bear.State);
                        if ((bear.State == "rear" || bear.State == "charge" || bear.State == "throw") && shot4 < 3) { for (int k = 0; k < 12; k++) { b4.Tick(Game.STEP); b4.SimMs += 1000.0 / 60; } Shot(b4, frame, pixels, Path.Combine(output, $"ch2-2-4-{shot4++}.png")); }
                    }
                }
                string bo = string.Join(">", bs);
                Debug.Log("[Chapter2] bear states: " + bo);
                if (!bo.StartsWith("intro>idle") || !bo.Contains("lean>charge") || !bo.Contains("rear>slam") || !bo.Contains("throw")) throw new Exception("bear moves missing: " + bo);
                bear.Hp = BearBoss.BEAR_HP * 0.49;
                for (int i = 0; i < 60 * 6 && !bear.Rage; i++) { b4.Player.Hp = b4.Player.MaxHp; b4.Tick(Game.STEP); b4.SimMs += 1000.0 / 60; if (bear.State == "eat" && shot4 == 3) { Shot(b4, frame, pixels, Path.Combine(output, "ch2-2-4-3.png")); shot4++; } }
                Debug.Log($"[Chapter2] bear ate {bear.Ate}, rage {bear.Rage}, hp {bear.Hp / BearBoss.BEAR_HP:F2}");
                if (!bear.Ate || !bear.Rage) throw new Exception("bear did not eat / rage at half HP");
                bear.Hit(new Roll { Dmg = BearBoss.BEAR_HP }, 1, new HitOpts(), b4);
                for (int i = 0; i < 60 * 6 && !bear.Dead; i++) { b4.Player.Hp = b4.Player.MaxHp; b4.Tick(Game.STEP); b4.SimMs += 1000.0 / 60; }
                Debug.Log($"[Chapter2] bear dead {bear.Dead}, chest {(b4.Chest != null ? b4.Chest.Tier.ToString() : "none")}");
                if (!bear.Dead || b4.Chest == null) throw new Exception("bear death / star chest failed");
                if (!b4.Drops.List.Any(d => d.Item.Kind == "formcore" && d.Item.Form == "paw")) throw new Exception("bear did not drop the paw core");

                // 4e. 熊掌星：切換、連段 3 下、熊掌拍地打到怪而且沾蜂蜜、大招
                var w5 = new Game("2-1"); w5.StartStage(); w5.Enemies.Clear(); w5.Warm(frame);
                w5.FormsOwned["paw"] = 0; w5.Carry = new[] { "star", "paw" };
                w5.Player.X = 300; w5.Player.Y = w5.Map.FloorAt(300, 0);
                for (int i = 0; i < 60; i++) { w5.Tick(Game.STEP); w5.SimMs += 1000.0 / 60; }
                w5.SwitchForm("paw");
                if (w5.Player.Form != "paw" || w5.Player.Combo.Length != 3) throw new Exception("paw form / combo wrong");
                var dummy = new Enemy("slime", 330, w5.Map.FloorAt(330, 0)) { Awake = true }; w5.Enemies.Add(dummy);
                double dh = dummy.Hp;
                w5.PawSlam(316, w5.Player.Y, 1);
                for (int i = 0; i < 30; i++) { w5.Tick(Game.STEP); w5.SimMs += 1000.0 / 60; if (i == 4) Shot(w5, frame, pixels, Path.Combine(output, "ch2-paw-slam.png")); }
                Debug.Log($"[Chapter2] paw slam: hp {dh} -> {dummy.Hp}, honey {(dummy.St != null ? dummy.St.Honey : 0):F2}");
                if (dummy.Hp >= dh || dummy.St == null || dummy.St.Honey <= 0) throw new Exception("paw slam did not hit / honey");
                if (UltForms.For("paw") == null) throw new Exception("paw ult missing");
                for (int i = 0; i < 60; i++) { w5.Tick(Game.STEP); w5.SimMs += 1000.0 / 60; }
                Shot(w5, frame, pixels, Path.Combine(output, "ch2-paw-form.png"));
                // 大招：三下巨掌（第二下、第三下各截一張）
                w5.Enemies.Clear(); for (int k = 0; k < 4; k++) w5.Enemies.Add(new Enemy("slime", 230 + k * 50, w5.Map.FloorAt(230 + k * 50, 0)) { Awake = true });
                w5.Ult.Start(w5.Player);
                for (int i = 0; i < 140; i++) { w5.Tick(Game.STEP); w5.SimMs += 1000.0 / 60; if (i == 95) Shot(w5, frame, pixels, Path.Combine(output, "ch2-paw-ult1.png")); if (i == 127) Shot(w5, frame, pixels, Path.Combine(output, "ch2-paw-ult2.png")); }
                Debug.Log($"[Chapter2] paw ult: enemies hp {string.Join(",", w5.Enemies.Select(e => Math.Round(e.Hp)))}");

                // 4f. 第 5 批：第 2 章的套裝、傳說、神話
                Items.Ch2Loot = true; int nset = 0, nuni = 0;
                for (int i = 0; i < 400; i++) { if (Items.CH2_SETS.Contains(Items.MakeItem(20, Items.EPIC, "head").Set)) nset++; if (Items.CH2_UNIQUES.Contains(Items.MakeItem(20, Items.LEGEND).Unique)) nuni++; }
                Items.Ch2Loot = false; int oldLeak = 0;
                for (int i = 0; i < 400; i++) { if (Items.CH2_SETS.Contains(Items.MakeItem(20, Items.EPIC, "head").Set)) oldLeak++; if (Items.CH2_UNIQUES.Contains(Items.MakeItem(20, Items.LEGEND).Unique) || Items.MakeItem(20, Items.MYTH).Myth == "forestheart") oldLeak++; }
                Debug.Log($"[Chapter2] ch2 loot: new sets {nset}/400, new legends {nuni}/400, chapter-1 leak {oldLeak}");
                if (nset < 180 || nuni < 220 || oldLeak > 0) throw new Exception("chapter 2 loot pool wrong");
                Item Set(string kind, string set) => Items.MakeItem(20, Items.EPIC, kind, set: set);
                var g6 = new Game("2-1"); g6.StartStage(); g6.Enemies.Clear(); g6.Warm(frame);
                g6.Player.X = 300; g6.Player.Y = g6.Map.FloorAt(300, 0);
                void Run6(int n) { for (int i = 0; i < n; i++) { g6.RunTimers(); g6.Tick(Game.STEP); g6.SimMs += 1000.0 / 60; } }
                Run6(30);
                // 孢子散播 4 件：燃燒的怪死掉 → 旁邊的怪也燒起來
                foreach (var k in new[] { "head", "body", "hands", "feet" }) g6.Equip[k] = Set(k, "spore");
                g6.ApplyStats();
                var sa = new Enemy("slime", 340, g6.Map.FloorAt(340, 0)) { Awake = true }; var sb = new Enemy("slime", 380, g6.Map.FloorAt(380, 0)) { Awake = true };
                g6.Enemies.Add(sa); g6.Enemies.Add(sb); g6.Status.Apply(sa, "slime");
                double sh0 = sb.Hp; g6.HitArea(new Box(330, 350, sa.Y - 30, sa.Y + 4), () => new Roll { Dmg = 99999 }, 1, new HitOpts());
                Run6(10);
                Debug.Log($"[Chapter2] spore: spread {g6.SporeSpread}, neighbour slime {(sb.St != null ? sb.St.Slime : 0):F2}");
                if (g6.SporeSpread != 1 || sb.St == null || sb.St.Slime <= 0) throw new Exception("spore set did not spread");
                // 蜂巢守衛 4 件：打中 10 下 → 一隻小蜜蜂，會去叮
                foreach (var k in new[] { "head", "body", "hands", "feet" }) g6.Equip[k] = Set(k, "hive");
                g6.ApplyStats();
                for (int i = 0; i < 10; i++) g6.HitArea(new Box(370, 390, sb.Y - 30, sb.Y + 4), () => new Roll { Dmg = 1 }, 1, new HitOpts());
                if (g6.HiveBeeCount != 1) throw new Exception("hive bee not summoned: " + g6.HiveBeeCount);
                sb.Hp = 5000; Run6(120);
                Debug.Log($"[Chapter2] hive: bees {g6.HiveBeeCount}, target hp {sb.Hp:F0}/5000, honey {(sb.St != null ? sb.St.Honey : 0):F2}");
                if (sb.Hp >= 5000) throw new Exception("hive bee did not sting");
                Shot(g6, frame, pixels, Path.Combine(output, "ch2-gear-bees.png"));
                // 頭痛藥：連打同一隻疊加；被打到歸零
                g6.Equip["head"] = Items.MakeUnique("peckpill", 20); g6.ApplyStats();
                for (int i = 0; i < 5; i++) g6.HitArea(new Box(370, 390, sb.Y - 30, sb.Y + 4), () => new Roll { Dmg = 1 }, 1, new HitOpts());
                int peck = g6.PeckStacks; g6.OnPlayerHurt(1);
                if (peck != 4 || g6.PeckStacks != 0) throw new Exception($"peckpill stacks {peck} -> {g6.PeckStacks}");
                // 蜂蜜罐：生命低於 40% 自動喝
                g6.Equip["acc1"] = Items.MakeUnique("honeypot", 20); g6.ApplyStats();
                g6.Player.Hp = g6.Player.MaxHp * 0.3; Run6(2);
                if (g6.Player.Hp < g6.Player.MaxHp * 0.5) throw new Exception("honeypot did not heal");
                // 橡實：20 秒藏一顆，走開再回來撿
                g6.Enemies.Clear(); g6.Equip["feet"] = Items.MakeUnique("acorn", 20); g6.ApplyStats();
                Run6(60 * 21);
                int hid = g6.HiddenNutCount; double nutX = g6.Player.X;
                g6.Player.X = nutX + 40; Run6(5); g6.Player.X = nutX; g6.Player.Mp = 0; Run6(5);
                Debug.Log($"[Chapter2] acorn: hidden {hid}, after pickup {g6.HiddenNutCount}, mp {g6.Player.Mp:F0}");
                if (hid != 1 || g6.HiddenNutCount != 0 || g6.Player.Mp < 9) throw new Exception("acorn legend wrong");
                // 森林之心：站著不動 1 秒紮根，受到的傷害 ×0.7
                g6.Equip["body"] = Items.MakeMyth("forestheart", 20); g6.ApplyStats(); g6.Player.Form = "bat";
                g6.Enemies.Add(new Enemy("slime", 330, g6.Map.FloorAt(330, 0)) { Awake = false, DeepSleep = true });
                Run6(80);
                Debug.Log($"[Chapter2] forest heart: rooted {g6.Rooted}, taken x{g6.Player.TakenMul:F2}");
                if (!g6.Rooted || Math.Abs(g6.Player.TakenMul - 0.7) > 0.01) throw new Exception("forest heart did not root");
                Shot(g6, frame, pixels, Path.Combine(output, "ch2-gear-root.png"));
                // 熊老闆：蜂蜜罐保底 6 次、森林之心保底 10 次
                int pots = 0, hearts = 0; g6.Drops.List.Clear();
                for (int i = 0; i < 10; i++) g6.BearLoot(g6.Player.X + 260, g6.Player.Y - 20);
                Run6(40);
                foreach (var d in g6.Drops.List) { if (d.Item.Unique == "honeypot") pots++; if (d.Item.Myth == "forestheart") hearts++; }
                Debug.Log($"[Chapter2] bear loot x10: honeypot {pots}, forest heart {hearts}");
                if (pots < 1 || hearts < 1) throw new Exception("bear pity drops wrong");
                // 公會任務板：第 2 章的關卡都能出任務
                var qb = new QuestBook(); for (int i = 0; i < 60; i++) qb.RefreshBoard(new[] { "1-1", "2-1", "2-2", "2-3", "2-4" }, true);

                // 5. 掉寶權重：第 2 章 10000 次裡應該有史詩
                int epic = 0; for (int i = 0; i < 10000; i++) if (Items.RollRarity() == Items.EPIC) epic++;
                if (epic < 100) throw new Exception("chapter 2 epic weight too low: " + epic);
                var c1 = new Game("1-2"); c1.StartStage();
                if (Items.ChapterWeights != null) throw new Exception("chapter weights leaked into 1-2");
                Debug.Log($"[Chapter2] PASS: map unlock, 2-1 render ({boars} boars), boar {order}, wall daze {dazed}, ch2 epic {epic}/10000");
            }
            finally { Rnd.R = rng; Game.W = width; Items.ChapterWeights = null; Items.Ch2Loot = false; Enemy.ResetStatics(); }
        }

        static void Shot(Game g, Frame frame, byte[] pixels, string path)
        {
            frame.Clear(); g.Render(frame); frame.SoftLight = true;
            frame.Composite(pixels, null, 0.8);
            var flipped = new byte[pixels.Length];
            for (int y = 0; y < Game.H; y++) Buffer.BlockCopy(pixels, y * Game.W * 4, flipped, (Game.H - 1 - y) * Game.W * 4, Game.W * 4);
            var t = new Texture2D(Game.W, Game.H, TextureFormat.RGBA32, false);
            t.LoadRawTextureData(flipped); t.Apply();
            File.WriteAllBytes(path, t.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(t);
        }
    }
}
