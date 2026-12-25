'use strict';

const { resolveLang } = require('../utils/lang');
const { chooseResponse } = require('../systems/reactions');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'gifmenu',
  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, token] = interaction.customId.split(':');
    const result = chooseResponse({ token, userId: interaction.user.id, action: interaction.values[0], lang });
    if (result.error) return interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
    await interaction.reply(result.payload);
  },
};
