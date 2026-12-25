'use strict';

/** Wallet-to-wallet stealing with a persisted cooldown and an audit log. */

const { getDatabase } = require('./index');
const { getBalance } = require('./economy');

const RULES = {
  cooldownMs: 30 * 60_000,
  minAmount: 50,
  maxAmount: 500,
  share: 0.1,
  chance: 0.45,
  penalty: 50,
};

function lastHeist(guildId, thiefId) {
  return getDatabase()
    .prepare('SELECT * FROM heists WHERE guild_id = ? AND thief_id = ? ORDER BY id DESC LIMIT 1')
    .get(guildId, thiefId) ?? null;
}

function cooldownLeft(guildId, thiefId) {
  const last = lastHeist(guildId, thiefId);
  if (!last) return 0;
  const elapsed = Date.now() - new Date(last.created_at + 'Z').getTime();
  return Math.max(0, RULES.cooldownMs - elapsed);
}

/**
 * Attempts a theft from the victim wallet. `random` is injectable for tests.
 * Everything (both balances, the ledger and the heist log) is one transaction.
 */
function steal({ guildId, thiefId, victimId, random = Math.random }) {
  if (thiefId === victimId) return { ok: false, reason: 'self' };
  const wait = cooldownLeft(guildId, thiefId);
  if (wait > 0) return { ok: false, reason: 'cooldown', wait };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const victim = db.prepare('SELECT coins FROM users WHERE id = ?').get(victimId);
    const thief = db.prepare('SELECT coins FROM users WHERE id = ?').get(thiefId);
    if (!victim || !thief) { db.exec('ROLLBACK'); return { ok: false, reason: 'target' }; }
    if (victim.coins < RULES.minAmount) { db.exec('ROLLBACK'); return { ok: false, reason: 'poor' }; }

    const amount = Math.max(RULES.minAmount, Math.min(RULES.maxAmount, Math.floor(victim.coins * RULES.share)));
    const success = random() < RULES.chance;
    let penalty = 0;

    if (success) {
      const taken = db.prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?').run(amount, victimId, amount);
      if (Number(taken.changes) !== 1) { db.exec('ROLLBACK'); return { ok: false, reason: 'race' }; }
      db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(amount, thiefId);
      db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(victimId, -amount, 'steal', `from:${thiefId}`);
      db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(thiefId, amount, 'steal', `victim:${victimId}`);
    } else {
      penalty = Math.min(RULES.penalty, thief.coins);
      if (penalty > 0) {
        db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(penalty, thiefId);
        db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(thiefId, -penalty, 'steal_penalty', `victim:${victimId}`);
      }
    }

    db.prepare('INSERT INTO heists (guild_id, thief_id, victim_id, amount, success) VALUES (?, ?, ?, ?, ?)').run(guildId, thiefId, victimId, success ? amount : penalty, success ? 1 : 0);
    db.exec('COMMIT');
    return { ok: true, success, amount: success ? amount : 0, penalty, wallet: getBalance(thiefId).coins };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function heistHistory(guildId, thiefId, limit = 5) {
  return getDatabase().prepare('SELECT * FROM heists WHERE guild_id = ? AND thief_id = ? ORDER BY id DESC LIMIT ?').all(guildId, thiefId, limit);
}

module.exports = { RULES, steal, cooldownLeft, heistHistory };
