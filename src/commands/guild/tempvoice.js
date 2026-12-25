'use strict';

const { ChannelType, PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const tempvoiceDb = require('../../database/tempvoice');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'tempvoice',
  aliases: ['روم-مؤقت', 'رومات', 'temproom'],
  category: 'guild',
  description: 'Set up temporary voice rooms (join-to-create) with an owner control panel',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (!message.guild) return;
    const action = (args[0] || '').toLowerCase();
    const title = `${ICONS.sparkle} ${ar('الرومات المؤقتة', 'Temporary voice')}`;

    if (!action || action === 'status' || action === 'حالة') {
      const config = tempvoiceDb.getTempVoiceConfig(message.guild.id);
      const active = tempvoiceDb.listTempChannels(message.guild.id).length;
      return message.reply(buildNotice({
        title,
        message: [
          `${ar('قناة الإنشاء', 'Creator channel')} · ${config.creator_channel_id ? `<#${config.creator_channel_id}>` : ar('غير مضبوطة', 'Not set')}`,
          `${ar('التصنيف', 'Category')} · ${config.category_id ? `<#${config.category_id}>` : '-'}`,
          `${ar('رومات نشطة الآن', 'Active rooms now')} · **${active}**`,
          '',
          ar('للإدارة: `!tempvoice setup` ينشئ كل شيء · `!tempvoice off` يوقف الإنشاء', 'Admins: `!tempvoice setup` creates everything · `!tempvoice off` stops creation'),
        ].join('\n'),
        color: COLORS.neon,
      }));
    }

    if (action === 'come' || action === 'تعال' || action === 'استدعاء') {
      const target = message.mentions.users.first();
      const callerChannelId = message.member?.voice?.channelId;
      const record = callerChannelId ? tempvoiceDb.getTempChannel(callerChannelId) : null;
      if (!record) {
        return message.reply(buildNotice({ title, message: ar('لازم تكون داخل روم مؤقت تملكه أول', 'You must be inside your own temp room first'), color: COLORS.warning }));
      }
      const { canControl } = require('../../systems/tempvoice');
      if (!canControl(record, message.member)) {
        return message.reply(buildNotice({ title, message: voice(lang, 'notAllowed', 'Not your room.'), color: COLORS.warning }));
      }
      if (!target) {
        return message.reply(buildNotice({ title, message: voice(lang, 'targetMissing', 'Mention who to call.'), color: COLORS.warning }));
      }
      const guildMember = await message.guild.members.fetch(target.id).catch(() => null);
      if (!guildMember?.voice?.channelId) {
        return message.reply(buildNotice({ title, message: ar('العضو مو داخل أي روم صوتي', 'That member is not in voice'), color: COLORS.warning }));
      }
      await guildMember.voice.setChannel(callerChannelId).catch(() => {});
      return message.reply(buildNotice({ title, message: `<@${target.id}> 🎧`, color: COLORS.success }));
    }

    if (action === 'panel' || action === 'لوحة') {
      const record = tempvoiceDb.getTempChannel(message.channel.id);
      if (!record) {
        return message.reply(buildNotice({ title, message: ar('هذا مو روم مؤقت', 'This is not a temp room channel'), color: COLORS.warning }));
      }
      const { buildPanel } = require('../../systems/tempvoice');
      const { v2Payload } = require('../../ui/components');
      const sent = await message.channel.send(v2Payload(buildPanel({ channel: message.channel, record, lang }))).catch(() => null);
      if (sent) tempvoiceDb.setPanelMessage(message.channel.id, sent.id);
      return;
    }

    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageChannels, lang))) return;
    const config = tempvoiceDb.getTempVoiceConfig(message.guild.id);

    if (action === 'off' || action === 'ايقاف' || action === 'إيقاف') {
      tempvoiceDb.updateTempVoiceConfig(message.guild.id, { creator_channel_id: null, category_id: null });
      return message.reply(buildNotice({
        title,
        message: voice(lang, 'success', 'Temporary room creation disabled.'),
        color: COLORS.warning,
      }));
    }

    if (action === 'creator' || action === 'create') {
      const channel = message.mentions.channels.first();
      if (!channel) return message.reply(buildNotice({ title, message: ar('منشن قناة صوتية: `!tempvoice creator #روم`', 'Mention a voice channel: `!tempvoice creator #channel`'), color: COLORS.warning }));
      tempvoiceDb.updateTempVoiceConfig(message.guild.id, { creator_channel_id: channel.id, category_id: channel.parentId ?? config.category_id });
      return message.reply(buildNotice({ title, message: `${voice(lang, 'success', 'Saved.')}\n${ar('قناة الإنشاء', 'Creator')}: <#${channel.id}>`, color: COLORS.success }));
    }

    // Default/setup: create the category + creator channel when missing.
    let categoryId = config.category_id;
    if (!categoryId || !message.guild.channels.cache.has(categoryId)) {
      const category = await message.guild.channels.create({
        name: ar('🎧 رومات مؤقتة', '🎧 Temporary voice'),
        type: ChannelType.GuildCategory,
      }).catch(() => null);
      categoryId = category?.id ?? null;
    }

    let creator = config.creator_channel_id ? message.guild.channels.cache.get(config.creator_channel_id) : null;
    if (!creator) {
      creator = await message.guild.channels.create({
        name: ar('➕ أنشئ رومك', '➕ Create your room'),
        type: ChannelType.GuildVoice,
        parent: categoryId || undefined,
      }).catch(() => null);
    }

    if (!creator) {
      return message.reply(buildNotice({ title, message: voice(lang, 'error', 'Could not create channels — check my permissions.'), color: COLORS.danger }));
    }

    tempvoiceDb.updateTempVoiceConfig(message.guild.id, { creator_channel_id: creator.id, category_id: categoryId });
    return message.reply(buildNotice({
      title,
      message: [
        voice(lang, 'success', 'Temporary voice is ready.'),
        `${ar('جرّب: ادخل', 'Try it: join')} <#${creator.id}> ${ar('وبتنشأ لك غرفة خاصة بلوحة تحكم', 'and a private room with a control panel appears')}`,
      ].join('\n'),
      color: COLORS.success,
    }));
  },
};
