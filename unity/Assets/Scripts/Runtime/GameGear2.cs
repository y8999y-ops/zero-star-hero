// 第 2 章的裝備效果（2026-12-15 第 5 批，照裝備系統企劃 11.5～11.7）：
//   套裝：孢子散播（狀態流）、蜂巢守衛（召喚小蜜蜂）
//   傳說：熊老闆舔過的蜂蜜罐、啄木鳥的頭痛藥、松鼠藏起來的橡實、野豬的備用獠牙
//   神話：森林之心（站著不動就紮根；六種形態各有額外效果）
//   熊老闆的特別掉落：蜂蜜罐 8%（保底 6 次）、森林之心 1%（保底 10 次）
using System;
using System.Collections.Generic;
using System.Linq;
using PixelFX;

namespace ZeroStar
{
    public partial class Game
    {
        static void GPut(Frame f, double x, double y, uint c)
        {
            int X = (int)Pf.Round(x) - f.Ox, Y = (int)Pf.Round(y) - f.Oy;
            if (X >= 0 && Y >= 0 && X < f.W && Y < f.H) f.Color[Y * f.W + X] = c;
        }

        static readonly uint G_BEE = Col.Hex("#ffd040"), G_BEE_D = Col.Hex("#2a1a08"), G_WING = Col.Hex("#e8f4ff"), G_WING2 = Col.Hex("#a8c0e0");
        static readonly uint[] G_ROOT = { Col.Hex("#6a4424"), Col.Hex("#a0703a"), Col.Hex("#d0a060") }, G_LEAF = { Col.Hex("#2e6a2a"), Col.Hex("#5aa83a"), Col.Hex("#9ad85a") };
        static readonly uint[] G_SPORE = { Col.Hex("#5a8a22"), Col.Hex("#8ec43a"), Col.Hex("#d4f080") };
        static readonly string[] SPORE_PAL = { "#14200a", "#2e4a14", "#5a8a22", "#8ec43a", "#c4e870", "#f0ffc0", "#ffffff" };
        static readonly string[] HONEY_PAL = { "#2a1206", "#5a2a0c", "#a0600e", "#f0a02a", "#ffd870", "#fff4c8", "#ffffff" };

        Enemy GearNearest(double x, double y, double r)
        {
            Enemy best = null; double bd = r;
            foreach (var e in Enemies) { if (e.Dead) continue; double d = Pf.Hypot(e.X - x, (e.Y - y) * 1.4); if (d < bd) { bd = d; best = e; } }
            return best;
        }
        static double GearMidY(Enemy e) { var b = e.Box(); return (b.y0 + b.y1) / 2; }

        // ================= 打中、打倒、被打的時候 =================
        Enemy peckTarget; int peckN, hiveHits;
        static bool Debuffed(Enemy e) { var s = e.St; return s != null && (s.Burn > 0 || s.Slime > 0 || s.Shock > 0 || s.Poison > 0 || s.Wet > 0 || s.Oil > 0 || s.Stuck > 0 || s.Honey > 0); }
        /// 主角的攻擊打到一隻敵人：照敵人改傷害（孢子散播 2 件、頭痛藥），蜂巢守衛 4 件數打中幾下
        Roll GearHit(Enemy e, Roll r)
        {
            if (Town) return r;
            double k = 1;
            if (Player.S.Sets.TryGetValue("spore", out var n) && n >= 2 && Debuffed(e)) k *= 1.15;
            if (Player.Has("peckpill")) { if (e == peckTarget) peckN = Math.Min(10, peckN + 1); else { peckTarget = e; peckN = 0; } k *= 1 + 0.03 * peckN; }
            if (Player.Set4("hive") && ++hiveHits >= 10) { hiveHits = 0; SummonBee(); }
            r.Dmg *= k;
            return r;
        }
        public int PeckStacks => peckN;   // 測試用

