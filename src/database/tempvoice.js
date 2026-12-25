'use strict';
const { getDatabase } = require('./index');

function getTempVoiceConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM temp_voice_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO temp_voice_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM temp_voice_config WHERE guild_id = ?').get(guildId);
  }
  return { ...row };
}

function updateTempVoiceConfig(guildId, fields) {
  const db = getDatabase();
  getTempVoiceConfig(guildId);
  const allowed = ['creator_channel_id', 'category_id', 'control_channel_id'];
  for (const [key, value] of Object.entries(fields)) {
    if (!allowed.includes(key)) throw new Error(`TempVoice field "${key}" cannot be edited.`);
    db.prepare(`UPDATE temp_voice_config SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
  }
  return getTempVoiceConfig(guildId);
}

function registerTempChannel(channelId, guildId, ownerId) {
  getDatabase()
    .prepare('INSERT INTO temp_voice_channels (channel_id, guild_id, owner_id) VALUES (?, ?, ?) ON CONFLICT (channel_id) DO UPDATE SET owner_id = excluded.owner_id')
    .run(channelId, guildId, ownerId);
}

function setPanelMessage(channelId, messageId) {
  getDatabase().prepare('UPDATE temp_voice_channels SET panel_message_id = ? WHERE channel_id = ?').run(messageId, channelId);
}

function getTempChannel(channelId) {
  const row = getDatabase().prepare('SELECT * FROM temp_voice_channels WHERE channel_id = ?').get(channelId);
  return row ? { ...row } : null;
}

function setTempOwner(channelId, ownerId) {
  getDatabase().prepare('UPDATE temp_voice_channels SET owner_id = ? WHERE channel_id = ?').run(ownerId, channelId);
}

function unregisterTempChannel(channelId) {
  getDatabase().prepare('DELETE FROM temp_voice_channels WHERE channel_id = ?').run(channelId);
}

function listTempChannels(guildId) {
  return getDatabase().prepare('SELECT * FROM temp_voice_channels WHERE guild_id = ?').all(guildId).map((r) => ({ ...r }));
}

function trustMember(channelId, userId) {
  getDatabase().prepare('INSERT OR IGNORE INTO temp_voice_trusted (channel_id, user_id) VALUES (?, ?)').run(channelId, userId);
}
function untrustMember(channelId, userId) {
  getDatabase().prepare('DELETE FROM temp_voice_trusted WHERE channel_id = ? AND user_id = ?').run(channelId, userId);
}
function isTrusted(channelId, userId) {
  return Boolean(getDatabase().prepare('SELECT 1 FROM temp_voice_trusted WHERE channel_id = ? AND user_id = ?').get(channelId, userId));
}
function listTrusted(channelId) {
  return getDatabase().prepare('SELECT user_id FROM temp_voice_trusted WHERE channel_id = ?').all(channelId).map((r) => r.user_id);
}
function setWaiting(channelId, enabled, waitingChannelId = null) {
  getDatabase().prepare('UPDATE temp_voice_channels SET waiting_enabled = ?, waiting_channel_id = COALESCE(?, waiting_channel_id) WHERE channel_id = ?').run(enabled ? 1 : 0, waitingChannelId, channelId);
}
function clearTrusted(channelId) {
  getDatabase().prepare('DELETE FROM temp_voice_trusted WHERE channel_id = ?').run(channelId);
}

module.exports = { trustMember, untrustMember, isTrusted, listTrusted, setWaiting, clearTrusted, getTempVoiceConfig, updateTempVoiceConfig, registerTempChannel, setPanelMessage, getTempChannel, setTempOwner, unregisterTempChannel, listTempChannels };
