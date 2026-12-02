# A5 台灣社群線材經驗蒐集備註

## 結果與方法

- 搜尋及存取日：2026-12-02。
- 本批共收錄 5 筆，涵蓋 `qts`、`prusament`、`kexcelled`、`colormatrix` 4 個品牌；全部只作 `community` 證據，不建立或推算評分。
- 優先搜尋 19 個指定品牌，組合品牌英文名、中文名與「3D列印、線材、PLA、PETG、心得、實測、開箱、牽絲、受潮、台灣」，並使用 `site:youtube.com/watch`、`site:blogspot.com`、`site:vocus.cc` 等來源限制。
- 僅收錄能開啟的原始頁面；標題、日期、產品與逐字 `quote` 均由頁面可見文字核對。摘要為重新撰寫，未記錄個人姓名、帳號或聯絡資訊。
- QTS 與 DiMan 為廠商／商業網站內容，均標成 `author_type: vendor`，不能視為獨立評測。Kexcelled 項目雖早於 2021 年，但直接記錄在高雄課程中使用該牌 PLA，故保留並明示內容很簡短。

## robots.txt 檢查

每個實際收錄站點只檢查一次；以下規則在 2026-12-02 讀取。

| 站點 | robots.txt 結果 | 本批路徑判定 |
|---|---|---|
| `www.youtube.com` | `User-agent: *` 禁止 `/api/`、`/comment`、`/results` 等路徑，未禁止 `/watch`；未另列 GPTBot、ChatGPT-User 或 ClaudeBot。 | `/watch?v=HYWRv7oSyN0` 可用。 |
| `marsdiy.blogspot.com` | `User-agent: *` 禁止 `/search`、`/share-widget`，並 `Allow: /`；未另列三個 AI agent。 | 兩個文章路徑可用。 |
| `3dplearning.blogspot.com` | `User-agent: *` 禁止 `/search`、`/share-widget`，並 `Allow: /`；未另列三個 AI agent。 | 文章路徑可用。 |
| `diman.tw` | `User-agent: *` 允許 `/`，只禁止後台、購物車、結帳、訂單及內部端點等；未另列三個 AI agent。 | `/blogs/news/colormatrix3d-3d-printing-filaments-comparison` 可用。 |

`vocus.cc` 在本次存取工具中回報 robots 封鎖，因此沒有採用搜尋到的 Vocus 頁面。PTT、Mobile01、Medium、HackMD、Facebook、Dcard 與賣場評論依任務規則直接排除；Pixnet 候選也未採用。

## 未找到合格報告的優先品牌

「未找到」只代表本次沒有找到同時符合台灣來源、公開可讀、robots 許可、直接使用 FDM 線材及可逐字核對的報告，不代表品牌沒有人使用或產品表現不佳。

| brand_id | 搜尋詞嘗試 | 未收錄原因 |
|---|---|---|
| `bambu-lab` | `Bambu Lab 線材 PLA 心得 3D列印 台灣`、`拓竹 線材 實測`、`Bambu PLA site:youtube.com/watch` | 多為印表機開箱、AMS 或通路商品頁，無法確認實際使用的是 Bambu Lab 品牌線材。 |
| `sunlu` | `SUNLU 線材 PLA 心得 台灣`、`三綠 線材 實測`、`SUNLU PLA 列印 心得` | 合格台灣結果集中於 SUNLU 烘料機，不是 SUNLU 品牌 FDM 線材經驗。 |
| `elegoo` | `Elegoo filament 線材 3D列印 台灣`、`ELEGOO PLA 列印 心得` | 結果以印表機或光固化樹脂為主，未找到可核對的 FDM 線材使用報告。 |
| `creality` | `Creality 線材 PLA 心得 台灣`、`創想三維 線材 心得`、`Creality PLA 實測` | 多為印表機與乾燥盒內容，未具體評論同牌 FDM 線材。 |
| `atom` | `ATOM 線材 3D列印 心得 台灣`、`ATOM PLA 實測` | 找到的台灣文章主要評機器；「明燿」線材是另一品牌，未錯配成 ATOM。 |
| `onion3d` | `ONION3D 線材 心得 實測`、`ONION3D PLA 列印 心得` | 只有商品頁或店家對其他品牌設備的文章，沒有合格的 ONION3D 自有線材報告。 |
| `dayli` | `DAYLI 線材 3D列印 心得`、`大力 線材 實測`、`DAYLI PLA 列印 心得` | 只找到品牌官網與商品資訊，沒有公開使用報告。 |
| `ping` | `PING 線材 3D列印 心得 台灣`、`PING PLA 實測` | 搜尋結果以 PING 印表機、說明書與商品頁為主。 |
| `mastech` | `Mastech 線材 3D列印 心得`、`達億 線材 PLA 實測` | 結果以機器、操作指南與通路內容為主，沒有同牌線材實用經驗。 |
| `yinjiang` | `印匠 線材 3D列印 心得 實測`、`印匠 PLA 使用` | 找到印表機教學、商品頁及香港文章，沒有符合台灣來源與內容門檻的線材報告。 |
| `iwintech` | `IWinTech 線材 3D列印 心得`、`艾瑩 線材 實測` | 只有官方商品頁及規格介紹。 |
| `3dpw` | `3DPW 線材 3D列印 心得 實測`、`3DPW PLA PETG 使用` | 找到操作手冊、商品與舊討論索引，沒有可用的台灣個人或商店實測文。 |
| `jayo` | `JAYO 線材 心得 台灣 3D列印`、`JAYO PLA site:youtube.com/watch 台灣` | 未找到符合來源與內容門檻的台灣報告。 |
| `eryone` | `ERYONE 線材 心得 台灣 3D列印`、`Eryone PLA site:youtube.com/watch 台灣` | 結果為海外影片、品牌文章或賣場頁，沒有合格台灣來源。 |
| `overture` | `Overture 線材 心得 台灣 3D列印`、`Overture PLA 台灣 部落格 心得` | 結果為海外評測、論壇或非 3D 列印同名產品，沒有合格台灣來源。 |

## 已收錄項目的限制

- QTS 影片是品牌官方測試，摘要只轉述其示範結果；耐熱數值未在本批資料中另作獨立驗證。
- Prusament 直徑文章的 `±0.009 mm` 是作者查看該捲 QR 製程資料後的回報，不外推至所有批次。
- Prusament 皮帶張力計文章同時談到 Prusa 的設計邏輯；本項只摘要作者對 Prusament PETG 與可追溯製程資料的使用觀察。
- Kexcelled 文章只說「還不錯用」，沒有提供列印參數或具體缺陷，因此保留空的 `aspects`，不替作者補推品質細節。
- 彩家測試由商業數位製造網站發布，且包含品牌訪談；雖有實際列印參數與成品觀察，仍不是獨立消費者評測。
