# 08 - Changelog

## 2026-12-08 — CLAUDE.md compliance refactor

- Converted the entire codebase from TypeScript to plain JavaScript
  (`.ts`/`.tsx` → `.js`/`.jsx`); removed `tsconfig.json`, `vite-env.d.ts`,
  `tsc -b` from the build script, and all `typescript` / `@types/*` deps.
- Renamed `vite.config.ts` → `vite.config.js`; `wrangler.toml` main entry
  → `server/src/index.js`.
- Auth switched from httpOnly cookie to `Authorization: Bearer <jwt>`;
  login/register now return `{ token, user }`.
- API restricted to `GET` / `POST` only:
  `PUT /api/files/:id` → `POST /api/files/update`,
  `DELETE /api/files/:id` → `POST /api/files/delete`,
  `POST /api/files/:id/share` → `POST /api/files/share`,
  `DELETE /api/files/:id/share` → `POST /api/files/unshare`.
- All endpoints now use the standard `{ success, data, message }` /
  `{ success, message, errors }` envelope with proper status codes.
- Removed Zustand; editor panel state moved to local `useState`.
- Server restructured into `routes/`, `middleware/`, `models/`, `utils/`
  (SQL isolated in models, password/token/response helpers in utils).
- Client restructured to `components/{ui,layout,common}`, `services/`,
  `utils/`, `hooks/`, `pages/`; repeated UI extracted into `BrandLogo`,
  `LoadingScreen`, `FileEmptyState`, `SearchEmptyState`.
- Created `docs/` (this folder) and updated `README.md`.
- Verified with a full production build and an end-to-end API smoke test
  (register → CRUD → versions → share → unshare → delete → 401/404 paths).

## Before 2026-12-08

- Initial scaffold, JSON editor with Monaco, versioning, diff viewer, schema
  validation, share links, D1 migrations, Cloudflare deployment
  (see git history: `ddf4d0a`…`cbbce00`).
