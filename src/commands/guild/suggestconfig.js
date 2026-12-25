'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  getSuggestionConfig,
  setSuggestionChannel,
} = require('../../database/suggestions');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'suggestconfig',
  aliases: ['suggestsetup'],
  category: 'guild',
  description: 'Set the suggestions channel',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const channel = message.mentions.channels.first();
    if (!channel) {
      const current = getSuggestionConfig(message.guild.id);
      return message.reply(
        buildNotice({
          title: `${ICONS.settings} ${t(lang, 'server.suggestConfigTitle')}`,
          message: `${t(lang, 'server.channel')} · ${current.channel_id ? `<#${current.channel_id}>` : '-'}\n${t(lang, 'server.suggestConfigUsage')}`,
          color: COLORS.neon,
        })
      );
    }

    setSuggestionChannel(message.guild.id, channel.id);
    await message.reply(
      buildNotice({
        title: `${ICONS.settings} ${t(lang, 'server.suggestConfigTitle')}`,
        message: t(lang, 'server.suggestChannelSet', { channel: `<#${channel.id}>` }),
        color: COLORS.success,
      })
    );
  },
};
