'use strict';

const { getDatabase } = require('./index');

function today() {
  return new Date().toISOString().slice(0, 10);
}

function trackMessage(guildId, userId) {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO analytics_daily (guild_id, day, messages) VALUES (?, ?, 1)
     ON CONFLICT (guild_id, day) DO UPDATE SET messages = messages + 1`
  ).run(guildId, today());
  db.prepare(
    `INSERT INTO activity_users (guild_id, user_id, messages, last_active) VALUES (?, ?, 1, datetime('now'))
     ON CONFLICT (guild_id, user_id) DO UPDATE SET messages = messages + 1, last_active = datetime('now')`
  ).run(guildId, userId);
}

function trackJoin(guildId) {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO analytics_daily (guild_id, day, joins) VALUES (?, ?, 1)
     ON CONFLICT (guild_id, day) DO UPDATE SET joins = joins + 1`
  ).run(guildId, today());
}

function trackLeave(guildId) {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO analytics_daily (guild_id, day, leaves) VALUES (?, ?, 1)
     ON CONFLICT (guild_id, day) DO UPDATE SET leaves = leaves + 1`
  ).run(guildId, today());
}

function getDailyStats(guildId, days = 7) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM analytics_daily WHERE guild_id = ? ORDER BY day DESC LIMIT ?')
    .all(guildId, days)
    .map((row) => ({ ...row }))
    .reverse();
}

function getTotals(guildId) {
  const db = getDatabase();
  const row = db
    .prepare(
      'SELECT COALESCE(SUM(messages),0) AS messages, COALESCE(SUM(joins),0) AS joins, COALESCE(SUM(leaves),0) AS leaves FROM analytics_daily WHERE guild_id = ?'
    )
    .get(guildId);

  const week = db
    .prepare(
      "SELECT COALESCE(SUM(messages),0) AS messages FROM analytics_daily WHERE guild_id = ? AND day >= date('now', '-7 days')"
    )
    .get(guildId);

  return { messages: Number(row.messages), joins: Number(row.joins), leaves: Number(row.leaves), weekMessages: Number(week.messages) };
}

function getTopMembers(guildId, limit = 5) {
  const db = getDatabase();
  return db
    .prepare('SELECT user_id, messages FROM activity_users WHERE guild_id = ? ORDER BY messages DESC LIMIT ?')
    .all(guildId, limit)
    .map((row) => ({ ...row }));
}

module.exports = { trackMessage, trackJoin, trackLeave, getDailyStats, getTotals, getTopMembers };
