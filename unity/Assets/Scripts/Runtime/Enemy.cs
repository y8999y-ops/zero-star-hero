// game/src/enemies.js 翻成 C#（完整版）：史萊姆（跳著靠近）、金幣史萊姆（拼命逃跑）、蝙蝠（盤旋後俯衝）、
// 垃圾桶怪（走過來、靠近就撲咬）、刺蝟（縮成刺球滾過來、展開後頭暈），以及紅色菁英版。
// 外觀是網頁版烘焙好的動畫；運算順序照原本。
using System;
using System.Collections.Generic;
using PixelFX;

namespace ZeroStar
{
    public class EnemyKind
    {
        public string Name, Base, Anim, White, Poof, Curl, Roll, WhiteCurl, WhiteRoll, Bite, WhiteBite;
        public double Hp, Dmg, RollDmg, BiteDmg, W, H; public int Coin0, Coin1; public bool Fly, Elite;
        public EnemyKind Clone() => (EnemyKind)MemberwiseClone();
        public static readonly Dictionary<string, EnemyKind> All = Make();
        static Dictionary<string, EnemyKind> Make()
        {
            var d = new Dictionary<string, EnemyKind>
            {
                ["slime"] = new EnemyKind { Name = "slime", Anim = "slime", White = "slimeWhite", Poof = "poofSlime", Hp = 34, Dmg = 8, W = 15, H = 22, Coin0 = 1, Coin1 = 3 },
                ["gold"] = new EnemyKind { Name = "gold", Anim = "slimeGold", White = "slimeWhite", Poof = "poofGold", Hp = 60, Dmg = 0, W = 15, H = 22, Coin0 = 14, Coin1 = 20 },
                ["bat"] = new EnemyKind { Name = "bat", Anim = "bat", White = "batWhite", Poof = "poofBat", Hp = 22, Dmg = 7, W = 10, H = 9, Coin0 = 1, Coin1 = 2, Fly = true },
                ["hog"] = new EnemyKind { Name = "hog", Anim = "hogWalk", White = "hogWhite", Curl = "hogCurl", Roll = "hogRoll", WhiteCurl = "hogWhiteCurl", WhiteRoll = "hogWhiteRoll", Hp = 40, Dmg = 7, RollDmg = 14, W = 10, H = 14, Coin0 = 2, Coin1 = 4, Poof = "poofHog" },
                // 毒菇怪（第 2 章，只有 Unity 版）：慢慢走過來，靠近就蹲下鼓氣、噴一團毒雲。噴毒借用撲咬的欄位（Bite＝噴毒動畫）
                ["shroom"] = new EnemyKind { Name = "shroom", Anim = "shroomWalk", White = "shroomWhite", Bite = "shroomPuff", WhiteBite = "shroomWhitePuff", Hp = 38, Dmg = 6, BiteDmg = 4, W = 10, H = 22, Coin0 = 2, Coin1 = 4, Poof = "poofShroom" },
                // 衝撞野豬（第 2 章，只有 Unity 版）：慢慢小跑過來，主角在前面就低頭刨地（預兆）→ 直線衝撞（不會被打停）→ 撞牆暈一下（破綻）。
                //   刺蝟的欄位借用：Curl＝刨地、Roll＝衝撞、RollDmg＝衝撞撞到的傷害
                ["boar"] = new EnemyKind { Name = "boar", Anim = "boarWalk", White = "boarWhiteWalk", Curl = "boarPaw", Roll = "boarCharge", WhiteCurl = "boarWhitePaw", WhiteRoll = "boarWhiteCharge", Hp = 60, Dmg = 8, RollDmg = 18, W = 14, H = 22, Coin0 = 3, Coin1 = 5, Poof = "poofBoar" },
                // 霧中鬼火（第 2 章 2-2）：躲在霧裡（還沒醒＝看不到），靠近才現身 → 在主角旁邊飄 → 蓄一下直線衝過來。Curl＝現身、Roll＝衝
                ["wisp"] = new EnemyKind { Name = "wisp", Anim = "wispFloat", White = "wispWhiteFloat", Curl = "wispAppear", Roll = "wispCharge", WhiteCurl = "wispWhiteAppear", WhiteRoll = "wispWhiteCharge", Hp = 30, Dmg = 8, RollDmg = 14, W = 8, H = 9, Coin0 = 2, Coin1 = 4, Fly = true, Poof = "poofWisp" },
                // 食人藤（第 2 章 2-2）：長在地上不會走，主角走進前面就往後縮、張大嘴（預兆）→ 一口氣伸長咬過來（約 44 格遠）。Bite＝咬
                ["vine"] = new EnemyKind { Name = "vine", Anim = "vineIdle", White = "vineWhiteIdle", Bite = "vineBite", WhiteBite = "vineWhiteBite", Hp = 55, Dmg = 5, BiteDmg = 15, W = 8, H = 28, Coin0 = 2, Coin1 = 4, Poof = "poofVine" },
                // 狂化松鼠（第 2 章 2-3）：在樹枝上跳著靠近，主角在射程內就站起來、松果舉到頭後面（預兆）→ 丟出一顆拋物線的松果。Bite＝丟
                ["squirrel"] = new EnemyKind { Name = "squirrel", Anim = "squirrelHop", White = "squirrelWhiteHop", Bite = "squirrelThrow", WhiteBite = "squirrelWhiteThrow", Hp = 34, Dmg = 6, BiteDmg = 10, W = 8, H = 16, Coin0 = 2, Coin1 = 4, Poof = "poofSquirrel" },
                // 狂化啄木鳥（第 2 章 2-3）：在主角斜上方拍翅膀 → 嘴對準（預兆）→ 像箭一樣俯衝 → 嘴插進地上拔不出來（打牠的好機會）。Curl＝俯衝、Roll＝卡住
                ["pecker"] = new EnemyKind { Name = "pecker", Anim = "peckerFly", White = "peckerWhiteFly", Curl = "peckerDive", Roll = "peckerStuck", WhiteCurl = "peckerWhiteDive", WhiteRoll = "peckerWhiteStuck", Hp = 32, Dmg = 6, RollDmg = 16, W = 9, H = 8, Coin0 = 2, Coin1 = 4, Fly = true, Poof = "poofPecker" },
                ["trash"] = new EnemyKind { Name = "trash", Anim = "trashWalk", White = "trashWhite", Bite = "trashBite", WhiteBite = "trashWhiteBite", Hp = 70, Dmg = 5, BiteDmg = 13, W = 11, H = 30, Coin0 = 3, Coin1 = 6, Poof = "poofTrash" },
            };
            EnemyKind E(string b, Action<EnemyKind> f) { var k = d[b].Clone(); k.Base = b; k.Elite = true; f(k); return k; }
            d["slimeE"] = E("slime", k => { k.Anim = "slimeElite"; k.Hp = 130; k.Dmg = 12; k.Coin0 = 6; k.Coin1 = 10; });
            d["batE"] = E("bat", k => { k.Anim = "batElite"; k.Hp = 80; k.Dmg = 11; k.Coin0 = 5; k.Coin1 = 8; });
            d["hogE"] = E("hog", k => { k.Anim = "hogEliteWalk"; k.Curl = "hogEliteCurl"; k.Roll = "hogEliteRoll"; k.Hp = 140; k.Dmg = 11; k.RollDmg = 22; k.Coin0 = 8; k.Coin1 = 12; });
            d["boarE"] = E("boar", k => { k.Anim = "boarEliteWalk"; k.Curl = "boarElitePaw"; k.Roll = "boarEliteCharge"; k.Hp = 200; k.Dmg = 12; k.RollDmg = 28; k.Coin0 = 10; k.Coin1 = 15; });
            d["shroomE"] = E("shroom", k => { k.Anim = "shroomEliteWalk"; k.Bite = "shroomElitePuff"; k.Hp = 130; k.Dmg = 9; k.BiteDmg = 7; k.Coin0 = 8; k.Coin1 = 12; });
            d["wispE"] = E("wisp", k => { k.Anim = "wispEliteFloat"; k.Curl = "wispEliteAppear"; k.Roll = "wispEliteCharge"; k.Hp = 100; k.Dmg = 12; k.RollDmg = 22; k.Coin0 = 8; k.Coin1 = 12; });
            d["vineE"] = E("vine", k => { k.Anim = "vineEliteIdle"; k.Bite = "vineEliteBite"; k.Hp = 180; k.Dmg = 8; k.BiteDmg = 24; k.Coin0 = 9; k.Coin1 = 14; });
            d["squirrelE"] = E("squirrel", k => { k.Anim = "squirrelEliteHop"; k.Bite = "squirrelEliteThrow"; k.Hp = 120; k.Dmg = 9; k.BiteDmg = 15; k.Coin0 = 8; k.Coin1 = 12; });
            d["peckerE"] = E("pecker", k => { k.Anim = "peckerEliteFly"; k.Curl = "peckerEliteDive"; k.Roll = "peckerEliteStuck"; k.Hp = 110; k.Dmg = 9; k.RollDmg = 24; k.Coin0 = 8; k.Coin1 = 12; });
            d["trashE"] = E("trash", k => { k.Anim = "trashEliteWalk"; k.Bite = "trashEliteBite"; k.Hp = 220; k.Dmg = 8; k.BiteDmg = 20; k.Coin0 = 10; k.Coin1 = 16; });
            return d;
        }
    }

