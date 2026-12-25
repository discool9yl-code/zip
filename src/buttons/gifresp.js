'use strict';

const { resolveLang } = require('../utils/lang');
const { respond } = require('../systems/reactions');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'gifresp',
  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const result = respond({ customId: interaction.customId, userId: interaction.user.id, lang });
    if (result.error) {
      return interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
    }
    await interaction.reply(result.payload);
  },
};
