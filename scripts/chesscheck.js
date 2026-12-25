'use strict';
const assert = require('node:assert');
const chess = require('../src/systems/chess');
const { initialState, legalMoves, legalMovesFrom, applyMove, status, squareIndex, squareName, pickBotMove, inCheck } = chess;

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };
const move = (s, uci) => applyMove(s, squareIndex(uci.slice(0, 2)), squareIndex(uci.slice(2, 4)));

const start = initialState();
assert.strictEqual(start.turn, 'w');
assert.strictEqual(legalMoves(start).length, 20);
assert.strictEqual(legalMovesFrom(start, squareIndex('e2')).length, 2); // e3, e4
assert.strictEqual(legalMovesFrom(start, squareIndex('e1')).length, 0); // king boxed in
assert.strictEqual(status(start), 'playing');
ok('initial position: 20 legal moves, pawn double-step, king trapped');

// Fool's mate: 1.f3 e5 2.g4 Qh4#
let s = start;
s = move(s, 'f2f3'); s = move(s, 'e7e5'); s = move(s, 'g2g4');
assert.strictEqual(status(s), 'playing');
s = move(s, 'd8h4');
assert.strictEqual(status(s), 'checkmate');
assert.strictEqual(inCheck(s.board, 'w'), true);
assert.strictEqual(legalMoves(s).length, 0);
ok("fool's mate detected as checkmate");

// Scholar's mate ends with Qxf7#
s = start;
for (const u of ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']) s = move(s, u);
s = move(s, 'h5f7');
assert.strictEqual(status(s), 'checkmate');
assert.strictEqual(s.lastMove.captured, 'p');
ok("scholar's mate + capture recorded");

// Illegal moves are refused (king safety + moving opponent pieces)
assert.throws(() => move(start, 'e2e5'));
assert.throws(() => move(start, 'e7e5'));
assert.throws(() => move(start, 'e1e2')); // own pawn in the way
ok('illegal moves throw');

// Absolute pin: knight shielding king on e-file cannot move sideways
const pin = {
  board: new Array(64).fill(null),
  turn: 'w',
  moveNumber: 1,
};
pin.board[squareIndex('e1')] = { t: 'k', c: 'w' };
pin.board[squareIndex('e2')] = { t: 'n', c: 'w' };
pin.board[squareIndex('e8')] = { t: 'r', c: 'b' };
pin.board[squareIndex('a8')] = { t: 'k', c: 'b' };
assert.strictEqual(legalMovesFrom(pin, squareIndex('e2')).length, 0);
ok('pinned piece has no legal moves');

// Promotion auto-queens
let promo = { board: new Array(64).fill(null), turn: 'w', moveNumber: 1 };
promo.board[squareIndex('e1')] = { t: 'k', c: 'w' };
promo.board[squareIndex('h8')] = { t: 'k', c: 'b' };
promo.board[squareIndex('a7')] = { t: 'p', c: 'w' };
const after = move(promo, 'a7a8');
assert.strictEqual(after.board[squareIndex('a8')].t, 'q');
ok('pawn promotes to queen on the last rank');

// Bot move is always legal when moves exist; null at mate
const botMove = pickBotMove(start, () => 0.5);
assert.ok(botMove && legalMoves(start).some((m) => m.from === botMove.from && m.to === botMove.to));
ok('bot picks a legal move');

assert.strictEqual(squareName(squareIndex('h4')), 'h4');
assert.ok(chess.renderBoard(start).includes('♔'));
ok('square names round-trip + board renders glyphs');

console.log(`\nChess check passed: ${passed} tests.`);
