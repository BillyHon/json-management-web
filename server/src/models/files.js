// Database access for the json_files table.

export async function listFiles(db, userId) {
  const { results } = await db
    .prepare(
      "SELECT id, name, updated_at FROM json_files WHERE user_id = ? ORDER BY updated_at DESC"
    )
    .bind(userId)
    .all();
  return results;
}

export async function getFile(db, id, userId) {
  return db
    .prepare(
      "SELECT id, name, content, share_token, created_at, updated_at FROM json_files WHERE id = ? AND user_id = ?"
    )
    .bind(id, userId)
    .first();
}

export async function findFileId(db, id, userId) {
  return db
    .prepare("SELECT id FROM json_files WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .first();
}

export async function insertFile(db, userId, name, content) {
  const result = await db
    .prepare("INSERT INTO json_files (user_id, name, content) VALUES (?, ?, ?)")
    .bind(userId, name, content)
    .run();
  return result.meta.last_row_id;
}

export async function updateFileContent(db, id, content) {
  await db
    .prepare("UPDATE json_files SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .bind(content, id)
    .run();
}

export async function deleteFile(db, id) {
  await db.prepare("DELETE FROM json_file_versions WHERE file_id = ?").bind(id).run();
  await db.prepare("DELETE FROM json_files WHERE id = ?").bind(id).run();
}

export async function getFileShareToken(db, id, userId) {
  return db
    .prepare("SELECT id, share_token FROM json_files WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .first();
}

export async function setShareToken(db, id, token) {
  await db
    .prepare("UPDATE json_files SET share_token = ? WHERE id = ?")
    .bind(token, id)
    .run();
}

export async function clearShareToken(db, id, userId) {
  await db
    .prepare("UPDATE json_files SET share_token = NULL WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .run();
}

export async function findByShareToken(db, token) {
  return db
    .prepare("SELECT name, content FROM json_files WHERE share_token = ?")
    .bind(token)
    .first();
}
