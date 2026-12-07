# 01 - Overview

JSON Management Web is a cloud-based tool for managing JSON files, deployed on
Cloudflare Workers + D1.

**Live URL:** https://json-management-web.honkwaishing.workers.dev

## Goals

- Provide a professional workspace for editing JSON (Monaco Editor)
- Keep a full version history per file with visual diff comparison
- Validate JSON against a JSON Schema (AJV)
- Share files publicly through revocable read-only links

## Current Feature Set (summary)

- Account system: register / login / logout (JWT Bearer, 7-day expiry)
- File CRUD with search, import/export local `.json` files
- Automatic version snapshots on every create/save
- Diff viewer between any historical version and the current content
- JSON tree view and live schema validation with Monaco gutter markers
- Public share links (`/share/:token`) with one-click revocation

See `05-features.md` for the detailed feature status.
