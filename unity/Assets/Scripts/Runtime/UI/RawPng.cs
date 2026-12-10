// 要在程式裡逐格讀的 PNG（大招環、轉場門的零件）：存成 Resources/UIRaw/名稱.bytes，執行時自己解碼。
// 直接放 PNG 的話，Unity 匯入時會把「可讀取」關掉，GetPixels32 會失敗。
using System.Collections.Generic;
using UnityEngine;

namespace ZeroStar.UI
{
    public static class RawPng
    {
        static readonly Dictionary<string, Texture2D> got = new Dictionary<string, Texture2D>();
        public static Texture2D Load(string name)
        {
            if (got.TryGetValue(name, out var t)) return t;
            var a = Resources.Load<TextAsset>("UIRaw/" + name);
            if (a != null) { t = new Texture2D(2, 2, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point }; if (!t.LoadImage(a.bytes, false)) t = null; }
            return got[name] = t;
        }
    }
}