    public class Enemy : IBoxed
    {
        const double GRAV = 900;
        const double HOP_AIM = 0.84, HOP_UP = 0.9, HOP_DOWN = 1.44;
        const double HOG_CURL = 0.5, HOG_ROLL = 1.3, HOG_UNCURL = 0.4, HOG_DAZE = 0.8, HOG_ROLL_V = 205;
        const double BITE_LUNGE = 0.3, BITE_HIT0 = 0.38, BITE_HIT1 = 0.48, BITE_END = 0.8;
        const double SQ_T = 0.18;
        const double PUFF_AT = 0.55, PUFF_END = 1.0;
        const double WISP_APPEAR = 1.0, WISP_AIM = 0.45, WISP_CHARGE = 0.9, WISP_V = 150, WISP_REST = 0.7;   // 鬼火：現身 1 秒、瞄準 0.45 秒、衝 0.9 秒、喘 0.7 秒
        const double VINE_HIT0 = 0.55, VINE_HIT1 = 0.78, VINE_END = 1.4, VINE_REACH = 44;   // 食人藤：跟動畫一樣，0.5 秒縮好 → 0.62 秒伸到最遠、0.78 秒開始收回
        const double SQ_RELEASE = 0.47, SQ_END = 1.0, SQ_RANGE = 170;   // 松鼠：丟的動畫第 0.47 秒放手
        const double PK_AIM = 0.45, PK_V = 230, PK_STUCK = 1.6;          // 啄木鳥：瞄準 0.45 秒、俯衝速度、卡住 1.6 秒
        const double BOAR_PAW = 0.8, BOAR_CHARGE = 1.6, BOAR_V = 235, BOAR_SKID = 0.35, BOAR_DAZE = 1.3;   // 野豬：刨地 0.8 秒 → 最多衝 1.6 秒 → 煞車 → 撞牆暈 1.3 秒
        /// 第 2 章的怪比較硬、比較痛（關卡開始時 Game 設定；王不受影響）
        public static double HpMul = 1, DmgMul = 1;   // 毒菇怪：第 0.55 秒噴（跟動畫用力一壓那格對齊），1 秒做完
        public const double HP_MUL = 3;
        public static int Seed = 1;
        static double alertSfxT = -1e9;   // 一次醒很多隻：提示音 0.3 秒內只響一次
        static readonly List<(double x, double y, double t)> recentPoofs = new List<(double, double, double)>();
        public static void ResetStatics() { Seed = 1; recentPoofs.Clear(); alertSfxT = -1e9; HpMul = DmgMul = 1; }
        static readonly Dictionary<string, string[]> POOF_SPARK = new Dictionary<string, string[]>
        {
            ["hog"] = new[] { "#1a0c06", "#4a2814", "#965a2e", "#c4864a", "#f0c890", "#fff4dc", "#ffffff" },
            ["slime"] = new[] { "#0b2f2b", "#12594a", "#1f8f4f", "#47c752", "#a6f06a", "#f0ffd2", "#ffffff" },
            ["gold"] = new[] { "#4a2e06", "#8c5a0c", "#d49a14", "#ffd23a", "#fff09a", "#ffffff", "#ffffff" },
            ["bat"] = new[] { "#1f1629", "#382645", "#5b3f66", "#866089", "#b88fb0", "#e8cfe0", "#ffffff" },
            ["shroom"] = new[] { "#2a0e3a", "#4a1a5e", "#6c2a82", "#9242a6", "#b86ac6", "#c8f05a", "#ffffff" },
            ["boar"] = new[] { "#0c0806", "#22160e", "#3a2618", "#563a24", "#765234", "#9a6e48", "#c49a6e" },
            ["wisp"] = new[] { "#0a0820", "#1c1450", "#33308e", "#4a62d0", "#7aa4ff", "#c8e2ff", "#ffffff" },
            ["vine"] = new[] { "#0a1206", "#2e4a16", "#4a6e1e", "#9cbc3a", "#9a4ac0", "#c88ae8", "#ffffff" },
            ["squirrel"] = new[] { "#140604", "#3a1208", "#6a220c", "#9a3a12", "#c85a1c", "#ffc070", "#ffffff" },
            ["pecker"] = new[] { "#08080c", "#262632", "#5a5a6a", "#c81e28", "#ff5a4a", "#e8e8ec", "#ffffff" },
            ["trash"] = new[] { "#1f272c", "#313d42", "#485a5c", "#667a78", "#8ea29c", "#c4d4cc", "#ffffff" },
        };

