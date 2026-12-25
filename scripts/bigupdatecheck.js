'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-bigupdate-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

const { getDatabase, closeDatabase } = require('../src/database');
const tempvoice = require('../src/database/tempvoice');
const staff = require('../src/database/staff');
const tickets = require('../src/database/tickets');

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

const db = getDatabase();
assert.strictEqual(Number(db.prepare('PRAGMA user_version').get().user_version), 20);
for (const table of ['temp_voice_config', 'temp_voice_channels', 'staff_config', 'staff_members', 'staff_applications']) {
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name = ?").get(table), `${table} exists`);
}
const ticketCols = db.prepare("PRAGMA table_info(tickets)").all().map((c) => c.name);
assert.ok(ticketCols.includes('claimed_by') && ticketCols.includes('claimed_at'));
ok('migration 18: all new tables + ticket claim columns present');

// Temp voice config + channel registry
tempvoice.updateTempVoiceConfig('g1', { creator_channel_id: 'creator1', category_id: 'cat1' });
assert.strictEqual(tempvoice.getTempVoiceConfig('g1').creator_channel_id, 'creator1');
tempvoice.registerTempChannel('vc1', 'g1', 'owner1');
tempvoice.setPanelMessage('vc1', 'msg1');
assert.strictEqual(tempvoice.getTempChannel('vc1').panel_message_id, 'msg1');
tempvoice.setTempOwner('vc1', 'owner2');
assert.strictEqual(tempvoice.getTempChannel('vc1').owner_id, 'owner2');
assert.strictEqual(tempvoice.listTempChannels('g1').length, 1);
tempvoice.unregisterTempChannel('vc1');
assert.strictEqual(tempvoice.getTempChannel('vc1'), null);
ok('temp voice: config round-trip, register/transfer/unregister');

// Staff lifecycle
staff.updateStaffConfig('g1', { review_channel_id: 'rev1', staff_role_id: 'role1' });
assert.strictEqual(staff.getStaffConfig('g1').review_channel_id, 'rev1');
assert.ok(!staff.hasPendingApplication('g1', 'u1'));
const appId = staff.createApplication('g1', 'u1', 'الخبرة: سنة');
assert.ok(staff.hasPendingApplication('g1', 'u1'));
staff.setApplicationStatus(appId, 'accepted');
assert.ok(!staff.hasPendingApplication('g1', 'u1'));
staff.addStaffMember('g1', 'u1', 'مشرف');
staff.addStaffPoints('g1', 'u1', 10);
staff.addStaffPoints('g1', 'u1', 5);
assert.strictEqual(staff.getStaffMember('g1', 'u1').points, 15);
staff.setStaffRoleName('g1', 'u1', 'مشرف أول');
assert.strictEqual(staff.getStaffMember('g1', 'u1').role_name, 'مشرف أول');
staff.setStaffStatus('g1', 'u1', 'leave');
assert.strictEqual(staff.getStaffMember('g1', 'u1').status, 'leave');
staff.setStaffStatus('g1', 'u1', 'active');
assert.strictEqual(staff.listStaff('g1').length, 1);
assert.strictEqual(staff.removeStaffMember('g1', 'u1'), true);
assert.strictEqual(staff.getStaffMember('g1', 'u1'), null);
ok('staff: config, application lifecycle, points, promote, leave/back, remove');

// Ticket claim toggle
const ticket = tickets.createTicket('g1', 'chan1', 'owner1', null);
assert.ok(ticket && ticket.id, 'ticket created');
const first = tickets.claimTicket(ticket.id, 'staff1');
assert.deepStrictEqual(first, { ok: true, claimed: true });
const taken = tickets.claimTicket(ticket.id, 'staff2');
assert.strictEqual(taken.ok, false);
assert.strictEqual(taken.reason, 'taken');
assert.strictEqual(taken.claimedBy, 'staff1');
const released = tickets.claimTicket(ticket.id, 'staff1');
assert.deepStrictEqual(released, { ok: true, claimed: false });
ok('ticket claim: claim, blocked second claim, release toggle');

// New commands register
const { loadCommands } = require('../src/handlers/commands');
const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
for (const name of ['chess', 'tempvoice', 'staff', 'bomb', 'wisdom', 'tweet', 'dashboard']) {
  assert.ok(commands.has(name), `${name} registered`);
}
ok('all 7 new commands registered (chess/tempvoice/staff/bomb/wisdom/tweet/dashboard)');

closeDatabase();
console.log(`\nBig update check passed: ${passed} tests.`);