        // 孢子散播 4 件：敵人死掉時身上的狀態散到 80 格內的其他敵人；被散到的敵人死掉時不再散（不會無限連鎖）
        readonly HashSet<Enemy> sporeGot = new HashSet<Enemy>();
        static readonly string[] SPREAD = { "burn", "slime", "shock", "poison", "wet", "oil", "honey" };
        class SporeFly { public double X0, Y0, X1, Y1, T; }
        readonly List<SporeFly> sporeFlies = new List<SporeFly>();
        public int SporeSpread;   // 測試用：散出去幾次
        void GearKill(Enemy e)
        {
            if (Player.Set4("spore") && e.St != null && !sporeGot.Contains(e))
            {
                var ids = SPREAD.Where(id => e.St.Get(id) > 0).ToList();
                if (ids.Count > 0)
                {
                    double ey = GearMidY(e); int n = 0;
                    foreach (var o in Enemies.ToArray())
                    {
                        if (o == e || o.Dead || Math.Abs(o.X - e.X) > 80 || Math.Abs(o.Y - e.Y) > 60) continue;
                        foreach (var id in ids) Status.Apply(o, id);
                        sporeGot.Add(o); n++;
                        sporeFlies.Add(new SporeFly { X0 = e.X, Y0 = ey, X1 = o.X, Y1 = GearMidY(o) });
                    }
                    if (n > 0) { SporeSpread++; SpawnLive("collect-burst", Pf.Round(e.X), Pf.Round(ey), new FxOptions { Palette = SPORE_PAL, Light = 0.35, Seed = n }); Sfx("hitL"); }
                }
            }
            sporeGot.Remove(e);
        }

        /// 主角被打到（扣完血之後）：頭痛藥歸零；森林之心＋尖刺星：反彈 50%
        void GearHurt(double dmg)
        {
            peckN = 0; peckTarget = null;
            if (rooted && Player.Form == "spike")
            {
                var e = GearNearest(Player.X, Player.Y - 12, 70);
                if (e != null) { e.Hit(new Roll { Dmg = Math.Max(1, Pf.Round(dmg * 0.5 * rootK)) }, Math.Sign(e.X - Player.X), new HitOpts { Push = 2 }, this); SceneLight.AddFlash(e.X, GearMidY(e), 40, 2, 0.2, "#e09a3a"); }
            }
        }

        // ================= 蜂巢守衛 4 件：小蜜蜂 =================
        class HiveBee { public double X, Y, Vx, Vy, Life, Cd, Ph; public Enemy T; }
        readonly List<HiveBee> hiveBees = new List<HiveBee>();
        public int HiveBeeCount => hiveBees.Count;   // 測試用
        void SummonBee()
        {
            if (hiveBees.Count >= 3) { hiveBees.OrderBy(b => b.Life).First().Life = 8; return; }   // 滿了：最舊那隻續命
            hiveBees.Add(new HiveBee { X = Player.X - Player.Face * 6, Y = Player.Y - 24, Life = 8, Ph = Rnd.Next() * 6 });
            SceneLight.AddFlash(Player.X, Player.Y - 24, 30, 1.6, 0.2, "#ffd040");
        }
        void UpdateHiveBees(double dt)
        {
            int i = 0;
            foreach (var b in hiveBees)
            {
                b.Life -= dt; b.Cd -= dt; b.Ph += dt * 9;
                if (b.T == null || b.T.Dead || Math.Abs(b.T.X - Player.X) > 160) b.T = GearNearest(Player.X, Player.Y - 12, 120);
                double tx, ty, sp;
                if (b.T != null) { tx = b.T.X; ty = GearMidY(b.T); sp = 150; }
                else { tx = Player.X - Player.Face * (10 + i * 7) + Pf.Cos(b.Ph * 0.35 + i * 2) * 6; ty = Player.Y - 28 - i * 3 + Pf.Sin(b.Ph * 0.5 + i) * 3; sp = 120; }
                double dx = tx - b.X, dy = ty - b.Y, d = Math.Max(1, Pf.Hypot(dx, dy));
                double k = Math.Min(1, dt * 6);
                b.Vx += ((dx / d) * Math.Min(sp, d * 6) - b.Vx) * k; b.Vy += ((dy / d) * Math.Min(sp, d * 6) - b.Vy) * k;
                b.X += b.Vx * dt; b.Y += (b.Vy + Pf.Sin(b.Ph) * 18) * dt;
                if (b.T != null && d < 9 && b.Cd <= 0)
                {
                    b.Cd = 0.7;
                    b.T.Hit(Player.RollDmg(0.25), Math.Sign(b.T.X - b.X), new HitOpts { Push = 0.2, Elem = "honey" }, this);
                    b.Vy = -60; b.Vx = -Math.Sign(dx) * 50;   // 叮完彈開一下
                }
                i++;
            }
            hiveBees.RemoveAll(b => b.Life <= 0);
        }

