# 03 - Database

Engine: Cloudflare D1 (SQLite dialect). Schema is managed through versioned
migration files in `server/migrations/` (`0001_initial.sql`).

## Tables

### users

| Column        | Type    | Notes                              |
| ------------- | ------- | ---------------------------------- |
| id            | INTEGER | PK, AUTOINCREMENT                  |
| username      | TEXT    | UNIQUE, NOT NULL                   |
| password_hash | TEXT    | `saltHex:hashHex` (PBKDF2-SHA256)  |
| created_at    | DATETIME| DEFAULT CURRENT_TIMESTAMP          |

### json_files

| Column      | Type     | Notes                                   |
| ----------- | -------- | --------------------------------------- |
| id          | INTEGER  | PK, AUTOINCREMENT                       |
| user_id     | INTEGER  | FK → users.id, NOT NULL                 |
| name        | TEXT     | NOT NULL                                |
| content     | TEXT     | JSON string, NOT NULL                   |
| share_token | TEXT     | UNIQUE, nullable (NULL = sharing off)   |
| created_at  | DATETIME | DEFAULT CURRENT_TIMESTAMP               |
| updated_at  | DATETIME | bumped on every content update          |

### json_file_versions

| Column     | Type     | Notes                          |
| ---------- | -------- | ------------------------------ |
| id         | INTEGER  | PK, AUTOINCREMENT              |
| file_id    | INTEGER  | FK → json_files.id, NOT NULL   |
| content    | TEXT     | full snapshot of the content   |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP      |

## Indexes

- `idx_json_files_user_id` on `json_files(user_id)`
- `idx_json_files_share_token` on `json_files(share_token)`
- `idx_json_file_versions_file_id` on `json_file_versions(file_id)`

## Notes

- Naming follows the conventions: plural snake_case tables, `id` PKs,
  `{table}_id` foreign keys, `created_at` / `updated_at` timestamps.
- Deletes are hard deletes (no `deleted_at` column): a file delete also removes
  its version rows in `models/files.js#deleteFile`.
- All queries are parameterized (`.bind()`), never string-interpolated.
