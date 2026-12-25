'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');
const { getRank } = require('./levels');

function setBio(userId, bio) {
  const db = getDatabase();
  ensureUser(userId);
  db.prepare("UPDATE users SET bio = ?, updated_at = datetime('now') WHERE id = ?").run(
    bio,
    userId
  );
  return getUser(userId);
}

function setTitle(userId, title) {
  const db = getDatabase();
  ensureUser(userId);
  db.prepare("UPDATE users SET title = ?, updated_at = datetime('now') WHERE id = ?").run(
    title,
    userId
  );
  return getUser(userId);
}

function getStats(userId) {
  ensureUser(userId);
  const db = getDatabase();
  const user = getUser(userId);
  const rank = getRank(userId);
  const friends = db
    .prepare('SELECT COUNT(*) AS total FROM friends WHERE user_id = ?')
    .get(userId).total;
  const achievements = db
    .prepare('SELECT COUNT(*) AS total FROM user_achievements WHERE user_id = ?')
    .get(userId).total;

  return {
    ...user,
    ...rank,
    friends: Number(friends),
    achievements: Number(achievements),
  };
}

function getXpLeaderboard(limit = 10) {
  const db = getDatabase();
  return db
    .prepare('SELECT id, username, xp, level FROM users ORDER BY xp DESC LIMIT ?')
    .all(limit)
    .map((row) => ({ ...row }));
}

module.exports = { setBio, setTitle, getStats, getXpLeaderboard };
