'use strict';

const { getDatabase } = require('./index');

/**
 * Loan policy. These are the defaults for the whole server economy and can be
 * tightened later through guild settings; kept in one place on purpose.
 */
const LOAN_POLICY = {
  interestRate: 0.1, // 10% flat interest for the loan term
  maxPrincipal: 10_000,
  termDays: 7,
  minRepayment: 1,
};

const daysFromNow = (days) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 19).replace('T', ' ');

function walletOf(db, userId) {
  return Number(db.prepare('SELECT coins FROM users WHERE id = ?').get(userId)?.coins ?? 0);
}

/** Creates a loan and credits the principal to the wallet, atomically. */
function createLoan({ guildId, borrowerId, principal }) {
  const amount = Math.floor(Number(principal));
  if (!Number.isInteger(amount) || amount < 1) return { ok: false, reason: 'amount' };
  if (amount > LOAN_POLICY.maxPrincipal) return { ok: false, reason: 'limit', max: LOAN_POLICY.maxPrincipal };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const active = db
      .prepare("SELECT id FROM loans WHERE guild_id = ? AND borrower_id = ? AND status = 'active'")
      .get(guildId, borrowerId);
    if (active) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'active', loanId: active.id };
    }
    const totalDue = Math.round(amount * (1 + LOAN_POLICY.interestRate));
    const result = db
      .prepare(
        `INSERT INTO loans (guild_id, borrower_id, principal, remaining_amount, interest_rate, total_due, due_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(guildId, borrowerId, amount, totalDue, LOAN_POLICY.interestRate, totalDue, daysFromNow(LOAN_POLICY.termDays));
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(amount, borrowerId);
    db.exec('COMMIT');
    return { ok: true, loan: getLoan(Number(result.lastInsertRowid)), credited: amount };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function getLoan(id) {
  return getDatabase().prepare('SELECT * FROM loans WHERE id = ?').get(id) ?? null;
}

function getActiveLoan(guildId, borrowerId) {
  return getDatabase()
    .prepare("SELECT * FROM loans WHERE guild_id = ? AND borrower_id = ? AND status IN ('active','overdue')")
    .get(guildId, borrowerId) ?? null;
}

function listLoans(guildId, borrowerId) {
  return getDatabase()
    .prepare('SELECT * FROM loans WHERE guild_id = ? AND borrower_id = ? ORDER BY id DESC LIMIT 10')
    .all(guildId, borrowerId);
}

/** Repays part or all of a loan from the wallet, atomically. */
function repayLoan({ loanId, borrowerId, amount }) {
  const value = Math.floor(Number(amount));
  if (!Number.isInteger(value) || value < LOAN_POLICY.minRepayment) return { ok: false, reason: 'amount' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId);
    if (!loan || loan.borrower_id !== borrowerId) { db.exec('ROLLBACK'); return { ok: false, reason: 'notfound' }; }
    if (!['active', 'overdue'].includes(loan.status)) { db.exec('ROLLBACK'); return { ok: false, reason: 'closed' }; }
    if (value > loan.remaining_amount) { db.exec('ROLLBACK'); return { ok: false, reason: 'over', remaining: loan.remaining_amount }; }

    const wallet = walletOf(db, borrowerId);
    if (wallet < value) { db.exec('ROLLBACK'); return { ok: false, reason: 'funds', wallet }; }

    const deducted = db
      .prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?')
      .run(value, borrowerId, value);
    if (Number(deducted.changes) !== 1) { db.exec('ROLLBACK'); return { ok: false, reason: 'funds', wallet }; }

    const remaining = loan.remaining_amount - value;
    const paid = loan.paid_amount + value;
    const status = remaining === 0 ? 'paid' : loan.status;
    db.prepare(
      "UPDATE loans SET remaining_amount = ?, paid_amount = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(remaining, paid, status, loanId);
    db.exec('COMMIT');
    return { ok: true, loan: getLoan(loanId), remaining, status, wallet: wallet - value };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

/** Marks active loans past their due date as overdue. */
function markOverdue() {
  const db = getDatabase();
  const result = db
    .prepare("UPDATE loans SET status = 'overdue', updated_at = datetime('now') WHERE status = 'active' AND due_at < datetime('now')")
    .run();
  return Number(result.changes);
}

module.exports = { LOAN_POLICY, createLoan, getLoan, getActiveLoan, listLoans, repayLoan, markOverdue };
