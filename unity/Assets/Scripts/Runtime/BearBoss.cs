// 第二章王「熊老闆」（2-4 熊老闆的巢，2026-12-15 第 2 章第 4 批；造型是使用者通過的 game/fx/forest/bear-boss-v2.js，烘成 anims 的 bear:姿勢）。
// 招式（企劃書 8b）：
//   衝撞：低頭、腳下一直揚灰（預兆）→ 往主角那邊直線衝到房間的牆 → 撞牆暈一下（破綻）
//   熊掌拍地：舉掌大吼（預兆）→ 一掌拍地，旁邊直接受傷，兩邊各一道貼地的震波（跳過去）
//   丟東西：把蜂窩或木頭拉到頭後面（預兆）→ 甩出去。蜂窩：拋物線砸下來破成一灘蜂蜜（主角踩到變慢）＋一小群蜜蜂追一段；木頭：落地往主角滾
//   血剩一半：坐下來抱著蜂蜜罐吃（破綻，受傷 ×1.5，慢慢補 12% 血）→ 吃飽狂暴：預兆變短、衝更快、身上冒紅色的氣
// 弱點：肚子上那塊發光的星星碎片，打中 ×1.5。打倒：倒下、金幣、星箱、碎片飛向主角被吸收。
// 主程式的接觸傷害跳過它（K.Dmg = 0），撞人自己處理；元素狀態不作用在王身上（Status 擋掉 IsBoss）。
using System;
using System.Collections.Generic;
using System.Linq;
using PixelFX;

namespace ZeroStar
{
    /// 王共通：王戰中主角死掉時要知道王是不是已經在倒下了
    public interface IBossFight { bool IsDying { get; } }

    public class BearBoss : Enemy, IBossFight
    {
        public const double BEAR_HP = 10000;
        const double FLOOR_SPEED = 255, WAVE_V = 170;
        static readonly EnemyKind KIND = new EnemyKind { Name = "bear", Dmg = 0, W = 26, H = 92, Fly = false };
        static readonly string[] POSES = { "idle", "rear", "slam", "charge", "throw", "eat" };
        static Dictionary<string, Anim> baked;
        static void Bake() { if (baked != null) return; baked = new Dictionary<string, Anim>(); foreach (var p in POSES) baked[p] = Baked.Anim("bear:" + p); }
        static uint C(string s) => Col.Hex(s);
        static readonly uint[] DIRT = new[] { "#2a1a10", "#5a3a22", "#8a6040", "#c8a070", "#fff0c8" }.Select(C).ToArray();
        static readonly uint[] HONEY = new[] { "#6a3a08", "#b0701a", "#e8a830", "#ffd868", "#fff6c8" }.Select(C).ToArray();
        static readonly uint[] GOLD = new[] { "#8a5a0c", "#d8a020", "#ffd84a", "#fff6c0", "#ffffff" }.Select(C).ToArray();
        static readonly uint RAGE = C("#ff5a4a"), RAGE2 = C("#a01a20"), BEE = C("#ffd040"), BEE_D = C("#1a1208");
        static readonly string[] GOLD_P = { "#8a5a0c", "#d8a020", "#ffd84a", "#fff6c0", "#ffffff" };

        class Wave { public double x, d, life; }
        class Thrown { public string type; public double x, y, vx, vy, t; public bool rolling, done; }
        class Puddle { public double x, life; }
        class Bee { public double x, y, vx, vy, life, cd; }

        public override bool IsBoss => true;
        readonly Game G;
        public readonly double Floor;
        public string State = "intro", Pose = "idle", LastMove = ""; public double Tt, BClock, Flash, Dying; public bool Ate, Rage, Roared, Dropped, ThrowHive = true;
        double runDir, dustT; bool hitThisRun;
        readonly List<Wave> waves = new List<Wave>(); readonly List<Thrown> thrown = new List<Thrown>(); readonly List<Puddle> puddles = new List<Puddle>(); readonly List<Bee> bees = new List<Bee>();
        (double x, double y, double t, bool done)? shardFly;

