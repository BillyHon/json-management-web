import { Hono } from "hono";
import type { Bindings } from "../index";

export const versionRoutes = new Hono<{
  Bindings: Bindings;
  Variables: { userId: number };
}>();

versionRoutes.get("/:id/versions", async (c) => {
  const userId = c.get("userId");
  const fileId = c.req.param("id");

  const file = await c.env.DB.prepare(
    "SELECT id FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(fileId, userId)
    .first();
  if (!file) {
    return c.json({ message: "File not found" }, 404);
  }

  const versions = await c.env.DB.prepare(
    "SELECT id, created_at FROM json_file_versions WHERE file_id = ? ORDER BY created_at DESC"
  )
    .bind(fileId)
    .all();
  return c.json(versions.results);
});

versionRoutes.get("/:id/versions/:vid", async (c) => {
  const userId = c.get("userId");
  const fileId = c.req.param("id");
  const vid = c.req.param("vid");

  const file = await c.env.DB.prepare(
    "SELECT id FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(fileId, userId)
    .first();
  if (!file) {
    return c.json({ message: "File not found" }, 404);
  }

  const version = await c.env.DB.prepare(
    "SELECT id, content, created_at FROM json_file_versions WHERE id = ? AND file_id = ?"
  )
    .bind(vid, fileId)
    .first();
  if (!version) {
    return c.json({ message: "Version not found" }, 404);
  }
  return c.json(version);
});
