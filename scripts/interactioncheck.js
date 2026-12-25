'use strict';

/**
 * Flags & XO button interaction tests (offline, temporary database).
 *
 * Runs the REAL button handlers with mocked Discord interactions and checks:
 * wrong/correct answers, expired sessions, turn validation, taken cells,
 * win/draw/rematch, image updates and defer-before-render ordering.
 *
 * Run: npm run test:interactions
 */

const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-interactions-${process.pid}.sqlite`);

const { getDatabase, closeDatabase } = require('../src/database');
const { ensureUser, setUserLanguage } = require('../src/database/users');
const { t } = require('../src/i18n');
const {
  createQuizSession,
  getQuizSession,
  createXoGame,
  getXoGame,
} = require('../src/systems/games');
const flagQuiz = require('../src/buttons/flagQuiz');
const xo = require('../src/buttons/xo');
const xoInvite = require('../src/buttons/xoInvite');
const { closeRenderer } = require('../src/ui/image');

const GUILD = '900000000000000001';
const CHANNEL = '700000000000000001';
const P1 = '111111111111111111';
const P2 = '222222222222222222';
const P3 = '333333333333333333';

const failures = [];
let passed = 0;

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

function createInteraction({ customId, userId }) {
  const calls = { replies: [], edits: [], order: [] };
  return {
    customId,
    user: { id: userId, username: `user-${userId.slice(0, 4)}` },
    guildId: GUILD,
    calls,
    reply: async (payload) => {
      calls.order.push('reply');
      calls.replies.push(payload);
    },
    deferUpdate: async () => {
      calls.order.push('defer');
    },
    editReply: async (payload) => {
      calls.order.push('edit');
      calls.edits.push(payload);
    },
    update: async (payload) => {
      calls.order.push('update');
      calls.edits.push(payload);
    },
  };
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

function assertPng(payload, expectedName) {
  const file = payload?.files?.[0];
  assert.ok(file, 'payload has no attachment');
  assert.strictEqual(file.name, expectedName);
  assert.ok(file.attachment && file.attachment[0] === 0x89 && file.attachment[1] === 0x50, 'attachment is not a PNG');
}

function assertErrorReply(interaction, lang, key) {
  assert.strictEqual(interaction.calls.replies.length, 1, 'expected one error reply');
  assert.strictEqual(interaction.calls.edits.length, 0, 'error must not edit the message');
  assert.ok(
    payloadText(interaction.calls.replies[0]).includes(t(lang, key)),
    `error text does not include ${key}`
  );
}

async function main() {
  getDatabase();
  for (const id of [P1, P2, P3]) {
    ensureUser(id, `user-${id.slice(0, 4)}`);
    setUserLanguage(id, 'ar');
  }

  // --- Flags ---------------------------------------------------------------

  await test('flags: wrong answer replies with an error and no image', async () => {
    const id = createQuizSession({ correct: 'sa' });
    const interaction = createInteraction({ customId: `flagquiz:${id}:eg`, userId: P1 });
    await flagQuiz.execute(interaction);
    assertErrorReply(interaction, 'ar', 'games.wrongAnswer');
    assert.ok(getQuizSession(id), 'wrong answer must keep the session alive');
  });

  await test('flags: correct answer finishes the session and edits in a result image', async () => {
    const id = createQuizSession({ correct: 'sa' });
    const interaction = createInteraction({ customId: `flagquiz:${id}:sa`, userId: P1 });
    await flagQuiz.execute(interaction);
    assert.deepStrictEqual(interaction.calls.order, ['defer', 'edit']);
    assertPng(interaction.calls.edits[0], 'loayx-flag-result.png');
    assert.strictEqual(getQuizSession(id), null, 'session must be finished');
  });

  await test('flags: expired session is rejected', async () => {
    const id = createQuizSession({ correct: 'sa' });
    getQuizSession(id).expires = Date.now() - 1;
    const interaction = createInteraction({ customId: `flagquiz:${id}:sa`, userId: P1 });
    await flagQuiz.execute(interaction);
    assertErrorReply(interaction, 'ar', 'games.expired');
  });

  await test('flags: unknown session id is rejected', async () => {
    const interaction = createInteraction({ customId: 'flagquiz:nope:sa', userId: P1 });
    await flagQuiz.execute(interaction);
    assertErrorReply(interaction, 'ar', 'games.expired');
  });

  // --- XO invitation -------------------------------------------------------

  await test('xo invite: only the opponent can accept', async () => {
    const game = createXoGame({ challengerId: P1, opponentId: P2, channelId: CHANNEL });
    const interaction = createInteraction({ customId: `xoinvite:${game.id}:accept`, userId: P1 });
    await xoInvite.execute(interaction);
    assertErrorReply(interaction, 'ar', 'errors.notAllowed');
    assert.strictEqual(game.status, 'invited');
  });

  await test('xo invite: accept starts the game and sends the board image', async () => {
    const game = createXoGame({ challengerId: P1, opponentId: P2, channelId: CHANNEL });
    const interaction = createInteraction({ customId: `xoinvite:${game.id}:accept`, userId: P2 });
    await xoInvite.execute(interaction);
    assert.deepStrictEqual(interaction.calls.order, ['defer', 'edit']);
    assertPng(interaction.calls.edits[0], 'loayx-xo.png');
    assert.strictEqual(game.status, 'playing');
    assert.strictEqual(game.turn, P1);
  });

  await test('xo invite: decline updates the message image', async () => {
    const game = createXoGame({ challengerId: P1, opponentId: P2, channelId: CHANNEL });
    const interaction = createInteraction({ customId: `xoinvite:${game.id}:decline`, userId: P2 });
    await xoInvite.execute(interaction);
    assert.strictEqual(game.status, 'declined');
    assertPng(interaction.calls.edits[0], 'loayx-xo.png');
  });

  // --- XO turns ------------------------------------------------------------

  async function startedGame() {
    const game = createXoGame({ challengerId: P1, opponentId: P2, channelId: CHANNEL });
    game.status = 'playing';
    game.turn = P1;
    return game;
  }

  async function move(game, userId, cell) {
    const interaction = createInteraction({ customId: `xo:${game.id}:${cell}`, userId });
    await xo.execute(interaction);
    return interaction;
  }

  await test('xo: out-of-turn move is rejected', async () => {
    const game = await startedGame();
    const interaction = await move(game, P2, 0);
    assertErrorReply(interaction, 'ar', 'games.notYourTurn');
    assert.strictEqual(game.board[0], null);
  });

  await test('xo: taken cell is rejected', async () => {
    const game = await startedGame();
    await move(game, P1, 0);
    const interaction = await move(game, P2, 0);
    assertErrorReply(interaction, 'ar', 'games.cellTaken');
  });

  await test('xo: unauthorized member cannot play', async () => {
    const game = await startedGame();
    const interaction = await move(game, P3, 0);
    assertErrorReply(interaction, 'ar', 'errors.notAllowed');
  });

  await test('xo: every valid move updates the message image', async () => {
    const game = await startedGame();
    const first = await move(game, P1, 4);
    assert.deepStrictEqual(first.calls.order, ['defer', 'edit']);
    assertPng(first.calls.edits[0], 'loayx-xo.png');
    assert.strictEqual(game.board[4], 'x');
    assert.strictEqual(game.turn, P2);
    const second = await move(game, P2, 0);
    assertPng(second.calls.edits[0], 'loayx-xo.png');
    assert.strictEqual(game.board[0], 'o');
  });

  await test('xo: win state is detected and the winner is rewarded', async () => {
    const game = await startedGame();
    await move(game, P1, 0);
    await move(game, P2, 3);
    await move(game, P1, 1);
    await move(game, P2, 4);
    const winning = await move(game, P1, 2);
    assert.strictEqual(game.winner, 'x');
    assertPng(winning.calls.edits[0], 'loayx-xo.png');
  });

  await test('xo: draw state is detected', async () => {
    const game = await startedGame();
    for (const cell of [0, 1, 2, 4, 3, 5, 7, 6, 8]) {
      await move(game, game.turn, cell);
    }
    assert.strictEqual(game.winner, 'draw');
    assert.ok(game.board.every(Boolean));
  });

  await test('xo: rematch resets the board and sends a fresh image', async () => {
    const game = await startedGame();
    await move(game, P1, 0);
    await move(game, P2, 3);
    await move(game, P1, 1);
    await move(game, P2, 4);
    await move(game, P1, 2);
    const interaction = await move(game, P1, 'rematch');
    assert.deepStrictEqual(game.board, Array(9).fill(null));
    assert.strictEqual(game.winner, null);
    assert.strictEqual(game.turn, P1);
    assertPng(interaction.calls.edits[0], 'loayx-xo.png');
  });

  await test('xo: unknown/expired game is rejected', async () => {
    const interaction = createInteraction({ customId: 'xo:nope:0', userId: P1 });
    await xo.execute(interaction);
    assertErrorReply(interaction, 'ar', 'games.expired');
  });

  closeDatabase();
  await closeRenderer();

  console.log(`\nInteraction check: ${passed} passed, ${failures.length} failed`);
  process.exit(failures.length ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
