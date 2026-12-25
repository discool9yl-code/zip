'use strict';

const { PermissionsBitField, ChannelType } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  getTicketConfig,
  updateTicketConfig,
  addCategory,
  removeCategory,
  listCategories,
} = require('../../database/tickets');
const { buildNotice } = require('../../ui/notice');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { attachBrandMedia, getEmoji, getEmojiObject } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'ticket',
  aliases: ['تذكرة', 'تذاكر'],
  category: 'guild',
  description: 'Configure the ticket system',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    let action = (args[0] || '').toLowerCase();
    // Bare !ticket is the public opener; admin subcommands stay available.
    if (!action) action = 'panel';
    if (action === 'points' || action === 'نقاطي') {
      const { getTicketPoints, listTicketPoints } = require('../../database/tickets');
      const mine = getTicketPoints(message.guild.id, message.author.id);
      const top = listTicketPoints(message.guild.id, 5);
      const lines = top.length ? top.map((r, i) => `${i + 1}. <@${r.user_id}> · 🎫 **${r.points}**`).join('\n') : '-';
      return message.reply(buildNotice({
        title: `${ICONS.settings} ${lang === 'ar' ? 'نقاط التذاكر' : 'Ticket points'}`,
        message: `${lang === 'ar' ? 'نقاطك' : 'Your points'}: 🎫 **${mine}**\n\n${lines}`,
        color: COLORS.neon,
      }));
    }

    if (action === 'addpoints') {
      if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
      const { addTicketPoints } = require('../../database/tickets');
      const target = message.mentions.users.first();
      const value = Math.trunc(Number(args[2]));
      if (!target || !Number.isInteger(value) || value === 0) {
        return message.reply(buildNotice({ title: ICONS.settings, message: lang === 'ar' ? 'الاستخدام: `!ticket addpoints @عضو 10`' : 'Usage: `!ticket addpoints @member 10`', color: COLORS.warning }));
      }
      const total = addTicketPoints(message.guild.id, target.id, value);
      return message.reply(buildNotice({ title: ICONS.settings, message: `<@${target.id}> · 🎫 **${total}**`, color: COLORS.success }));
    }

    if (action === 'resetpoints') {
      if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
      const { resetTicketPoints } = require('../../database/tickets');
      const target = message.mentions.users.first();
      if (!target) return message.reply(buildNotice({ title: ICONS.settings, message: lang === 'ar' ? 'منشن العضو' : 'Mention a member', color: COLORS.warning }));
      resetTicketPoints(message.guild.id, target.id);
      return message.reply(buildNotice({ title: ICONS.settings, message: `<@${target.id}> · 🎫 **0**`, color: COLORS.success }));
    }

    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
    const config = getTicketConfig(message.guild.id);

    if (action === 'panel') {
      const channel = message.mentions.channels.first();
      if (!channel) {
        const { buttonRow, button } = require('../../ui/components');
        const container = baseContainer(COLORS.neon)
          .addTextDisplayComponents(textDisplay(`## ${getEmoji('ticket')} ${t(lang, 'server.ticketPanelTitle')}`))
          .addTextDisplayComponents(textDisplay(t(lang, 'server.channelMissing')))
          .addActionRowComponents(
            buttonRow([button({ id: 'form:open:ticket-channel', label: lang === 'ar' ? 'اختيار الروم' : 'Pick channel', style: 1 })])
          );
        return message.reply(v2Payload(container));
      }

      updateTicketConfig(message.guild.id, { panel_channel: channel.id });
      let categories = listCategories(message.guild.id);
      if (!categories.length) {
        // A fresh panel gets working sections instead of a dead end.
        for (const name of ['عام · General', 'دعم · Support', 'بلاغ · Report', 'أخرى · Other']) {
          addCategory(message.guild.id, name, '🎫');
        }
        categories = listCategories(message.guild.id);
      }

      const arLine = (a, b) => (lang === 'ar' ? a : b);
      const categoryLines = categories
        .map((entry, index) => `${getEmoji(['sysadmin', 'preferences', 'serveradmin', 'toolbox'][index % 4])} **${entry.name}**`)
        .join('\n');
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${getEmoji('ticket')} ${t(lang, 'server.ticketPanelTitle')}`))
        .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(
          textDisplay(
            [
              t(lang, 'server.ticketPanelText'),
              '',
              arLine('**كيف تفتح تذكرتك؟**', '**How to open your ticket?**'),
              arLine('**1.** اختر القسم اللي يناسب مشكلتك من الأزرار تحت.', '**1.** Pick the section that fits your issue below.'),
              arLine('**2.** تنفتح لك غرفة خاصة أنت وفريق الدعم بس.', '**2.** A private room opens for you and the support team only.'),
              arLine('**3.** اكتب مشكلتك بهدوء، وبيرد عليك أحد الفريق قريب.', '**3.** Describe your issue calmly — staff will reply soon.'),
              config.support_role ? `\n${arLine('الدعم', 'Support')} · <@&${config.support_role}>` : '',
            ].filter(Boolean).join('\n')
          )
        )
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(
          textDisplay(
            categories.length
              ? `**${t(lang, 'server.ticketCategories')}**\n${categoryLines}`
              : t(lang, 'server.ticketNoCategories')
          )
        );

      const { buttonRow, button } = require('../../ui/components');
      const { ButtonStyle } = require('discord.js');
      // The four uploaded section emojis, resolved through the central catalog.
      const SECTION_EMOJI = ['sysadmin', 'preferences', 'serveradmin', 'toolbox'];
      const buttons = categories.slice(0, 5).map((entry, index) =>
        button({
          id: `ticket:open:${entry.id}`,
          label: entry.name,
          emoji: getEmojiObject(SECTION_EMOJI[index % SECTION_EMOJI.length]) || entry.emoji || undefined,
          style: ButtonStyle.Primary,
        })
      );
      if (buttons.length) container.addActionRowComponents(buttonRow(buttons));
      container.addTextDisplayComponents(
        textDisplay([getEmoji('sysadmin'), getEmoji('preferences'), getEmoji('serveradmin'), getEmoji('toolbox')].join(' · '))
      );

      const files = attachBrandMedia(container, 'banner', 'tickets');
      await channel.send(v2Payload(container, { files }));
      return message.reply(
        buildNotice({
          title: `${ICONS.settings} ${t(lang, 'server.ticketTitle')}`,
          message: t(lang, 'server.ticketPanelSent', { channel: `<#${channel.id}>` }),
          color: COLORS.success,
        })
      );
    }

    if (action === 'category') {
      const sub = (args[1] || '').toLowerCase();
      const name = args.slice(2).join(' ').trim();
      if (!['add', 'remove'].includes(sub) || !name) {
        return message.reply(
          buildNotice({ title: ICONS.settings, message: t(lang, 'server.ticketCategoryUsage'), color: COLORS.warning })
        );
      }
      if (sub === 'add') addCategory(message.guild.id, name, '🎫');
      else removeCategory(message.guild.id, name);
    }

    if (action === 'log') {
      const channel = message.mentions.channels.first();
      if (!channel) return message.reply(buildNotice({ title: ICONS.settings, message: t(lang, 'server.channelMissing'), color: COLORS.warning }));
      updateTicketConfig(message.guild.id, { log_channel: channel.id });
    }

    if (action === 'role') {
      const role = message.mentions.roles.first();
      if (!role) return message.reply(buildNotice({ title: ICONS.settings, message: t(lang, 'server.roleMissing'), color: COLORS.warning }));
      updateTicketConfig(message.guild.id, { support_role: role.id });
    }

    const latest = getTicketConfig(message.guild.id);
    const categories = listCategories(message.guild.id);

    await message.reply(
      buildNotice({
        title: `${ICONS.settings} ${t(lang, 'server.ticketTitle')}`,
        message: [
          `**${t(lang, 'server.channel')}** · ${latest.panel_channel ? `<#${latest.panel_channel}>` : '-'}`,
          `**${t(lang, 'server.logChannel')}** · ${latest.log_channel ? `<#${latest.log_channel}>` : '-'}`,
          `**${t(lang, 'server.supportRole')}** · ${latest.support_role ? `<@&${latest.support_role}>` : '-'}`,
          `**${t(lang, 'server.ticketCategories')}** · ${categories.length ? categories.map((entry) => entry.name).join(', ') : '-'}`,
          '',
          t(lang, 'server.ticketUsage'),
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