        public BearBoss(double x, double floor, Game g) : base(KIND, "bear", x, floor)
        {
            Bake();
            G = g; Floor = floor; Hp = MaxHp = BEAR_HP; Awake = true; Face = -1;
            G.BossName = "森林老大·熊老闆";
            G.BossBar(1, 1);
        }
        double Tm => Rage ? 0.72 : 1;
        bool IBossFight.IsDying => Dying != 0;
        public bool IsDyingNow => Dying != 0;
        public override (double x0, double x1, double y0, double y1) Box() => (Xp - 26, Xp + 26, Yp - (State == "charge" ? 70 : 92), Yp);
        (double x, double y) ShardPos() => (Xp + Face * 6, Yp - 44);
        (double l, double r) Lock => G.BossLock();

        // ---- 受傷：碎片 ×1.5、吃蜂蜜和撞牆暈的時候 ×1.5
        public override void Hit(Roll roll, double dir, HitOpts opts, IWorld world, Box? area = null)
        {
            if (State == "intro" || Dying != 0 || Dead_) return;
            double dmg = roll.Dmg; bool crit = roll.Crit;
            var (sx, sy) = ShardPos();
            bool weak = area != null && sx >= area.Value.X0 - 4 && sx <= area.Value.X1 + 4 && sy >= area.Value.Y0 - 4 && sy <= area.Value.Y1 + 4;
            if (weak) { dmg *= 1.5; crit = true; }
            if (State == "eat" || State == "bonk") dmg *= 1.5;
            double d = Math.Max(1, Pf.Round(dmg * (0.9 + Rnd.Next() * 0.2)));
            Hp -= d; Flash = 0.07;
            var b = Box(); double hx = Math.Max(b.x0, Math.Min(b.x1, G.Player.X + dir * 6));
            G.Combat.Hit(weak ? sx : hx, weak ? sy : Yp - 50, dir, weak || opts.Launch || crit);
            if (weak) SceneLight.AddFlash(sx, sy, 40, 2.5, 0.15, "#ffd84a");
            G.Sfx(weak || crit ? "crit" : opts.Launch ? "hitH" : "hitL");
            G.Combat.Damage(this, Xp, b.y0 - 4, d, crit, opts.Launch);
            G.BossBar(Math.Max(0, Hp) / BEAR_HP, Rage ? 2 : 1);
            if (Hp <= 0) StartDeath();
        }
        public override void Tick(double dmg, IWorld w, bool small = false) { }

        void Go(string s, string say = null) { State = s; Tt = 0; if (say != null) G.Say.Unshift(say, 2.6); }

