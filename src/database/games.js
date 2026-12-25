'use strict';

const { getDatabase } = require('./index');
const { ensureUser } = require('./users');

/** Records one finished game round. */
function addGameResult(userId, game, points, correct = 1) {
  const db = getDatabase();
  ensureUser(userId);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO game_scores (user_id, game, points, wins, played, best_streak)
       VALUES (?, ?, ?, ?, 1, ?)
       ON CONFLICT (user_id, game) DO UPDATE SET
         points = points + excluded.points,
         wins = wins + excluded.wins,
         played = played + 1,
         best_streak = MAX(best_streak, excluded.best_streak),
         updated_at = datetime('now')`
    ).run(userId, game, points, correct, correct);
    db.prepare('INSERT INTO game_history (user_id, game, points, correct) VALUES (?, ?, ?, ?)').run(
      userId,
      game,
      points,
      correct
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function getUserStats(userId) {
  ensureUser(userId);
  const db = getDatabase();
  const rows = db
    .prepare('SELECT * FROM game_scores WHERE user_id = ? ORDER BY points DESC')
    .all(userId)
    .map((row) => ({ ...row }));

  return {
    games: rows,
    points: rows.reduce((total, row) => total + row.points, 0),
    wins: rows.reduce((total, row) => total + row.wins, 0),
  };
}

function getTopAll(limit = 10) {
  const db = getDatabase();
  return db
    .prepare(
      'SELECT user_id, SUM(points) AS points, SUM(wins) AS wins FROM game_scores GROUP BY user_id ORDER BY points DESC LIMIT ?'
    )
    .all(limit)
    .map((row) => ({ ...row }));
}

function getTopWeekly(limit = 10) {
  const db = getDatabase();
  return db
    .prepare(
      `SELECT user_id, SUM(points) AS points, SUM(correct) AS wins
       FROM game_history
       WHERE created_at >= datetime('now', '-7 days')
       GROUP BY user_id ORDER BY points DESC LIMIT ?`
    )
    .all(limit)
    .map((row) => ({ ...row }));
}

function countPlayed(userId, game) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT played FROM game_scores WHERE user_id = ? AND game = ?')
    .get(userId, game);
  return Number(row?.played ?? 0);
}

function getGameLeaderboard(game, limit = 10) {
  const db = getDatabase();
  return db.prepare('SELECT user_id, points, wins, played FROM game_scores WHERE game = ? ORDER BY points DESC, wins DESC LIMIT ?').all(game, limit).map((r) => ({ ...r }));
}

function getUserGameRow(userId, game) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM game_scores WHERE user_id = ? AND game = ?').get(userId, game);
  return row ? { ...row } : null;
}

module.exports = { addGameResult, getUserStats, getTopAll, getTopWeekly, countPlayed, getGameLeaderboard, getUserGameRow };
