# CivicsMate — 2025 美國公民考試互動備考網站

**CivicsMate** 是一個專為 **USCIS 最新 2025 版美國入籍公民考試（M-1778, 09/25）** 與官方英文讀寫測驗設計的純前端互動網站。適應手機與電腦介面，支援 PWA 離線使用，並可透過 GitHub Actions 直接部署到 GitHub Pages。

**線上網站**：https://hohojia886.github.io/CivicsMate/

## 核心特色

- **最新 2025 官方 128 題公民題庫（含 65/20 特別考題）**
  - 逐字依據 USCIS `2025-Civics-Test-128-Questions-and-Answers.pdf`（M-1778, 09/25）建置，涵蓋 3 大主題、8 個官方細分類與所有 2025 最新修正細節。
  - 精準標記 20 題 **65/20 特別考題**（`*` 星號題）。
  - 支援 **繁體中文翻譯對照** 與一鍵切換 **「純英文擬真」模式**。
- **明確區分「學習模式」與「考試模式」**
  - **學習模式（Study Mode）**：預設直接攤開所有官方可接受英文答案與繁體中文翻譯，提供中英搜尋、分類／65-20／錯題／書籤篩選、TTS 語音朗讀與翻轉字卡。
  - **考試模式（Exam Mode）**：作答前隱藏答案，支援 **官方擬真口試模擬**（2025 標準版：至多 20 題，答對 12 題通過／答錯 9 題即停；65/20 版：至多 10 題，答對 6 題通過／答錯 5 題即停）與 **四選一測驗**，提供麥克風語音作答（自動相容降級）＋文字輸入模糊比對＋手動改判／自評。
- **官方英文讀寫（Reading & Writing）練習**
  - 收錄 USCIS 官方 Reading / Writing 字彙表（8 大分類，點字發音）與 70+ 句官方字彙練習句。
  - 完整還原官方「最多考 3 句、答對 1 句即通過」規則，並提供聽寫逐字差異比對（支援 `50`/`fifty`、`100`/`one hundred` 互通）。
- **動態官員與各州資料（預設紐約州 New York）**
  - 內建驗證至 `2026-12-29` 的聯邦官員與全美 **50 州＋DC＋5 屬地** 資料，預設套用 **紐約州（Albany、Kathy Hochul、Chuck Schumer、Kirsten Gillibrand、Grace Meng）**，可隨時一鍵切換其他州別。
  - 支援填寫自訂聯邦眾議員及手動覆寫任何聯邦／州官員姓名，並附上 USCIS、Senate、House 與 USA.gov 官方查核連結。
- **本機儲存（Client 端）與 JSON 備份**
  - 學習熟練度、自動錯題本、收藏書籤與模擬考紀錄皆儲存在瀏覽器本機 `localStorage`（不會上傳任何伺服器），並支援 **JSON 匯出／匯入**跨裝置備份。
- **跨裝置體驗與 PWA**
  - 手機採底部導覽列、安全區域留白與大按鈕；電腦採側邊欄與鍵盤快捷鍵。
  - 藏青 × 暖白 × 緋紅典雅配色，支援淺色／深色／跟隨系統模式，並可安裝為離線 PWA。

## 本地開發與測試

```bash
npm install
npm run dev      # 啟動開發伺服器
npm run test     # 執行 Vitest 單元測試（題庫完整性、考制、比對、聽寫、備份）
npm run build    # 型別檢查並建置 dist/ 靜態檔案
npm run preview  # 本機預覽正式建置
```

## 部署至 GitHub Pages

本專案已內建 `.github/workflows/deploy.yml`：

1. 將程式碼推送至 `main` 分支。
2. 前往 GitHub Repository 的 **Settings → Pages**，在 **Build and deployment → Source** 選擇 **GitHub Actions**。
3. 之後每次 push 到 `main` 都會自動執行測試、建置並發布至 GitHub Pages！

## 官方考題參考來源

- [USCIS — 2025 Civics Test](https://www.uscis.gov/citizenship-resource-center/naturalization-test-and-study-resources/2025-civics-test)
- [USCIS — 128 Civics Questions and Answers (M-1778)](https://www.uscis.gov/sites/default/files/document/questions-and-answers/2025-Civics-Test-128-Questions-and-Answers.pdf)
- [USCIS — Check for Test Updates](https://www.uscis.gov/citizenship/find-study-materials-and-resources/check-for-test-updates)
- [U.S. Senate — Senators](https://www.senate.gov/senators/)
- [U.S. House — Find Your Representative](https://www.house.gov/representatives/find-your-representative)
- [USA.gov — State Governors](https://www.usa.gov/state-governor)

> **免責聲明**：本網站為非官方學習輔助工具，與 USCIS 或美國政府無關。第 120 屆美國國會將於 2027 年 1 月 3 日就任，部分州長亦將於 2027 年 1 月換屆，面試前請務必至 USCIS 官方更新頁面再次核對現任官員姓名。

## 授權條款

詳見 [LICENSE](LICENSE)。
