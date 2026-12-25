'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-bjgame-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, getUser } = require('../src/database/users');
const { addCoins } = require('../src/database/economy');
const game = require('../src/systems/blackjackGame');
getDatabase();
const U = '111111111111111111', OTHER = '222222222222222222', G = '900000000000000001';
ensureUser(U, 'layan'); ensureUser(OTHER, 'kareem'); addCoins(U, 1000);
const card = (rank, value) => ({ rank, value, suit: '♠' });
const wallet = () => getUser(U).coins;
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const win = game.createSession({ userId: U, guildId: G, bet: 100 });
assert.strictEqual(wallet(), 900);
const ws = game.getSession(win.session.id);
ws.game.player = [card('10', 10), card('9', 9)];
ws.game.dealer = [card('10', 10), card('6', 6)];
ws.game.deck = [card('10', 10)];
const w = game.press({ id: ws.id, action: 'stand', userId: U });
assert.strictEqual(w.session.game.outcome, 'won');
assert.strictEqual(wallet(), 1100);
ok('win pays 2x and debits the bet once');

const lose = game.createSession({ userId: U, guildId: G, bet: 100 });
const ls = game.getSession(lose.session.id);
ls.game.player = [card('10', 10), card('8', 8)];
ls.game.dealer = [card('10', 10), card('10', 10)];
game.press({ id: ls.id, action: 'stand', userId: U });
assert.strictEqual(wallet(), 1000);
ok('loss keeps the debited bet');

const push = game.createSession({ userId: U, guildId: G, bet: 100 });
const ps = game.getSession(push.session.id);
ps.game.player = [card('10', 10), card('8', 8)];
ps.game.dealer = [card('10', 10), card('8', 8)];
game.press({ id: ps.id, action: 'stand', userId: U });
assert.strictEqual(wallet(), 1000);
ok('push returns the bet');

const dbl = game.createSession({ userId: U, guildId: G, bet: 100 });
const ds = game.getSession(dbl.session.id);
ds.game.player = [card('5', 5), card('6', 6)];
ds.game.dealer = [card('10', 10), card('9', 9)];
ds.game.deck = [card('10', 10)];
game.press({ id: ds.id, action: 'double', userId: U });
assert.strictEqual(ds.bet, 200);
assert.strictEqual(wallet(), 1200);
ok('double debits once and pays correctly');

const again = game.press({ id: ds.id, action: 'hit', userId: U });
assert.strictEqual(again.error, 'expired');
ok('a finished session cannot be pressed again');

const other = game.createSession({ userId: U, guildId: G, bet: 50 });
const before = wallet();
const intruder = game.press({ id: other.session.id, action: 'hit', userId: OTHER });
assert.strictEqual(intruder.error, 'owner');
assert.strictEqual(wallet(), before);
ok('another member cannot act on someone else session');

const expired = game.createSession({ userId: U, guildId: G, bet: 50 });
game.getSession(expired.session.id).expires = Date.now() - 1;
assert.strictEqual(game.press({ id: expired.session.id, action: 'hit', userId: U }).error, 'expired');
ok('expired sessions are refused');

const poor = game.createSession({ userId: U, guildId: G, bet: 50 });
getDatabase().prepare('UPDATE users SET coins = 0 WHERE id = ?').run(U);
const noFunds = game.press({ id: poor.session.id, action: 'double', userId: U });
assert.strictEqual(noFunds.error, 'funds');
assert.ok(game.getSession(poor.session.id), 'session must stay usable after a failed double');
ok('economy failure is handled without losing the session');

closeDatabase();
console.log(`\nBlackjack game check passed: ${passed} tests.`);
