'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { updateGuildSettings } = require('../../database/guilds');
const { SUPPORTED_LANGUAGES } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'setlanguage',
  aliases: ['setlang'],
  category: 'administration',
  description: 'Set the default language of this server',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const chosen = (args[0] || '').toLowerCase();
    if (!SUPPORTED_LANGUAGES.includes(chosen)) {
      return message.reply(
        buildErrorNotice(lang, 'administration.languageInvalid', {
          vars: { languages: SUPPORTED_LANGUAGES.join(', ') },
        })
      );
    }

    updateGuildSettings(message.guild.id, { language: chosen });
    await message.reply(
      buildNotice({
        title: `${ICONS.globe} ${t(lang, 'administration.languageTitle')}`,
        message: t(lang, 'administration.languageDone', { language: chosen }),
        color: COLORS.success,
      })
    );
  },
};
