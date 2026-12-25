'use strict';

const { MessageFlags } = require('discord.js');
const { buildHelpPage, renderHelpImage } = require('../ui/help');
const { imagePayloadWithRows } = require('../ui/image');
const { resolveLang } = require('../utils/lang');
const { resolvePrefix } = require('../database/guilds');
const { config } = require('../config');
const { buildErrorNotice } = require('../ui/notice');
const { ensureUser } = require('../database/users');

module.exports = {
  id: 'help',

  async execute(interaction, client) {
    const [, ownerId, category] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== ownerId) {
      ensureUser(interaction.user.id, interaction.user.username);
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    const canAttach = interaction.channel?.permissionsFor(interaction.guild.members.me)?.has('AttachFiles') ?? false;
    const container = buildHelpPage({
      commands: client.commands,
      lang,
      prefix: resolvePrefix(interaction.guildId, config.prefix),
      category,
      ownerId,
      media: canAttach,
    });

    await interaction.deferUpdate();
    const image = await renderHelpImage({
      commands: client.commands,
      lang,
      prefix: resolvePrefix(interaction.guildId, config.prefix),
      category,
    });
    if (image) {
      const payload = imagePayloadWithRows(image, 'loayx-help.png', container);
      await interaction.editReply({
        components: payload.components,
        files: payload.files,
        flags: MessageFlags.IsComponentsV2,
      });
      return;
    }
    await interaction.editReply({
      components: [container],
      files: container.brandFiles ?? [],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
