'use strict';

const { getDatabase } = require('./index');

function getStarboardConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM starboard_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO starboard_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM starboard_config WHERE guild_id = ?').get(guildId);
  }
  return {
    ...row,
    excludedChannels: row.excluded_channels ? row.excluded_channels.split(',') : [],
    excludedRoles: row.excluded_roles ? row.excluded_roles.split(',') : [],
  };
}

function updateStarboardConfig(guildId, fields) {
  const db = getDatabase();
  getStarboardConfig(guildId);

  if (fields.channel_id !== undefined) {
    db.prepare('UPDATE starboard_config SET channel_id = ? WHERE guild_id = ?').run(
      fields.channel_id,
      guildId
    );
  }
  if (fields.threshold !== undefined) {
    db.prepare('UPDATE starboard_config SET threshold = ? WHERE guild_id = ?').run(
      fields.threshold,
      guildId
    );
  }
  if (fields.excludedChannels !== undefined) {
    db.prepare('UPDATE starboard_config SET excluded_channels = ? WHERE guild_id = ?').run(
      fields.excludedChannels.length ? fields.excludedChannels.join(',') : null,
      guildId
    );
  }
  if (fields.excludedRoles !== undefined) {
    db.prepare('UPDATE starboard_config SET excluded_roles = ? WHERE guild_id = ?').run(
      fields.excludedRoles.length ? fields.excludedRoles.join(',') : null,
      guildId
    );
  }
  return getStarboardConfig(guildId);
}

function getStarEntry(guildId, sourceMessageId) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM starboard_entries WHERE guild_id = ? AND source_message_id = ?')
    .get(guildId, sourceMessageId);
  return row ? { ...row } : null;
}

function upsertStarEntry(guildId, sourceMessageId, data) {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO starboard_entries (guild_id, source_message_id, starboard_message_id, author_id, source_channel_id, stars)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (guild_id, source_message_id) DO UPDATE SET
       starboard_message_id = excluded.starboard_message_id,
       stars = excluded.stars`
  ).run(
    guildId,
    sourceMessageId,
    data.starboardMessageId ?? null,
    data.authorId,
    data.sourceChannelId,
    data.stars
  );
  return getStarEntry(guildId, sourceMessageId);
}

function deleteStarEntry(guildId, sourceMessageId) {
  const db = getDatabase();
  db.prepare('DELETE FROM starboard_entries WHERE guild_id = ? AND source_message_id = ?').run(
    guildId,
    sourceMessageId
  );
}

module.exports = {
  getStarboardConfig,
  updateStarboardConfig,
  getStarEntry,
  upsertStarEntry,
  deleteStarEntry,
};
