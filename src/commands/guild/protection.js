'use strict';

const { PermissionsBitField, ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  getProtection,
  updateProtection,
  listSecurityEvents,
} = require('../../database/protection');
const { t } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { getEmoji, attachBrandMedia } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');

function status(value) {
  return value ? '✅ on' : '⬜ off';
}

function arText(lang, ar, en) { return lang === 'ar' ? ar : en; }

module.exports = {
  name: 'protection',
  category: 'protection',
  description: 'Server protection dashboard and configuration',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const settings = getProtection(message.guild.id);
    const module = (args[0] || '').toLowerCase();
    const value = (args[1] || '').toLowerCase();

    if (module === 'antispam' || module === 'antiraid' || module === 'antibot') {
      if (!['on', 'off'].includes(value)) {
        return message.reply(buildErrorNotice(lang, 'protection.toggleUsage'));
      }
      updateProtection(message.guild.id, { [module]: value === 'on' ? 1 : 0 });
      return message.reply(
        buildNotice({
          title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`,
          message: t(lang, 'protection.toggled', { module, state: value }),
          color: COLORS.success,
        })
      );
    }

    if (module === 'threshold') {
      const threshold = Number(args[1]);
      if (!Number.isInteger(threshold) || threshold < 2 || threshold > 50) {
        return message.reply(buildErrorNotice(lang, 'protection.thresholdInvalid'));
      }
      updateProtection(message.guild.id, { raid_threshold: threshold });
      return message.reply(
        buildNotice({
          title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`,
          message: t(lang, 'protection.thresholdSet', { threshold }),
          color: COLORS.success,
        })
      );
    }

    if (module === 'verification') {
      if (!['on', 'off'].includes(value)) {
        return message.reply(buildErrorNotice(lang, 'protection.toggleUsage'));
      }
      updateProtection(message.guild.id, { verification: value === 'on' ? 1 : 0 });
      return message.reply(
        buildNotice({
          title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`,
          message: t(lang, 'protection.toggled', { module: 'verification', state: value }),
          color: COLORS.success,
        })
      );
    }

    if (module === 'verify') {
      const channel = message.mentions.channels.first();
      const role = message.mentions.roles.first();
      if (!channel || !role) return message.reply(buildErrorNotice(lang, 'protection.verifyUsage'));

      updateProtection(message.guild.id, {
        verification: 1,
        verify_channel: channel.id,
        verify_role: role.id,
      });

      const panel = baseContainer(COLORS.neon)
        .addTextDisplayComponents(
          textDisplay(`## ${getEmoji('security')} ${t(lang, 'protection.verifyPanelTitle')}`)
        )
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(textDisplay(t(lang, 'protection.verifyPanelText')))
        .addActionRowComponents(
          buttonRow([
            button({
              id: 'verify:main',
              label: t(lang, 'protection.verifyButton'),
              style: ButtonStyle.Success,
            }),
          ])
        );

      await channel.send(v2Payload(panel));
      return message.reply(
        buildNotice({
          title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`,
          message: t(lang, 'protection.verifySetup', { channel: `<#${channel.id}>`, role: role.name }),
          color: COLORS.success,
        })
      );
    }

    if (module === 'honeypot') {
      const channel = message.mentions.channels.first();
      if (value === 'off') {
        updateProtection(message.guild.id, { honeypot_channel_id: null });
        return message.reply(buildNotice({ title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`, message: t(lang, 'protection.toggled', { module: 'honeypot', state: 'off' }), color: COLORS.success }));
      }
      if (!channel) {
        return message.reply(buildNotice({ title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`, message: arText(lang, 'منشن قناة الفخ: `!protection honeypot #قناة` — من ينشر رابط فيها يُعاقب', 'Mention the trap channel: `!protection honeypot #channel` — posting links there gets punished'), color: COLORS.warning }));
      }
      updateProtection(message.guild.id, { honeypot_channel_id: channel.id });
      return message.reply(buildNotice({ title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`, message: `<#${channel.id}> ✅`, color: COLORS.success }));
    }

    if (module === 'admingrant') {
      if (!['on', 'off'].includes(value)) return message.reply(buildErrorNotice(lang, 'protection.toggleUsage'));
      updateProtection(message.guild.id, { admingrant_enabled: value === 'on' ? 1 : 0 });
      return message.reply(buildNotice({ title: `${getEmoji('protection')} ${t(lang, 'protection.title')}`, message: t(lang, 'protection.toggled', { module: 'admingrant', state: value }), color: COLORS.success }));
    }

    // Dashboard
    const events = listSecurityEvents(message.guild.id, 5);
    const eventLines = events.length
      ? events
          .map(
            (event) =>
              `• ${event.kind} · ${event.detail ?? '-'} · <t:${Math.floor(
                new Date(event.created_at.replace(' ', 'T') + 'Z').getTime() / 1000
              )}:R>`
          )
          .join('\n')
      : t(lang, 'protection.noEvents');

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'protection.title'),
      subtitle: message.guild.name,
      badge: 'SECURITY',
      rows: [
        { label: 'Anti-spam', value: status(settings.antispam) },
        {
          label: 'Anti-raid',
          value: `${status(settings.antiraid)} · ${t(lang, 'protection.threshold', { threshold: settings.raid_threshold })}`,
        },
        { label: 'Anti-bot', value: status(settings.antibot) },
        { label: 'Honeypot', value: settings.honeypot_channel_id ? `<#${settings.honeypot_channel_id}>` : status(0) },
        { label: 'Admin-grant', value: status(settings.admingrant_enabled) },
        {
          label: 'Verification',
          value: `${status(settings.verification)}${settings.verify_role ? ` · ${settings.verify_role}` : ''}`,
        },
      ],
      text: `**${t(lang, 'protection.recentEvents')}**\n${eventLines}`,
      footer: t(lang, 'protection.usage'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-protection.png'));

    const container = baseContainer(COLORS.neon)
          .addTextDisplayComponents(textDisplay(`## ${getEmoji('protection')} ${t(lang, 'protection.title')}`))
          .addSeparatorComponents(separator())
          .addTextDisplayComponents(
            textDisplay(
              [
                `**Anti-spam** · ${status(settings.antispam)}`,
                `**Anti-raid** · ${status(settings.antiraid)} · ${t(lang, 'protection.threshold', {
                  threshold: settings.raid_threshold,
                })}`,
                `**Anti-bot** · ${status(settings.antibot)}`,
                `**Verification** · ${status(settings.verification)}${
                  settings.verify_role ? ` · <@&${settings.verify_role}>` : ''
                }`,
              ].join('\n')
            )
          )
          .addSeparatorComponents(separator())
          .addTextDisplayComponents(textDisplay(`### ${t(lang, 'protection.recentEvents')}\n${eventLines}`))
          .addSeparatorComponents(separator({ large: true }))
          .addTextDisplayComponents(textDisplay(t(lang, 'protection.usage')));

    const files = attachBrandMedia(container, 'banner', 'protection');
    await message.reply(v2Payload(container, { files }));
  },
};
