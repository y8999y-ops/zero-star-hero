// 一關的流程（企劃書 7.2～7.5）：出題 → 答題 → 施法或受傷 → 下一隻；王有護盾；結束時結算星星與成長。

import { settingRows } from "../scenes/settings.js";
import { fxPrefs } from "../fx-prefs.js";
import { daily } from "../world/island-life.js";
import { el, show, floatText, wait, mathText } from "../ui.js";
import { Stage, fitWidth } from "./stage.js";
import { createComboArt } from "./combo-art.js";
import { ACADEMIES, buildPractice, buildArea, buildReview, buildChallenge } from "../practice.js";
import { talk } from "../world/talk.js";
import { speak, stopSpeak, canSpeak } from "../speak.js";
import { petMagic, petAnswer, petsOf, formOf, giveEgg, PET } from "../pets.js";
import { createAutoMagic } from "./auto-magic.js";
import { heartArt } from "./heart-art.js";
import { monsterHp, monsterDamage, bossDamage, segmentsFor, perfectSecFor, starsFor, practiceStars, coinsFor } from "./damage.js";
import { TUT_Q, tutorialQuestions, comboName, skillPop, visLen, hintOf } from "./battle-data.js";
import { BALANCE as B } from "../balance.js";
import * as strikeMod from "../../../pixelfx/src/fx/lightning/chain-lightning.js";
import { ULT } from "./spells.js";
import { UNIT_NAME } from "../data.js";
import { ATTRS, GRADES, spellTier, maxHp, magicLevel, EXP, STAGE_LEN } from "../data.js";
import { recordAnswer, addExp, pagePageLevel } from "../growth.js";
import { icon } from "../ui-icons.js";
import { css } from "../inject-css.js";
// 第 12 批：錯題本裡的題型又出現時，題目前面一個錯題本小圖示（企劃書 7.6）
css("battle-review", `.qrev { display: inline-block; vertical-align: -2px; margin-right: 6px; width: 18px; height: 18px; }`);
import { writeSave } from "../save.js";
import { trackAnswer, flushCloud } from "../cloud.js";
import { sfx } from "../audio.js";
import { confirmBox } from "../confirm.js";
import { loadAreaArt, loadBattleHD } from "./areaart.js";
import { sealFor, sealDone as markSeal, tierOf, discoveryFor } from "../tasks/seal.js";

// 題數（2026-11-25 使用者：遊戲裡要有 3、5、10 題的關）：每一區第 1 關 3 題、第 2 關 5 題、第 3 關 10 題；王 5 格護盾
const COUNT = 3;
const EXAM = B.exam.count;      // 升階考核題數（答對 B.exam.pass 題通過）
// 戰鬥的拆法（2026-11-30 工程整理）：這個檔只管「流程」；數值在 src/balance.js、計算在 damage.js、
// 自動魔法的次數在 auto-magic.js、教學題目與跳字在 battle-data.js


/**
 * mode："stage"（stage 0～2）、"boss"、"exam"、"practice"（學院練習：practice＝{ academy, branch, level }）。onEnd(result) 回到地圖或重玩。
 */
