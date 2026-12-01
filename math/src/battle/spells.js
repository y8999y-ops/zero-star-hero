// 五個屬性 × 四級魔法（企劃書 5、7.3），全部用 pixelfx 現成特效組合。
// 每一招是幾個「片段」：at＝出現在哪裡（caster 施法者腳下、target 怪物腳下、proj 從施法者飛向怪物），
// delay＝第幾秒出現，speed＝播放速度倍率，dur＝最多播幾秒（loop 特效到時間就淡出），opts＝pixelfx 選項。
// drop＝飛行路線往下移幾格（球心離腳下比較高的特效用）。hit＝第幾秒打中（怪物散開、數字跳出）。

import * as fireball from "../../../pixelfx/src/fx/fire/fireball.js";
import * as flamePillar from "../../../pixelfx/src/fx/fire/flame-pillar.js";
import * as fireTornado from "../../../pixelfx/src/fx/fire/fire-tornado.js";
import * as meteor from "../../../pixelfx/src/fx/fire/meteor.js";
import * as waterJet from "../../../pixelfx/src/fx/water/water-jet.js";
import * as geyser from "../../../pixelfx/src/fx/water/geyser.js";
import * as whirlpool from "../../../pixelfx/src/fx/water/whirlpool.js";
import * as waveCrash from "../../../pixelfx/src/fx/water/wave-crash.js";
import * as iceLance from "../../../pixelfx/src/fx/ice/ice-lance.js";
import * as iceSpikes from "../../../pixelfx/src/fx/ice/ice-spikes.js";
import * as frostNova from "../../../pixelfx/src/fx/ice/frost-nova.js";
import * as blizzard from "../../../pixelfx/src/fx/ice/blizzard-vortex.js";
import * as icicleFall from "../../../pixelfx/src/fx/ice/icicle-fall.js";
import * as vineWhip from "../../../pixelfx/src/fx/nature/vine-whip.js";
import * as thorns from "../../../pixelfx/src/fx/nature/thorns.js";
import * as leafStorm from "../../../pixelfx/src/fx/nature/leaf-storm.js";
import * as ballLightning from "../../../pixelfx/src/fx/lightning/ball-lightning.js";
import * as chainLightning from "../../../pixelfx/src/fx/lightning/chain-lightning.js";
import * as strike from "../../../pixelfx/src/fx/lightning/lightning-strike.js";
import * as castCircle from "../../../pixelfx/src/fx/arcane/rune-circle.js";
import * as poof from "../../../pixelfx/src/fx/spawn/poof.js";
import * as xpOrb from "../../../pixelfx/src/fx/pickups/xp-orb.js";
import * as hitFlash from "../../../pixelfx/src/fx/impacts/hit-flash.js";
import * as slime from "../../../pixelfx/src/fx/critters/slime.js";
import * as spellCharge from "../../../pixelfx/src/fx/arcane/spell-charge.js";
import * as manaBurst from "../../../pixelfx/src/fx/arcane/mana-burst.js";
import * as critHit from "../../../pixelfx/src/fx/impacts/crit-hit.js";
import * as hitSpark from "../../../pixelfx/src/fx/impacts/hit-spark.js";
import * as arcaneOrb from "../../../pixelfx/src/fx/arcane/arcane-orb.js";
import * as arcaneMissiles from "../../../pixelfx/src/fx/arcane/arcane-missiles.js";
import * as arcaneBeam from "../../../pixelfx/src/fx/arcane/arcane-beam.js";
import * as starFall from "../../../pixelfx/src/fx/arcane/star-fall.js";
import * as timeStop from "../../../pixelfx/src/fx/arcane/time-stop.js";
import * as circleCast from "../../../pixelfx/src/fx/arcane/magic-circle-cast.js";
import * as smite from "../../../pixelfx/src/fx/holy/smite.js";
import * as holyPillar from "../../../pixelfx/src/fx/holy/holy-pillar.js";
import * as fireworkBurst from "../../../pixelfx/src/fx/explosions/firework-burst.js";
import * as groundSlam from "../../../pixelfx/src/fx/impacts/ground-slam.js";
import * as fireRing from "../../../pixelfx/src/fx/fire/fire-ring.js";
import * as fireBreath from "../../../pixelfx/src/fx/fire/fire-breath.js";
import * as flamethrower from "../../../pixelfx/src/fx/fire/flamethrower.js";
import * as spiritFlame from "../../../pixelfx/src/fx/fire/spirit-flame.js";
import * as smallExplosion from "../../../pixelfx/src/fx/explosions/small-explosion.js";
import * as waterOrb from "../../../pixelfx/src/fx/water/water-orb.js";
import * as splash from "../../../pixelfx/src/fx/water/splash.js";
import * as ripples from "../../../pixelfx/src/fx/water/ripples.js";
import * as iceCrystal from "../../../pixelfx/src/fx/ice/ice-crystal.js";
import * as iceShatter from "../../../pixelfx/src/fx/ice/ice-shatter.js";
import * as frostBreath from "../../../pixelfx/src/fx/ice/frost-breath.js";
import * as snowBurst from "../../../pixelfx/src/fx/ice/snowflake-burst.js";
import * as freeze from "../../../pixelfx/src/fx/ice/freeze.js";
import * as earthSpike from "../../../pixelfx/src/fx/nature/earth-spike.js";
import * as rootSnare from "../../../pixelfx/src/fx/nature/root-snare.js";
import * as sporeBurst from "../../../pixelfx/src/fx/nature/spore-burst.js";
import * as boulder from "../../../pixelfx/src/fx/nature/boulder.js";
import * as tornado from "../../../pixelfx/src/fx/nature/tornado.js";
import * as quake from "../../../pixelfx/src/fx/nature/quake.js";
import * as plasmaBall from "../../../pixelfx/src/fx/lightning/plasma-ball.js";
import * as sparkArc from "../../../pixelfx/src/fx/lightning/spark-arc.js";
import * as thunderclap from "../../../pixelfx/src/fx/lightning/thunderclap.js";
import * as zapHit from "../../../pixelfx/src/fx/lightning/zap-hit.js";
import * as stormCloud from "../../../pixelfx/src/fx/lightning/storm-cloud.js";
import * as electrified from "../../../pixelfx/src/fx/lightning/electrified.js";
import * as implosion from "../../../pixelfx/src/fx/explosions/implosion.js";
import * as sunburst from "../../../pixelfx/src/fx/holy/sunburst.js";
import * as healFx from "../../../pixelfx/src/fx/holy/heal.js";
import * as divineShield from "../../../pixelfx/src/fx/holy/divine-shield.js";
import * as haste from "../../../pixelfx/src/fx/status/haste.js";
import * as slowed from "../../../pixelfx/src/fx/status/slowed.js";
import * as burning from "../../../pixelfx/src/fx/status/burning.js";
import * as frozenFx from "../../../pixelfx/src/fx/status/frozen.js";
import * as poisoned from "../../../pixelfx/src/fx/status/poisoned.js";
import * as bleeding from "../../../pixelfx/src/fx/status/bleeding.js";
import * as bluntHit from "../../../pixelfx/src/fx/impacts/blunt-hit.js";
import * as bigExplosion from "../../../pixelfx/src/fx/explosions/big-explosion.js";
import * as waterfall from "../../../pixelfx/src/fx/water/waterfall.js";
import * as healingBloom from "../../../pixelfx/src/fx/nature/healing-bloom.js";
import * as featherBurst from "../../../pixelfx/src/fx/holy/feather-burst.js";
import * as greatVine from "../../fx/spells/great-vine.js";
import * as heavyLanding from "../../../pixelfx/src/fx/impacts/heavy-landing.js";
import * as energyDisc from "../../../pixelfx/src/fx/projectiles/energy-disc.js";
import { reactFire, reactWater, reactIce, reactLeaf, reactZap, inkSplat, purify, inkPuddle } from "../../fx/spells/monster-fx.js";
import { PAL } from "../../../pixelfx/src/core/index.js";

