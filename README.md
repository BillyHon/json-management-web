# JSON Management Web

雲端 JSON 檔案管理工具，支援版本歷史、差異比較、Schema 驗證與公開分享連結。

部署於 Cloudflare Workers + D1（APAC 區域）：**https://json-management-web.honkwaishing.workers.dev**

---

## 功能

- **帳號系統** — 註冊 / 登入 / 登出（JWT + httpOnly Cookie，7 天有效）
- **JSON 檔案管理** — 建立、編輯、刪除、搜尋（Monaco Editor）
- **版本歷史** — 每次儲存自動記錄一個版本，可瀏覽歷史快照
- **差異比較** — 選取任意歷史版本，以 Monaco DiffEditor 顯示 diff；左右兩側各標示版本標籤（版本號 + 時間戳 / Current Version）
- **JSON Tree View** — 以樹狀結構視覺化 JSON 內容
- **Schema 驗證** — 貼入 JSON Schema，錯誤即時標示於 Monaco gutter
- **Import / Export** — 從本地載入 `.json` 檔案，或將當前內容匯出下載
- **公開分享** — 產生唯讀分享連結（`/share/:token`），可隨時撤銷

---

## 技術棧

| 層          | 技術                                     |
| ----------- | ---------------------------------------- |
| Frontend    | Vite + React + TypeScript + Tailwind CSS |
| Backend     | Hono + TypeScript（Cloudflare Workers）  |
| Database    | Cloudflare D1（edge SQLite）             |
| Auth        | `hono/jwt` + httpOnly Cookie             |
| Password    | PBKDF2（Web Crypto API）                 |
| Editor      | `@monaco-editor/react`                   |
| 伺服器狀態  | TanStack Query                           |
| UI 狀態     | Zustand                                  |
| Schema 驗證 | AJV                                      |
| JSON 視圖   | `@textea/json-viewer`                    |

---

## 本地開發

### 前置需求

- Node.js 18+
- pnpm 9+

### 安裝與啟動

```bash
# 安裝依賴
pnpm install

# 套用本地 D1 資料庫 migration（首次執行一次即可）
pnpm db:migrate:local

# 啟動開發伺服器（前端 + Workers 一體）
pnpm dev
```

開發伺服器預設在 `http://localhost:5173`，API 路由（`/api/*`）由 Cloudflare vite plugin 的 Workers 本地模擬處理，與前端同源。

---

## 部署至 Cloudflare

```bash
# 1. 登入 Cloudflare
pnpm --filter server exec -- wrangler login

# 2. 建立 D1 資料庫（首次部署一次）
pnpm --filter server exec -- wrangler d1 create json-management-db
# 將輸出的 database_id 填入 server/wrangler.toml

# 3. 套用遠端 DB migration
pnpm db:migrate:remote

# 4. 建置 + 部署
pnpm run deploy
```

### 環境變數（Cloudflare Secrets）

生產環境須設定 `JWT_SECRET`，否則退回 `dev-secret-change-in-production`：

```bash
pnpm --filter server exec -- wrangler secret put JWT_SECRET
```

---

## 常用指令

| 指令                     | 說明                     |
| ------------------------ | ------------------------ |
| `pnpm dev`               | 本地開發伺服器           |
| `pnpm run deploy`        | 建置並部署至 Cloudflare  |
| `pnpm db:migrate:local`  | 套用 migration 至本地 D1 |
| `pnpm db:migrate:remote` | 套用 migration 至遠端 D1 |

---

## 專案結構

```
json-management-web/
├── client/                   # React 前端
│   └── src/
│       ├── components/       # DiffViewer、JsonTreeView、SchemaValidator
│       ├── hooks/            # useAuth、useFiles（TanStack Query）
│       ├── lib/              # api.ts fetch wrapper、auth.ts helpers
│       ├── pages/            # Login、Register、Dashboard、EditorPage、Share
│       └── store/            # editorStore（Zustand）
└── server/                   # Cloudflare Workers（Hono）
    ├── migrations/           # D1 SQL migrations
    └── src/
        ├── db/               # PBKDF2 password helpers
        ├── middleware/       # JWT auth middleware
        └── routes/           # auth、files、versions、share
```

雲端 JSON 檔案管理工具，支援版本歷史、差異比較、Schema 驗證與公開分享連結。

部署於 Cloudflare Workers + D1（APAC 區域）：**https://json-management-web.honkwaishing.workers.dev**

---

## 功能

