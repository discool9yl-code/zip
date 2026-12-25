'use strict';

const { getDatabase } = require('./index');

const LOG_EVENTS = [
  'memberJoin',
  'memberLeave',
  'banAdd',
  'banRemove',
  'messageDelete',
  'messageEdit',
  'modAction',
  'security',
  'ticket',
  'bank',
];

function getLogsConfig(guildId) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM logs_config WHERE guild_id = ?').get(guildId);
  if (!row) return { guild_id: guildId, channel_id: null, events: [] };
  return {
    ...row,
    events: row.events ? row.events.split(',') : [],
  };
}

function updateLogsConfig(guildId, fields) {
  const db = getDatabase();
  const current = getLogsConfig(guildId);
  const channel = fields.channel_id !== undefined ? fields.channel_id : current.channel_id;
  const events = fields.events !== undefined ? fields.events : current.events;

  db.prepare(
    'INSERT INTO logs_config (guild_id, channel_id, events) VALUES (?, ?, ?) ' +
      'ON CONFLICT (guild_id) DO UPDATE SET channel_id = excluded.channel_id, events = excluded.events, updated_at = datetime(\'now\')'
  ).run(guildId, channel, events.join(','));

  return getLogsConfig(guildId);
}

module.exports = { LOG_EVENTS, getLogsConfig, updateLogsConfig };
