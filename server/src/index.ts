import { Hono } from "hono";
import { cors } from "hono/cors";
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

app.use("/api/*", cors({ origin: "*", credentials: true }));

app.route("/api/auth", authRoutes);
app.use("/api/files/*", authMiddleware);
app.route("/api/files", fileRoutes);
app.route("/api/files", versionRoutes);
app.route("/api/share", shareRoutes);

app.get("/api/health", (c) => c.json({ status: "ok" }));

export default app;
