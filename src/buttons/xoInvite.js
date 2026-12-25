'use strict';

const { resolveLang } = require('../utils/lang');
const { getXoGame, buildXoPayload } = require('../systems/games');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'xoinvite',

  async execute(interaction) {
    const [, gameId, action] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const game = getXoGame(gameId);

    if (!game || game.status !== 'invited') {
      await interaction.reply(buildErrorNotice(lang, 'games.expired', { ephemeral: true }));
      return;
    }

    if (interaction.user.id !== game.opponentId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    if (action === 'decline') {
      game.status = 'declined';
      await interaction.deferUpdate();
      const payload = await buildXoPayload(game, lang);
      await interaction.editReply({ components: [payload.container], files: payload.files });
      return;
    }

    game.status = 'playing';
    game.turn = game.challengerId;

    await interaction.deferUpdate();
    const payload = await buildXoPayload(game, lang);
    await interaction.editReply({ components: [payload.container], files: payload.files });
  },
};
