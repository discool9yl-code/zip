'use strict';

const { getDatabase } = require('./index');
const { getBalance } = require('./economy');

/** Central per-member economy statistics, derived from the real ledger. */
function getEconomyStats(userId) {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT kind, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n
       FROM transactions
       WHERE user_id = ? AND kind IN
         ('blackjack','blackjack_won','blackjack_blackjack','blackjack_push','roulette','roulette_win','steal','steal_penalty')
       GROUP BY kind`
    )
    .all(userId);
  const by = Object.fromEntries(rows.map((row) => [row.kind, row]));
  const sum = (...kinds) => kinds.reduce((acc, kind) => acc + (by[kind]?.total ?? 0), 0);
  const count = (...kinds) => kinds.reduce((acc, kind) => acc + (by[kind]?.n ?? 0), 0);

  const blackjackRounds = count('blackjack');
  const blackjackWins = count('blackjack_won', 'blackjack_blackjack');
  const blackjackPushes = count('blackjack_push');

  const heists = db
    .prepare(
      `SELECT COUNT(*) AS attempts,
              COALESCE(SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END), 0) AS won,
              COALESCE(SUM(CASE WHEN success = 1 THEN amount ELSE 0 END), 0) AS stolen,
              COALESCE(SUM(CASE WHEN success = 0 THEN amount ELSE 0 END), 0) AS penalties
       FROM heists WHERE thief_id = ?`
    )
    .get(userId);
  const { coins, bank } = getBalance(userId);

  return {
    blackjackNet: sum('blackjack', 'blackjack_won', 'blackjack_blackjack', 'blackjack_push'),
    blackjackRounds,
    blackjackWins,
    blackjackPushes,
    blackjackLosses: blackjackRounds - blackjackWins - blackjackPushes,
    rouletteNet: sum('roulette', 'roulette_win'),
    rouletteRounds: count('roulette'),
    heistAttempts: heists.attempts,
    heistWins: heists.won,
    stolen: heists.stolen,
    penalties: heists.penalties,
    wallet: coins,
    vault: bank,
  };
}

const GAME_KINDS = "'blackjack','blackjack_won','blackjack_blackjack','blackjack_push','roulette','roulette_win'";

/** Wealth ranking: wallet + vault, invalid rows excluded. */
function getWealthLeaderboard(limit = 10) {
  return getDatabase()
    .prepare('SELECT id, username, coins + bank AS wealth FROM users WHERE coins >= 0 AND bank >= 0 ORDER BY wealth DESC, id ASC LIMIT ?')
    .all(limit);
}

/** Game profit ranking from the ledger (bets and winnings in one net). */
function getGameNetLeaderboard(limit = 10) {
  return getDatabase()
    .prepare(
      `SELECT u.username, t.user_id, SUM(t.amount) AS net
       FROM transactions t LEFT JOIN users u ON u.id = t.user_id
       WHERE t.kind IN (${GAME_KINDS})
       GROUP BY t.user_id HAVING SUM(t.amount) <> 0
       ORDER BY net DESC, t.user_id ASC LIMIT ?`
    )
    .all(limit);
}

/** Successful theft totals only. */
function getStolenLeaderboard(limit = 10) {
  return getDatabase()
    .prepare(
      `SELECT u.username, h.thief_id AS user_id, SUM(h.amount) AS stolen, COUNT(*) AS heists
       FROM heists h LEFT JOIN users u ON u.id = h.thief_id
       WHERE h.success = 1 GROUP BY h.thief_id
       ORDER BY stolen DESC, h.thief_id ASC LIMIT ?`
    )
    .all(limit);
}

module.exports = { getEconomyStats, getWealthLeaderboard, getGameNetLeaderboard, getStolenLeaderboard };
