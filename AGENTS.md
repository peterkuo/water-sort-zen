# water-sort-zen 專案規則

此為獨立的 GitHub Pages 靜態 Web App（倒水顏色分類 / Water Sort，Top 100 公投榜 #056）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再依序閱讀 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 工作區。
- 收尾時更新 `docs/HANDOFF.md` 與 `docs/KNOWLEDGE.md`，依共用庫 `docs/LOCKING.md` 釋放專案鎖。

## 本專案特有規格與決策

- **類別歸屬**：(B) 文化／通用益智遊戲（不標記硬地區限定 `data-region`），全 18 語系開放。
- **首發狀態標記**：`v001 · Beta`（`version.js` 嚴守 `const RELEASE = 'v001';` 格式以相容 Service Worker 與封存檢查，畫面 `#version` 顯示 `v001 · Beta`）。轉正式版前須通過 5 角色黑盒假人驗貨（Persona QA）。
- **核心體驗紅線**：零廣告、免登入、零後端、純靜態離線可用。免費提供無限撤銷（含誤按重置後撤銷）、免費最多 +2 支空試管、色盲友善幾何符號（預設開啟）與柔和預設靜音的 Web Audio 音效（R020）。
- **分享二分（R053）**：屬互動／挑戰型遊戲，分享按鈕位於主畫面狀態列與過關結算視窗，複製純文字摘要（不含私人資料）。
- **統計路徑**：GoatCounter `https://taione.goatcounter.com/count`，固定路徑 `/water-sort-zen/`，僅限正式站 `https://peterkuo.github.io/water-sort-zen/` 連線頂層瀏覽觸發一次。