export async function runBattle(game, gradeId, mode, stageIdx, onEnd, onReady, practice = null) {
  const s = game.save;
  const g = GRADES[gradeId];
  const boss = mode === "boss", exam = mode === "exam", tut = mode === "tutorial", prac = mode === "practice", chal = mode === "challenge";
  const AC = prac ? ACADEMIES[practice.academy] : null;

  // 2026-11-26 使用者：時間限制全部取消（挑戰模式也是）；完美詠唱保留，但不顯示時間條
  let slowNext = false;               // 慢流：下一題完美詠唱時間多一倍
  const sub = s.subAttr && s.subAttr !== s.attr && s.lv >= 20 ? s.subAttr : null;   // 副屬性（Lv20）：只用在組合技的特效

  const shield = boss ? g.boss : 0;
  const prevBossStars = s.stars[`${gradeId}-boss`] ?? 0;          // 第一次打倒這一區的王（最終戰打完要接結局）
  let total = tut ? TUT_Q.length : exam ? EXAM : boss ? shield + B.bossExtraQuestions : prac ? (practice.count ?? COUNT) : chal ? B.challenge.count : (STAGE_LEN[stageIdx] ?? COUNT);   // 王：5 格護盾＝答對 5 題，答錯的會多出一題補上
  const [qs] = await Promise.all([tut ? tutorialQuestions(s.attr) : chal ? buildChallenge(s) : prac ? (practice.review ? buildReview(s, total) : buildPractice(s, practice.branch, practice.level, total)) : buildArea(s, gradeId, stageIdx, total, boss, exam),
    loadBattleHD(gradeId, AC?.area).then((hd) => hd ?? loadAreaArt(gradeId))]);

  // 素養任務（四年級素養任務企劃書）：這一關有封印的話，第一隻怪要先「動手」解封印、再答「發現」題，之後才是原本的題目（運用段，題數比較少）
  const seal = sealFor(gradeId, mode, stageIdx, s);
  if (seal) { qs.length = Math.min(qs.length, seal.apply); total = qs.length; }
  let sealDone = false, taskLog = null;

  // ── 畫面 ──
  const canvas = el("canvas.stage");
  const hud = el("div.hud");
  const bubble = el("div.bubble");
  const wordPanel = el("div.word", { hidden: true });
  const qstack = el("div.qstack", {}, bubble, wordPanel);
  const line = el("div.pagepage");
  const answers = el("div.answers");
  // 2026-11-26 使用者：技能、大招改成自動施放，技能鈕刪掉。左上角愛心旁邊只留 3 顆數晶（集滿＝下一題答對自動放大招）
  const ultPips = el("span.ultpips", { hidden: tut }, el("i"), el("i"), el("i"));
  // 朗讀題目：喇叭按鈕（題目左邊）；設定「自動朗讀」時每題出來就念
  let speakText = "";
  // 解封印（操作板）的時候念操作板上面那一行（題目說明，頁頁的提示換上去也念新的）
  const boardText = () => document.querySelector("#app .sealboard .sbtitle")?.textContent?.replace(/^頁頁：/, "") ?? "";
  // 2026-12-03 簡化（docs/介面設計規範.md「能直接點圖的就不放按鈕」）：喇叭按鈕拿掉，點題目本身就念（題目右上角有一個小喇叭記號）；
  //   操作板打開時，點操作板上面那一行說明也是念。
  const readAloud = () => speak((wrap.classList.contains("sealing") && boardText()) || speakText, s.settings.mute);
  if (canSpeak()) {
    qstack.classList.add("tapread");
    for (const n of [bubble, wordPanel]) { n.setAttribute("role", "button"); n.setAttribute("aria-label", "念題目"); n.addEventListener("click", readAloud); }
    const onDoc = (e) => { if (!wrap.isConnected) { document.removeEventListener("click", onDoc); return; } if (e.target?.closest?.(".sealboard .sbtitle")) readAloud(); };
    document.addEventListener("click", onDoc);
  }
  let aborted = false;
  // 2026-12-01 使用者：「離開」改成「選項」→ 打開可以調戰鬥設定、也可以退出戰鬥（退出要按兩次確認）
  const leave = tut ? null : el("button.btn.dark.leave", { onclick: () => battleOptions() }, "選項");
  function battleOptions() {
    if (document.querySelector("#app .cloudback")) return;
    sfx("click");
    const { toggle, choice, slider, shakeRow } = settingRows(s, (st) => {
      stage.opt = { shake: fxPrefs.shake, softFlash: st.flash === "soft", shortMagic: st.magic === "short" };   // 馬上套到戰鬥畫面
    });
    const close = () => { sfx("click"); back.remove(); };
    let step = 0;
    const quit = el("button.btn.red", { onclick: () => {
      if (step === 0) { step = 1; quit.textContent = "再按一次退出"; sfx("click"); return; }
      back.remove(); quitBattle();
    } }, "退出戰鬥");
    const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) close(); } });
    back.append(el("div.panel.cloudmodal.boptions", {},
      el("div.privhead", {}, el("div.ptitle", {}, "選項"), el("button.btn.setclose", { "aria-label": "關閉", onclick: close }, "✕")),
      el("div.bopts", {},
        slider("音樂音量", "music"), slider("音效音量", "sfx"), toggle("全部靜音", "mute"),
        choice("數學變魔法演出", "magic", [["full", "完整"], ["short", "簡短"]]),
        toggle("戰鬥文字放大", "bigText"), toggle("自動朗讀題目", "voice"),
        shakeRow(), choice("閃光效果", "flash", [["full", "開"], ["soft", "減弱"]])),
      el("div.bquit", {}, el("small", {}, "退出後，這一關的進度不會保存"), el("div.cloudbtns", {}, el("button.btn.gold", { onclick: close }, "繼續戰鬥"), quit))));
    document.querySelector("#app").append(back);
  }
  // 離開戰鬥（選項裡的「退出戰鬥」、返回鍵）：這一關不結算
  //   戰鬥已經打完（勝利姿勢、結算中）就不理：確認框還開著時戰鬥自己結束了，按「離開戰鬥」不能把結算畫面換掉
  function quitBattle() { if (aborted || !running) return; aborted = true; running = false; stopSpeak(); game.backHook = null; document.querySelector("#app .cloudback")?.remove(); game.go("map"); }
  // 返回鍵／Esc（main.js）：先問一次；教學不能離開
  game.backHook = async () => {
    if (aborted || !running) return;
    if (tut) { say("先把教學打完喔！"); return; }
    if (await confirmBox("要離開戰鬥嗎？\n這一關的進度不會保存。", { ok: "離開戰鬥", cancel: "繼續戰鬥", danger: true })) quitBattle();
  };
  // 換到別的畫面（出錯後按「回大廳」等，main.js game.show 會呼叫）：停掉繪圖迴圈和朗讀，不在背景空轉
  game.leaveHook = () => { if (!running) return; aborted = true; running = false; stopSpeak(); };
  const wrap = el("div.battle", {}, el("div.view", {}, canvas, hud, qstack, leave), line, answers);
  show(wrap);
  const app = document.querySelector("#app");
  const viewW = fitWidth(app.clientWidth / app.clientHeight);          // 戰鬥畫面的寬度跟著螢幕比例
  const stage = new Stage(canvas, gradeId, s.look, s.attr, { ...s.settings, shake: fxPrefs.shake }, { ...(AC ? { area: AC.area, kinds: [AC.monster] } : {}), ...(chal ? { area: "clock", kinds: ["ink", "flower", "pages", "bat", "tick", "bug", "shade"] } : {}), pageForm: pagePageLevel(s), crystalLv: magicLevel(s.lv), pet: tut ? null : (() => { const P = petsOf(s), p = P.active && P.have[P.active]; return p ? { id: P.active, form: formOf(p.lv) } : null; })() });
  onReady?.();   // 戰鬥畫面準備好了（轉場可以打開）
  window.__stage = stage;   // 開發用：在主控台操作戰鬥畫面
  // 這一區的王已經打倒過＝已經恢復色彩；還沒的話是被墨水弄灰的樣子
  stage.gray = prac || s.stars[`${gradeId}-boss`] ? 0 : 1;          // 學院沒有被污染

  const wrongs = [];          // 這場答錯的題目（結算畫面看講解）
  let hp = maxHp(s.lv), combo = 0, best = 0, right = 0, wrong = 0, sparks = 0, shieldLeft = shield, gained = 0;
  let firstRight = 0;         // 第一次就選對的題數（回流第二次才選對的不算；學院練習的單元星星看這個）
  // 分支魔法：帶出門的寵物會放（2026-12-01 企劃書 8b.1）
  const magic = tut ? [] : petMagic(s, boss, { battle: B.autoMagic.usesPerBattle, boss: B.autoMagic.usesPerBoss }), flags = { shield: false };
  let cur = null;          // 現在這一題（分支魔法、副屬性要用）
  // 數晶大招：答對一題集一顆（最多 3 顆），集滿可以按「大招」，下一題答對放終極魔法
  let energy = tut ? 0 : Math.min(3, s.energy ?? 0);      // 數晶跨場保留（一般關卡只有 3 題）
  // 王分階段：護盾剩一半時變身（2026-11-26 起王沒有干擾作答的招式，只剩演出）
  let phase = 1;
  const events = [];
  let running = true;

  // 遊戲迴圈：只負責畫面
  let last = performance.now();
  const loop = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    stage.lowHp = !tut && !exam && hp === 1 && maxHp(s.lv) > 1;
    stage.update(dt); stage.draw();
    comboArt.update(combo >= 2 ? combo : 0, 1, dt);
    // 題目固定在畫面上方中間（2026-11-25 使用者：跟著怪物晃不好讀、會擋住攻擊動畫）；施法的時候收起來
    bubble.hidden = !bubble.textContent || !stage.monster;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // 王的血條（2026-11-26 使用者：顯示怪的血條、不寫數字）：固定一條在右上角，護盾少一格就縮短（有動畫）
  const bossFill = el("i"), bossLag = el("b"), bossBar = boss ? el("div.bossbar", {}, el("span", {}, "墨水大王"), el("div.bhp", {}, bossLag, bossFill)) : null;
  // 魔力愛心掉一顆：碎成左右兩半往兩邊掉，噴出幾顆小碎片（2026-12-01 使用者：補上扣血的特效）
  //   碎片另外疊一層（#app 最上面、對準那顆愛心），下一題重畫狀態列也不會被切掉
  const heartSlot = (i) => el(`span.hslot${i >= hp && i < lastHp ? ".lost" : ""}`, {}, el(`span.heart${i < hp ? "" : ".empty"}`));
  heartArt();      // 開戰時先畫好，第一次掉心才不會頓
  const breakHearts = () => {
    if (document.documentElement.classList.contains("reducemo")) return;
    const art = heartArt(); hud.querySelectorAll(".hslot.lost").forEach((h) => {
      const r = h.getBoundingClientRect(), app = document.querySelector("#app"), a = app.getBoundingClientRect(), z = a.width / (app.offsetWidth || a.width);
      const fx = el("div.hbreak", { style: { left: `${(r.left - a.left) / z}px`, top: `${(r.top - a.top) / z}px` } }, el("i.hhalf.l", { style: { backgroundImage: art.left } }), el("i.hhalf.r", { style: { backgroundImage: art.right } }), el("i.hhalf.w", { style: { backgroundImage: art.white } }),
        ...[[-16, -14], [14, -18], [-8, 10], [12, 8], [0, -22], [20, -4]].map(([dx, dy], j) => el("i.hchip", { style: { "--dx": `${dx}px`, "--dy": `${dy}px`, "--d": `${j * 20}ms` } })));
      app.append(fx);
      setTimeout(() => fx.remove(), 1000);
    });
  };
  // 王的血條（跟小怪同一個節奏，hpdrain.js）：特效散開後一截一截掉，掉的那截留著亮金色、停一下再縮掉，斷口噴碎片
  const bossChips = (from, to) => {
    const bar = bossBar?.querySelector(".bhp"); if (!bar || to >= from) return;
    const n = Math.max(2, Math.min(7, Math.round((from - to) / 2)));
    for (let j = 0; j < n; j++) {
      const p = to + (from - to) * ((j + 0.5) / n);
      bar.parentElement.append(el("i.bchip", { style: { left: `${Math.round(bar.offsetLeft + (bar.offsetWidth * p) / 100)}px`, top: `${bar.offsetTop + 2}px`, "--dx": `${-10 + ((j * 37) % 24)}px`, "--dy": `${-14 - ((j * 13) % 12)}px`, "--d": `${j * 25}ms` }, onanimationend: (e) => e.target.remove() }));
    }
  };
  /** 這一下扣到幾分之幾（0～1）：from、to＝打之前、打之後剩百分之幾 */
  const bossDrain = (from, to) => (f) => {
    const p = from + (to - from) * f; bossChips(bossPct, p); bossFill.style.width = `${p}%`; bossPct = p;
    bossBar.classList.remove("hit"); void bossBar.offsetWidth; bossBar.classList.add("hit"); if (f >= 1) bossLag.style.width = `${p}%`;
  };
  let bossPct = 100, restore = false;
  /** 等這一下的血扣完。畫面停住（切到別的分頁、離開戰鬥）時最多等 4.5 秒，不要卡死 */
  const settled = () => Promise.race([stage.settled(), wait(4500)]);
  // 頁頁說的話（2026-12-01 使用者：文字有點擋 → 只有字那麼寬、說完自己淡掉；解封印的時候改寫在操作板上面那一行）
  let sayTimer = 0;
  const say = (t, keep = false) => {
    line.textContent = t; clearTimeout(sayTimer); line.classList.remove("fade");
    if (!t) return;
    stage?.setPage("talk", Math.min(2.4, 0.5 + t.length * 0.06));
    if (!keep) sayTimer = setTimeout(() => line.classList.add("fade"), 2600 + t.length * 110);
  };
  let lastHp = maxHp(s.lv);
  // 連擊計數器（2026-12-01，從《零星勇者》搬來）：像素數字，靠左放在魔力愛心下面；每一格由遊戲迴圈更新
  const comboBox = el("div.comboart", {}, el("canvas"), el("span", {}, "連擊"));
  const comboArt = createComboArt(comboBox);
  const drawHud = () => {
    drawSkills();
    hud.replaceChildren(
      el("div.hstack", {}, el("div.hearts", {}, ...Array.from({ length: maxHp(s.lv) }, (_, i) => heartSlot(i))), ultPips),
      el("div.combo"),
      boss ? bossBar : el("div.prog", {}, chal ? `連對 ${right}` : exam ? `考核 ${right}/${EXAM}` : `${Math.min(qi + 1, total)}/${total}`),
    );
    breakHearts();
    lastHp = hp;
    if (boss && (stage.drain?.done ?? true)) bossFill.style.width = bossLag.style.width = `${(bossPct = (100 * Math.max(0, shieldLeft)) / shield)}%`;      // 扣血的動畫在 bossDrain；這裡只是對一下數字
  };

  // 數晶的樣子
  function drawSkills() {
    [...ultPips.children].forEach((p, k) => p.classList.toggle("on", k < energy));
    ultPips.classList.toggle("full", energy >= 3);
  }
  // 分支魔法自動施放（2026-11-26 使用者）：情況到了就自己發動，每招每場一次（王戰兩次）
  const auto = createAutoMagic(magic, (name, fx) => { sfx("combo"); skillPop(wrap, name, fx); stage.skillFx(fx); stage.petCast?.(); });
  const useMagic = (fx) => auto.use(fx);

  wrap.append(comboBox);
  if (boss) sfx("boss");
  say(chal ? "挑戰：連答到底，答錯就結束" : exam ? `升階考核：答對 ${B.exam.pass} 題通過` : "");

  // 最終戰（地下禁書庫的墨水大王・真身，世界觀第 7 節第 4 點）：開打前、打到一半、最後一題都有對話
  const final = boss && gradeId === "jh";
  const K = (text) => ({ who: null, name: "墨水大王", text }), PG = (text) => ({ who: "page", name: "頁頁", text });
  // 對話時角色會動：墨水大王說話＝抖一下、畫面晃；頁頁說話＝張嘴
  const scene = async (lines) => {
    if (!final || aborted) return;
    await talk(wrap, lines, null, { onLine: (L) => { if (L.name === "墨水大王") { stage.flinch(); stage.shake = 5; sfx("boss"); } else stage.setPage("talk", 2.5); } });
  };
  wordPanel.hidden = true;
  if (final) {
    // 真身從墨水裡慢慢浮現（淡入），然後才說話
    stage.spawn(true); stage.monster.x = 262; stage.monster.target = 262; stage.monster.alpha = 0;
    sfx("boss"); stage.shake = 6;
    for (let i = 1; i <= 20; i++) { stage.monster.alpha = i / 20; await wait(60); }
  }
  await scene([K("又來了……每個人算到一半，最後還不是說一聲「算了」就走掉。"), PG("才不是！小魔數師一路把花園、書庫、鐘塔、溫室全都算完了！"), K("……那就試試看吧。把我身上幾百年的題目，全都算完！")]);
  let saidHalf = false, saidLast = false;

  const seenTrait = new Set(s.flags?.seenTrait ?? []);
  let qi = 0;
  for (; qi < qs.length && hp > 0; qi++) {
    if (boss && shieldLeft <= 0) break;
    if (exam && qi >= EXAM) break;
    const q = qs[qi];
    // 上一隻還在散開（die）時也要叫新的一隻出來，不然這題會沒有怪物、沒有題目泡泡
    if (!stage.monster || stage.monster.state === "die") {
      stage.spawn(boss, tut ? "ink" : null);
      const T = !boss && B.traits[stage.monster.kind];
      if (!boss) {
        // 2026-11-26 使用者：怪不能打一下就死 → 一隻要打 2～3 下（照剩下的題數分配，最後一隻剛好打完）；血量是數值
        const { unit, hits, hp: mhp } = monsterHp(gradeId, stage.monster.kind, (exam ? EXAM : qs.length) - qi);
        stage.monster.unit = unit;
        stage.monster.hp = stage.monster.maxHp = mhp;
        stage.monster.qLeft = hits;          // 分給這隻的題數：用完還沒打倒就縮回墨水裡（換下一隻）
      }
      if (T && !seenTrait.has(stage.monster.kind)) { seenTrait.add(stage.monster.kind); await talk(wrap, [{ who: "page", name: "頁頁", text: T.line }]); }
    }
    const mon = stage.monster, trait = !boss && mon ? B.traits[mon.kind] : null;
    drawHud();
    // 王變身（第二階段）：護盾剩一半
    if (boss && phase === 1 && shieldLeft <= Math.ceil(shield / 2) && shieldLeft < shield && stage.monster) {
      phase = 2; stage.monster.phase2 = true;
      sfx("boss"); stage.shake = 10; stage.flinch(); stage.flash("#b483ff", 0.5, 0.4);
      say("墨水大王變身了！別慌，一題一題算！");
      await wait(900);
    }
    if (final && !saidHalf && shieldLeft <= Math.ceil(shield / 2)) { saidHalf = true; await scene([K("明明這麼難、這麼多……你為什麼不放棄？"), PG("不會就去圖書館學，學會了再回來算。我們才不會說「算了」！")]); }
    if (final && !saidLast && shieldLeft === 1) { saidLast = true; await scene([K("最後這一題……是創校以來最早被丟進來的，幾百年都沒人算完。"), PG("小魔數師，一起為它畫下句點吧！")]); }

    if (seal && !sealDone && mon) { sealDone = true; await runSeal(mon); if (aborted) return; drawHud(); }
    wrap.classList.remove("casting");
    // 題目：計算題用大字泡泡；應用題用寬面板（都在 .qstack 裡，完美詠唱條自動排在下方不重疊）
    const isWord = q.kind !== "calc";
    const revTag = q.fromReview ? icon("notebook", { size: 18, cls: "qrev", alt: "錯題本的題目" }) : null;
    bubble.replaceChildren(...(isWord ? [] : [revTag, mathText(q.text)].filter(Boolean)));
    bubble.classList.toggle("one", !isWord && visLen(q.text) <= 22);     // 真正短的算式不換行（不會在「＝ ？」前面斷開）
    wordPanel.hidden = !isWord;
    wordPanel.replaceChildren(...(isWord ? [el("div.wtext", {}, revTag, mathText(q.text))] : []));
    speakText = q.text;
    if (s.settings.voice) setTimeout(() => speak(q.text, s.settings.mute), 250);
    if (q.tut) { say(q.tut.text, true); glow(q.tut.glow); }
    else if (qi === 0 && !isWord && !q.prefix) {}             // 第一題：留著開場說明（練習、挑戰、特訓的說明）
    else if (qi > 0) say("");

    // 完美詠唱：計算題 4 秒、應用題 9 秒內答對（2026-11-26 使用者：保留，但不顯示時間條）
    const perfectSec = perfectSecFor(isWord, slowNext);   // 慢流發動過：這一題的完美詠唱時間多一倍
    slowNext = false;
    const t0 = performance.now();
    const result = await askOne(q);
    glow(null);
    if (aborted) return;
    const sec = (performance.now() - t0) / 1000;

    const hadReview = !!s.review[q.typeKey];
    // 第 12 批：回流（第一次選錯、第二次才選對）在戰鬥裡算打中，但學習紀錄（錯題本、熟練度、老師後台）照第一次選的記
    const firstOk = result.ok && result.firstWrong == null;
    if (firstOk) firstRight++;
    const firstPick = firstOk ? result.pick : result.firstWrong ?? result.pick;
    const rec = recordAnswer(s, q, firstOk, sec, firstPick);
    trackAnswer({ q, ok: firstOk, pick: firstPick ?? (result.timeout ? "逾時未答" : ""), mode, graduated: hadReview && !s.review[q.typeKey] });
    if (result.ok && !firstOk) wrongs.push(wrongItem(q, { pick: result.firstWrong, retried: true }));
    events.push(...rec.events);
    if (!tut) events.push(...petAnswer(s, q.branch, result.ok));      // 蛋長大、寵物得經驗
    if (rec.exp) { gained += rec.exp; floatText(wrap, `＋${rec.exp} 經驗`, "exp"); }

    if (result.ok) {
      right++; combo++; best = Math.max(best, combo);
      drawHud();                                 // 連擊數字答對的當下就跳，不等魔法放完
      if (combo % 5 === 0) stage.petHappy?.();   // 寵物：連擊每 5 下開心一次
      const perfect = !tut && sec <= perfectSec;
      const ult = !tut && energy >= 3;           // 數晶集滿：這一題答對自動放大招
      const comboTech = !tut && sub && combo % 3 === 0;          // 一般關卡只有 3 題：每連擊 3 下一次
      let tier = ult || comboTech ? 4 : Math.min(4, spellTier(combo) + (perfect ? 1 : 0));
      if (ult) { energy = 0; drawSkills(); }      // 數晶飛出去放大招：上面那排馬上變空
      else if (!tut) { energy = Math.min(3, energy + 1); if (energy === 3) setTimeout(() => say("數晶集滿了！下一題答對就放大招！"), 1800); }
      if (perfect) { floatText(wrap, "完美詠唱！", "exp"); gained += B.perfect.exp; }
      else if (!tut && !ult && useMagic("slow")) slowNext = true;   // 慢流（2026-11-26 沒有限時了）：答對但不夠快 → 下一題完美詠唱時間多一倍
      if (tier > spellTier(combo - 1)) setTimeout(() => sfx("combo"), 120);   // 連擊升級（魔法變強）
      sparks += 1 + tier;
      // 分身：連擊到 3 自動發動，這一下打兩格（王：多打掉一格護盾）
      const dbl = combo === B.autoMagic.doubleAtCombo && !ult && useMagic("double");
      sfx(`cast_${s.attr}`);
      bubble.textContent = "";
      wordPanel.hidden = true;
      wrap.classList.add("casting");          // 施法時題目和答案收起來（2026-11-26 使用者）
      if (q.math) {
        // 數學變魔法：先把算式變成光球（點畫面可以加速）
        canvas.onclick = () => stage.magic?.skip();
        await stage.mathMagic(q.math);
        canvas.onclick = null;
      }
      say(ult || comboTech || perfect ? "" : ["", "咒語成立！", "魔法變強了！", "大魔法！", "終極魔法！！"][tier]);
      if (ult) {
        // 數晶大招：專屬跳字（招式名）＋集氣、轟炸、光爆
        // 2026-12-01：招式名放在最上面（題目已經答完了，題目框先淡出讓位，招式名唸完再回來）
        wrap.classList.add("ulting"); setTimeout(() => wrap.classList.remove("ulting"), 1650);
        skillPop(wrap, ULT[s.attr]?.name ?? "數晶解放", "ult");
        sfx("combo"); setTimeout(() => sfx(`cast_${s.attr}`), 900);
        await stage.ultimate(magicLevel(s.lv), comboTech ? sub : null);
      } else {
        if (comboTech) { skillPop(wrap, comboName(s.attr, sub), "combo"); stage.flash(ATTRS[sub].color, 0.45, 0.35); }
        await stage.cast(tier, magicLevel(s.lv), q.branch, comboTech ? sub : null);
      }
      stage.setPage("happy", 1.6);
      sfx("hit");
      const crit = perfect || tier >= 3 || dbl || ult || comboTech;
      // 多段數字：魔法越強段數越多（第 1 級 2 段 … 第 4 級 5 段；分身多 2 段；組合技 6 段；大招 8 段）
      const segs = segmentsFor(tier, dbl, ult, comboTech);
      const hit = { tier, perfect, double: dbl, ult, comboTech: !!comboTech };
      if (boss) {
        const r = bossDamage(gradeId, shieldLeft, hit), was = bossPct;
        shieldLeft = r.shieldLeft;
        stage.damage(r.dmg, crit ? "crit" : "hit", segs, bossDrain(was, (100 * Math.max(0, shieldLeft)) / shield));
        stage.shake = 6;
        if (shieldLeft > 0) stage.flinch();
        if (shieldLeft <= 0) { stage.purify(); stage.petHappy?.(); if (!s.stars[`${gradeId}-boss`]) { restore = true; s.flags = { ...(s.flags ?? {}), restore: gradeId }; } }
      } else if (mon) {
        // 傷害（damage.js）：unit × 魔法等級 × 完美詠唱 × 隨機；分身兩倍；碎晶蟲第一下打在盾上只有一半；
        // 大招、組合技、或分給這隻的最後一題：一定打倒
        const { dmg, shieldHit } = monsterDamage({ unit: mon.unit ?? 50, hp: mon.hp, maxHp: mon.maxHp, qLeft: mon.qLeft }, { ...hit, shieldTrait: !!trait?.shield });
        mon.hp = Math.max(0, mon.hp - dmg);
        stage.damage(dmg, crit ? "crit" : "hit", segs);
        if (mon.hp <= 0) { stage.purify(); stage.petHappy?.(); }      // 打倒墨水怪：寵物開心
        else { stage.flinch(); if (shieldHit) { sfx("shatter"); say("水晶盾碎了！"); } }
      }
      if (stage.monster && stage.monster.state === "die" && (!boss || shieldLeft <= 0)) { const k = stage.monster.kind; s.dex = { ...(s.dex ?? {}), [k]: (s.dex?.[k] ?? 0) + 1 }; }   // 墨水圖鑑
      await settled();        // 特效散開、血條扣完（打倒的：散開了）才往下走
      if (restore) { restore = false; stage.restoreColor(() => setTimeout(() => sfx("restore"), 400)); }
      if (boss && shieldLeft <= 0) await wait(2300);        // 打倒王：等淨化演完
    } else {
      wrong++; combo = 0; q.missed = true;
      if (!exam && !tut && flags.shield) { flags.shield = false; sfx("tick"); skillPop(wrap, "護陣擋住了", "block"); stage.skillFx("shield"); }
      else if (!exam && !tut) { hp--; stage.hurt(() => { sfx("hurt"); drawHud(); }); }      // 撞到的那一刻才響、才掉心、連擊才斷
      else if (tut) sfx("hurt");
      if (exam || tut || hp === lastHp) drawHud();
      stage.setPage("worried", 3);
      // 2026-11-26 使用者：錯題講解不直接跳出來 → 記下來，戰鬥結束在結算畫面看；這裡只亮出正確答案一下
      wrongs.push(wrongItem(q, { pick: result.pick ?? null, timeout: result.timeout }));
      say(result.timeout ? `時間到了！答案是 ${q.answer}${q.unit ? " " + q.unit : ""}` : `答案是 ${q.answer}${q.unit ? " " + q.unit : ""}，戰鬥後可以看講解。`);
      if (!boss && mon && trait?.combo && mon.hp < mon.maxHp) { stage.damage(mon.maxHp - mon.hp, "heal"); mon.hp = mon.maxHp; say("散頁怪又黏回去了……要連續答對！"); }
      await wait(1300);
      // 自動魔法：剩 1 顆心＝回復；答錯過一次＝張開護陣擋下一次
      if (!exam && !tut && hp === 1 && maxHp(s.lv) > 1 && useMagic("heal")) { hp++; drawHud(); await wait(900); }
      if (!exam && !tut && hp > 0 && !flags.shield && useMagic("shield")) { flags.shield = true; await wait(900); }
      bubble.textContent = "";
      wordPanel.hidden = true;
      if (chal) break;                 // 挑戰模式：答錯就結束
    }
    if (!boss && mon && mon.state !== "die" && --mon.qLeft <= 0) { stage.purify(true); say("墨水怪縮回墨水裡了。"); await wait(420); }
    drawHud();
  }

  if (aborted) return;
  // 打贏了（淨化完、考核通過）：主角舉杖擺勝利姿勢、寵物開心，停一下再結算
  const won = !chal && hp > 0 && (!boss || shieldLeft <= 0) && (!exam || right >= B.exam.pass);
  if (won) { game.backHook = null; stage.win = true; stage.petHappy?.(); stage.setPage("happy", 1.6); await wait(1100); if (aborted) return; }
  running = false; stopSpeak(); game.backHook = null;
  if (game.save !== s) return;          // 打到一半被別台裝置登入（已登出、回標題）：這場不結算、不寫存檔
  s.flags = { ...(s.flags ?? {}), seenTrait: [...seenTrait] };
  if (!tut) s.energy = energy;          // 按了大招但沒用到：數晶還給你
  if (tut) {
    // 教學：經驗照算、錯題本照記；不給星星和晶幣，直接接劇情
    const ups = addExp(s, gained);
    s.flags = { ...(s.flags ?? {}), tutorial: true };
    writeSave(s);
    onEnd({ gradeId, mode, right, wrong, gained, ups, events });
    return;
  }
  // ── 結算 ──
  // 第一次在這座學院練習：拿到學院的寵物蛋（企劃書 8b.1）
  if (AC && giveEgg(s, practice.academy)) events.push({ kind: "eggGet", pet: practice.academy });
  let stars = 0, passed = false;
  if (exam) passed = right >= B.exam.pass;
  else stars = starsFor({ right, wrong, hp, cleared: !boss || shieldLeft <= 0 });   // 3、5 題要全對才 3 星；10 題可以錯 1 題；有打完至少 1 星
  // 學院練習（第 12 批「要精熟才算通過」）：記下來、畫在結算上的是單元星星（題數決定最多幾顆、第一次就選對才算）；
  //   經驗和晶幣照答對率給（rewardStars），短的練習拿到的獎勵不會變少
  let rewardStars = stars;
  if (prac && !practice.review) stars = practiceStars({ asked: right + wrong, firstRight, hp });
  const key = `${gradeId}-${boss ? "boss" : stageIdx + 1}`;
  let newBest = false;
  if (chal) { newBest = right > (s.challengeBest ?? 0); s.challengeBest = Math.max(s.challengeBest ?? 0, right); stars = 0; rewardStars = 0; }
  else if (prac) {
    // 學院練習：星星記在練習紀錄（不影響主線區域的進度）；每日委託「練習一次」
    const pk = `${practice.branch}-${practice.level}`;
    if (!practice.review) s.practice = { ...(s.practice ?? {}), [pk]: Math.max(s.practice?.[pk] ?? 0, stars) };
    const d = daily(s); d.practice = (d.practice ?? 0) + 1;
  } else if (!exam) s.stars[key] = Math.max(s.stars[key] ?? 0, stars);
  let bonus = rewardStars * EXP.star;
  if (exam && passed) { s.rank++; bonus += EXP.rankUp; }
  gained += bonus;
  const ups = addExp(s, gained);
  const coins = coinsFor({ mode: exam ? "exam" : chal ? "challenge" : prac ? "practice" : boss ? "boss" : "stage", stars: rewardStars, right, total });      // 題目越多、晶幣越多
  s.coins += coins;
  if (!prac && !chal) s.lastGrade = gradeId;
  writeSave(s);
  flushCloud(false);

  const firstClear = boss && stars > 0 && !(prevBossStars > 0);
  const missed = [...new Set(qs.slice(0, right + wrong).filter((q) => q.missed).map((q) => q.branch))];
  onEnd({ task: taskLog, gradeId, mode, stageIdx, practice, missed, wrongs, firstClear, newBest, best2: s.challengeBest, stars, passed, right, wrong, best, hp, sparks, gained, coins, ups, events, gentle: hp <= 0 && (s.mood >= 3 || gradeId === "g1" || gradeId === "g2") });

  // ── 解封印：動手（操作板）→ 魔法打出去 → 發現題（選擇題，答錯不扣魔力）──
  async function runSeal(mon) {
    wrap.classList.add("sealing");
    bubble.textContent = ""; wordPanel.hidden = true; answers.replaceChildren();
    say("");
    // 2026-12-01 使用者：能操作的地方與圖要盡量大 → 板子的寬固定算 384 格（手機上原本是 467 格），圖和把手都跟著放大約兩成、板子變高；
    //   螢幕太扁、板子會超出畫面時才把格數加回去
    const boardW = Math.max(384, Math.min(viewW, Math.ceil((130 * (wrap.clientWidth - 20)) / Math.max(120, wrap.clientHeight - 64))));
    const running_ = seal.run(wrap, { W: boardW, onHint: () => { sfx("tick"); stage.setPage("talk", 2.4); } });
    speakText = boardText() || speakText;           // 操作板打開：喇叭念操作板的說明
    if (s.settings.voice && speakText) setTimeout(() => speak(speakText, s.settings.mute), 250);
    window.__seal = running_;   // 開發用：在主控台操作操作板
    const res = await running_;
    if (aborted) return;
    wrap.classList.remove("sealing");
    // 做得越漂亮（沒用提示、步數少）魔法越強
    const tier = tierOf(res);
    sfx(`cast_${s.attr}`);
    wrap.classList.add("casting");
    say(["", "封印解開了！", "封印解開了！", "漂亮！一次就看出來了！", "完美！又快又準！"][tier]);
    if (tier >= 4) floatText(wrap, "完美詠唱！", "exp");
    await stage.cast(tier, magicLevel(s.lv), null);
    stage.setPage("happy", 1.6); sfx("hit");
    const dmg = Math.min(mon.hp - 1, Math.max(1, Math.round(mon.maxHp * (0.2 + tier * 0.06))));      // 解封印不會直接打倒，留給後面的題目
    if (dmg > 0) { mon.hp -= dmg; stage.damage(dmg, tier >= 3 ? "crit" : "hit", tier + 1); stage.flinch(); }
    await settled();
    wrap.classList.remove("casting");
    // 發現題：考有沒有看出來。答錯只會聽到頁頁的說明，不扣魔力、不算進連擊
    const found = [];
    const askPlain = async (dq) => {
      const order = dq.options.map((_, i) => i).sort(() => Math.random() - 0.5);
      wordPanel.hidden = false; bubble.textContent = "";
      wordPanel.replaceChildren(el("div.wtext", {}, dq.text));
      speakText = dq.text;
      answers.classList.add("wide");
      const r = await askOne({ options: order.map((i) => dq.options[i]), answer: dq.options[0], kind: "choice", tut: true, plain: true });
      const pick = dq.options.indexOf(r.pick);
      found.push({ q: dq.text, ok: r.ok, pick });
      if (r.ok) { say("答對了！"); sfx("good"); stage.setPage("happy", 1.4); await wait(900); }
      else { const tip = dq.tips[pick] || "再想想看。"; wordPanel.append(el("div.wtip", {}, "頁頁：" + tip)); sfx("tick"); stage.setPage("talk", 3); await wait(2200 + tip.length * 90); }
      answers.classList.remove("wide");
      return r.ok;
    };
    for (const dq of discoveryFor(seal.def)) {
      if (aborted) return;
      await askPlain(dq);
      if (dq.reason && !aborted) await askPlain(dq.reason);        // 「他說得對嗎」之後再問一句理由
    }
    wordPanel.hidden = true; say("");
    taskLog = { type: seal.def.type, board: seal.board, mode: seal.def.mode, code: seal.def.code, level: seal.def.level, ...res, tier, found };
    markSeal(s, gradeId, stageIdx, seal.board, tier, seal.def.level, res);
    if (found.every((f) => f.ok)) { gained += 10; floatText(wrap, "＋10 經驗", "exp"); }
    // 記在存檔裡（之後老師後台、研究用的紀錄從這裡來；雲端同步的欄位在第 8 批補上）
    s.taskLog = [...(s.taskLog ?? []).slice(-49), { at: Date.now(), grade: gradeId, stage: stageIdx, ...taskLog, traps: res.traps }];
  }

  // 結算「錯題講解」的一題：題目、答案、講解（分步驟）、相似題要用的題型（第 12 批）
  function wrongItem(q, extra) {
    return { text: q.text, answer: q.answer, unit: q.unit, explain: q.explain, steps: q.steps ?? null, branch: q.branch, typeKey: q.typeKey, grade: q.grade, kind: q.kind, id: q.id ?? null, ...extra };
  }

  // ── 一題：等玩家點答案 ──
  function askOne(q) {
    return new Promise((resolve) => {
      let done = false, firstWrong = null;
      answers.replaceChildren(...q.options.map((o, i) => {
        const txt = q.unit && q.kind === "word" ? `${o} ${q.unit}` : String(o);
        const vl = visLen(txt);
        const cls = vl > 20 ? ".xlong" : vl > 10 ? ".long" : "";
        return el(`button.btn.answer${cls}`, { "data-k": i + 1, "data-v": o, onclick: (e) => pickOpt(o, e.currentTarget) }, mathText(txt));
      }));
      let btns = [...answers.children];
      const key = (e) => { const n = Number(e.key); if (n >= 1 && n <= btns.length) btns[n - 1].click(); };
      addEventListener("keydown", key);
      function zap() {
        const wrongs = btns.filter((b) => b.dataset.v !== q.answer && !b.disabled);
        if (!wrongs.length) return false;
        const b = wrongs[Math.floor(Math.random() * wrongs.length)];
        b.disabled = true; b.classList.add("zapped");
        stage.addFx(stageFxStrike(), { x: 200, y: 206, speed: 3 });
        return true;
      }
      cur = { q, zap, done: () => done };
      drawSkills();
      // 自動魔法：想了 8 秒還沒選＝消去一個錯的選項；再 4 秒＝預知（說出第一步）
      const think = setTimeout(() => { if (!done && !aborted && !q.tut && useMagic("cut")) zap(); }, B.autoMagic.cutAfterSec * 1000);
      const think2 = setTimeout(() => { if (!done && !aborted && !q.tut && useMagic("hint")) say(`預知：${hintOf(q)}`); }, B.autoMagic.hintAfterSec * 1000);
      stage.walkTo(null);          // 不限時：怪物停在原地等

      function pickOpt(o, b) {
        if (done || b.disabled) return;
        const ok = o === q.answer;
        if (!ok && !q.plain && useMagic("retry")) {
          firstWrong = o;                     // 第 12 批：第一次選錯的要記下來（錯題本、熟練度）
          b.disabled = true; b.classList.add("wrong");
          say("回流！這題可以再選一次。");
          stage.setPage("worried", 1.6);
          sfx("tick");
          return;
        }
        btns.forEach((x) => { if (x.dataset.v === q.answer) x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        finish(ok, false, o);
      }
      function finish(ok, timeout, pick = null) {
        if (done) return;
        done = true;
        clearTimeout(think); clearTimeout(think2); drawSkills();
        removeEventListener("keydown", key);
        btns.forEach((x) => (x.disabled = true));
        resolve({ ok, timeout, pick, firstWrong });
      }
    });
  }

  // 教學：讓要按的地方發光
  function glow(what) {
    for (const n of [answers, hud]) n.classList.remove("tutglow");
    if (what === "answers") answers.classList.add("tutglow");
    else if (what === "combo") hud.classList.add("tutglow");
    comboBox.classList.toggle("tutglow", what === "combo");
  }

}

const stageFxStrike = () => strikeMod;