        // ================= 傳說 =================
        double honeyCd;
        class HidNut { public double X, Y, T; public bool Armed; }
        readonly List<HidNut> hidNuts = new List<HidNut>();
        double nutT; string nutStage;
        public int HiddenNutCount => hidNuts.Count;   // 測試用
        readonly HashSet<Enemy> tuskHit = new HashSet<Enemy>();
        void UpdateLegends2(double dt)
        {
            // 熊老闆舔過的蜂蜜罐：生命低於 40% 自動喝一口
            if (honeyCd > 0) honeyCd -= dt;
            if (Player.Has("honeypot") && honeyCd <= 0 && Player.Hp > 0 && Player.Hp < Player.MaxHp * 0.4)
            {
                honeyCd = 60; Player.Hp = Math.Min(Player.MaxHp, Player.Hp + Player.MaxHp * 0.25);
                Sfx("pickup"); SceneLight.AddFlash(Player.X, Player.Y - 12, 60, 2, 0.4, "#ffd870");
                SpawnLive("collect-burst", Pf.Round(Player.X), Pf.Round(Player.Y) - 12, new FxOptions { Palette = HONEY_PAL, Light = 0.4 });
                Say.Show("系統：你喝了一口蜂蜜。……黏黏的，但很好喝。", 2.2);
            }
            // 松鼠藏起來的橡實：每 20 秒在腳邊藏一顆（最多 3 顆）；走開再回來撿
            if (StageId != nutStage) { nutStage = StageId; hidNuts.Clear(); nutT = 0; }
            if (Player.Has("acorn"))
            {
                nutT += dt;
                if (nutT >= 20 && Player.Grounded && hidNuts.Count < 3) { nutT = 0; hidNuts.Add(new HidNut { X = Player.X, Y = Map.FloorAt(Player.X, Player.Y - 8) }); Sfx("land"); }
            }
            foreach (var n in hidNuts)
            {
                n.T += dt; double d = Math.Abs(Player.X - n.X);
                if (d > 26) n.Armed = true;
                if (n.Armed && d < 10 && Math.Abs(Player.Y - n.Y) < 20)
                {
                    n.T = -1; Player.Hp = Math.Min(Player.MaxHp, Player.Hp + Player.MaxHp * 0.05); Player.Mp = Math.Min(Player.MaxMp, Player.Mp + 10);
                    Sfx("pickup"); SpawnLive("collect-burst", Pf.Round(n.X), Pf.Round(n.Y) - 4, new FxOptions { Palette = HONEY_PAL, Light = 0.3 });
                }
            }
            hidNuts.RemoveAll(n => n.T < 0);
            // 野豬的備用獠牙：閃避撞到敵人＝攻擊力 60%＋撞飛
            if (Player.State == "dash" && Player.Has("tusk"))
                HitOnce(new Box(Player.X - 12, Player.X + 12, Player.Y - 24, Player.Y + 2), tuskHit, () => Player.RollDmg(0.6), Player.Face, new HitOpts { Launch = true, Push = 5 });
            else tuskHit.Clear();
        }

