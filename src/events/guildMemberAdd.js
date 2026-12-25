'use strict';

const { Events, SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { getGuildSettings } = require('../database/guilds');
const { config } = require('../config');
const { t } = require('../i18n');
const { baseContainer, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { logger } = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    const settings = getGuildSettings(member.guild.id);
    if (!settings.welcome_channel_id) return;

    const channel = member.guild.channels.cache.get(settings.welcome_channel_id);
    if (!channel?.isTextBased()) return;

    const lang = config.defaultLanguage;
    const custom = settings.welcome_message
      ? settings.welcome_message
          .replaceAll('{user}', `<@${member.id}>`)
          .replaceAll('{server}', member.guild.name)
          .replaceAll('{count}', String(member.guild.memberCount))
      : t(lang, 'welcome.defaultText', {
          user: `<@${member.id}>`,
          server: member.guild.name,
          count: member.guild.memberCount,
        });

    const header = new SectionBuilder()
      .addTextDisplayComponents(
        textDisplay(`## ${ICONS.sparkle} ${t(lang, 'welcome.cardTitle')}\n${member.guild.name}`)
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(
          member.user.displayAvatarURL({ size: 256, extension: 'png' })
        )
      );

    const container = baseContainer(COLORS.neon)
      .addSectionComponents(header)
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay(custom));

    await channel.send(v2Payload(container)).catch((error) => {
      logger.warn(`Welcome message failed: ${error.message}`);
    });
  },
};
