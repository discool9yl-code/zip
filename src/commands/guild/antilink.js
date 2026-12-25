'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
const { t } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'antilink',
  category: 'guild',
  description: 'Block Discord invite links (on / off)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(action)) {
      const current = getGuildSettings(message.guild.id).antilink ? 'on' : 'off';
      return message.reply(
        buildNotice({
          title: `${ICONS.shield} ${t(lang, 'antilink.title')}`,
          message: t(lang, 'antilink.usage', { state: current }),
        })
      );
    }

    updateGuildSettings(message.guild.id, { antilink: action === 'on' ? 1 : 0 });
    return message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'antilink.title')}`,
        message: t(lang, action === 'on' ? 'antilink.enabled' : 'antilink.disabled'),
        color: COLORS.success,
      })
    );
  },
};
