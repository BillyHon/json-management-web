# JSON Management Web - 專案計劃

## 技術棧

- **Frontend**: Vite + React + TypeScript + Tailwind CSS
- **Backend**: Node.js + Hono + TypeScript
- **Database**: SQLite (via `better-sqlite3`)
- **Auth**: JWT (簡單認證)

## 專案結構 (Monorepo)

```
json-management-web/
├── client/                    # Frontend
│   ├── src/
│   │   ├── components/        # 共用組件
│   │   ├── pages/             # 頁面組件
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx  # JSON 檔案列表
│   │   │   └── Editor.tsx     # JSON 編輯器
│   │   ├── hooks/             # 自定義 hooks
│   │   ├── lib/               # API client, auth utils
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   └── tailwind.config.js
├── server/                    # Backend
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.ts        # 認證路由
│   │   │   └── files.ts       # JSON 檔案 CRUD 路由
│   │   ├── middleware/
│   │   │   └── auth.ts        # JWT 驗證中間件
│   │   ├── db/
│   │   │   └── index.ts       # SQLite 初始化 + schema
│   │   └── index.ts           # Hono app entry
│   └── tsconfig.json
└── package.json               # Workspace root
```

## Database Schema (SQLite)

### users 表

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| username | TEXT UNIQUE | 用戶名 |
| password_hash | TEXT | bcrypt 雜湊密碼 |
| created_at | DATETIME | 建立時間 |

### json_files 表

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| user_id | INTEGER FK | 關聯用戶 |
| name | TEXT | 檔案名稱 |
| content | TEXT | JSON 內容 |
| created_at | DATETIME | 建立時間 |
| updated_at | DATETIME | 更新時間 |

## API 設計

| Method | Endpoint | 說明 |
|--------|----------|------|
| POST | `/api/auth/register` | 註冊 |
| POST | `/api/auth/login` | 登入 |
| GET | `/api/files` | 列出用戶的所有 JSON 檔案 |
| GET | `/api/files/:id` | 取得單一檔案 |
| POST | `/api/files` | 建立新 JSON 檔案 |
| PUT | `/api/files/:id` | 更新 JSON 檔案 |
| DELETE | `/api/files/:id` | 刪除 JSON 檔案 |

## 前端頁面

| 路由 | 頁面 | 功能 |
|------|------|------|
| `/login` | 登入頁 | 用戶登入 |
| `/register` | 註冊頁 | 用戶註冊 |
| `/` | Dashboard | JSON 檔案列表、新增/刪除檔案 |
| `/editor/:id` | 編輯器 | JSON 編輯（含格式化、驗證、tree view）|

## 實作順序

1. 初始化 monorepo 結構 (package.json workspaces)
2. 設定 Server (Hono + SQLite + JWT auth)
3. 實作 Auth API (register/login)
4. 實作 JSON Files CRUD API
5. 設定 Client (Vite + React + Tailwind)
6. 實作登入/註冊頁面
7. 實作 Dashboard (檔案列表)
8. 實作 JSON Editor 頁面 (含格式化、驗證功能)
