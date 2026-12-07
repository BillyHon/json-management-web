// Database access for the users table. All queries use parameterized statements.

export async function findUserByUsername(db, username) {
  return db
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .bind(username)
    .first();
}

export async function findUserById(db, id) {
  return db
    .prepare("SELECT id, username FROM users WHERE id = ?")
    .bind(id)
    .first();
}

// Relies on the UNIQUE constraint on username to avoid a check-then-insert race.
// Returns the new user id, or null when the username is already taken.
export async function insertUser(db, username, passwordHash) {
  try {
    const result = await db
      .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
      .bind(username, passwordHash)
      .run();
    return result.meta.last_row_id;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/UNIQUE constraint failed/i.test(message)) {
      return null;
    }
    throw err;
  }
}
