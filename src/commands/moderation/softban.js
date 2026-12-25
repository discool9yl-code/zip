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
  name: 'softban',
  category: 'moderation',
  description: 'Ban then immediately unban a member (deletes recent messages)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.BanMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));
    if (!member.bannable) return message.reply(buildErrorNotice(lang, 'mod.notBannable'));

    const reason = args.slice(1).join(' ') || '-';
    await member.ban({ reason, deleteMessageSeconds: 7 * 24 * 60 * 60 });
    await message.guild.bans.remove(member.id, reason);

    const modCase = recordCase(message.guild, 'softban', member.user, message.author, reason);
    await sendModLog(message.guild, modCase);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.softbanTitle')}`,
        message: t(lang, 'mod.softbanDone', { user: member.user.tag, case: modCase.case_number }),
        color: COLORS.success,
      })
    );
  },
};
