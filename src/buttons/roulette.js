'use strict';

const { resolveLang } = require('../utils/lang');
const game = require('../systems/rouletteGame');
const { buildErrorNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');

module.exports = {
  id: 'roulette',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, action, id] = interaction.customId.split(':');
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (action !== 'spin') return;
    const result = game.press({ id, userId: interaction.user.id });
    if (result.error) {
      return interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true, vars: {}, icon: getEmoji('warning') }));
    }
    await interaction.update(result.payload);
  },
};
