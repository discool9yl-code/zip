'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'undeafen',
  category: 'moderation',
  description: 'Remove server-deafen from a member',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.DeafenMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member?.voice?.channel) return message.reply(buildErrorNotice(lang, 'mod.voiceMissing'));

    await member.voice.setDeaf(false);
    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.undeafenTitle')}`,
        message: t(lang, 'mod.undeafenDone', { user: member.user.tag }),
        color: COLORS.success,
      })
    );
  },
};
