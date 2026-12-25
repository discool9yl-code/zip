'use strict';

/**
 * Bank & investments tests (offline, temporary database).
 *
 * Verifies the shared balance, atomic buy/sell/income/upgrade, ownership and
 * funds checks, double-spend prevention, challenge prizes and DB integrity.
 *
 * Run: npm run test:bank
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-bankcheck-${process.pid}.sqlite`);

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser } = require('../src/database/users');
const { addCoins, deposit, withdraw, transfer } = require('../src/database/economy');
const inv = require('../src/database/investments');

const failures = [];
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

const db = getDatabase();
inv.ensureSeeded();
ensureUser('user-a', 'Alice');
ensureUser('user-b', 'Bob');
addCoins('user-a', 100000);
addCoins('user-b', 5000);

test('migration 10 is applied and existing tables/data are intact', () => {
  assert.strictEqual(Number(db.prepare('PRAGMA user_version').get().user_version), 20);
  const alice = getUser('user-a');
  assert.ok(alice.coins >= 100000, 'existing balance lost');
  for (const table of ['users', 'shop_items', 'music_config', 'investment_assets', 'investment_holdings', 'challenges']) {
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(table), `${table} missing`);
  }
  assert.strictEqual(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});

test('asset catalog is seeded once (22 assets, stocks, property, business)', () => {
  const all = db.prepare('SELECT * FROM investment_assets').all();
  assert.strictEqual(all.length, 22);
  assert.strictEqual(all.filter((a) => a.kind === 'stock').length, 14);
  assert.strictEqual(all.filter((a) => a.kind === 'property').length, 4);
  assert.strictEqual(all.filter((a) => a.kind === 'business').length, 4);
  inv.ensureSeeded();
  assert.strictEqual(db.prepare('SELECT COUNT(*) AS n FROM investment_assets').get().n, 22);
});

test('buy debits the shared wallet exactly once', () => {
  const asset = inv.getAsset('stock:lumn');
  const before = getUser('user-a').coins;
  const result = inv.buy('user-a', asset.id, 2);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.cost, asset.price * 2);
  assert.strictEqual(getUser('user-a').coins, before - result.cost);
  assert.strictEqual(inv.getHolding('user-a', asset.id).quantity, 2);
});

test('insufficient funds are rejected without any change', () => {
  const asset = inv.getAsset('stock:aura');
  const poor = getUser('user-b').coins;
  const result = inv.buy('user-b', asset.id, 50);
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'funds');
  assert.strictEqual(getUser('user-b').coins, poor);
  assert.strictEqual(inv.getHolding('user-b', asset.id), undefined);
});

test('double click cannot spend twice (second buy fails when the balance covers one)', () => {
  ensureUser('user-c', 'Cara');
  const asset = inv.getAsset('stock:pixl');
  addCoins('user-c', asset.price);
  const first = inv.buy('user-c', asset.id, 1);
  const second = inv.buy('user-c', asset.id, 1);
  assert.strictEqual(first.ok, true);
  assert.strictEqual(second.ok, false);
  assert.strictEqual(second.reason, 'funds');
  assert.strictEqual(getUser('user-c').coins, 0);
  assert.strictEqual(inv.getHolding('user-c', asset.id).quantity, 1);
});

test('sell credits the wallet and reduces the holding', () => {
  const asset = inv.getAsset('stock:lumn');
  const before = getUser('user-a').coins;
  const result = inv.sell('user-a', asset.id, 1);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(getUser('user-a').coins, before + result.proceeds);
  assert.strictEqual(inv.getHolding('user-a', asset.id).quantity, 1);
});

test('cannot sell more than owned', () => {
  const asset = inv.getAsset('stock:lumn');
  const before = getUser('user-a').coins;
  const result = inv.sell('user-a', asset.id, 5);
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'ownership');
  assert.strictEqual(getUser('user-a').coins, before);
});

test('property income pays once per cooldown', () => {
  const asset = inv.getAsset('property:apartment');
  const buy = inv.buy('user-a', asset.id, 1);
  assert.strictEqual(buy.ok, true);
  const now = Date.now();
  const first = inv.collectIncome('user-a', asset.id, now);
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.amount, asset.income);
  const second = inv.collectIncome('user-a', asset.id, now + 1000);
  assert.strictEqual(second.ok, false);
  assert.strictEqual(second.reason, 'cooldown');
  const third = inv.collectIncome('user-a', asset.id, now + inv.INCOME_COOLDOWN_MS + 1);
  assert.strictEqual(third.ok, true);
});

test('income requires ownership', () => {
  const result = inv.collectIncome('user-b', 'property:apartment', Date.now());
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'ownership');
});

test('upgrade costs scale with the level and require ownership', () => {
  const asset = inv.getAsset('property:apartment');
  const before = getUser('user-a').coins;
  const first = inv.upgrade('user-a', asset.id);
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.cost, asset.upgrade_cost);
  assert.strictEqual(getUser('user-a').coins, before - first.cost);
  const second = inv.upgrade('user-a', asset.id);
  assert.strictEqual(second.cost, asset.upgrade_cost * 2);
  const notOwned = inv.upgrade('user-b', asset.id);
  assert.strictEqual(notOwned.ok, false);
  assert.strictEqual(notOwned.reason, 'ownership');
});

test('stocks cannot be upgraded (no upgrade cost)', () => {
  const result = inv.upgrade('user-a', 'stock:lumn');
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, 'upgrade');
});

test('challenge lifecycle pays the virtual prize exactly once', () => {
  assert.strictEqual(inv.createChallenge({ challengerId: 'user-a', opponentId: 'user-a' }).ok, false);
  const created = inv.createChallenge({ guildId: 'g1', challengerId: 'user-a', opponentId: 'user-b' });
  assert.strictEqual(created.ok, true);
  assert.strictEqual(inv.createChallenge({ guildId: 'g1', challengerId: 'user-a', opponentId: 'user-b' }).reason, 'pending');

  assert.strictEqual(inv.acceptChallenge(created.id, 'user-a').ok, false, 'challenger must not accept');
  assert.strictEqual(inv.acceptChallenge(created.id, 'user-b').ok, true);

  const before = getUser('user-a').coins;
  const first = inv.submitChoice(created.id, 'user-a', 'rock');
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.waiting, true);
  const resolved = inv.submitChoice(created.id, 'user-b', 'scissors');
  assert.strictEqual(resolved.ok, true);
  assert.strictEqual(resolved.winnerId, 'user-a');
  assert.strictEqual(getUser('user-a').coins, before + inv.CHALLENGE_PRIZE);

  const again = inv.submitChoice(created.id, 'user-b', 'paper');
  assert.strictEqual(again.ok, false, 'a finished challenge must not pay again');
  assert.strictEqual(getUser('user-a').coins, before + inv.CHALLENGE_PRIZE);
});

test('a tie pays no prize', () => {
  const created = inv.createChallenge({ challengerId: 'user-a', opponentId: 'user-b' });
  inv.acceptChallenge(created.id, 'user-b');
  inv.submitChoice(created.id, 'user-a', 'paper');
  const before = getUser('user-a').coins;
  const resolved = inv.submitChoice(created.id, 'user-b', 'paper');
  assert.strictEqual(resolved.winnerId, null);
  assert.strictEqual(getUser('user-a').coins, before);
});

test('wealth and investor leaderboards include holdings', () => {
  const wealth = inv.getWealthLeaderboard(5);
  assert.strictEqual(wealth[0].id, 'user-a');
  assert.ok(wealth[0].net > getUser('user-a').coins);
  const investors = inv.getInvestorLeaderboard(5);
  assert.strictEqual(investors[0].id, 'user-a');
  assert.ok(investors[0].invested > 0);
});

test('every operation is stored in the ledger', () => {
  const kinds = new Set(inv.getLedger('user-a', 50).map((row) => row.kind));
  for (const kind of ['buy', 'sell', 'income', 'upgrade', 'challenge']) {
    assert.ok(kinds.has(kind), `missing ledger kind ${kind}`);
  }
});

test('prices stay inside the ±50%..200% band and never go negative', () => {
  for (let index = 0; index < 3; index += 1) inv.tickPrices(Date.now() + index * inv.PRICE_TICK_MS);
  for (const asset of db.prepare('SELECT a.base_price, p.price FROM investment_assets a JOIN investment_prices p ON p.asset_id = a.id').all()) {
    assert.ok(asset.price >= asset.base_price * 0.5, `price ${asset.price} below floor`);
    assert.ok(asset.price <= asset.base_price * 2, `price ${asset.price} above ceiling`);
  }
});

test('deposit and withdraw keep the total balance', () => {
  const before = getUser('user-b');
  const total = before.coins + before.bank;
  assert.ok(deposit('user-b', 1000));
  let now = getUser('user-b');
  assert.strictEqual(now.bank, before.bank + 1000);
  assert.strictEqual(now.coins + now.bank, total);

  assert.ok(withdraw('user-b', 400));
  now = getUser('user-b');
  assert.strictEqual(now.coins + now.bank, total);
});

test('transfer moves coins between members atomically', () => {
  const from = getUser('user-b');
  const to = getUser('user-c');
  const result = transfer('user-b', 'user-c', 100);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(getUser('user-b').coins, from.coins - 100);
  assert.strictEqual(getUser('user-c').coins, to.coins + 100);
  assert.strictEqual(transfer('user-b', 'user-b', 1).ok, false);
});

test('database integrity is intact after every operation', () => {
  assert.strictEqual(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});

closeDatabase();
for (const suffix of ['', '-wal', '-shm']) require('node:fs').rmSync(process.env.DATABASE_PATH + suffix, { force: true });

console.log('');
if (failures.length) {
  console.error(`Bank check failed: ${failures.length} failing, ${passed} passing.`);
  process.exitCode = 1;
} else {
  console.log(`Bank check passed: ${passed} tests.`);
}
