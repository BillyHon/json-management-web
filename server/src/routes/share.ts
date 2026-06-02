import { Hono } from "hono";
import type { Bindings } from "../index";

export const shareRoutes = new Hono<{ Bindings: Bindings }>();

shareRoutes.get("/:token", async (c) => {
  const token = c.req.param("token");
  const file = await c.env.DB.prepare(
    "SELECT name, content FROM json_files WHERE share_token = ?"
  )
    .bind(token)
    .first<{ name: string; content: string }>();
  if (!file) {
    return c.json({ message: "Shared file not found" }, 404);
  }
  return c.json(file);
});
