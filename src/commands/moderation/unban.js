'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'unban',
  category: 'moderation',
  description: 'Unban a user by ID',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.BanMembers, lang))) return;

    const userId = (args[0] || '').replace(/[<@!>]/g, '');
    if (!/^\d{17,20}$/.test(userId)) return message.reply(buildErrorNotice(lang, 'mod.userIdInvalid'));

    const ban = await message.guild.bans.fetch(userId).catch(() => null);
    if (!ban) return message.reply(buildErrorNotice(lang, 'mod.notBanned'));

    const reason = args.slice(1).join(' ') || '-';
    await message.guild.bans.remove(userId, reason);

    const modCase = recordCase(message.guild, 'unban', ban.user, message.author, reason);
    await sendModLog(message.guild, modCase);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.unbanTitle')}`,
        message: t(lang, 'mod.unbanDone', { user: ban.user.tag, case: modCase.case_number }),
        color: COLORS.success,
      })
    );
  },
};
