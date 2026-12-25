'use strict';

const { getDatabase } = require('./index');

function addWarning(guildId, userId, moderatorId, reason = null) {
  const db = getDatabase();
  db.prepare(
    'INSERT INTO warnings (guild_id, user_id, moderator_id, reason) VALUES (?, ?, ?, ?)'
  ).run(guildId, userId, moderatorId, reason);
  return countWarnings(guildId, userId);
}

function countWarnings(guildId, userId) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT COUNT(*) AS total FROM warnings WHERE guild_id = ? AND user_id = ?')
    .get(guildId, userId);
  return Number(row.total);
}

function listWarnings(guildId, userId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare(
      'SELECT * FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY id DESC LIMIT ?'
    )
    .all(guildId, userId, limit)
    .map((row) => ({ ...row }));
}

function clearWarnings(guildId, userId) {
  const db = getDatabase();
  const result = db
    .prepare('DELETE FROM warnings WHERE guild_id = ? AND user_id = ?')
    .run(guildId, userId);
  return Number(result.changes);
}

module.exports = { addWarning, countWarnings, listWarnings, clearWarnings };
