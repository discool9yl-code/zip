'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { LOG_EVENTS, getLogsConfig, updateLogsConfig } = require('../../database/logs');
const { sendLog } = require('../../systems/logging');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'logs',
  aliases: ['log'],
  category: 'guild',
  description: 'Configure the server log channel and events',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();
    const config = getLogsConfig(message.guild.id);

    if (action === 'channel') {
      const channel = message.mentions.channels.first();
      if (!channel) return message.reply(buildErrorNotice(lang, 'administration.targetMissing'));
      updateLogsConfig(message.guild.id, { channel_id: channel.id });
      return message.reply(
        buildNotice({
          title: `${getEmoji('logs')} ${t(lang, 'logs.title')}`,
          message: t(lang, 'logs.channelSet', { channel: `<#${channel.id}>` }),
          color: COLORS.success,
        })
      );
    }

    if (action === 'enable' || action === 'disable') {
      const event = args[1];
      if (!LOG_EVENTS.includes(event)) {
        return message.reply(
          buildErrorNotice(lang, 'logs.eventInvalid', { vars: { events: LOG_EVENTS.join(', ') } })
        );
      }
      const events = action === 'enable'
        ? [...new Set([...config.events, event])]
        : config.events.filter((entry) => entry !== event);
      updateLogsConfig(message.guild.id, { events });
      return message.reply(
        buildNotice({
          title: `${getEmoji('logs')} ${t(lang, 'logs.title')}`,
          message: t(lang, action === 'enable' ? 'logs.enabled' : 'logs.disabled', { event }),
          color: COLORS.success,
        })
      );
    }

    if (action === 'test') {
      await sendLog(
        message.guild,
        config.events[0] ?? 'memberJoin',
        t(lang, 'logs.testTitle'),
        [t(lang, 'logs.testBody')]
      );
      return message.reply(
        buildNotice({
          title: `${getEmoji('logs')} ${t(lang, 'logs.title')}`,
          message: t(lang, 'logs.testSent'),
          color: COLORS.success,
        })
      );
    }

    const logChannel = config.channel_id ? message.guild.channels.cache.get(config.channel_id) : null;
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'logs.title'),
      subtitle: message.guild.name,
      badge: String(config.events.length),
      rows: [
        { label: t(lang, 'logs.channelLabel'), value: logChannel ? `#${logChannel.name}` : config.channel_id ?? '-' },
        { label: t(lang, 'logs.eventsLabel'), value: config.events.length ? config.events.join(', ') : '-' },
      ],
      footer: t(lang, 'logs.usage'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-logs.png'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('logs')} ${t(lang, 'logs.title')}`,
        message: [
          `**${t(lang, 'logs.channelLabel')}** · ${config.channel_id ? `<#${config.channel_id}>` : '-'}`,
          `**${t(lang, 'logs.eventsLabel')}** · ${config.events.length ? config.events.join(', ') : '-'}`,
          '',
          t(lang, 'logs.usage'),
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
