'use strict';

const { MessageFlags } = require('discord.js');
const { ensureUser } = require('../database/users');
const { buildProfileView } = require('../ui/profile');
const { buildErrorNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');

module.exports = {
  id: 'profile',

  async execute(interaction, client) {
    const [namespace, action, userId] = interaction.customId.split(':');
    if (namespace !== 'profile' || action !== 'refresh') return;

    const lang = ensureUser(interaction.user.id, interaction.user.username).language;

    // Only the owner of this profile may refresh it.
    if (interaction.user.id !== userId) {
      await interaction.reply(
        buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true })
      );
      return;
    }

    const target = await client.users.fetch(userId).catch(() => null);
    if (!target) {
      await interaction.reply(buildErrorNotice(lang, 'profile.notFound', { ephemeral: true }));
      return;
    }

    const record = ensureUser(target.id, target.username);
    const container = buildProfileView({ user: target, record, lang: record.language });

    await interaction.deferUpdate();
    await interaction.editReply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
