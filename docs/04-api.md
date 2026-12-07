# 04 - API

Base URL: `/api`. Only `GET` and `POST` are used (per API design rules).

## Authentication

JWT (HS256, 7-day expiry) is sent in the request header:

```
Authorization: Bearer <token>
```

The token is returned by `POST /api/auth/register` and `POST /api/auth/login`.
All `/api/files/*` routes (including version routes) require a valid token;
`/api/share/:token` is public. Missing/invalid tokens return `401`.

## Response Envelope

Success:

```json
{ "success": true, "data": {}, "message": "optional" }
```

Error:

```json
{ "success": false, "message": "error text", "errors": [] }
```

Status codes: `200` ok, `201` created, `400` validation, `401` unauthenticated,
`404` not found, `500` server error (details never exposed to the client).

## Endpoints

| Method | Path                           | Auth | Description                                   |
| ------ | ------------------------------ | ---- | --------------------------------------------- |
| GET    | `/api/health`                  | –    | `{ status: "ok" }`                            |
| POST   | `/api/auth/register`           | –    | body `{ username, password }` → `{ token, user }` |
| POST   | `/api/auth/login`              | –    | body `{ username, password }` → `{ token, user }` |
| POST   | `/api/auth/logout`             | –    | JWT is stateless; real logout is client-side  |
| GET    | `/api/auth/me`                 | ✓    | current user `{ id, username }`               |
| GET    | `/api/files`                   | ✓    | list own files `[{ id, name, updated_at }]`   |
| GET    | `/api/files/:id`               | ✓    | single file with content + share_token        |
| POST   | `/api/files`                   | ✓    | body `{ name, content }` → `{ id, name, content }` |
| POST   | `/api/files/update`            | ✓    | body `{ id, content }`; also writes a version |
| POST   | `/api/files/delete`            | ✓    | body `{ id }`; removes file + its versions    |
| POST   | `/api/files/share`             | ✓    | body `{ id }` → `{ share_token }` (idempotent)|
| POST   | `/api/files/unshare`           | ✓    | body `{ id }`; clears share_token             |
| GET    | `/api/files/:id/versions`      | ✓    | `[{ id, created_at }]`, newest first          |
| GET    | `/api/files/:id/versions/:vid` | ✓    | `{ id, content, created_at }`                 |
| GET    | `/api/share/:token`            | –    | public read-only `{ name, content }`          |

## Validation Rules

- `username` and `password` required; password ≥ 6 characters; duplicate
  username → `400 Username already taken` (enforced by the UNIQUE constraint).
- `content` must be a string containing valid JSON (`JSON.parse` check).
- File operations are always scoped to the owner (`user_id` in WHERE clauses);
  other users' files behave as `404`.
