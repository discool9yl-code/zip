'use strict';

const { getDatabase } = require('./index');

function getSuggestionConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM suggestion_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO suggestion_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM suggestion_config WHERE guild_id = ?').get(guildId);
  }
  return { ...row };
}

function setSuggestionChannel(guildId, channelId) {
  const db = getDatabase();
  getSuggestionConfig(guildId);
  db.prepare('UPDATE suggestion_config SET channel_id = ? WHERE guild_id = ?').run(
    channelId,
    guildId
  );
  return getSuggestionConfig(guildId);
}

function createSuggestion(guildId, authorId, content) {
  const db = getDatabase();
  const result = db
    .prepare('INSERT INTO suggestions (guild_id, author_id, content) VALUES (?, ?, ?)')
    .run(guildId, authorId, content);
  return getSuggestion(Number(result.lastInsertRowid));
}

function getSuggestion(id) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM suggestions WHERE id = ?').get(id);
  return row ? { ...row } : null;
}

function setSuggestionMessage(id, messageId) {
  const db = getDatabase();
  db.prepare('UPDATE suggestions SET message_id = ? WHERE id = ?').run(messageId, id);
}

function voteSuggestion(id, userId, vote) {
  const db = getDatabase();
  const suggestion = getSuggestion(id);
  if (!suggestion || suggestion.status !== 'pending') return { ok: false, reason: 'closed' };

  const existing = db
    .prepare('SELECT vote FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?')
    .get(id, userId);

  if (existing && existing.vote === vote) {
    db.prepare('DELETE FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?').run(id, userId);
  } else {
    db.prepare(
      'INSERT INTO suggestion_votes (suggestion_id, user_id, vote) VALUES (?, ?, ?) ' +
        'ON CONFLICT (suggestion_id, user_id) DO UPDATE SET vote = excluded.vote'
    ).run(id, userId, vote);
  }

  return { ok: true, votes: getSuggestionVotes(id) };
}

function getSuggestionVotes(id) {
  const db = getDatabase();
  const rows = db
    .prepare('SELECT vote, COUNT(*) AS total FROM suggestion_votes WHERE suggestion_id = ? GROUP BY vote')
    .all(id);
  const result = { up: 0, down: 0 };
  for (const row of rows) result[row.vote > 0 ? 'up' : 'down'] = Number(row.total);
  return result;
}

function resolveSuggestion(id, status, reason = null) {
  const db = getDatabase();
  db.prepare('UPDATE suggestions SET status = ?, reason = ? WHERE id = ?').run(status, reason, id);
  return getSuggestion(id);
}

function listSuggestions(guildId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM suggestions WHERE guild_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, limit)
    .map((row) => ({ ...row }));
}

module.exports = {
  getSuggestionConfig,
  setSuggestionChannel,
  createSuggestion,
  getSuggestion,
  setSuggestionMessage,
  voteSuggestion,
  getSuggestionVotes,
  resolveSuggestion,
  listSuggestions,
};
