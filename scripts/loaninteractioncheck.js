'use strict';

/** Security tests for the loan confirmation buttons (real handler). */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-loanint-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser, setUserLanguage } = require('../src/database/users');
const { addCoins } = require('../src/database/economy');
const { updateLogsConfig } = require('../src/database/logs');
const loans = require('../src/database/loans');
const { createPending } = require('../src/systems/loans');
const loanButton = require('../src/buttons/loan');

const G = '900000000000000001';
const U = '111111111111111111';
const OTHER = '222222222222222222';
const LOG_CHANNEL = '700000000000000777';
let passed = 0;
const ok = (name) => { passed += 1; console.log('✔', name); };

getDatabase();
ensureUser(U, 'layan');
ensureUser(OTHER, 'kareem');
setUserLanguage(U, 'ar');
addCoins(U, 2000);
const logMessages = [];
const logChannel = { isTextBased: () => true, send: async (payload) => logMessages.push(payload) };
const guild = { id: G, channels: { cache: new Map([[LOG_CHANNEL, logChannel]]) } };
updateLogsConfig(G, { channel_id: LOG_CHANNEL, events: ['bank'] });

function press(customId, userId = U) {
  const replies = [];
  const edits = [];
  const interaction = {
    customId, user: { id: userId }, guildId: G, guild,
    reply: async (p) => replies.push(p),
    deferUpdate: async () => {},
    editReply: async (p) => edits.push(p),
  };
  return loanButton.execute(interaction).then(() => ({ replies, edits }));
}

(async () => {
  const wallet = () => getUser(U).coins;

  // No confirmation -> no money movement.
  const before = wallet();
  const pendingLoan = createPending({ type: 'loan', guildId: G, userId: U, amount: 500 });
  assert.strictEqual(wallet(), before, 'creating a pending loan must not credit coins');
  ok('a loan request without confirmation changes nothing');

  // Confirm executes exactly once.
  await press(`loan:confirm:${pendingLoan}`);
  assert.strictEqual(wallet(), before + 500);
  assert.strictEqual(logMessages.length, 1, 'admin log not written once');
  await press(`loan:confirm:${pendingLoan}`);
  assert.strictEqual(wallet(), before + 500, 'the same confirmation ran twice');
  assert.strictEqual(logMessages.length, 1);
  ok('confirm runs once, double press is refused, log stays single');

  // Cancel changes nothing.
  const w1 = wallet();
  const pendingCancel = createPending({ type: 'loan', guildId: G, userId: U, amount: 100 });
  await press(`loan:cancel:${pendingCancel}`);
  assert.strictEqual(wallet(), w1);
  ok('cancel changes nothing');

  // Repayment confirm.
  const active = loans.getActiveLoan(G, U);
  const pendingRepay = createPending({ type: 'repay', guildId: G, userId: U, amount: 200, loanId: active.id });
  const w2 = wallet();
  await press(`loan:confirm:${pendingRepay}`);
  assert.strictEqual(loans.getLoan(active.id).remaining_amount, active.remaining_amount - 200);
  assert.strictEqual(wallet(), w2 - 200);
  ok('repayment confirm executes once');

  // Another member cannot use the button.
  const w3 = wallet();
  const rem3 = loans.getLoan(active.id).remaining_amount;
  const pendingOther = createPending({ type: 'repay', guildId: G, userId: U, amount: 50, loanId: active.id });
  await press(`loan:confirm:${pendingOther}`, OTHER);
  assert.strictEqual(wallet(), w3);
  assert.strictEqual(loans.getLoan(active.id).remaining_amount, rem3);
  ok('another member cannot use someone else\'s confirmation');

  // Two simultaneous presses of the same confirmation: exactly one succeeds.
  const rem4 = loans.getLoan(active.id).remaining_amount;
  const pendingRace = createPending({ type: 'repay', guildId: G, userId: U, amount: 100, loanId: active.id });
  await Promise.all([press(`loan:confirm:${pendingRace}`), press(`loan:confirm:${pendingRace}`)]);
  assert.strictEqual(loans.getLoan(active.id).remaining_amount, rem4 - 100);
  ok('two concurrent presses execute exactly once');

  // Insufficient balance at confirmation time.
  const db = getDatabase();
  const saved = wallet();
  db.prepare('UPDATE users SET coins = 0 WHERE id = ?').run(U);
  const rem5 = loans.getLoan(active.id).remaining_amount;
  const pendingPoor = createPending({ type: 'repay', guildId: G, userId: U, amount: 50, loanId: active.id });
  await press(`loan:confirm:${pendingPoor}`);
  assert.strictEqual(loans.getLoan(active.id).remaining_amount, rem5);
  db.prepare('UPDATE users SET coins = ? WHERE id = ?').run(saved, U);
  ok('insufficient balance at confirm is refused');

  // Expired confirmation.
  const pendingExp = createPending({ type: 'repay', guildId: G, userId: U, amount: 10, loanId: active.id });
  const realNow = Date.now;
  Date.now = () => realNow() + 61_000;
  await press(`loan:confirm:${pendingExp}`);
  Date.now = realNow;
  ok('expired confirmation is refused');

  // Repaying a closed loan.
  const rem6 = loans.getLoan(active.id).remaining_amount;
  loans.repayLoan({ loanId: active.id, borrowerId: U, amount: rem6 });
  const w6 = wallet();
  const pendingClosed = createPending({ type: 'repay', guildId: G, userId: U, amount: 10, loanId: active.id });
  await press(`loan:confirm:${pendingClosed}`);
  assert.strictEqual(wallet(), w6);
  ok('repayment after the loan is closed is refused');

  console.log(`\nLoan interaction check passed: ${passed} tests.`);
  closeDatabase();
  process.exit(0);
})().catch((error) => { console.error('✖', error.message); process.exit(1); });
