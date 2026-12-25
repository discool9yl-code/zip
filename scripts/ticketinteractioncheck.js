'use strict';

/** Runs the REAL ticket button handler with mocked Discord objects. */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-ticketint-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser } = require('../src/database/users');
const tickets = require('../src/database/tickets');
const { updateLogsConfig } = require('../src/database/logs');
const ticketButton = require('../src/buttons/ticket');
const { closeRenderer } = require('../src/ui/image');

const G = '900000000000000001';
const U = '111111111111111111';
const OTHER = '222222222222222222';
const BOT = '900000000000000009';

function makeInteraction({ userId = U, categoryId, createFails = false, guild: existingGuild = null } = {}) {
  const replies = [];
  const created = [];
  const channelSends = [];
  let failed = false;
  const guild = existingGuild ?? {
    id: G,
    roles: { everyone: { id: G } },
    channels: {
      cache: new Map(),
      create: async (options) => {
        if (createFails && !failed) {
          failed = true;
          throw new Error('Discord create failed');
        }
        created.push(options);
        const channel = {
          id: `70000000000001${String(created.length).padStart(4, '0')}`,
          name: options.name,
          send: async (payload) => channelSends.push(payload),
          delete: async () => {},
        };
        guild.channels.cache.set(channel.id, channel);
        return channel;
      },
    },
  };
  return {
    interaction: {
      customId: `ticket:open:${categoryId}`,
      user: { id: userId, username: 'layan' },
      guildId: G,
      guild,
      client: { user: { id: BOT } },
      channel: { id: '700000000000000001' },
      memberPermissions: { has: () => true },
      reply: async (payload) => replies.push(payload),
    },
    replies,
    created,
    channelSends,
    guild,
  };
}

(async () => {
  getDatabase();
  ensureUser(U, 'layan');
  ensureUser(OTHER, 'kareem');
  tickets.updateTicketConfig(G, { log_channel: null, support_role: null });
  for (const name of ['دعم فني', 'استفسار', 'اقتراح', 'شكوى']) tickets.addCategory(G, name, '🎫');
  const categories = tickets.listCategories(G);
  assert.strictEqual(categories.length, 4, 'expected four categories');

  for (const category of categories) {
    const run = makeInteraction({ categoryId: category.id });
    await ticketButton.execute(run.interaction, { user: { id: BOT } });
    const open = tickets.getOpenTicket(G, U);
    assert.ok(open, `no ticket for category ${category.name}`);
    assert.strictEqual(open.category_id, category.id, `category mismatch for ${category.name}`);
    assert.strictEqual(run.created.length, 1, `channel count for ${category.name}`);
    tickets.closeTicket(open.channel_id);
  }
  console.log('✔ four categories open the right ticket record');

  const dup = makeInteraction({ categoryId: categories[0].id });
  await ticketButton.execute(dup.interaction, { user: { id: BOT } });
  const original = tickets.getOpenTicket(G, U);
  const dup2 = makeInteraction({ categoryId: categories[1].id, guild: dup.guild });
  await ticketButton.execute(dup2.interaction, { user: { id: BOT } });
  assert.strictEqual(dup2.created.length, 0, 'duplicate ticket channel created');
  assert.strictEqual(tickets.getOpenTicket(G, U).id, original.id, 'original ticket changed');
  console.log('✔ duplicate ticket refused without creating a channel');

  const other = makeInteraction({ userId: OTHER, categoryId: categories[0].id });
  await ticketButton.execute(other.interaction, { user: { id: BOT } });
  assert.ok(tickets.getOpenTicket(G, OTHER), 'other member could not open a ticket');
  tickets.closeTicket(tickets.getOpenTicket(G, OTHER).channel_id);
  tickets.closeTicket(original.channel_id);
  console.log('✔ another member opens their own ticket');

  const stale = tickets.createTicket(G, '700000000000009999', U, null);
  assert.ok(stale, 'stale seed failed');
  const reopened = makeInteraction({ categoryId: categories[2].id });
  await ticketButton.execute(reopened.interaction, { user: { id: BOT } });
  const after = tickets.getOpenTicket(G, U);
  assert.ok(after && after.channel_id !== '700000000000009999', 'stale record was not replaced');
  tickets.closeTicket(after.channel_id);
  console.log('✔ deleted-channel record is closed and a new ticket opens');

  const fail = makeInteraction({ categoryId: categories[0].id, createFails: true });
  await assert.rejects(() => ticketButton.execute(fail.interaction, { user: { id: BOT } }));
  assert.strictEqual(tickets.getOpenTicket(G, U), null, 'a phantom record was left after channel failure');
  console.log('✔ channel creation failure leaves no open record');

  const logChannel = { isTextBased: () => true, send: async (payload) => logs.push(payload) };
  const logs = [];
  const logRun = makeInteraction({ categoryId: categories[3].id });
  logRun.guild.channels.cache.set('700000000000000777', logChannel);
  updateLogsConfig(G, { channel_id: '700000000000000777', events: ['ticket'] });
  await ticketButton.execute(logRun.interaction, { user: { id: BOT } });
  assert.strictEqual(logs.length, 1, `expected one ticket log, got ${logs.length}`);
  tickets.closeTicket(tickets.getOpenTicket(G, U).channel_id);
  console.log('✔ opening logs exactly once through logTicket');

  closeDatabase();
  await closeRenderer();
  console.log('\nTicket interaction check passed.');
  process.exit(0);
})().catch((error) => { console.error('✖', error.message); process.exit(1); });
