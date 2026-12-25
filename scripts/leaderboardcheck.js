'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-lb-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser } = require('../src/database/users');
const stats = require('../src/database/gameStats');
getDatabase();
const [A, B, C] = ['111111111111111111', '222222222222222222', '333333333333333333'];
for (const [id, name] of [[A, 'A'], [B, 'B'], [C, 'C']]) ensureUser(id, name);
const db = getDatabase();
const set = (id, coins, bank) => db.prepare('UPDATE users SET coins = ?, bank = ? WHERE id = ?').run(coins, bank, id);
set(A, 100, 900); set(B, 500, 0); set(C, 50, 50);
const tx = (id, amount, kind) => db.prepare('INSERT INTO transactions (user_id, amount, kind) VALUES (?, ?, ?)').run(id, amount, kind);
tx(A, -100, 'blackjack'); tx(A, 150, 'blackjack_won');
tx(B, -100, 'roulette'); tx(B, 300, 'roulette_win');
tx(C, 1000, 'transfer'); // must never count as game profit
const heist = (id, amount, success) => db.prepare('INSERT INTO heists (guild_id, thief_id, victim_id, amount, success) VALUES (?, ?, ?, ?, ?)').run('900000000000000001', id, B, amount, success);
heist(A, 100, 1); heist(C, 300, 1); heist(C, 500, 0);
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const wealth = stats.getWealthLeaderboard();
assert.deepStrictEqual(wealth.map((r) => r.id), [A, B, C]);
assert.strictEqual(wealth[0].wealth, 1000);
ok('wealth ranking uses wallet + vault');

const games = stats.getGameNetLeaderboard();
assert.deepStrictEqual(games.map((r) => r.user_id), [B, A]);
assert.strictEqual(games[0].net, 200);
assert.strictEqual(games[1].net, 50);
ok('game net ranking excludes transfers and orders by profit');

const stolen = stats.getStolenLeaderboard();
assert.deepStrictEqual(stolen.map((r) => r.user_id), [C, A]);
assert.strictEqual(stolen[0].stolen, 300);
assert.strictEqual(stolen[1].stolen, 100);
ok('stolen ranking counts successful heists only');

// tie-break by id must be deterministic
set(C, 500, 0);
const tied = stats.getWealthLeaderboard();
assert.deepStrictEqual(tied.slice(1, 3).map((r) => r.id), [B, C]);
ok('ties are ordered deterministically');

closeDatabase();
console.log(`\nLeaderboard check passed: ${passed} tests.`);
