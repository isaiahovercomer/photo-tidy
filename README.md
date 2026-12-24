# 照片整理小幫手 Photo Tidy

在自己的裝置上整理照片的 PWA：找出相似照片、把同一張臉歸成一群、輸入名字後搬進以名字命名的資料夾。
照片不上傳；所有比對都在瀏覽器裏完成。

## 使用條件
- **可搬移檔案**：Android 的 Chrome、Windows／Mac 的 Chrome 或 Edge（File System Access API）。
- **只能看建議**：iPhone／iPad 的瀏覽器（不開放存取資料夾）。
- 必須用 HTTPS 開啟（GitHub Pages 即可），而且要是瀏覽器直接開啟的頁面，不能包在別的網頁裏。

## 檔案
- `index.html`、`app.js`：頁面與全部邏輯（沒有建置步驟）。
- `vendor/face-api.js`、`models/`：人臉偵測與特徵模型（@vladmandic/face-api，MIT）。
- `sw.js`、`manifest.webmanifest`、`icons/`、`og.png`：PWA 與連結預覽。
- 改版時：同時改 `app.js` 的 `VERSION` 和 `sw.js` 的 `CACHE`，並在 `CHANGELOG.md` 記一筆。

## 會建立的資料夾（在你選的資料夾底下）
- `_待刪除`：勾選要移走的相似照片。檢查後自己刪除。
- `人物/名字`、`人物/合照`：依人臉分類的照片。
