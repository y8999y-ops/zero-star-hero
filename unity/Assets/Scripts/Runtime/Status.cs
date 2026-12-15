// game/src/status.js 翻成 C#：元素狀態與反應（只作用在敵人身上）。
// 狀態：燃燒 burn、黏液 slime、帶電 shock、毒 poison、潮濕 wet、油汙 oil
// 反應：黏液／油汙＋燃燒＝大火、潮濕＋帶電＝感電連鎖、潮濕＋燃燒＝蒸氣、毒＋燃燒＝毒氣爆炸、黏液＋帶電＝麻痺黏住
// 2026-12-01（scene-fx skill §9）：
//   沾上的元素「包住」身體（照 Mushreb DEV LOG.05 雪的堆積遮罩）：每一格分數＝離頭頂多遠＋雜訊，
//   元素越多門檻越低，從頭頂往下一塊一塊長，最多蓋住約一半；剛沾上 0.15 秒長出來，快消退時從下往上退。
//   反應從打中的地方沿著沾到的範圍擴散（0.15 秒），把原本的元素變成反應的樣子（像雪融成水）。傷害、爆炸照舊立刻發生。
//   液體（濕、黏液、油、毒）沿著身體的弧度往下流（照 DEV LOG 的水路：能往下就往下，不行就往外側斜下），
//   流到凸出去的地方（傘緣、下巴、肚子）才滴；滴到地上、流到腳下的會在地上留一攤痕跡，幾秒後慢慢乾掉。
//   光（AppendLights）：燒著的怪帶一團會閃的暖光、帶電的閃藍光、中毒的淡綠光；反應的光跟著擴散從小長大再退掉；
//   地上的痕跡正上方有光，水面那一列映出閃動的火光、電光（DrawStains）。
// 網頁版用 setTimeout 延後的事，這裡排進遊戲時間的計時器（Game.After）。
using System;
using System.Collections.Generic;
using System.Linq;
using PixelFX;

namespace ZeroStar
{
    /// 一隻敵人身上的狀態（網頁版的 e.st）
    public class StatusSet
    {
        public double Burn, Slime, Shock, Poison, Wet, Oil, Stuck, Honey, BurnDps, PoisonDps; public bool Big;
        /// 每種狀態從什麼時候開始（敵人的 Clock）：沾上時包住的範圍 0.15 秒長出來
        public double WetT0, SlimeT0, OilT0, PoisonT0, BurnT0, HoneyT0;
        /// 反應正在身上擴散：哪一種、什麼時候開始、原本沾著什麼（1 濕、2 黏液、4 油、8 毒）
        public string RxKind; public double RxT0 = -9; public int RxFrom;
        public bool Reacting(double now) => RxKind != null && now - RxT0 < Status.RX_TOTAL;
        public double Get(string id) { switch (id) { case "burn": return Burn; case "slime": return Slime; case "shock": return Shock; case "poison": return Poison; case "wet": return Wet; case "oil": return Oil; case "stuck": return Stuck; case "honey": return Honey; } return 0; }
        public void Set(string id, double v) { switch (id) { case "burn": Burn = v; break; case "slime": Slime = v; break; case "shock": Shock = v; break; case "poison": Poison = v; break; case "wet": Wet = v; break; case "oil": Oil = v; break; case "stuck": Stuck = v; break; case "honey": Honey = v; break; } }
        public bool Any => Burn > 0 || Poison > 0 || Slime > 0 || Stuck > 0 || Shock > 0 || Wet > 0 || Oil > 0 || Honey > 0;
    }

