// 五座學院室內的動態：哪一座用哪個檔案、有哪幾張圖
import fire from "./fire.js";
import water from "./water.js";
import ice from "./ice.js";
import forest from "./forest.js";
import thunder from "./thunder.js";
import { PAL } from "./pal.js";

// 底圖沒有、只有會動的東西才用的色：極光、小金魚、蝴蝶
const back = { ice: { u: "#7df0c4", v: "#c08df8" } }, front = { water: { 4: "#c4532a", 5: "#f4803a", 6: "#ffb05c" }, forest: { 4: "#2c6fb8", 5: "#4fb0ec", 6: "#b4e6ff" } };
export const ROOMS = Object.fromEntries(Object.entries({ fire, water, ice, forest, thunder }).map(([k, f]) => [k, { ...f, pal: { back: { ...PAL[k].back, ...back[k] }, front: { ...PAL[k].front, ...front[k] } }, art: ["back", "mask", "ground", "prop", ...(k === "water" ? ["sky", "leaf"] : k === "forest" ? ["leaf"] : [])] }]));
