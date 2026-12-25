'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'lock',
  category: 'moderation',
  description: 'Lock this channel (members can no longer send messages)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageChannels, lang))) return;

    await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
      SendMessages: false,
    });

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.lockTitle')}`,
        message: t(lang, 'mod.lockDone', { channel: `<#${message.channel.id}>` }),
        color: COLORS.success,
      })
    );
  },
};
