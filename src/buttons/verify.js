'use strict';

const { getProtection } = require('../database/protection');
const { resolveLang } = require('../utils/lang');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { COLORS, ICONS } = require('../ui/theme');
const { t } = require('../i18n');

module.exports = {
  id: 'verify',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const settings = getProtection(interaction.guildId);

    if (!settings.verification || !settings.verify_role) {
      await interaction.reply(buildErrorNotice(lang, 'protection.verifyDisabled', { ephemeral: true }));
      return;
    }

    if (interaction.member.roles.cache.has(settings.verify_role)) {
      await interaction.reply(buildErrorNotice(lang, 'protection.alreadyVerified', { ephemeral: true }));
      return;
    }

    const added = await interaction.member.roles
      .add(settings.verify_role, 'Verification')
      .then(() => true)
      .catch(() => false);

    await interaction.reply(
      added
        ? buildNotice({
            title: `${ICONS.shield} ${t(lang, 'protection.verifiedTitle')}`,
            message: t(lang, 'protection.verified'),
            color: COLORS.success,
            ephemeral: true,
          })
        : buildErrorNotice(lang, 'protection.verifyFailed', { ephemeral: true })
    );
  },
};
