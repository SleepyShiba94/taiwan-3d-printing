# 內容維護

所有資料在 `src/data/*.yaml`。改完執行 `npm run verify`（格式、建置、連結、測試）。

| 想做的事 | 做法 |
|---|---|
| 加入淘寶、天貓、蝦皮、京東等買家評價 | 見下方「匯入評價」 |
| 新增一則公開論壇或部落格評價 | 直接加到 `reviews.yaml`，必填 `quote`，再跑 `npm run data:quotes -- src/data/reviews.yaml` |
| 新增實體店 | `stores.yaml` 加一筆，再執行 `npm run data:stores` |
| 改寫自動整理的評價 | `review-notes.yaml` 以評價代號加上 `summary`、`sentiment`、`aspects`；不該收錄的寫 `null`。再執行 `node scripts/build-reviews.mjs` |
| 看哪些商店評價在等人閱讀 | 執行 `node scripts/build-reviews.mjs` 後開 `.cache/reviews-unread.json`。四星以下、提到缺點或規則讀不懂的評價不會自動顯示，寫進 `review-notes.yaml` 才會上架 |
| 移除不相關的店、合併重複的店 | `scripts/stores/blocklist.yaml`，再執行 `npm run data:stores`；每月更新也會套用 |
| 標誌不對、想指定或移除 | `src/data/logo-sites.yaml`（`none` 不使用、`image` 指定圖檔、`wrong_site` 網址不是這家店），再執行 `python scripts/fetch_logos.py` |
| 新增線上通路、替代方案、疑難排解 | `vendors.yaml`、`substitutes.yaml`、`troubleshooting.yaml` |
| 想買的東西對應哪種店 | `shopping.yaml` |
| 檢查連結失效與過期資料 | `npm run data:audit -- --out report.md`（每月自動執行，見 AUTOMATION.md） |
| 更新價格、課程、公司登記、NCC | 每週自動執行；手動用 `npm run data:prices` 等 |
| 審核會員模型與照片，處理被檢舉或含廣告的評價與留言 | 登入管理者帳號，開 `/admin/`。評價與留言平常直接公開，最近的內容列在同一頁，可一鍵下架 |
| 備份會員資料與模型 | `npm run backup`（線上資料加 `-- --remote`） |

## 匯入評價

淘寶、天貓、Reddit、知乎與 PTT 禁止自動讀取，所以由人閱讀、程式負責檢查與整理：

1. 複製 `scripts/templates/reviews.csv`，用 Excel 開啟，一位買家一列。
2. `summary` 用自己的話寫，120 字以內，保留負評與列印條件。同一賣場的不同買家用 `buyer_no` 1、2、3 區分，不要記買家名稱。
3. `quote` 只放一小句原文供日後核對，不會顯示在網站。
4. 檢查：`npm run reviews:import -- 我的檔案.csv`；沒問題再加 `--write`。

程式會擋下：未收錄的品牌、重複的評價、直接複製原文、個人資料、未來日期。網站會顯示「來源：淘寶買家評價」。

## 評價的規則

- 使用者經驗、獨立測試、媒體試用、廠商說法分開標示；廠商與賣家的說法不進統計。
- 少於 3 則不歸納；同一人對同一產品只收一則。
- 不收「業配式測評」：例如單一品牌拿 9.9 分、通篇規格與行銷語、沒有列印條件的文章。
