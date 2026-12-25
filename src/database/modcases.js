'use strict';

const { getDatabase } = require('./index');

function createCase(guildId, action, targetId, moderatorId, reason = null) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT MAX(case_number) AS last FROM moderation_cases WHERE guild_id = ?')
    .get(guildId);
  const caseNumber = Number(row.last ?? 0) + 1;

  db.prepare(
    'INSERT INTO moderation_cases (guild_id, case_number, action, target_id, moderator_id, reason) ' +
      'VALUES (?, ?, ?, ?, ?, ?)'
  ).run(guildId, caseNumber, action, targetId, moderatorId, reason);

  return { ...db.prepare('SELECT * FROM moderation_cases WHERE guild_id = ? AND case_number = ?').get(guildId, caseNumber) };
}

function listCases(guildId, targetId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare(
      'SELECT * FROM moderation_cases WHERE guild_id = ? AND target_id = ? ORDER BY id DESC LIMIT ?'
    )
    .all(guildId, targetId, limit)
    .map((row) => ({ ...row }));
}

function countCases(guildId, targetId) {
  const db = getDatabase();
  return Number(
    db
      .prepare('SELECT COUNT(*) AS total FROM moderation_cases WHERE guild_id = ? AND target_id = ?')
      .get(guildId, targetId).total
  );
}

module.exports = { createCase, listCases, countCases };
