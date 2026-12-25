'use strict';

const { resolveLang } = require('../utils/lang');
const { buildErrorNotice } = require('../ui/notice');
const { buildNotice } = require('../ui/notice');

module.exports = {
  id: 'selfrole',

  async execute(interaction) {
    const [, action, roleId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (action !== 'toggle') return;

    const hasRole = interaction.member.roles.cache.has(roleId);
    const changed = await interaction.member.roles[hasRole ? 'remove' : 'add'](roleId, 'Self role').then(() => true).catch(() => false);

    if (!changed) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true }));
      return;
    }

    await interaction.reply({
      ...buildNotice({
        title: '🎭',
        message: hasRole
          ? require('../i18n').t(lang, 'server.selfRoleRemoved', { role: `<@&${roleId}>` })
          : require('../i18n').t(lang, 'server.selfRoleAdded', { role: `<@&${roleId}>` }),
        ephemeral: true,
      }),
    });
  },
};
