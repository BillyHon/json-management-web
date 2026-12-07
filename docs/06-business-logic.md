# 06 - Business Logic

## Password Hashing (PBKDF2)

`server/src/utils/password.js` stores `saltHex:hashHex` produced by
PBKDF2-SHA256 with 100,000 iterations via Web Crypto. bcrypt/argon2 are the
default guidance, but Cloudflare Workers has no runtime support for them, so
PBKDF2 is the approved substitute (user decision 2026-12-08). Verification uses
a timing-safe comparison.

## JWT Session

- HS256 token signed with `JWT_SECRET` (env var; requests fail loudly with 500
  if unconfigured — never falls back to a default secret).
- Payload: `{ sub: userId, username, exp }`, exp = now + 7 days.
- Sent as `Authorization: Bearer <token>`. The client keeps it in
  `localStorage` and clears it whenever the server answers `401`.
- Logout is stateless: the client discards the token; the server route exists
  only for symmetry. Tokens cannot be revoked server-side (known limitation).

## Duplicate Username

Registration relies on the `users.username` UNIQUE constraint
(`models/users.js#insertUser`) instead of a check-then-insert query, avoiding a
race condition. Constraint violation → `400 Username already taken`.

## Versioning

Every create and every successful update writes the full content into
`json_file_versions`. The list endpoint orders by `created_at DESC`; the first
row is presented as "Current". Versions are hard-deleted together with their
file.

## Share Links

- `POST /api/files/share` returns the existing token if present, otherwise
  generates `crypto.randomUUID()` and stores it on the file.
- Public read uses `findByShareToken`; revocation sets the column back to NULL,
  which invalidates old links immediately.
- Share endpoints are idempotent and always owner-scoped.

## Response Envelope

All handlers reply through `utils/response.js` (`ok`, `created`, `fail`) so the
client can rely on `{ success, data, message }` / `{ success, message, errors }`
and on correct status codes (200/201/400/401/404/500).

## Date Handling on the Client

D1 returns `CURRENT_TIMESTAMP` as UTC strings without a timezone marker.
`client/src/utils/date.js#parseServerDate` appends `Z` before `new Date()` so
browsers render the correct local time.
