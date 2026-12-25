'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'nick',
  aliases: ['nickname'],
  category: 'moderation',
  description: 'Change or reset a member nickname',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageNicknames, lang))) return;

    const member = await resolveMember(message, args[0]);
    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const nickname = args.slice(1).join(' ').trim() || null;
    if (member.manageable === false) return message.reply(buildErrorNotice(lang, 'mod.notManageable'));

    await member.setNickname(nickname, `By ${message.author.tag}`);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.nickTitle')}`,
        message: nickname
          ? t(lang, 'mod.nickDone', { user: member.user.tag, nick: nickname })
          : t(lang, 'mod.nickReset', { user: member.user.tag }),
        color: COLORS.success,
      })
    );
  },
};
