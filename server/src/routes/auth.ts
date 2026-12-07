import { Hono, type Context } from "hono";
import { setCookie, getCookie, deleteCookie } from "hono/cookie";
import { sign, verify } from "hono/jwt";
import type { Bindings } from "../index";
import { hashPassword, verifyPassword } from "../db";

export const authRoutes = new Hono<{ Bindings: Bindings }>();

const COOKIE_NAME = "token";
const TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

function getSecret(c: { env: Bindings }): string {
  if (!c.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return c.env.JWT_SECRET;
}

function cookieOptions(c: { env: Bindings; req: { url: string } }) {
  return {
    httpOnly: true,
    // Secure is only valid over HTTPS; local dev runs on http://localhost
    secure: new URL(c.req.url).protocol === "https:",
    sameSite: "Lax" as const,
    maxAge: TOKEN_MAX_AGE,
    path: "/",
  };
}

async function readJsonBody<T>(c: Context<{ Bindings: Bindings }>): Promise<T | null> {
  try {
    return await c.req.json<T>();
  } catch {
    return null;
  }
}

async function createToken(
  c: { env: Bindings },
  userId: number,
  username: string
): Promise<string> {
  return sign(
    { sub: userId, username, exp: Math.floor(Date.now() / 1000) + TOKEN_MAX_AGE },
    getSecret(c),
    "HS256"
  );
}

authRoutes.post("/register", async (c) => {
  const body = await readJsonBody<{ username?: string; password?: string }>(c);
  const username = body?.username;
  const password = body?.password;
  if (!username || !password) {
    return c.json({ message: "Username and password are required" }, 400);
  }
  if (password.length < 6) {
    return c.json({ message: "Password must be at least 6 characters" }, 400);
  }

  const hash = await hashPassword(password);
  let result;
  try {
    result = await c.env.DB.prepare(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)"
    )
      .bind(username, hash)
      .run();
  } catch (err) {
    // Rely on the UNIQUE constraint to avoid a check-then-insert race
    const message = err instanceof Error ? err.message : String(err);
    if (/UNIQUE constraint failed/i.test(message)) {
      return c.json({ message: "Username already taken" }, 409);
    }
    throw err;
  }

  const userId = result.meta.last_row_id as number;
  const token = await createToken(c, userId, username);
  setCookie(c, COOKIE_NAME, token, cookieOptions(c));
  return c.json({ id: userId, username }, 201);
});

authRoutes.post("/login", async (c) => {
  const body = await readJsonBody<{ username?: string; password?: string }>(c);
  const username = body?.username;
  const password = body?.password;
  if (!username || !password) {
    return c.json({ message: "Username and password are required" }, 400);
  }

  const user = await c.env.DB.prepare(
    "SELECT id, username, password_hash FROM users WHERE username = ?"
  )
    .bind(username)
    .first<{ id: number; username: string; password_hash: string }>();
  if (!user) {
    return c.json({ message: "Invalid credentials" }, 401);
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return c.json({ message: "Invalid credentials" }, 401);
  }

  const token = await createToken(c, user.id, user.username);
  setCookie(c, COOKIE_NAME, token, cookieOptions(c));
  return c.json({ id: user.id, username: user.username });
});

authRoutes.post("/logout", async (c) => {
  deleteCookie(c, COOKIE_NAME, { path: "/" });
  return c.json({ message: "Logged out" });
});

authRoutes.get("/me", async (c) => {
  const token = getCookie(c, COOKIE_NAME);
  if (!token) {
    return c.json({ message: "Not authenticated" }, 401);
  }
  try {
    const payload = await verify(token, getSecret(c), "HS256");
    const user = await c.env.DB.prepare(
      "SELECT id, username FROM users WHERE id = ?"
    )
      .bind(payload.sub as number)
      .first<{ id: number; username: string }>();
    if (!user) {
      return c.json({ message: "User not found" }, 401);
    }
    return c.json(user);
  } catch {
    return c.json({ message: "Invalid token" }, 401);
  }
});
