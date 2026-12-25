# 部署指南

完整網站已在 2026-12-25 上線：https://taiwan-3d-printing.trail-lion1275.workers.dev 。之後推送到 `main` 就會自動部署，每週與每月的資料更新也一樣。更改正式設定時，修改 `wrangler.production.jsonc` 後執行 `gh secret set WRANGLER_PRODUCTION < wrangler.production.jsonc`。

| | 資訊網站 | 完整網站（資訊＋模型分享） |
|---|---|---|
| 平台 | GitHub Pages | Cloudflare Workers 免費方案 |
| 內容 | 評價、價格、採購、疑難排解、課程 | 左邊全部，加上會員、評論、模型上傳與下載、管理後台 |
| 部署 | 推送到 `main` 就自動部署 | 設定儲存庫變數 `SITE_URL` 之後，推送到 `main` 就自動部署 |
| 每月費用 | NT$0 | NT$0（在下列免費額度內） |

完整網站上線後，GitHub Pages 的每一頁會自動轉到新網址的同一頁（`scripts/redirects.mjs`）。把變數 `SITE_URL` 刪掉並重跑 Deploy，就會變回獨立的資訊網站。

## 免費額度（2026-12-22 查閱 developers.cloudflare.com）

- 靜態頁面：免費且不限次數。所有資訊頁都屬於這類，會員功能超量時仍可瀏覽。
- Worker（`/api/*`、`/models/*`、`/creators/*`）：每天 100,000 次、每次 10 ms CPU。
- D1：5 GB、每天讀 500 萬列、寫 10 萬列。超量時當天查詢會失敗，不會產生費用。
- R2：每月 10 GB 儲存、100 萬次寫入類操作、1,000 萬次讀取類操作免費；下載流量免費。R2 有綁付款方式，超過會收費，所以程式在 9 GB 時停止接受上傳（`STORAGE_LIMIT_BYTES`）。Worker 每天最多 100,000 次請求，也間接限制了 R2 的操作次數。
- 不要升級到付費方案：付費後 Worker 和 D1 超量會開始收費。

## 第一次部署完整網站

1. 登入：`npx wrangler login`，在瀏覽器按 Allow。
2. `cp wrangler.production.example.jsonc wrangler.production.jsonc`，填入現有 D1 的 id 與網址。這個檔案不進 git。
3. **備份**（唯讀）：`npm run backup -- --remote`，再執行 `node scripts/backup.mjs verify backups/<資料夾>`。備份含會員 Email，不可上傳到公開的地方；另外複製一份到別的硬碟。
4. **預演**：把備份還原到本機的空資料庫，套用 migrations，確認資料筆數與模型檔都在。
   ```
   mkdir preview-db && cp -r wrangler.jsonc migrations worker dist preview-db/
   node scripts/backup.mjs restore backups/<資料夾> --config preview-db/wrangler.jsonc
   npx wrangler d1 migrations apply model-commons-db --local -c preview-db/wrangler.jsonc
   ```
5. **升級資料庫**：`npx wrangler d1 migrations apply model-commons-db --remote -c wrangler.production.jsonc`。只新增資料表與欄位，每一條都可以重複執行到 0003；舊網站仍可繼續使用同一個資料庫。
6. **密鑰**：`npx wrangler secret put ADMIN_EMAIL -c wrangler.production.jsonc`；會員登入另需 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 或 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`。
   OAuth 回呼網址：`https://<網域>/api/auth/callback/google`、`/github`。
7. **部署**：`SITE_URL=https://<網域> npm run build`，再執行 `npx wrangler deploy -c wrangler.production.jsonc`。
8. 登入測試通過後，把 `AUTH_SIGNUP_ENABLED` 改為 `true` 再部署一次。改之前訪客可以瀏覽和下載，但不能登入。
9. **改成自動部署**：在 GitHub 儲存庫設定 secrets `CLOUDFLARE_API_TOKEN`（Cloudflare 的「Edit Cloudflare Workers」範本）、`WRANGLER_PRODUCTION`（整個 `wrangler.production.jsonc` 的內容），以及變數 `SITE_URL`。

正式環境**不可**設定 `DEV_LOGIN`。即使誤設，測試登入也只在 localhost 有效。

## 復原

- 資訊網站：`git revert` 後推送。V2 上線前的版本是標籤 `v1-final`。
- 完整網站的程式：`npx wrangler rollback -c wrangler.production.jsonc`。新資料表對舊程式沒有影響。原本的 `model-commons` 網站沒有更動，也可以繼續使用。
- 資料（7 天內）：`npx wrangler d1 time-travel restore model-commons-db --timestamp <時間> -c wrangler.production.jsonc`。這會蓋掉該時間之後的新資料，先備份再做。
- 資料（從備份）：建立新的 D1，改 `wrangler.production.jsonc` 的 id，執行 `node scripts/backup.mjs restore backups/<資料夾> --remote --yes`。工具拒絕寫入非空的資料庫；中斷後可直接重跑。

## 日常

- 每天看一次 `/admin/`：模型、含照片的列印成果、含連結的留言與評價要核准才會公開。
- 每月在電腦上執行一次 `npm run backup -- --remote`。檔案只會下載新增的部分。