        // ================= 神話：森林之心 =================
        double rootStill, rootTick, rootK, rootGrow; bool rooted;
        public bool Rooted => rooted;   // 測試用
        class GPuff { public double X, Y, Vx, Vy, Life; }
        readonly List<GPuff> gPuffs = new List<GPuff>();
        void UpdateForestHeart(double dt)
        {
            Player.TakenMul = 1;
            var fh = MythOn("forestheart");
            bool was = rooted; rooted = false;
            if (fh != null && Player.Hp > 0)
            {
                int st = Items.AwakenStage(fh);
                bool still = Player.Grounded && Math.Abs(Player.Vx) < 4 && Player.State == "move";
                rootStill = still ? rootStill + dt : 0;
                bool full = rootStill >= (st >= 2 ? 0.5 : 1), half = !full && st >= 3 && Player.Grounded && Player.State != "dash";
                rooted = full || half; rootK = full ? 1 : 0.5;
            }
            if (!rooted) { rootTick = 0; rootGrow = Math.Max(0, rootGrow - dt * 4); return; }
            if (!was) { SceneLight.AddFlash(Player.X, Player.Y - 4, 40, 1.5, 0.25, "#9ad85a"); Sfx("land"); }
            rootGrow = Math.Min(1, rootGrow + dt * 3);
            Player.TakenMul = 1 - 0.3 * rootK;
            Player.Hp = Math.Min(Player.MaxHp, Player.Hp + Player.MaxHp * 0.02 * rootK * dt);
            if (Math.Floor((rootTick + dt) / 0.35) > Math.Floor(rootTick / 0.35)) gPuffs.Add(new GPuff { X = Player.X + (Rnd.Next() - 0.5) * 34, Y = Player.Y - 2, Vx = 0, Vy = -18 - Rnd.Next() * 10, Life = 1.1 });   // 回血中：綠色光點往上飄
            double period(double p) => p / rootK;   // 走路時（效果減半）間隔加倍
            double prev = rootTick; rootTick += dt;
            bool Every(double p) => Math.Floor(rootTick / period(p)) > Math.Floor(prev / period(p));
            double fx = Player.X, fy = Map.FloorAt(Player.X, Player.Y - 8);
            switch (Player.Form)
            {
                case "star":   // 每 1.5 秒自動射一發小星屑（對準最近的敵人）
                    if (Every(1.5)) { var e = GearNearest(fx, Player.Y - 12, 200); double dir = e != null ? Math.Sign(e.X - fx) : Player.Face; if (dir == 0) dir = Player.Face; double vy = e != null ? Math.Max(-160, Math.Min(160, (GearMidY(e) - (Player.Y - 14)) * 300 / Math.Max(40, Math.Abs(e.X - fx)))) : 0; SpawnShotlet(fx + dir * 10, Player.Y - 14, dir, "star", vy, 0.6, 0.7); }
                    break;
                case "slime":   // 腳下慢慢冒出黏液
                    if (Every(1.5)) Hazards.AddTemp("goo", Pf.Round(fx), fy, 34, 2.5);
                    break;
                case "can":     // 每 2 秒震地一次
                    if (Every(2)) GroundSlam(fx, Player.Y, 54, 0.6);
                    break;
                case "bat":     // 周圍冒出毒孢子：旁邊的敵人中毒
                    if (Every(1))
                    {
                        foreach (var e in Enemies.ToArray()) if (!e.Dead && Math.Abs(e.X - fx) < 50 && Math.Abs(e.Y - Player.Y) < 40) Status.Apply(e, "poison");
                        for (int k = 0; k < 6; k++) gPuffs.Add(new GPuff { X = fx + (Rnd.Next() - 0.5) * 30, Y = fy - 2, Vx = (Rnd.Next() - 0.5) * 30, Vy = -14 - Rnd.Next() * 16, Life = 1 + Rnd.Next() * 0.5 });
                    }
                    break;
                case "paw":     // 大招魔力每秒 +2
                    Player.Mp = Math.Min(Player.MaxMp, Player.Mp + 2 * rootK * dt);
                    break;
            }
        }

        // ================= 每一步、畫 =================
        void GearUpdate(double dt)
        {
            if (Town) { Player.TakenMul = 1; return; }
            UpdateHiveBees(dt);
            UpdateLegends2(dt);
            UpdateForestHeart(dt);
            foreach (var s in sporeFlies) s.T += dt;
            sporeFlies.RemoveAll(s => s.T > 0.4);
            foreach (var p in gPuffs) { p.Life -= dt; p.X += p.Vx * dt; p.Y += p.Vy * dt; p.Vx *= 1 - dt; }
            gPuffs.RemoveAll(p => p.Life <= 0);
        }
        void GearDraw(Frame frame)
        {
            if (Town) return;
            // 藏起來的橡實（快到時間時閃一下）
            if (hidNuts.Count > 0)
            {
                var an = Baked.Anim("acorn");
                foreach (var n in hidNuts) { Blit.DrawScaled(frame, an, 0, n.X, n.Y, false, 1, 1); if (n.Armed && (int)(n.T * 2) % 3 == 0) GPut(frame, n.X + 3, n.Y - 7, G_WING); }
            }
            // 孢子散播：從死掉的敵人飛到旁邊的敵人（三顆孢子，拋物線）
            foreach (var s in sporeFlies)
            {
                double u = s.T / 0.4;
                for (int k = 0; k < 3; k++) { double q = Math.Max(0, Math.Min(1, u - k * 0.12)); double x = s.X0 + (s.X1 - s.X0) * q, y = s.Y0 + (s.Y1 - s.Y0) * q - Pf.Sin(q * Math.PI) * 14; GPut(frame, x, y, G_SPORE[2 - k]); if (k == 0) GPut(frame, x + 1, y, G_SPORE[1]); }
            }
            // 小蜜蜂（7×4）：黃黑條紋身體、深色螫針、前面一點眼睛、上面一對白翅膀上下拍
            foreach (var b in hiveBees)
            {
                if (b.Life < 1.5 && (int)(b.Life * 8) % 2 == 0) continue;   // 快消失：閃
                double f = b.Vx >= 0 ? 1 : -1, x = Pf.Round(b.X), y = Pf.Round(b.Y); bool up = (int)(b.Ph * 2) % 2 == 0;
                GPut(frame, x - 3 * f, y, G_BEE_D);
                GPut(frame, x - 2 * f, y, G_BEE); GPut(frame, x - f, y, G_BEE_D); GPut(frame, x, y, G_BEE); GPut(frame, x + f, y, G_BEE_D); GPut(frame, x + 2 * f, y, G_BEE);
                GPut(frame, x - f, y + 1, G_BEE); GPut(frame, x, y + 1, G_BEE_D); GPut(frame, x + f, y + 1, G_BEE);
                GPut(frame, x + 3 * f, y, G_BEE_D); GPut(frame, x + 2 * f, y - 1, G_BEE);
                if (up) { GPut(frame, x - f, y - 1, G_WING); GPut(frame, x, y - 1, G_WING); GPut(frame, x - f, y - 2, G_WING); GPut(frame, x - 2 * f, y - 2, G_WING2); }
                else { GPut(frame, x - f, y - 1, G_WING); GPut(frame, x - 2 * f, y - 1, G_WING2); GPut(frame, x, y - 1, G_WING2); }
            }
        }

