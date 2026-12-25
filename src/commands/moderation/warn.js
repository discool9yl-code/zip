'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { addWarning } = require('../../database/warnings');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'warn',
  category: 'moderation',
  description: 'Give a member a warning',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang)))
      return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const reason = args.slice(1).join(' ') || '-';
    const count = addWarning(message.guild.id, member.id, message.author.id, reason);
    await sendModLog(message.guild, recordCase(message.guild, 'warn', member.user, message.author, reason));

    await message.reply(
      buildSuccessNotice(lang, 'mod.warnTitle', 'mod.warnDone', {
        user: member.user.tag,
        count,
        reason,
      })
    , getEmoji('warn'));
  },
};
