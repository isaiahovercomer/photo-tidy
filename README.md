# 相簿收納大師 Album Keeper

在自己的裝置上整理照片和影片的 PWA：找出相似與重複的照片／影片、把同一張臉歸成一群、輸入名字後搬進以名字命名的資料夾，並可選擇備份到自己的雲端。
所有比對都在瀏覽器裏完成；備份預設關閉，開啟後才會上傳。

- 線上（Cloudflare，含備份）：https://photo-tidy.pages.dev/
- 線上（GitHub Pages，無備份）：https://isaiahovercomer.github.io/photo-tidy/

## 使用條件
- 可搬移檔案：Android 的 Chrome、Windows／Mac 的 Chrome 或 Edge（File System Access API）。
- 只能看建議：iPhone／iPad 的瀏覽器（不開放存取資料夾）。
- 影片：瀏覽器能解碼的格式（多為 mp4／webm／部分 mov）；HEVC 等不支援的會略過。

## 檔案
- `index.html`、`app.js`：頁面與全部邏輯（沒有建置步驟）。
- `vendor/face-api.js`、`models/`：人臉偵測與特徵模型（@vladmandic/face-api，MIT）。
- `functions/api/backup.js`：Cloudflare Pages Function，備份寫入 R2（需鑰匙）。
- `sw.js`、`manifest.webmanifest`、`icons/`、`og.png`：PWA 與連結預覽。

## Cloudflare Pages 設定（備份用）
- R2 綁定：變數名 `BUCKET` → 儲存桶 `photo-tidy-backup`。
- 環境變數（加密）：`BACKUP_PASSWORD` → 與 App 裏輸入的備份鑰匙相同。

## 改版時
同時改 `app.js` 的 `VERSION` 和 `sw.js` 的 `CACHE`，並在 `CHANGELOG.md` 記一筆。

## 會建立的資料夾（在你選的資料夾底下）
- `_待刪除`：勾選要移走的相似照片／影片。檢查後自己刪除。
- `人物/名字`、`人物/合照`：依人臉分類。