        public override void Update(double dt, Player player, IWorld world)
        {
            BClock += dt; Tt += dt; Flash -= dt;
            var P = G.Player;
            UpdateHazards(dt, P);
            if (Dying != 0) { UpdateDeath(dt, P); return; }
            double toward = P.X >= Xp ? 1 : -1;
            switch (State)
            {
                case "intro":
                    // 原本在房間裡打呼；主角進來 → 站起來舉掌大吼 → 嗆聲
                    Pose = "rear"; Face = toward;
                    if (!Roared && Tt > 0.5) { Roared = true; G.Fx.Shake(0.9, 3, true); G.Sfx("roar"); G.Sfx("music=boss"); G.Say.Show("熊老闆：誰在吵本大王睡覺……一顆星星？剛好，配蜂蜜吃。", 3.2); }
                    if (Tt > 2.4) { G.Say.Unshift("系統：……牠肚子上那塊在發光。是星星碎片。打那裡。", 2.8); Go("idle"); }
                    break;
                case "idle":
                    Pose = "idle"; Face = toward; Vx = 0;
                    if (!Ate && Hp / BEAR_HP <= 0.5) { Ate = true; Go("eat", "系統：牠坐下來吃蜂蜜了！吃東西的時候最沒防備——現在！"); break; }
                    if (Tt < 0.9 * Tm) break;
                    var moves = new[] { "charge", "slam", "throw" }; string m;
                    do m = moves[(int)Math.Floor(Rnd.Next() * moves.Length)]; while (m == LastMove);
                    LastMove = m;
                    Go(m == "charge" ? "lean" : m == "slam" ? "rear" : "throw");
                    break;
                case "lean":
                    // 衝撞預兆：身體壓低、後腳刨土揚灰，最後 0.25 秒才固定方向
                    Pose = "charge"; if (Tt < 0.75 * Tm - 0.25) Face = toward;
                    if ((dustT -= dt) <= 0) { dustT = 0.07; G.Combat.Dust("step", Xp - Face * 22, Yp); }
                    if (Tt >= 0.75 * Tm) { runDir = Face; hitThisRun = false; G.Sfx("dash"); Go("charge"); }
                    break;
                case "charge":
                {
                    Pose = "charge"; Face = runDir;
                    Xp += runDir * FLOOR_SPEED * (Rage ? 1.2 : 1) * dt;
                    if ((dustT -= dt) <= 0) { dustT = 0.05; G.Combat.Dust("step", Xp - runDir * 20, Yp); }
                    var (l, r) = Lock;
                    if ((runDir > 0 && Xp >= r - 30) || (runDir < 0 && Xp <= l + 30))
                    {
                        Xp = Math.Max(l + 30, Math.Min(r - 30, Xp));
                        G.Fx.Shake(0.4, 3); G.Sfx("clank"); G.Dust(Xp + runDir * 26, Yp - 30, 8); SceneLight.AddFlash(Xp + runDir * 26, Yp - 40, 50, 1.6, 0.2, "#fff0c8");
                        Go("bonk", "系統：撞牆了！牠頭昏了，快打！");
                    }
                    break;
                }
                case "bonk": Pose = "idle"; if (Tt > 1.1) Go("idle"); break;
                case "rear":
                    Pose = "rear"; Face = toward;
                    if (Tt > 0.3 && Tt - dt <= 0.3) G.Sfx("roar");
                    if (Tt >= 0.65 * Tm) Go("slam");
                    break;
                case "slam":
                    Pose = "slam";
                    if (Tt >= 0.16 && Tt - dt < 0.16)
                    {
                        double gx = Xp + Face * 34;
                        G.Fx.Shake(0.5, 4); G.Sfx("land:true"); SceneLight.AddFlash(gx, Yp - 4, 70, 2.4, 0.3, "#ffd890");
                        G.Dust(gx, Yp, 10);
                        foreach (double d in new[] { -1.0, 1.0 }) waves.Add(new Wave { x = gx + d * 10, d = d, life = 1.7 });
                        if (Math.Abs(P.X - gx) < 40 && P.Y > Yp - 40) G.BossHurt(22, gx);
                    }
                    if (Tt > 0.9) Go("idle");
                    break;
                case "throw":
                    Pose = "throw"; if (Tt < 0.5) Face = toward;
                    if (Tt >= 0.66 && Tt - dt < 0.66) Throw(P);
                    if (Tt > 1.2) Go("idle");
                    break;
                case "eat":
                    // 坐下吃蜂蜜：慢慢補血；吃完狂暴
                    Pose = "eat";
                    Hp = Math.Min(BEAR_HP, Hp + BEAR_HP * 0.12 * dt / 2.8); G.BossBar(Hp / BEAR_HP, 1);
                    if (Tt >= 2.8) { Rage = true; G.BossBar(Hp / BEAR_HP, 2); G.Fx.Shake(0.8, 3, true); G.Sfx("roar"); G.Sfx("tempo=1.08"); Go("idle", "熊老闆：……吃飽了。換你被吃。"); }
                    break;
            }
            // 撞到主角：衝的時候很痛，其他時候輕輕推開
            if (State != "intro" && State != "eat")
            {
                var b = Box();
                if (b.x0 < P.X + 7 && b.x1 > P.X - 7 && b.y0 < P.Y && b.y1 > P.Y - 20)
                {
                    if (State == "charge") { if (!hitThisRun && G.BossHurt(24, Xp)) hitThisRun = true; }
                    else G.BossHurt(10, Xp);
                }
            }
        }

