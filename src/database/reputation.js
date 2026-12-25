'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');

const REPUTATION_COOLDOWN_MS = 24 * 60 * 60 * 1000;

function parseSqliteDate(value) {
  return new Date(value.replace(' ', 'T') + 'Z').getTime();
}

/**
 * Gives one reputation point. Returns { ok } or a reason:
 * self, cooldown (with remaining ms).
 */
function giveReputation(giverId, receiverId) {
  if (giverId === receiverId) return { ok: false, reason: 'self' };

  const db = getDatabase();
  ensureUser(giverId);
  ensureUser(receiverId);

  const last = db
    .prepare('SELECT created_at FROM reputation_log WHERE giver_id = ? ORDER BY id DESC LIMIT 1')
    .get(giverId);

  if (last) {
    const remaining = REPUTATION_COOLDOWN_MS - (Date.now() - parseSqliteDate(last.created_at));
    if (remaining > 0) return { ok: false, reason: 'cooldown', remaining };
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('INSERT INTO reputation_log (giver_id, receiver_id) VALUES (?, ?)').run(
      giverId,
      receiverId
    );
    db.prepare(
      "UPDATE users SET reputation = reputation + 1, updated_at = datetime('now') WHERE id = ?"
    ).run(receiverId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return { ok: true, reputation: getUser(receiverId).reputation };
}

function getReputation(userId) {
  ensureUser(userId);
  return getUser(userId).reputation;
}

function countRepGiven(userId) {
  const db = getDatabase();
  return Number(
    db.prepare('SELECT COUNT(*) AS total FROM reputation_log WHERE giver_id = ?').get(userId)
      .total
  );
}

module.exports = { REPUTATION_COOLDOWN_MS, giveReputation, getReputation, countRepGiven };
