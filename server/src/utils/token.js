import { sign, verify } from "hono/jwt";

const TOKEN_MAX_AGE = 7 * 24 * 60 * 60; // 7 days, matches JWT_EXPIRES_IN convention

export async function createToken(userId, username, secret) {
  return sign(
    { sub: userId, username, exp: Math.floor(Date.now() / 1000) + TOKEN_MAX_AGE },
    secret,
    "HS256"
  );
}

export async function verifyToken(token, secret) {
  return verify(token, secret, "HS256");
}

export function extractBearerToken(c) {
  const header = c.req.header("Authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}
