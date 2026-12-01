// 色數上限（2026-12-01，素材檢查：山谷地形、平台每個主題 17～26 色，超過地面／平台的 16 色）。
// 把畫過的顏色（含次數）每次併掉 OKLab 最接近的一對（用得少的併進用得多的），直到 <= k 色；回傳 hex → hex 的對照。
// 跟 pixel-redraw 的 building.cap 同一套規則；不新增顏色、不混色。
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function oklab(hex) {
  const r = lin(parseInt(hex.slice(1, 3), 16)), g = lin(parseInt(hex.slice(3, 5), 16)), b = lin(parseInt(hex.slice(5, 7), 16));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function capColours(counts, k = 16) {
  const keys = [...counts.keys()].map((h) => h.toLowerCase()), cnt = new Map(), map = new Map();
  for (const [h, n] of counts) cnt.set(h.toLowerCase(), (cnt.get(h.toLowerCase()) ?? 0) + n);
  const live = [...new Set(keys)], L = new Map(live.map((h) => [h, oklab(h)]));
  let total = 0; for (const n of cnt.values()) total += n;
  while (live.length > k) {
    let best = null;
    for (const a of live) for (const b of live) {
      if (a === b) continue;
      const [p, q] = [L.get(a), L.get(b)], d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * (1 + cnt.get(a) / total);
      if (!best || d < best[0]) best = [d, a, b];
    }
    const [, a, b] = best; live.splice(live.indexOf(a), 1); cnt.set(b, cnt.get(b) + cnt.get(a));
    map.set(a, b); for (const [x, y] of map) if (y === a) map.set(x, b);
  }
  return (hex) => { const h = hex.toLowerCase(); return map.get(h) ?? h; };
}
