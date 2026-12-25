'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');

const DAILY_REWARD = 100;
const WEEKLY_REWARD = 500;

function getBalance(userId) {
  ensureUser(userId);
  const user = getUser(userId);
  return { coins: user.coins, bank: user.bank };
}

function addCoins(userId, amount) {
  const db = getDatabase();
  ensureUser(userId);
  db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(
    amount,
    userId
  );
  return getUser(userId).coins;
}

function recordTransaction(db, userId, amount, kind, note = null) {
  db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(
    userId,
    amount,
    kind,
    note
  );
}

function claimDaily(userId) {
  const db = getDatabase();
  ensureUser(userId);
  const today = new Date().toISOString().slice(0, 10);
  const row = db.prepare('SELECT last_claim FROM daily_claims WHERE user_id = ?').get(userId);

  if (row && row.last_claim === today) return { claimed: false };

  db.prepare(
    'INSERT INTO daily_claims (user_id, last_claim) VALUES (?, ?) ' +
      'ON CONFLICT (user_id) DO UPDATE SET last_claim = excluded.last_claim'
  ).run(userId, today);

  const coins = addCoins(userId, DAILY_REWARD);
  recordTransaction(db, userId, DAILY_REWARD, 'daily');
  return { claimed: true, amount: DAILY_REWARD, coins };
}

function claimWeekly(userId) {
  const db = getDatabase();
  ensureUser(userId);
  const week = `${new Date().getUTCFullYear()}-W${Math.ceil(((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7)}`;
  const row = db.prepare('SELECT last_claim FROM weekly_claims WHERE user_id = ?').get(userId);

  if (row && row.last_claim === week) return { claimed: false };

  db.prepare(
    'INSERT INTO weekly_claims (user_id, last_claim) VALUES (?, ?) ' +
      'ON CONFLICT (user_id) DO UPDATE SET last_claim = excluded.last_claim'
  ).run(userId, week);

  const coins = addCoins(userId, WEEKLY_REWARD);
  recordTransaction(db, userId, WEEKLY_REWARD, 'weekly');
  return { claimed: true, amount: WEEKLY_REWARD, coins };
}

/** Deposits coins from the wallet into the bank. */
function deposit(userId, amount) {
  const db = getDatabase();
  ensureUser(userId);

  db.exec('BEGIN IMMEDIATE');
  try {
    const user = getUser(userId);
    if (amount < 1 || user.coins < amount) {
      db.exec('ROLLBACK');
      return null;
    }
    db.prepare(
      "UPDATE users SET coins = coins - ?, bank = bank + ?, updated_at = datetime('now') WHERE id = ?"
    ).run(amount, amount, userId);
    recordTransaction(db, userId, -amount, 'deposit');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return getBalance(userId);
}

/** Withdraws coins from the bank into the wallet. */
function withdraw(userId, amount) {
  const db = getDatabase();
  ensureUser(userId);

  db.exec('BEGIN IMMEDIATE');
  try {
    const user = getUser(userId);
    if (amount < 1 || user.bank < amount) {
      db.exec('ROLLBACK');
      return null;
    }
    db.prepare(
      "UPDATE users SET coins = coins + ?, bank = bank - ?, updated_at = datetime('now') WHERE id = ?"
    ).run(amount, amount, userId);
    recordTransaction(db, userId, amount, 'withdraw');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return getBalance(userId);
}

/** Transfers coins between two users atomically. */
function transfer(fromId, toId, amount) {
  if (fromId === toId) return { ok: false, reason: 'self' };
  const db = getDatabase();
  ensureUser(fromId);
  ensureUser(toId);

  db.exec('BEGIN IMMEDIATE');
  try {
    const from = getUser(fromId);
    if (amount < 1 || from.coins < amount) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'funds' };
    }
    db.prepare(
      "UPDATE users SET coins = coins - ?, updated_at = datetime('now') WHERE id = ?"
    ).run(amount, fromId);
    db.prepare(
      "UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?"
    ).run(amount, toId);
    recordTransaction(db, fromId, -amount, 'transfer-out', toId);
    recordTransaction(db, toId, amount, 'transfer-in', fromId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return { ok: true, balance: getBalance(fromId) };
}

function getTransactions(userId, limit = 10) {
  ensureUser(userId);
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit)
    .map((row) => ({ ...row }));
}

function getRichest(limit = 10, guildId = null) {
  const db = getDatabase();
  // With a guildId only members seen in that server rank (no cross-server leaks).
  if (guildId) {
    return db
      .prepare(
        `SELECT u.id, u.username, u.coins, u.bank, u.coins + u.bank AS total
         FROM users u
         WHERE u.id IN (SELECT user_id FROM member_guilds WHERE guild_id = ?)
         ORDER BY total DESC
         LIMIT ?`
      )
      .all(guildId, limit)
      .map((row) => ({ ...row }));
  }
  return db
    .prepare(
      'SELECT id, username, coins, bank, coins + bank AS total FROM users ORDER BY total DESC LIMIT ?'
    )
    .all(limit)
    .map((row) => ({ ...row }));
}

module.exports = {
  DAILY_REWARD,
  WEEKLY_REWARD,
  getBalance,
  addCoins,
  claimDaily,
  claimWeekly,
  deposit,
  withdraw,
  transfer,
  getTransactions,
  getRichest,
};
