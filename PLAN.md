# JSON Management Web — 技術設計文件

## 技術棧

| 層級          | 技術                                     | 說明                                           |
| ------------- | ---------------------------------------- | ---------------------------------------------- |
| Frontend      | Vite + React + TypeScript + Tailwind CSS | Cloudflare Workers Static Assets 服務          |
| Backend       | Hono + TypeScript                        | Cloudflare Workers 部署                        |
| Database      | Cloudflare D1（edge SQLite）             | 非 `better-sqlite3`（Workers 不相容）          |
| Auth          | `hono/jwt` + httpOnly Cookie             | 非 `jsonwebtoken`（不支援 Workers Web Crypto） |
| Password      | PBKDF2（Web Crypto API）                 | Workers 原生支援，無 CPU 超時風險              |
| Editor        | `@monaco-editor/react`                   | 封裝 Web Worker，Vite 免額外設定               |
| 伺服器狀態    | TanStack Query                           | 伺服器狀態管理與快取                           |
| UI 狀態       | Zustand                                  | Editor sidebar、active tab 等輕量 UI 狀態      |
| Diff          | Monaco 內建 `DiffEditor`                 | 版本比較視圖                                   |
| Tree View     | `@textea/json-viewer`                    | JSON 結構樹狀視覺化                            |
| Schema 驗證   | AJV                                      | JSON Schema 驗證，錯誤標示於 Monaco gutter     |
| Import/Export | File API / Blob                          | 本地 `.json` 讀寫                              |

---

## 專案結構（pnpm Monorepo）

```
json-management-web/
├── client/                         # React 前端（由 Workers Static Assets 服務）
│   ├── index.html
│   ├── vite.config.ts              # @cloudflare/vite-plugin，HMR + Workers 環境整合
│   └── src/
│       ├── App.tsx                 # 路由設定（React Router）
│       ├── main.tsx
│       ├── components/
│       │   ├── DiffViewer.tsx      # Monaco DiffEditor 封裝
│       │   ├── JsonTreeView.tsx    # @textea/json-viewer 封裝
│       │   └── SchemaValidator.tsx # AJV 驗證 + Monaco gutter 整合
│       ├── hooks/
│       │   ├── useAuth.ts          # useMe（取得當前用戶）
│       │   └── useFiles.ts         # TanStack Query hooks（CRUD + share + versions）
│       ├── lib/
│       │   ├── api.ts              # fetch wrapper（credentials: include，統一錯誤處理）
│       │   └── auth.ts             # login / register / logout / getMe helpers
│       ├── pages/
│       │   ├── Login.tsx
│       │   ├── Register.tsx
│       │   ├── Dashboard.tsx       # 檔案列表、搜尋、新增、刪除
│       │   ├── EditorPage.tsx      # 主編輯器（Monaco + Tree + Schema + Diff + Share）
│       │   └── Share.tsx           # 公開唯讀分享頁（/share/:token）
│       └── store/
│           └── editorStore.ts      # Zustand store（sidebarOpen, activeTab）
├── server/                         # Cloudflare Workers
│   ├── wrangler.toml               # Worker 名稱、D1 binding、static assets 設定
│   ├── migrations/
│   │   └── 0001_initial.sql        # 建立 users / json_files / json_file_versions 表
│   └── src/
│       ├── index.ts                # Hono app entry + Bindings type 定義
│       ├── db/
│       │   └── index.ts            # hashPassword / verifyPassword（PBKDF2）
│       ├── middleware/
│       │   └── auth.ts             # JWT cookie 驗證，注入 userId 至 context
│       └── routes/
│           ├── auth.ts             # POST /register /login /logout, GET /me
│           ├── files.ts            # CRUD + share token 生成 / 撤銷
│           ├── versions.ts         # 版本列表 / 特定版本內容
│           └── share.ts            # 公開讀取分享檔案（無需認證）
├── package.json                    # pnpm workspace root + deploy scripts
└── pnpm-workspace.yaml
```

> **注意：** 前端與後端共用同一個 Cloudflare Worker（Static Assets binding），所有請求同源，無需 CORS。

---

## Database Schema（Cloudflare D1）

### users