export const FX = { castCircle, poof, xpOrb, hitFlash, slime, spellCharge, manaBurst, critHit, hitSpark, implosion, sunburst, healFx, divineShield, haste, slowed, circleCast, fireworkBurst, bluntHit, inkSplat, purify, inkPuddle };

// 墨水色：深墨藍紫，亮部帶一點紫光（世界觀：被放棄的題目變成的墨水）
export const INK = ["#05040a", "#0f0b1c", "#1c1533", "#2d2350", "#463a78", "#7a6cb0", "#d8d0ff"];
// 墨水散開成光點：從墨色漸漸變亮
export const INK_POOF = ["#1c1533", "#463a78", "#7a6cb0", "#b6a8f0", "#e8e2ff", "#ffffff"];

const S = (mod, at, o = {}) => ({ mod, at, delay: 0, speed: 1, dur: Infinity, ...o });

// ── 2026-11-30 特效優化第 2 批：火、水、冰重整 ──
// 使用者：每招做精、不要花，要有明確的主題與節奏。所以：
//   ・每一招只有一個主題（名字就是主題），最多兩種特效；等級靠「輪廓」分，不靠疊更多層：
//       第 1 級 小彈（比怪物小、飛過去）→ 第 2 級 柱（直的、比怪物高一倍）→ 第 3 級 範圍（橫的、鋪滿怪物四周）→ 第 4 級 全場（從天上來、或橫掃整個畫面）
//   ・打中的時間不用手估：照「主片段」自己爆開的那一刻算（BURST 是量出來的，單位是特效自己的秒數）
// 片段多了幾個欄位：arc＝飛的時候拋多高、skip＝跳過特效的前奏、hold＝飛到之後停留幾秒、hitAt＝這個片段開始後第幾秒打中（循環特效用）、
//   stretch＝要伸長到怪物的選項名稱（fit＝多伸幾格）、tween＝{ 選項: [從, 到], over: 秒 }（讓特效的某個選項慢慢變，例如水柱長高）。
//   招式的 ownHit＝這招自己就是打擊（不再另外加屬性火花）。at 多了 sweep（貼地掃過去）、screen（整個畫面）。
const BURST = new Map([
  [flamePillar, 0.55], [meteor, 0.65], [fireRing, 0.3], [geyser, 1.2], [splash, 0.2], [waveCrash, 1.25],
  [freeze, 0.95], [frostNova, 0.45], [iceShatter, 0.7], [icicleFall, 0.95], [snowBurst, 0.2],
  [vineWhip, 0.6], [greatVine, greatVine.BURST], [thorns, 0.5], [rootSnare, 0.65], [sporeBurst, 0.85], [healingBloom, 0.95], [earthSpike, 0.35],
  [strike, 0.76], [thunderclap, 0.15], [chainLightning, 0.2], [zapHit, 0.1],
  [arcaneMissiles, 0.8], [smite, 0.55], [fireworkBurst, 0.45], [starFall, 1.0], [manaBurst, 0.25], [bigExplosion, 0.05],
]);
// 森的顏色：葉子色的飛刃（原本是藍色能量鋸片）、帶綠的風（原本是灰色龍捲風）
const WIND = ["#101c14", "#1c3222", "#2c4c34", "#44704a", "#6c9c6a", "#a4cc98", "#dcf4cc"];
const LEAF = ["#0c2410", "#17481c", "#2f7a2a", "#56b84a", "#9be070", "#dcffb0", "#ffffff"];
const when = (p) => p.delay + (p.hitAt ?? (p.at === "proj" || p.at === "sweep" ? p.dur : ((BURST.get(p.mod) ?? 0) - (p.skip ?? 0)) / p.speed));
/** 一招：name＝主題，parts＝片段，o.main＝第幾個片段是打中的那個（預設第 0 個），o.plus＝再晚幾秒，o.shake＝晃多大 */
const SP = (name, parts, o = {}) => ({ name, hit: Math.round((when(parts[o.main ?? 0]) + (o.plus ?? 0)) * 100) / 100, ...o, parts });

