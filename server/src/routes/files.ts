import { Hono } from "hono";
import type { Bindings } from "../index";

export const fileRoutes = new Hono<{
  Bindings: Bindings;
  Variables: { userId: number };
}>();

fileRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const files = await c.env.DB.prepare(
    "SELECT id, name, updated_at FROM json_files WHERE user_id = ? ORDER BY updated_at DESC"
  )
    .bind(userId)
    .all();
  return c.json(files.results);
});

fileRoutes.get("/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  const file = await c.env.DB.prepare(
    "SELECT id, name, content, share_token, created_at, updated_at FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(id, userId)
    .first();
  if (!file) {
    return c.json({ message: "File not found" }, 404);
  }
  return c.json(file);
});

fileRoutes.post("/", async (c) => {
  const userId = c.get("userId");
  let body: { name?: string; content?: string };
  try {
    body = await c.req.json<{ name?: string; content?: string }>();
  } catch {
    return c.json({ message: "Invalid JSON body" }, 400);
  }
  if (!body.name) {
    return c.json({ message: "Name is required" }, 400);
  }
  const name = body.name;

  const fileContent = body.content ?? "{}";
  if (typeof fileContent !== "string") {
    return c.json({ message: "Content must be a string" }, 400);
  }
  try {
    JSON.parse(fileContent);
  } catch {
    return c.json({ message: "Content must be valid JSON" }, 400);
  }
  const result = await c.env.DB.prepare(
    "INSERT INTO json_files (user_id, name, content) VALUES (?, ?, ?)"
  )
    .bind(userId, name, fileContent)
    .run();

  const fileId = result.meta.last_row_id as number;

  await c.env.DB.prepare("INSERT INTO json_file_versions (file_id, content) VALUES (?, ?)")
    .bind(fileId, fileContent)
    .run();

  return c.json({ id: fileId, name, content: fileContent }, 201);
});

fileRoutes.put("/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");

  let body: { content?: unknown };
  try {
    body = await c.req.json<{ content?: unknown }>();
  } catch {
    return c.json({ message: "Invalid JSON body" }, 400);
  }
  if (typeof body.content !== "string") {
    return c.json({ message: "Content is required and must be a string" }, 400);
  }
  try {
    JSON.parse(body.content);
  } catch {
    return c.json({ message: "Content must be valid JSON" }, 400);
  }
  const content = body.content;

  const existing = await c.env.DB.prepare(
    "SELECT id FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(id, userId)
    .first();
  if (!existing) {
    return c.json({ message: "File not found" }, 404);
  }

  await c.env.DB.prepare(
    "UPDATE json_files SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
  )
    .bind(content, id)
    .run();

  await c.env.DB.prepare("INSERT INTO json_file_versions (file_id, content) VALUES (?, ?)")
    .bind(id, content)
    .run();

  return c.json({ message: "Updated" });
});

fileRoutes.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");

  const existing = await c.env.DB.prepare(
    "SELECT id FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(id, userId)
    .first();
  if (!existing) {
    return c.json({ message: "File not found" }, 404);
  }

  await c.env.DB.prepare("DELETE FROM json_file_versions WHERE file_id = ?")
    .bind(id)
    .run();
  await c.env.DB.prepare("DELETE FROM json_files WHERE id = ?").bind(id).run();

  return c.json({ message: "Deleted" });
});

fileRoutes.post("/:id/share", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");

  const file = await c.env.DB.prepare(
    "SELECT id, share_token FROM json_files WHERE id = ? AND user_id = ?"
  )
    .bind(id, userId)
    .first<{ id: number; share_token: string | null }>();
  if (!file) {
    return c.json({ message: "File not found" }, 404);
  }
  if (file.share_token) {
    return c.json({ share_token: file.share_token });
  }

  const token = crypto.randomUUID();
  await c.env.DB.prepare("UPDATE json_files SET share_token = ? WHERE id = ?")
    .bind(token, id)
    .run();

  return c.json({ share_token: token });
});

fileRoutes.delete("/:id/share", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");

  await c.env.DB.prepare(
    "UPDATE json_files SET share_token = NULL WHERE id = ? AND user_id = ?"
  )
    .bind(id, userId)
    .run();

  return c.json({ message: "Share revoked" });
});