    public class Status
    {
        static readonly Dictionary<string, double> DUR = new Dictionary<string, double> { ["burn"] = 3, ["slime"] = 4, ["shock"] = 1.5, ["poison"] = 5, ["wet"] = 6, ["oil"] = 8, ["honey"] = 6 };
        static readonly string[] FIRE = { "#4a1712", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff" };
        static readonly string[] STEAM = { "#2a3040", "#4a5468", "#7a8498", "#a8b2c4", "#d0d8e6", "#eef2fa", "#ffffff", "#ffffff" };
        static readonly string[] TOXIC = { "#0e1d14", "#173320", "#23552e", "#318232", "#55b92f", "#8eea3f", "#cfff63", "#f6ffc2" };
        static readonly string[] CARAMEL = { "#2a1206", "#5a2a0c", "#8a4a14", "#c07a20", "#f0a838", "#ffd070", "#fff0c0", "#ffffff" };
        static readonly string[] WASH = { "#0a1830", "#1e4a80", "#3a8cf0", "#9ad8ff", "#f0d070", "#ffffff" };
        static readonly string[] GOO = { "#0c2010", "#1a4a20", "#2a8a3a", "#4cc04a", "#8ee86a", "#d4ffb0", "#ffffff" };

        readonly Game G;
        public HashSet<string> Allow;   // null＝全部；1-1 只有燃燒和黏液
        public Status(Game g) { G = g; }

        double Atk => G.Player.Atk;
        // 技能樹（main.js 的 setStatusContext）
        double BurnMul => 1 + 0.6 * G.Rank("star", "s_fire");
        double PoisonMul => 1 + 0.6 * G.Rank("bat", "b_fang");
        double PoisonDur => 1 + 0.4 * G.Rank("bat", "b_toxic");
        bool ShockBonus => G.Player.Form == "can" && G.Rank("can", "c_volt") > 0;
        bool ChainExtra => G.Rank("can", "c_conduct") > 0;
        double WildR => 1 + 0.3 * G.Rank("slime", "g_fuel");
        static bool Has(Enemy e, string id) => e.St != null && e.St.Get(id) > 0;
        static (double x, double y, (double x0, double x1, double y0, double y1) b) Center(Enemy e) { var b = e.Box(); return (e.X, (b.y0 + b.y1) / 2, b); }
        List<Enemy> Near(Enemy e, double r) => G.Enemies.Where(o => o != e && !o.Dead && Math.Abs(o.X - e.X) < r && Math.Abs(o.Y - e.Y) < r * 0.8).ToList();

        /// 沾上一個狀態（會先檢查反應）。depth：連鎖深度
        public void Apply(Enemy e, string id, int depth = 0)
        {
            if (e == null || e.Dead || e.IsBoss) return;   // 王先不吃狀態
            if (Allow != null && !Allow.Contains(id == "fire" ? "burn" : id)) return;
            var S = e.St ??= new StatusSet();
            if (id == "burn" || id == "fire")
            {
                if (Has(e, "wet")) { React(e, "steam", depth); return; }
                if (Has(e, "slime") || Has(e, "oil")) { React(e, "wildfire", depth); return; }
                if (Has(e, "poison")) { React(e, "toxic", depth); return; }
            }
            if (id == "shock")
            {
                if (Has(e, "wet")) { React(e, "chain", depth); return; }
                if (Has(e, "slime")) { React(e, "stuck", depth); return; }
            }
            if ((id == "slime" || id == "oil") && Has(e, "burn")) { React(e, "wildfire", depth); return; }
            if (id == "wet" && Has(e, "burn")) { React(e, "steam", depth); return; }
            if (id == "wet" && Has(e, "shock")) { React(e, "chain", depth); return; }
            if (id == "poison" && Has(e, "burn")) { React(e, "toxic", depth); return; }
            // 2026-12-15 第 2 章：蜂蜜＋燃燒＝焦糖（定身＋燒得更痛）、蜂蜜＋潮濕＝沖掉（裝備系統企劃 11.4）
            if ((id == "burn" || id == "fire") && Has(e, "honey")) { React(e, "caramel", depth); return; }
            if (id == "honey" && Has(e, "burn")) { React(e, "caramel", depth); return; }
            if (id == "wet" && Has(e, "honey")) { React(e, "wash", depth); return; }
            if (id == "honey" && Has(e, "wet")) { React(e, "wash", depth); return; }
            if (S.Get(id) <= 0)
            {
                if (id == "wet") S.WetT0 = Now; else if (id == "slime") S.SlimeT0 = Now; else if (id == "oil") S.OilT0 = Now;
                else if (id == "poison") S.PoisonT0 = Now; else if (id == "burn") S.BurnT0 = Now; else if (id == "honey") S.HoneyT0 = Now;
            }
            S.Set(id, Math.Max(S.Get(id), DUR[id] * (id == "poison" ? PoisonDur : 1)));
            if (id == "burn") S.BurnDps = Atk * 0.3 * BurnMul;
            if (id == "poison") S.PoisonDps = Atk * 0.2 * PoisonMul;
            if (id == "shock") { e.Stun = Math.Max(e.Stun, 0.45); if (ShockBonus) { S.Shock += 1; e.Stun = Math.Max(e.Stun, 1); } }
        }

        public Action<string, Enemy> OnReaction;   // 第一次觸發某種反應時系統解釋（main.js 的 onReaction）
        void React(Enemy e, string kind, int depth)
        {
            var S = e.St; var (x, y, b) = Center(e); double atk = Atk;
            OnReaction?.Invoke(kind, e);
            MarkReaction(e, kind);
            double bw = (b.x1 - b.x0) * 1.8;
            if (kind == "wildfire") AddStain(x, b.y1, 16, bw, 5);         // 大火：地上一圈焦痕
            else if (kind == "toxic") AddStain(x, b.y1, 8, bw, 4);        // 毒氣爆炸：毒水灑一地
            switch (kind)
            {
                case "wildfire":
                    // 大火：燒得更久更痛，往旁邊 40px 擴散（只連 2 層）
                    S.Slime = 0; S.Oil = 0;
                    S.Burn = DUR["burn"] * 2; S.BurnDps = atk * 0.6 * BurnMul; S.Big = true;
                    e.Tick(atk * 0.8, G);
                    G.SpawnLive("plasma-explosion", Pf.Round(x), Pf.Round(b.y1), new FxOptions { Palette = FIRE, Light = 0.6, Seed = Pf.ToInt32(Rnd.Next() * 99) }, 1.6);
                    SceneLight.AddFlash(x, y, 70, 3, 0.35, "#ff8a30");
                    G.Fx.Shake(0.18, 2);
                    G.Sfx("hitH");
                    if (depth < 2) foreach (var o in Near(e, 46 * WildR)) { var oo = o; G.After(120 + Rnd.Next() * 120, () => Apply(oo, "burn", depth + 1)); }
                    break;
                case "chain":
                {
                    // 感電連鎖：電流跳到附近所有潮濕的敵人（和牠自己）
                    S.Wet = 0;
                    var list = new List<Enemy> { e }; list.AddRange(Near(e, 90).Where(o => Has(o, "wet")));
                    if (ChainExtra) { var extra = Near(e, 90).FirstOrDefault(o => !list.Contains(o)); if (extra != null) list.Add(extra); }   // 導電體：多跳一隻
                    Enemy prev = e;
                    for (int i = 0; i < list.Count; i++)
                    {
                        var o = list[i]; int ii = i;
                        G.After(ii * 70, () =>
                        {
                            if (o.Dead) return;
                            var (ox, oy, _) = Center(o);
                            bolts.Add(new BoltLine { X0 = prev.X, Y0 = Center(prev).y, X1 = ox, Y1 = oy });
                            prev = o;
                            if (o != e && o.St != null) MarkReaction(o, "chain");
                            if (o.St != null) o.St.Wet = 0;
                            o.Stun = Math.Max(o.Stun, 0.8);
                            o.Tick(atk * 1.1, G);
                            G.SpawnLive("zap-hit", Pf.Round(ox), Pf.Round(oy), new FxOptions { Light = 0.5, Seed = ii + 3 }, 1);
                            SceneLight.AddFlash(ox, oy, 46, 2.5, 0.2, "#9af0ff");
                        });
                    }
                    G.Sfx("crit");
                    break;
                }
                case "steam":
                {
                    // 蒸氣：火熄掉、潮濕蒸發，冒出一團白霧，霧裡的敵人持續受傷 1.5 秒
                    S.Burn = 0; S.Wet = 0;
                    var fx = G.SpawnLive("poison-cloud", Pf.Round(x), Pf.Round(b.y1), new FxOptions { Palette = STEAM, Light = 0.1, Seed = Pf.ToInt32(Rnd.Next() * 99) }, 1.4);
                    G.After(1300, () => fx?.Stop());
                    clouds.Add(new Cloud { X = x, Y = b.y1, T = 1.5, Dps = atk * 0.5 });
                    G.Sfx("hitL");
                    break;
                }
                case "toxic":
                    // 毒氣爆炸：範圍爆炸，毒用掉
                    S.Poison = 0;
                    G.SpawnLive("acid-splash", Pf.Round(x), Pf.Round(b.y1), new FxOptions { Palette = TOXIC, Light = 0.4, Seed = Pf.ToInt32(Rnd.Next() * 99) }, 1.5);
                    SceneLight.AddFlash(x, y, 64, 2.5, 0.3, "#8ae060");
                    G.Fx.Shake(0.2, 2);
                    G.Sfx("hitH");
                    { var all = new List<Enemy> { e }; all.AddRange(Near(e, 44)); foreach (var o in all) o.Tick(atk * (o == e ? 1.6 : 1.2), G); }
                    break;
                case "caramel":
                    // 焦糖：蜂蜜被烤硬，定身 2 秒，燒的傷害 ×1.5
                    S.Honey = 0; S.Burn = DUR["burn"]; S.BurnT0 = Now; S.BurnDps = atk * 0.3 * BurnMul * 1.5;
                    e.Stun = Math.Max(e.Stun, 2); e.Tick(atk * 0.5, G);
                    G.SpawnLive("hit-spark", Pf.Round(x), Pf.Round(y), new FxOptions { Palette = CARAMEL, Light = 0.5, Seed = 5 }, 1.2);
                    SceneLight.AddFlash(x, y, 50, 2.2, 0.3, "#ffa040");
                    G.Sfx("hitH");
                    break;
                case "wash":
                    // 沖掉：水把蜂蜜沖乾淨（潮濕留著）
                    S.Honey = 0;
                    G.SpawnLive("acid-splash", Pf.Round(x), Pf.Round(b.y1), new FxOptions { Palette = WASH, Light = 0.2, Seed = 3 }, 1.4);
                    G.Sfx("hitL");
                    break;
                case "stuck":
                    // 麻痺黏住：黏液導電，長時間定身
                    S.Slime = 0; S.Shock = 0; S.Stuck = 2.5;
                    e.Stun = Math.Max(e.Stun, 2.5);
                    e.Tick(atk * 0.6, G);
                    G.SpawnLive("zap-hit", Pf.Round(x), Pf.Round(y), new FxOptions { Palette = GOO, Light = 0.4, Seed = 7 }, 1);
                    SceneLight.AddFlash(x, y, 40, 2, 0.25, "#b4f890");
                    G.Sfx("hitL");
                    break;
            }
        }

        /// 反應的擴散：0.15 秒從打中的地方掃過沾到的範圍，之後 0.25 秒退掉
        public const double RX_SPREAD = 0.15, RX_TOTAL = 0.4;
        /// 狀態用的時鐘（遊戲時間，Update 每格加）：敵人被定身時自己的 Clock 會停，沾上、反應的動畫不能跟著停
        public static double Now;
        static void MarkReaction(Enemy e, string kind)
        {
            var S = e.St; if (S == null) return;
            S.RxFrom = (S.Wet > 0 ? 1 : 0) | (S.Slime > 0 ? 2 : 0) | (S.Oil > 0 ? 4 : 0) | (S.Poison > 0 ? 8 : 0) | (S.Honey > 0 ? 16 : 0);
            if (S.RxFrom == 0) S.RxFrom = kind == "chain" || kind == "steam" || kind == "wash" ? 1 : kind == "toxic" ? 8 : kind == "caramel" ? 16 : 2;
            S.RxKind = kind; S.RxT0 = Now;
        }
        // ---- 地上的痕跡（水、油、黏液、毒、焦痕）
        class Stain { public double X, Y, W, Life, Max; public int Kind; }   // Kind：1 濕、2 黏液、4 油、8 毒、16 焦痕
        readonly List<Stain> stains = new List<Stain>();
        double stainClock;
        void AddStain(double x, double y, int kind, double w, double life)
        {
            foreach (var s in stains) if (s.Kind == kind && Math.Abs(s.X - x) < 8 && Math.Abs(s.Y - y) < 3) { s.W = Math.Min(44, Math.Max(s.W, w) + 2); s.Life = Math.Max(s.Life, life); s.Max = Math.Max(s.Max, life); return; }
            if (stains.Count >= 24) stains.RemoveAt(0);
            stains.Add(new Stain { X = x, Y = y, W = w, Life = life, Max = life, Kind = kind });
        }
        class BoltLine { public double X0, Y0, X1, Y1, T; }
        class Cloud { public double X, Y, T, Dps; }
        readonly List<BoltLine> bolts = new List<BoltLine>();
        readonly List<Cloud> clouds = new List<Cloud>();
        double dotClock;
        static readonly string[] IDS = { "burn", "slime", "shock", "poison", "wet", "oil", "stuck", "honey" };

        /// 每格：持續傷害（每 0.5 秒跳一次）、倒數、蒸氣霧、電流閃線
        public void Update(double dt)
        {
            Now += dt;
            dotClock += dt;
            bool pulse = dotClock >= 0.5;
            if (pulse) dotClock -= 0.5;
            foreach (var e in G.Enemies.ToList())
            {
                var S = e.St;
                if (S == null || e.Dead) continue;
                foreach (var id in IDS) if (S.Get(id) > 0) S.Set(id, S.Get(id) - dt);
                if (S.Burn <= 0) S.Big = false;
                if (pulse)
                {
                    double d = (S.Burn > 0 ? S.BurnDps : 0) * 0.5 + (S.Poison > 0 ? S.PoisonDps : 0) * 0.5 + (S.Honey > 0 ? Atk * 0.06 : 0);   // 沾蜂蜜：蜜蜂一直叮（小傷害）
                    if (d > 0) e.Tick(d, G, true);
                }
            }
            foreach (var c in clouds)
            {
                c.T -= dt;
                if (pulse) foreach (var e in G.Enemies.ToList()) if (!e.Dead && Math.Abs(e.X - c.X) < 34 && Math.Abs(e.Y - c.Y) < 40) e.Tick(c.Dps * 0.5, G, true);
            }
            clouds.RemoveAll(c => c.T <= 0);
            stainClock += dt;
            if (stainClock >= 0.4)
            {
                stainClock -= 0.4;
                foreach (var e in G.Enemies)
                {
                    var S = e.St; if (S == null || e.Dead || e.Kind == "bat") continue;   // 會飛的不留
                    var bx = e.Box(); double w = Math.Max(14, (bx.x1 - bx.x0) * 1.5);   // 比身體寬：怪站在上面，兩邊露出來
                    if (S.Wet > 0) AddStain(e.X, bx.y1, 1, w, 2.5);
                    if (S.Slime > 0) AddStain(e.X, bx.y1, 2, w, 3.5);
                    if (S.Oil > 0) AddStain(e.X, bx.y1, 4, w, 5);
                    if (S.Poison > 0) AddStain(e.X, bx.y1, 8, w * 0.8, 3);
                }
            }
            foreach (var s in stains) s.Life -= dt;
            stains.RemoveAll(s => s.Life <= 0);
            foreach (var b in bolts) b.T += dt;
            bolts.RemoveAll(b => b.T > 0.22);
        }

        // ================= 畫 =================
        static uint P(string c) => Col.Hex(c);
        static readonly uint[] FIRE_P = new[] { "#8a1f17", "#f2561d", "#ffc23d", "#fff3a6" }.Select(P).ToArray();
        static readonly uint[] GOO_P = new[] { "#5a8a10", "#c8f048", "#f0ffa0", "#ffffff" }.Select(P).ToArray();
        static readonly uint[] VOLT_P = new[] { "#1e64b0", "#3ab8f0", "#9af0ff", "#ffffff" }.Select(P).ToArray();
        static readonly uint[] TOX_P = new[] { "#1a3a1a", "#8ae040", "#e8ff70", "#7a2a9a", "#ffffff" }.Select(P).ToArray();
        static readonly uint[] WET_P = new[] { "#1e64b0", "#3a8cf0", "#9ad8ff", "#ffffff" }.Select(P).ToArray();
        static readonly uint[] OIL_P = new[] { "#0a060c", "#2a1a2a", "#3a2a48", "#5af0d0", "#e080ff" }.Select(P).ToArray();
        static readonly uint SMOKE = P("#4a4250"), DRIP_EDGE = P("#0c0a14"), DRIP_HI = P("#ffffff");
        static double Hash(double a, double b) { double s = Pf.Sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.Floor(s); }

        static void Put(Frame f, double x, double y, uint c, bool glow = false)
        {
            int X = (int)Pf.Round(x) - f.Ox, Y = (int)Pf.Round(y) - f.Oy;
            if (X < 0 || Y < 0 || X >= f.W || Y >= f.H) return;
            int i = Y * f.W + X;
            f.Color[i] = c;
            if (glow) f.Light[i] = c;
        }

        public class Snap { public int X0, Y0, W, H; public uint[] Px; }
        const int MARGIN = 12;
        /// 敵人畫上去之前先記下那一塊畫面（畫完比對出身體的形狀）
        static readonly Snap snapBuf = new Snap { Px = new uint[1024] };
        // 畫元素狀態用的暫存（每格重複用，不產生新的）
        static byte[] mBuf = new byte[1024];
        static readonly List<Pt> tops = new List<Pt>(), sides = new List<Pt>(), edges = new List<Pt>(), lower = new List<Pt>(), fronts = new List<Pt>(), drips = new List<Pt>(), roots = new List<Pt>();
        static readonly List<int> xsBuf = new List<int>();
        static readonly (int, int)[] BEAD = { (0, -2), (-1, -1), (2, -1), (-1, 0), (2, 0), (-1, 1), (2, 1), (0, 2), (1, 2) };
        static uint[] oilC0, oilC1, wetC, gooC, toxC;
        public static Snap TakeSnap(Frame frame, Enemy e)
        {
            var S = e.St;
            if (S == null || e.Dead || !(S.Any || S.Reacting(Now))) return null;
            var b = e.Box();
            int x0 = (int)Math.Max(0, Pf.Round(b.x0 - MARGIN) - frame.Ox), y0 = (int)Math.Max(0, Pf.Round(b.y0 - MARGIN) - frame.Oy);
            int x1 = (int)Math.Min(frame.W, Pf.Round(b.x1 + MARGIN) - frame.Ox), y1 = (int)Math.Min(frame.H, Pf.Round(b.y1 + 3) - frame.Oy);
            if (x1 <= x0 || y1 <= y0) return null;
            int w = x1 - x0, h = y1 - y0; var sn = snapBuf; if (sn.Px.Length < w * h) sn.Px = new uint[Math.Max(w * h, sn.Px.Length * 2)];   // 重複用同一塊（一次只畫一隻怪）
            var px = sn.Px;
            for (int y = 0; y < h; y++) Array.Copy(frame.Color, (y0 + y) * frame.W + x0, px, y * w, w);
            sn.X0 = x0; sn.Y0 = y0; sn.W = w; sn.H = h; return sn;
        }

        struct Pt { public int X, Y; public bool Front; public Pt(int x, int y, bool f = false) { X = x; Y = y; Front = f; } }

        /// 畫一隻敵人身上的狀態（在敵人之後呼叫）
        public static void DrawOn(Frame frame, Enemy e, Snap snap)
        {
            var S = e.St;
            if (S == null || e.Dead || snap == null) return;
            int x0 = snap.X0, y0 = snap.Y0, w = snap.W, h = snap.H; var px = snap.Px;
            int W = frame.W; uint[] Cc = frame.Color; double t = e.Clock; double sd = Pf.Round(e.X * 0.37);
            if (mBuf.Length < w * h) mBuf = new byte[Math.Max(w * h, mBuf.Length * 2)];
            var m = mBuf; Array.Clear(m, 0, w * h);
            int top = h, bot = -1;
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (Cc[(y0 + y) * W + x0 + x] != px[y * w + x]) { m[y * w + x] = 1; if (y < top) top = y; if (y > bot) bot = y; }
            if (bot < 0) return;
            bool At(int x, int y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] == 1;
            tops.Clear(); sides.Clear(); edges.Clear();
            for (int y = top; y <= bot; y++) for (int x = 0; x < w; x++)
            {
                if (!At(x, y)) continue;
                bool up = !At(x, y - 1), dn = !At(x, y + 1), side = !At(x - 1, y) || !At(x + 1, y);
                if (up) tops.Add(new Pt(x, y));
                if (side && !up) sides.Add(new Pt(x, y));
                if (up || dn || side) edges.Add(new Pt(x, y));
            }
            int hgt = Math.Max(1, bot - top + 1);
            void P2(double x, double y, uint c, bool glow = false) => Put(frame, x + x0 + frame.Ox, y + y0 + frame.Oy, c, glow);
            Pt? Pick(List<Pt> list, double k, double salt) => list.Count > 0 ? list[(int)(Math.Floor(Hash(k, salt + sd) * list.Count) % list.Count)] : (Pt?)null;

            Coat(frame, e, S, m, w, h, top, bot, x0, y0, px, Now, sd);
            // 沾蜂蜜：兩三隻小蜜蜂在頭上繞（黃黑兩格）
            if (S.Honey > 0)
                for (int k = 0; k < 3; k++)
                {
                    double a = Now * (5 + k) + k * 2.1, bx = w / 2.0 + Pf.Cos(a) * (w * 0.45 + 3), by = top - 3 + Pf.Sin(a * 1.7) * 3 - k;
                    P2(Pf.Round(bx), Pf.Round(by), BEE, true); P2(Pf.Round(bx) + (Pf.Cos(a) > 0 ? -1 : 1), Pf.Round(by), BEE_D);
                }

            void Drip(List<Pt> list, int k, double salt, double life, double len, uint[] cols, bool glowIt = false)
            {
                double cyc = Math.Floor((t + k * life * 0.37) / life), p = ((t + k * life * 0.37) % life) / life; var qq = Pick(list, k + cyc * 5, salt);
                if (qq == null) return; var q = qq.Value;
                int outd = q.X < w / 2.0 ? -1 : 1; int x = q.Front ? q.X : q.X + outd, yy0 = q.Y;
                // 2026-12-01 使用者：粒子小一點、細膩一點：水珠 1×2、不包黑圈（原本 2×3 外面一圈黑）
                void Bead(double bx, double by)
                {
                    P2(bx, by - 1, cols[0], glowIt); P2(bx, by, cols[1]);
                }
                if (p < 0.4)
                {
                    double L = Math.Max(1, Pf.Round((p / 0.4) * len));
                    for (int j = 0; j < L; j++) P2(x, yy0 + j, cols[1]);
                    Bead(x, yy0 + L);
                }
                else
                {
                    double f = (p - 0.4) / 0.6, fy = Math.Min(bot, yy0 + len + f * f * (bot - yy0 + 6));
                    if (fy < bot - 1) Bead(x, fy);
                    else { P2(x - 1, bot, cols[1]); P2(x + 1, bot, cols[1]); if (f < 0.85) { P2(x - 2, bot - 1, cols[2]); P2(x + 2, bot - 1, cols[2]); } }   // 落地：小小兩點往外彈
                }
            }
            lower.Clear(); foreach (var q in sides) if ((bot - q.Y) / (double)hgt < 0.75) lower.Add(q);
            fronts.Clear();
            for (int k = 0; k < 6; k++)
            {
                int yy = (int)Pf.Round(top + hgt * (0.45 + 0.08 * k)); var xs = xsBuf; xs.Clear();
                for (int x = 0; x < w; x++) if (At(x, yy) && At(x - 2, yy) && At(x + 3, yy)) xs.Add(x);
                if (xs.Count > 0) fronts.Add(new Pt(xs[(int)Math.Floor(Hash(k, sd + 7) * xs.Count)], yy, true));
            }
            var baseList = lower.Count > 0 ? lower : sides;
            drips.Clear();
            // 液體的水路：從沾到的頂上幾欄開始，能往下就往下，不行就往外側斜下（照著身體的弧度），
            // 流到下面是空的、離腳還有 3 格以上的地方＝凸出去的邊（傘緣、下巴），從那裡滴；流到腳下的進地上的痕跡
            bool liquid = S.Wet > 0 || S.Slime > 0 || S.Oil > 0 || S.Poison > 0;
            if (liquid) Flow(frame, m, w, h, top, bot, x0, y0, t, sd, S);
            if (drips.Count == 0) { for (int i = 0; i < baseList.Count; i++) if (i % 3 == 0) drips.Add(baseList[i]); drips.AddRange(fronts); }
            if (S.Oil > 0)
            {
                for (int k = 0; k < 4; k++) Drip(drips, k, 51, 1.6, 4, k % 2 != 0 ? oilC1 ??= new[] { OIL_P[3], OIL_P[2], OIL_P[1] } : oilC0 ??= new[] { OIL_P[4], OIL_P[2], OIL_P[1] });

            }
            if (S.Wet > 0) for (int k = 0; k < 5; k++) Drip(drips, k, 61, 0.9, 2, wetC ??= new[] { WET_P[3], WET_P[2], WET_P[1] });
            if (S.Slime > 0 || S.Stuck > 0)
            {
                for (int k = 0; k < 5; k++) Drip(drips, k, 71, 1.4, 5, gooC ??= new[] { GOO_P[2], GOO_P[1], GOO_P[0] }, true);
                if (S.Stuck > 0) for (int k = 0; k < 3; k++) { var q = Pick(edges, Math.Floor(t * 14) + k * 7, 81); if (q != null) P2(q.Value.X, q.Value.Y, VOLT_P[3], true); }
            }
            if (S.Poison > 0)
            {
                for (int k = 0; k < 4; k++) Drip(drips, k, 95, 1.2, 3, toxC ??= new[] { TOX_P[2], TOX_P[1], TOX_P[3] }, true);
                for (int k = 0; k < 3; k++)
                {
                    double life = 1.1, cyc = Math.Floor((t + k * 0.37) / life), p = ((t + k * 0.37) % life) / life; var qq = Pick(tops, k + cyc * 3, 91); if (qq == null) continue;
                    double bx = qq.Value.X, by = qq.Value.Y - 1 - p * 9;
                    if (p < 0.8) { P2(bx, by, TOX_P[2], true); if (p > 0.15) P2(bx, by + 1, TOX_P[1]); }   // 一格的泡泡，下面一格淡淡的尾巴
                    else { P2(bx - 1, by, TOX_P[1], true); P2(bx + 1, by, TOX_P[1], true); }                 // 破掉：左右兩點
                }
                for (int k = 0; k < 3; k++) { double p = (t * 0.5 + k * 0.33) % 1; var q = Pick(edges, k, 96 + Math.Floor(t * 0.5 + k * 0.33)); if (q != null) P2(q.Value.X + Pf.Sin(p * 6 + k) * 4, q.Value.Y - p * 10, p < 0.5 ? TOX_P[3] : TOX_P[1]); }
            }
            if (S.Burn > 0)
            {
                bool big = S.Big; double slot = Math.Floor(t * 3);
                roots.Clear();
                foreach (var q in tops) if (Hash(q.X + slot * 7, sd) < (big ? 0.5 : 0.32)) roots.Add(q);
                foreach (var q in sides) if ((bot - q.Y) / (double)hgt > 0.3 && Hash(q.Y + slot * 5, q.X + sd) < (big ? 0.25 : 0.12)) roots.Add(q);
                foreach (var r in roots)
                {
                    int x = r.X, y = r.Y;
                    double flick = Math.Floor(t * 14 + Hash(x, y) * 9) % 3, hh = 2 + flick + (big ? 3 : 0) + Pf.Round(Hash(y, x + sd) * 1.5);   // 細的小火舌（原本 3～9 格高、兩格寬）
                    double sway = Pf.Round(Pf.Sin(t * 9 + x * 1.3));
                    for (int j = 0; j < hh; j++)
                    {
                        double q = j / hh; uint c = q < 0.3 ? FIRE_P[1] : q < 0.7 ? FIRE_P[2] : FIRE_P[3]; double X = x + (q > 0.5 ? sway : 0);
                        P2(X, y - j, c, true);
                        if (big && j < 2) P2(X + 1, y - j, j == 0 ? FIRE_P[0] : FIRE_P[1], true);   // 只有大火才兩格寬
                    }
                }
                for (int k = 0; k < 6; k++)
                {
                    double life = 0.9, cyc = Math.Floor((t + k * 0.19) / life), p = ((t + k * 0.19) % life) / life; var qq = Pick(tops, k + cyc * 5, 31); if (qq == null) continue;
                    double x = qq.Value.X + Pf.Sin(p * 7 + k) * 2, y = qq.Value.Y - 4 - p * 16;
                    if (k < 4) P2(x, y, p < 0.5 ? FIRE_P[3] : FIRE_P[2], true);
                    else if (p > 0.3) P2(x, y - 4, SMOKE);
                }
            }
            if (S.Shock > 0)
            {
                double f = Math.Floor(t * 14);
                foreach (var q in edges)
                {
                    double r = Hash(q.X * 7 + f, q.Y * 3 + sd);
                    if (r < 0.12) P2(q.X, q.Y, VOLT_P[3], true);
                    else if (r < 0.22) P2(q.X, q.Y, VOLT_P[1], true);
                }
                void Bolt(double ax, double ay, double zx, double zy, int n, double jag)
                {
                    double lx = ax, ly = ay;
                    for (int s2 = 1; s2 <= n; s2++)
                    {
                        double q = s2 / (double)n, x = ax + (zx - ax) * q + (s2 < n ? (Hash(f + s2, 9) - 0.5) * jag : 0), y = ay + (zy - ay) * q + (s2 < n ? (Hash(f + s2, 3) - 0.5) * jag : 0), st2 = Math.Max(1, Math.Max(Math.Abs(x - lx), Math.Abs(y - ly)));
                        for (int k = 0; k <= st2; k++) { double X = lx + ((x - lx) * k) / st2, Y = ly + ((y - ly) * k) / st2; P2(X, Y, k % 3 == 0 ? VOLT_P[2] : VOLT_P[3], true); }   // 一格粗的電光
                        lx = x; ly = y;
                    }
                }
                if (edges.Count > 4) { var a = edges[(int)Math.Floor(Hash(f, sd) * edges.Count)]; var z = edges[(int)Math.Floor(Hash(sd, f) * edges.Count)]; Bolt(a.X, a.Y, z.X, z.Y, 6, 6); }
                if (edges.Count > 4 && f % 3 == 0)
                {
                    var a = edges[(int)Math.Floor(Hash(f, sd + 5) * edges.Count)]; double cx0 = w / 2.0, cy0 = (top + bot) / 2.0, dx = a.X - cx0, dy = a.Y - cy0, d = Pf.Hypot(dx, dy); if (d == 0) d = 1;
                    Bolt(a.X, a.Y, a.X + (dx / d) * 9, a.Y + (dy / d) * 9, 3, 4);
                }
                for (int k = 0; k < 3; k++) { var q = Pick(edges, f + k * 11, 41); double p = (t * 5 + k * 0.33) % 1; if (q != null) P2(q.Value.X + (k != 0 ? 1 : -1) * p * 7, q.Value.Y - p * 5 + p * p * 8, VOLT_P[2], true); }
            }
        }

        // ================= 液體沿著身體流 =================
        static readonly List<Pt> path = new List<Pt>();
        static void Flow(Frame frame, byte[] m, int w, int h, int top, int bot, int x0, int y0, double t, double sd, StatusSet S)
        {
            bool In(int x, int y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] == 1;
            uint c0 = S.Slime > 0 ? GOO_P[2] : S.Oil > 0 ? OIL_P[3] : S.Poison > 0 ? TOX_P[2] : WET_P[3], c1 = S.Slime > 0 ? GOO_P[1] : S.Oil > 0 ? OIL_P[2] : S.Poison > 0 ? TOX_P[1] : WET_P[2];
            double mid = w / 2.0;
            for (int k = 0; k < 4; k++)
            {
                // 起點：身體寬度裡均勻挑 4 欄（每隻怪固定），從那一欄頂下面 1 格開始
                int sx = (int)(w * (0.2 + 0.2 * k + (Hash(k, sd) - 0.5) * 0.12)); if (sx < 0 || sx >= w) continue;
                int sy = -1; for (int y = top; y <= bot; y++) if (In(sx, y)) { sy = y + 1; break; }
                if (sy < 0 || !In(sx, sy)) continue;
                path.Clear(); int x = sx, yy = sy, dir = sx < mid ? -1 : 1;
                for (int step = 0; step < 60; step++)
                {
                    path.Add(new Pt(x, yy));
                    if (In(x, yy + 1)) { yy++; continue; }                         // 直直往下
                    if (In(x + dir, yy + 1)) { x += dir; yy++; continue; }         // 往外側斜下（沿著弧度）
                    if (In(x + dir, yy) && bot - yy > 2) { x += dir; continue; }   // 底下平的：往外滑到邊
                    break;
                }
                var end = path[path.Count - 1];
                if (bot - end.Y > 2) drips.Add(new Pt(end.X, end.Y + 1, true));   // 凸出去的邊：從這裡滴
                // 一顆亮點沿著水路往下走（每條速度不一樣）
                double sp = 14 + Hash(k, sd + 9) * 10, pos = (t * sp + Hash(k, sd + 4) * path.Count) % (path.Count + 8);
                if (pos < path.Count)
                {
                    var p0 = path[(int)pos]; Put(frame, p0.X + x0 + frame.Ox, p0.Y + y0 + frame.Oy, c0);
                    if ((int)pos > 0) { var p1 = path[(int)pos - 1]; Put(frame, p1.X + x0 + frame.Ox, p1.Y + y0 + frame.Oy, c1); }
                }
            }
        }

        // ================= 光：燒著、帶電、中毒的怪，和反應的擴散 =================
        struct Glow { public double X, Y; public uint Col; public double K; }
        static readonly List<Glow> glows = new List<Glow>();   // 這一格會映在地上痕跡裡的光
        static readonly uint GLOW_FIRE = P("#ff9a3a"), GLOW_VOLT = P("#9af0ff"), GLOW_TOX = P("#8ae060");
        /// 加進場景的光源（Game 收集光源時叫）
        public void AppendLights(List<LightSrc> lights)
        {
            glows.Clear(); double t = Now;
            foreach (var e in G.Enemies)
            {
                var S = e.St; if (S == null || e.Dead) continue;
                var b = e.Box(); double cx = e.X, cy = (b.y0 + b.y1) / 2;
                double fl = 0.75 + 0.25 * Hash(Math.Floor(t * 12), e.X);   // 火光一閃一閃
                if (S.Burn > 0)
                {
                    double k = Math.Min(1, S.Burn / 0.5);
                    lights.Add(new LightSrc(cx, cy - 4, S.Big ? 56 : 34, (S.Big ? 1.6 : 1.0) * fl * k, "#ff8a30"));
                    glows.Add(new Glow { X = cx, Y = b.y1, Col = GLOW_FIRE, K = fl * k });
                }
                if (S.Shock > 0 && Hash(Math.Floor(t * 20), e.X + 3) < 0.6)
                {
                    lights.Add(new LightSrc(cx, cy, 28, 1.4, "#9af0ff"));
                    glows.Add(new Glow { X = cx, Y = b.y1, Col = GLOW_VOLT, K = 1 });
                }
                if (S.Poison > 0) lights.Add(new LightSrc(cx, cy, 20, 0.45, "#8ae060"));
                if (S.Reacting(t))
                {
                    // 反應的光：跟著擴散（0.15 秒）從小長大，之後 0.25 秒退掉
                    double p = t - S.RxT0, grow = Math.Min(1, p / RX_SPREAD), fade = p < RX_SPREAD ? 1 : Math.Max(0, 1 - (p - RX_SPREAD) / (RX_TOTAL - RX_SPREAD));
                    string col = S.RxKind == "wildfire" ? "#ffa040" : S.RxKind == "chain" || S.RxKind == "stuck" ? "#9af0ff" : S.RxKind == "toxic" ? "#8ae060" : "#dfe8f4";
                    double r = (S.RxKind == "steam" ? 30 : 46) * (0.4 + 0.6 * grow), lv = (S.RxKind == "steam" ? 0.6 : 2.2) * fade;
                    if (lv > 0.02) lights.Add(new LightSrc(cx, cy, r, lv, col));
                    if (S.RxKind != "steam" && fade > 0) glows.Add(new Glow { X = cx, Y = b.y1, Col = S.RxKind == "wildfire" ? GLOW_FIRE : S.RxKind == "toxic" ? GLOW_TOX : GLOW_VOLT, K = fade });
                }
            }
        }

        // ================= 地上的痕跡 =================
        /// 畫在敵人之前（敵人站在痕跡上）
        public void DrawStains(Frame frame)
        {
            if (stains.Count == 0) return;
            double t = Now;
            foreach (var s in stains)
            {
                double a = Math.Min(1, s.Life / Math.Min(1.2, s.Max));   // 最後 1.2 秒慢慢乾
                int hw = (int)Math.Round(s.W / 2 * (0.6 + 0.4 * a)); if (hw < 2) continue;
                for (int dx = -hw; dx <= hw; dx++)
                {
                    double edge = Math.Abs(dx) / (double)hw;
                    // 乾掉：照位置的固定雜訊一格一格消失（像素的淡出，不是半透明）
                    if (Hash(s.X + dx, s.Y) > a * 1.15 - edge * 0.25) continue;
                    double X = s.X + dx, Y = s.Y;
                    uint c0, c1;
                    switch (s.Kind)
                    {
                        case 1: c0 = WET_P[1]; c1 = WET_P[2]; break;
                        case 2: c0 = GOO_P[0]; c1 = GOO_P[1]; break;
                        case 4: { double band = (X * 0.7 + t * 6) % 9; c0 = OIL_P[1]; c1 = band < 1 ? OIL_P[3] : band < 2 ? OIL_P[4] : OIL_P[2]; break; }
                        case 8: c0 = TOX_P[0]; c1 = Hash(X, Math.Floor(t * 3)) < 0.15 ? TOX_P[2] : TOX_P[1]; break;
                        default: c0 = SCORCH; c1 = Hash(X, Math.Floor(t * 8)) < 0.08 * a ? FIRE_P[1] : SCORCH_D; break;
                    }
                    // 側面看是扁的一攤：中間三列、兩頭一列；上面那列亮（反光），下面暗
                    Put(frame, X, Y - 1, edge < 0.75 ? c1 : c0);
                    if (edge < 0.75) Put(frame, X, Y, c0);
                    if (edge < 0.45) Put(frame, X, Y + 1, c0);
                }
                // 倒影：正上方有火光、電光，水面那一列映出閃動的光（焦痕不反光）
                if (s.Kind != 16)
                    foreach (var g in glows)
                    {
                        if (Math.Abs(g.Y - s.Y) > 4 || Math.Abs(g.X - s.X) > s.W / 2 + 6) continue;
                        for (int dx = -5; dx <= 5; dx++)
                        {
                            double X = g.X + dx; if (Math.Abs(X - s.X) > hw * 0.75) continue;
                            if (Hash(X, Math.Floor(t * 14)) > 0.55 * g.K * (1 - Math.Abs(dx) / 6.0)) continue;
                            Put(frame, X, s.Y - 1, g.Col, true);
                            if (Hash(X + 7, Math.Floor(t * 14)) < 0.3) Put(frame, X, s.Y, g.Col);
                        }
                    }
                if (s.Kind == 8 && a > 0.4)   // 毒：冒泡
                {
                    double p = (t * 1.3 + s.X * 0.1) % 1; int bx = (int)(s.X + (Hash(s.X, Math.Floor(t * 1.3)) - 0.5) * s.W);
                    if (p < 0.7) Put(frame, bx, s.Y - 2 - p * 3, TOX_P[2], true);
                }
            }
        }

        // ================= 包住身體的元素（沾滿遮罩）與反應的擴散 =================
        static int[] colTop = new int[64];
        // 雜訊表（128×128，第一次用時算好）：每隻怪用固定的偏移去查，走路時花紋不會跟著滑、也不用每格算雜訊
        const int NT = 128;
        static float[] NA, NB, NC;
        static void BuildNoise()
        {
            NA = new float[NT * NT]; NB = new float[NT * NT]; NC = new float[NT * NT];
            for (int y = 0; y < NT; y++) for (int x = 0; x < NT; x++)
            {
                NA[y * NT + x] = (float)VNoise(x / 3.5, y / 3.5, 11); NB[y * NT + x] = (float)VNoise(x / 2.2, y / 2.2, 23); NC[y * NT + x] = (float)VNoise(x / 1.8, y / 1.8, 41);
            }
        }
        static double VNoise(double x, double y, double s)
        {
            double ix = Math.Floor(x), iy = Math.Floor(y), fx = x - ix, fy = y - iy;
            fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
            double a = Hash(ix + s, iy), b = Hash(ix + 1 + s, iy), c = Hash(ix + s, iy + 1), d = Hash(ix + 1 + s, iy + 1);
            return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
        }
        static uint Mix(uint a, uint b, double k)
        {
            double r = (a & 255) + (((int)(b & 255)) - (int)(a & 255)) * k, g = ((a >> 8) & 255) + (((int)((b >> 8) & 255)) - (int)((a >> 8) & 255)) * k, bb = ((a >> 16) & 255) + (((int)((b >> 16) & 255)) - (int)((a >> 16) & 255)) * k;
            return 0xff000000u | ((uint)Math.Max(0, Math.Min(255, bb)) << 16) | ((uint)Math.Max(0, Math.Min(255, g)) << 8) | (uint)Math.Max(0, Math.Min(255, r));
        }
        static readonly uint[] HONEY_P = new[] { "#8a4a0c", "#d08a1c", "#f4c040", "#fff4c0" }.Select(P).ToArray();
        static readonly uint CARAMEL_C = P("#6a3410"), BEE = P("#ffd040"), BEE_D = P("#1a1208");
        static readonly uint SCORCH_D = P("#24100c"), SCORCH = P("#3a1812"), SLIME_HARD = P("#7a8a6a"), SLIME_HARD_D = P("#4a5a40"), SLIME_HARD_RIM = P("#3a4a30"), STEAM_C = P("#eef2fa"), OIL_FILM = P("#2a1a2a"), WET_HI = P("#d2ecff");
        /// 沾上多少（0～0.5＝蓋住身體高度的比例）：剩下的時間 ÷ 全部時間，快沒了才開始退；剛沾上 0.15 秒長出來
        static double Cover(double left, double dur, double t, double t0) => left <= 0 ? 0 : 0.5 * Math.Min(1, left / dur * 1.6) * Math.Max(0, Math.Min(1, (t - t0) / 0.15));

        static void Coat(Frame frame, Enemy e, StatusSet S, byte[] m, int w, int h, int top, int bot, int x0, int y0, uint[] bg, double t, double sd)
        {
            double cWet = Cover(S.Wet, DUR["wet"], t, S.WetT0), cSlime = Math.Max(Cover(S.Slime, DUR["slime"], t, S.SlimeT0), S.Stuck > 0 ? 0.5 : 0),
                   cOil = Cover(S.Oil, DUR["oil"], t, S.OilT0), cPoison = Cover(S.Poison, DUR["poison"], t, S.PoisonT0), cBurn = Cover(S.Burn, DUR["burn"] * 2, t, S.BurnT0) * 0.8,
                   cHoney = Cover(S.Honey, DUR["honey"], t, S.HoneyT0);
            bool rx = S.Reacting(t); double rp = t - S.RxT0;
            DbgCalls++; DbgCov = Math.Max(DbgCov, Math.Max(cWet, Math.Max(cSlime, Math.Max(cOil, Math.Max(cPoison, cBurn)))));
            if (cWet <= 0 && cSlime <= 0 && cOil <= 0 && cPoison <= 0 && cBurn <= 0 && cHoney <= 0 && !rx) return;
            if (NA == null) BuildNoise();
            int nsx = (e.GetHashCode() * 37) & (NT - 1), nsy = (e.GetHashCode() * 91) & (NT - 1);   // 每隻怪固定的花紋
            sd = nsx * 7 + nsy;   // 亮點、火星的位置也用固定的（原本照怪的 x，走路時會跳）
            var sw = System.Diagnostics.Stopwatch.StartNew();
            int W = frame.W; var C = frame.Color; var L = frame.Light;
            if (colTop.Length < w) colTop = new int[Math.Max(w, colTop.Length * 2)];
            for (int x = 0; x < w; x++) { colTop[x] = -1; for (int y = top; y <= bot; y++) if (m[y * w + x] == 1) { colTop[x] = y; break; } }
            int hgt = Math.Max(1, bot - top + 1);
            // 反應從哪裡開始：身體上半、面對主角的那一側
            double ox = w * 0.5 + (e.Face < 0 ? -1 : 1) * w * 0.15, oy = top + hgt * 0.3, maxD = Math.Sqrt(w * w + hgt * hgt) * 0.6 + 1;
            double front = rp / RX_SPREAD * maxD;
            for (int y = top; y <= bot; y++)
            {
                int row = (y0 + y) * W + x0;
                for (int x = 0; x < w; x++)
                {
                    if (m[y * w + x] != 1) continue;
                    int i = row + x; uint c = C[i];
                    int lum = (int)(c & 255) + (int)((c >> 8) & 255) + (int)((c >> 16) & 255);
                    if (lum < 90) continue;   // 外框（黑）不碰
                    double d = colTop[x] < 0 ? 1 : (y - colTop[x]) / (double)hgt;   // 0＝頭頂，1＝腳
                    // 頂面：上面一格是身體外面，或是外框（黑）——外框不改，所以外框裡面那一列才是看得到的頂
                    bool Out(int xx, int yy) { if (yy < 0 || yy >= h || m[yy * w + xx] != 1) return true; uint q = C[(y0 + yy) * W + x0 + xx]; return (int)(q & 255) + (int)((q >> 8) & 255) + (int)((q >> 16) & 255) < 90; }
                    bool up = Out(x, y - 1), dn = Out(x, y + 1);
                    int ni = ((y + nsy) & (NT - 1)) * NT + ((x + nsx) & (NT - 1));
                    double n1 = NA[ni], n2 = NB[ni];
                    double Sc(double nz) => d * 0.85 + (nz - 0.5) * 0.4;   // 分數：越上面越先被蓋
                    // ---- 反應：擴散的前緣把原本的元素換成反應的樣子
                    if (rx)
                    {
                        bool had = ((S.RxFrom & 1) != 0 && Sc(n1) < 0.5) || ((S.RxFrom & 2) != 0 && Sc(n2) < 0.5) || ((S.RxFrom & 4) != 0 && Sc(n1 * 0.6 + n2 * 0.4) < 0.5) || ((S.RxFrom & 8) != 0 && Sc(n2) < 0.55) || ((S.RxFrom & 16) != 0 && Sc(n1 * 0.5 + n2 * 0.5) < 0.5);
                        double dist = Math.Sqrt((x - ox) * (x - ox) + (y - oy) * (y - oy)), age = rp - dist / maxD * RX_SPREAD;
                        if (had && age >= 0)
                        {
                            double fade = Math.Max(0, 1 - (age - 0.05) / (RX_TOTAL - RX_SPREAD));
                            bool edge = Math.Abs(dist - front) < 1.6 && rp < RX_SPREAD + 0.03;
                            switch (S.RxKind)
                            {
                                case "wildfire":
                                {
                                    // 前緣一格白黃（燒起來那一下），後面照雜訊分成三種火色，燒完留焦痕
                                    double heat = n1 + n2 * 0.5 - age * 3;
                                    uint fc = edge || age < 0.03 ? FIRE_P[3] : heat > 0.9 ? FIRE_P[2] : heat > 0.55 ? FIRE_P[1] : SCORCH;
                                    c = Mix(Mix(c, SCORCH, 0.5), fc, fade);
                                    if (fade > 0.3 && fc != SCORCH) L[i] = Mix(L[i], FIRE_P[2], 0.55 * fade);
                                    break;
                                }
                                case "steam":
                                    if (n2 > 0.45) c = Mix(c, STEAM_C, 0.55 * fade);   // 一塊一塊變白，不是整片
                                    if (up && fade > 0)
                                        for (int k = 0; k < 3; k++)
                                        {
                                            if (Hash(x * 3 + k, sd) > 0.45) continue;
                                            double sy = y - 1 - Math.Floor(age * (30 + k * 14)) - k * 2, sx = x + Math.Round(Pf.Sin(age * 12 + k + x) * 1.5);
                                            Put(frame, sx + x0 + frame.Ox, sy + y0 + frame.Oy, k == 0 ? STEAM_C : WET_HI);   // 往上冒的蒸氣
                                        }
                                    break;
                                case "chain":
                                    if (edge) { c = VOLT_P[3]; L[i] = VOLT_P[2]; }
                                    else if (Hash(x * 7 + Math.Floor(t * 30), y + sd) < 0.35 * fade) { c = VOLT_P[1]; L[i] = VOLT_P[1]; }
                                    break;
                                case "toxic":
                                    if (age < 0.1) c = Mix(c, n2 > 0.55 ? TOX_P[2] : TOX_P[1], 0.85);       // 毒斑脹大
                                    else c = Mix(c, age < 0.14 ? TOX_P[4] : TOX_P[3], 0.8 * fade);         // 一起炸開
                                    if (fade > 0.3) L[i] = Mix(L[i], TOX_P[1], 0.4 * fade);
                                    break;
                                case "stuck":
                                    if (edge) { c = VOLT_P[3]; L[i] = VOLT_P[2]; }
                                    break;
                                case "caramel":
                                    // 焦糖：前緣一格亮金，後面變成硬硬的焦糖色
                                    c = edge || age < 0.03 ? HONEY_P[3] : Mix(c, n1 > 0.55 ? HONEY_P[0] : CARAMEL_C, 0.8);
                                    if (edge) L[i] = HONEY_P[2];
                                    break;
                                case "wash":
                                    if (n2 > 0.4) c = Mix(c, WET_HI, 0.5 * fade);
                                    break;
                            }
                            C[i] = c;
                            continue;
                        }
                    }
                    // ---- 燒焦：變暗、邊緣有火星
                    if (cBurn > 0 && Sc(n1 * 0.5 + n2 * 0.5) < cBurn)
                    {
                        c = Mix(c, SCORCH, 0.45);
                        if (dn && Hash(x + Math.Floor(t * 12), y + sd) < 0.3) { c = FIRE_P[1]; L[i] = FIRE_P[1]; }
                    }
                    // ---- 油：深色薄膜＋流動的彩虹光
                    if (cOil > 0 && Sc(n1 * 0.6 + n2 * 0.4) < cOil)
                    {
                        c = Mix(c, OIL_FILM, 0.55);
                        double band = (x + y * 0.6 + Pf.Sin(y * 0.7 + t * 2) * 2 + t * 9) % 13; if (band < 0) band += 13;   // 彩虹光彎彎的
                        if (band < 1.5) c = Mix(c, band < 0.75 ? OIL_P[3] : OIL_P[4], 0.55);
                    }
                    // ---- 毒：一點一點的斑，會脈動
                    if (cPoison > 0 && Sc(n2) < cPoison + 0.05)
                    {
                        double spot = NC[ni] + Pf.Sin(t * 4 + x * 0.3) * 0.06;
                        if (spot > 0.6) c = Mix(c, spot > 0.72 ? TOX_P[3] : TOX_P[1], 0.8);   // 紫色多一點（有些怪本來就有綠點）
                    }
                    // ---- 黏液：綠色包住（保留身體的明暗），下緣厚一點、頂上亮一點；麻痺時變硬、沒有光澤
                    if (cSlime > 0 && Sc(n2) < cSlime)
                    {
                        bool hard = S.Stuck > 0; double l = lum / 765.0;
                        uint goo = hard ? Mix(SLIME_HARD, SLIME_HARD_D, 1 - l) : l < 0.3 ? GOO_P[0] : l < 0.62 ? Mix(GOO_P[0], GOO_P[1], 0.6) : GOO_P[1];
                        c = Mix(c, goo, 0.78);
                        int yb = y + 1; bool rim = yb < h && m[yb * w + x] == 1 && Sc(NB[((yb + nsy) & (NT - 1)) * NT + ((x + nsx) & (NT - 1))]) >= cSlime;
                        if (rim) c = hard ? SLIME_HARD_RIM : GOO_P[0];
                        else if (up && !hard) c = GOO_P[2];
                    }
                    // ---- 蜂蜜：琥珀色包住（保留明暗），頂上一點亮光，下緣厚一點
                    if (cHoney > 0 && Sc(n1 * 0.5 + n2 * 0.5) < cHoney)
                    {
                        double l = lum / 765.0;
                        c = Mix(c, l < 0.3 ? HONEY_P[0] : l < 0.62 ? HONEY_P[1] : HONEY_P[2], 0.72);
                        if (up && Hash(x, sd + 3) < 0.5) c = HONEY_P[3];
                    }
                    // ---- 濕：變深、飽和一點、偏冷，頂上一條濕亮邊
                    if (cWet > 0 && Sc(n1) < cWet)
                    {
                        double r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255, gray = r * 0.3 + g * 0.59 + b * 0.11;
                        r = (gray + (r - gray) * 1.2) * 0.68; g = (gray + (g - gray) * 1.2) * 0.76; b = (gray + (b - gray) * 1.2) * 0.92 + 18;   // 深一點、偏藍（紫色的身體上也看得出來）
                        c = 0xff000000u | ((uint)Math.Min(255, b) << 16) | ((uint)Math.Min(255, g) << 8) | (uint)Math.Min(255, r);
                        if (up) c = Mix(c, WET_HI, 0.75);
                        else
                        {
                            // 水光：幾條亮點沿著身體慢慢往下滑
                            double slide = (y - top) - ((t * 6 + Hash(x, sd + 3) * 40) % (hgt + 6));
                            if (Hash(x, sd + 5) < 0.18 && slide > -1 && slide <= 0) c = Mix(c, WET_HI, 0.7);
                        }
                    }
                    if (C[i] != c) DbgPx++;
                    C[i] = c;
                }
            }
            DbgMs += sw.Elapsed.TotalMilliseconds;
        }
        /// 開發用（截圖工具印出來）：包住身體那一步叫了幾次、改了幾格、花了多少時間
        public static int DbgCalls, DbgPx; public static double DbgCov, DbgMs;

        /// 電流連鎖的閃線（折線，0.22 秒）
        public void DrawBolts(Frame frame)
        {
            foreach (var bl in bolts)
            {
                int n = 7; double f = Math.Floor(bl.T * 30);
                double px = bl.X0, py = bl.Y0;
                for (int s = 1; s <= n; s++)
                {
                    double q = s / (double)n, x = bl.X0 + (bl.X1 - bl.X0) * q, y = bl.Y0 + (bl.Y1 - bl.Y0) * q + (s < n ? (Hash(f + s, bl.X0) - 0.5) * 10 : 0);
                    double steps = Math.Max(Math.Abs(x - px), Math.Abs(y - py));
                    for (int k = 0; k <= steps; k++) Put(frame, px + ((x - px) * k) / steps, py + ((y - py) * k) / steps, bl.T < 0.08 ? VOLT_P[3] : VOLT_P[2], true);
                    px = x; py = y;
                }
            }
        }
    }
}
