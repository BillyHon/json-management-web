import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import type { Bindings } from "../index";

const COOKIE_NAME = "token";

export const authMiddleware = createMiddleware<{
  Bindings: Bindings;
  Variables: { userId: number };
}>(async (c, next) => {
  const token = getCookie(c, COOKIE_NAME);
  if (!token) {
    return c.json({ message: "Not authenticated" }, 401);
  }
  const secret = c.env.JWT_SECRET;
  if (!secret) {
    return c.json({ message: "Server misconfiguration" }, 500);
  }
  let payload: Awaited<ReturnType<typeof verify>>;
  try {
    payload = await verify(token, secret, "HS256");
  } catch {
    return c.json({ message: "Invalid token" }, 401);
  }
  c.set("userId", payload.sub as number);
  await next();
});
