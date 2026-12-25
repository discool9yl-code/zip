'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');
const { levelFromXp } = require('./levels');
const { MISSIONS, getMission } = require('../data/missions');
const { dayKey, isoWeekKey } = require('../utils/time');

/** Period key: a new day/week/season automatically starts fresh progress. */
function currentPeriodKey(period, seasonId = null) {
  if (period === 'daily') return dayKey();
  if (period === 'weekly') return isoWeekKey();
  if (period === 'seasonal') return `season:${seasonId ?? 0}`;
  return 'all';
}

function getProgressRow(userId, missionId, periodKey) {
  const db = getDatabase();
  const row = db
    .prepare(
      'SELECT * FROM mission_progress WHERE user_id = ? AND mission_id = ? AND period_key = ?'
    )
    .get(userId, missionId, periodKey);
  return row ? { ...row } : null;
}

/**
 * Adds progress to every mission of this activity type.
 * Progress is capped at the mission target, so extra activity never
 * counts twice or overflows.
 */
function addProgress(userId, type, amount, seasonId) {
  const db = getDatabase();
  ensureUser(userId);
  const missions = MISSIONS.filter((mission) => mission.type === type);
  if (!missions.length) return;

  for (const mission of missions) {
    const key = currentPeriodKey(mission.period, seasonId);
    db.prepare(
      `INSERT INTO mission_progress (user_id, mission_id, period_key, progress)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, mission_id, period_key) DO UPDATE SET
         progress = MIN(?, progress + ?)`
    ).run(userId, mission.id, key, Math.min(amount, mission.target), mission.target, amount);
  }
}

/** Returns the user's missions for a period with live progress. */
function listUserMissions(userId, period, seasonId) {
  ensureUser(userId);
  return MISSIONS.filter((mission) => !period || mission.period === period).map((mission) => {
    const key = currentPeriodKey(mission.period, seasonId);
    const row = getProgressRow(userId, mission.id, key);
    const progress = Math.min(row?.progress ?? 0, mission.target);
    return {
      ...mission,
      progress,
      claimed: Boolean(row?.claimed),
      complete: progress >= mission.target,
    };
  });
}

/**
 * Claims one mission reward inside a single atomic transaction.
 * Returns { ok: false, reason } for unknown, incomplete or claimed missions.
 */
function claimMission(userId, missionId, seasonId) {
  const mission = getMission(missionId);
  if (!mission) return { ok: false, reason: 'unknown' };

  const db = getDatabase();
  ensureUser(userId);
  const key = currentPeriodKey(mission.period, seasonId);

  db.exec('BEGIN IMMEDIATE');
  try {
    const row = getProgressRow(userId, missionId, key);
    if (!row || row.progress < mission.target) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'incomplete' };
    }
    if (row.claimed) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'claimed' };
    }

    db.prepare(
      'UPDATE mission_progress SET claimed = 1 WHERE user_id = ? AND mission_id = ? AND period_key = ?'
    ).run(userId, missionId, key);

    const reward = mission.reward;
    if (reward.coins) {
      db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(
        reward.coins,
        userId
      );
      db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(
        userId,
        reward.coins,
        'mission',
        missionId
      );
    }
    if (reward.xp) {
      db.prepare("UPDATE users SET xp = xp + ?, updated_at = datetime('now') WHERE id = ?").run(
        reward.xp,
        userId
      );
      const user = getUser(userId);
      db.prepare('UPDATE users SET level = ? WHERE id = ?').run(levelFromXp(user.xp), userId);
    }
    if (reward.item) {
      db.prepare(
        `INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, 1)
         ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = quantity + 1`
      ).run(userId, reward.item);
    }

    db.exec('COMMIT');
    return { ok: true, mission };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Claims every completed, unclaimed mission of a period. */
function claimAll(userId, period, seasonId) {
  const results = [];
  for (const mission of listUserMissions(userId, period, seasonId)) {
    if (mission.complete && !mission.claimed) {
      results.push(claimMission(userId, mission.id, seasonId));
    }
  }
  return results;
}

module.exports = {
  currentPeriodKey,
  getProgressRow,
  addProgress,
  listUserMissions,
  claimMission,
  claimAll,
};
