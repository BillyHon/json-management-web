import { Hono } from "hono";
import { ok, fail } from "../utils/response.js";
import { findFileId } from "../models/files.js";
import { listVersions, getVersion } from "../models/versions.js";

export const versionRoutes = new Hono();

versionRoutes.get("/:id/versions", async (c) => {
  const userId = c.get("userId");
  const fileId = c.req.param("id");

  const file = await findFileId(c.env.DB, fileId, userId);
  if (!file) {
    return fail(c, "File not found", 404);
  }

  const versions = await listVersions(c.env.DB, fileId);
  return ok(c, versions);
});

versionRoutes.get("/:id/versions/:vid", async (c) => {
  const userId = c.get("userId");
  const fileId = c.req.param("id");
  const vid = c.req.param("vid");

  const file = await findFileId(c.env.DB, fileId, userId);
  if (!file) {
    return fail(c, "File not found", 404);
  }

  const version = await getVersion(c.env.DB, fileId, vid);
  if (!version) {
    return fail(c, "Version not found", 404);
  }
  return ok(c, version);
});
