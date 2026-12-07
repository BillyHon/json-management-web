import { createMiddleware } from "hono/factory";
import { fail } from "../utils/response.js";
import { extractBearerToken, verifyToken } from "../utils/token.js";

// Auth via `Authorization: Bearer <jwt>` header (see CLAUDE.md Authentication rules).
export const authMiddleware = createMiddleware(async (c, next) => {
  const token = extractBearerToken(c);
  if (!token) {
    return fail(c, "Not authenticated", 401);
  }
  if (!c.env.JWT_SECRET) {
    return fail(c, "Server misconfiguration", 500);
  }
  let payload;
  try {
    payload = await verifyToken(token, c.env.JWT_SECRET);
  } catch {
    return fail(c, "Invalid token", 401);
  }
  c.set("userId", payload.sub);
  await next();
});