| 欄位          | 類型                               | 說明            |
| ------------- | ---------------------------------- | --------------- |
| id            | INTEGER PK AUTOINCREMENT           | 自增 ID         |
| username      | TEXT UNIQUE NOT NULL               | 用戶名          |
| password_hash | TEXT NOT NULL                      | PBKDF2 雜湊密碼 |
| created_at    | DATETIME DEFAULT CURRENT_TIMESTAMP | 建立時間        |

### json_files

| 欄位        | 類型                               | 說明                        |
| ----------- | ---------------------------------- | --------------------------- |
| id          | INTEGER PK AUTOINCREMENT           | 自增 ID                     |
| user_id     | INTEGER FK → users.id              | 關聯用戶                    |
| name        | TEXT NOT NULL                      | 檔案名稱                    |
| content     | TEXT NOT NULL                      | JSON 內容字串               |
| share_token | TEXT UNIQUE                        | 分享 UUID token（nullable） |
| created_at  | DATETIME DEFAULT CURRENT_TIMESTAMP | 建立時間                    |
| updated_at  | DATETIME DEFAULT CURRENT_TIMESTAMP | 更新時間                    |

### json_file_versions

| 欄位       | 類型                               | 說明             |
| ---------- | ---------------------------------- | ---------------- |
| id         | INTEGER PK AUTOINCREMENT           | 自增 ID          |
| file_id    | INTEGER FK → json_files.id         | 關聯檔案         |
| content    | TEXT NOT NULL                      | 該版本 JSON 內容 |
| created_at | DATETIME DEFAULT CURRENT_TIMESTAMP | 版本建立時間     |

**索引：** `idx_json_files_user_id`、`idx_json_files_share_token`、`idx_json_file_versions_file_id`

---

## API 路由

### Auth

| Method | Path                 | 說明                                      |
| ------ | -------------------- | ----------------------------------------- |
| POST   | `/api/auth/register` | 註冊（回傳用戶資訊 + 設 httpOnly cookie） |
| POST   | `/api/auth/login`    | 登入（設 httpOnly cookie，有效期 7 天）   |
| POST   | `/api/auth/logout`   | 登出（清除 cookie）                       |
| GET    | `/api/auth/me`       | 取得當前登入用戶                          |

### Files（需通過 auth middleware）

| Method | Path                           | 說明                                      |
| ------ | ------------------------------ | ----------------------------------------- |
| GET    | `/api/files`                   | 列出所有檔案（id, name, updated_at）      |
| POST   | `/api/files`                   | 建立新檔案（同時建立第一個版本）          |
| GET    | `/api/files/:id`               | 取得單一檔案含完整 content 與 share_token |
| PUT    | `/api/files/:id`               | 更新內容（同時插入新版本記錄）            |
| DELETE | `/api/files/:id`               | 刪除檔案及所有版本                        |
| POST   | `/api/files/:id/share`         | 生成 share_token                          |
| DELETE | `/api/files/:id/share`         | 撤銷 share_token                          |
| GET    | `/api/files/:id/versions`      | 列出版本歷史（id, created_at）            |
| GET    | `/api/files/:id/versions/:vid` | 取得特定版本內容                          |

### Public Share

| Method | Path                | 說明                                  |
| ------ | ------------------- | ------------------------------------- |
| GET    | `/api/share/:token` | 無需認證，回傳 name + content（唯讀） |

### Health

| Method | Path          | 說明     |
| ------ | ------------- | -------- |
| GET    | `/api/health` | 存活檢查 |

---

## 認證流程

```
Client                          Worker
  │─── POST /api/auth/login ──────▶│
  │                                │ 驗證密碼（PBKDF2）
  │                                │ sign JWT（HS256, 7天）
  │◀── Set-Cookie: token=<jwt> ────│
  │
  │─── GET /api/files（with cookie）▶│
  │                                 │ authMiddleware：
  │                                 │   getCookie → verify JWT
  │                                 │   注入 c.set("userId", sub)
  │◀── 200 files[] ─────────────────│
```

**JWT Secret：** 生產環境必須設定 `JWT_SECRET` Cloudflare Secret（否則退回 `dev-secret-change-in-production`）。

---

## 版本控制機制

- 每次 `PUT /api/files/:id`（儲存）自動向 `json_file_versions` 插入一筆記錄
- 建立新檔案時亦插入初始版本
- 前端可取得版本列表，選擇任一版本以 Monaco `DiffEditor` 比較差異
- 版本僅儲存 content 快照，不提供 rollback API（前端可手動複製貼上）

