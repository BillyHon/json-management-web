import { Hono } from "hono";
import { ok, created, fail } from "../utils/response.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createToken, extractBearerToken, verifyToken } from "../utils/token.js";
import { findUserByUsername, findUserById, insertUser } from "../models/users.js";

export const authRoutes = new Hono();

async function readJsonBody(c) {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

function requireSecret(c) {
  if (!c.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return c.env.JWT_SECRET;
}

authRoutes.post("/register", async (c) => {
  const body = await readJsonBody(c);
  const username = body?.username;
  const password = body?.password;
  if (!username || !password) {
    return fail(c, "Username and password are required");
  }
  if (password.length < 6) {
    return fail(c, "Password must be at least 6 characters");
  }

  const hash = await hashPassword(password);
  const userId = await insertUser(c.env.DB, username, hash);
  if (userId === null) {
    return fail(c, "Username already taken");
  }

  const token = await createToken(userId, username, requireSecret(c));
  return created(c, { token, user: { id: userId, username } });
});

authRoutes.post("/login", async (c) => {
  const body = await readJsonBody(c);
  const username = body?.username;
  const password = body?.password;
  if (!username || !password) {
    return fail(c, "Username and password are required");
  }

  const user = await findUserByUsername(c.env.DB, username);
  const valid = user && (await verifyPassword(password, user.password_hash));
  if (!valid) {
    return fail(c, "Invalid credentials", 401);
  }

  const token = await createToken(user.id, user.username, requireSecret(c));
  return ok(c, { token, user: { id: user.id, username: user.username } });
});

// JWT is stateless: logout is completed client-side by discarding the token.
authRoutes.post("/logout", (c) => ok(c, {}, "Logged out"));

authRoutes.get("/me", async (c) => {
  const token = extractBearerToken(c);
  if (!token) {
    return fail(c, "Not authenticated", 401);
  }
  try {
    const payload = await verifyToken(token, requireSecret(c));
    const user = await findUserById(c.env.DB, payload.sub);
    if (!user) {
      return fail(c, "User not found", 401);
    }
    return ok(c, user);
  } catch {
    return fail(c, "Invalid token", 401);
  }
});