        /// 畫在前景（草）之後：紮根的根和小芽、往上飄的光點（不然會被草和主角蓋住）
        void GearDrawFront(Frame frame)
        {
            if (Town) return;
            // 紮根：根沿著地面往兩邊爬（淺褐色，看得出來），腳邊冒出兩株小芽
            if (rootGrow > 0)
            {
                double x = Pf.Round(Player.X), y = Map.FloorAt(Player.X, Player.Y - 8) - 1;
                int len = (int)Math.Round(15 * rootGrow);
                foreach (var d in new[] { -1, 1 })
                    for (int k = 0; k < len; k++)
                    {
                        double wy = (k % 6 == 3 || k % 6 == 4) ? -1 : 0;   // 一點點起伏
                        GPut(frame, x + d * (3 + k), y + wy, G_ROOT[k < 6 ? 2 : k < 11 ? 1 : 0]);
                        if (k == 9) { GPut(frame, x + d * (3 + k), y - 1 + wy, G_ROOT[1]); GPut(frame, x + d * (4 + k), y - 2 + wy, G_ROOT[0]); }   // 分岔往上翹
                    }
                int sh = (int)Math.Round(3 * Math.Max(0, rootGrow - 0.3) / 0.7);
                foreach (var d in new[] { -13, 14 })
                {
                    for (int k = 1; k <= sh; k++) GPut(frame, x + d, y - k, G_LEAF[1]);
                    if (sh >= 3) { GPut(frame, x + d - 1, y - sh - 1, G_LEAF[2]); GPut(frame, x + d + 1, y - sh, G_LEAF[2]); GPut(frame, x + d - 2, y - sh, G_LEAF[0]); }
                }
            }
            foreach (var p in gPuffs) GPut(frame, p.X, p.Y, G_SPORE[p.Life > 0.8 ? 2 : p.Life > 0.4 ? 1 : 0]);
        }

        // ================= 熊老闆的特別掉落 =================
        public int PityBearPot, PityBearMyth;
        public void BearLoot(double x, double y)
        {
            int il = IlvlNow(2);
            if (Rnd.Next() < 0.08 || PityBearPot >= 5) { PityBearPot = 0; DropSpecial(Items.MakeUnique("honeypot", il), x - 14, y); }
            else PityBearPot++;
            if (Rnd.Next() < 0.01 || PityBearMyth >= 9) { PityBearMyth = 0; After(400, () => DropSpecial(Items.MakeMyth("forestheart", il), x + 14, y)); }
            else PityBearMyth++;
        }
        void DropSpecial(Item it, double x, double y)
        {
            Drops.Add(it, x, y, null);
            SlowT = 0.9; Fx.Shake(0.4, 3);
            SceneLight.AddFlash(x, y, 110, 4, 1, it.Rarity == Items.MYTH ? "#fff0a0" : "#ff8a2a");
            Say.Unshift(it.Rarity == Items.MYTH ? "系統：……金色的光。熊老闆一直守著的，就是這個嗎？" : "系統：……熊老闆的蜂蜜罐掉出來了。還有一點點。", 2.8);
        }
    }
}
