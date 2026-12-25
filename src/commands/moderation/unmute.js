'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'unmute',
  aliases: ['untimeout'],
  category: 'moderation',
  description: 'Remove a timeout from a member',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    await member.timeout(null, args.slice(1).join(' ') || '-');
    const modCase = recordCase(message.guild, 'unmute', member.user, message.author, null);
    await sendModLog(message.guild, modCase);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.unmuteTitle')}`,
        message: t(lang, 'mod.unmuteDone', { user: member.user.tag, case: modCase.case_number }),
        color: COLORS.success,
      })
    );
  },
};
