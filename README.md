# 主恢復相簿收納師 Lord's Recovery Album Keeper

在自己的裝置上整理照片和影片的 PWA：找出相似與重複的照片／影片、把同一張臉歸成一群、輸入名字後搬進以名字命名的資料夾。
所有比對都在瀏覽器裏完成；只有使用者明確啟動 Google Drive 備份時，選定的照片和影片才會直接從瀏覽器上傳至個人 Drive。

- 線上（Cloudflare）：https://album-keeper.pages.dev/
- 線上（GitHub Pages）：https://isaiahovercomer.github.io/photo-tidy/

## 使用條件
- 可搬移檔案：Android 的 Chrome、Windows／Mac 的 Chrome 或 Edge（File System Access API）。
- 只能看建議：iPhone／iPad 的瀏覽器（不開放存取資料夾）。
- 影片：瀏覽器能解碼的格式（多為 mp4／webm／部分 mov）；HEVC 等不支援的會略過。

## 檔案
- `index.html`、`app.js`：頁面與全部邏輯（沒有建置步驟）。
- `vendor/face-api.js`、`models/`：人臉偵測與特徵模型（@vladmandic/face-api，MIT）。
- `church-scenes.js`：主恢復聚會行動 12 類分類、歷年同類對照與滄海桑田時光比對（v3.4.0）。
- `cache-resume.js`：從本機快取秒速還原相簿、解析快取鍵與重新連結原檔（v3.4.1）。
- `sw.js`、`manifest.webmanifest`、`icons/`、`og.png`：PWA 與連結預覽。

## 改版時
同時改 `app.js` 的 `VERSION` 和 `sw.js` 的 `CACHE`，並在 `CHANGELOG.md` 記一筆。

## 會建立的資料夾（在你選的資料夾底下）
- `_待刪除`：勾選要移走的相似照片／影片。檢查後自己刪除。
- `人物/名字`、`人物/合照`：依人臉分類。

## v3.0.0 功能與隱私

支援繁體中文、簡體中文和英文、本機智慧分類與搜尋、操作紀錄和時間點還原，以及選擇範圍的 Google Drive 備份。登入為選用；登入後操作的路徑、時間和摘要會同步到伺服器 D1，紀錄最多保留 50 次或 90 天。備份使用 Google 的 drive.file 權限，檔案直接傳送到 Google Drive，使用者需自行啟動備份。Google 及身分供應商仍會處理登入及備份所需資料。

本機模型包含 InsightFace 偵測與辨識模型（`models/insightface/`）、MobileNet 分類器（`models/classifier/`）及既有人臉模型（`models/`），透過本機 ONNX Runtime 執行；模型首次載入可能需要下載。

## Cloudflare 設定

`wrangler.toml` 綁定 D1 資料庫為 `DB`，部署前應建立自己的 D1 並套用 `migrations/`。以 Cloudflare 的環境變數或 secret 設定 `SESSION_SECRET`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`LINE_CHANNEL_ID`、`LINE_CHANNEL_SECRET`，以及選用的 `OWNER_EMAIL`。在各供應商設定 `/api/auth/google/callback`、`/api/auth/line/callback` 回呼網址。OAuth 未設定時仍可使用本機功能；Google Drive 授權可能過期，需重新連接。
