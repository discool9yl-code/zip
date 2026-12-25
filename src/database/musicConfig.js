'use strict';

const { getDatabase } = require('./index');

function getMusicConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM music_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO music_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM music_config WHERE guild_id = ?').get(guildId);
  }
  return { ...row };
}

function updateMusicConfig(guildId, fields) {
  const db = getDatabase();
  getMusicConfig(guildId);
  const allowed = ['dj_role', 'default_volume', 'music_channel', 'panel_enabled'];

  for (const [key, value] of Object.entries(fields)) {
    if (!allowed.includes(key)) throw new Error(`Music field "${key}" cannot be edited.`);
    db.prepare(`UPDATE music_config SET ${key} = ?, updated_at = datetime('now') WHERE guild_id = ?`).run(
      value,
      guildId
    );
  }
  return getMusicConfig(guildId);
}

module.exports = { getMusicConfig, updateMusicConfig };
