'use strict';

/**
 * Flags text-guessing tests (offline, temporary database).
 *
 * Verifies that the flag is shown WITHOUT the country name or option buttons,
 * that only the round owner can answer, that Arabic and English spellings are
 * accepted, that wrong answers do not score, that the timeout reveals the
 * country and that points are never awarded twice.
 *
 * Run: npm run test:flags
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-flags-${process.pid}.sqlite`);

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser } = require('../src/database/users');
const { setUserLanguage } = require('../src/database/users');
const { getBalance } = require('../src/database/economy');
const { getUserStats } = require('../src/database/games');
const games = require('../src/systems/games');
const { FLAGS } = require('../src/data/games');
const { closeRenderer } = require('../src/ui/image');

const GUILD = '900000000000000001';
const OWNER = '111111111111111111';
const OTHER = '222222222222222222';

let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

function payloadText(payload) {
  let text = '';
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.content === 'string') text += `${node.content}\n`;
    for (const value of Object.values(node)) if (value && typeof value === 'object') visit(value);
  };
  for (const component of payload?.components ?? []) visit(component?.toJSON ? component.toJSON() : component);
  return text;
}

function actionRows(payload) {
  return (payload?.components?.[0]?.components ?? []).filter((component) => component?.data?.type === 1);
}

class MockCollector extends EventEmitter {
  constructor(options) {
    super();
    this.options = options;
    this.stopped = false;
  }

  stop(reason = 'stopped') {
    if (this.stopped) return;
    this.stopped = true;
    this.emit('end', new Map(), reason);
  }
}

function createRound({ ownerId = OWNER, channelId, code }) {
  const country = FLAGS.find((entry) => entry.code === code);
  const originalPick = games.pickQuestion;
  games.pickQuestion = () => country;
  delete require.cache[require.resolve('../src/commands/games/flags')];
  const flags = require('../src/commands/games/flags');
  games.pickQuestion = originalPick;

  const sent = [];
  const replies = [];
  const timeoutReplies = [];
  let collector = null;

  const questionMessage = { reply: async (payload) => timeoutReplies.push(payload) };
  const channel = {
    id: channelId,
    send: async (payload) => sent.push(payload),
    createMessageCollector: (options) => {
      collector = new MockCollector(options);
      return collector;
    },
  };
  const message = {
    author: { id: ownerId, username: 'layan' },
    guild: { id: GUILD },
    channel,
    reply: async (payload) => {
      replies.push(payload);
      return questionMessage;
    },
  };

  const emit = async (authorId, content) => {
    const entry = { author: { id: authorId, username: authorId === OWNER ? 'layan' : 'kareem' }, content };
    if (collector.options.filter(entry)) {
      collector.emit('collect', entry);
      // Give the async collect handler a tick to finish.
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };

  return {
    flags,
    message,
    get collector() {
      return collector;
    },
    replies,
    sent,
    timeoutReplies,
    emit,
    country,
  };
}

async function waitFor(check, label, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`timed out waiting for ${label}`);
}

async function main() {
  getDatabase();
  ensureUser(OWNER, 'layan');
  ensureUser(OTHER, 'kareem');
  setUserLanguage(OWNER, 'ar');
  setUserLanguage(OTHER, 'ar');

  let channelCounter = 0;
  const nextChannel = () => `70000000000000${String((channelCounter += 1)).padStart(4, '0')}`;

  await test('flags: question shows the flag but never the country or option buttons', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'sa' });
    await round.flags.execute(round.message);
    assert.strictEqual(round.replies.length, 1);
    assert.strictEqual(actionRows(round.replies[0]).length, 0, 'flags must not send option buttons');
    const text = payloadText(round.replies[0]);
    assert.ok(!text.includes('السعودية'), 'Arabic country name leaked in the question');
    assert.ok(!text.toLowerCase().includes('saudi'), 'English country name leaked in the question');
    round.collector.stop('cleanup');
    await waitFor(() => round.timeoutReplies.length === 1, 'cleanup end');
  });

  await test('flags: another player cannot answer or score', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'sa' });
    const before = getBalance(OTHER).coins;
    await round.flags.execute(round.message);
    await round.emit(OTHER, 'Saudi Arabia');
    assert.strictEqual(getBalance(OTHER).coins, before, 'other player was rewarded');
    assert.strictEqual(round.sent.length, 0, 'other player triggered a result');
    round.collector.stop('cleanup');
    await waitFor(() => round.timeoutReplies.length === 1, 'cleanup end');
  });

  await test('flags: wrong answer replies but keeps the round open', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'sa' });
    const before = getBalance(OWNER).coins;
    await round.flags.execute(round.message);
    await round.emit(OWNER, 'France');
    assert.strictEqual(getBalance(OWNER).coins, before, 'wrong answer was rewarded');
    assert.strictEqual(round.sent.length, 1, 'wrong answer should get one notice');
    assert.ok(!round.collector.stopped, 'wrong answer must not end the round');
    round.collector.stop('cleanup');
    await waitFor(() => round.timeoutReplies.length === 1, 'cleanup end');
  });

  await test('flags: correct Arabic answer scores exactly once', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'sa' });
    const before = getBalance(OWNER).coins;
    const winsBefore = getUserStats(OWNER).wins;
    await round.flags.execute(round.message);
    await round.emit(OWNER, 'السعوديه');
    await waitFor(() => round.sent.length === 1, 'success notice');
    assert.strictEqual(getBalance(OWNER).coins, before + 3, 'Arabic answer reward');
    assert.strictEqual(getUserStats(OWNER).wins, winsBefore + 1, 'win not recorded');
    assert.strictEqual(round.sent.length, 1, 'no success notice');
    await round.emit(OWNER, 'Saudi Arabia');
    assert.strictEqual(getBalance(OWNER).coins, before + 3, 'double reward after a second answer');
  });

  await test('flags: correct English answer is accepted', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'jp' });
    const before = getBalance(OWNER).coins;
    await round.flags.execute(round.message);
    await round.emit(OWNER, 'Japan');
    await waitFor(() => round.sent.length === 1, 'English success notice');
    assert.strictEqual(getBalance(OWNER).coins, before + 3, 'English answer reward');
  });

  await test('flags: timeout reveals the country and awards nothing', async () => {
    const round = createRound({ channelId: nextChannel(), code: 'eg' });
    const before = getBalance(OWNER).coins;
    await round.flags.execute(round.message);
    round.collector.stop('time');
    await waitFor(() => round.timeoutReplies.length === 1, 'timeout reveal');
    assert.strictEqual(getBalance(OWNER).coins, before, 'timeout awarded coins');
    assert.strictEqual(round.timeoutReplies.length, 1, 'timeout did not reveal the answer');
    assert.ok(payloadText(round.timeoutReplies[0]).includes('مصر'), 'timeout did not name Egypt');
  });

  closeDatabase();
  await closeRenderer();
  console.log(`\nFlags check: ${passed} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