        public readonly EnemyKind K; public readonly string Kind; public readonly bool Elite; readonly Anim anim, white;
        public virtual bool IsBoss => false;
        /// 自己的光源（王才有；enemies.js 的怪沒有 lights）
        public virtual void Lights(List<LightSrc> list) { }
        public double X0, Vx, Vy, Hp, MaxHp, Stun, FlashT, Face = 1, Clock, HopDir = 1, T, Speed, SqT, AwakeT, AlertT = -1;
        public double Xp, Yp;
        public bool Dead_, Awake, DeepSleep, FlungUp;
        public string Core;   // 關卡指定必掉的魔物核（1-1 教吸收那隻）
        public StatusSet St;   // 元素狀態（status.js 的 e.st）
        public double MarkT, FlungT, FlungDmg, DizzyT, MeteorMark; public HashSet<Enemy> FlungHit;
        // 蝙蝠
        public string Mode; public double ModeT, Side, HomeY; bool hasHome;
        // 刺蝟
        public string Hog; public double HogT, HogCd = 0.6, RollDir, DustT; public bool RollHit;
        // 垃圾桶怪
        public bool Biting, BitDone; public double BiteT, BiteCd = 1;
        IWorld world;
        public bool Dead => Dead_;
        public double X => Xp;
        public double Y => Yp;

        public Enemy(string kind, double x, double y)
        {
            K = EnemyKind.All[kind]; Kind = K.Base ?? kind; Elite = K.Elite;
            if (HpMul != 1 || DmgMul != 1) { K = K.Clone(); K.Hp *= HpMul; K.Dmg *= DmgMul; K.RollDmg *= DmgMul; K.BiteDmg *= DmgMul; K.Coin0 = (int)Math.Ceiling(K.Coin0 * 1.5); K.Coin1 = (int)Math.Ceiling(K.Coin1 * 1.5); }
            anim = Baked.Anim(K.Anim); white = Baked.Anim(K.White);
            Seed++;
            Xp = x; Yp = y; Hp = K.Hp * HP_MUL; MaxHp = K.Hp * HP_MUL;
            T = Pf.Rand(Seed, 3) * anim.Duration;   // 錯開動畫，不要大家一起跳
            Speed = kind == "gold" ? 120 : (52 + Pf.Rand(Seed, 4) * 30) * (K.Elite ? 1.25 : 1);
            if (K.Fly) { Mode = "hover"; ModeT = 1 + Pf.Rand(Seed, 5) * 2; Side = Pf.Rand(Seed, 6) < 0.5 ? -1 : 1; }
        }

        /// 王（boss.js）用：不是 enemies.js 的怪，不動 Seed、不載動畫
        protected Enemy(EnemyKind k, string kind, double x, double y) { K = k; Kind = kind; Xp = x; Yp = y; }

        /// 身體的碰撞框（世界座標）
        public virtual (double x0, double x1, double y0, double y1) Box() => K.Fly ? (Xp - K.W, Xp + K.W, Yp - K.H, Yp + K.H) : (Xp - K.W, Xp + K.W, Yp - K.H, Yp);
        public Box HitBox() { var b = Box(); return new Box(b.x0, b.x1, b.y0, b.y1); }

