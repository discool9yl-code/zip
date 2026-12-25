'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { updateGuildSettings } = require('../../database/guilds');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'setprefix',
  category: 'administration',
  description: 'Change the command prefix of this server',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const prefix = args[0];
    if (!prefix || prefix.length > 5 || /\s/.test(prefix)) {
      return message.reply(buildErrorNotice(lang, 'administration.prefixInvalid'));
    }

    updateGuildSettings(message.guild.id, { prefix });
    await message.reply(
      buildNotice({
        title: `${ICONS.settings} ${t(lang, 'administration.prefixTitle')}`,
        message: t(lang, 'administration.prefixDone', { prefix }),
        color: COLORS.success,
      })
    );
  },
};