- **帳號系統** — 註冊 / 登入 / 登出（JWT + httpOnly Cookie，7 天有效）
- **JSON 檔案管理** — 建立、編輯、刪除、搜尋（Monaco Editor）
- **版本歷史** — 每次儲存自動記錄一個版本，可瀏覽歷史快照
- **差異比較** — 選取任意歷史版本，以 Monaco DiffEditor 顯示 diff；左右兩側各標示版本標籤（版本號 + 時間戳 / Current Version）
- **JSON Tree View** — 以樹狀結構視覺化 JSON 內容
- **Schema 驗證** — 貼入 JSON Schema，錯誤即時標示於 Monaco gutter
- **Import / Export** — 從本地載入 `.json` 檔案，或將當前內容匯出下載
- **公開分享** — 產生唯讀分享連結（`/share/:token`），可隨時撤銷

---

## 技術棧

| 層          | 技術                                     |
| ----------- | ---------------------------------------- |
| Frontend    | Vite + React + TypeScript + Tailwind CSS |
| Backend     | Hono + TypeScript（Cloudflare Workers）  |
| Database    | Cloudflare D1（edge SQLite）             |
| Auth        | `hono/jwt` + httpOnly Cookie             |
| Password    | PBKDF2（Web Crypto API）                 |
| Editor      | `@monaco-editor/react`                   |
| 伺服器狀態  | TanStack Query                           |
| UI 狀態     | Zustand                                  |
| Schema 驗證 | AJV                                      |
| JSON 視圖   | `@textea/json-viewer`                    |

---

## 本地開發

### 前置需求

- Node.js 18+
- pnpm 9+

### 安裝與啟動

```bash
# 安裝依賴
pnpm install

# 套用本地 D1 資料庫 migration（首次執行一次即可）
pnpm db:migrate:local

# 啟動開發伺服器（前端 + Workers 一體）
pnpm dev
```

開發伺服器預設在 `http://localhost:5173`，API 路由（`/api/*`）由 Workers 本地模擬處理。

---

## 部署至 Cloudflare

```bash
# 1. 登入 Cloudflare
pnpm --filter server exec -- wrangler login

# 2. 建立 D1 資料庫（首次部署一次）
pnpm --filter server exec -- wrangler d1 create json-management-db
# 將輸出的 database_id 填入 server/wrangler.toml

# 3. 套用遠端 DB migration
pnpm db:migrate:remote

# 4. 建置 + 部署
pnpm run deploy
```

### 環境變數（Cloudflare Secrets）

生產環境須設定 `JWT_SECRET`，否則退回 `dev-secret-change-in-production`：

```bash
pnpm --filter server exec -- wrangler secret put JWT_SECRET
```

---

## 常用指令

| 指令                     | 說明                     |
| ------------------------ | ------------------------ |
| `pnpm dev`               | 本地開發伺服器           |
| `pnpm run deploy`        | 建置並部署至 Cloudflare  |
| `pnpm db:migrate:local`  | 套用 migration 至本地 D1 |
| `pnpm db:migrate:remote` | 套用 migration 至遠端 D1 |

---

## 專案結構

```
json-management-web/
├── client/                     # React 前端
│   └── src/
│       ├── components/         # DiffViewer, JsonTreeView, SchemaValidator, ui/
│       ├── pages/              # Login, Register, Dashboard, EditorPage, Share
│       ├── hooks/              # useAuth, useFiles
│       ├── store/              # editorStore (Zustand)
│       └── lib/                # api.ts, auth.ts
├── server/                     # Cloudflare Workers (Hono)
│   ├── src/
│   │   ├── routes/             # auth, files, versions, share
│   │   ├── middleware/         # auth.ts (JWT cookie 驗證)
│   │   └── db/                 # D1 query helpers
│   ├── migrations/             # 0001_initial.sql
│   └── wrangler.toml
└── package.json                # pnpm workspace root
```

## API 路由

| Method | Path                           | 說明                         |
| ------ | ------------------------------ | ---------------------------- |
| POST   | `/api/auth/register`           | 註冊                         |
| POST   | `/api/auth/login`              | 登入                         |
| POST   | `/api/auth/logout`             | 登出                         |
| GET    | `/api/auth/me`                 | 取得當前用戶                 |
| GET    | `/api/files`                   | 列出我的檔案                 |
| POST   | `/api/files`                   | 建立新檔案                   |
| GET    | `/api/files/:id`               | 取得單一檔案                 |
| PUT    | `/api/files/:id`               | 更新內容（自動建立版本）     |
| DELETE | `/api/files/:id`               | 刪除檔案                     |
| POST   | `/api/files/:id/share`         | 產生分享 token               |
| DELETE | `/api/files/:id/share`         | 撤銷分享                     |
| GET    | `/api/files/:id/versions`      | 列出版本歷史                 |
| GET    | `/api/files/:id/versions/:vid` | 取得特定版本內容             |
| GET    | `/api/share/:token`            | 公開讀取分享檔案（無需登入） |
