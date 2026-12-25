'use strict';

const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const chess = require('./chess');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { addGameResult } = require('../database/games');
const { addCoins } = require('../database/economy');
const chessDb = require('../database/chessGames');

function persist(game) {
  try { chessDb.saveChessGame(game); } catch {}
}

function restoreGame(id) {
  let row = null;
  try { row = (id ? chessDb.getChessGame(id) : null) ?? null; } catch { row = null; }
  if (!row) return null;
  if (!row) return null;
  if (games.has(row.id)) return games.get(row.id);
  if (byChannel.has(row.channel_id)) return null;
  const game = {
    id: row.id,
    channelId: row.channel_id,
    whiteId: row.white_id,
    blackId: row.vs_bot ? 'BOT' : row.black_id,
    vsBot: Boolean(row.vs_bot),
    state: JSON.parse(row.state_json),
    phase: row.phase,
    selectedFrom: null,
    winner: null,
    endReason: null,
    rewarded: row.phase === 'over',
    messageId: row.message_id,
  };
  games.set(game.id, game);
  byChannel.set(game.channelId, game.id);
  return game;
}

function capturedLine(state) {
  const startCounts = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const current = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const piece of state.board) {
    if (piece && startCounts[piece.t] !== undefined) current[piece.c][piece.t] += 1;
  }
  const takenByWhite = [];
  const takenByBlack = [];
  for (const [t, total] of Object.entries(startCounts)) {
    for (let i = current.b[t]; i < total; i += 1) takenByWhite.push(chess.GLYPHS.b[t]);
    for (let i = current.w[t]; i < total; i += 1) takenByBlack.push(chess.GLYPHS.w[t]);
  }
  return { white: takenByWhite.join(''), black: takenByBlack.join('') };
}

const games = new Map();
const byChannel = new Map();
const TTL_MS = 30 * 60_000;

function createGame({ channelId, whiteId, blackId = null, vsBot = false }) {
  if (byChannel.has(channelId)) return { ok: false, reason: 'busy', game: games.get(byChannel.get(channelId)) };
  const id = Math.random().toString(36).slice(2, 9);
  const game = {
    id,
    channelId,
    whiteId,
    blackId: vsBot ? 'BOT' : blackId,
    vsBot,
    state: chess.initialState(),
    phase: vsBot ? 'piece' : 'pending',
    selectedFrom: null,
    winner: null,
    endReason: null,
    rewarded: false,
  };
  games.set(id, game);
  byChannel.set(channelId, id);
  persist(game);
  const timer = setTimeout(() => destroyGame(id), TTL_MS);
  timer.unref?.();
  return { ok: true, game };
}

function getGame(id) {
  return games.get(id) ?? null;
}

function gameInChannel(channelId) {
  const id = byChannel.get(channelId);
  return id ? games.get(id) ?? null : null;
}

function destroyGame(id) {
  const game = games.get(id);
  if (!game) return false;
  try { chessDb.deleteChessGame(id); } catch {}
  games.delete(id);
  if (byChannel.get(game.channelId) === id) byChannel.delete(game.channelId);
  return true;
}

function turnUserId(game) {
  return game.state.turn === 'w' ? game.whiteId : game.blackId;
}

function isPlayer(game, userId) {
  return userId === game.whiteId || userId === game.blackId;
}

function finishGame(game, winnerColor, reason) {
  game.phase = 'over';
  game.winner = winnerColor;
  game.endReason = reason;
  if (!game.rewarded) {
    game.rewarded = true;
    try {
      const winnerId = winnerColor === 'w' ? game.whiteId : game.blackId;
      const loserId = winnerColor === 'w' ? game.blackId : game.whiteId;
      if (winnerId && winnerId !== 'BOT') {
        addGameResult(winnerId, 'chess', game.vsBot ? 15 : 20, 1);
        addCoins(winnerId, game.vsBot ? 15 : 25);
      }
      if (loserId && loserId !== 'BOT') addGameResult(loserId, 'chess', 0, 0);
    } catch {}
  }
  persist(game);
}

/** Applies the current player's move; runs the bot reply in bot games. Returns {ok, reason}. */
function playMove(game, from, to) {
  const moves = chess.legalMovesFrom(game.state, from);
  if (!moves.some((m) => m.to === to)) return { ok: false, reason: 'illegal' };
  game.state = chess.applyMove(game.state, from, to);
  game.selectedFrom = null;
  game.phase = 'piece';

  let st = chess.status(game.state);
  if (st === 'checkmate') finishGame(game, game.state.turn === 'w' ? 'b' : 'w', 'checkmate');
  else if (st === 'stalemate') finishGame(game, null, 'stalemate');

  if (game.phase !== 'over' && game.vsBot && game.state.turn === 'b') {
    const botMove = chess.pickBotMove(game.state);
    if (botMove) {
      game.state = chess.applyMove(game.state, botMove.from, botMove.to);
      const after = chess.status(game.state);
      if (after === 'checkmate') finishGame(game, 'b', 'checkmate');
      else if (after === 'stalemate') finishGame(game, null, 'stalemate');
    }
  }
  persist(game);
  return { ok: true };
}

