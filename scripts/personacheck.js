'use strict';
const assert = require('node:assert');
const { POOLS, persona } = require('../src/i18n/persona');
let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

for (const [situation, pool] of Object.entries(POOLS)) {
  assert.ok(pool.length >= 3, `${situation} needs at least 3 lines`);
  for (let i = 0; i < 30; i += 1) {
    const line = persona(situation);
    assert.ok(pool.includes(line), `${situation}: unexpected line ${line}`);
  }
}
ok('every situation has a pool and only returns its own lines');

let repeats = 0;
let previous = persona('success');
for (let i = 0; i < 60; i += 1) {
  const line = persona('success');
  if (line === previous) repeats += 1;
  previous = line;
}
assert.strictEqual(repeats, 0);
ok('no immediate repetition over 60 picks');

assert.strictEqual(persona('cooldown', { seconds: 42 }).includes('42'), true);
ok('placeholders are filled');

assert.ok(persona('unknown-situation').length > 0);
ok('unknown situation falls back safely');

const formal = Object.values(POOLS).flat().filter((line) => /يرجى|يتعذر|تم بنجاح|عزيزي المستخدم/.test(line));
assert.deepStrictEqual(formal, []);
ok('no formal customer-service phrasing');

console.log(`\nPersona check passed: ${passed} tests.`);