        public virtual void Update(double dt, Player player, IWorld world)
        {
            Clock += dt;
            dt *= St != null && St.Slime > 0 ? 0.5 : 1;   // 黏液：動作、移動都變慢
            dt *= St != null && St.Honey > 0 ? 0.7 : 1;   // 蜂蜜：慢 30%
            FlashT -= dt;
            if (SqT > 0) SqT -= dt;
            if (MarkT > 0) MarkT -= dt;
            bool stunned = Stun > 0;
            Stun -= dt;
            if (!stunned) T += dt;   // 硬直時動畫停住
            double toward = player.X >= Xp ? 1 : -1;
            this.world = world;
            // 主角靠近（左右 160、上下 90）或被打到才醒來；還沒醒的在原地待著
            if (!Awake)
            {
                if ((!DeepSleep && Math.Abs(player.X - Xp) < 160 && Math.Abs(player.Y - Yp) < 90) || Hp < MaxHp)
                {
                    Awake = true; AlertT = 0;
                    if (world.SimMs - alertSfxT > 300) { alertSfxT = world.SimMs; world.Sfx("chime"); }
                }
                else
                {
                    if (!K.Fly) { Vx *= 1 - 8 * dt; Vy += GRAV * dt; Land(dt, world); }
                    else { if (!hasHome) { HomeY = Yp; hasHome = true; } Yp = HomeY + Pf.Sin(Clock * 2.2) * 4; }
                    return;
                }
            }
            AwakeT += dt;
            if (AlertT >= 0 && AlertT < CombatFx.ALERT_T) AlertT += dt;
            var map = world.Map;
            if (Kind == "pecker")
            {
                // Hog：fly（在主角斜上方飄）→ aim（停住、嘴對準）→ dive（直線俯衝）→ daze（嘴卡在地上，傷害 ×1.3）→ rise（飛回去）
                string st = Hog ?? "fly"; if (Hog == null) { Hog = "fly"; ModeT = 1.2 + Pf.Rand(Seed, 31) * 1.2; }
                HogT += stunned && st != "dive" ? 0 : dt;
                if (st == "fly" || st == "rise")
                {
                    if (!stunned)
                    {
                        double tx = player.X + Side * 54, ty = player.Y - 74 + Pf.Sin(Clock * 3) * 6;
                        Vx += Math.Sign(tx - Xp) * Math.Min(1, Math.Abs(tx - Xp) / 40) * 320 * dt; Vy += Math.Sign(ty - Yp) * Math.Min(1, Math.Abs(ty - Yp) / 30) * 320 * dt;
                        Vx = Math.Max(-90, Math.Min(90, Vx)); Vy = Math.Max(-90, Math.Min(90, Vy)); Face = toward;
                        if (st == "rise" && HogT > 0.8) { Hog = "fly"; HogT = 0; }
                        if (st == "fly" && (ModeT -= dt) <= 0 && Math.Abs(player.X - Xp) < 120 && player.Y > Yp + 20) { Hog = "aim"; HogT = 0; world.Sfx("inhale:0"); }
                    }
                    else { Vx *= 1 - 5 * dt; Vy *= 1 - 5 * dt; }
                }
                else if (st == "aim")
                {
                    Vx *= 1 - 10 * dt; Vy *= 1 - 10 * dt; Face = toward;
                    double ax = player.X - Xp, ay = player.Y - 6 - Yp, al = Math.Max(1, Pf.Hypot(ax, ay));
                    RollDir = ax / al; HomeY = Math.Max(0.35, ay / al);   // 一定往下衝
                    if (HogT >= PK_AIM * (Elite ? 0.75 : 1)) { Hog = "dive"; HogT = 0; RollHit = false; world.Sfx("dash"); }
                }
                else if (st == "dive")
                {
                    double v = PK_V * (Elite ? 1.2 : 1);
                    Vx = RollDir * v; Vy = HomeY * v; Face = RollDir >= 0 ? 1 : -1;
                    double fy = map.FloorAt(Xp, Yp - 4);
                    if (Yp + Vy * dt >= fy) { Yp = fy; Vx = 0; Vy = 0; Hog = "daze"; HogT = 0; world.Dust(Xp + Face * 6, fy, 5); world.Sfx("hitL"); }   // 嘴插進地上
                    else if (HogT > 1.4 || RollHit) { Hog = "rise"; HogT = 0; Side = -Side; }
                }
                else if (st == "daze")
                {
                    Vx = 0; Vy = 0;
                    if (HogT >= PK_STUCK * (Elite ? 0.8 : 1)) { Hog = "rise"; HogT = 0; Vy = -120; Side = -Side; ModeT = 1.4 + Pf.Rand(Pf.ToInt32(Clock), 32) * 1.2; }
                }
                if (Hog != "daze")
                {
                    Xp = map.MoveX(Xp, Xp + Vx * dt, Yp + 6, 12, 6);
                    Yp += Vy * dt;
                    if (Hog != "dive") Yp = Math.Min(map.FloorAt(Xp, Yp - 12) - 14, Math.Max(14, Yp));
                }
            }
            else if (Kind == "wisp")
            {
                // Hog 借來當狀態：appear（現身）→ float（飄在旁邊）→ aim（停住、火竄高）→ charge（直線衝）→ rest（喘）→ float
                string st = Hog ?? "appear"; if (Hog == null) { Hog = "appear"; HogT = 0; }
                HogT += stunned && st != "charge" ? 0 : dt;
                if (st == "appear") { Vx *= 1 - 6 * dt; Vy *= 1 - 6 * dt; Face = toward; if (HogT >= WISP_APPEAR) { Hog = "float"; HogT = 0; ModeT = 1.4 + Pf.Rand(Seed, 21) * 1.2; } }
                else if (st == "float")
                {
                    if (!stunned)
                    {
                        double tx = player.X + Side * 58, ty = player.Y - 40 + Pf.Sin(Clock * 2.4) * 8;
                        Vx += Math.Sign(tx - Xp) * Math.Min(1, Math.Abs(tx - Xp) / 40) * 260 * dt; Vy += Math.Sign(ty - Yp) * Math.Min(1, Math.Abs(ty - Yp) / 30) * 260 * dt;
                        Vx = Math.Max(-70, Math.Min(70, Vx)); Vy = Math.Max(-60, Math.Min(60, Vy)); Face = toward;
                        if ((ModeT -= dt) <= 0 && Math.Abs(player.X - Xp) < 150) { Hog = "aim"; HogT = 0; world.Sfx("inhale:0"); }
                    }
                    else { Vx *= 1 - 5 * dt; Vy *= 1 - 5 * dt; }
                }
                else if (st == "aim")
                {
                    Vx *= 1 - 10 * dt; Vy *= 1 - 10 * dt; Face = toward;
                    double ax = player.X - Xp, ay = player.Y - 12 - Yp, al = Math.Max(1, Pf.Hypot(ax, ay));
                    RollDir = ax / al; HomeY = ay / al;   // 衝的方向（HomeY 這時借來放 y 分量）
                    if (HogT >= WISP_AIM * (Elite ? 0.75 : 1)) { Hog = "charge"; HogT = 0; RollHit = false; world.Sfx("dash"); }
                }
                else if (st == "charge")
                {
                    double v = WISP_V * (Elite ? 1.2 : 1);
                    Vx = RollDir * v; Vy = HomeY * v; Face = RollDir >= 0 ? 1 : -1;
                    if (HogT >= WISP_CHARGE || RollHit) { Hog = "rest"; HogT = 0; Side = -Side; }
                }
                else if (st == "rest") { Vx *= 1 - 4 * dt; Vy *= 1 - 4 * dt; if (HogT >= WISP_REST) { Hog = "float"; HogT = 0; ModeT = 1.6 + Pf.Rand(Pf.ToInt32(Clock), 22) * 1.4; } }
                Xp = map.MoveX(Xp, Xp + Vx * dt, Yp + 6, 12, 6);
                Yp += Vy * dt;
                Yp = Math.Min(map.FloorAt(Xp, Yp - 12) - 10, Math.Max(14, Yp));
            }
            else if (K.Fly)
            {
                if (stunned)
                {
                    Vx *= 1 - 5 * dt;
                    Vy += (Vy < 0 ? GRAV * 0.6 : 0) * dt;
                    Vy *= 1 - 3 * dt;
                }
                else if (Mode == "hover")
                {
                    double tx = player.X + Side * 70, ty = player.Y - 64 + Pf.Sin(Clock * 3) * 10;
                    Vx += Math.Sign(tx - Xp) * Math.Min(1, Math.Abs(tx - Xp) / 40) * 400 * dt;
                    Vy += Math.Sign(ty - Yp) * Math.Min(1, Math.Abs(ty - Yp) / 30) * 400 * dt;
                    Vx *= 1 - 2.2 * dt;
                    Vy *= 1 - 2.2 * dt;
                    if ((ModeT -= dt) <= 0) { Mode = "wind"; ModeT = 0.35; }
                }
                else if (Mode == "wind")
                {
                    Vx *= 1 - 8 * dt;
                    Vy = -30;
                    if ((ModeT -= dt) <= 0)
                    {
                        double dx = player.X - Xp, dy = player.Y - 12 - Yp, d = Pf.Hypot(dx, dy); if (d == 0) d = 1;
                        Vx = (dx / d) * 230;
                        Vy = (dy / d) * 230;
                        Mode = "swoop";
                        ModeT = 0.75;
                    }
                }
                else if (Mode == "swoop")
                {
                    if ((ModeT -= dt) <= 0) { Mode = "hover"; ModeT = 1.6 + Pf.Rand(Pf.ToInt32(Clock), 7) * 1.8; Side = -Side; }
                }
                Xp = map.MoveX(Xp, Xp + Vx * dt, Yp + 6, 12, 6);
                Yp += Vy * dt;
                Yp = Math.Min(map.FloorAt(Xp, Yp - 12) - 12, Math.Max(12, Yp));
                if (Math.Abs(Vx) > 10) Face = Math.Sign(Vx);
            }
            else if (Kind == "hog")
            {
                HogCd -= dt;
                string st = Hog ?? "walk";
                HogT += stunned && st != "roll" ? 0 : dt;
                if (st == "walk")
                {
                    if (!stunned)
                    {
                        Face = toward;
                        Vx = toward * 40 * (Elite ? 1.3 : 1);
                        if (Math.Abs(player.X - Xp) < 120 && Math.Abs(player.Y - Yp) < 34 && HogCd <= 0) { Hog = "curl"; HogT = 0; Vx = 0; RollDir = toward; }
                    }
                    else Vx *= 1 - 4 * dt;
                }
                else if (st == "curl")
                {
                    Vx *= 1 - 12 * dt;
                    if (HogT >= HOG_CURL) { Hog = "roll"; HogT = 0; RollHit = false; world.Sfx("dash"); world.Dust(Xp - RollDir * 6, Yp, 5); }
                }
                else if (st == "roll")
                {
                    // 滾：一直往同一個方向，撞牆彈回來（刺球不會被打停）
                    Vx = RollDir * HOG_ROLL_V * (Elite ? 1.2 : 1);
                    Face = RollDir;
                    if ((DustT -= dt) <= 0) { DustT = 0.2; world.Combat.Dust("step", Xp - RollDir * 5, Yp); }
                    if (HogT >= HOG_ROLL * (Elite ? 1.3 : 1) || RollHit) { Hog = "uncurl"; HogT = 0; }
                }
                else if (st == "uncurl")
                {
                    Vx *= 1 - 6 * dt;
                    if (HogT >= HOG_UNCURL) { Hog = "daze"; HogT = 0; }
                }
                else if (st == "daze")
                {
                    Vx *= 1 - 10 * dt;
                    if (HogT >= HOG_DAZE) { Hog = "walk"; HogT = 0; HogCd = 1.6 + Pf.Rand(Pf.ToInt32(Clock), 11) * 0.8; }
                }
                Vy += GRAV * dt;
                double vx0 = Vx;
                Land(dt, world);
                if (st == "roll" && Math.Sign(Vx) != Math.Sign(vx0)) { RollDir = -RollDir; world.Dust(Xp, Yp, 4); }   // 撞牆：反彈
            }
            else if (Kind == "boar")
            {
                HogCd -= dt;
                string st = Hog ?? "walk";
                HogT += stunned && st != "charge" ? 0 : dt;
                if (st == "walk")
                {
                    if (!stunned)
                    {
                        Face = toward;
                        Vx = toward * 30 * (Elite ? 1.3 : 1);
                        if (Math.Abs(player.X - Xp) < 160 && Math.Abs(player.Y - Yp) < 34 && HogCd <= 0) { Hog = "paw"; HogT = 0; Vx = 0; RollDir = toward; world.Sfx("inhale:0"); }
                    }
                    else Vx *= 1 - 4 * dt;
                }
                else if (st == "paw")
                {
                    // 刨地：低頭、後腳往後刨土（預兆），轉頭對準主角到最後 0.25 秒才固定方向
                    Vx *= 1 - 12 * dt;
                    if (HogT < BOAR_PAW * (Elite ? 0.75 : 1) - 0.25) { RollDir = toward; Face = toward; }
                    if ((DustT -= dt) <= 0) { DustT = 0.18; world.Combat.Dust("step", Xp - Face * 10, Yp); }
                    if (HogT >= BOAR_PAW * (Elite ? 0.75 : 1)) { Hog = "charge"; HogT = 0; RollHit = false; world.Sfx("dash"); world.Dust(Xp - RollDir * 10, Yp, 6); }
                }
                else if (st == "charge")
                {
                    // 衝撞：一直往同一個方向（打不停、不會被擊退），撞到主角就煞車、撞牆就暈
                    Vx = RollDir * BOAR_V * (Elite ? 1.15 : 1);
                    Face = RollDir;
                    if ((DustT -= dt) <= 0) { DustT = 0.08; world.Combat.Dust("step", Xp - RollDir * 12, Yp); }
                    if (HogT >= BOAR_CHARGE || RollHit) { Hog = "skid"; HogT = 0; }
                }
                else if (st == "skid")
                {
                    Vx *= 1 - 7 * dt;
                    if ((DustT -= dt) <= 0) { DustT = 0.1; world.Combat.Dust("step", Xp + RollDir * 8, Yp); }
                    if (HogT >= BOAR_SKID) { Hog = "walk"; HogT = 0; HogCd = 1.8 + Pf.Rand(Pf.ToInt32(Clock), 11) * 1.0; }
                }
                else if (st == "daze")
                {
                    Vx *= 1 - 10 * dt;
                    if (HogT >= BOAR_DAZE) { Hog = "walk"; HogT = 0; HogCd = 1.4 + Pf.Rand(Pf.ToInt32(Clock), 11) * 0.8; }
                }
                Vy += GRAV * dt;
                double vx0 = Vx, xb = Xp;
                Land(dt, world);
                if (st == "charge" && (Math.Sign(Vx) != Math.Sign(vx0) || Math.Abs(Xp - xb) < Math.Abs(vx0 * dt) * 0.3))   // 撞牆：暈一下（破綻）
                {
                    Hog = "daze"; HogT = 0; DizzyT = BOAR_DAZE; Vx = -RollDir * 60; Vy = -120; world.Dust(Xp + RollDir * 12, Yp - 8, 6); world.Sfx("hitH");
                    (world as Game)?.Fx.Shake(0.2, 2);
                }
            }
            else if (Kind == "squirrel")
            {
                // 松鼠：遠的時候跳著靠近（不會跳出樹枝外），在射程內就丟松果
                BiteCd -= dt;
                if (Biting)
                {
                    double bt = (BiteT += stunned ? 0 : dt);
                    Vx *= 1 - 10 * dt;
                    if (bt >= SQ_RELEASE && !BitDone)
                    {
                        BitDone = true;
                        (world as Game)?.ThrowAcorn(Xp + Face * 6, Yp - 18, player.X, player.Y - 10, K.BiteDmg);
                        if (Elite) { var g = world as Game; double px = player.X + (player.X - Xp) * 0.25; g?.After(160, () => g.ThrowAcorn(Xp + Face * 6, Yp - 18, px, player.Y - 10, K.BiteDmg)); }   // 菁英：連丟兩顆
                    }
                    if (bt >= SQ_END) { Biting = false; BiteCd = 1.4 + Pf.Rand(Pf.ToInt32(Clock), 9) * 1.0; }
                }
                else if (!stunned)
                {
                    Face = toward;
                    double dx = Math.Abs(player.X - Xp);
                    if (dx < SQ_RANGE && Math.Abs(player.Y - Yp) < 130 && BiteCd <= 0) { Biting = true; BiteT = 0; BitDone = false; Vx = 0; }
                    else if (dx > 70)
                    {
                        // 跳著走：只在跳起來那段移動；前面是空的（樹枝邊）就不往前
                        double p = (T % 0.5) / 0.5; bool edge = map.FloorAt(Xp + toward * 10, Yp - 4) > Yp + 8;
                        Vx = !edge && p > 0.22 && p < 0.72 ? toward * 70 * (Elite ? 1.2 : 1) : Vx * (1 - 12 * dt);
                    }
                    else Vx *= 1 - 10 * dt;
                }
                else Vx *= 1 - 4 * dt;
                Vy += GRAV * dt;
                Land(dt, world);
            }
            else if (Kind == "vine")
            {
                // 食人藤：不會走（打它也不會被擊退），主角走進前面才咬
                BiteCd -= dt;
                if (Biting)
                {
                    double bt = (BiteT += stunned ? 0 : dt);
                    if (bt >= VINE_HIT0 && bt < VINE_HIT1 && !BitDone)
                    {
                        double x0 = Face > 0 ? Xp + 4 : Xp - VINE_REACH - 6, x1 = Face > 0 ? Xp + VINE_REACH + 6 : Xp - 4;
                        if (player.X + 6 > x0 && player.X - 6 < x1 && player.Y > Yp - 40 && player.Y - 22 < Yp && player.Hurt(K.BiteDmg, Xp, world)) BitDone = true;
                    }
                    if (bt >= VINE_END) { Biting = false; BiteCd = 1.0 + Pf.Rand(Pf.ToInt32(Clock), 9) * 0.8; }
                }
                else if (!stunned)
                {
                    Face = toward;
                    if (Math.Abs(player.X - Xp) < VINE_REACH + 14 && player.Y > Yp - 44 && player.Y - 30 < Yp && BiteCd <= 0) { Biting = true; BiteT = 0; BitDone = false; world.Sfx("inhale:0"); }
                }
                Vx = 0; FlungUp = false; if (Vy < 0) Vy = 0;
                Vy += GRAV * dt;
                Land(dt, world);
            }
            else if (Kind == "trash")
            {
                BiteCd -= dt;
                if (Biting)
                {
                    double bt = (BiteT += stunned ? 0 : dt);
                    if (!stunned)
                    {
                        Vx = bt > BITE_LUNGE && bt < BITE_HIT1 ? Face * 160 : Vx * (1 - 10 * dt);
                        // 咬到了沒
                        if (bt > BITE_HIT0 && bt < BITE_HIT1 && !BitDone)
                        {
                            double x0 = Face > 0 ? Xp : Xp - 30, x1 = Face > 0 ? Xp + 30 : Xp;
                            if (player.X + 6 > x0 && player.X - 6 < x1 && Math.Abs(player.Y - Yp) < 30 && player.Hurt(K.BiteDmg, Xp, world)) BitDone = true;
                        }
                    }
                    if (bt >= BITE_END) { Biting = false; BiteCd = 1.1 + Pf.Rand(Pf.ToInt32(Clock), 9) * 0.8; }
                }
                else if (!stunned)
                {
                    Face = toward;
                    Vx = toward * 34;
                    if (Math.Abs(player.X - Xp) < 50 && Math.Abs(player.Y - Yp) < 30 && BiteCd <= 0) { Biting = true; BiteT = 0; BitDone = false; Vx = 0; }
                }
                else Vx *= 1 - 4 * dt;
                Vy += GRAV * dt;
                Land(dt, world);
            }
            else if (Kind == "shroom")
            {
                BiteCd -= dt;
                if (Biting)   // 噴毒：蹲下鼓氣（被打會延後）→ 噴 → 回復
                {
                    double bt = (BiteT += stunned ? 0 : dt);
                    Vx *= 1 - 10 * dt;
                    if (bt >= PUFF_AT && !BitDone) { BitDone = true; (world as Game)?.SporePuff(Xp, Yp, K.BiteDmg, Elite); }
                    if (bt >= PUFF_END) { Biting = false; BiteCd = 2.2 + Pf.Rand(Pf.ToInt32(Clock), 9) * 1.2; }
                }
                else if (!stunned)
                {
                    Face = toward;
                    Vx = toward * 24;
                    if (Math.Abs(player.X - Xp) < 58 && Math.Abs(player.Y - Yp) < 34 && BiteCd <= 0) { Biting = true; BiteT = 0; BitDone = false; Vx = 0; world.Sfx("inhale:0"); }
                }
                else Vx *= 1 - 4 * dt;
                Vy += GRAV * dt;
                Land(dt, world);
            }
            else
            {
                // 史萊姆：只在自己動畫的「跳起來」那段時間移動（金幣史萊姆往反方向逃）
                double t = T % anim.Duration;
                if (!stunned && t >= HOP_AIM && t < HOP_UP) HopDir = Kind == "gold" ? -toward : toward;
                bool hopping = !stunned && t >= HOP_UP && t < HOP_DOWN;
                if (hopping) Vx = HopDir * Speed;
                else if (!stunned) Vx *= 1 - 12 * dt;
                else Vx *= 1 - 4 * dt;
                Vy += GRAV * dt;
                Land(dt, world);
                Face = HopDir;
            }
        }