        void Throw(Player P)
        {
            // 甩出去的那隻手在頭頂前面
            double x0 = Xp + Face * 14, y0 = Yp - 104, tx = P.X, T = 0.85;
            string type = ThrowHive ? "hive" : "log"; ThrowHive = !ThrowHive;
            if (type == "log") { tx = Xp + Face * 70; T = 0.5; }   // 木頭：丟在前面，落地往主角滾
            thrown.Add(new Thrown { type = type, x = x0, y = y0, vx = (tx - x0) / T, vy = (Floor - 4 - y0 - 0.5 * 700 * T * T) / T });
            G.Sfx("dash");
        }

        // ---- 飛出去的東西、地上的震波、蜂蜜、蜜蜂
        void UpdateHazards(double dt, Player P)
        {
            foreach (var w in waves)
            {
                w.life -= dt; w.x += w.d * WAVE_V * (Rage ? 1.15 : 1) * dt;
                var (l, r) = Lock; if (w.x < l + 4 || w.x > r - 4) w.life = 0;
                if (w.life > 0 && Math.Abs(P.X - w.x) < 7 && P.Y > Floor - 6 && P.Grounded) G.BossHurt(18, w.x);   // 貼地的震波：跳起來就躲掉
            }
            waves.RemoveAll(w => w.life <= 0);
            foreach (var t in thrown)
            {
                t.t += dt;
                if (!t.rolling)
                {
                    t.vy += 700 * dt; t.x += t.vx * dt; t.y += t.vy * dt;
                    if (Math.Abs(P.X - t.x) < 12 && t.y > P.Y - 24 && t.y < P.Y + 4 && G.BossHurt(t.type == "log" ? 16 : 12, t.x)) { if (t.type == "hive") Burst(t); else t.done = true; continue; }
                    if (t.y >= Floor)
                    {
                        t.y = Floor;
                        if (t.type == "hive") Burst(t);
                        else { t.rolling = true; t.vx = (P.X >= t.x ? 1 : -1) * 150 * (Rage ? 1.2 : 1); G.Dust(t.x, Floor, 5); G.Sfx("land"); }
                    }
                }
                else
                {
                    t.x += t.vx * dt; var (l, r) = Lock;
                    if (t.x < l + 10 || t.x > r - 10) { t.done = true; G.Dust(t.x, Floor, 6); G.Sfx("clank"); }
                    if (Math.Abs(P.X - t.x) < 18 && P.Y > Floor - 26 && G.BossHurt(16, t.x)) { }
                }
                if (t.t > 6) t.done = true;
            }
            thrown.RemoveAll(t => t.done);
            foreach (var p in puddles)
            {
                p.life -= dt;
                if (Math.Abs(P.X - p.x) < 24 && P.Y > Floor - 4 && P.BuffT <= 0.2) { P.BuffAtk = 0; P.BuffSpd = 0; P.BuffMove = -0.35; P.BuffT = 1.2; }   // 踩到蜂蜜：變慢一下（借用祭壇加速的欄位，負的）
            }
            puddles.RemoveAll(p => p.life <= 0);
            foreach (var b in bees)
            {
                // 蜜蜂：追主角一小段，越來越慢；碰到叮一下（0.6 秒一次）
                b.life -= dt; b.cd -= dt;
                double ax = P.X - b.x, ay = P.Y - 14 - b.y, al = Math.Max(1, Pf.Hypot(ax, ay)), sp = 70 * Math.Min(1, b.life / 1.5) + 20;
                b.vx += (ax / al * sp - b.vx) * Math.Min(1, 3 * dt) + (Rnd.Next() - 0.5) * 200 * dt; b.vy += (ay / al * sp - b.vy) * Math.Min(1, 3 * dt) + (Rnd.Next() - 0.5) * 200 * dt;
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.cd <= 0 && Math.Abs(P.X - b.x) < 8 && Math.Abs(P.Y - 12 - b.y) < 12 && G.BossHurt(4, b.x)) b.cd = 0.6;
            }
            bees.RemoveAll(b => b.life <= 0);
        }
        void Burst(Thrown t)
        {
            t.done = true;
            puddles.Add(new Puddle { x = t.x, life = 6 });
            for (int i = 0; i < 4; i++) bees.Add(new Bee { x = t.x + (i - 1.5) * 5, y = Floor - 10, vx = (i - 1.5) * 40, vy = -60, life = 3.2, cd = 0.4 });
            G.SpawnLive("hit-spark", Pf.Round(t.x), Pf.Round(Floor - 4), new FxOptions { Palette = new[] { "#6a3a08", "#b0701a", "#e8a830", "#ffd868", "#fff6c8", "#ffffff" }, Angle = -Math.PI / 2, Light = 0.4 }, 1.2);
            G.Sfx("hitL"); G.Dust(t.x, Floor, 5);
        }

