# 魔數學院

網頁像素小遊戲，數學學習主題。跟 `game/`、`unity/` 的《轉生成星星碎片的我》是不同的遊戲，素材也不共用。

線上版：https://mosu-academy.y8999y.workers.dev/math/ （推上 `main` 就自動部署）

## 文件看哪一份

| 想知道什麼 | 看這份 |
|---|---|
| 世界、角色、用詞（設定以這份為準） | [docs/世界觀.md](docs/世界觀.md) |
| 玩法、成長、畫面流程 | [docs/企劃書.md](docs/企劃書.md) |
| 動手操作的任務（操作板） | [docs/四年級素養任務企劃書.md](docs/四年級素養任務企劃書.md) |
| 介面長什麼樣、改過什麼 | [docs/介面設計規範.md](docs/介面設計規範.md) |
| 做到第幾批、接下來做什麼 | [docs/待辦與批次.md](docs/待辦與批次.md)、[docs/盤點-2026-12-02.md](docs/盤點-2026-12-02.md) |
| 生參考圖的提示詞 | [docs/美術提示詞.md](docs/美術提示詞.md) |
| 逐格重繪的規格和工具 | [art/2-草稿/v4-工具/做法.md](art/2-草稿/v4-工具/做法.md) |
| 給 GPT 的繪圖合作說明（含試畫題目） | [docs/交接-給GPT的繪圖合作說明.md](docs/交接-給GPT的繪圖合作說明.md) |
| 部署、教師後台、資料庫 | [docs/部署指南.md](docs/部署指南.md) |
| 早期怎麼做出來的（到 2026-11-26） | [docs/開發歷程摘要.md](docs/開發歷程摘要.md) |

## 怎麼開

在專案根目錄執行 `node server.mjs`，然後開 http://localhost:5173/math/ 。

- 網址加 `?mute` 不出聲（測試用）。
- 開發用：http://localhost:5173/math/dev/spells.html 同時播放五個屬性 × 四級魔法；加 `?t=0.6` 停在施法後第 0.6 秒，方便截圖比較。
- 開發用：http://localhost:5173/math/dev/mathmagic.html 「數學變魔法」演出：預設是加減乘除十二種情況，`?set=2` 是分數、小數、正負數、方程式、比例、四則、應用題、選擇題；一樣可以加 `?t=1.0`。
- 開發用：http://localhost:5173/math/dev/transition.html 按鈕播放五個屬性的戰鬥轉場（一般／王戰）；`?attr=ice&t=0.7`（加 `&boss`）停在第 0.7 秒。
- 主控台的 `__game` 可以看存檔、直接跳畫面，例如 `__game.go("battle", { grade: "jh", mode: "boss" })`。

目前做到第 12 批，進度看 docs/待辦與批次.md。

## 題庫工具

遊戲本身不用裝任何東西；整理題庫、測試、型別檢查的工具要先在 `math/` 底下跑一次 `npm install`。

| 指令（在 math/ 底下） | 做什麼 |
|---|---|
| `npm run extract` | 讀出原始題庫 → `data/questions/work/` |
| `npm run check` | 檢查改寫表：答案不變、數字不漏、沒有簡體字和中國用語、用詞符合世界觀 |
| `npm run build` | 先跑 check，再把改寫表合併成 `data/questions/built/<學年>.json`（遊戲讀這個） |
| `node tools/preview-hero.mjs out.png` | 見習魔數師預覽：女生／男生 × 各姿勢 × 五個屬性色，並檢查色數（上限 16） |
| `node tools/preview-sprites.mjs fx/ink-drop.js inkDropFrame 12 out.png` | 角色／怪物預覽（姿勢 × 時間），並檢查色數；`POSES=idle,talk` 換姿勢 |
| `node tools/test-generators.mjs` | 檢查計算題產生器：每個題型產生 2000 題，選項不重複、答案正確 |
| `npm run sim` | 共鳴儀式模擬：三種作答習慣下五種屬性各出現幾成（目標 15～25%） |
| `npm run typecheck` | 型別檢查（第一行有 `// @ts-check` 的檔案） |
| `npm test` | 數值、出題、存檔的自動測試（`tests/*.test.mjs`） |
| `npm run test:cloud` | 後台（Worker＋資料庫）測試 |
| `npm run test:e2e` | 整場遊戲測試：開本地雲端版，用無頭 Chrome 真的玩一遍 |
| `npm run verify:all` | 上面全部（推上去之前跑；GitHub 也會自動跑） |
| `npm run dev:cloud` | 本地雲端版（遊戲＋教師後台＋假的資料庫）http://localhost:8787/math/ |
| `npm run pack` | 先跑檢查，再打包給 Cloudflare 部署的 `dist/`（Cloudflare 自動部署就是跑這個） |
| `npm run offline` | 打包離線版：整個遊戲一個 html（`offline/`） |
| `npm run android` | 打包 Android 純軟體版（Capacitor，遊戲內建）：`app/android/dist/魔數學院.apk`、`.aab`；簽章金鑰在 `~/.mosu-build/android/`，要備份 |
| `npm run windows` | 打包 Windows 版（Electron）：`app/windows/dist/魔數學院-安裝-<版本>.exe`；`node app/windows/build.mjs --run` 直接開來看 |
| `npm run icons` | 重畫 App 圖示（`assets/app/`） |

