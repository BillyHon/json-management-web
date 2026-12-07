import { Hono } from "hono";
import { authRoutes } from "./routes/auth.js";
import { fileRoutes } from "./routes/files.js";
import { versionRoutes } from "./routes/versions.js";
import { shareRoutes } from "./routes/share.js";
import { authMiddleware } from "./middleware/auth.js";
import { fail } from "./utils/response.js";

const app = new Hono();

// Centralized error handler: log details server-side, never leak stack traces
app.onError((err, c) => {
  console.error(err);
  return fail(c, "Internal server error", 500);
});

app.route("/api/auth", authRoutes);
app.use("/api/files/*", authMiddleware);
app.route("/api/files", fileRoutes);
app.route("/api/files", versionRoutes);
app.route("/api/share", shareRoutes);

app.get("/api/health", (c) => c.json({ success: true, data: { status: "ok" } }));

export default app;
