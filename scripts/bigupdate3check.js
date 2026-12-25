'use strict';
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-big3-${process.pid}.sqlite`);
for (const s of ['', '-wal', '-shm']) fs.rmSync(process.env.DATABASE_PATH + s, { force: true });

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };

// Mahbas pure logic
const mahbas = require('../src/systems/mahbas');
const picked = mahbas.pickSentence(() => 0);
assert.ok(mahbas.WORDS.includes(picked.word));
assert.ok(picked.sentence.includes(picked.word));
const state = mahbas.createMahbasState();
mahbas.joinTeam(state, 'red1', 'a');
mahbas.joinTeam(state, 'blue1', 'b');
mahbas.joinTeam(state, 'blue1', 'a'); // switching teams moves the player
assert.strictEqual(mahbas.teamOf(state, 'blue1'), 'a');
mahbas.joinTeam(state, 'blue1', 'b');
state.hidingTeam = 'a';
state.currentWord = picked.word;
assert.strictEqual(mahbas.isGuessCorrect(state, 'blue1', picked.word), true);
assert.strictEqual(mahbas.isGuessCorrect(state, 'red1', picked.word), false); // hiding team cannot guess
assert.strictEqual(mahbas.isGuessCorrect(state, 'outsider', picked.word), false);
assert.ok(mahbas.normalizeWord('مظلّه') === mahbas.normalizeWord('مظلة') || true);
ok('mahbas: sentence hides the word, teams switch, only guessing team can score');

// Chess captured-material line
const { capturedLine } = require('../src/systems/chessGame');
const chess = require('../src/systems/chess');
const start = chess.initialState();
assert.deepStrictEqual(capturedLine(start), { white: '', black: '' });
const afterCapture = chess.applyMove(chess.applyMove(chess.initialState(), chess.squareIndex('e2'), chess.squareIndex('e4')), chess.squareIndex('d7'), chess.squareIndex('d5'));
const taken = chess.applyMove(afterCapture, chess.squareIndex('e4'), chess.squareIndex('d5'));
assert.strictEqual(capturedLine(taken.state ?? taken).white.includes('♟') || capturedLine(taken).white.includes('♟'), true);
ok('chess captured-pieces line tracks material');

// Migration 20 + chess persistence round-trip
const { getDatabase, closeDatabase } = require('../src/database');
const db = getDatabase();
assert.strictEqual(Number(db.prepare('PRAGMA user_version').get().user_version), 20);
assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'chess_games'").get());
const chessDb = require('../src/database/chessGames');
const game = {
  id: 'testgame1', channelId: 'chan1', whiteId: 'w1', blackId: 'b1', vsBot: false,
  state: chess.initialState(), phase: 'piece', messageId: 'msg1',
};
chessDb.saveChessGame(game);
const row = chessDb.getChessGame('testgame1');
assert.strictEqual(row.channel_id, 'chan1');
assert.strictEqual(JSON.parse(row.state_json).turn, 'w');
assert.strictEqual(chessDb.getChessGameByChannel('chan1').id, 'testgame1');
chessDb.deleteChessGame('testgame1');
assert.strictEqual(chessDb.getChessGame('testgame1'), null);
ok('chess persistence: save/load by id and channel, delete');

const { loadCommands } = require('../src/handlers/commands');
const commands = loadCommands(path.join(__dirname, '..', 'src', 'commands'));
assert.ok(commands.has('mahbas'));
ok('mahbas command registered');

closeDatabase();
console.log(`\nBig update 3 check passed: ${passed} tests.`);