        /// 地上的怪移動＋落地＋撞牆（撞牆就彈回來）
        void Land(double dt, IWorld world)
        {
            var map = world.Map;
            double prevY = Yp, want = Xp + Vx * dt, nx = map.MoveX(Xp, want, Yp, 18, 9);
            if (nx != want) { Vx = -Vx * 0.5; if (Kind == "gold") HopDir = -HopDir; }
            Xp = Math.Max(9, Math.Min(map.W - 9, nx));
            Yp += Vy * dt;
            double? g = Vy >= 0 ? map.GroundAt(Xp, prevY, Yp) : null;
            if (g != null)
            {
                if (FlungUp && Vy > 140) { FlungUp = false; Yp = g.Value; Vy = -Vy * 0.32; Vx *= 0.6; SqT = SQ_T * 0.7; world.Dust(Xp, g.Value, 4); return; }
                FlungUp = false; Yp = g.Value; Vy = 0;
            }
            if (Yp > map.H + 40) { Yp = map.FloorAt(Xp, 0); Vy = 0; }
        }

        /// area：打到的範圍（hitArea、hitOnce 才有；王用來判斷有沒有打到弱點）
        public virtual void Hit(Roll roll, double dir, HitOpts o, IWorld world, Box? area = null)
        {
            double dmg = roll.Dmg * (MarkT > 0 ? 1.1 : 1); bool crit = roll.Crit;   // 尖刺星「破綻」：被標記的多受 10% 傷害
            if (crit && roll.Mark) MarkT = 3;
            // 星核「沉重」：被打飛的這隻，0.4 秒內撞到別的敵人時對方也受傷
            if (o.Fling) { FlungT = 0.4; FlungDmg = dmg * 0.5; FlungHit = new HashSet<Enemy> { this }; }
            bool rolling = Hog == "roll";   // 刺蝟滾的時候：刺擋掉一半傷害、打不停、不會被擊飛
            bool charging = Hog == "charge" || (Kind == "boar" && Hog == "paw" && HogT > 0.4) || Kind == "vine" || (Kind == "pecker" && Hog == "daze");   // 野豬衝、鬼火衝、啄木鳥俯衝和卡住、食人藤（長在地上）：打不停、不會被擊飛   // 野豬衝的時候（刨地後半也是）：打不停、不會被擊飛，傷害照算
            double d = Math.Max(1, Pf.Round(dmg * (0.9 + Rnd.Next() * 0.2) * (rolling ? 0.5 : Hog == "daze" ? 1.3 : 1)));
            Hp -= d;
            FlashT = 0.07;
            SqT = SQ_T;
            if (!rolling && !charging)
            {
                Stun = Kind == "gold" ? 0.1 : 0.3;
                Vx = dir * o.Push * (K.Fly ? 55 : 42);
                if (o.Launch || crit) { Vy = K.Fly ? -120 : -230; FlungUp = !K.Fly; }
            }
            var b = Box(); double cy = Pf.Round((b.y0 + b.y1) / 2);
            bool heavy = o.Launch || crit || o.Push >= 3;
            world.Combat.Hit(Xp - dir * 3, cy, dir, heavy);
            world.Sfx(crit ? "crit" : heavy ? "hitH" : "hitL");
            SceneLight.AddFlash(Xp, cy, heavy ? 36 : 18, heavy ? 2.2 : 1.1, heavy ? 0.14 : 0.08);
            world.Combat.Damage(this, Xp, b.y0 - 3, d, crit, heavy);
            if (Hp <= 0) Die(world);
            else if (o.Elem != null) (world as Game)?.Status.Apply(this, o.Elem);
        }

