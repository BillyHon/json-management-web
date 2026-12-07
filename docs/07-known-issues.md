# 07 - Known Issues & Limitations

## Security

- **Stateless JWT cannot be revoked early.** Logout only discards the client
  copy; a stolen token stays valid up to 7 days. Mitigation would need a
  blocklist (KV) or short-lived + refresh tokens.
- **Token in `localStorage`** (required by the Bearer design chosen on
  2026-12-08) is readable by injected scripts; the previous httpOnly-cookie
  setup was more XSS-resistant. No XSS input sanitization beyond React's own
  escaping is in place.
- **No rate limiting** on auth endpoints; brute-forcing passwords is only
  slowed by PBKDF2 cost on the server side.

## Deviations from CLAUDE.md (approved 2026-12-08)

- D1/SQLite instead of MySQL (Workers platform constraint; D1 is an approved
  Cloudflare option in the infrastructure rules).
- PBKDF2 (Web Crypto) instead of bcrypt/argon2 (no Workers runtime support).
- Single root `package.json` instead of separate `client/` + `server/` packages
  (required by the unified `@cloudflare/vite-plugin` build).

## Functional Gaps

- Version rows can collide: `created_at` has second granularity, so rapid saves
  may produce identical timestamps and unstable "newest first" ordering.
- Schema entered in the Schema panel is not persisted per file.
- Search is client-side over the loaded list only (no server-side search).
- Client bundle is one ~586 kB chunk (Monaco/ajv dominate); no code splitting
  yet — build prints a chunk-size warning.
- `pnpm dev` peer-dependency warnings for react/react-dom from third-party
  packages (informational, app runs fine).
