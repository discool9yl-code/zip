'use strict';
const assert = require('node:assert');
const path = require('node:path');
const { judgeGuess, guessReward, WYR_PAIRS, pickWyr, createWyrSession, voteWyr, tallyWyr } = require('../src/systems/socialGames');

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

assert.strictEqual(judgeGuess(50, 50), 'correct');
assert.strictEqual(judgeGuess(50, 49), 'low');
assert.strictEqual(judgeGuess(50, 51), 'high');
assert.strictEqual(judgeGuess(50, 0), 'invalid');
assert.strictEqual(judgeGuess(50, 101), 'invalid');
assert.strictEqual(judgeGuess(50, 3.5), 'invalid');
ok('guess judging: correct/low/high/invalid');

assert.deepStrictEqual(guessReward(6), { points: 30, coins: 6 });
assert.deepStrictEqual(guessReward(0), { points: 0, coins: 1 });
assert.deepStrictEqual(guessReward(-3), { points: 0, coins: 1 });
ok('guess reward scales with attempts left, never negative');

assert.ok(WYR_PAIRS.length >= 12);
for (const pair of WYR_PAIRS) assert.strictEqual(pair.ar.length, 2), assert.strictEqual(pair.en.length, 2);
ok(`${WYR_PAIRS.length} would-you-rather pairs, each with AR+EN options`);

const first = pickWyr(() => 0);
const second = pickWyr(() => 0); // same roll must not repeat the previous pair
assert.notStrictEqual(first.index, second.index);
ok('wyr picker never repeats the previous question');

const session = createWyrSession(WYR_PAIRS[0]);
voteWyr(session, 'u1', 'a');
voteWyr(session, 'u2', 'a');
voteWyr(session, 'u3', 'b');
assert.deepStrictEqual(tallyWyr(session), { a: 2, b: 1, total: 3 });
voteWyr(session, 'u1', 'b'); // switch vote
assert.deepStrictEqual(tallyWyr(session), { a: 1, b: 2, total: 3 });
assert.strictEqual(voteWyr(session, 'u4', 'x'), null);
ok('wyr voting: tally, switching sides, invalid choice rejected');

// Both new commands load and register with aliases.
const { loadCommands } = require('../src/handlers/commands');
const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
assert.ok(commands.has('guess'), 'guess command registered');
assert.ok(commands.has('wyr'), 'wyr command registered');
assert.ok(commands.get('guess').aliases.includes('خمن'));
assert.ok(commands.get('wyr').aliases.includes('لوخيروك'));
ok('guess + wyr registered with Arabic aliases');

console.log(`\nSocial games check passed: ${passed} tests.`);
