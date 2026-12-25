'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const {
  getSuggestion,
  voteSuggestion,
  getSuggestionVotes,
  resolveSuggestion,
} = require('../database/suggestions');
const { buildSuggestionCard } = require('../ui/server');
const { buildErrorNotice } = require('../ui/notice');
const { MessageFlags } = require('discord.js');

module.exports = {
  id: 'suggest',

  async execute(interaction) {
    const [, action, suggestionId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const id = Number(suggestionId);
    const suggestion = getSuggestion(id);

    if (!suggestion) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true }));
      return;
    }

    if (action === 'up' || action === 'down') {
      const result = voteSuggestion(id, interaction.user.id, action === 'up' ? 1 : -1);
      if (!result.ok) {
        await interaction.reply(buildErrorNotice(lang, 'server.suggestionClosed', { ephemeral: true }));
        return;
      }
    }

    if (action === 'accept' || action === 'reject') {
      if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
        await interaction.reply(buildErrorNotice(lang, 'errors.missingPermissions', { ephemeral: true }));
        return;
      }
      resolveSuggestion(id, action === 'accept' ? 'accepted' : 'rejected', null);
    }

    const updated = getSuggestion(id);
    await interaction.update({
      components: [
        buildSuggestionCard({
          suggestion: updated,
          votes: getSuggestionVotes(id),
          lang,
          canManage: interaction.member.permissions.has(PermissionsBitField.Flags.ManageGuild),
        }),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
