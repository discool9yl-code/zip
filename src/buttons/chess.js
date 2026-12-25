'use strict';

const { resolveLang } = require('../utils/lang');
const { getGame, buildCard, playMove, finishGame, findHint, turnUserId, destroyGame, resetGame, restoreGame } = require('../systems/chessGame');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'chess',

  async execute(interaction) {
    const [namespace, action, gameId] = interaction.customId.split(':');
    if (namespace !== 'chess') return;
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const game = getGame(gameId) ?? restoreGame(gameId);
    if (!game) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true })).catch(() => {});
      return;
    }

    const deny = async (situation, english) => {
      await interaction.reply(buildNotice({
        title: '♔',
        message: voice(lang, situation, english),
        color: COLORS.warning,
        ephemeral: true,
      })).catch(() => {});
    };

    if (action === 'accept' || action === 'decline') {
      if (game.phase !== 'pending') return;
      if (interaction.user.id !== game.blackId) return deny('notAllowed', 'This challenge is not for you.');
      if (action === 'decline') {
        destroyGame(game.id);
        await interaction.update(buildNotice({
          title: '♔',
          message: voice(lang, 'expired', 'Challenge declined.'),
          color: COLORS.warning,
        })).catch(() => {});
        return;
      }
      game.phase = 'piece';
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
      return;
    }

    if (action === 'rematch' && game.phase === 'over') {
      if (interaction.user.id !== game.whiteId) return deny('notAllowed', 'Only the host can rematch.');
      resetGame(game);
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
      return;
    }

    if (game.phase === 'pending' || game.phase === 'over') {
      await interaction.deferUpdate().catch(() => {});
      return;
    }

    if (action === 'resign') {
      if (interaction.user.id !== game.whiteId && interaction.user.id !== game.blackId) return deny('notAllowed', 'You are not a player.');
      finishGame(game, interaction.user.id === game.whiteId ? 'b' : 'w', 'resign');
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
      return;
    }

    if (action === 'hint') {
      if (interaction.user.id !== turnUserId(game)) return deny('notAllowed', 'Wait for your turn.');
      const hint = findHint(game);
      await interaction.reply(buildNotice({
        title: '♔',
        message: hint ? `${lang === 'ar' ? 'جرّب' : 'Try'}: **${hint}**` : voice(lang, 'missing', 'No hint available.'),
        color: COLORS.neon,
        ephemeral: true,
      })).catch(() => {});
      return;
    }

    // Moves: only the player whose turn it is.
    if (interaction.user.id !== turnUserId(game)) return deny('notAllowed', 'Not your turn.');

    if (action === 'piece' && interaction.isStringSelectMenu()) {
      game.selectedFrom = Number(interaction.values[0]);
      game.phase = 'dest';
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
      return;
    }

    if (action === 'back') {
      game.selectedFrom = null;
      game.phase = 'piece';
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
      return;
    }

    if (action === 'dest' && interaction.isStringSelectMenu()) {
      const [from, to] = interaction.values[0].split(':').map(Number);
      const result = playMove(game, from, to);
      if (!result.ok) return deny('error', 'Illegal move.');
      await interaction.update({ components: [buildCard(game, lang)] }).catch(() => {});
    }
  },
};
