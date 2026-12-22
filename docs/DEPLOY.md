# 部署指南

本機完成的 V2 **尚未部署**。以下步驟都需要站主自己決定與授權。

## 兩種版本

| | A. 只有資訊網站 | B. 完整網站（資訊＋模型分享） |
|---|---|---|
| 平台 | GitHub Pages（現有網址） | Cloudflare Workers 免費方案 |
| 內容 | 評價、價格、採購、疑難排解、課程 | A 的全部，加上模型上傳、下載、會員、審核 |
| 每月費用 | NT$0 | NT$0（在下列免費額度內） |
| 做法 | 把 `v2-integration` 合併並推送到 `main`，GitHub Actions 自動部署 | 見下方步驟 |

建議：選 B，並把 A 的網址保留成轉址或備援。自訂網域可選，不買也能用 `*.workers.dev`。

### B 的免費額度（2026-12-22 查閱 developers.cloudflare.com）

- 靜態頁面：免費且不限次數。所有資訊頁都屬於這類，會員功能超量時仍可瀏覽。
- Worker（`/api/*`、`/models/*`、`/creators/*`）：每天 100,000 次、每次 10 ms CPU。
- D1：5 GB、每天讀 500 萬列、寫 10 萬列。超量時當天查詢會失敗，不會產生費用。
- R2：每月 10 GB 儲存免費，下載流量免費；啟用 R2 需要綁付款方式。程式在 9 GB 時停止接受上傳（`STORAGE_LIMIT_BYTES`），避免產生費用。

## B 的部署步驟

1. **備份現有資料**（唯讀，不會改動線上資料）
   ```
   npx wrangler login
   cp wrangler.production.example.jsonc wrangler.production.jsonc   # 填入現有 D1 id 與網址；此檔不進 git
   npm run backup -- --remote
   node scripts/backup.mjs verify backups/<資料夾>
   ```
   工具可直接備份還沒升級的舊資料庫，包含資料列與模型檔。
2. **在本機預演**：把備份還原到一個空資料夾，執行 migrations，確認舊模型仍在，再處理線上資料庫。
   ```
   mkdir preview-db && cp -r wrangler.jsonc migrations preview-db/
   node scripts/backup.mjs restore backups/<資料夾> --config preview-db/wrangler.jsonc
   npx wrangler d1 migrations apply model-commons-db --local -c preview-db/wrangler.jsonc
   ```
3. **更新資料庫**（只新增資料表，不改也不刪舊資料）
   `npx wrangler d1 migrations apply model-commons-db --remote -c wrangler.production.jsonc`
   若舊資料庫沒有 migration 紀錄，會嘗試重跑 0000–0002：先看第 2 步預演的結果，必要時只執行 `0003_portal.sql`。
4. **設定密鑰**（不寫入檔案）
   `npx wrangler secret put ADMIN_EMAIL -c wrangler.production.jsonc`（管理者，也是舊模型的擁有者）
   會員登入另需 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` 或 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`。
   OAuth 回呼網址：`https://<網域>/api/auth/callback/google`、`/github`。
5. **建置並部署**
   `SITE_URL=https://<網域> npm run build`，再執行 `npx wrangler deploy -c wrangler.production.jsonc`
6. **先不公開**：保留 Cloudflare Access，或讓 `AUTH_SIGNUP_ENABLED` 維持 `false`。這時訪客可以瀏覽和下載，但不能註冊。
7. 檢查首頁、搜尋、一次完整的上傳→審核→下載→刪除，再把 `AUTH_SIGNUP_ENABLED` 改為 `true`。

正式環境**不可**設定 `DEV_LOGIN`。即使誤設，測試登入也只在 localhost 有效。

## 復原

- 程式：`npx wrangler rollback -c wrangler.production.jsonc`。新資料表對舊程式沒有影響。
- 資料：建立新的 D1，改 `wrangler.production.jsonc` 的 id，執行 `node scripts/backup.mjs restore backups/<資料夾> --remote --yes`。工具拒絕寫入非空的資料庫；中斷後可直接重跑。

## 公開前由站主確認

- `/policies/` 的條款、隱私與檢舉流程是草稿，請確認聯絡方式與內容，必要時請專業人士審閱。
- 每天查看 `/admin/` 的待審項目；模型、列印成果與線材評價都要核准才會公開。
