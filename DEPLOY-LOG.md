# Album Keeper 部署紀錄（DEPLOY-LOG）

| 日期時間（Asia/Taipei） | 版本 | 核准來源 | 分支與 Commit | 測試結果 | Production 部署 ID／網址 | 回滾目標（上一版） | D1 / R2 | 驗收實測 | 未驗證項目 |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-24 22:18 | v3.2.2 | Isaiah 明確核准（「全部修」） | `main` (`da5efcc`, PR #6 `fix/v3.2.2-audit-polish`) | 8 檔 30 項通過（含新增 `v322-audit-fixes.test.cjs` 14 項）；`node --check` 全過；`gitleaks` 0 外洩 | `ead77ee6` (`https://ead77ee6.album-keeper.pages.dev`) → `https://album-keeper.pages.dev/` | v3.2.1 `829e371e-31bb-4f7c-9682-ed76638b4013` (`https://829e371e.album-keeper.pages.dev`) | 無 migration，維持既有 D1（`album-keeper-db`）與 R2（`photo-tidy-backup`） | `/api/health` 回傳 `3.2.2`、`db:true`、`r2:true`；`/api/auth/config` 維持 `google:true`、`line:true`；Playwright 桌機 1440×900、手機 390×844 燈箱、AI 修圖工坊亮深色、簡中／英文切換通過（0 console error／0 pageerror） | iOS／Android 實機、Google Drive 真實上傳與 OAuth 登入流程、Windows PowerShell 實機執行 |