        /// 狀態、反應造成的傷害：不會硬直、不會擊退，只跳數字（small＝持續傷害）
        public virtual void Tick(double dmg, IWorld w, bool small = false)
        {
            if (Dead_) return;
            double d = Math.Max(1, Pf.Round(dmg));
            Hp -= d;
            if (!small) FlashT = 0.05;
            var b = Box();
            w.Combat.Damage(this, Xp, b.y0 - 3, d, false, !small);
            if (Hp <= 0 && world != null) Die(world);
        }

        void Die(IWorld world)
        {
            Dead_ = true;
            world.Sfx("kill");
            var b = Box();
            double now = world.SimMs;
            recentPoofs.RemoveAll(q => !(now - q.t < 350));
            int near = 0; foreach (var q in recentPoofs) if (Math.Abs(q.x - Xp) < 70 && Math.Abs(q.y - Yp) < 60) near++;
            bool crowded = near >= 2;
            recentPoofs.Add((Xp, Yp, now));
            // 一次打死一群：後面的改成往上噴的小火花（不然煙疊成一大片）
            if (crowded && world is Game g) g.SpawnLive("hit-spark", Pf.Round(Xp), Pf.Round((b.y0 + b.y1) / 2), new FxOptions { Palette = POOF_SPARK.TryGetValue(Kind, out var ps) ? ps : POOF_SPARK["slime"], Angle = -Math.PI / 2, Light = 0.35 }, 1.2);
            else world.Fx.Spawn(Baked.Anim(K.Poof), Pf.Round(Xp), Pf.Round(b.y1), speed: 1.5);
            world.DropCoins(Xp, (b.y0 + b.y1) / 2, K.Coin0 + (int)Math.Floor(Rnd.Next() * (K.Coin1 - K.Coin0 + 1)));
            world.OnKill(this);
        }

