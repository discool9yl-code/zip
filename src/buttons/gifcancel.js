'use strict';

const { resolveLang } = require('../utils/lang');
const { cancelSession } = require('../systems/reactions');
const { buildNotice, buildErrorNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');

module.exports = {
  id: 'gifcancel',
  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, token] = interaction.customId.split(':');
    const result = cancelSession({ token, userId: interaction.user.id });
    if (result.error) return interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
    await interaction.update(
      buildNotice({ title: '—', message: lang === 'ar' ? 'أُلغي اختيار الرد.' : 'Reply cancelled.', color: COLORS.warning })
    );
  },
};
