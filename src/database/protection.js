'use strict';

const { getDatabase } = require('./index');

const DEFAULTS = {
  antispam: 0,
  antiraid: 0,
  antibot: 0,
  verification: 0,
  verify_role: null,
  verify_channel: null,
  raid_threshold: 5,
  honeypot_channel_id: null,
  admingrant_enabled: 0,
};

function getProtection(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM protection_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO protection_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM protection_config WHERE guild_id = ?').get(guildId);
  }
  return { ...DEFAULTS, ...row };
}

function updateProtection(guildId, fields) {
  const db = getDatabase();
  getProtection(guildId);
  const allowed = ['antispam', 'antiraid', 'antibot', 'verification', 'verify_role', 'verify_channel', 'raid_threshold', 'honeypot_channel_id', 'admingrant_enabled'];

  for (const [key, value] of Object.entries(fields)) {
    if (!allowed.includes(key)) throw new Error(`Protection field "${key}" cannot be edited.`);
    db.prepare(
      `UPDATE protection_config SET ${key} = ?, updated_at = datetime('now') WHERE guild_id = ?`
    ).run(value, guildId);
  }
  return getProtection(guildId);
}

function addSecurityEvent(guildId, kind, detail = null) {
  const db = getDatabase();
  db.prepare('INSERT INTO security_events (guild_id, kind, detail) VALUES (?, ?, ?)').run(
    guildId,
    kind,
    detail
  );
}

function listSecurityEvents(guildId, limit = 5) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM security_events WHERE guild_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, limit)
    .map((row) => ({ ...row }));
}

module.exports = { getProtection, updateProtection, addSecurityEvent, listSecurityEvents };