// 2026-11-25 使用者：學系能力取消，五種法師只差造型和攻擊特效 → 每一級有好幾種招式，每次隨機挑一種（不跟上一次一樣）
// SPELLS[屬性][級數 0～3] ＝ 招式陣列
export const SPELLS = {
  fire: [
    // 第 1 級 小彈
    [SP("火球", [S(fireball, "proj", { dur: 0.34, opts: { radius: 6 } })]),
     SP("連珠火", [S(fireball, "proj", { dur: 0.3, drop: -8, opts: { radius: 4 } }), S(fireball, "proj", { delay: 0.13, dur: 0.3, drop: 6, opts: { radius: 4, seed: 9 } })]),
     SP("鬼火", [S(spiritFlame, "proj", { dur: 0.42, arc: 30, drop: 24, speed: 1.5, opts: { palette: PAL.fire } })])],
    // 第 2 級 柱
    [SP("烈焰柱", [S(flamePillar, "target", { speed: 1.35, dur: 1.15, opts: { height: 130 } })]),
     SP("火旋柱", [S(fireball, "proj", { dur: 0.3, opts: { radius: 4 } }), S(fireTornado, "target", { delay: 0.28, dur: 0.8, speed: 1.3, hitAt: 0.1, opts: { height: 110 } })], { main: 1 }),
     SP("落地火", [S(fireball, "proj", { dur: 0.42, arc: 56, opts: { radius: 5 } }), S(flamePillar, "target", { delay: 0.02, speed: 1.35, dur: 1.0, opts: { height: 95, seed: 2 } })], { main: 1 })],
    // 第 3 級 範圍
    [SP("火環", [S(fireRing, "target", { speed: 1.8, dur: 1.2, opts: { reach: 96 } })], { plus: 0.1 }),
     SP("火牆", [S(flamePillar, "target", { x: -92, speed: 1.5, dur: 0.8, opts: { height: 70, seed: 3 } }), S(flamePillar, "target", { x: -46, delay: 0.14, speed: 1.5, dur: 0.85, opts: { height: 95, seed: 7 } }), S(flamePillar, "target", { delay: 0.28, speed: 1.5, dur: 1.0, opts: { height: 125 } })], { main: 2 }),
     SP("爆炎", [S(fireball, "proj", { dur: 0.32, opts: { radius: 7 } }), S(smallExplosion, "target", { delay: 0.3, speed: 1.5, dur: 1.2, y: -6, opts: { size: 1.4 } })])],
    // 第 4 級 全場
    [SP("隕石", [S(meteor, "target", { speed: 1.4, dur: 1.6 }), S(fireRing, "target", { delay: 0.4, speed: 1.3, dur: 1.3, opts: { reach: 110 } })], { shake: 7 }),
     SP("火龍捲", [S(fireTornado, "sweep", { dur: 0.55, hold: 0.55, past: 0, speed: 1.3, opts: { height: 140 } }), S(fireRing, "target", { delay: 0.45, speed: 1.8, dur: 1.1, opts: { reach: 100 } })], { shake: 6 }),
     SP("大爆炸", [S(fireball, "proj", { dur: 0.4, arc: 40, opts: { radius: 8 } }), S(bigExplosion, "target", { delay: 0.38, speed: 1.7, dur: 1.6 })], { shake: 8 })],
  ],
  water: [
    [SP("水彈", [S(waterOrb, "proj", { dur: 0.36, speed: 1.6, drop: 30, opts: { radius: 11 } })]),
     SP("水槍", [S(waterJet, "caster", { dur: 0.45, y: -18, hitAt: 0.18 })]),
     SP("水花", [S(ripples, "target", { dur: 0.8, speed: 1.6, y: 2 }), S(splash, "target", { delay: 0.12, speed: 1.5, opts: { stone: false } })], { main: 1, ownHit: true })],
    [SP("間歇泉", [S(geyser, "target", { speed: 2.4, dur: 1.1, opts: { height: 115 } })]),
     SP("水幕", [S(waterfall, "target", { dur: 0.8, speed: 1.3, hitAt: 0.24, tween: { height: [8, 120], over: 0.24 }, opts: { height: 8, width: 16, ledge: false } })]),
     SP("水球墜", [S(waterOrb, "proj", { dur: 0.45, arc: 60, speed: 1.6, drop: 30, opts: { radius: 13 } }), S(geyser, "target", { speed: 2.6, dur: 1.0, opts: { height: 75, seed: 2 } })], { main: 1 })],
    [SP("漩渦", [S(whirlpool, "target", { dur: 1.2, speed: 1.5 }), S(geyser, "target", { delay: 0.1, speed: 2.4, dur: 1.0, opts: { height: 90 } })], { main: 1 }),
     SP("三連泉", [S(geyser, "target", { x: -52, speed: 2.6, dur: 0.9, opts: { height: 70, seed: 2 } }), S(geyser, "target", { x: 52, delay: 0.12, speed: 2.6, dur: 0.9, opts: { height: 70, seed: 6 } }), S(geyser, "target", { delay: 0.24, speed: 2.6, dur: 1.0, opts: { height: 110 } })], { main: 2 })],
    [SP("巨浪", [S(waveCrash, "sweep", { dur: 0.69, hold: 0.8, past: 0, speed: 1.8 })], { shake: 6 }),
     SP("海嘯漩渦", [S(whirlpool, "target", { dur: 1.5, speed: 1.5 }), S(waveCrash, "sweep", { delay: 0.1, dur: 0.69, hold: 0.8, past: 0, speed: 1.8 })], { main: 1, shake: 7 })],
  ],
  ice: [
    [SP("冰槍", [S(iceLance, "proj", { dur: 0.28 })]),
     SP("雙冰槍", [S(iceLance, "proj", { dur: 0.28, drop: -10 }), S(iceLance, "proj", { delay: 0.12, dur: 0.28, drop: 8, opts: { seed: 5 } })]),
     SP("冰晶", [S(iceCrystal, "target", { dur: 0.45, speed: 2, hitAt: 0.4, opts: { height: 38 } })])],
    [SP("冰牙", [S(iceSpikes, "target", { x: -34, speed: 1.5, dur: 1.1, hitAt: 0.2, opts: { reach: 60, height: 100 } })]),
     SP("冰封", [S(freeze, "target", { speed: 1.8, dur: 0.9 })]),
     SP("冰錐墜", [S(icicleFall, "target", { speed: 1.9, dur: 1.1 })])],
    [SP("霜環", [S(frostNova, "target", { speed: 1.15, dur: 1.6 })]),
     SP("冰刺", [S(iceSpikes, "caster", { speed: 1.3, dur: 1.3, stretch: "reach", fit: 24, hitAt: 0.32, opts: { height: 60 } })]),
     SP("冰牙夾擊", [S(iceSpikes, "caster", { speed: 1.3, dur: 1.2, stretch: "reach", fit: 0, hitAt: 0.32, opts: { height: 56 } }), S(iceSpikes, "target", { x: 96, speed: 1.3, dur: 1.2, opts: { reach: 96, height: 56, flip: true, seed: 8 } })])],
    [SP("冰河", [S(iceSpikes, "caster", { speed: 1.3, dur: 1.5, stretch: "reach", fit: 60, opts: { height: 84 } }), S(frostNova, "target", { delay: 0.3, speed: 1.3, dur: 1.5, opts: { reach: 120 } })], { main: 1, shake: 7 }),
     SP("絕對零度", [S(frostNova, "target", { speed: 1.2, dur: 1.7, opts: { reach: 150 } }), S(freeze, "target", { speed: 2.4, dur: 0.9 })], { shake: 7 })],
  ],
  // 森：藤蔓、葉子、花、蘑菇（2026-11-30 以前打出來是石頭和地裂，看不出是森）
  forest: [
    [SP("藤鞭", [S(vineWhip, "target", { x: -104, speed: 1.5, dur: 0.9 })]),
     SP("葉刃", [S(energyDisc, "proj", { dur: 0.32, opts: { palette: LEAF, size: 8, teeth: 6 } })]),
     SP("蘑菇", [S(sporeBurst, "target", { x: -8, speed: 2.4, dur: 1.2, opts: { palette: PAL.leaf } })], { ownHit: true })],
    [SP("參天藤", [S(greatVine, "target", { dur: 1.3, opts: { height: 112 } })]),
     SP("花開", [S(healingBloom, "target", { speed: 2.1, dur: 1.4 })]),
     SP("葉旋", [S(energyDisc, "proj", { dur: 0.3, opts: { palette: LEAF, size: 6, teeth: 6 } }), S(tornado, "target", { delay: 0.28, dur: 0.8, speed: 1.4, hitAt: 0.1, opts: { height: 100, palette: WIND } })], { main: 1 })],
    [SP("荊棘", [S(thorns, "target", { x: -150, speed: 1.3, dur: 1.4, opts: { count: 7, palette: LEAF.slice(0, 4) } })]),
     SP("蘑菇圈", [S(sporeBurst, "target", { x: -56, speed: 2.4, dur: 1.2, opts: { palette: PAL.leaf, seed: 3 } }), S(sporeBurst, "target", { x: 44, delay: 0.12, speed: 2.4, dur: 1.2, opts: { palette: PAL.leaf, seed: 6 } }), S(sporeBurst, "target", { x: -8, delay: 0.24, speed: 2.4, dur: 1.3, opts: { palette: PAL.leaf } })], { main: 2, ownHit: true }),
     SP("雙藤", [S(vineWhip, "target", { x: -104, speed: 1.5, dur: 0.9 }), S(vineWhip, "target", { x: 104, delay: 0.14, speed: 1.5, dur: 0.9, opts: { flip: true, seed: 8 } })], { main: 1 })],
    [SP("風捲殘葉", [S(tornado, "sweep", { dur: 0.6, hold: 0.6, past: 0, speed: 1.4, opts: { height: 130, palette: WIND } }), S(leafStorm, "target", { delay: 0.5, dur: 0.9, speed: 1.4 })], { shake: 6 }),
     SP("巨木林", [S(greatVine, "target", { x: -104, dur: 1.2, opts: { height: 64, seed: 2 } }), S(greatVine, "target", { x: -52, delay: 0.14, dur: 1.2, opts: { height: 92, thick: 1.15, seed: 7 } }), S(greatVine, "target", { delay: 0.28, dur: 1.4, opts: { height: 128, thick: 1.35 } })], { main: 2, shake: 8 })],
  ],
  // 雷：落雷真正劈下來是特效的第 0.76 秒（前面是天色變暗、先導電光），所以播快一點
  thunder: [
    [SP("雷球", [S(ballLightning, "proj", { dur: 0.34, speed: 2, drop: 24 })]),
     SP("電弧", [S(chainLightning, "caster", { speed: 1.4, dur: 0.6, y: -20, hitAt: 0.14 })]),
     SP("靜電", [S(electrified, "target", { dur: 0.6, speed: 2, y: 4, hitAt: 0.25 })])],
    [SP("落雷", [S(strike, "target", { speed: 1.7, dur: 1.0 })]),
     SP("引雷", [S(ballLightning, "proj", { dur: 0.4, speed: 2, drop: 24 }), S(strike, "target", { speed: 1.7, dur: 1.0, opts: { seed: 8 } })], { main: 1 }),
     SP("雷雲", [S(stormCloud, "target", { dur: 0.95, speed: 1.6, y: 24 }), S(strike, "target", { delay: 0.12, speed: 1.7, dur: 1.0, opts: { seed: 3 } })], { main: 1 })],
    [SP("雷鳴", [S(thunderclap, "target", { speed: 1.2, dur: 1.2, opts: { reach: 110 } })], { plus: 0.08 }),
     SP("三連雷", [S(strike, "target", { x: -64, speed: 1.9, dur: 0.8, opts: { seed: 2 } }), S(strike, "target", { x: 56, delay: 0.13, speed: 1.9, dur: 0.8, opts: { seed: 6 } }), S(strike, "target", { delay: 0.26, speed: 1.9, dur: 1.0 })], { main: 2 }),
     SP("連鎖雷", [S(chainLightning, "caster", { speed: 1.4, dur: 0.6, y: -20, hitAt: 0.14 }), S(thunderclap, "target", { delay: 0.12, speed: 1.2, dur: 1.2 })], { main: 1 })],
    [SP("萬雷", [S(strike, "target", { x: -150, speed: 2, dur: 0.7, opts: { seed: 2 } }), S(strike, "target", { x: -100, delay: 0.1, speed: 2, dur: 0.7, opts: { seed: 4 } }), S(strike, "target", { x: -50, delay: 0.2, speed: 2, dur: 0.7, opts: { seed: 6 } }), S(strike, "target", { delay: 0.32, speed: 1.8, dur: 1.1 }), S(thunderclap, "target", { delay: 0.62, speed: 1.2, dur: 1.2, opts: { reach: 120 } })], { main: 3, shake: 8 }),
     SP("雷雲壓境", [S(stormCloud, "sweep", { dur: 0.5, hold: 0.9, past: 0, speed: 1.6, y: 24 }), S(strike, "target", { delay: 0.34, speed: 1.7, dur: 1.1 }), S(thunderclap, "target", { delay: 0.66, speed: 1.2, dur: 1.2, opts: { reach: 120 } })], { main: 1, shake: 7 })],
  ],
};

