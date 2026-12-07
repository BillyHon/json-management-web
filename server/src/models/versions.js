// Database access for the json_file_versions table.

export async function insertVersion(db, fileId, content) {
  await db
    .prepare("INSERT INTO json_file_versions (file_id, content) VALUES (?, ?)")
    .bind(fileId, content)
    .run();
}

export async function listVersions(db, fileId) {
  const { results } = await db
    .prepare(
      "SELECT id, created_at FROM json_file_versions WHERE file_id = ? ORDER BY created_at DESC"
    )
    .bind(fileId)
    .all();
  return results;
}

export async function getVersion(db, fileId, versionId) {
  return db
    .prepare(
      "SELECT id, content, created_at FROM json_file_versions WHERE id = ? AND file_id = ?"
    )
    .bind(versionId, fileId)
    .first();
}
