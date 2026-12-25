'use strict';

const { getDatabase } = require('./index');
const { ensureUser } = require('./users');
const { levelFromXp } = require('./levels');
const {
  SEASON_DURATION_DAYS,
  MAX_LEVEL,
  XP_PER_LEVEL,
  getReward,
  levelFromSeasonXp,
} = require('../data/seasons');

/**
 * Returns the active season, creating the first one or the next one
 * when the current season has ended. Old seasons are never deleted.
 */
function ensureCurrentSeason() {
  const db = getDatabase();
  let latest = db.prepare('SELECT * FROM seasons ORDER BY id DESC LIMIT 1').get();

  if (!latest) {
    const now = Date.now();
    db.prepare('INSERT INTO seasons (name, starts_at, ends_at) VALUES (?, ?, ?)').run(
      'Season 1',
      now,
      now + SEASON_DURATION_DAYS * 86_400_000
    );
    return ensureCurrentSeason();
  }

  latest = { ...latest };
  if (Date.now() > latest.ends_at) {
    const nextNumber = latest.id + 1;
    db.prepare('INSERT INTO seasons (name, starts_at, ends_at) VALUES (?, ?, ?)').run(
      `Season ${nextNumber}`,
      latest.ends_at,
      latest.ends_at + SEASON_DURATION_DAYS * 86_400_000
    );
    return ensureCurrentSeason();
  }

  return latest;
}

function getSeasonProgress(userId, seasonId) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM season_progress WHERE user_id = ? AND season_id = ?')
    .get(userId, seasonId);
  return row ? { ...row } : { user_id: userId, season_id: seasonId, xp: 0 };
}

/** Adds Season XP. Permanent user data (level, achievements) is untouched. */
function addSeasonXp(userId, amount) {
  if (amount <= 0) return null;
  const db = getDatabase();
  ensureUser(userId);
  const season = ensureCurrentSeason();

  db.prepare(
    `INSERT INTO season_progress (user_id, season_id, xp) VALUES (?, ?, ?)
     ON CONFLICT (user_id, season_id) DO UPDATE SET xp = xp + ?`
  ).run(userId, season.id, amount, amount);

  return getSeasonProgress(userId, season.id);
}

function getSeasonView(userId, seasonId) {
  const season = ensureCurrentSeason();
  const progress = getSeasonProgress(userId, seasonId ?? season.id);
  const level = levelFromSeasonXp(progress.xp);

  return {
    season,
    xp: progress.xp,
    level,
    percent: level >= MAX_LEVEL ? 100 : Math.round(((progress.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100),
    nextLevelXp: level >= MAX_LEVEL ? 0 : level * XP_PER_LEVEL - progress.xp,
  };
}

function getClaimedLevels(userId, seasonId) {
  const db = getDatabase();
  return new Set(
    db
      .prepare('SELECT level FROM season_claims WHERE user_id = ? AND season_id = ?')
      .all(userId, seasonId)
      .map((row) => row.level)
  );
}

/**
 * Claims the reward of one Season Pass level atomically.
 * Requires the level to be reached and not claimed before.
 */
function claimSeasonReward(userId, level) {
  const season = ensureCurrentSeason();
  const reward = getReward(level);
  if (!reward) return { ok: false, reason: 'unknown' };

  const db = getDatabase();
  ensureUser(userId);

  db.exec('BEGIN IMMEDIATE');
  try {
    const progress = getSeasonProgress(userId, season.id);
    if (levelFromSeasonXp(progress.xp) < level) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'locked' };
    }

    const already = db
      .prepare('SELECT 1 FROM season_claims WHERE user_id = ? AND season_id = ? AND level = ?')
      .get(userId, season.id, level);
    if (already) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'claimed' };
    }

    db.prepare('INSERT INTO season_claims (user_id, season_id, level) VALUES (?, ?, ?)').run(
      userId,
      season.id,
      level
    );

    if (reward.coins) {
      db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(
        reward.coins,
        userId
      );
      db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(
        userId,
        reward.coins,
        'season',
        `level-${level}`
      );
    }
    if (reward.xp) {
      db.prepare("UPDATE users SET xp = xp + ?, updated_at = datetime('now') WHERE id = ?").run(
        reward.xp,
        userId
      );
    }
    if (reward.item) {
      db.prepare(
        `INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, 1)
         ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = quantity + 1`
      ).run(userId, reward.item);
    }

    db.exec('COMMIT');
    return { ok: true, reward };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function getSeasonLeaderboard(seasonId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare('SELECT user_id, xp FROM season_progress WHERE season_id = ? ORDER BY xp DESC LIMIT ?')
    .all(seasonId, limit)
    .map((row) => ({ ...row }));
}

function getUserSeasonPosition(userId, seasonId) {
  const db = getDatabase();
  const row = db
    .prepare(
      'SELECT COUNT(*) + 1 AS position FROM season_progress WHERE season_id = ? AND xp > (SELECT COALESCE((SELECT xp FROM season_progress WHERE user_id = ? AND season_id = ?), 0))'
    )
    .get(seasonId, userId, seasonId);
  return Number(row.position);
}

function listPastSeasons(limit = 5) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM seasons WHERE ends_at < ? ORDER BY id DESC LIMIT ?')
    .all(Date.now(), limit)
    .map((row) => ({ ...row }));
}

module.exports = {
  ensureCurrentSeason,
  getSeasonProgress,
  addSeasonXp,
  getSeasonView,
  getClaimedLevels,
  claimSeasonReward,
  getSeasonLeaderboard,
  getUserSeasonPosition,
  listPastSeasons,
};
