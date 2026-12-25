'use strict';

const { resolveLang } = require('../utils/lang');
const { openCategory } = require('../systems/reactions');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'gifcat',
  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, token] = interaction.customId.split(':');
    const result = openCategory({ token, category: interaction.values[0], userId: interaction.user.id, lang });
    if (result.error) return interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
    await interaction.update(result.payload);
  },
};
