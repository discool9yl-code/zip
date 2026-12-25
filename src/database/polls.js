'use strict';

const { getDatabase } = require('./index');

function createPoll({ guildId, channelId, authorId, question, options, durationMs }) {
  const db = getDatabase();
  const endsAt = durationMs ? Date.now() + durationMs : null;
  const result = db
    .prepare(
      'INSERT INTO polls (guild_id, channel_id, author_id, question, options, ends_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(guildId, channelId, authorId, question, JSON.stringify(options), endsAt);
  return getPoll(Number(result.lastInsertRowid));
}

function getPoll(id) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM polls WHERE id = ?').get(id);
  return row ? { ...row, options: JSON.parse(row.options) } : null;
}

function setPollMessage(id, messageId) {
  const db = getDatabase();
  db.prepare('UPDATE polls SET message_id = ? WHERE id = ?').run(messageId, id);
}

function vote(pollId, userId, optionIndex) {
  const db = getDatabase();
  const poll = getPoll(pollId);
  if (!poll || poll.ended) return { ok: false, reason: 'ended' };
  if (optionIndex < 0 || optionIndex >= poll.options.length) return { ok: false, reason: 'invalid' };

  const existing = db
    .prepare('SELECT option_index FROM poll_votes WHERE poll_id = ? AND user_id = ?')
    .get(pollId, userId);

  db.prepare(
    'INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?) ' +
      'ON CONFLICT (poll_id, user_id) DO UPDATE SET option_index = excluded.option_index'
  ).run(pollId, userId, optionIndex);

  return { ok: true, changed: Boolean(existing) };
}

function getResults(pollId) {
  const db = getDatabase();
  const poll = getPoll(pollId);
  if (!poll) return null;

  const rows = db
    .prepare('SELECT option_index, COUNT(*) AS total FROM poll_votes WHERE poll_id = ? GROUP BY option_index')
    .all(pollId);
  const counts = poll.options.map(() => 0);
  for (const row of rows) counts[row.option_index] = Number(row.total);

  return { poll, counts, total: counts.reduce((sum, value) => sum + value, 0) };
}

function endPoll(id) {
  const db = getDatabase();
  db.prepare('UPDATE polls SET ended = 1 WHERE id = ?').run(id);
  return getPoll(id);
}

function listPendingPolls() {
  const db = getDatabase();
  return db
    .prepare('SELECT id FROM polls WHERE ended = 0 AND ends_at IS NOT NULL AND ends_at <= ?')
    .all(Date.now())
    .map((row) => row.id);
}

module.exports = {
  createPoll,
  getPoll,
  setPollMessage,
  vote,
  getResults,
  endPoll,
  listPendingPolls,
};
