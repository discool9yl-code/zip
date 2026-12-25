'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getMusicConfig, updateMusicConfig } = require('../../database/musicConfig');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'musicset',
  aliases: ['اعدادات_الموسيقى'],
  category: 'music',
  description: 'Music settings: dj role, default volume, music channel, panel',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();

    if (action === 'dj') {
      const role = message.mentions.roles.first();
      updateMusicConfig(message.guild.id, { dj_role: role?.id ?? null });
    } else if (action === 'volume') {
      const value = Number(args[1]);
      if (Number.isInteger(value) && value >= 1 && value <= 100) {
        updateMusicConfig(message.guild.id, { default_volume: value });
      }
    } else if (action === 'channel') {
      const channel = message.mentions.channels.first();
      updateMusicConfig(message.guild.id, { music_channel: channel?.id ?? null });
    } else if (action === 'panel') {
      const value = (args[1] || '').toLowerCase();
      if (['on', 'off'].includes(value)) {
        updateMusicConfig(message.guild.id, { panel_enabled: value === 'on' ? 1 : 0 });
      }
    }

    const config = getMusicConfig(message.guild.id);
    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.settingsTitle')}`,
        message: [
          `**DJ ${t(lang, 'music.role')}** · ${config.dj_role ? `<@&${config.dj_role}>` : '-'}`,
          `**${t(lang, 'music.defaultVolume')}** · ${config.default_volume}%`,
          `**${t(lang, 'music.channel')}** · ${config.music_channel ? `<#${config.music_channel}>` : '-'}`,
          `**${t(lang, 'music.panel')}** · ${config.panel_enabled ? 'on' : 'off'}`,
          '',
          t(lang, 'music.settingsUsage'),
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
