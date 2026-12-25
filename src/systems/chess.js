'use strict';

/**
 * Pure chess engine: no Discord, no I/O. Board is a 64-cell array,
 * index = rankRow * 8 + file, where rankRow 0 is rank 8 (top) and
 * file 0 is file a. Pieces are { t: 'p|n|b|r|q|k', c: 'w'|'b' }.
 *
 * Deliberate simplifications (documented in-game): no castling, no
 * en passant, pawns auto-promote to queen. Legality (own king safety),
 * captures, check, checkmate and stalemate are fully enforced.
 */

const GLYPHS = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const KNIGHT_JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHTS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const inside = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
const idx = (r, f) => r * 8 + f;
const rc = (i) => [Math.floor(i / 8), i % 8];
const opponent = (c) => (c === 'w' ? 'b' : 'w');

function squareName(i) {
  const [r, f] = rc(i);
  return `${'abcdefgh'[f]}${8 - r}`;
}

function squareIndex(name) {
  const f = 'abcdefgh'.indexOf(String(name)[0]);
  const r = 8 - Number(String(name)[1]);
  return inside(r, f) ? idx(r, f) : -1;
}

function initialState() {
  const board = new Array(64).fill(null);
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  back.forEach((t, f) => {
    board[idx(0, f)] = { t, c: 'b' };
    board[idx(1, f)] = { t: 'p', c: 'b' };
    board[idx(6, f)] = { t: 'p', c: 'w' };
    board[idx(7, f)] = { t, c: 'w' };
  });
  return { board, turn: 'w', moveNumber: 1 };
}

/** Is `target` attacked by any `by` piece? */
function isAttacked(board, target, by) {
  const [tr, tf] = rc(target);
  // Pawns: a white pawn sits one row BELOW the square it attacks (row+1 from white's view at bottom),
  // black pawns one row above. White moves up (decreasing row), so white pawns attack from row+1.
  const pawnRow = by === 'w' ? tr + 1 : tr - 1;
  for (const df of [-1, 1]) {
    if (inside(pawnRow, tf + df)) {
      const p = board[idx(pawnRow, tf + df)];
      if (p && p.c === by && p.t === 'p') return true;
    }
  }
  for (const [dr, df] of KNIGHT_JUMPS) {
    if (!inside(tr + dr, tf + df)) continue;
    const p = board[idx(tr + dr, tf + df)];
    if (p && p.c === by && p.t === 'n') return true;
  }
  for (const [dr, df] of KING_STEPS) {
    if (!inside(tr + dr, tf + df)) continue;
    const p = board[idx(tr + dr, tf + df)];
    if (p && p.c === by && p.t === 'k') return true;
  }
  const ray = (dirs, types) => {
    for (const [dr, df] of dirs) {
      let r = tr + dr;
      let f = tf + df;
      while (inside(r, f)) {
        const p = board[idx(r, f)];
        if (p) {
          if (p.c === by && types.includes(p.t)) return true;
          break;
        }
        r += dr;
        f += df;
      }
    }
    return false;
  };
  return ray(DIAGONALS, ['b', 'q']) || ray(STRAIGHTS, ['r', 'q']);
}

function kingSquare(board, color) {
  return board.findIndex((p) => p && p.t === 'k' && p.c === color);
}

function inCheck(board, color) {
  const k = kingSquare(board, color);
  return k >= 0 && isAttacked(board, k, opponent(color));
}

