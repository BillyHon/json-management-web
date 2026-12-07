import { Hono } from "hono";
import { ok, created, fail } from "../utils/response.js";
import {
  listFiles,
  getFile,
  findFileId,
  insertFile,
  updateFileContent,
  deleteFile,
  getFileShareToken,
  setShareToken,
  clearShareToken,
} from "../models/files.js";
import { insertVersion } from "../models/versions.js";

export const fileRoutes = new Hono();

async function readJsonBody(c) {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

function isValidJsonString(value) {
  if (typeof value !== "string") return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

fileRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const files = await listFiles(c.env.DB, userId);
  return ok(c, files);
});

fileRoutes.get("/:id", async (c) => {
  const userId = c.get("userId");
  const id = c.req.param("id");
  const file = await getFile(c.env.DB, id, userId);
  if (!file) {
    return fail(c, "File not found", 404);
  }
  return ok(c, file);
});

fileRoutes.post("/", async (c) => {
  const userId = c.get("userId");
  const body = await readJsonBody(c);
  if (!body) {
    return fail(c, "Invalid JSON body");
  }
  if (!body.name) {
    return fail(c, "Name is required");
  }
  const name = body.name;
  const fileContent = body.content ?? "{}";
  if (typeof fileContent !== "string") {
    return fail(c, "Content must be a string");
  }
  if (!isValidJsonString(fileContent)) {
    return fail(c, "Content must be valid JSON");
  }

  const fileId = await insertFile(c.env.DB, userId, name, fileContent);
  await insertVersion(c.env.DB, fileId, fileContent);

  return created(c, { id: fileId, name, content: fileContent });
});

fileRoutes.post("/update", async (c) => {
  const userId = c.get("userId");
  const body = await readJsonBody(c);
  if (!body) {
    return fail(c, "Invalid JSON body");
  }
  const id = body.id;
  if (!Number.isInteger(Number(id))) {
    return fail(c, "Id is required and must be a number");
  }
  if (typeof body.content !== "string") {
    return fail(c, "Content is required and must be a string");
  }
  if (!isValidJsonString(body.content)) {
    return fail(c, "Content must be valid JSON");
  }

  const existing = await findFileId(c.env.DB, id, userId);
  if (!existing) {
    return fail(c, "File not found", 404);
  }

  await updateFileContent(c.env.DB, id, body.content);
  await insertVersion(c.env.DB, id, body.content);

  return ok(c, {}, "Updated");
});

fileRoutes.post("/delete", async (c) => {
  const userId = c.get("userId");
  const body = await readJsonBody(c);
  const id = body?.id;
  if (!Number.isInteger(Number(id))) {
    return fail(c, "Id is required and must be a number");
  }

  const existing = await findFileId(c.env.DB, id, userId);
  if (!existing) {
    return fail(c, "File not found", 404);
  }

  await deleteFile(c.env.DB, id);
  return ok(c, {}, "Deleted");
});

fileRoutes.post("/share", async (c) => {
  const userId = c.get("userId");
  const body = await readJsonBody(c);
  const id = body?.id;
  if (!Number.isInteger(Number(id))) {
    return fail(c, "Id is required and must be a number");
  }

  const file = await getFileShareToken(c.env.DB, id, userId);
  if (!file) {
    return fail(c, "File not found", 404);
  }
  if (file.share_token) {
    return ok(c, { share_token: file.share_token });
  }

  const token = crypto.randomUUID();
  await setShareToken(c.env.DB, id, token);
  return ok(c, { share_token: token });
});

fileRoutes.post("/unshare", async (c) => {
  const userId = c.get("userId");
  const body = await readJsonBody(c);
  const id = body?.id;
  if (!Number.isInteger(Number(id))) {
    return fail(c, "Id is required and must be a number");
  }

  await clearShareToken(c.env.DB, id, userId);
  return ok(c, {}, "Share revoked");
});
