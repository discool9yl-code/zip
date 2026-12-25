'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'move',
  category: 'moderation',
  description: 'Move a member to another voice channel',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.MoveMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    const channel = message.mentions.channels.first() ?? message.guild.channels.cache.get(args[1]);
    if (!member?.voice?.channel) return message.reply(buildErrorNotice(lang, 'mod.voiceMissing'));
    if (!channel?.isVoiceBased()) return message.reply(buildErrorNotice(lang, 'mod.channelMissing'));

    await member.voice.setChannel(channel);
    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.moveTitle')}`,
        message: t(lang, 'mod.moveDone', { user: member.user.tag, channel: `<#${channel.id}>` }),
        color: COLORS.success,
      })
    );
  },
};
