'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'timeout',
  aliases: ['mute'],
  category: 'moderation',
  description: 'Mute a member for a number of minutes',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang)))
      return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const minutes = Number(args[1]);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 40320) {
      return message.reply(buildErrorNotice(lang, 'mod.timeoutInvalid'));
    }

    const reason = args.slice(2).join(' ') || '-';
    await member.timeout(minutes * 60_000, reason);
    await sendModLog(message.guild, recordCase(message.guild, 'timeout', member.user, message.author, `${minutes}m · ${reason}`));
    await message.reply(
      buildSuccessNotice(lang, 'mod.timeoutTitle', 'mod.timeoutDone', {
        user: member.user.tag,
        minutes,
        reason,
      })
    , getEmoji('mute'));
  },
};
