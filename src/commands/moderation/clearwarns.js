'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveUser } = require('../../utils/targets');
const { clearWarnings, countWarnings } = require('../../database/warnings');
const { recordCase, sendModLog } = require('../../systems/moderation');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'clearwarns',
  category: 'moderation',
  description: "Clear all warnings of a member",

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang))) return;

    const target = await resolveUser(message, args[0]);
    if (!target) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const before = countWarnings(message.guild.id, target.id);
    if (before === 0) return message.reply(buildErrorNotice(lang, 'mod.noWarnings'));

    clearWarnings(message.guild.id, target.id);
    const modCase = recordCase(message.guild, 'clearwarns', target, message.author, `${before} warnings`);
    await sendModLog(message.guild, modCase);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.clearwarnsTitle')}`,
        message: t(lang, 'mod.clearwarnsDone', { user: target.tag, count: before }),
        color: COLORS.success,
      })
    );
  },
};
