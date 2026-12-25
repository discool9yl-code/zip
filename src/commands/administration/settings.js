'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
const { config } = require('../../config');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

const CHANNEL_KEYS = {
  bank: 'bank_channel_id',
  music: 'music_channel_id',
  voice: 'music_voice_channel_id',
};
const CHANNEL_LABELS = {
  bank: { ar: 'روم البنك', en: 'Bank channel' },
  music: { ar: 'روم الموسيقى الكتابي', en: 'Music text channel' },
  voice: { ar: 'روم الموسيقى الصوتي', en: 'Music voice channel' },
};

function channelName(guild, id) {
  if (!id) return '-';
  return guild.channels.cache.get(id)?.name ?? id;
}

module.exports = {
  name: 'settings',
  category: 'administration',
  description: 'Show or change the LOAYX settings of this server',

  async execute(message, args = []) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    // --- Channel configuration: !settings bank #channel | !settings bank off
    const target = (args[0] || '').toLowerCase();
    if (target === 'bank' || target === 'music' || target === 'voice') {
      const key = CHANNEL_KEYS[target];
      const label = CHANNEL_LABELS[target][lang === 'ar' ? 'ar' : 'en'];
      const value = (args[1] || '').toLowerCase();

      if (value === 'off' || value === 'remove' || value === 'reset') {
        updateGuildSettings(message.guild.id, { [key]: null });
        return message.reply(
          buildNotice({
            title: `${getEmoji('settings')} ${label}`,
            message: lang === 'ar' ? 'تمت إزالة الروم المخصص.' : 'The dedicated channel was removed.',
            color: COLORS.success,
          })
        );
      }

      const mentioned = message.mentions.channels.first();
      if (!mentioned) {
        return message.reply(
          buildErrorNotice(lang, 'errors.generic', {
            vars: {
              prefix: config.prefix,
            },
            icon: getEmoji('warning'),
          })
        );
      }

      updateGuildSettings(message.guild.id, { [key]: mentioned.id });
      if (target === 'voice') {
        const { joinDedicated } = require('../../music/dedicated');
        joinDedicated(message.guild, lang).catch(() => {});
      }
      return message.reply(
        buildNotice({
          title: `${getEmoji('settings')} ${label}`,
          message:
            lang === 'ar'
              ? `تم ضبط الروم على <#${mentioned.id}>.`
              : `The channel is now <#${mentioned.id}>.`,
          color: COLORS.success,
        })
      );
    }

    const settings = getGuildSettings(message.guild.id);

    const welcomeChannel = settings.welcome_channel_id
      ? message.guild.channels.cache.get(settings.welcome_channel_id)
      : null;
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'administration.settingsTitle'),
      subtitle: message.guild.name,
      badge: 'SETTINGS',
      rows: [
        { label: t(lang, 'administration.prefixLabel'), value: settings.prefix || config.prefix },
        { label: t(lang, 'administration.languageLabel'), value: settings.language || config.defaultLanguage },
        {
          label: t(lang, 'administration.welcomeLabel'),
          value: welcomeChannel ? `#${welcomeChannel.name}` : settings.welcome_channel_id ?? '-',
        },
        { label: t(lang, 'administration.antilinkLabel'), value: settings.antilink ? 'ON' : 'OFF' },
        { label: CHANNEL_LABELS.bank[lang === 'ar' ? 'ar' : 'en'], value: channelName(message.guild, settings.bank_channel_id) },
        { label: CHANNEL_LABELS.music[lang === 'ar' ? 'ar' : 'en'], value: channelName(message.guild, settings.music_channel_id) },
        { label: CHANNEL_LABELS.voice[lang === 'ar' ? 'ar' : 'en'], value: channelName(message.guild, settings.music_voice_channel_id) },
      ],
      footer: lang === 'ar' ? `${config.prefix}settings bank #روم · music #روم · voice #روم` : `${config.prefix}settings bank #channel · music #channel · voice #channel`,
    });
    if (image) return message.reply(imagePayload(image, 'loayx-settings.png'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('admin')} ${t(lang, 'administration.settingsTitle')}`,
        media: { type: 'banner', name: 'server' },
        message: [
          `${getEmoji('admin')} **${t(lang, 'administration.prefixLabel')}** · \`${settings.prefix || config.prefix}\``,
          `${getEmoji('globe')} **${t(lang, 'administration.languageLabel')}** · ${settings.language || config.defaultLanguage}`,
          `${getEmoji('gift')} **${t(lang, 'administration.welcomeLabel')}** · ${
            settings.welcome_channel_id ? `<#${settings.welcome_channel_id}>` : '-'
          }`,
          `${getEmoji('shield')} **${t(lang, 'administration.antilinkLabel')}** · ${
            settings.antilink ? `${getEmoji('success')} on` : `${getEmoji('error')} off`
          }`,
          `${getEmoji('bank')} **${CHANNEL_LABELS.bank[lang === 'ar' ? 'ar' : 'en']}** · ${channelName(message.guild, settings.bank_channel_id)}`,
          `${getEmoji('music')} **${CHANNEL_LABELS.music[lang === 'ar' ? 'ar' : 'en']}** · ${channelName(message.guild, settings.music_channel_id)}`,
          `${getEmoji('nowplaying')} **${CHANNEL_LABELS.voice[lang === 'ar' ? 'ar' : 'en']}** · ${channelName(message.guild, settings.music_voice_channel_id)}`,
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
