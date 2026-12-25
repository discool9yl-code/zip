'use strict';

const { getDatabase } = require('./index');

function getCommandSettings(guildId, commandName) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM command_settings WHERE guild_id = ? AND command_name = ?')
    .get(guildId, commandName);
  if (!row) return { guild_id: guildId, command_name: commandName, enabled: 1, allowed_channels: null, allowed_roles: null };

  return {
    ...row,
    channels: row.allowed_channels ? row.allowed_channels.split(',') : [],
    roles: row.allowed_roles ? row.allowed_roles.split(',') : [],
  };
}

function updateCommandSettings(guildId, commandName, fields) {
  const db = getDatabase();
  db.prepare(
    'INSERT OR IGNORE INTO command_settings (guild_id, command_name) VALUES (?, ?)'
  ).run(guildId, commandName);

  if (fields.enabled !== undefined) {
    db.prepare('UPDATE command_settings SET enabled = ? WHERE guild_id = ? AND command_name = ?').run(
      fields.enabled ? 1 : 0,
      guildId,
      commandName
    );
  }
  if (fields.channels !== undefined) {
    db.prepare(
      'UPDATE command_settings SET allowed_channels = ? WHERE guild_id = ? AND command_name = ?'
    ).run(fields.channels.length ? fields.channels.join(',') : null, guildId, commandName);
  }
  if (fields.roles !== undefined) {
    db.prepare(
      'UPDATE command_settings SET allowed_roles = ? WHERE guild_id = ? AND command_name = ?'
    ).run(fields.roles.length ? fields.roles.join(',') : null, guildId, commandName);
  }

  return getCommandSettings(guildId, commandName);
}

/**
 * Returns null when the command may run, or a reason:
 * disabled, channel, role.
 */
function checkCommandAccess(guildId, commandName, { channelId, member }) {
  const settings = getCommandSettings(guildId, commandName);
  if (!settings.enabled) return 'disabled';

  const channels = settings.channels ?? (settings.allowed_channels ? settings.allowed_channels.split(',') : []);
  if (channels.length && !channels.includes(channelId)) return 'channel';

  const roles = settings.roles ?? (settings.allowed_roles ? settings.allowed_roles.split(',') : []);
  if (roles.length && !member?.roles?.cache?.some((role) => roles.includes(role.id))) return 'role';

  return null;
}

module.exports = { getCommandSettings, updateCommandSettings, checkCommandAccess };
