'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'deafen',
  category: 'moderation',
  description: 'Server-deafen a member in voice',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.DeafenMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member?.voice?.channel) return message.reply(buildErrorNotice(lang, 'mod.voiceMissing'));

    await member.voice.setDeaf(true);
    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.deafenTitle')}`,
        message: t(lang, 'mod.deafenDone', { user: member.user.tag }),
        color: COLORS.success,
      })
    );
  },
};
