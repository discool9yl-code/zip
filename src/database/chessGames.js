'use strict';
const { getDatabase } = require('./index');

function saveChessGame(game) {
  getDatabase()
    .prepare(
      `INSERT INTO chess_games (id, channel_id, white_id, black_id, vs_bot, state_json, phase, message_id, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT (id) DO UPDATE SET state_json = excluded.state_json, phase = excluded.phase, message_id = COALESCE(excluded.message_id, chess_games.message_id), updated_at = datetime('now')`
    )
    .run(game.id, game.channelId, game.whiteId, game.blackId === 'BOT' ? null : game.blackId, game.vsBot ? 1 : 0, JSON.stringify(game.state), game.phase, game.messageId ?? null);
}

function getChessGame(id) {
  const row = getDatabase().prepare('SELECT * FROM chess_games WHERE id = ?').get(id);
  return row ? { ...row } : null;
}

function getChessGameByChannel(channelId) {
  const row = getDatabase().prepare('SELECT * FROM chess_games WHERE channel_id = ? ORDER BY updated_at DESC').get(channelId);
  return row ? { ...row } : null;
}

function deleteChessGame(id) {
  getDatabase().prepare('DELETE FROM chess_games WHERE id = ?').run(id);
}

function listActiveChessGames() {
  return getDatabase().prepare("SELECT * FROM chess_games WHERE phase != 'over'").all().map((r) => ({ ...r }));
}

module.exports = { saveChessGame, getChessGame, getChessGameByChannel, deleteChessGame, listActiveChessGames };