        // ---- 打倒
        void StartDeath()
        {
            Dying = 0.001; State = "dying"; Tt = 0; waves.Clear(); thrown.Clear(); bees.Clear();
            G.Fx.HitStop(0.25); G.Fx.Shake(0.8, 4); SceneLight.AddFlash(Xp, Yp - 50, 140, 3.5, 1, "#fff6c0"); G.Sfx("roar"); G.Sfx("music=");
            G.Say.Unshift("系統：倒了……熊老闆倒了！", 2.4);
        }
        void UpdateDeath(double dt, Player P)
        {
            Dying += dt; Pose = "eat";
            if (Dying > 0.6 && Dying - dt <= 0.6) { G.DropCoins(Xp, Yp - 40, 50); G.Dust(Xp, Yp, 12); G.Fx.Shake(0.4, 3); G.Sfx("land:true"); }
            if (Dying > 1.4 && !Dropped)
            {
                Dropped = true; G.BossDropLoot(Xp, Yp - 16); G.BearLoot(Xp, Yp - 30);   // 蜂蜜罐 8%、森林之心 1%（各有保底）
                // 熊掌星的靈核：一定掉（第一次＝解鎖熊掌星；之後＝熊掌星的 1 顆靈核）
                G.Drops.Add(Items.MakeCore("paw"), Xp + Face * 20, Yp - 50, 1);
                G.Say.Unshift("系統：……熊老闆的靈核！吸收它，那雙大熊掌就是你的了。", 3);
            }
            if (Dying > 2.0 && shardFly == null) { var (sx, sy) = ShardPos(); shardFly = (sx, sy, 0, false); }
            if (shardFly is var sf && sf != null && !sf.Value.done)
            {
                var s = sf.Value; s.t += dt;
                double k = Math.Min(1, s.t / 0.9), tx = P.X, ty = P.Y - 12;
                s.x += (tx - s.x) * Math.Min(1, dt * (2 + k * 10)); s.y += (ty - s.y) * Math.Min(1, dt * (2 + k * 10)) - Pf.Sin(k * Math.PI) * 30 * dt;
                if (Pf.Hypot(tx - s.x, ty - s.y) < 6 || s.t > 1.6)
                {
                    s.done = true;
                    G.SpawnLive("collect-burst", Pf.Round(tx), Pf.Round(ty), new FxOptions { Palette = GOLD_P, Light = 0.6 });
                    SceneLight.AddFlash(tx, ty, 90, 3, 0.6, "#ffd84a");
                    G.GainXp(260);
                    G.Say.Unshift("系統：吸收了熊老闆吞下去的星星碎片！……你又亮了一點點。", 3);
                }
                shardFly = s;
            }
            if (Dying > 4.4) Dead_ = true;
        }

