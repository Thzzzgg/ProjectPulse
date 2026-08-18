# ProjectPulse

全流程專案進度與地圖管理網站 — 每個專案在日本有固定地址，走過「銷售 → 交付 → 調試 → 售後」四個固定階段。首頁顯示專案狀態/進度卡片與全部專案彙總甘特圖，地圖總覽（位置/階段/進度/健康狀況）另外在「地圖」分頁，專案詳細頁用甘特圖管理任務時間軸與依賴關係，支援多人即時協作編輯。

## 技術棧

- **Next.js 15**（App Router）+ **React 18** + TypeScript
- **PostgreSQL** + **Prisma**
- **Socket.io**（自訂 Node server，與 Next.js 同一個 process/port）+ 樂觀鎖（`version` 欄位）做多人即時協作
- **Leaflet** / react-leaflet（日本地圖）＋ **Nominatim** 地址轉座標
- **gantt-task-react**（甘特圖）
- **TanStack Query**（資料快取／即時同步）

## 本機開發

需要 Docker（跑 Postgres）與 Node 20+。

```bash
docker compose up -d db
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

開啟 http://localhost:3000。

- `npm run dev` 會用 `tsx watch server.ts` 啟動自訂 server（Next.js + Socket.io 同一個 port）。
- `npm run db:seed` 會種入 9 筆真實日本地址的範例專案，涵蓋不同階段與健康狀況。
- Prisma Studio（瀏覽資料庫）：`npx prisma studio`

## Docker 正式建置

```bash
docker compose up -d --build
```

會自動：啟動 Postgres → 建置 app image（`next build` + 產生 Prisma Client）→ container 啟動時執行 `prisma migrate deploy` → 啟動 server。

首次啟動資料庫是空的，需另外種資料：

```bash
docker compose exec app npx prisma db seed
```

## 環境變數

複製 `.env.example` 為 `.env` 並依需要調整：

```
DATABASE_URL="postgresql://projectpulse:projectpulse@localhost:5432/projectpulse?schema=public"
PORT=3000
```

## 專案結構

```
server.ts                # 自訂 server：HTTP + Next.js + Socket.io
prisma/schema.prisma      # 資料模型
prisma/seed.ts            # 範例資料
src/app/                  # 頁面與 API routes
src/components/           # map / gantt / projects / realtime / layout 元件
src/lib/                  # 共用邏輯（健康狀況、進度計算、地址轉座標、稽核紀錄等）
src/hooks/                 # React Query hooks
```

## 介面版本切換（舊版 / 新版）

介面有兩套皮膚，右上角的切換鈕可以隨時對照：

- **舊版（classic）**：原本的 slate 儀表板樣式，完全沒有更動。
- **新版（editorial）**：Awwwards 風格改版 —— 圖紙質感的紙白底、大字標題、12 欄非對稱網格、以資料生成的現場座標圖卡片。

選擇存在 `pp-skin` cookie，`src/app/layout.tsx` 在 server 端讀取後寫進 `<html data-skin>`，所以第一次繪製就是正確版型，不會閃一下才切換。設計 token 與樣式集中在 `src/app/globals.css` 的 `:root[data-skin="editorial"]` 與 `@layer components` 內；共用元件透過 `useSkin()` / `useSurface()` 取得對應樣式。

新版有淺色與深色兩套（跟隨系統的 `prefers-color-scheme`），並宣告 `color-scheme: light dark`，
所以 Edge / Chrome 的「強制深色模式」不會把淺色版硬反轉；地圖圖磚與標記也會跟著切換。

> 注意：因為 layout 會讀 cookie，所有頁面都變成 server-rendered on demand（原本也依賴即時資料，實務上沒有差別）。

## 主要功能

- **首頁（專案總覽）**：卡片顯示每個專案的名稱、地址、目前階段、進度 %、健康狀況；下方是全部專案彙總甘特圖（每個專案一列，可展開/收合看四個階段，雙擊前往該專案詳細頁）。
- **地圖分頁**（`/map`）：Leaflet + 真實地理座標，標記顏色 = 健康狀況、圖示 = 目前階段、徽章 = 進度 %，點選彈出摘要卡並可一鍵前往詳細頁；地址尚未定位成功的專案會列在地圖角落，不會消失不見。
- **專案詳細頁**：四階段進度條、甘特圖（可拖曳改期、拖曳調整進度）、任務依賴關係管理（含循環相依檢查）、歷史紀錄時間軸、可編輯專案基本資料。
- **售後階段**：不算進度 %（「有事才有狀態」）。整體專案進度只取銷售/交付/調試三階段平均；售後改為事件/問題紀錄，每筆有待處理/已處理狀態，無待處理事項時健康狀況為正常、有任一筆待處理則為警告。
- **多人即時協作**：透過 Socket.io 廣播 + 樂觀鎖版本檢查；同時編輯衝突時明確提示「已被其他使用者更新」並自動載入最新資料，不會靜默覆蓋。
- **稽核歷史**：所有專案/階段/任務/依賴關係的新增、更新、刪除都會記錄前後差異，可在詳細頁查看。

## 已知限制 / 未來可加強

- 目前無登入/權限系統（內部信任網路使用）。
- Nominatim 為免費地理編碼服務，對不完整或少見地址可能不夠精確；失敗時可在編輯專案時改用手動輸入經緯度。
- 任務依賴關係目前僅視覺化＋循環檢查，尚未支援「移動前置任務自動連動後續任務」的關鍵路徑排程。
