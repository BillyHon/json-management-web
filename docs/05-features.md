# 05 - Features

Status legend: ✅ implemented, ⚠️ partial, ❌ not implemented.

## Account

- ✅ Register / login / logout with JWT (HS256, 7-day expiry)
- ✅ Bearer token stored in `localStorage`, attached by `services/api.js`
- ✅ Auto-redirect to `/login` on 401 (token cleared in `apiFetch`)

## File Management

- ✅ File list with client-side search (Dashboard)
- ✅ Create file (name + default `{}` content), navigate straight to editor
- ✅ Delete file (with `confirm()` dialog)
- ✅ Import local `.json` file into editor (validated before applying)
- ✅ Export current editor content as a downloadable `.json` file

## Editor

- ✅ Monaco JSON editor with autosave-on-demand (manual Save button)
- ✅ JSON tree view side panel (`@textea/json-viewer`)
- ✅ Schema validation panel (AJV) with error markers in the Monaco gutter
- ✅ Side panel tabs (History / Tree / Schema) and panel toggle, local state

## Version History & Diff

- ✅ A version snapshot is written on every create and every save
- ✅ History list (newest first, labeled Current / vN + timestamp)
- ✅ Diff view of any version vs current content (Monaco DiffEditor)

## Sharing

- ✅ Generate a random share token (UUID) per file, idempotent endpoint
- ✅ Public read-only page `/share/:token` (editor + tree view)
- ✅ Revoke sharing (token cleared, old links immediately 404)

## Not Implemented

- ❌ Collaborative / real-time editing
- ❌ Per-file schema persistence (schema lives only in the session UI)
- ❌ Password change / account deletion
- ❌ Rate limiting
