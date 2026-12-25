'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'kick',
  category: 'moderation',
  description: 'Kick a member from the server',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.KickMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));
    if (!member.kickable) return message.reply(buildErrorNotice(lang, 'mod.notKickable'));

    const reason = args.slice(1).join(' ') || '-';
    await member.kick(reason);
    await sendModLog(message.guild, recordCase(message.guild, 'kick', member.user, message.author, reason));
    await message.reply(
      buildSuccessNotice(lang, 'mod.kickTitle', 'mod.kickDone', { user: member.user.tag, reason }, getEmoji('kick'))
    );
  },
};
