'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-gamestats-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser } = require('../src/database/users');
const { addCoins, getBalance, deposit } = require('../src/database/economy');
const { getEconomyStats } = require('../src/database/gameStats');
const blackjack = require('../src/systems/blackjackGame');
const roulette = require('../src/systems/rouletteGame');
const heists = require('../src/database/heists');
getDatabase();
const G = '900000000000000001', U = '111111111111111111', V = '222222222222222222';
ensureUser(U, 'layan'); ensureUser(V, 'kareem');
addCoins(U, 1000); addCoins(V, 1000);
const card = (rank, value) => ({ rank, value, suit: '♠' });
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

// Blackjack win
const win = blackjack.createSession({ userId: U, guildId: G, bet: 100 });
const ws = blackjack.getSession(win.session.id);
ws.game.player = [card('10', 10), card('9', 9)];
ws.game.dealer = [card('10', 10), card('6', 6)];
ws.game.deck = [card('10', 10)];
blackjack.press({ id: ws.id, action: 'stand', userId: U });
// Blackjack push
const push = blackjack.createSession({ userId: U, guildId: G, bet: 100 });
const ps = blackjack.getSession(push.session.id);
ps.game.player = [card('10', 10), card('8', 8)];
ps.game.dealer = [card('10', 10), card('8', 8)];
blackjack.press({ id: ps.id, action: 'stand', userId: U });
// Roulette win
const rl = roulette.createSession({ userId: U, guildId: G, bet: 100, choiceInput: 'red' });
roulette.getSession(rl.session.id).rigged = 19;
roulette.press({ id: rl.session.id, userId: U });
// Heist win then failure
heists.steal({ guildId: G, thiefId: U, victimId: V, random: () => 0.1 });
getDatabase().prepare("UPDATE heists SET created_at = datetime('now','-1 hour')").run();
heists.steal({ guildId: G, thiefId: U, victimId: V, random: () => 0.9 });
// Vault must not count as profit
deposit(U, 200);

const stats = getEconomyStats(U);
assert.strictEqual(stats.blackjackRounds, 2);
assert.strictEqual(stats.blackjackWins, 1);
assert.strictEqual(stats.blackjackPushes, 1);
assert.strictEqual(stats.blackjackLosses, 0);
assert.strictEqual(stats.blackjackNet, 100);
ok('blackjack rounds/wins/pushes/losses and net (+100: win + push)');

assert.strictEqual(stats.rouletteRounds, 1);
assert.strictEqual(stats.rouletteNet, 100);
ok('roulette net does not double count the stake');

assert.strictEqual(stats.heistAttempts, 2);
assert.strictEqual(stats.heistWins, 1);
assert.strictEqual(stats.stolen, 100);
assert.ok(stats.penalties > 0);
ok('heist attempts/wins/stolen/penalties');

assert.strictEqual(stats.vault, getBalance(U).bank);
assert.ok(stats.vault >= 200);
ok('vault balance reported but excluded from game nets');

const db = getDatabase();
const manual = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM transactions WHERE user_id = ? AND kind IN ('blackjack','blackjack_won','blackjack_blackjack','blackjack_push')").get(U).s;
assert.strictEqual(stats.blackjackNet, manual);
ok('stats match the transaction ledger exactly');

closeDatabase();
console.log(`\nGame stats check passed: ${passed} tests.`);
