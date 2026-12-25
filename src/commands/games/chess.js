'use strict';

const { resolveLang } = require('../../utils/lang');
const { createGame, gameInChannel, buildCard, finishGame, restoreGame, persist } = require('../../systems/chessGame');
const { buildNotice } = require('../../ui/notice');
const { v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'chess',
  aliases: ['شطرنج'],
  category: 'games',
  description: 'Play chess vs a friend or the built-in bot',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    const arg = (args[0] || '').toLowerCase();
    const title = `${ICONS.game} ${ar('شطرنج', 'Chess')}`;

    if (arg === 'stats' || arg === 'top' || arg === 'ترتيب' || arg === 'احصائيات' || arg === 'إحصائيات') {
      const { getGameLeaderboard, getUserGameRow } = require('../../database/games');
      const mine = getUserGameRow(message.author.id, 'chess');
      const board = getGameLeaderboard('chess', 10);
      const lines = board.length
        ? board.map((r, i) => `${i + 1}. <@${r.user_id}> · ⭐ ${r.points} · 🏆 ${r.wins}/${r.played}`).join('\n')
        : ar('لا توجد نتائج شطرنج بعد — العب `!chess bot`', 'No chess results yet — play `!chess bot`');
      return message.reply(buildNotice({
        title,
        message: `${ar('نتائجك', 'Your record')}: ⭐ **${mine?.points ?? 0}** · 🏆 **${mine?.wins ?? 0}/${mine?.played ?? 0}**\n\n**${ar('الأفضل', 'Top')}**\n${lines}`,
        color: COLORS.neon,
      }));
    }

    if (arg === 'image' || arg === 'صورة') {
      const game = gameInChannel(message.channel.id);
      if (!game) return message.reply(buildNotice({ title, message: voice(lang, 'missing', 'No game in this channel.'), color: COLORS.warning }));
      const { renderChessBoard, imagePayload } = require('../../ui/image');
      const image = await renderChessBoard({ lang, state: game.state, title: ar('شطرنج', 'Chess') }).catch(() => null);
      if (image) return message.reply(imagePayload(image, 'loayx-chess.png'));
      return message.reply(v2Payload(buildCard(game, lang)));
    }

    if (arg === 'resign' || arg === 'استسلم') {
      const game = gameInChannel(message.channel.id);
      if (!game || game.phase === 'over') {
        return message.reply(buildNotice({ title, message: voice(lang, 'missing', 'No game in this channel.'), color: COLORS.warning }));
      }
      if (message.author.id !== game.whiteId && message.author.id !== game.blackId) {
        return message.reply(buildNotice({ title, message: voice(lang, 'notAllowed', 'You are not a player in this game.'), color: COLORS.warning }));
      }
      finishGame(game, message.author.id === game.whiteId ? 'b' : 'w', 'resign');
      return message.reply(v2Payload(buildCard(game, lang)));
    }

    if (arg === 'board' || arg === 'لوحة' || !arg) {
      const game = gameInChannel(message.channel.id) ?? restoreGame(undefined) ?? (() => {
        try { return restoreGame(require('../../database/chessGames').getChessGameByChannel(message.channel.id)?.id); } catch { return null; }
      })();
      if (game && arg !== '!show') return message.reply(v2Payload(buildCard(game, lang)));
      if (!arg) {
        return message.reply(buildNotice({
          title,
          message: [
            ar('• `!chess @لاعب` — تحدَّ صديقك', '• `!chess @player` — challenge a friend'),
            ar('• `!chess bot` — العب ضد البوت', '• `!chess bot` — play the built-in bot'),
            ar('• `!chess board` — عرض مباراة الروم الحالية', '• `!chess board` — show this channel game'),
            ar('• `!chess resign` — استسلام', '• `!chess resign` — resign'),
          ].join('\n'),
          color: COLORS.neon,
        }));
      }
    }

    if (arg === 'bot' || arg === 'بوت' || arg === 'ai') {
      const { ok, game } = createGame({ channelId: message.channel.id, whiteId: message.author.id, vsBot: true });
      if (!ok) return message.reply(buildNotice({ title, message: voice(lang, 'error', 'A chess game is already running here.'), color: COLORS.warning }));
      const sent = await message.reply(v2Payload(buildCard(game, lang)));
      game.messageId = sent.id;
      persist(game);
      return sent;
    }

    const opponent = message.mentions.users.first();
    if (!opponent || opponent.id === message.author.id || opponent.bot) {
      return message.reply(buildNotice({
        title,
        message: `${voice(lang, 'targetMissing', 'Mention a player or use !chess bot.')}\n\`!chess @player\` · \`!chess bot\``,
        color: COLORS.warning,
      }));
    }

    const { ok, game } = createGame({ channelId: message.channel.id, whiteId: message.author.id, blackId: opponent.id });
    if (!ok) return message.reply(buildNotice({ title, message: voice(lang, 'error', 'A chess game is already running here.'), color: COLORS.warning }));
    const sent = await message.reply(v2Payload(buildCard(game, lang)));
    game.messageId = sent.id;
    persist(game);
    return sent;
  },
};
