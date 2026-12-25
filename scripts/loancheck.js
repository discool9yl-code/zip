'use strict';

/** Loan system tests: migration on a copy of the live DB + atomic loan flows. */

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TMP = path.join(os.tmpdir(), `loayx-loancheck-${process.pid}.sqlite`);
const LIVE = path.join(__dirname, '..', 'data', 'loayx.sqlite');
for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(TMP + suffix, { force: true });
  if (fs.existsSync(LIVE + suffix)) fs.copyFileSync(LIVE + suffix, TMP + suffix);
}
process.env.DATABASE_PATH = TMP;

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser } = require('../src/database/users');
const { addCoins } = require('../src/database/economy');
const loans = require('../src/database/loans');

const G = '900000000000000001';
const U = '111111111111111111';

function snapshot(db) {
  return {
    users: db.prepare('SELECT COUNT(*) n FROM users').get().n,
    coins: db.prepare('SELECT COALESCE(SUM(coins),0) s FROM users').get().s,
    version: db.prepare('PRAGMA user_version').get().user_version,
  };
}
let passed = 0;
function ok(name, fn) { fn(); passed += 1; console.log('✔', name); }

// --- migration on a real copy of the live database -------------------------
const pre = (() => {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(TMP, { readOnly: true });
  const snap = snapshot(db);
  db.close();
  return snap;
})();
const db = getDatabase(); // applies migration 12 on the copy
const post = snapshot(db);
assert.strictEqual(post.version, 12, 'migration 12 not applied');
assert.strictEqual(post.users, pre.users, 'user rows changed by the migration');
assert.strictEqual(post.coins, pre.coins, 'wallet balances changed by the migration');
assert.strictEqual(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
console.log(`✔ migration 12 applied on a copy of the live DB (users ${pre.users}, coins ${pre.coins} untouched)`);
passed += 1;

ensureUser(U, 'layan');
addCoins(U, 500);
const wallet = () => getUser(U).coins;

ok('valid loan credits the principal to the wallet', () => {
  const before = wallet();
  const result = loans.createLoan({ guildId: G, borrowerId: U, principal: 1000 });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(wallet(), before + 1000);
  assert.strictEqual(result.loan.total_due, 1100);
});

ok('a second active loan is refused (no duplicates)', () => {
  const result = loans.createLoan({ guildId: G, borrowerId: U, principal: 500 });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'active');
});

ok('invalid amounts and limits are refused', () => {
  assert.strictEqual(loans.createLoan({ guildId: G, borrowerId: U, principal: 0 }).reason, 'amount');
  assert.strictEqual(loans.createLoan({ guildId: G, borrowerId: U, principal: -5 }).reason, 'amount');
  assert.strictEqual(loans.createLoan({ guildId: G, borrowerId: U, principal: 999999 }).reason, 'limit');
});

ok('partial repayment reduces the remaining amount', () => {
  const loan = loans.getActiveLoan(G, U);
  const before = wallet();
  const result = loans.repayLoan({ loanId: loan.id, borrowerId: U, amount: 300 });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.remaining, 800);
  assert.strictEqual(wallet(), before - 300);
});

ok('repayment above the remaining amount is refused', () => {
  const loan = loans.getActiveLoan(G, U);
  const result = loans.repayLoan({ loanId: loan.id, borrowerId: U, amount: 99999 });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'over');
});

ok('repayment without enough balance is refused', () => {
  const loan = loans.getActiveLoan(G, U);
  const walletBefore = wallet();
  const db2 = getDatabase();
  db2.prepare('UPDATE users SET coins = 5 WHERE id = ?').run(U);
  const result = loans.repayLoan({ loanId: loan.id, borrowerId: U, amount: 100 });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'funds');
  assert.strictEqual(getUser(U).coins, 5, 'balance must not change on a refused repayment');
  db2.prepare('UPDATE users SET coins = ? WHERE id = ?').run(walletBefore, U);
});

ok('full repayment closes the loan and cannot be paid twice', () => {
  const loan = loans.getActiveLoan(G, U);
  const result = loans.repayLoan({ loanId: loan.id, borrowerId: U, amount: loan.remaining_amount });
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.status, 'paid');
  const again = loans.repayLoan({ loanId: loan.id, borrowerId: U, amount: 10 });
  assert.strictEqual(again.ok, false);
  assert.strictEqual(again.reason, 'closed');
});

ok('no negative wallet after all operations', () => {
  assert.ok(wallet() >= 0);
});

ok('a new loan is possible after the previous one is paid', () => {
  const result = loans.createLoan({ guildId: G, borrowerId: U, principal: 200 });
  assert.strictEqual(result.ok, true);
});

closeDatabase();
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(TMP + suffix, { force: true });
console.log(`\nLoan check passed: ${passed} tests.`);
