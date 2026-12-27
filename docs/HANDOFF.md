# 專案交接（water-sort-zen）

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- 產品：**倒水顏色分類 Water Sort**（9 人陪審團公投榜 #056）
- 資料夾／儲存庫／Pages 路徑：`water-sort-zen` → `https://peterkuo.github.io/water-sort-zen/`
- 定位：對標 Water Sort Puzzle / Ball Sort，移除每兩關長廣告與加管看廣告的痛點，提供 100% 純前端靜態、零廣告、免登入、離線即玩的療癒玻璃試管分類遊戲。
- 版本：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，介面 `#version` 顯示 `v001 · Beta`）。

## 使用者已確認的偏好、專案例外及原因
- 使用者於 2026-12-26 明確授權直接完成實作、驗收、本機 Git 首次提交、多語目錄名稱、交接文件、登記 Local 清單並釋放鎖。
- 嚴守「新 App 首發 GH 單線解耦」鐵律：本對話**不執行** `gh repo create`、不推送 GitHub、不修改 `webApps` 公開清單。
- 語言策略：完整 18 語系 UI 與 18 語系 `tools/directory-names.json` 皆已就位（`en` 與 `zh-TW` 精調，其餘 16 語系涵蓋全部操作字詞）。
- 分類屬性：(B) 通用益智遊戲，公開清單**不加** `data-region` 地區標記。
- 音訊政策（R020）：預設靜音（`sound: false`），僅在使用者主動切換開啟後才以 Web Audio API 合成柔和水滴／完成提示音，零外部音訊檔。
- 分享二分（R053）：成果／挑戰型遊戲，分享按鈕位於主畫面狀態列與過關結算視窗。

## 檔案分工、資料保存、版本與快取機制
- `index.html`：主頁面、狀態列、試管舞台、底部操控列、選關對話框、過關對話框、說明對話框與 `#toast`。
- `style.css`：無 `@import`／`url(` 純淨 CSS，溫潤紙感配色 `#f5f3ec`／`#345747`、玻璃試管與木塞封口動畫、支援 `prefers-reduced-motion` 與 `env(safe-area-inset-top)` 安全區間距。
- `engine.js`：零 DOM 純遊戲邏輯（12 色礦物色盤與幾何符號映射、倒水判定、A* 啟發式求解器與提示、6 關精選教學＋確定性可解關卡生成、`sanitizeSavedState` 防損毀自癒）。
- `app.js`：控制器、試管 SVG 符號繪製、拋物線倒水液柱動畫、鍵盤快捷鍵（`1-9`、`Z`、`H`、`R`）、`localStorage` 保存（鍵名 `water-sort-zen.language`、`water-sort-zen.state`）。
- `locales.js`：完整 18 語系字串表與 `getLabel()` 回退。
- `site.js`：雙快取 Service Worker 註冊、手動更新（僅 `!isAnimating && state.moves === 0` 時允許自動重載）、GoatCounter `/water-sort-zen/` 統計。
- `sw.js`：`webapp:<scope>:browser` 與 `webapp:<scope>:manual` 雙快取隔離，含 `./engine.js`。
- `download.js`、`versions.js`、`history/index.json`（首發 `[]`）。
- `offline.html`：由 `node tools/offline.mjs`／`prepare-preview.mjs` 產製之離線單檔（含 `engine.js`、`locales.js`、`version.js`、`app.js`、MIT 授權全文與白名單回饋連結）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 產生 `v001` 與 `offline.html`。
- 圖示 `icons/app-180.png`、`icons/app-192.png`、`icons/app-512.png` 由 `tools/icons.mjs` 原創生成（2×2 超採樣 SDF 玻璃試管 PNG）。
- 授權：MIT License（`© 2026 TaiOne`），零第三方套件與外部 CDN。詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-26 由 `webapp-kit` 最新範本建立，保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md`。
- 補齊 `feedback` 白名單連結、GoatCounter 隱私聲明、`Beta` 顯示格式、18 語系 `tools/directory-names.json`、安全區留白、`prefers-reduced-motion` 與防孤兒控件驗證。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 測試清單（`webapp-kit/catalog.local`）：已執行 `node tools/catalog.mjs --add water-sort-zen "Water Sort"` 登記完成；執行 `--refresh` 時因 `127.0.0.1:4417` 清單服務未啟動回傳 `fetch failed`，啟動服務後將自動讀取並顯示。
- GitHub 公開目錄（`webApps`）：**未發布，待 GH 發布員單線建倉、啟用 Pages、線上驗收並投遞 `directory-queue`。**

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
- 發布（交由 GH 發布員單線執行）：目標 `peterkuo/water-sort-zen`、`main` 根目錄、GitHub Pages、`https://peterkuo.github.io/water-sort-zen/`。

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 預期儲存庫：`https://github.com/peterkuo/water-sort-zen`（**尚未建立，待 GH 發布員處理**）
- 本機分支：`main`（已完成首次乾淨本機提交，無遠端 `origin`）
- 預期 Pages：`https://peterkuo.github.io/water-sort-zen/`（`main` / `/`）

