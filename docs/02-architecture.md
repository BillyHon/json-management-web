# 02 - Architecture

## Stack

| Layer        | Technology                                        |
| ------------ | ------------------------------------------------- |
| Frontend     | Vite + React 19 + JavaScript (JSX) + Tailwind CSS |
| Backend      | Hono on Cloudflare Workers + D1                   |
| Database     | Cloudflare D1 (edge SQLite)                       |
| Auth         | `hono/jwt` HS256, `Authorization: Bearer` header  |
| Server state | TanStack Query                                    |
| UI state     | Local React state (`useState`) only               |
| Editor       | `@monaco-editor/react`                            |
| Validation   | AJV                                               |

The client and the Worker are built together in one project through
`@cloudflare/vite-plugin` (see `vite.config.js` + `wrangler.toml`), so the repo
uses a **single root `package.json`** instead of separate `client/` and
`server/` packages. This is an intentional deviation from the generic
recommended layout: the Cloudflare Vite plugin requires one unified build.

## Folder Structure

```
json-management-web/
├── index.html                # Vite SPA entry
├── vite.config.js            # Vite + Cloudflare Workers integration
├── wrangler.toml             # Worker / D1 / Assets config
├── package.json              # Single package (frontend + worker deps)
├── .npmrc                    # pnpm build-dependency allow list
├── docs/                     # This documentation set (English, numbered)
├── public/                   # Vite static assets
├── client/
│   └── src/
│       ├── components/
│       │   ├── ui/           # LoadingScreen
│       │   ├── layout/       # BrandLogo
│       │   └── common/       # DiffViewer, JsonTreeView, SchemaValidator,
│       │                     # FileEmptyState, SearchEmptyState
│       ├── hooks/            # useAuth, useFiles (TanStack Query wrappers)
│       ├── services/         # api.js (fetch + token), auth.js (API calls)
│       ├── utils/            # date.js helpers
│       ├── pages/            # Login, Register, Dashboard, EditorPage, Share
│       ├── App.jsx
│       └── main.jsx
└── server/
    ├── migrations/           # D1 SQL migrations (versioned schema)
    └── src/
        ├── index.js          # Hono app: mounts routes + middleware
        ├── routes/           # auth, files, versions, share (handlers)
        ├── middleware/       # auth.js (Bearer JWT verification)
        ├── models/           # users, files, versions (SQL access only)
        └── utils/            # password.js, token.js, response.js
```

## Request Flow

1. Browser loads the SPA from Worker static assets (`run_worker_first` only for `/api/*`).
2. API requests hit the Hono app; `/api/files/*` passes through `authMiddleware`.
3. Route handlers validate input, call `models/*` for parameterized SQL, and
   reply through `utils/response.js` helpers (`ok` / `created` / `fail`).

## Deviations from the global project guidelines

- **Database:** D1 (SQLite) instead of MySQL — the project is deployed on
  Cloudflare Workers, which cannot open raw MySQL connections without extra
  services. D1 is explicitly listed as an approved Cloudflare option in the
  infrastructure rules. (Approved by the user on 2026-12-08 review.)
- **Password hashing:** PBKDF2 via Web Crypto instead of bcrypt/argon2 —
  Workers has no native bcrypt/argon2 runtime support.
- **Package layout:** single root `package.json` (see above).
