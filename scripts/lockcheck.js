'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { acquireSingleInstanceLock } = require('../src/utils/single-instance');

const lockPath = path.join(os.tmpdir(), `loayx-lock-${process.pid}.lock`);
fs.rmSync(lockPath, { force: true });

const first = acquireSingleInstanceLock(lockPath);
assert.strictEqual(first.ok, true, 'first instance must get the lock');
assert.strictEqual(fs.readFileSync(lockPath, 'utf8'), String(process.pid));

// A live foreign PID (the parent) must be treated as the holder.
fs.writeFileSync(lockPath, String(process.ppid));
const second = acquireSingleInstanceLock(lockPath);
assert.strictEqual(second.ok, false, 'a second instance must be refused');
assert.strictEqual(second.pid, process.ppid);

// A stale PID (dead process) must not block startup.
fs.writeFileSync(lockPath, '999999');
const third = acquireSingleInstanceLock(lockPath);
assert.strictEqual(third.ok, true, 'stale lock must be reclaimed');
third.release();
assert.strictEqual(fs.existsSync(lockPath), false, 'release removes the lock');

console.log('✔ single-instance lock: first wins, second refused, stale reclaimed, release works');
