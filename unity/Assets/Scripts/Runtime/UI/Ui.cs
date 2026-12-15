// 介面的基礎（階段 4b）：用 UI Toolkit 照網頁版的 HTML/CSS 排（網頁版是 HTML 疊在畫布上，這裡是 UI Toolkit 疊在畫面上）。
//   字型：Noto Sans TC（思源黑體；網頁版在 Windows 用微軟正黑體，長得很像）
//   像素素材：網頁版 ui-art.js 畫的（node game/tools/unity/unity-ui-export.mjs 匯出到 Resources/UI），當 9 宮格背景用（CSS 的 border-image）
//   大小：網頁版的 CSS px＝這裡的 1 單位（電腦上 1 單位＝1 螢幕像素；Windows 放大字型、手機照螢幕密度放大）
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace ZeroStar.UI
{
    public static class Ui
    {
        static Font font;
        public static Font Font => font != null ? font : (font = Resources.Load<Font>("Fonts/NotoSansTC"));
        static readonly Dictionary<string, Texture2D> tex = new Dictionary<string, Texture2D>();
        /// Resources/UI 底下的圖（不含 .png）
        public static Texture2D Tex(string name)
        {
            if (!tex.TryGetValue(name, out var t)) { t = Resources.Load<Texture2D>("UI/" + name); if (t != null) t.filterMode = FilterMode.Point; tex[name] = t; }
            return t;
        }
        /// 2026-12-10：字最小 14 號。預設視窗（1152×648）12 號字只有約 14 個螢幕像素，筆畫多的中文字擠不下、邊緣鋸齒
        public const float MIN_TEXT = 14;
        /// 小圖示縮小顯示用的平滑版本：原圖 36×36，畫面上常常只有 17～29 像素，用最近點縮小會一格一格丟像素（缺線、鋸齒）
        static readonly Dictionary<Texture2D, Texture2D> smooth = new Dictionary<Texture2D, Texture2D>();
        public static Texture2D IconFor(Texture2D t, float cssSize)
        {
            if (t == null || cssSize * Scale() >= t.width - 0.5f) return t;   // 放大或等大：照原本的像素
            if (smooth.TryGetValue(t, out var s) && s != null) return s;
            s = new Texture2D(t.width, t.height, t.format, false) { filterMode = FilterMode.Bilinear, wrapMode = TextureWrapMode.Clamp, name = t.name + "-smooth" };
            Graphics.CopyTexture(t, 0, 0, s, 0, 0);
            return smooth[t] = s;
        }
        public static Color C(string hex, float a = 1) { ColorUtility.TryParseHtmlString(hex, out var c); c.a = a; return c; }

        /// 建一個 UI Toolkit 的畫面（UIDocument），回傳根節點
        public static VisualElement CreateRoot(GameObject host, int sort = 0)
        {
            var ps = ScriptableObject.CreateInstance<PanelSettings>();
            ps.scaleMode = PanelScaleMode.ConstantPixelSize;
            ps.scale = Scale(); panels.Add(ps);
            ps.sortingOrder = sort;
            ps.clearColor = false;
            var doc = host.AddComponent<UIDocument>();
            doc.panelSettings = ps;
            var root = doc.rootVisualElement;
            root.style.position = Position.Absolute; root.style.left = 0; root.style.top = 0; root.style.right = 0; root.style.bottom = 0;
            root.pickingMode = PickingMode.Ignore;
            root.style.unityFontDefinition = FontDefinition.FromFont(Font);
            root.style.color = C("#f2eefc");
            return root;
        }
        /// 網頁版 1 CSS px 在這裡放大幾倍：
        ///   手機照螢幕密度（160 dpi＝1，像 Android 的 dp）；
        ///   電腦跟著視窗大小：960×540 當 1 倍（2026-11-12：原本 1152×648，介面和字整體放大 2 成），整個介面跟遊戲畫面一起等比例放大縮小（4K 全螢幕≈3.3 倍，視窗再小也不低於 0.6 倍）
        public static float Scale()
        {
            if (Application.isMobilePlatform) { float dpi = Screen.dpi > 0 ? Screen.dpi : 160; return Mathf.Max(1, dpi / 160f); }
            if (Screen.width <= 0 || Screen.height <= 0) return 1;
            return Mathf.Clamp(Mathf.Min(Screen.width / 960f, Screen.height / 540f), 0.6f, 6f);
        }
        static readonly List<PanelSettings> panels = new List<PanelSettings>();
        static float lastScale = -1;
        /// 視窗大小變了：所有介面換新的倍數（GameRoot 每格呼叫）
        public static void Refit()
        {
            float s = Scale();
            if (Mathf.Abs(s - lastScale) < 0.001f) { if (Time.unscaledTime >= nextFit) { nextFit = Time.unscaledTime + 0.25f; RefitNines(); } return; }
            lastScale = s;
            foreach (var p in panels) if (p != null) p.scale = s;
            RefitNines();
        }

        // ---- 小工具
        public static VisualElement Box(VisualElement parent = null, string name = null)
        {
            var e = new VisualElement { name = name, pickingMode = PickingMode.Ignore };
            parent?.Add(e);
            return e;
        }
        public static Label Text(VisualElement parent, string text, float size, string color = null, bool bold = false, float shadowY = 0, string shadowCol = "#000000")
        {
            var l = new Label(text) { pickingMode = PickingMode.Ignore };
            l.style.fontSize = Mathf.Max(size, MIN_TEXT);
            if (color != null) l.style.color = C(color);
            l.style.unityFontStyleAndWeight = bold ? FontStyle.Bold : FontStyle.Normal;
            l.style.paddingLeft = l.style.paddingRight = l.style.paddingTop = l.style.paddingBottom = 0;
            l.style.marginLeft = l.style.marginRight = l.style.marginTop = l.style.marginBottom = 0;
            // 2026-12-03：使用者要「字乾淨易讀、不要像素畫感」。原本字底下錯開一份硬陰影，看起來像雙層的像素字。
            //   面板裡、按鈕上的字（陰影 1）直接不要陰影；陰影 2 以上（標題、疊在遊戲畫面上的字）改成淡淡的柔和陰影。
            //   （試過描邊：小字的筆畫比描邊細，會被吃成空心）
            if (shadowY >= 2) l.style.textShadow = SoftShadow(shadowCol);
            parent?.Add(l);
            return l;
        }
        public static TextShadow SoftShadow(string col = "#000000") { var c = C(col); c.a *= 0.85f; return new TextShadow { offset = new Vector2(0, 1), blurRadius = 2, color = c }; }
        /// 疊在遊戲畫面上的字（沒有底框的）：加一圈深色描邊，亮的背景上也看得清楚
        public static Label Outline(Label l, float w = 1.2f, string col = "#140c22") { l.style.unityTextOutlineWidth = w; l.style.unityTextOutlineColor = C(col); return l; }
        public static void Abs(VisualElement e, float? left = null, float? top = null, float? right = null, float? bottom = null)
        {
            e.style.position = Position.Absolute;
            if (left != null) e.style.left = left.Value;
            if (top != null) e.style.top = top.Value;
            if (right != null) e.style.right = right.Value;
            if (bottom != null) e.style.bottom = bottom.Value;
        }
        public static void Size(VisualElement e, float w, float h) { e.style.width = w; e.style.height = h; }
        /// CSS 的 border-image：texName 的圖切 slice 格（圖上的像素），畫成 border 寬（CSS px），中間也填（fill）
        // 2026-12-03：按鈕改成乾淨的扁平造型（使用者選的 B：實心色塊、圓角、底下一條深色厚邊像按鍵，按下去壓平）。
        //   原本的像素按鈕圖（b-go／b-plain／b-bad 的 n／h／d／x、sbtn）都走這裡，呼叫的地方不用改
        static readonly Dictionary<string, (string bg, string hover, string down, string edge)> FLAT = new Dictionary<string, (string, string, string, string)>
        {
            ["b-go"] = ("#f5c23a", "#ffd25a", "#e8b02a", "#b87a10"),
            ["b-plain"] = ("#6e5f96", "#7e6fa8", "#625488", "#463a6a"),
            ["b-bad"] = ("#e0483e", "#ee5a50", "#cc3c32", "#98241c"),
            ["sbtn"] = ("#6e5f96", "#7e6fa8", "#625488", "#463a6a"),
        };
        static bool FlatButton(VisualElement e, string texName, float border)
        {
            string kind = texName, st = "n";
            int dash = texName.LastIndexOf('-');
            if (texName.StartsWith("b-") && dash > 1) { kind = texName.Substring(0, dash); st = texName.Substring(dash + 1); }
            if (!FLAT.TryGetValue(kind, out var f)) return false;
            bool off = st == "x", down = st == "d";
            string bg = off ? "#3a3450" : st == "h" ? f.hover : down ? f.down : f.bg, edge = off ? "#29233c" : f.edge;
            e.style.backgroundImage = StyleKeyword.None;
            e.style.backgroundColor = C(bg);
            Round(e, 5);
            e.style.borderTopWidth = e.style.borderLeftWidth = e.style.borderRightWidth = 0;
            float bw = down ? 1 : 3;
            e.style.borderBottomWidth = bw; e.style.borderBottomColor = C(edge);
            e.style.paddingLeft = e.style.paddingRight = border;
            e.style.paddingTop = down ? border + 1 : border - 1; e.style.paddingBottom = down ? border - 1 : border - 2;   // 按下去：字往下 2 格、底邊變薄
            return true;
        }
        /// 7f 血條框：高度剛好是圖的 2 倍、只左右拉長（兩端寶石 cap 格不拉）；padX、padY＝裡面條的留白
        public static void BarFrame(VisualElement e, string texName, int cap, float padX, float padY)
        {
            Nine(e, texName, cap, cap * 2);
            e.style.unitySliceTop = e.style.unitySliceBottom = 0;
            e.style.paddingLeft = e.style.paddingRight = padX; e.style.paddingTop = e.style.paddingBottom = padY;
        }
        /// 血條兩端的紅寶石（bar-gem3／bar-gem4，2 倍像素）：疊在條的最上層，要在填色加完之後才呼叫（2026-12-15 使用者「框沒填滿」）
        public static void BarGems(VisualElement bar, int gr, float top)
        {
            float s = (2 * gr + 1) * 2;
            foreach (bool right in new[] { false, true })
            {
                var g = new VisualElement { pickingMode = PickingMode.Ignore }; bar.Add(g);
                g.style.position = Position.Absolute; g.style.top = top; g.style.width = s; g.style.height = s;
                if (right) g.style.right = 0; else g.style.left = 0;
                Img(g, "bar-gem" + gr);
            }
        }
        public static void Nine(VisualElement e, string texName, int slice, float border)
        {
            if (FlatButton(e, texName, border)) return;
            e.style.backgroundImage = Tex(texName);
            e.style.unitySliceLeft = e.style.unitySliceRight = e.style.unitySliceTop = e.style.unitySliceBottom = slice;
            e.style.paddingLeft = e.style.paddingRight = e.style.paddingTop = e.style.paddingBottom = border;
            SliceFit(e, slice, border);
            if (!nineInfo.TryGetValue(e, out var ni)) { nineInfo.Add(e, ni = new NineInfo()); nines.Add(new System.WeakReference<VisualElement>(e)); }
            ni.slice = slice; ni.border = border;
        }
        // 2026-12-03：框的像素要整數倍。介面縮放常常不是整數（1152 寬＝1.2 倍），框的一格像素會變成有的 1 格、有的 2 格，
        //   邊線斷斷續續、角歪掉。改成：框畫出來每格剛好 k 個螢幕像素（k 取最接近的整數），排版用的留白不變。
        class NineInfo { public int slice; public float border; }
        static readonly System.Runtime.CompilerServices.ConditionalWeakTable<VisualElement, NineInfo> nineInfo = new System.Runtime.CompilerServices.ConditionalWeakTable<VisualElement, NineInfo>();
        static readonly List<System.WeakReference<VisualElement>> nines = new List<System.WeakReference<VisualElement>>();
        //   外層自己又放大（HUD 1.2 倍、背包照視窗縮放）也要一起算，所以每 0.25 秒重新對一次（開啟動畫結束後就對齊了）
        static void SliceFit(VisualElement e, int slice, float border)
        {
            float s = lastScale > 0 ? lastScale : Scale();
            for (var p = e.hierarchy.parent; p != null; p = p.hierarchy.parent) { float k0 = p.resolvedStyle.scale.value.x; if (k0 > 0.01f) s *= k0; }
            float v = s * border / slice;   // 現在框的一格＝幾個螢幕像素
            // 每格 k 個螢幕像素（k 取整數）；視窗很小（不到 0.75）照原本的
            float want = v < 0.75f ? border / slice : Mathf.Max(1, Mathf.FloorToInt(v + 0.3f)) / s;
            var cur = e.style.unitySliceScale;
            if (cur.keyword != StyleKeyword.Undefined || Mathf.Abs(cur.value - want) > 0.0005f) e.style.unitySliceScale = want;
        }
        static float nextFit;
        static void RefitNines()
        {
            for (int i = nines.Count - 1; i >= 0; i--)
            {
                if (!nines[i].TryGetTarget(out var e) || !nineInfo.TryGetValue(e, out var n)) { nines.RemoveAt(i); continue; }
                SliceFit(e, n.slice, n.border);
            }
        }
        /// 整張圖鋪滿（CSS 的 background: url() center / 100%）
        public static void Img(VisualElement e, string texName)
        {
            e.style.backgroundImage = Tex(texName);
            e.style.backgroundSize = new BackgroundSize(BackgroundSizeType.Contain);
        }
        public static void Img(VisualElement e, Texture2D t)
        {
            e.style.backgroundImage = t;
            e.style.backgroundSize = new BackgroundSize(BackgroundSizeType.Contain);
        }
        /// 程式產生的小圖（漸層、暗角這些 CSS 背景）：f(x, y) 給顏色，y＝0 是上面；平滑放大
        ///   一樣的圖只做一張（介面每次打開都會叫，不重複做才不會越用越吃記憶體）
        public static Texture2D Gen(int w, int h, System.Func<int, int, Color> f)
        {
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) px[(h - 1 - y) * w + x] = f(x, y);
            ulong k = 14695981039346656037UL ^ (ulong)w * 31 ^ (ulong)h << 20;
            foreach (var c in px) { k = (k ^ c.r) * 1099511628211UL; k = (k ^ c.g) * 1099511628211UL; k = (k ^ c.b) * 1099511628211UL; k = (k ^ c.a) * 1099511628211UL; }
            if (genCache.TryGetValue((w, h, k), out var old) && old != null) return old;
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear, wrapMode = TextureWrapMode.Clamp };
            t.SetPixels32(px); t.Apply(false);
            return genCache[(w, h, k)] = t;
        }
        static readonly Dictionary<(int, int, ulong), Texture2D> genCache = new Dictionary<(int, int, ulong), Texture2D>();
        /// 背景圖拉滿整個元素（CSS 的 background-size: 100% 100%）
        public static void Stretch(VisualElement e, Texture2D t)
        {
            e.style.backgroundImage = t;
            e.style.backgroundSize = new BackgroundSize(Length.Percent(100), Length.Percent(100));
        }
        public static void Round(VisualElement e, float r) { e.style.borderTopLeftRadius = e.style.borderTopRightRadius = e.style.borderBottomLeftRadius = e.style.borderBottomRightRadius = r; }
        public static void Border(VisualElement e, float w, Color c)
        {
            e.style.borderLeftWidth = e.style.borderRightWidth = e.style.borderTopWidth = e.style.borderBottomWidth = w;
            e.style.borderLeftColor = e.style.borderRightColor = e.style.borderTopColor = e.style.borderBottomColor = c;
        }
        /// 置中對齊在 (left%, top%) 那一點（CSS 的 left: 50%; transform: translate(-50%, -50%)）
        public static void Center(VisualElement e, float leftPct, float topPct, float tx = -50, float ty = -50)
        {
            e.style.position = Position.Absolute;
            e.style.left = Length.Percent(leftPct); e.style.top = Length.Percent(topPct);
            e.style.translate = new Translate(Length.Percent(tx), Length.Percent(ty));
        }

        // ---- CSS 動畫的時間曲線
        /// cubic-bezier(x1, y1, x2, y2)
        public static float Bezier(float t, float x1, float y1, float x2, float y2)
        {
            if (t <= 0) return 0; if (t >= 1) return 1;
            float u = t;
            for (int i = 0; i < 8; i++)
            {
                float x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t;
                float dx = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
                if (Mathf.Abs(x) < 1e-5f || dx == 0) break;
                u = Mathf.Clamp01(u - x / dx);
            }
            return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
        }
        public static float Ease(float t) => Bezier(t, 0.25f, 0.1f, 0.25f, 1);
        public static float EaseOut(float t) => Bezier(t, 0, 0, 0.58f, 1);
        public static float EaseIn(float t) => Bezier(t, 0.42f, 0, 1, 1);
        public static float EaseInOut(float t) => Bezier(t, 0.42f, 0, 0.58f, 1);
        public static System.Func<float, float> Steps(int n) => t => Mathf.Floor(Mathf.Clamp01(t) * n) / n;
        /// CSS 的 @keyframes：at＝每個關鍵格的位置（0～1）、v＝那時的值；每一段各自套 ease（CSS 的 timing function 是一段一段算的）
        public static float Keys(float p, float[] at, float[] v, System.Func<float, float> ease = null)
        {
            if (p <= at[0]) return v[0];
            for (int i = 1; i < at.Length; i++)
                if (p <= at[i]) { float f = (p - at[i - 1]) / (at[i] - at[i - 1]); return Mathf.LerpUnclamped(v[i - 1], v[i], ease != null ? ease(f) : f); }
            return v[v.Length - 1];
        }

        /// 水平分層的漸層（CSS 的 linear-gradient(a 0 1px, b 1px 4px, c 4px)）：每層一條實色
        public static VisualElement Bands(VisualElement parent, params (string col, float h)[] bands)
        {
            var e = Box(parent); e.style.flexDirection = FlexDirection.Column; e.style.overflow = Overflow.Hidden;
            for (int i = 0; i < bands.Length; i++)
            {
                var b = Box(e); b.style.backgroundColor = C(bands[i].col);
                if (bands[i].h > 0) { b.style.height = bands[i].h; b.style.flexShrink = 0; } else b.style.flexGrow = 1;
            }
            return e;
        }
    }
}
