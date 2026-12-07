import { Hono } from "hono";
import { authRoutes } from "./routes/auth";
import { fileRoutes } from "./routes/files";
import { versionRoutes } from "./routes/versions";
import { shareRoutes } from "./routes/share";
import { authMiddleware } from "./middleware/auth";

export type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
  JWT_SECRET: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// Centralized error handler: log details server-side, never leak stack traces
app.onError((err, c) => {
  console.error(err);
  return c.json({ message: "Internal server error" }, 500);
});

app.route("/api/auth", authRoutes);
app.use("/api/files/*", authMiddleware);
app.route("/api/files", fileRoutes);
app.route("/api/files", versionRoutes);
app.route("/api/share", shareRoutes);

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
