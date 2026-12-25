'use strict';

const { getDatabase } = require('./index');

const EDITABLE_FIELDS = new Set([
  'welcome_channel_id',
  'welcome_message',
  'antilink',
  'prefix',
  'language',
  'bank_channel_id',
  'music_channel_id',
  'music_voice_channel_id',
  'xp_enabled',
  'autoreply_mention',
  'autoreply_delete',
  'games_channel_id',
]);

const settingsCache = new Map();

function getGuildSettings(guildId) {
  const cached = settingsCache.get(guildId);
  if (cached) return { ...cached };
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO guild_settings (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId);
  }
  const settings = { ...row };
  settingsCache.set(guildId, settings);
  return { ...settings };
}

function updateGuildSettings(guildId, fields) {
  const db = getDatabase();
  getGuildSettings(guildId);

  for (const [key, value] of Object.entries(fields)) {
    if (!EDITABLE_FIELDS.has(key)) throw new Error(`Field "${key}" cannot be edited.`);
    db.prepare(
      `UPDATE guild_settings SET ${key} = ?, updated_at = datetime('now') WHERE guild_id = ?`
    ).run(value, guildId);
  }

  settingsCache.delete(guildId);
  return getGuildSettings(guildId);
}

/** Prefix for a guild, falling back to the environment default. */
function resolvePrefix(guildId, fallback) {
  if (!guildId) return fallback;
  return getGuildSettings(guildId).prefix || fallback;
}

module.exports = { getGuildSettings, updateGuildSettings, resolvePrefix };
