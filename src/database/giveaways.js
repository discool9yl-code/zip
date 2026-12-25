'use strict';

const { getDatabase } = require('./index');

function createGiveaway({ guildId, channelId, hostId, prize, winners, durationMs }) {
  const db = getDatabase();
  const endsAt = Date.now() + durationMs;
  const result = db
    .prepare(
      'INSERT INTO giveaways (guild_id, channel_id, host_id, prize, winners, ends_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(guildId, channelId, hostId, prize, winners, endsAt);
  return getGiveaway(Number(result.lastInsertRowid));
}

function getGiveaway(id) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM giveaways WHERE id = ?').get(id);
  return row ? { ...row } : null;
}

function setGiveawayMessage(id, messageId) {
  const db = getDatabase();
  db.prepare('UPDATE giveaways SET message_id = ? WHERE id = ?').run(messageId, id);
}

function toggleEntry(giveawayId, userId) {
  const db = getDatabase();
  const exists = db
    .prepare('SELECT 1 FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?')
    .get(giveawayId, userId);

  if (exists) {
    db.prepare('DELETE FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?').run(
      giveawayId,
      userId
    );
    return { joined: false, count: countEntries(giveawayId) };
  }

  db.prepare('INSERT INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)').run(
    giveawayId,
    userId
  );
  return { joined: true, count: countEntries(giveawayId) };
}

function countEntries(giveawayId) {
  const db = getDatabase();
  return Number(
    db.prepare('SELECT COUNT(*) AS total FROM giveaway_entries WHERE giveaway_id = ?').get(giveawayId)
      .total
  );
}

function listEntries(giveawayId) {
  const db = getDatabase();
  return db
    .prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?')
    .all(giveawayId)
    .map((row) => row.user_id);
}

function endGiveaway(id) {
  const db = getDatabase();
  db.prepare('UPDATE giveaways SET ended = 1 WHERE id = ?').run(id);
  return getGiveaway(id);
}

function pickWinners(id) {
  const entries = listEntries(id);
  const giveaway = getGiveaway(id);
  if (!giveaway || !entries.length) return [];

  const shuffled = [...entries].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(giveaway.winners, shuffled.length));
}

function listPendingGiveaways() {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM giveaways WHERE ended = 0 AND ends_at <= ?')
    .all(Date.now())
    .map((row) => ({ ...row }));
}

function listGiveaways(guildId, limit = 5) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM giveaways WHERE guild_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, limit)
    .map((row) => ({ ...row }));
}

module.exports = {
  createGiveaway,
  getGiveaway,
  setGiveawayMessage,
  toggleEntry,
  countEntries,
  listEntries,
  endGiveaway,
  pickWinners,
  listPendingGiveaways,
  listGiveaways,
};
