# JSON Management Web - 專案計劃

## 技術棧

| 層級              | 技術                                     | 說明                                              |
| ----------------- | ---------------------------------------- | ------------------------------------------------- |
| Frontend          | Vite + React + TypeScript + Tailwind CSS | Cloudflare Pages 部署                             |
| Backend           | Hono + TypeScript                        | Cloudflare Workers 部署                           |
| Database          | Cloudflare D1 (edge SQLite)              | ⚠️ 非 `better-sqlite3`（不相容 Workers）          |
| Auth              | `hono/jwt` + httpOnly Cookie             | ⚠️ 非 `jsonwebtoken`（不相容 Workers Web Crypto） |
| Password          | `bcryptjs` (純 JS，cost factor 8)        | cost factor 不超過 10，避免 Workers CPU 超時      |
| Editor            | Monaco Editor (lazy import)              | ~2MB，需 lazy load 避免影響 LCP                   |
| State             | TanStack Query + Zustand                 | 伺服器狀態 + UI 狀態分離                          |
| Diff              | Monaco 內建 `DiffEditor`                 | 版本比較                                          |
| Tree View         | `@textea/json-viewer`                    | JSON 結構視覺化                                   |
| Schema Validation | `ajv`                                    | JSON Schema 驗證，錯誤顯示於 Monaco gutter        |
| Import/Export     | File API / Blob                          | 本地 `.json` 檔案讀寫                             |

## 專案結構 (Monorepo)

```
json-management-web/
├── client/                          # Cloudflare Pages
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                  # Button, Input, Modal 等基礎組件
│   │   │   ├── JsonEditor.tsx       # Monaco Editor 封裝
│   │   │   ├── JsonTreeView.tsx     # 樹狀視圖
│   │   │   ├── DiffViewer.tsx       # Monaco DiffEditor
│   │   │   └── SchemaValidator.tsx  # JSON Schema 驗證 UI
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx        # JSON 檔案列表
│   │   │   ├── Editor.tsx           # 主編輯頁
│   │   │   └── Share.tsx            # 唯讀分享頁 /share/:token
│   │   ├── hooks/
│   │   │   ├── useFiles.ts          # TanStack Query hooks
│   │   │   └── useEditor.ts
│   │   ├── store/
│   │   │   └── editorStore.ts       # Zustand store（UI 狀態）
│   │   ├── lib/
│   │   │   ├── api.ts               # fetch wrapper (credentials: include)
│   │   │   └── auth.ts              # auth utils
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts               # proxy /api → localhost:8787 (dev)
│   └── tailwind.config.js
├── server/                          # Cloudflare Workers
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.ts              # 認證路由
│   │   │   ├── files.ts             # JSON 檔案 CRUD 路由
│   │   │   ├── versions.ts          # 版本歷史路由
│   │   │   └── share.ts             # 公開分享端點
│   │   ├── middleware/
│   │   │   └── auth.ts              # JWT cookie 驗證中間件
│   │   ├── db/
│   │   │   ├── schema.sql           # D1 初始化 SQL
│   │   │   └── index.ts             # D1 query helpers
│   │   └── index.ts                 # Hono app entry + Bindings type
│   ├── wrangler.toml                # D1 binding, Workers routes
│   └── tsconfig.json
├── package.json                     # pnpm workspaces root
└── PLAN.md
```

## Database Schema (Cloudflare D1)

### users 表

| 欄位          | 類型                     | 說明              |
| ------------- | ------------------------ | ----------------- |
| id            | INTEGER PK AUTOINCREMENT | 自增 ID           |
| username      | TEXT UNIQUE NOT NULL     | 用戶名            |
| password_hash | TEXT NOT NULL            | bcryptjs 雜湊密碼 |
| created_at    | DATETIME                 | 建立時間          |

### json_files 表

| 欄位        | 類型                     | 說明                          |
| ----------- | ------------------------ | ----------------------------- |
| id          | INTEGER PK AUTOINCREMENT | 自增 ID                       |
| user_id     | INTEGER FK → users.id    | 關聯用戶                      |
| name        | TEXT NOT NULL            | 檔案名稱                      |
| content     | TEXT NOT NULL            | JSON 內容字串                 |
| share_token | TEXT UNIQUE              | 分享用 UUID token（nullable） |
| created_at  | DATETIME                 | 建立時間                      |
| updated_at  | DATETIME                 | 更新時間                      |

### json_file_versions 表

