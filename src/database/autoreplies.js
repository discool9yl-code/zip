'use strict';

const { getDatabase } = require('./index');

function addAutoReply(guildId, trigger, response) {
  const db = getDatabase();
  db.prepare(
    'INSERT INTO auto_replies (guild_id, trigger, response) VALUES (?, ?, ?) ' +
      'ON CONFLICT (guild_id, trigger) DO UPDATE SET response = excluded.response'
  ).run(guildId, trigger.toLowerCase(), response);
}

function removeAutoReply(guildId, trigger) {
  const db = getDatabase();
  const result = db
    .prepare('DELETE FROM auto_replies WHERE guild_id = ? AND trigger = ?')
    .run(guildId, trigger.toLowerCase());
  return Number(result.changes) > 0;
}

function listAutoReplies(guildId) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM auto_replies WHERE guild_id = ? ORDER BY trigger')
    .all(guildId)
    .map((row) => ({ ...row }));
}

/** Normalizes text so Arabic and English triggers match safely. */
function normalize(text) {
  return (
    ' ' +
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim() +
    ' '
  );
}

function findAutoReply(guildId, content) {
  const normalized = normalize(content);
  for (const reply of listAutoReplies(guildId)) {
    if (normalized.includes(normalize(reply.trigger))) return reply;
  }
  return null;
}

module.exports = { addAutoReply, removeAutoReply, listAutoReplies, findAutoReply };
