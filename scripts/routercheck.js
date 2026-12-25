'use strict';

/**
 * Smart channel router tests (offline, no Discord needed).
 * Verifies that bank/music phrases route without a prefix while games,
 * moderation and ordinary chat never do.
 *
 * Run: npm run test:router
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-router-${process.pid}.sqlite`);

const { getDatabase, closeDatabase } = require('../src/database');
const { getGuildSettings, updateGuildSettings } = require('../src/database/guilds');
const { loadCommands } = require('../src/handlers/commands');
const { routeBank, routeMusic } = require('../src/systems/router');

const failures = [];
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

const client = {
  commands: loadCommands(path.join(__dirname, '..', 'src', 'commands')),
  aliases: new Map(),
};
for (const command of client.commands.values()) {
  for (const alias of command.aliases ?? []) client.aliases.set(alias, command);
}
const routed = (result) => (result ? `${result.command.name} ${result.args.join(' ')}`.trim() : null);

getDatabase();

test('Arabic balance phrase routes without a prefix', () => {
  assert.strictEqual(routed(routeBank('رصيدي', client)), 'balance');
  assert.strictEqual(routed(routeBank('فلوسي', client)), 'balance');
});

test('bank phrase routes to the bank hub', () => {
  assert.strictEqual(routed(routeBank('بنك', client)), 'bank');
  assert.strictEqual(routed(routeBank('البنك', client)), 'bank');
});

test('deposit/withdraw keep their numeric arguments', () => {
  assert.strictEqual(routed(routeBank('ايداع 500', client)), 'deposit 500');
  assert.strictEqual(routed(routeBank('سحب 200', client)), 'withdraw 200');
});

test('transfer keeps the target and amount', () => {
  assert.strictEqual(routed(routeBank('تحويل 222222222222222222 100', client)), 'pay 222222222222222222 100');
});

test('buying a stock maps to the bank trading subcommand', () => {
  assert.strictEqual(routed(routeBank('شراء سهم tech 2', client)), 'bank buy tech 2');
  assert.strictEqual(routed(routeBank('بيع سهم tech 1', client)), 'bank sell tech 1');
});

test('English bank command works without a prefix', () => {
  assert.strictEqual(routed(routeBank('balance', client)), 'balance');
  assert.strictEqual(routed(routeBank('bank stocks', client)), 'bank stocks');
});

test('stocks/property/business shortcuts open the bank views', () => {
  assert.strictEqual(routed(routeBank('اسهم', client)), 'bank stocks');
  assert.strictEqual(routed(routeBank('عقارات', client)), 'bank property');
  assert.strictEqual(routed(routeBank('شركات', client)), 'bank business');
});

test('ordinary chat is never treated as a bank command', () => {
  assert.strictEqual(routeBank('السلام عليكم', client), null);
  assert.strictEqual(routeBank('hello world', client), null);
});

test('games never route without a prefix', () => {
  assert.strictEqual(routeBank('xo', client), null);
  assert.strictEqual(routeBank('اعلام', client), null);
  assert.strictEqual(routeMusic('xo', client), null);
  assert.strictEqual(routeMusic('اعلام', client), null);
});

test('moderation never routes without a prefix', () => {
  assert.strictEqual(routeBank('ban', client), null);
  assert.strictEqual(routeMusic('ban', client), null);
});

test('music phrases route in the music channel', () => {
  assert.strictEqual(routed(routeMusic('شغل ode to joy', client)), 'play ode to joy');
  assert.strictEqual(routed(routeMusic('وقف', client)), 'pause');
  assert.strictEqual(routed(routeMusic('كمل', client)), 'resume');
  assert.strictEqual(routed(routeMusic('السابق', client)), 'previous');
  assert.strictEqual(routed(routeMusic('off', client)), 'leave');
  assert.strictEqual(routed(routeMusic('صوت 50', client)), 'volume 50');
});

test('ordinary chat in the music channel is ignored', () => {
  assert.strictEqual(routeMusic('كيف حالك', client), null);
});

test('dedicated channel settings are persisted', () => {
  updateGuildSettings('900000000000000001', {
    bank_channel_id: '700000000000000001',
    music_channel_id: '700000000000000002',
    music_voice_channel_id: '700000000000000003',
  });
  const settings = getGuildSettings('900000000000000001');
  assert.strictEqual(settings.bank_channel_id, '700000000000000001');
  assert.strictEqual(settings.music_channel_id, '700000000000000002');
  assert.strictEqual(settings.music_voice_channel_id, '700000000000000003');

  updateGuildSettings('900000000000000001', { bank_channel_id: null });
  assert.strictEqual(getGuildSettings('900000000000000001').bank_channel_id, null);
});

closeDatabase();
console.log(`\nRouter check: ${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
