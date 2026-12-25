'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-guildiso-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });
const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser } = require('../src/database/users');
const { getXpLeaderboard } = require('../src/database/profile');
const memberGuilds = require('../src/database/memberGuilds');
getDatabase();
const G1 = '900000000000000001', G2 = '900000000000000002';
const A = '111111111111111111', B = '222222222222222222', C = '333333333333333333';
ensureUser(A, 'A'); ensureUser(B, 'B'); ensureUser(C, 'C');
const db = getDatabase();
db.prepare('UPDATE users SET xp = 900 WHERE id = ?').run(C);
db.prepare('UPDATE users SET xp = 500 WHERE id = ?').run(A);
db.prepare('UPDATE users SET xp = 300 WHERE id = ?').run(B);
memberGuilds.touch(G1, A); memberGuilds.touch(G1, B); memberGuilds.touch(G2, C);
memberGuilds.touch(G1, A); // must not duplicate

assert.deepStrictEqual(memberGuilds.idsFor(G1).sort(), [A, B].sort());
assert.deepStrictEqual(memberGuilds.idsFor(G2), [C]);
const top = (guildId) => {
  const members = new Set(memberGuilds.idsFor(guildId));
  return getXpLeaderboard(100).filter((row) => members.has(row.id)).slice(0, 10).map((row) => row.id);
};
assert.deepStrictEqual(top(G1), [A, B]);
assert.deepStrictEqual(top(G2), [C]);
assert.strictEqual(getDatabase().prepare('SELECT COUNT(*) n FROM member_guilds WHERE guild_id = ?').get(G1).n, 2);
console.log('✔ per-guild leaderboard: members never leak between servers');

// Richest must follow the same rule: C is wealthiest overall but only in G2.
const { getRichest } = require('../src/database/economy');
db.prepare('UPDATE users SET coins = 9000 WHERE id = ?').run(C);
db.prepare('UPDATE users SET coins = 100 WHERE id = ?').run(A);
db.prepare('UPDATE users SET coins = 50 WHERE id = ?').run(B);
assert.deepStrictEqual(getRichest(10, G1).map((r) => r.id), [A, B]);
assert.deepStrictEqual(getRichest(10, G2).map((r) => r.id), [C]);
assert.strictEqual(getRichest(10)[0].id, C); // unfiltered still global (DM/admin use)
console.log('✔ per-guild richest: members never leak between servers');
closeDatabase();
