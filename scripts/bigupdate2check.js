'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-big2-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

const { getDatabase, closeDatabase } = require('../src/database');
const staff = require('../src/database/staff');
const tickets = require('../src/database/tickets');
const tempvoice = require('../src/database/tempvoice');
const mafia = require('../src/systems/mafia');

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const db = getDatabase();
assert.strictEqual(Number(db.prepare('PRAGMA user_version').get().user_version), 20);
for (const table of ['staff_log', 'ticket_points', 'temp_voice_trusted']) {
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name = ?").get(table), `${table} exists`);
}
const protCols = db.prepare('PRAGMA table_info(protection_config)').all().map((c) => c.name);
assert.ok(protCols.includes('honeypot_channel_id') && protCols.includes('admingrant_enabled'));
const guildCols = db.prepare('PRAGMA table_info(guild_settings)').all().map((c) => c.name);
assert.ok(guildCols.includes('games_channel_id') && guildCols.includes('autoreply_mention') && guildCols.includes('autoreply_delete'));
const tvCols = db.prepare('PRAGMA table_info(temp_voice_channels)').all().map((c) => c.name);
assert.ok(tvCols.includes('waiting_enabled') && tvCols.includes('waiting_channel_id'));
ok('migration 19: staff_log, ticket_points, trusted, honeypot/admingrant, autoreply/games settings');

staff.logStaffAction('g1', 'u1', 'added to staff', 'مشرف');
staff.logStaffAction('g1', 'u2', 'points', '+10');
const rows = staff.listStaffLog('g1', 10);
assert.strictEqual(rows.length, 2);
assert.strictEqual(rows[0].action, 'points');
ok('staff log records and lists actions newest-first');

assert.strictEqual(tickets.addTicketPoints('g1', 'u1', 10), 10);
assert.strictEqual(tickets.addTicketPoints('g1', 'u1', 5), 15);
assert.strictEqual(tickets.getTicketPoints('g1', 'u2'), 0);
assert.deepStrictEqual(tickets.listTicketPoints('g1', 5).map((r) => r.user_id), ['u1']);
tickets.resetTicketPoints('g1', 'u1');
assert.strictEqual(tickets.getTicketPoints('g1', 'u1'), 0);
ok('ticket points: add accumulates, reset clears, leaderboard orders');

tempvoice.registerTempChannel('vc9', 'g1', 'owner');
tempvoice.trustMember('vc9', 'friend');
assert.ok(tempvoice.isTrusted('vc9', 'friend'));
tempvoice.untrustMember('vc9', 'friend');
assert.ok(!tempvoice.isTrusted('vc9', 'friend'));
tempvoice.setWaiting('vc9', true, 'wait1');
assert.strictEqual(tempvoice.getTempChannel('vc9').waiting_enabled, 1);
assert.strictEqual(tempvoice.getTempChannel('vc9').waiting_channel_id, 'wait1');
ok('tempvoice trusted + waiting helpers');

const roles = mafia.assignRoles(['a', 'b', 'c', 'd', 'e', 'f', 'g'], () => 0.42);
const values = [...roles.values()];
assert.strictEqual(values.filter((r) => r === 'mafia').length, Math.floor(7 / 4));
assert.strictEqual(values.filter((r) => r === 'doctor').length, 1);
assert.strictEqual(values.filter((r) => r === 'sheriff').length, 1);
assert.strictEqual(values.filter((r) => r === 'citizen').length, 4);
const state = { roles, dead: new Set() };
assert.strictEqual(mafia.checkWin(state, ['a', 'b', 'c', 'd', 'e', 'f', 'g']), null);
const mafiaId = [...roles.entries()].find(([, r]) => r === 'mafia')[0];
assert.strictEqual(mafia.resolveNight(state, { killTarget: mafiaId, saveTarget: mafiaId }), null);
const victim = [...roles.keys()].find((id) => id !== mafiaId);
assert.strictEqual(mafia.resolveNight(state, { killTarget: victim, saveTarget: null }), victim);
assert.ok(state.dead.has(victim));
assert.strictEqual(mafia.tallyVotes(new Map([['x', 'a'], ['y', 'a'], ['z', 'b']])), 'a');
assert.strictEqual(mafia.tallyVotes(new Map([['x', 'a'], ['y', 'b']])), null);
ok('mafia pure logic: roles, doctor save, death, vote tally incl. tie');

const { loadCommands } = require('../src/handlers/commands');
const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
for (const name of ['mafia', 'chairs', 'outsider', 'hide', 'replica', 'button', 'rps', 'joke', 'ai']) {
  assert.ok(commands.has(name), `${name} registered`);
}
ok('9 new game/AI commands registered');

closeDatabase();
console.log(`\nBig update 2 check passed: ${passed} tests.`);
