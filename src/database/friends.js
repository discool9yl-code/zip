'use strict';

const { getDatabase } = require('./index');
const { ensureUser } = require('./users');

function sendRequest(fromId, toId) {
  if (fromId === toId) return { ok: false, reason: 'self' };
  ensureUser(fromId);
  ensureUser(toId);
  const db = getDatabase();

  if (db.prepare('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?').get(fromId, toId)) {
    return { ok: false, reason: 'already' };
  }
  if (db.prepare('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?').get(toId, fromId)) {
    return { ok: false, reason: 'pending' };
  }

  db.prepare('INSERT OR IGNORE INTO friend_requests (from_id, to_id) VALUES (?, ?)').run(
    fromId,
    toId
  );
  return { ok: true };
}

function acceptRequest(userId, fromId) {
  const db = getDatabase();
  const request = db
    .prepare('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?')
    .get(fromId, userId);
  if (!request) return false;

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM friend_requests WHERE from_id = ? AND to_id = ?').run(fromId, userId);
    db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)').run(
      userId,
      fromId
    );
    db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)').run(
      fromId,
      userId
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return true;
}

function declineRequest(userId, fromId) {
  const db = getDatabase();
  return (
    db.prepare('DELETE FROM friend_requests WHERE from_id = ? AND to_id = ?').run(fromId, userId)
      .changes > 0
  );
}

function removeFriend(userId, friendId) {
  const db = getDatabase();
  const a = db.prepare('DELETE FROM friends WHERE user_id = ? AND friend_id = ?').run(userId, friendId);
  db.prepare('DELETE FROM friends WHERE user_id = ? AND friend_id = ?').run(friendId, userId);
  return a.changes > 0;
}

function listFriends(userId) {
  const db = getDatabase();
  return db
    .prepare('SELECT friend_id FROM friends WHERE user_id = ? ORDER BY created_at')
    .all(userId)
    .map((row) => row.friend_id);
}

function listRequests(userId) {
  const db = getDatabase();
  return db
    .prepare('SELECT from_id FROM friend_requests WHERE to_id = ? ORDER BY created_at')
    .all(userId)
    .map((row) => row.from_id);
}

module.exports = {
  sendRequest,
  acceptRequest,
  declineRequest,
  removeFriend,
  listFriends,
  listRequests,
};
