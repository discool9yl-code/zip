'use strict';

const { getDatabase } = require('./index');

/** SQLite rows have a null prototype - convert them to normal objects. */
function toUser(row) {
  return row ? { ...row } : null;
}

function getUser(id) {
  const db = getDatabase();
  return toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

/**
 * Returns the user's row, creating it on first use.
 * Also keeps the stored username up to date.
 */
function ensureUser(id, username = null) {
  const db = getDatabase();
  const existing = getUser(id);

  if (existing) {
    if (username && existing.username !== username) {
      db.prepare(
        "UPDATE users SET username = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(username, id);
      return getUser(id);
    }
    return existing;
  }

  db.prepare('INSERT INTO users (id, username) VALUES (?, ?)').run(id, username);
  return getUser(id);
}

function setUserLanguage(id, language) {
  const db = getDatabase();
  ensureUser(id);
  db.prepare(
    "UPDATE users SET language = ?, language_set = 1, updated_at = datetime('now') WHERE id = ?"
  ).run(language, id);
  return getUser(id);
}

function incrementMessageCount(id) {
  const db = getDatabase();
  ensureUser(id);
  db.prepare(
    "UPDATE users SET message_count = message_count + 1, updated_at = datetime('now') WHERE id = ?"
  ).run(id);
}

module.exports = { getUser, ensureUser, setUserLanguage, incrementMessageCount };