/** Simple hint: the best capture available to the side to move, or null. */
function findHint(game) {
  const moves = chess.legalMoves(game.state);
  if (!moves.length) return null;
  const values = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  let best = null;
  let bestScore = -1;
  for (const m of moves) {
    const score = m.capture ? (values[game.state.board[m.to].t] ?? 0) * 10 : 0;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best ? `${chess.squareName(best.from)} → ${chess.squareName(best.to)}` : null;
}

function statusLine(game, lang) {
  const ar = lang === 'ar';
  if (game.phase === 'pending') return ar ? 'بانتظار قبول التحدي…' : 'Waiting for the challenge to be accepted…';
  if (game.phase === 'over') {
    if (!game.winner) return ar ? 'تعادل! لا توجد نقلات قانونية.' : 'Draw — no legal moves.';
    const winnerId = game.winner === 'w' ? game.whiteId : game.blackId;
    const who = winnerId === 'BOT' ? (ar ? 'البوت' : 'Bot') : `<@${winnerId}>`;
    const reason = { checkmate: ar ? 'كش مات!' : 'Checkmate!', resign: ar ? 'بالاستقالة' : 'by resignation' }[game.endReason] ?? '';
    return `${ar ? 'انتهت اللعبة' : 'Game over'} · ${who} ${ar ? 'فاز' : 'won'} ${reason}`;
  }
  const turnId = turnUserId(game);
  const who = turnId === 'BOT' ? (ar ? 'البوت' : 'Bot') : `<@${turnId}>`;
  const st = chess.status(game.state);
  return `${ar ? 'دور' : 'Turn'} · ${who}${st === 'check' ? ` · **${ar ? 'كش!' : 'Check!'}**` : ''} · #${game.state.moveNumber}`;
}

function buildCard(game, lang) {
  const ar = lang === 'ar';
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${ICONS.game} ${ar ? 'شطرنج' : 'Chess'} · <@${game.whiteId}> ♔ × ${game.vsBot ? (ar ? 'البوت 🤖' : 'Bot 🤖') : `<@${game.blackId}> ♚`}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(`\`\`\`\n${chess.renderBoard(game.state)}\n\`\`\``))
    .addTextDisplayComponents(textDisplay(statusLine(game, lang)))
    .addTextDisplayComponents(textDisplay(`-# ♔ ${capturedLine(game.state).white || '—'} · ♚ ${capturedLine(game.state).black || '—'}`));

  if (game.phase === 'pending') {
    container.addActionRowComponents(buttonRow([
      button({ id: `chess:accept:${game.id}`, label: ar ? 'قبول التحدي' : 'Accept', style: ButtonStyle.Success }),
      button({ id: `chess:decline:${game.id}`, label: ar ? 'رفض' : 'Decline', style: ButtonStyle.Danger }),
    ]));
    return container;
  }

  if (game.phase === 'piece' || game.phase === 'dest') {
    const moves = chess.legalMoves(game.state);
    if (game.phase === 'piece') {
      const fromSquares = [...new Set(moves.map((m) => m.from))].slice(0, 25);
      const select = new StringSelectMenuBuilder()
        .setCustomId(`chess:piece:${game.id}`)
        .setPlaceholder(ar ? 'اختر قطعة للتحريك…' : 'Pick a piece to move…');
      for (const from of fromSquares) {
        const piece = game.state.board[from];
        select.addOptions({ label: `${chess.GLYPHS[piece.c][piece.t]} ${chess.squareName(from)}`, value: String(from) });
      }
      container.addActionRowComponents(new ActionRowBuilder().addComponents(select));
    } else {
      const dests = chess.legalMovesFrom(game.state, game.selectedFrom).slice(0, 25);
      const select = new StringSelectMenuBuilder()
        .setCustomId(`chess:dest:${game.id}`)
        .setPlaceholder(ar ? 'اختر الوجهة…' : 'Pick a destination…');
      for (const m of dests) {
        const target = game.state.board[m.to];
        const label = `${chess.squareName(m.to)}${m.capture ? ` · ${ar ? 'أسر' : 'capture'} ${chess.GLYPHS[target.c][target.t]}` : ''}${m.promotion ? ` · ${ar ? 'ترقية لوزير' : 'promote'}` : ''}`;
        select.addOptions({ label: label.slice(0, 100), value: `${game.selectedFrom}:${m.to}` });
      }
      container.addActionRowComponents(new ActionRowBuilder().addComponents(select));
      container.addActionRowComponents(buttonRow([
        button({ id: `chess:back:${game.id}`, label: ar ? 'رجوع' : 'Back', style: ButtonStyle.Secondary }),
      ]));
    }
  }

  if (game.phase !== 'over') {
    container.addActionRowComponents(buttonRow([
      button({ id: `chess:hint:${game.id}`, label: ar ? 'تلميح' : 'Hint', style: ButtonStyle.Secondary }),
      button({ id: `chess:resign:${game.id}`, label: ar ? 'استسلم' : 'Resign', style: ButtonStyle.Danger }),
    ]));
  } else {
    container.addActionRowComponents(buttonRow([
      button({ id: `chess:rematch:${game.id}`, label: ar ? '🔄 مباراة جديدة' : '🔄 Rematch', style: ButtonStyle.Success }),
    ]));
  }

  return container;
}

function resetGame(game) {
  game.state = chess.initialState();
  game.phase = game.vsBot ? 'piece' : 'pending';
  game.selectedFrom = null;
  game.winner = null;
  game.endReason = null;
  game.rewarded = false;
  persist(game);
}

module.exports = { resetGame, restoreGame, capturedLine, persist, createGame, getGame, gameInChannel, destroyGame, buildCard, playMove, finishGame, findHint, turnUserId, isPlayer, statusLine };