/** Pseudo-legal destinations for the piece on `from` (king safety checked by legalMoves). */
function pseudoDestinations(board, from) {
  const piece = board[from];
  if (!piece) return [];
  const [r, f] = rc(from);
  const out = [];
  const push = (nr, nf) => {
    if (!inside(nr, nf)) return;
    const target = board[idx(nr, nf)];
    if (!target || target.c !== piece.c) out.push(idx(nr, nf));
  };
  if (piece.t === 'p') {
    const dir = piece.c === 'w' ? -1 : 1;
    const startRow = piece.c === 'w' ? 6 : 1;
    if (inside(r + dir, f) && !board[idx(r + dir, f)]) {
      out.push(idx(r + dir, f));
      if (r === startRow && !board[idx(r + 2 * dir, f)]) out.push(idx(r + 2 * dir, f));
    }
    for (const df of [-1, 1]) {
      if (!inside(r + dir, f + df)) continue;
      const target = board[idx(r + dir, f + df)];
      if (target && target.c !== piece.c) out.push(idx(r + dir, f + df));
    }
    return out;
  }
  if (piece.t === 'n' || piece.t === 'k') {
    for (const [dr, df] of piece.t === 'n' ? KNIGHT_JUMPS : KING_STEPS) push(r + dr, f + df);
    return out;
  }
  const dirs = piece.t === 'b' ? DIAGONALS : piece.t === 'r' ? STRAIGHTS : [...DIAGONALS, ...STRAIGHTS];
  for (const [dr, df] of dirs) {
    let nr = r + dr;
    let nf = f + df;
    while (inside(nr, nf)) {
      const target = board[idx(nr, nf)];
      if (!target) out.push(idx(nr, nf));
      else {
        if (target.c !== piece.c) out.push(idx(nr, nf));
        break;
      }
      nr += dr;
      nf += df;
    }
  }
  return out;
}

function applyOnBoard(board, from, to) {
  const next = board.slice();
  const piece = { ...next[from] };
  // Auto-promotion to queen on the last rank.
  if (piece.t === 'p' && (Math.floor(to / 8) === 0 || Math.floor(to / 8) === 7)) piece.t = 'q';
  next[to] = piece;
  next[from] = null;
  return next;
}

/** Fully legal moves for the side to move: [{from,to,capture,promotion}] */
function legalMoves(state) {
  const moves = [];
  for (let from = 0; from < 64; from += 1) {
    const piece = state.board[from];
    if (!piece || piece.c !== state.turn) continue;
    for (const to of pseudoDestinations(state.board, from)) {
      const next = applyOnBoard(state.board, from, to);
      if (!inCheck(next, piece.c)) {
        moves.push({ from, to, capture: Boolean(state.board[to]), promotion: piece.t === 'p' && (Math.floor(to / 8) === 0 || Math.floor(to / 8) === 7) });
      }
    }
  }
  return moves;
}

function legalMovesFrom(state, from) {
  return legalMoves(state).filter((m) => m.from === from);
}

function status(state) {
  const moves = legalMoves(state);
  const check = inCheck(state.board, state.turn);
  if (moves.length === 0) return check ? 'checkmate' : 'stalemate';
  return check ? 'check' : 'playing';
}

/** Applies a legal move; returns the next state (turn flipped). Throws on illegal moves. */
function applyMove(state, from, to) {
  const legal = legalMovesFrom(state, from).some((m) => m.to === to);
  if (!legal) throw new Error(`Illegal move ${squareName(from)}->${squareName(to)}`);
  const captured = state.board[to];
  return {
    board: applyOnBoard(state.board, from, to),
    turn: opponent(state.turn),
    moveNumber: state.turn === 'b' ? state.moveNumber + 1 : state.moveNumber,
    lastMove: { from, to, captured: captured ? captured.t : null },
  };
}

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Picks a legal move for `color`: best capture if any, else random (the built-in bot opponent). */
function pickBotMove(state, random = Math.random) {
  const moves = legalMoves(state);
  if (!moves.length) return null;
  const scored = moves.map((m) => ({ m, score: (m.capture ? VALUES[state.board[m.to].t] * 10 : 0) + (m.promotion ? 9 : 0) + random() }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].m;
}

/** Renders the board as monospaced text (rank 8 on top). */
function renderBoard(state) {
  const lines = [];
  lines.push('   a b c d e f g h');
  for (let r = 0; r < 8; r += 1) {
    const cells = [];
    for (let f = 0; f < 8; f += 1) {
      const p = state.board[idx(r, f)];
      cells.push(p ? GLYPHS[p.c][p.t] : '·');
    }
    lines.push(`${8 - r}  ${cells.join(' ')}`);
  }
  return lines.join('\n');
}

module.exports = { GLYPHS, squareName, squareIndex, initialState, isAttacked, inCheck, legalMoves, legalMovesFrom, status, applyMove, pickBotMove, renderBoard };
