'use strict';
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const ffmpeg = require('ffmpeg-static');
const { FILTERS, ORDER, resolveFilter, filterChain, nextFilter } = require('../src/music/filters');
const { BITRATE, applyBitrate } = require('../src/music/stream');
const { createQueueState } = require('../src/music/queue');

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

assert.strictEqual(BITRATE, 96000);
ok('bitrate is 96 kbps');

assert.ok(ORDER.includes('off') && ORDER.includes('bass') && ORDER.includes('nightcore') && ORDER.includes('8d'));
assert.strictEqual(filterChain('off'), '');
ok('off filter leaves audio untouched');

for (const key of ORDER) {
  if (key === 'off') continue;
  const af = filterChain(key);
  assert.ok(af.length > 0, `${key} needs a chain`);
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.5', '-af', af, '-f', 'null', '-'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, `${key} failed: ${(r.stderr || '').slice(0, 200)}`);
}
ok(`every filter chain runs in real ffmpeg (${ORDER.length - 1} filters)`);

assert.strictEqual(resolveFilter('bassboost'), 'bass');
assert.strictEqual(resolveFilter('باس'), 'bass');
assert.strictEqual(resolveFilter('NightCore'), 'nightcore');
assert.strictEqual(resolveFilter('بعيد'), 'distant');
assert.strictEqual(resolveFilter('8D'), '8d');
assert.strictEqual(resolveFilter('nope-not-real'), null);
ok('aliases (EN + Arabic) resolve, unknown returns null');

let key = 'off';
const seen = new Set();
for (let i = 0; i < ORDER.length; i += 1) { key = nextFilter(key); seen.add(key); }
assert.strictEqual(seen.size, ORDER.length);
assert.strictEqual(nextFilter(ORDER[ORDER.length - 1]), 'off');
ok('panel cycle visits every filter then wraps to off');

assert.strictEqual(createQueueState({}).filter, 'off');
assert.strictEqual(createQueueState({ filter: 'bass' }).filter, 'bass');
ok('queue state carries the filter');

const fake = { encoder: { setBitrate(v) { this.v = v; } } };
applyBitrate(fake);
assert.strictEqual(fake.encoder.v, 96000);
applyBitrate({}); // no encoder: must not throw
applyBitrate(null);
ok('applyBitrate sets 96k when encoder exists, safe otherwise');

console.log(`\nFilter check passed: ${passed} tests.`);
