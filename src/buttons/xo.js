'use strict';

const { resolveLang } = require('../utils/lang');
const { getXoGame, buildXoPayload, xoWinner } = require('../systems/games');
const { addGameResult } = require('../database/games');
const { addCoins } = require('../database/economy');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'xo',

  async execute(interaction) {
    const [, gameId, cell] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const game = getXoGame(gameId);

    if (!game || game.status !== 'playing') {
      await interaction.reply(buildErrorNotice(lang, 'games.expired', { ephemeral: true }));
      return;
    }

    if (![game.challengerId, game.opponentId].includes(interaction.user.id)) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    if (cell === 'rematch') {
      if (!game.winner) return;
      game.board = Array(9).fill(null);
      game.winner = null;
      game.turn = game.challengerId;
      await interaction.deferUpdate();
      const payload = await buildXoPayload(game, lang);
      await interaction.editReply({ components: [payload.container], files: payload.files });
      return;
    }

    if (interaction.user.id !== game.turn) {
      await interaction.reply(buildErrorNotice(lang, 'games.notYourTurn', { ephemeral: true }));
      return;
    }

    const index = Number(cell);
    if (!Number.isInteger(index) || index < 0 || index > 8 || game.board[index]) {
      await interaction.reply(buildErrorNotice(lang, 'games.cellTaken', { ephemeral: true }));
      return;
    }

    game.board[index] = game.marks[interaction.user.id];
    const result = xoWinner(game.board);

    if (result) {
      game.winner = result;
      if (result !== 'draw') {
        const winnerId = result === 'x' ? game.challengerId : game.opponentId;
        addGameResult(winnerId, 'xo', 20, 1);
        addCoins(winnerId, 5);
        require('../systems/missions').trackActivity(winnerId, 'games', 1);
      }
    } else {
      game.turn = game.turn === game.challengerId ? game.opponentId : game.challengerId;
    }

    await interaction.deferUpdate();
    const payload = await buildXoPayload(game, lang);
    await interaction.editReply({ components: [payload.container], files: payload.files });
  },
};