| 欄位       | 類型                       | 說明             |
| ---------- | -------------------------- | ---------------- |
| id         | INTEGER PK AUTOINCREMENT   | 自增 ID          |
| file_id    | INTEGER FK → json_files.id | 關聯檔案         |
| content    | TEXT NOT NULL              | 該版本 JSON 內容 |
| created_at | DATETIME                   | 版本建立時間     |

## API 設計

### Auth

| Method | Endpoint             | 說明                           |
| ------ | -------------------- | ------------------------------ |
| POST   | `/api/auth/register` | 註冊，成功後設 httpOnly cookie |
| POST   | `/api/auth/login`    | 登入，設 httpOnly cookie       |
| POST   | `/api/auth/logout`   | 登出，清除 cookie              |
| GET    | `/api/auth/me`       | 取得當前用戶資訊               |

### Files（需認證）

| Method | Endpoint               | 說明                                 |
| ------ | ---------------------- | ------------------------------------ |
| GET    | `/api/files`           | 列出所有檔案（id, name, updated_at） |
| GET    | `/api/files/:id`       | 取得單一檔案含完整 content           |
| POST   | `/api/files`           | 建立新檔案（同時建立第一個 version） |
| PUT    | `/api/files/:id`       | 更新內容（同時建立新 version）       |
| DELETE | `/api/files/:id`       | 刪除檔案及其所有 versions            |
| POST   | `/api/files/:id/share` | 生成 share_token                     |
| DELETE | `/api/files/:id/share` | 撤銷 share_token                     |

### Versions（需認證）

| Method | Endpoint                       | 說明             |
| ------ | ------------------------------ | ---------------- |
| GET    | `/api/files/:id/versions`      | 列出版本歷史清單 |
| GET    | `/api/files/:id/versions/:vid` | 取得特定版本內容 |

### Public Share

| Method | Endpoint            | 說明                           |
| ------ | ------------------- | ------------------------------ |
| GET    | `/api/share/:token` | 無需認證，取得分享內容（唯讀） |

## 前端頁面

| 路由            | 頁面      | 功能                                                                |
| --------------- | --------- | ------------------------------------------------------------------- |
| `/login`        | 登入頁    | 用戶登入                                                            |
| `/register`     | 註冊頁    | 用戶註冊                                                            |
| `/`             | Dashboard | JSON 檔案列表、搜尋、新增、刪除                                     |
| `/editor/:id`   | 編輯器    | Monaco 編輯 + Tree View + Schema 驗證 + Diff + 分享 + Import/Export |
| `/share/:token` | 分享頁    | 公開唯讀檢視（無需登入）                                            |

## 實作順序

### Phase 1 — 基礎設施

1. 初始化 `pnpm` monorepo（`package.json` workspaces）
2. 設定 `server/`（Hono + `wrangler.toml` + D1 binding）
3. 建立 `server/src/db/schema.sql`，執行 `wrangler d1 migrations apply --local`
4. 設定 `client/`（Vite + React + Tailwind + TanStack Query + Zustand）
5. 設定 `client/vite.config.ts` proxy：`/api` → `http://localhost:8787`

### Phase 2 — 認證系統

6. 實作 server auth routes（`register` / `login` / `logout` / `me`）
7. 實作 auth middleware（從 cookie 取 JWT，驗證後注入 user 至 context）
8. 實作 client Login / Register 頁面（TanStack Query mutation）

### Phase 3 — 核心 CRUD

9. 實作 server files routes（CRUD + 自動建立 version）
10. 實作 client Dashboard（檔案列表、搜尋、新增、刪除）
11. 實作 client Editor 基礎（Monaco Editor lazy import + 存檔）

### Phase 4 — 進階功能

12. **版本歷史 + Diff**：versions API + Monaco `DiffEditor` 組件
13. **Tree View**：`@textea/json-viewer` 與編輯器同步
14. **Schema Validation**：`ajv` 即時驗證，錯誤標示於 Monaco gutter
15. **Import / Export**：File API 讀取 `.json`，`Blob` 匯出下載
16. **Share Link**：生成 / 撤銷 token API + `/share/:token` 唯讀頁

### Phase 5 — 部署

17. 完善 `wrangler.toml`（Workers name、D1 binding、routes）
18. 設定 Cloudflare Pages build command（`pnpm --filter client build`）
19. 設定 Pages Functions proxy 或 Workers Routes 串接 `/api/*`
20. `wrangler d1 migrations apply --remote`（production DB migration）
21. `wrangler deploy` + Cloudflare Pages deploy
