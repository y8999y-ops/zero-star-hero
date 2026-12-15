// 第 2 章的敵人子彈（2026-12-15 第 3 批）：狂化松鼠丟的松果。
//   拋物線飛過去（飛行時間照距離 0.5～1.1 秒），打到主角扣血；落地彈一下就滾掉消失；被主角的攻擊打到會被打飛（彈開）。
using System;
using System.Collections.Generic;
using PixelFX;

namespace ZeroStar
{
    public partial class Game
    {
        class Acorn { public double X, Y, Vx, Vy, T, Dmg; public int Bounce; public bool Dead; }
        readonly List<Acorn> acorns = new List<Acorn>();
        public int AcornCount => acorns.Count;   // 測試用
        const double ACORN_G = 520;

        /// 從 (x, y) 丟一顆松果，瞄準 (tx, ty)
        public void ThrowAcorn(double x, double y, double tx, double ty, double dmg)
        {
            double dx = tx - x, T = Math.Max(0.5, Math.Min(1.1, Math.Abs(dx) / 150));
            double vx = dx / T, vy = (ty - y - 0.5 * ACORN_G * T * T) / T;
            acorns.Add(new Acorn { X = x, Y = y, Vx = vx, Vy = vy, Dmg = dmg });
            Sfx("dash");
        }

        void UpdateAcorns(double dt)
        {
            foreach (var a in acorns)
            {
                a.T += dt; a.Vy += ACORN_G * dt;
                a.X += a.Vx * dt; a.Y += a.Vy * dt;
                if (a.Bounce == 0 && Math.Abs(a.X - Player.X) < 9 && a.Y > Player.Y - 24 && a.Y < Player.Y + 2 && Player.Hurt(a.Dmg, a.X, this)) { a.Dead = true; Combat.Hit(a.X, a.Y, a.Vx >= 0 ? 1 : -1, false); continue; }
                double fy = Map.FloorAt(a.X, a.Y - 6);
                if (a.Vy > 0 && a.Y >= fy) { a.Y = fy; a.Vy = -a.Vy * 0.35; a.Vx *= 0.5; a.Bounce++; if (a.Bounce > 1) a.Dead = true; }
                if (Map.SolidAt(a.X, a.Y - 3)) a.Dead = true;
                if (a.T > 3) a.Dead = true;
            }
            acorns.RemoveAll(a => a.Dead);
        }

        /// 主角的攻擊打到松果：彈開（不會再傷人）
        void HitAcorns(Box box)
        {
            foreach (var a in acorns)
                if (a.Bounce == 0 && box.Overlaps(new Box(a.X - 4, a.X + 4, a.Y - 4, a.Y + 4))) { a.Bounce = 1; a.Vx = (a.X >= Player.X ? 1 : -1) * 160; a.Vy = -160; Combat.Hit(a.X, a.Y, a.Vx > 0 ? 1 : -1, false); }
        }

        void DrawAcorns(Frame frame)
        {
            if (acorns.Count == 0) return;
            var an = Baked.Anim("acorn");
            foreach (var a in acorns) Blit.DrawScaled(frame, an, a.T % an.Duration, a.X, a.Y + 6, a.Vx < 0, 1, 1);
        }
    }
}
