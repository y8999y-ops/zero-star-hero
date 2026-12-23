// 五區背景圖（assets/battle-hd/<區域>/ 的 back、mid、ground）從哪裡拿、一格幾像素。所有畫面都從這裡拿，換新圖只要改 PIXEL。
//   PIXEL 裡的區域＝逐格重畫的像素（2026-12-22 使用者：五區背景也要重畫，一區一區換）：
//     back 480×216、mid 左右可以一直接下去、ground 84 格高（從 y＝132 畫到畫面底），1 像素＝舞台 1 格，放大不平滑
//   其他區域＝AI 原圖（art/2-草稿/hd/make_hd.py）：back.jpg 1152×648，mid、ground 是舞台的 3 倍大
const PIXEL = new Set(["garden", "library", "clock", "greenhouse", "vault"]);

export const isPixelArea = (area) => PIXEL.has(area);
/** 一格是幾個圖上的像素 */
export const areaScale = (area) => (PIXEL.has(area) ? 1 : 3);
/** 圖的路徑（從 assets/ 算起）；layer＝"back"｜"mid"｜"ground" */
export const areaPath = (area, layer) => `battle-hd/${area}/${layer}.${layer === "back" && !PIXEL.has(area) ? "jpg" : "png"}`;
/** 圖的完整網址 */
export const areaUrl = (area, layer) => new URL(`../../assets/${areaPath(area, layer)}`, import.meta.url).href;
/** 當底圖用的樣式（結算、地圖卡片、圖書館、任務室……的 .mbg、.mart） */
export const backStyle = (area) => ({ backgroundImage: `url(${areaUrl(area, "back")})`, imageRendering: PIXEL.has(area) ? "pixelated" : "" });
/** 給劇情 D.bg 的 pixel：像素圖的寬高比，AI 原圖給 0 */
export const backRatio = (area) => (PIXEL.has(area) ? 480 / 216 : 0);