        public override void Lights(List<LightSrc> list)
        {
            if (Dead_) return;
            var (sx, sy) = ShardPos();
            if (Dying == 0) list.Add(new LightSrc(sx, sy, 40, 1.2 + 0.3 * Pf.Sin(BClock * 4), "#ffd84a"));
            if (Rage && Dying == 0) list.Add(new LightSrc(Xp, Yp - 50, 60, 0.7, "#ff5a3a"));
            foreach (var p in puddles) list.Add(new LightSrc(p.x, Floor - 4, 26, 0.6, "#ffc040"));
            if (shardFly is var sf && sf != null && !sf.Value.done) list.Add(new LightSrc(sf.Value.x, sf.Value.y, 40, 2.5, "#ffd84a"));
        }

        // ---- 畫
        public override void Draw(Frame frame, FxSystem fx, double simMs)
        {
            if (Dead_) return;
            int W = frame.W, H = frame.H, ox = frame.Ox, oy = frame.Oy; var Cb = frame.Color; var Lb = frame.Light;
            void Put(double x, double y, uint c, bool glow = false) { int sx = (int)Pf.Round(x) - ox, sy = (int)Pf.Round(y) - oy; if (sx >= 0 && sy >= 0 && sx < W && sy < H) { Cb[sy * W + sx] = c; if (glow) Lb[sy * W + sx] = c; } }
            double fl = Floor;
            // 地上：蜂蜜、震波
            foreach (var p in puddles)
            {
                double hw = 22 * Math.Min(1, p.life * 2);
                for (double i = -hw; i <= hw; i++) { double a = Math.Abs(i) / Math.Max(1, hw); Put(p.x + i, fl - 1, a > 0.9 ? HONEY[0] : HONEY[1]); if (a < 0.85) Put(p.x + i, fl - 2, a > 0.6 ? HONEY[1] : HONEY[2]); if (a < 0.5) Put(p.x + i, fl - 3, i < -hw * 0.2 && i > -hw * 0.45 ? HONEY[4] : HONEY[3]); }
            }
            foreach (var w in waves)
            {
                double k = Math.Min(1, w.life / 1.7);
                for (int i = -5; i <= 5; i++) { double h = Pf.Round(7 * (1 - Math.Abs(i) / 6.0) * (0.6 + 0.4 * k)); for (int y = 0; y < h; y++) Put(w.x + i * -w.d, fl - 1 - y, DIRT[y == h - 1 ? 4 : y > h - 3 ? 3 : 2]); }
                for (int i = 0; i < 3; i++) Put(w.x - w.d * (8 + i * 3), fl - 2 - ((i + (int)(BClock * 20)) % 3), DIRT[1]);
            }
            // 熊本體（圖朝右，Face<0 左右翻）
            var anim = baked.TryGetValue(Pose, out var an) ? an : baked["idle"];
            double tt = State == "intro" ? Math.Min(Tt, 0.6) : State == "lean" ? 0 : State == "rear" ? Math.Min(Tt / (0.65 * Tm) * 0.6, 0.6) : State == "bonk" ? 0 : Tt;
            if (Dying != 0) tt = Math.Min(Dying, 0.6);
            int nf = anim.Frames.Length, fi = anim.Loop ? (int)(Math.Floor(tt * anim.Fps) % nf) : Math.Min(nf - 1, (int)Math.Floor(tt * anim.Fps));
            if (State == "idle" || State == "intro" && false) fi = (int)(Math.Floor(BClock * anim.Fps) % nf);
            double sway = State == "bonk" ? Pf.Round(Pf.Sin(BClock * 16)) : 0;
            BlitFlip(frame, anim.Frames[fi], Xp + sway, Yp + 1, Face < 0, Flash > 0 ? 0.7 : Dying != 0 ? -Math.Min(0.6, Dying / 3) : 0);
            // 撞牆暈：頭上轉星星；狂暴：身上冒紅色的氣
            if (State == "bonk") for (int k = 0; k < 3; k++) { double a = BClock * 4 + k * 2.1, x = Xp + Pf.Cos(a) * 16, y = Yp - 112 + Pf.Sin(a) * 4; Put(x, y, GOLD[3]); Put(x - 1, y, GOLD[2]); Put(x + 1, y, GOLD[2]); Put(x, y - 1, GOLD[2]); Put(x, y + 1, GOLD[2]); }
            if (Rage && Dying == 0) for (int k = 0; k < 5; k++) { double a = (BClock * 0.8 + k * 0.2) % 1, x = Xp - 22 + k * 11 + Pf.Sin(a * 6 + k) * 2, y = Yp - 96 - a * 20; if (a < 0.75) Put(x, y, a < 0.3 ? RAGE : RAGE2); }
            // 飛出去的蜂窩、滾的木頭
            foreach (var t in thrown)
            {
                if (t.type == "hive") ObjArt.Draw(frame, "hive", t.x, t.y + 12);
                else { ObjArt.Draw(frame, "log", t.x, t.y + (t.rolling ? 1 : 10), false, double.MinValue, t.vx < 0); if (t.rolling && (int)(t.t * 20) % 2 == 0) Put(t.x - Math.Sign(t.vx) * 20, fl - 2, DIRT[2]); }
            }
            foreach (var b in bees) { Put(b.x, b.y, BEE, true); Put(b.x + (b.vx > 0 ? -1 : 1), b.y, BEE_D); }
            if (shardFly is var sf && sf != null && !sf.Value.done) foreach (var (dx, dy, c) in SHARD) Put(sf.Value.x + dx, sf.Value.y + dy, GOLD[c], true);
        }
        static readonly (int dx, int dy, int c)[] SHARD = { (0, -3, 4), (-1, -2, 3), (0, -2, 4), (1, -2, 3), (-2, -1, 2), (-1, -1, 3), (0, -1, 4), (1, -1, 3), (2, -1, 2), (-1, 0, 2), (0, 0, 3), (1, 0, 2), (0, 1, 2) };