        public virtual void Draw(Frame frame, FxSystem fx, double simMs)
        {
            DrawEnemy(frame, fx, simMs);
        }
        void DrawEnemy(Frame frame, FxSystem fx, double simMs)
        {
            var snap = Status.TakeSnap(frame, this);   // 有元素狀態：先記下這塊畫面，畫完比對出身體的形狀
            double sx = 1, sy = 1, jx = 0;
            if (SqT > 0)
            {
                double p = 1 - SqT / SQ_T;
                if (p < 0.4) { sx = 1.18; sy = 0.85; }
                else { double q = (p - 0.4) / 0.6, w = Pf.Sin(q * Math.PI) * (1 - q); sx = 1 - 0.14 * w; sy = 1 + 0.16 * w; }
            }
            if (fx.Freeze > 0 && FlashT > 0) jx = (long)Math.Floor(simMs / 34) % 2 != 0 ? 1 : -1;   // 停頓中原地抖
            if (Kind == "pecker")
            {
                // 啄木鳥：飛（身體在畫的原點上方約 28 格）、俯衝、卡在地上（原點＝地面）
                bool wf = FlashT > 0; string st = Hog ?? "fly"; Anim an; double oy;
                if (st == "dive") { an = Baked.Anim(wf ? K.WhiteCurl : K.Curl); oy = 30; }
                else if (st == "daze") { an = Baked.Anim(wf ? K.WhiteRoll : K.Roll); oy = 0; }
                else { an = wf ? white : anim; oy = 28; }
                Blit.DrawScaled(frame, an, (st == "fly" || st == "rise" ? T : HogT) % an.Duration, Xp + jx, Yp + oy, Face < 0, sx, sy);
            }
            else if (Kind == "wisp")
            {
                // 鬼火：還沒醒＝躲在霧裡看不到；現身（網點淡入、只播一次）、衝（火往後吹）、其他＝飄
                if (!Awake) { Status.DrawOn(frame, this, snap); return; }
                bool wf = FlashT > 0; string st = Hog ?? "appear"; Anim an; double tt;
                if (st == "appear") { an = Baked.Anim(wf ? K.WhiteCurl : K.Curl); tt = Math.Min(HogT, an.Duration - 0.01); }
                else if (st == "charge") { an = Baked.Anim(wf ? K.WhiteRoll : K.Roll); tt = HogT % an.Duration; }
                else { an = wf ? white : anim; tt = T % an.Duration; }
                Blit.DrawScaled(frame, an, tt, Xp + jx, Yp + 8, Face < 0, sx, sy);
            }
            else if (Kind == "boar" && Hog != null && Hog != "walk")
            {
                // 野豬：刨地（循環）、衝撞（循環）、煞車（衝撞那格放慢）、暈（走路第一格左右晃）
                bool wf = FlashT > 0; string st = Hog; Anim an; double tt;
                if (st == "paw") { an = Baked.Anim(wf ? K.WhiteCurl : K.Curl); tt = HogT; }
                else if (st == "charge") { an = Baked.Anim(wf ? K.WhiteRoll : K.Roll); tt = HogT * 1.4; }
                else if (st == "skid") { an = Baked.Anim(wf ? K.WhiteRoll : K.Roll); tt = HogT * 0.4; }
                else { an = wf ? white : anim; tt = 0; }
                Blit.DrawScaled(frame, an, tt % an.Duration, Xp + jx + (st == "daze" ? Pf.Round(Pf.Sin(Clock * 16)) : 0), Yp, Face < 0, sx, sy);
            }
            else if (Kind == "hog" && Hog != null && Hog != "walk")
            {
                // 刺蝟：縮球（往前播）、滾、展開（倒著播縮球）、頭暈（停在剛展開的那格，左右晃）
                bool wf = FlashT > 0; string st = Hog; Anim an; double tt;
                if (st == "curl") { an = Baked.Anim(wf ? K.WhiteCurl : K.Curl); tt = HogT; }
                else if (st == "roll") { an = Baked.Anim(wf ? K.WhiteRoll : K.Roll); tt = HogT; }
                else if (st == "uncurl") { an = Baked.Anim(wf ? K.WhiteCurl : K.Curl); tt = Math.Max(0, HOG_CURL - HogT * (HOG_CURL / HOG_UNCURL)); }
                else { an = wf ? white : anim; tt = 0; }
                Blit.DrawScaled(frame, an, Math.Min(tt, an.Duration - 0.01), Xp + jx + (st == "daze" ? Pf.Round(Pf.Sin(Clock * 18)) : 0), Yp, Face < 0, sx, sy);
            }
            else if (Biting) Blit.DrawScaled(frame, Baked.Anim(FlashT > 0 ? K.WhiteBite : K.Bite), BiteT, Xp + jx, Yp, Face < 0, sx, sy);
            else Blit.DrawScaled(frame, FlashT > 0 ? white : anim, T, Xp + jx, Yp, Face < 0, sx, sy);
            Status.DrawOn(frame, this, snap);
            if (AlertT >= 0 && AlertT < CombatFx.ALERT_T && !Dead_) CombatFx.DrawAlert(frame, Xp, Box().y0 - 3, AlertT, Elite);
        }
    }
}
