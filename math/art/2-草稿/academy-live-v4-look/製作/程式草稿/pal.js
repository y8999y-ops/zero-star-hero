// 五座學院室內的色盤（畫底圖的腳本產生的：back＝室內，退了一點顏色；front＝地面和教具）。一個字母一個色，跟腳本一樣
export const PAL = {
  fire: {
    back: { s: "#5e343d", a: "#7e4048", b: "#994d50", c: "#b25b57", d: "#c87160", e: "#dd8d6e", S: "#703b46", k: "#a45e59", m: "#c27767", n: "#db9479", o: "#eeb18f", p: "#fbd1ac", A: "#7f4b56", B: "#915761", C: "#a36467", D: "#b57570", E: "#c88a7a", R: "#d05337", r: "#ee753b", g: "#fca449", y: "#fcd06d", W: "#fceab9", j: "#8d5938", q: "#bf8240", "1": "#4994d6", "2": "#8cc3ec", "3": "#3c669f", "4": "#dbe7f0", "5": "#6eb055", "6": "#aed670", "7": "#497d4c", "8": "#e5edb3" },
    front: { s: "#47202f", a: "#6c2d3b", b: "#8b3c45", c: "#a84d4d", d: "#c26657", e: "#db8768", S: "#5c2839", k: "#98504f", m: "#bb6d5f", n: "#d88f74", o: "#eeb18e", p: "#fdd6b0", A: "#6d3a4c", B: "#824858", C: "#97575f", D: "#ac6b6a", E: "#c28376", R: "#cc4327", r: "#ee6b2c", g: "#ffa23c", y: "#ffd566", W: "#fff3bf", j: "#7d4b29", q: "#b87a32", "1": "#2f8fe0", "2": "#7cc6fa", "3": "#1f5aa0", "4": "#d8f0ff", "5": "#59b04a", "6": "#a4dc6a", "7": "#2f7440", "8": "#e4f7b8" },
  },
  water: {
    back: { s: "#9b98c4", d: "#bab7d9", m: "#d0cee6", w: "#e7e4f0", l: "#f3f1f4", h: "#fbfbf8", j: "#ae814b", q: "#d5a357", g: "#f1c76e", y: "#fbe7a4", b: "#4094ae", B: "#4fb7cb", D: "#6ed5dc", i: "#a5ebe9", W: "#e0f6fa", k: "#6ea9c4", r: "#88bfd7", p: "#a8d6e9", P: "#e0f6fa", z: "#478b6d", f: "#6db770", L: "#9ed57c", u: "#d0eca1", n: "#4676ad", c: "#91ccf5", v: "#cb8fa8", R: "#f3bed1" },
    front: { s: "#8f8abb", d: "#b3add4", m: "#cdc8e3", w: "#e7e2ee", l: "#f6f1f3", h: "#fffdf8", j: "#a56f2e", q: "#d3963c", g: "#f3c057", y: "#ffe596", b: "#2585a2", B: "#37adc3", D: "#5bd0d7", i: "#9beae6", W: "#dff7fa", k: "#5b9dbb", r: "#79b7d1", p: "#9ed2e6", P: "#dff7fa", z: "#2e7a56", f: "#5aae5a", L: "#93d068", u: "#cdeb92", n: "#2c62a0", c: "#84c6f4", v: "#c77f9b", R: "#f6b6ca" },
  },
  ice: {
    back: { s: "#8b8ecd", d: "#aeafe4", m: "#c8c9f3", w: "#ddddfa", l: "#eeedfd", h: "#fbfcff", S: "#888ed1", A: "#a0a5e1", B: "#b2b6ec", C: "#c2c5f4", D: "#d1d3f9", k: "#6c9cd8", r: "#90bdf0", p: "#b3d8f9", P: "#d5edfd", W: "#f3fbff", j: "#b78f60", q: "#dcb070", g: "#f3d18f", y: "#fdedc1", n: "#6674c1", N: "#5561a8" },
    front: { s: "#7d80c6", d: "#a5a6e0", m: "#c3c3f1", w: "#dbdaf9", l: "#eeedfd", h: "#fdfdff", S: "#7a80cb", A: "#959bdd", B: "#aaaee9", C: "#bcbff2", D: "#cdcff8", k: "#5a90d3", r: "#83b6ee", p: "#abd5f8", P: "#d2edfd", W: "#f4fcff", j: "#b0824a", q: "#d9a75c", g: "#f4cd80", y: "#ffecb8", n: "#5463b8", N: "#404d9c" },
  },
  forest: {
    back: { s: "#483424", a: "#614832", b: "#795132", c: "#946139", d: "#ae7341", e: "#c6854b", f: "#dc9b51", t: "#efb266", T: "#fbd08b", z: "#3d5637", h: "#5b7d3e", l: "#88a140", L: "#b0c046", u: "#d2dd5e", i: "#aace9f", I: "#cce2b4", w: "#fbe4b6", W: "#fff6dd", y: "#ffd564", g: "#f7a62c", j: "#cc7c28", G: "#618442", H: "#8ea957", m: "#9b806f", M: "#776057" },
    front: { s: "#3b2719", a: "#563c28", b: "#6f4628", c: "#8c5730", d: "#a86a39", e: "#c27e43", f: "#da964a", t: "#eeae60", T: "#fbcf88", z: "#2f4b2e", h: "#4f7535", l: "#7f9c38", L: "#aabd3e", u: "#cfdd58", i: "#a4cc9e", I: "#c9e2b4", w: "#fbe4b6", W: "#fff7e0", y: "#ffd45e", g: "#f7a122", j: "#c9741e", G: "#557d3a", H: "#86a550", m: "#94796a", M: "#6d5650" },
  },
  thunder: {
    back: { a: "#303070", b: "#383981", c: "#434395", d: "#504caa", s: "#393374", k: "#544a9d", m: "#6658b6", n: "#7a6acc", o: "#9381de", p: "#b0a0ee", q: "#cfc3fa", u: "#5c49ab", v: "#7856c0", w: "#9569d3", x: "#b688e5", A: "#6a4051", B: "#955a5a", C: "#bf7b66", D: "#dda17e", E: "#f2c9a4", y: "#f9df8a", g: "#f0bb5a", W: "#f9f4e3", "1": "#87ddfe", "2": "#d7f2fe" },
    front: { a: "#181a5c", b: "#22246f", c: "#2e2f86", d: "#3d3a9e", s: "#231d60", k: "#42388f", m: "#5648ac", n: "#6d5cc6", o: "#8a77da", p: "#ab9aec", q: "#cfc3fa", u: "#4b36a0", v: "#6b45b8", w: "#8d5bcd", x: "#b27fe2", A: "#5b2c38", B: "#8c4a42", C: "#bd7050", D: "#df9c6c", E: "#f7ca98", y: "#ffe37a", g: "#f5b942", W: "#fffbe0", "1": "#7ce0ff", "2": "#d8f8ff" },
  },
};