// 每種屬性打中時自己的火花（打擊感也跟著屬性變）
export const ATTR_HIT = {
  fire: S(smallExplosion, "target", { speed: 1.8, y: -8, dur: 0.3, opts: { size: 0.5, light: 0.5 } }),
  water: S(splash, "target", { speed: 1.8, skip: 0.15, opts: { light: 0.5 } }),
  ice: S(iceShatter, "target", { speed: 1.6, x: 18, skip: 0.66, opts: { light: 0.4 } }),       // skip：冰塊先立著那段跳過，直接碎開
  forest: S(featherBurst, "target", { speed: 1.6, y: -22, skip: 0.3, dur: 0.3, opts: { palette: LEAF, glow: "#d8ffb0", light: 0.5 } }),   // 羽毛四散的特效換成葉子色＝葉片被打飛
  thunder: S(zapHit, "target", { speed: 1.4, y: -20, opts: { light: 0.6 } }),
};

// 每一級隨機挑一招，不跟上一次一樣
const lastPick = {};
export function pickSpell(attr, tierIdx, force = null) {   // force：指定第幾種（開發用的定格頁）
  const list = SPELLS[attr]?.[tierIdx] ?? SPELLS.fire[tierIdx];
  if (force != null) return list[force % list.length];
  const key = `${attr}${tierIdx}`;
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === lastPick[key]) i = (i + 1) % list.length;
  lastPick[key] = i;
  return list[i];
}