## 如何查核線上版本與本機待發布內容
- 待 GH 發布員推送後，查核 `https://peterkuo.github.io/water-sort-zen/version.js` 與頁首 `v001 · Beta`、`offline.html` 下載、以及 `https://peterkuo.github.io/water-sort-zen/` 之 GoatCounter 請求（`p=/water-sort-zen/`）。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`site.js` 已配置 `https://taione.goatcounter.com/count?p=/water-sort-zen/&t=water-sort-zen&rnd=...`（模擬單元測試已通過；正式站後台尚未入帳）。
- Google Search Console：待首次上線後由發布流程或站主確認。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**20/20 PASS**（0 fail / 0 skipped）：涵蓋 18 語系完整性與 `directory-names.json` 驗證、離線單檔一致性與 MIT 授權、雙快取隔離、GoatCounter 路徑與隱私隔離、歷史封存安全隔離、無孤兒控件、`engine.js` 規則與第 1–20 關確定性可解與損毀狀態自癒。
- `webapp-kit/tools/stability-lint.mjs water-sort-zen`：**PASS（0 error, 0 warn）**。
- `webapp-kit/tools/stability-smoke.mjs water-sort-zen`：**PASS（5/5 gates）**。
- 無頭瀏覽器（Headless Edge/Chrome CDP）E2E 驗收腳本（測完已刪除）：**PASS**，涵蓋桌面 `1280×800` 與手機 `390×844` 無水平溢位、全可見互動控件 Hit-Test 通過與手機按鈕 ≥ 44×44px、`zh-TW`／`en`／`de`／`ar`（RTL）切換無溢位、完整通關第 1 關（彈出過關視窗並進第 2 關）、重置後一鍵撤銷還原、`+ 試管` 與重整還原、第 15 關 8 管雙排 RWD、`file://` 直接實開 `offline.html` 正常互動、0 `console.error`／`pageerror`／失敗請求。
- 視覺檢視：已實看桌面與手機實拍圖（含第 1 關與第 15 關雙排），已微調手機頁首保持單列不換行並優化試管間距與管口唇邊比例，重跑全套驗收通過。
- 實機待測：iPhone／iPad Safari 加入主畫面與安全區頂端清晰度、Android Chrome 安裝與觸控手感、主畫面手動更新與離線重開。

## 已知限制與下一步
- 轉正（移除 `Beta` 標記）前須通過 5 角色黑盒假人驗貨（Persona QA）。
- 極高關卡（10 色混雜）在最糟情況下若求解器達搜尋上限，提示會改採啟發式推薦合法移動；仍可隨時免費撤銷或 `+ 試管`。
- 下一步：由「GH 發布員」依單線佇列建立 `peterkuo/water-sort-zen`、推送 `main`、啟用 Pages、驗證線上站點並投遞 `directory-queue`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T16:06:03.999Z
- **GitHub 儲存庫**：https://github.com/peterkuo/water-sort-zen（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/water-sort-zen/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs water-sort-zen --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 底線修繕（2026-12-27）
- `style.css` 補齊全域 `[hidden] { display: none !important; }`（R105/R143）。
- `locales.js` 補齊其餘 15 語系（`ja`/`ko`/`es`/`pt`/`fr`/`de`/`it`/`ru`/`tr`/`ar`/`hi`/`bn`/`id`/`vi`/`th`）缺少的 13 個鍵（`subtitle`、`color0`–`color11`），共 195 筆。
