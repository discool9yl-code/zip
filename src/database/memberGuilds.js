'use strict';

/** Which members were seen in which guild, so rankings stay per server. */

const { getDatabase } = require('./index');

const seenThisProcess = new Set();

function touch(guildId, userId) {
  if (!guildId || !userId) return;
  const key = `${guildId}:${userId}`;
  if (seenThisProcess.has(key)) return;
  seenThisProcess.add(key);
  getDatabase()
    .prepare(
      `INSERT INTO member_guilds (guild_id, user_id) VALUES (?, ?)
       ON CONFLICT (guild_id, user_id) DO UPDATE SET last_seen = datetime('now')`
    )
    .run(guildId, userId);
}

function idsFor(guildId) {
  return getDatabase()
    .prepare('SELECT user_id FROM member_guilds WHERE guild_id = ?')
    .all(guildId)
    .map((row) => row.user_id);
}

module.exports = { touch, idsFor };