// 數晶等級讓魔法更亮（企劃書 8.7：外觀進化先用參數做）
export const crystalLight = (lv) => 0.8 + 0.15 * (lv - 1);
export { PAL };


// ── 題目決定招式（2026-11-25 使用者：攻擊特效太單一、變化性太少 → 照建議先做「題目決定招式」）──
// 答對時打出的招式形狀看「這題是哪個單元」，顏色用自己的屬性色（stage.js 會把 palette 換成屬性色階）。
// 連擊到第 3、4 級時，再疊上原本的屬性大招（SPELLS）。tint：true＝這個片段要換成屬性色。
const U = (mod, at, o = {}) => ({ ...S(mod, at, o), tint: true });
// 2026-11-30 特效優化第 3 批：單元招式改成短短的「起手式」——一個特效、0.5 秒內打完就收，
// 後面接屬性招式當主招（stage.js 會讓屬性招式剛好在起手式之後爆開）。這樣一題還是有題目的味道，但畫面只有一個重點。
export const UNIT_SPELL = {
  // 大數與加減：兩顆光球一上一下飛過去，在怪物身上合在一起
  big: SP("合", [U(arcaneOrb, "proj", { dur: 0.34, speed: 1.6, drop: 44 }), U(arcaneOrb, "proj", { dur: 0.34, speed: 1.6, drop: 70, delay: 0.04 })]),
  // 乘法：一排魔法飛彈連發（一個變好幾個）
  mul: SP("連發", [U(arcaneMissiles, "caster", { speed: 2, dur: 0.7, y: 0 })]),
  // 除法：一道光束把怪物切開
  div: SP("切", [U(arcaneBeam, "caster", { dur: 0.4, speed: 1.5, hitAt: 0.14 })]),
  // 四則併式：天上降下光錘（先乘除後加減：最後才落下）
  mix: SP("光錘", [U(smite, "target", { speed: 1.6, dur: 0.8 })]),
  // 分數：怪物腳下展開一個分成好幾份的圓
  frac: SP("圓陣", [U(castCircle, "target", { dur: 0.5, speed: 2, y: 2, hitAt: 0.25 })]),
  // 小數：小光點煙火炸開
  dec: SP("光點", [U(fireworkBurst, "target", { speed: 1.6, dur: 0.8, y: -40, skip: 0.3 })]),
  // 面積、周長、角度：地上一圈魔力往外推開（量出範圍）
  shape: SP("量", [U(manaBurst, "target", { speed: 1.4, dur: 0.8, y: 4 })]),
  // 時間與單位：時間停一下的鐘環
  measure: SP("鐘環", [U(timeStop, "target", { speed: 2.2, dur: 0.55, hitAt: 0.3 })]),
  // 概數與估算：重重砸在地上的衝擊波（先抓大概）
  round: SP("重擊", [U(heavyLanding, "target", { speed: 1.3, dur: 0.7, hitAt: 0.05 })]),
  // 數量規律：一串星星接連落下
  seq: SP("星落", [U(starFall, "target", { speed: 2.2, dur: 0.9 })]),
};


