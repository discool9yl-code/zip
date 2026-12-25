'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  getStarboardConfig,
  updateStarboardConfig,
} = require('../../database/starboard');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'starboard',
  category: 'guild',
  description: 'Configure the starboard',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();
    const config = getStarboardConfig(message.guild.id);

    if (action === 'channel') {
      const channel = message.mentions.channels.first();
      if (!channel) return message.reply(buildNotice({ title: ICONS.settings, message: t(lang, 'server.channelMissing'), color: COLORS.warning }));
      updateStarboardConfig(message.guild.id, { channel_id: channel.id });
    } else if (action === 'threshold') {
      const value = Number(args[1]);
      if (!Number.isInteger(value) || value < 1 || value > 50) {
        return message.reply(buildNotice({ title: ICONS.settings, message: t(lang, 'server.thresholdInvalid'), color: COLORS.warning }));
      }
      updateStarboardConfig(message.guild.id, { threshold: value });
    } else if (action === 'exclude') {
      const channel = message.mentions.channels.first();
      const role = message.mentions.roles.first();
      const next = { ...config };
      if (channel) next.excludedChannels = [...new Set([...config.excludedChannels, channel.id])];
      if (role) next.excludedRoles = [...new Set([...config.excludedRoles, role.id])];
      updateStarboardConfig(message.guild.id, next);
    }

    const latest = getStarboardConfig(message.guild.id);
    await message.reply(
      buildNotice({
        title: `${ICONS.sparkle} ${t(lang, 'server.starboardTitle')}`,
        message: [
          `**${t(lang, 'server.channel')}** · ${latest.channel_id ? `<#${latest.channel_id}>` : '-'}`,
          `**${t(lang, 'server.threshold')}** · ⭐ ${latest.threshold}`,
          `**${t(lang, 'server.excludedChannels')}** · ${latest.excludedChannels.length ? latest.excludedChannels.map((id) => `<#${id}>`).join(', ') : '-'}`,
          `**${t(lang, 'server.excludedRoles')}** · ${latest.excludedRoles.length ? latest.excludedRoles.map((id) => `<@&${id}>`).join(', ') : '-'}`,
          '',
          t(lang, 'server.starboardUsage'),
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