---

## 部署架構

```
https://json-management-web.honkwaishing.workers.dev
        │
        ▼
  Cloudflare Worker（json-management-web）
  ├── /api/*  →  Hono 路由處理
  └── /*      →  Static Assets（client/dist，SPA fallback）
        │
        ▼
  Cloudflare D1（json-management-db）
  Region: APAC
  ID: 490209dc-8e2b-4e6e-a713-e9a473a26825
```

### wrangler.toml 關鍵設定

```toml
name = "json-management-web"
main = "src/index.ts"
compatibility_date = "2026-06-01"

[[d1_databases]]
binding = "DB"
database_name = "json-management-db"
database_id = "490209dc-8e2b-4e6e-a713-e9a473a26825"

[assets]
directory = "../client/dist"
not_found_handling = "single-page-application"
binding = "ASSETS"
run_worker_first = ["/api/*"]
```

---

## 前端架構

### 路由（React Router）

| 路徑            | 頁面       | 守衛                |
| --------------- | ---------- | ------------------- |
| `/login`        | 登入       | 無守衛              |
| `/register`     | 註冊       | 無守衛              |
| `/`             | Dashboard  | 未登入導向 `/login` |
| `/editor/:id`   | 編輯器     | 未登入導向 `/login` |
| `/share/:token` | 分享唯讀頁 | 公開，無守衛        |
| `*`             | —          | 重定向至 `/`        |

### EditorPage 側邊欄功能分頁

| Tab     | 功能                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------- |
| History | 版本歷史列表，點選開啟 Monaco DiffViewer（左側顯示歷史版本號 + 時間，右側顯示 Current Version） |
| Tree    | JSON 結構樹狀視圖（`@textea/json-viewer`）                                                      |
| Schema  | JSON Schema 驗證（AJV），錯誤即時顯示於 gutter                                                  |

### 狀態管理

- **TanStack Query**：所有 API 資料（files list、file detail、versions）的快取、loading state、自動 invalidation；所有 hooks 定義於 `useFiles.ts` 與 `useAuth.ts`
- **Zustand**（`editorStore`）：`sidebarOpen`、`activeTab`，僅 UI 狀態，不持久化
- **React local state**：`content`（未儲存的編輯器內容）、`shareUrl`、`diffVersionId`、`importError`

## 技術棧

| 層級          | 技術                                     | 說明                                           |
| ------------- | ---------------------------------------- | ---------------------------------------------- |
| Frontend      | Vite + React + TypeScript + Tailwind CSS | Cloudflare Workers Static Assets 服務          |
| Backend       | Hono + TypeScript                        | Cloudflare Workers 部署                        |
| Database      | Cloudflare D1（edge SQLite）             | 非 `better-sqlite3`（Workers 不相容）          |
| Auth          | `hono/jwt` + httpOnly Cookie             | 非 `jsonwebtoken`（不支援 Workers Web Crypto） |
| Password      | PBKDF2（Web Crypto API）                 | Workers 原生支援，無 CPU 超時風險              |
| Editor        | `@monaco-editor/react`                   | 封裝 Web Worker，Vite 免額外設定               |
| 伺服器狀態    | TanStack Query                           | 伺服器狀態管理與快取                           |
| UI 狀態       | Zustand                                  | Editor sidebar、active tab 等輕量 UI 狀態      |
| Diff          | Monaco 內建 `DiffEditor`                 | 版本比較視圖                                   |
| Tree View     | `@textea/json-viewer`                    | JSON 結構樹狀視覺化                            |
| Schema 驗證   | AJV                                      | JSON Schema 驗證，錯誤標示於 Monaco gutter     |
| Import/Export | File API / Blob                          | 本地 `.json` 讀寫                              |

---

## 專案結構（pnpm Monorepo）

