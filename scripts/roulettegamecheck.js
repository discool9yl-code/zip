'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-roulette-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser } = require('../src/database/users');
const { addCoins } = require('../src/database/economy');
const game = require('../src/systems/rouletteGame');
getDatabase();
const U = '111111111111111111', OTHER = '222222222222222222', G = '900000000000000001';
ensureUser(U, 'layan'); ensureUser(OTHER, 'kareem'); addCoins(U, 1000);
const wallet = () => getUser(U).coins;
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const win = game.createSession({ userId: U, guildId: G, bet: 100, choiceInput: 'red' });
assert.strictEqual(wallet(), 900);
game.getSession(win.session.id).rigged = 19; // red
const w = game.press({ id: win.session.id, userId: U });
assert.strictEqual(w.session.gross, 200);
assert.strictEqual(wallet(), 1100);
assert.strictEqual(game.press({ id: win.session.id, userId: U }).error, 'done');
ok('red win pays 2x, debits once, second press refused');

const lose = game.createSession({ userId: U, guildId: G, bet: 100, choiceInput: 'black' });
game.getSession(lose.session.id).rigged = 19; // red
game.press({ id: lose.session.id, userId: U });
assert.strictEqual(wallet(), 1000);
ok('losing color keeps the debited bet');

const number = game.createSession({ userId: U, guildId: G, bet: 100, choiceInput: '17' });
game.getSession(number.session.id).rigged = 17;
game.press({ id: number.session.id, userId: U });
assert.strictEqual(wallet(), 4500);
ok('single number pays 36x');

const zero = game.createSession({ userId: U, guildId: G, bet: 100, choiceInput: 'zero' });
game.getSession(zero.session.id).rigged = 0;
game.press({ id: zero.session.id, userId: U });
assert.strictEqual(wallet(), 8000);
ok('zero bet pays 36x on green');

const other = game.createSession({ userId: U, guildId: G, bet: 50, choiceInput: 'red' });
const before = wallet();
assert.strictEqual(game.press({ id: other.session.id, userId: OTHER }).error, 'owner');
assert.strictEqual(wallet(), before);
ok('another member cannot spin someone else session');

const expired = game.createSession({ userId: U, guildId: G, bet: 50, choiceInput: 'red' });
game.getSession(expired.session.id).expires = Date.now() - 1;
assert.strictEqual(game.press({ id: expired.session.id, userId: U }).error, 'expired');
ok('expired session refused');

const db = getDatabase();
db.prepare('UPDATE users SET coins = 5 WHERE id = ?').run(U);
assert.strictEqual(game.createSession({ userId: U, guildId: G, bet: 100, choiceInput: 'red' }).error, 'funds');
ok('economy failure (insufficient funds) refuses the session');

closeDatabase();
console.log(`\nRoulette game check passed: ${passed} tests.`);
