# JSON Management Web

雲端 JSON 檔案管理工具，支援版本歷史、差異比較、Schema 驗證與公開分享連結。

部署於 Cloudflare Workers + D1（APAC 區域）：**https://json-management-web.honkwaishing.workers.dev**

詳細文件請見 [`docs/`](docs/)（01-overview ～ 08-changelog）。

---

## 功能

- **帳號系統** — 註冊 / 登入 / 登出（JWT Bearer Token，7 天有效）
- **JSON 檔案管理** — 建立、編輯、刪除、搜尋（Monaco Editor）
- **版本歷史** — 每次儲存自動記錄一個版本，可瀏覽歷史快照
- **差異比較** — 選取任意歷史版本，以 Monaco DiffEditor 顯示 diff
- **JSON Tree View** — 以樹狀結構視覺化 JSON 內容
- **Schema 驗證** — 貼入 JSON Schema，錯誤即時標示於 Monaco gutter
- **Import / Export** — 從本地載入 `.json` 檔案，或將當前內容匯出下載
- **公開分享** — 產生唯讀分享連結（`/share/:token`），可隨時撤銷

---

## 技術棧

| 層          | 技術                                     |
| ----------- | ---------------------------------------- |
| Frontend    | Vite + React + JavaScript + Tailwind CSS |
| Backend     | Hono + JavaScript（Cloudflare Workers）  |
| Database    | Cloudflare D1（edge SQLite）             |
| Auth        | `hono/jwt` + `Authorization: Bearer`     |
| Password    | PBKDF2（Web Crypto API）                 |
| Editor      | `@monaco-editor/react`                   |
| 伺服器狀態  | TanStack Query                           |
| UI 狀態     | React 本地狀態（useState）               |
| Schema 驗證 | AJV                                      |
| JSON 視圖   | `@textea/json-viewer`                    |

> 資料庫與密碼散列為平台限制的既定例外（Workers 無法使用 MySQL 直連與
> bcrypt/argon2），說明見 `docs/02-architecture.md` 與 `docs/07-known-issues.md`。

---

## 本地開發

### 前置需求

- Node.js 18+
- pnpm 9+

### 安裝與啟動

```bash
# 安裝依賴
pnpm install

# 設定本地環境變數（JWT_SECRET 為必填）
cp .dev.vars.example .dev.vars

# 套用本地 D1 資料庫 migration（首次執行一次即可）
pnpm db:migrate:local

# 啟動開發伺服器（前端 + Workers 一體）
pnpm dev
```

開發伺服器預設在 `http://localhost:5173`，API 路由（`/api/*`）由 Cloudflare
vite plugin 的 Workers 本地模擬處理，與前端同源。

---

## 部署至 Cloudflare

```bash
# 1. 登入 Cloudflare
npx wrangler login

# 2. 建立 D1 資料庫（首次部署一次）
npx wrangler d1 create json-management-db
# 將輸出的 database_id 填入 wrangler.toml

# 3. 套用遠端 DB migration
pnpm db:migrate:remote

# 4. 設定 production secret 後建置 + 部署
npx wrangler secret put JWT_SECRET --config dist/json_management/wrangler.json
pnpm run deploy
```

生產環境必須設定 `JWT_SECRET`，未設定時伺服器會直接回傳 500（不退回內建預設密鑰）。

---

## 常用指令

| 指令                     | 說明                     |
| ------------------------ | ------------------------ |
| `pnpm dev`               | 本地開發伺服器           |
| `pnpm run build`         | 建置前端 + Worker        |
| `pnpm run deploy`        | 建置並部署至 Cloudflare  |
| `pnpm db:migrate:local`  | 套用 migration 至本地 D1 |
| `pnpm db:migrate:remote` | 套用 migration 至遠端 D1 |

---

## 專案結構

```
json-management-web/
├── index.html                # Vite SPA 入口
├── vite.config.js            # Vite + Cloudflare Workers 整合
├── wrangler.toml             # Worker / D1 / Static Assets 設定
├── package.json              # 單一 package（前後端依賴合併）
├── docs/                     # 專案文件（英文、編號排序）
├── public/                   # Vite 靜態資源
├── client/
│   └── src/
│       ├── components/       # ui/、layout/、common/ 分類
│       ├── hooks/            # useAuth、useFiles（TanStack Query）
│       ├── services/         # api.js（Bearer fetch）、auth.js
│       ├── utils/            # date.js 等 helper
│       └── pages/            # Login、Register、Dashboard、EditorPage、Share
└── server/
    ├── migrations/           # D1 SQL migrations
    └── src/
        ├── routes/           # auth、files、versions、share（僅處理請求）
        ├── middleware/       # JWT Bearer auth middleware
        ├── models/           # users、files、versions（SQL 資料存取）
        └── utils/            # password、token、response helpers
```

---

## API 路由

僅使用 `GET` / `POST`；所有回應採 `{ success, data, message }` 標準格式。
完整說明見 `docs/04-api.md`。

| Method | Path                           | 說明                         |
| ------ | ------------------------------ | ---------------------------- |
| GET    | `/api/health`                  | 健康檢查                     |
| POST   | `/api/auth/register`           | 註冊（回傳 token + user）    |
| POST   | `/api/auth/login`              | 登入（回傳 token + user）    |
| POST   | `/api/auth/logout`             | 登出（JWT 為無狀態）         |
| GET    | `/api/auth/me`                 | 取得當前用戶（Bearer）       |
| GET    | `/api/files`                   | 列出我的檔案                 |
| GET    | `/api/files/:id`               | 取得單一檔案                 |
| POST   | `/api/files`                   | 建立新檔案                   |
| POST   | `/api/files/update`            | 更新內容（自動建立版本）     |
| POST   | `/api/files/delete`            | 刪除檔案                     |
| POST   | `/api/files/share`             | 產生分享 token               |
| POST   | `/api/files/unshare`           | 撤銷分享                     |
| GET    | `/api/files/:id/versions`      | 列出版本歷史                 |
| GET    | `/api/files/:id/versions/:vid` | 取得特定版本內容             |
| GET    | `/api/share/:token`            | 公開讀取分享檔案（無需登入） |