```
json-management-web/
├── client/                         # React 前端（由 Workers Static Assets 服務）
│   ├── index.html
│   ├── vite.config.ts              # @cloudflare/vite-plugin，HMR + Workers 環境整合
│   └── src/
│       ├── App.tsx                 # 路由設定（React Router）
│       ├── main.tsx
│       ├── components/
│       │   ├── DiffViewer.tsx      # Monaco DiffEditor 封裝
│       │   ├── JsonTreeView.tsx    # @textea/json-viewer 封裝
│       │   ├── SchemaValidator.tsx # AJV 驗證 + Monaco gutter 整合
│       │   └── ui/                 # 基礎 UI 元件（Button, Input, Modal…）
│       ├── hooks/
│       │   ├── useAuth.ts          # useMe（取得當前用戶）
│       │   └── useFiles.ts         # TanStack Query hooks（CRUD + share + versions）
│       ├── lib/
│       │   ├── api.ts              # fetch wrapper（credentials: include，統一錯誤處理）
│       │   └── auth.ts             # logout helper
│       ├── pages/
│       │   ├── Login.tsx
│       │   ├── Register.tsx
│       │   ├── Dashboard.tsx       # 檔案列表、搜尋、新增、刪除
│       │   ├── EditorPage.tsx      # 主編輯器（Monaco + Tree + Schema + Diff + Share）
│       │   └── Share.tsx           # 公開唯讀分享頁（/share/:token）
│       └── store/
│           └── editorStore.ts      # Zustand store（sidebarOpen, activeTab）
├── server/                         # Cloudflare Workers
│   ├── wrangler.toml               # Worker 名稱、D1 binding、static assets 設定
│   ├── migrations/
│   │   └── 0001_initial.sql        # 建立 users / json_files / json_file_versions 表
│   └── src/
│       ├── index.ts                # Hono app entry + Bindings type 定義
│       ├── db/
│       │   └── index.ts            # hashPassword / verifyPassword（PBKDF2）
│       ├── middleware/
│       │   └── auth.ts             # JWT cookie 驗證，注入 userId 至 context
│       └── routes/
│           ├── auth.ts             # POST /register /login /logout, GET /me
│           ├── files.ts            # CRUD + share token 生成 / 撤銷
│           ├── versions.ts         # 版本列表 / 特定版本內容
│           └── share.ts            # 公開讀取分享檔案（無需認證）
├── package.json                    # pnpm workspace root + deploy scripts
└── pnpm-workspace.yaml
```

---

## Database Schema（Cloudflare D1）

### users

| 欄位          | 類型                               | 說明            |
| ------------- | ---------------------------------- | --------------- |
| id            | INTEGER PK AUTOINCREMENT           | 自增 ID         |
| username      | TEXT UNIQUE NOT NULL               | 用戶名          |
| password_hash | TEXT NOT NULL                      | PBKDF2 雜湊密碼 |
| created_at    | DATETIME DEFAULT CURRENT_TIMESTAMP | 建立時間        |

### json_files

| 欄位        | 類型                               | 說明                        |
| ----------- | ---------------------------------- | --------------------------- |
| id          | INTEGER PK AUTOINCREMENT           | 自增 ID                     |
| user_id     | INTEGER FK → users.id              | 關聯用戶                    |
| name        | TEXT NOT NULL                      | 檔案名稱                    |
| content     | TEXT NOT NULL                      | JSON 內容字串               |
| share_token | TEXT UNIQUE                        | 分享 UUID token（nullable） |
| created_at  | DATETIME DEFAULT CURRENT_TIMESTAMP | 建立時間                    |
| updated_at  | DATETIME DEFAULT CURRENT_TIMESTAMP | 更新時間                    |

### json_file_versions

| 欄位       | 類型                               | 說明             |
| ---------- | ---------------------------------- | ---------------- |
| id         | INTEGER PK AUTOINCREMENT           | 自增 ID          |
| file_id    | INTEGER FK → json_files.id         | 關聯檔案         |
| content    | TEXT NOT NULL                      | 該版本 JSON 內容 |
| created_at | DATETIME DEFAULT CURRENT_TIMESTAMP | 版本建立時間     |

**索引：** `idx_json_files_user_id`、`idx_json_files_share_token`、`idx_json_file_versions_file_id`

---

## API 路由

### Auth

| Method | Path                 | 說明                                      |
| ------ | -------------------- | ----------------------------------------- |
| POST   | `/api/auth/register` | 註冊（回傳用戶資訊 + 設 httpOnly cookie） |
| POST   | `/api/auth/login`    | 登入（設 httpOnly cookie，有效期 7 天）   |
| POST   | `/api/auth/logout`   | 登出（清除 cookie）                       |
| GET    | `/api/auth/me`       | 取得當前登入用戶                          |

### Files（需通過 auth middleware）

