'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-heist-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser } = require('../src/database/users');
const { addCoins, getBalance, deposit, withdraw } = require('../src/database/economy');
const heists = require('../src/database/heists');
getDatabase();
const G = '900000000000000001', THIEF = '111111111111111111', VICTIM = '222222222222222222', POOR = '333333333333333333';
for (const id of [THIEF, VICTIM, POOR]) ensureUser(id, 'u-' + id.slice(0, 4));
addCoins(THIEF, 100); addCoins(VICTIM, 1000); addCoins(POOR, 10);
const wallet = (id) => getUser(id).coins;
const reset = () => getDatabase().prepare('DELETE FROM heists').run();
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const win = heists.steal({ guildId: G, thiefId: THIEF, victimId: VICTIM, random: () => 0.1 });
assert.strictEqual(win.success, true);
assert.strictEqual(wallet(THIEF), 200);
assert.strictEqual(wallet(VICTIM), 900);
ok('successful heist moves the amount atomically');

const cd = heists.steal({ guildId: G, thiefId: THIEF, victimId: VICTIM, random: () => 0.1 });
assert.strictEqual(cd.reason, 'cooldown');
ok('cooldown blocks a second attempt');

reset();
const before = wallet(THIEF);
const fail = heists.steal({ guildId: G, thiefId: THIEF, victimId: VICTIM, random: () => 0.9 });
assert.strictEqual(fail.success, false);
assert.strictEqual(wallet(THIEF), before - fail.penalty);
assert.strictEqual(wallet(VICTIM), 900);
ok('failed heist charges the penalty only');

assert.strictEqual(heists.steal({ guildId: G, thiefId: THIEF, victimId: THIEF }).reason, 'self');
ok('self theft refused');

reset();
assert.strictEqual(heists.steal({ guildId: G, thiefId: THIEF, victimId: POOR }).reason, 'poor');
ok('victim wallet below the minimum refused');

reset();
getDatabase().prepare('UPDATE users SET coins = 10 WHERE id = ?').run(THIEF);
heists.steal({ guildId: G, thiefId: THIEF, victimId: VICTIM, random: () => 0.9 });
assert.strictEqual(wallet(THIEF), 0);
ok('penalty never makes the wallet negative');

const bankBefore = getBalance(VICTIM).bank;
deposit(VICTIM, 100);
assert.strictEqual(getBalance(VICTIM).bank, bankBefore + 100);
withdraw(VICTIM, 40);
assert.strictEqual(getBalance(VICTIM).bank, bankBefore + 60);
assert.strictEqual(getBalance(VICTIM).bank >= 0, true);
ok('vault deposit and withdraw work');

const ledger = getDatabase().prepare("SELECT COUNT(*) n FROM transactions WHERE kind IN ('steal','steal_penalty')").get().n;
assert.ok(ledger >= 3);
ok('every heist is recorded in the ledger');

closeDatabase();
console.log(`\nHeist check passed: ${passed} tests.`);
