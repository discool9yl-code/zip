'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildSuccessNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'ban',
  category: 'moderation',
  description: 'Ban a member from the server',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.BanMembers, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));
    if (!member.bannable) return message.reply(buildErrorNotice(lang, 'mod.notBannable'));

    const reason = args.slice(1).join(' ') || '-';
    await member.ban({ reason });
    await sendModLog(message.guild, recordCase(message.guild, 'ban', member.user, message.author, reason));
    await message.reply(
      buildSuccessNotice(lang, 'mod.banTitle', 'mod.banDone', { user: member.user.tag, reason }, getEmoji('ban'))
    );
  },
};