| Method | Path                           | 說明                                      |
| ------ | ------------------------------ | ----------------------------------------- |
| GET    | `/api/files`                   | 列出所有檔案（id, name, updated_at）      |
| POST   | `/api/files`                   | 建立新檔案（同時建立第一個版本）          |
| GET    | `/api/files/:id`               | 取得單一檔案含完整 content 與 share_token |
| PUT    | `/api/files/:id`               | 更新內容（同時插入新版本記錄）            |
| DELETE | `/api/files/:id`               | 刪除檔案及所有版本                        |
| POST   | `/api/files/:id/share`         | 生成 share_token                          |
| DELETE | `/api/files/:id/share`         | 撤銷 share_token                          |
| GET    | `/api/files/:id/versions`      | 列出版本歷史（id, created_at）            |
| GET    | `/api/files/:id/versions/:vid` | 取得特定版本內容                          |

### Public Share

| Method | Path                | 說明                                  |
| ------ | ------------------- | ------------------------------------- |
| GET    | `/api/share/:token` | 無需認證，回傳 name + content（唯讀） |

---

## 認證流程

```
Client                          Worker
  │─── POST /api/auth/login ──────▶│
  │                                │ 驗證密碼（PBKDF2）
  │                                │ sign JWT（HS256, 7天）
  │◀── Set-Cookie: token=<jwt> ────│
  │
  │─── GET /api/files（with cookie）▶│
  │                                 │ authMiddleware：
  │                                 │   getCookie → verify JWT
  │                                 │   注入 c.set("userId", sub)
  │◀── 200 files[] ─────────────────│
```

**JWT Secret：** 生產環境必須設定 `JWT_SECRET` Cloudflare Secret（否則退回 `dev-secret-change-in-production`）。

---

## 版本控制機制

- 每次 `PUT /api/files/:id`（儲存）自動向 `json_file_versions` 插入一筆記錄
- 建立新檔案時亦插入初始版本
- 前端可取得版本列表，選擇任一版本以 Monaco `DiffEditor` 比較差異
- 版本僅儲存 content 快照，不提供 rollback API（前端可手動複製貼上）

---

## 部署架構

```
https://json-management-web.honkwaishing.workers.dev
        │
        ▼
  Cloudflare Worker（json-management-web）
  ├── /api/*  →  Hono 路由處理
  └── /*      →  Static Assets（client/dist，SPA fallback）
        │
        ▼
  Cloudflare D1（json-management-db）
  Region: APAC
  ID: 490209dc-8e2b-4e6e-a713-e9a473a26825
```

### wrangler.toml 關鍵設定

```toml
name = "json-management-web"
main = "src/index.ts"
compatibility_date = "2026-06-01"

[[d1_databases]]
binding = "DB"
database_name = "json-management-db"
database_id = "490209dc-8e2b-4e6e-a713-e9a473a26825"

[assets]
directory = "../client/dist"
not_found_handling = "single-page-application"
binding = "ASSETS"
run_worker_first = ["/api/*"]
```

---

## 前端架構

### 路由（React Router）

| 路徑            | 頁面       | 守衛                |
| --------------- | ---------- | ------------------- |
| `/login`        | 登入       | 已登入則導向 `/`    |
| `/register`     | 註冊       | 已登入則導向 `/`    |
| `/`             | Dashboard  | 未登入導向 `/login` |
| `/editor/:id`   | 編輯器     | 未登入導向 `/login` |
| `/share/:token` | 分享唯讀頁 | 公開，無守衛        |

### EditorPage 功能分頁

| Tab    | 功能                                           |
| ------ | ---------------------------------------------- |
| Editor | Monaco Editor（JSON 語法 highlight + 格式化）  |
| Tree   | JSON 結構樹狀視圖（`@textea/json-viewer`）     |
| Schema | JSON Schema 驗證（AJV），錯誤即時顯示於 gutter |

側邊欄（可收合）顯示版本歷史列表，點選可開啟 DiffViewer；diff 左右兩側分別標示版本號 + 時間戳與 Current Version。

### 狀態管理

- **TanStack Query**：所有 API 資料（files list、file detail、versions）的快取、loading state、自動 invalidation
- **Zustand**（`editorStore`）：`sidebarOpen`、`activeTab`，僅 UI 狀態，不持久化
- **React local state**：`content`（未儲存的編輯器內容）、`shareUrl`、`diffVersionId`、`importError`
