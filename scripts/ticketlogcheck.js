'use strict';

/** Ticket log tests: all seven events, one send each, failure tolerance, opt-in filter. */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-ticketlog-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

const { getDatabase, closeDatabase } = require('../src/database');
const { updateLogsConfig } = require('../src/database/logs');
const { logTicket } = require('../src/systems/logging');

const GUILD = '900000000000000001';
const CHANNEL = '700000000000000001';
const ACTOR = '111111111111111111';
const OWNER = '222222222222222222';

(async () => {
  getDatabase();
  const sent = [];
  const channel = { isTextBased: () => true, send: async (payload) => { sent.push(payload); } };
  const guild = { id: GUILD, channels: { cache: new Map([[CHANNEL, channel]]) } };
  updateLogsConfig(GUILD, { channel_id: CHANNEL, events: ['ticket'] });

  const actions = ['open', 'close', 'rename', 'add', 'remove', 'help', 'admin'];
  for (const action of actions) {
    await logTicket(guild, { action, actorId: ACTOR, ownerId: OWNER, ticketId: 7, channelId: CHANNEL, details: { note: action } });
  }
  assert.strictEqual(sent.length, 7, `expected 7 logs, got ${sent.length}`);
  for (const [i, payload] of sent.entries()) {
    assert.strictEqual(payload.flags, 32768, 'log is not Components V2');
    const text = JSON.stringify(payload);
    assert.ok(text.includes(actions[i]), `log ${i} misses its action`);
    assert.ok(text.includes(ACTOR) && text.includes(OWNER), `log ${i} misses actor/owner`);
  }
  console.log('✔ seven ticket events logged, once each, as V2 cards');

  channel.send = async () => { throw new Error('channel is gone'); };
  await logTicket(guild, { action: 'close', actorId: ACTOR, ownerId: OWNER, ticketId: 8, channelId: CHANNEL });
  console.log('✔ a failing log channel does not break the ticket action');

  updateLogsConfig(GUILD, { events: ['security'] });
  const before = sent.length;
  await logTicket(guild, { action: 'open', actorId: ACTOR, ownerId: OWNER, ticketId: 9, channelId: CHANNEL });
  assert.strictEqual(sent.length, before, 'ticket logs must respect the opt-in event list');
  console.log('✔ ticket logging respects the Logs event opt-in');

  closeDatabase();
  console.log('\nTicket log check passed.');
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
