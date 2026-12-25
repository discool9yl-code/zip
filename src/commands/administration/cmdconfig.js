'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  getCommandSettings,
  updateCommandSettings,
} = require('../../database/commandSettings');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'cmdconfig',
  aliases: ['commandconfig'],
  category: 'administration',
  description: 'Enable, disable or restrict a command in this server',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const command =
      message.client.commands.get((args[0] || '').toLowerCase()) ??
      message.client.aliases.get((args[0] || '').toLowerCase());
    if (!command) return message.reply(buildErrorNotice(lang, 'administration.commandNotFound'));

    const type = (args[1] || '').toLowerCase();
    const operation = (args[2] || '').toLowerCase();
    const settings = getCommandSettings(message.guild.id, command.name);
    const channels = settings.allowed_channels ? settings.allowed_channels.split(',') : [];
    const roles = settings.allowed_roles ? settings.allowed_roles.split(',') : [];

    const show = () =>
      message.reply(
        buildNotice({
          title: `${ICONS.settings} ${t(lang, 'administration.cmdConfigTitle', { command: command.name })}`,
          message: [
            `**${t(lang, 'administration.enabledLabel')}** · ${settings.enabled ? 'on' : 'off'}`,
            `**${t(lang, 'administration.channelsLabel')}** · ${
              channels.length ? channels.map((id) => `<#${id}>`).join(', ') : '-'
            }`,
            `**${t(lang, 'administration.rolesLabel')}** · ${
              roles.length ? roles.map((id) => `<@&${id}>`).join(', ') : '-'
            }`,
            '',
            t(lang, 'administration.cmdConfigUsage'),
          ].join('\n'),
          color: COLORS.neon,
        })
      );

    if (!type || type === 'info') return show();

    if (type === 'enable' || type === 'disable') {
      updateCommandSettings(message.guild.id, command.name, { enabled: type === 'enable' });
      return show();
    }

    if (type === 'channel') {
      const channel = message.mentions.channels.first();
      if (!channel) return message.reply(buildErrorNotice(lang, 'administration.targetMissing'));
      const next = operation === 'remove' ? channels.filter((id) => id !== channel.id) : [...new Set([...channels, channel.id])];
      updateCommandSettings(message.guild.id, command.name, { channels: next });
      return show();
    }

    if (type === 'role') {
      const role = message.mentions.roles.first();
      if (!role) return message.reply(buildErrorNotice(lang, 'administration.targetMissing'));
      const next = operation === 'remove' ? roles.filter((id) => id !== role.id) : [...new Set([...roles, role.id])];
      updateCommandSettings(message.guild.id, command.name, { roles: next });
      return show();
    }

    if (type === 'reset') {
      updateCommandSettings(message.guild.id, command.name, {
        enabled: true,
        channels: [],
        roles: [],
      });
      return show();
    }

    return message.reply(buildErrorNotice(lang, 'administration.cmdConfigUsage'));
  },
};
