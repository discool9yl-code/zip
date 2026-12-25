'use strict';

const { getDatabase } = require('./index');
const { addCoins } = require('./economy');
const { getJob, levelFor, salaryFor } = require('../data/jobs');

function getActiveJob(guildId, userId) {
  return getDatabase()
    .prepare("SELECT * FROM user_jobs WHERE guild_id = ? AND user_id = ? AND status = 'active'")
    .get(guildId, userId) ?? null;
}

function getHistory(guildId, userId, limit = 5) {
  return getDatabase()
    .prepare('SELECT * FROM user_jobs WHERE guild_id = ? AND user_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, userId, limit);
}

/** Hires the member. Refused while another job is active. */
function hire(guildId, userId, jobId) {
  const job = getJob(jobId);
  if (!job) return { ok: false, reason: 'unknown' };
  if (getActiveJob(guildId, userId)) return { ok: false, reason: 'employed' };
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const active = db.prepare("SELECT id FROM user_jobs WHERE guild_id = ? AND user_id = ? AND status = 'active'").get(guildId, userId);
    if (active) { db.exec('ROLLBACK'); return { ok: false, reason: 'employed' }; }
    const result = db.prepare('INSERT INTO user_jobs (guild_id, user_id, job_id) VALUES (?, ?, ?)').run(guildId, userId, job.id);
    db.exec('COMMIT');
    return { ok: true, job, row: db.prepare('SELECT * FROM user_jobs WHERE id = ?').get(Number(result.lastInsertRowid)) };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function quit(guildId, userId) {
  const db = getDatabase();
  const result = db.prepare("UPDATE user_jobs SET status = 'quit', ended_at = datetime('now') WHERE guild_id = ? AND user_id = ? AND status = 'active'").run(guildId, userId);
  return Number(result.changes) > 0;
}

/**
 * One work shift. The cooldown is claimed with a conditional UPDATE first, so a
 * crash or a double click can never pay twice.
 */
function work(guildId, userId) {
  const entry = getActiveJob(guildId, userId);
  if (!entry) return { ok: false, reason: 'nojob' };
  const job = getJob(entry.job_id);
  if (!job) return { ok: false, reason: 'unknown' };

  const db = getDatabase();
  const claimed = db
    .prepare("UPDATE user_jobs SET last_work = datetime('now') WHERE id = ? AND (last_work IS NULL OR last_work <= datetime('now', ?))")
    .run(entry.id, `-${job.cooldown} seconds`);
  if (Number(claimed.changes) !== 1) {
    const wait = db.prepare("SELECT CAST(strftime('%s', datetime(last_work, ?)) - strftime('%s','now') AS INTEGER) AS s FROM user_jobs WHERE id = ?").get(`+${job.cooldown} seconds`, entry.id)?.s ?? job.cooldown;
    return { ok: false, reason: 'cooldown', wait: Math.max(1, wait) };
  }

  const xp = entry.xp + job.xp;
  const level = levelFor(job, xp);
  const salary = salaryFor(job, level);
  db.prepare('UPDATE user_jobs SET xp = ?, level = ?, total_earned = total_earned + ? WHERE id = ?').run(xp, level, salary, entry.id);
  addCoins(userId, salary);
  return { ok: true, salary, xp, level, job, promoted: level > entry.level };
}

module.exports = { getActiveJob, getHistory, hire, quit, work };
