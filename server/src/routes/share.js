import { Hono } from "hono";
import { ok, fail } from "../utils/response.js";
import { findByShareToken } from "../models/files.js";

export const shareRoutes = new Hono();

// Public read-only access via share token, no auth required.
shareRoutes.get("/:token", async (c) => {
  const token = c.req.param("token");
  const file = await findByShareToken(c.env.DB, token);
  if (!file) {
    return fail(c, "Shared file not found", 404);
  }
  return ok(c, file);
});
