'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
const { t } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'welcome',
  category: 'guild',
  description: 'Set the welcome channel and message (off to disable)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();

    if (action === 'off' || action === 'disable') {
      updateGuildSettings(message.guild.id, { welcome_channel_id: null });
      return message.reply(
        buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'welcome.title')}`,
          message: t(lang, 'welcome.disabled'),
          color: COLORS.success,
        })
      );
    }

    const channel = message.mentions.channels.first();
    if (!channel) {
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${t(lang, 'welcome.title')}`))
        .addTextDisplayComponents(textDisplay(t(lang, 'welcome.usage')))
        .addActionRowComponents(
          buttonRow([button({ id: 'form:open:welcome-channel', label: lang === 'ar' ? 'اختيار الروم' : 'Pick channel', style: 1 })])
        );
      return message.reply(v2Payload(container));
    }

    const customMessage = args
      .filter((part) => !part.startsWith('<#'))
      .join(' ')
      .trim();

    updateGuildSettings(message.guild.id, {
      welcome_channel_id: channel.id,
      welcome_message: customMessage || null,
    });

    const settings = getGuildSettings(message.guild.id);
    return message.reply(
      buildNotice({
        title: `${ICONS.sparkle} ${t(lang, 'welcome.title')}`,
        message: t(lang, 'welcome.saved', {
          channel: `<#${settings.welcome_channel_id}>`,
          message: settings.welcome_message || t(lang, 'welcome.default'),
        }),
        color: COLORS.success,
      })
    );
  },
};
