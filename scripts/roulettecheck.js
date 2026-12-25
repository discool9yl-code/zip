'use strict';
const assert = require('node:assert');
const r = require('../src/systems/roulette');
let passed = 0;
const ok = (name) => { passed += 1; console.log('✔', name); };

const counts = { red: 0, black: 0, green: 0 };
for (let n = 0; n <= 36; n += 1) counts[r.colorOf(n)] += 1;
assert.deepStrictEqual(counts, { red: 18, black: 18, green: 1 });
ok('European wheel: 18 red, 18 black, 1 green');

assert.strictEqual(r.spin(() => 0), 0);
assert.strictEqual(r.spin(() => 0.999), 36);
ok('spin stays within 0..36');

assert.deepStrictEqual(r.parseChoice('red'), { type: 'red' });
assert.deepStrictEqual(r.parseChoice('أحمر'), { type: 'red' });
assert.deepStrictEqual(r.parseChoice('zero'), { type: 'zero' });
assert.deepStrictEqual(r.parseChoice('صفر'), { type: 'zero' });
assert.deepStrictEqual(r.parseChoice('17'), { type: 'number', value: 17 });
assert.strictEqual(r.parseChoice('37'), null);
assert.strictEqual(r.parseChoice('xyz'), null);
ok('choice parsing (Arabic + English + validation)');

assert.strictEqual(r.payout({ type: 'red' }, 19, 100), 200);
assert.strictEqual(r.payout({ type: 'red' }, 20, 100), 0);
assert.strictEqual(r.payout({ type: 'black' }, 20, 100), 200);
assert.strictEqual(r.payout({ type: 'number', value: 17 }, 17, 100), 3600);
assert.strictEqual(r.payout({ type: 'number', value: 17 }, 18, 100), 0);
assert.strictEqual(r.payout({ type: 'zero' }, 0, 100), 3600);
assert.strictEqual(r.payout({ type: 'red' }, 0, 100), 0);
ok('payouts: color 2x, number 36x, zero 36x, losses 0');

console.log(`\nRoulette engine check passed: ${passed} tests.`);