        /// 貼一張烘好的圖（可以左右翻）；tint＞0 往白（受傷閃白），＜0 往暗（倒下）
        static void BlitFlip(Frame frame, AnimFrame s, double x, double y, bool flip, double tint)
        {
            if (s.W == 0) return;
            int W = frame.W, H = frame.H; var Cb = frame.Color; var L = frame.Light; int bx = (int)Pf.Round(x) - frame.Ox, by = (int)Pf.Round(y) - frame.Oy;
            for (int yy = 0; yy < s.H; yy++)
            {
                int py = by + s.Ly + yy; if (py < 0 || py >= H) continue;
                for (int xx = 0; xx < s.W; xx++)
                {
                    int px = flip ? bx - s.Lx - xx : bx + s.Lx + xx; if (px < 0 || px >= W) continue;
                    uint c = s.Color[yy * s.W + xx]; int j = py * W + px;
                    if (c != 0)
                    {
                        double r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255, a = (c >> 24) / 255.0;
                        if (tint > 0) { r += (255 - r) * tint; g += (255 - g) * tint; b += (255 - b) * tint; }
                        else if (tint < 0) { r *= 1 + tint; g *= 1 + tint; b *= 1 + tint; }
                        uint d = Cb[j];
                        if (a < 0.99) { r = r * a + (d & 255) * (1 - a); g = g * a + ((d >> 8) & 255) * (1 - a); b = b * a + ((d >> 16) & 255) * (1 - a); }
                        Cb[j] = 0xff000000u | ((uint)Pf.ToInt32(b) << 16) | ((uint)Pf.ToInt32(g) << 8) | (uint)Pf.ToInt32(r);
                    }
                    if (s.Light != null)
                    {
                        uint l = s.Light[yy * s.W + xx];
                        if (l != 0) { uint dd = L[j]; L[j] = 0xff000000u | ((uint)Math.Min(255, ((dd >> 16) & 255) + ((l >> 16) & 255)) << 16) | ((uint)Math.Min(255, ((dd >> 8) & 255) + ((l >> 8) & 255)) << 8) | (uint)Math.Min(255, (dd & 255) + (l & 255)); }
                    }
                }
            }
        }
    }
}
