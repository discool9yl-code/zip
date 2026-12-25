'use strict';

const { PermissionsBitField, ButtonStyle } = require('discord.js');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../../ui/components');
const { getEmoji } = require('../../brand');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  addAutoReply,
  removeAutoReply,
  listAutoReplies,
} = require('../../database/autoreplies');
const { t } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'autoreply',
  aliases: ['ar'],
  category: 'guild',
  description: 'Manage automatic replies (add / remove / list)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const action = (args[0] || '').toLowerCase();

    if (action === 'add') {
      const rest = args.slice(1).join(' ');
      const [trigger, ...responseParts] = rest.split('|');
      const response = responseParts.join('|').trim();

      if (!trigger?.trim() || !response) {
        const container = baseContainer(COLORS.neon)
          .addTextDisplayComponents(textDisplay(`## ${getEmoji('book')} ${t(lang, 'autoreply.title')}`))
          .addTextDisplayComponents(textDisplay(t(lang, 'autoreply.usageAdd')))
          .addActionRowComponents(
            buttonRow([button({ id: 'form:open:autoreply-add', label: lang === 'ar' ? 'فتح النموذج' : 'Open form', style: ButtonStyle.Primary })])
          );
        return message.reply(v2Payload(container));
      }

      addAutoReply(message.guild.id, trigger.trim(), response);
      return message.reply(
        buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'autoreply.title')}`,
          message: t(lang, 'autoreply.added', { trigger: trigger.trim() }),
          color: COLORS.success,
        })
      );
    }

    if (action === 'remove') {
      const trigger = args.slice(1).join(' ').trim();
      if (!trigger) return message.reply(buildErrorNotice(lang, 'autoreply.usageRemove'));

      const removed = removeAutoReply(message.guild.id, trigger);
      if (!removed) return message.reply(buildErrorNotice(lang, 'autoreply.notFound'));

      return message.reply(
        buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'autoreply.title')}`,
          message: t(lang, 'autoreply.removed', { trigger }),
          color: COLORS.success,
        })
      );
    }

    if (action === 'settings' || action === 'اعدادات' || action === 'إعدادات') {
      const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
      const current = getGuildSettings(message.guild.id);
      const key = (args[1] || '').toLowerCase();
      const value = (args[2] || '').toLowerCase();
      const flag = value === 'on' || value === 'تشغيل' ? 1 : value === 'off' || value === 'ايقاف' || value === 'إيقاف' ? 0 : null;
      if ((key === 'mention' || key === 'delete') && flag !== null) {
        updateGuildSettings(message.guild.id, { [key === 'mention' ? 'autoreply_mention' : 'autoreply_delete']: flag });
        return message.reply(buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'autoreply.title')}`,
          message: `${key}: ${flag ? '✅' : '❌'}`,
          color: COLORS.success,
        }));
      }
      return message.reply(buildNotice({
        title: `${ICONS.sparkle} ${t(lang, 'autoreply.title')}`,
        message: [
          `${lang === 'ar' ? 'منشن المؤلف' : 'Mention author'}: ${current.autoreply_mention === 0 ? '❌' : '✅'} — \`!autoreply settings mention on|off\``,
          `${lang === 'ar' ? 'حذف رسالة الإطلاق' : 'Delete trigger'}: ${current.autoreply_delete ? '✅' : '❌'} — \`!autoreply settings delete on|off\``,
        ].join('\n'),
        color: COLORS.neon,
      }));
    }

    if (action === 'list') {
      const replies = listAutoReplies(message.guild.id);
      const body = replies.length
        ? replies.map((reply) => `**${reply.trigger}** → ${reply.response}`).join('\n')
        : t(lang, 'autoreply.empty');

      return message.reply(
        buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'autoreply.title')}`,
          message: body,
        })
      );
    }

    return message.reply(buildErrorNotice(lang, 'autoreply.usage'));
  },
};