戰鬥數值（怪物血量、傷害、完美詠唱秒數、晶幣、星星）都在 `src/balance.js`，只改數字就好，改完跑 `npm test`。

## 資料夾

```
math/
  index.html、style.css、manifest.json、privacy.html   遊戲入口、樣式、隱私權政策
  src/                 遊戲程式
    main.js              入口、切換畫面；balance.js、data.js 數值；save.js 存檔；changelog.js 給玩家看的更新內容
    scenes/              一個畫面一個檔（標題、大廳、學院、圖書館、商店、宿舍、結算…）
    battle/              戰鬥：流程、背景、魔法、數學變魔法、傷害
    questions/           出題（mid.js 中年級十個單元）；practice.js 是出題的總表
    tasks/               動手操作的任務，一塊操作板一個檔；meta.js 是名冊
    world/               大廳的委託、寶箱、對話框
  fx/                  程式畫的像素圖和特效：主角、寵物、怪物、王、NPC；spells/、ui/、loot/、hub/
    _drawn.js、art/    逐格手畫的主角和換裝、墨水怪、墨水大王、頁頁、寵物、院長：art/ 是圖（v4-工具/轉遊戲.py 產生，不要手改），_drawn.js 讓圖層動起來
  assets/              遊戲實際讀的圖（英文檔名）
    title/               標題頁的圖層（title-bg.js 疊起來、照時段換色）
    hub/                 大廳建築、地板；p/ 是小物件
    battle/、battle-hd/  戰鬥背景 back、mid、ground，依區域分（哪一區是像素圖看 src/battle/areabg.js）
    story/、app/         劇情圖、App 圖示
  data/                questions/ 題庫（raw 原檔 → work → rewrite 改寫 → built 遊戲讀的）、quiz/ 心理測驗
  worker/、admin/      雲端存檔的伺服器、教師後台
  app/                 Android、Windows 版的打包設定（node_modules、dist 不進 git）
  tests/、tools/、dev/ 自動測試、打包和題庫工具、開發用的檢查頁面
  art/                 美術的製作過程，遊戲不會讀
    1-參考原圖/          AI 產的參考圖，依 map、battle/<區域>、chars、opening 分
    2-草稿/              <名稱>-v4-look/ 一件一個。最外層＝正在畫、等使用者看、還沒接進遊戲的；接進遊戲後收進分類：
                         建築、小物件、角色、寵物、怪物、戰鬥背景、標題與劇情、室內（宿舍和商店裡面）、圖示
      v4-工具/             逐格重繪的工具；hd/、garden/ 是戰鬥背景的裁圖腳本和版面數字
    3-已通過/            接進遊戲那一版的存檔
    封存/                不再用的舊稿和舊圖，資料夾名稱前面加年月
  docs/                文件
    圖/<年-月>/          截圖和預覽圖，依年月放
    封存/                停用的文件
    教案參考/            別人的教案 PDF，只放在這台電腦
  dist/、offline/      打包的結果，隨時可重產，不進 git
```

## 放檔案的規則

1. **程式會讀到的路徑一律用英文**，文件可以用中文。
2. `data/questions/raw/` 只放下載的原檔，不改內容。要修題目就寫在轉換腳本或修正表裡，這樣重新下載也不會弄丟修改。
3. `data/questions/built/` 一律由 `tools/` 產生，不手改；改完腳本就重跑一次。
4. 每個外部來源（題庫、字型、音效）都要有 SOURCE.md，寫清楚網址、授權和下載日期。MIT 授權要保留原作者的版權聲明。
5. 美術流程：參考原圖 → `art/2-草稿/` → 使用者看過說通過 → 說「接進遊戲」才複製到 `assets/`，同時存一份到 `art/3-已通過/`。
6. 逐格重繪的資料夾只有手寫原稿和成品進 git；格線圖、對照圖、檢查結果能用 `v4-工具/` 重新產生，`art/2-草稿/.gitignore` 已經排除。工具只要寫件名，最外層和分類資料夾都會找，所以收進分類不用改指令；件名不能重複。
7. 不再用的圖搬到 `art/封存/`，停用的文件搬到 `docs/封存/`，不要留在原地。
8. 新的截圖、預覽圖放 `docs/圖/<年-月>/`，檔名後面加日期。
