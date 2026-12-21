# Kalendar

**KMT Party + Calendar**，一個為《我竟然重生在國民派！？》做的行動版互動日曆。打開首頁看今天的日期，翻閱群俠錄、重播招式，或劃開卡包收集角色。長輩版會放大文字並減少動畫。

[Q 版](https://guomin-calendar.vercel.app/) · [寫實版](https://guomin-calendar.vercel.app/film.html) · [分集回顧](https://guomin-calendar.vercel.app/film.html#episodes) · [門派考試](https://guomin-calendar.vercel.app/#quiz)

## 在本機開啟

網站是靜態 HTML、CSS 和 JavaScript。使用 Python 3 在專案根目錄執行以下指令。

```sh
python3 -m http.server 8864 --bind 127.0.0.1 --directory dist
```

開啟 [Q 版首頁](http://127.0.0.1:8864/) 或 [寫實版首頁](http://127.0.0.1:8864/film.html)。同一網站的兩版共用瀏覽器的 localStorage，儲存收藏、徽章、最高分、音效與長輩版設定。不同裝置或網域的進度各自保存。

## 功能與資料

- **每日登場**　首頁日期旁的兩位角色每天依裝置的當地時間在午夜輪替。點日期可預覽其他日子的組合，點人物可看介紹與招式。
- **新集優先**　新集同步當天先排新角色，有空位再排同集回歸人物。通常優先排三天，超過六位新人就延長到每位都亮相。連續更新時會替前一集還沒登場的新人留位。特別卡不占名額。點首頁集數可直接回顧該集，Q 版與寫實版共用同一份排程。
- **群俠錄**　可按門派篩選。點頭像查看介紹，點招式直接播放原劇短片。部分角色按造型或職能暫稱。
- **分集回顧**　`#episodes` 開啟最新一集，`#episodes/10` 直接前往第 10 集。`dist/archive.js` 建立兩版和離線素材庫共用的場景索引。
- **拆包與卡冊**　支援滑鼠、觸控筆、手勢和一鍵拆包。Q 版使用 2D 特效，寫實版使用 WebGL。每包三張不同卡牌，至少有一張 SR 或 SSR。
- **門派考試**　每次隨機抽四題，答對三題取得徽章。每道題都有對應劇照、答案解說及可播放的片段。
- **集數更新**　`dist/data.js` 和 `dist/volume2.js` 收錄前 16 集。新內容從 `dist/releases.js` 追加，保留原本卡號和考試編號。

## 開發與測試

建議使用 Node.js 22.14 以上版本。字型檢查需在 PATH 中提供 FontTools 的 `ttx` 及 WOFF2 支援。手機版測試使用 Playwright Core、Chrome 與 Python 3。

```sh
npm ci
npm test
npm run smoke
```

| 指令 | 用途 |
| --- | --- |
| `npm run watch` | 使用 yt-dlp 單次比對播放清單及現有影片 ID |
| `node scripts/edition.mjs` | 更新兩版的入口檔和樣式、字型快取版本 |
| `node scripts/fonts.mjs` | 使用 pyftsubset 重建字型子集並檢查缺字 |
| `node scripts/export.mjs` | 在本機建立可搜尋的離線索引、CSV、JSON 和素材包 |

字型重建會從使用者的字型資料夾讀取 Noto Sans TC Bold、Black 及 Noto Serif TC Medium。擷取原片需 FFmpeg、ffprobe 及 cwebp。影片命名、素材整理、測試與部署詳見[新集同步流程](SYNC.md)。靜態網站的部署目錄為 `dist`。

## 素材來源

寫實版劇照與片段取自[《我竟然重生在國民派！？》播放清單](https://www.youtube.com/playlist?list=PLfeuEOwCMLvY)。Q 版使用配套插圖與像素素材。集名、簡介及部分動作名稱為日曆改編。網站所用的 Nunito、Noto Sans TC 和 Noto Serif TC 字型子集附有 [SIL Open Font License](dist/fonts/OFL.txt)。

本庫只收錄網站使用的短片與圖像。完整原片、編輯工作檔、匯出壓縮檔、裝置設定及部署識別碼均留在本機。
