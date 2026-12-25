'use strict';
const assert = require('node:assert');
const bj = require('../src/systems/blackjack');
const card = (rank, value) => ({ rank, value, suit: '♠' });
let passed = 0;
const ok = (name) => { passed += 1; console.log('✔', name); };

const deck = bj.createDeck();
assert.strictEqual(deck.length, 52);
assert.strictEqual(new Set(deck.map((c) => c.rank + c.suit)).size, 52);
ok('deck has 52 unique cards');

assert.strictEqual(bj.handValue([card('A', 11), card('K', 10)]), 21);
assert.strictEqual(bj.handValue([card('A', 11), card('A', 11), card('9', 9)]), 21);
assert.strictEqual(bj.handValue([card('A', 11), card('A', 11), card('K', 10), card('5', 5)]), 17);
ok('ace counts as 11 or 1 correctly');

assert.strictEqual(bj.isBlackjack([card('A', 11), card('Q', 10)]), true);
assert.strictEqual(bj.isBlackjack([card('7', 7), card('7', 7), card('7', 7)]), false);
ok('blackjack detection');

// deterministic deck: all aces first -> player gets 21 instantly.
const acesFirst = () => 0; // no shuffle effect check here; use controlled session instead
const session = bj.createSession(100);
session.player = [card('10', 10), card('6', 6)];
session.dealer = [card('10', 10), card('6', 6)];
bj.hit(session);
session.player = [card('10', 10), card('9', 9)];
session.dealer = [card('10', 10), card('6', 6)];
session.deck = [card('10', 10)];
bj.stand(session);
assert.strictEqual(session.outcome, 'won');
assert.strictEqual(session.payout, 200);
ok('win pays 2x the bet');

const pushSession = bj.createSession(100);
pushSession.player = [card('10', 10), card('8', 8)];
pushSession.dealer = [card('10', 10), card('8', 8)];
bj.stand(pushSession);
assert.strictEqual(pushSession.outcome, 'push');
assert.strictEqual(pushSession.payout, 100);
ok('push returns the bet');

const bust = bj.createSession(100);
bust.player = [card('10', 10), card('9', 9)];
bust.deck = [card('5', 5)];
bj.hit(bust);
assert.strictEqual(bust.status, 'bust');
assert.strictEqual(bj.stand(bust).payout, 0);
ok('bust loses the bet');

const dealerDraw = bj.createSession(100);
dealerDraw.player = [card('10', 10), card('8', 8)];
dealerDraw.dealer = [card('2', 2), card('3', 3)];
dealerDraw.deck = [card('9', 9), card('9', 9), card('9', 9)];
bj.stand(dealerDraw);
assert.ok(bj.handValue(dealerDraw.dealer) >= 17);
ok('dealer draws to 17');

const bjSession = bj.createSession(100);
bjSession.player = [card('A', 11), card('K', 10)];
bjSession.dealer = [card('10', 10), card('9', 9)];
bj.stand(bjSession);
assert.strictEqual(bjSession.outcome, 'blackjack');
assert.strictEqual(bjSession.payout, 250);
ok('blackjack pays 2.5x');

const doubled = bj.createSession(100);
doubled.player = [card('5', 5), card('6', 6)];
doubled.dealer = [card('10', 10), card('6', 6)];
doubled.deck = [card('10', 10)];
bj.double(doubled);
assert.strictEqual(doubled.bet, 200);
assert.strictEqual(bj.handValue(doubled.player), 21);
ok('double doubles the bet and draws once');

console.log(`\nBlackjack engine check passed: ${passed} tests.`);