// ── 數晶大招（2026-11-26 使用者：大招特效做的不夠好）──
// 跟連擊的「終極魔法」分開：先集氣（畫面暗下來、杖頭把光吸進來），再一連串屬性大招轟下去，最後一圈光爆。
// name＝跳字顯示的招式名；hit＝從轟炸開始算第幾秒打中。
// 2026-11-30 第 3 批：每個大招一段有起承轉合的演出，最多三種特效，不是把大招疊在一起。
//   起＝集氣（stage.js：畫面暗、腳下魔法陣、杖頭吸光）→ 承＝第一段鋪場 → 轉＝一拍一拍逼近 → 合＝最後一擊（hit）＋光芒
export const ULT = {
  // 三顆流星：左、右、正中，一顆比一顆近，最後一顆落地炸開
  fire: SP("流星焚天", [
    S(meteor, "target", { x: -64, speed: 1.4, dur: 1.2, opts: { seed: 2 } }), S(meteor, "target", { x: 56, delay: 0.24, speed: 1.4, dur: 1.2, opts: { seed: 5 } }),
    S(meteor, "target", { delay: 0.48, speed: 1.4, dur: 1.4 }), S(bigExplosion, "target", { delay: 0.92, speed: 1.6, dur: 1.8 })], { main: 2 }),
  // 腳下先起漩渦，大浪從主角這邊一路捲過去，拍下去的那一刻三道水柱衝天
  water: SP("萬潮歸海", [
    S(whirlpool, "target", { dur: 1.9, speed: 1.5 }), S(waveCrash, "sweep", { delay: 0.2, dur: 0.69, hold: 0.8, past: 0, speed: 1.8 }),
    S(geyser, "target", { x: -56, delay: 0.5, speed: 2.6, dur: 1.1, opts: { height: 90, seed: 2 } }), S(geyser, "target", { x: 56, delay: 0.6, speed: 2.6, dur: 1.1, opts: { height: 90, seed: 6 } }), S(geyser, "target", { delay: 0.43, speed: 2.6, dur: 1.3, opts: { height: 130 } })], { main: 1 }),
  // 冰刺一路長過整個場地，怪物被凍成冰塊，最後一圈寒霜炸開
  ice: SP("千冰封界", [
    S(iceSpikes, "caster", { speed: 1.3, dur: 1.9, stretch: "reach", fit: 70, opts: { height: 90 } }), S(freeze, "target", { delay: 0.3, speed: 2.4, dur: 0.9 }),
    S(frostNova, "target", { delay: 0.62, speed: 1.2, dur: 1.8, opts: { reach: 150 } })], { main: 2 }),
  // 荊棘鋪路、巨木一根一根長出來，最後一根最高，花在頂上開
  forest: SP("萬木參天", [
    S(thorns, "target", { x: -150, speed: 1.4, dur: 1.6, opts: { count: 7, palette: LEAF.slice(0, 4) } }),
    S(greatVine, "target", { x: -96, delay: 0.3, dur: 1.3, opts: { height: 70, seed: 2 } }), S(greatVine, "target", { x: 72, delay: 0.46, dur: 1.3, opts: { height: 92, thick: 1.15, seed: 7 } }),
    S(greatVine, "target", { delay: 0.64, dur: 1.5, opts: { height: 138, thick: 1.5 } }), S(leafStorm, "target", { delay: 0.9, dur: 1.0, speed: 1.4 })], { main: 3 }),
  // 雷雲壓過來，雷一道一道劈近，最後一道正中＋雷鳴
  thunder: SP("九天雷鳴", [
    S(stormCloud, "target", { dur: 1.9, speed: 1.6, y: 24 }),
    S(strike, "target", { x: -110, delay: 0.25, speed: 2, dur: 0.7, opts: { seed: 2 } }), S(strike, "target", { x: 90, delay: 0.42, speed: 2, dur: 0.7, opts: { seed: 4 } }), S(strike, "target", { x: -50, delay: 0.59, speed: 2, dur: 0.7, opts: { seed: 6 } }),
    S(strike, "target", { delay: 0.78, speed: 1.7, dur: 1.2 }), S(thunderclap, "target", { delay: 1.1, speed: 1.2, dur: 1.2, opts: { reach: 130 } })], { main: 4 }),
};

// 怪物被打中的屬性反應（2026-11-26 使用者：怪被打到要有對應特效表現）：火＝燒起來、冰＝結霜、雷＝觸電、水＝濕答答滴水、森＝冒孢子
// 2026-12-01 第 4 批：五種都換成自己畫的（fx/spells/monster-fx.js），會照怪物的大小長；水、森不再借「流血」「中毒」改色
export const REACT = {
  fire: { mod: reactFire, tint: "#ff7a2f" },
  ice: { mod: reactIce, tint: "#9be3ff" },
  thunder: { mod: reactZap, tint: "#d8b8ff", jitter: true },
  water: { mod: reactWater, tint: "#3fa7ff" },
  forest: { mod: reactLeaf, tint: "#6fd46a" },
};
