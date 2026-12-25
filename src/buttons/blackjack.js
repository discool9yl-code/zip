'use strict';

const { resolveLang } = require('../utils/lang');
const game = require('../systems/blackjackGame');
const { buildErrorNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');

module.exports = {
  id: 'blackjack',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, action, id] = interaction.customId.split(':');
    const result = game.press({ id, action, userId: interaction.user.id });
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (result.error) {
      const reasons = {
        expired: ar('انتهت الجلسة.', 'This session expired.'),
        owner: ar('هذه الجلسة ليست لك.', 'This session is not yours.'),
        done: ar('انتهت هذه الجلسة بالفعل.', 'This session already ended.'),
        funds: ar('رصيدك لا يكفي للمضاعفة.', 'You cannot afford to double.'),
        double: ar('لا يمكن المضاعفة الآن.', 'You cannot double now.'),
        action: '-',
      };
      return interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true, vars: {}, icon: getEmoji('warning') }));
    }
    await interaction.update(result.payload);
  },
};
