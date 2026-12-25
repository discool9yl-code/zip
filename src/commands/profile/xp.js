'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'xp',
  aliases: ['نقاط', 'ليفل'],
  category: 'profile',
  description: 'Show or toggle XP and levels for this server (admin)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (!message.guild) {
      return message.reply(buildNotice({
        title: `${ICONS.sparkle} XP`,
        message: voice(lang, 'missing', 'XP can only be toggled inside a server.'),
        color: COLORS.warning,
      }));
    }

    const arg = (args[0] || '').toLowerCase();
    const turnOn = ['on', 'enable', 'تشغيل', 'فعل', 'تفعيل'].includes(arg);
    const turnOff = ['off', 'disable', 'ايقاف', 'إيقاف', 'طفي', 'اطفي'].includes(arg);

    if (!turnOn && !turnOff) {
      const on = Boolean(getGuildSettings(message.guild.id).xp_enabled);
      return message.reply(buildNotice({
        title: `${ICONS.sparkle} XP`,
        message: [
          on ? ar('النقاط والليفلات **شغالة** بهالسيرفر ✅', 'XP and levels are **on** here ✅')
             : ar('النقاط والليفلات **مطفية** بهالسيرفر 💤', 'XP and levels are **off** here 💤'),
          '',
          ar('للإدارة: `!xp on` للتشغيل · `!xp off` للإيقاف — ما تشتغل إلا إذا فعّلتوها أنتم.', 'Admins: `!xp on` to enable · `!xp off` to disable — it only runs when you enable it.'),
        ].join('\n'),
        color: COLORS.neon,
      }));
    }

    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
    updateGuildSettings(message.guild.id, { xp_enabled: turnOn ? 1 : 0 });

    return message.reply(buildNotice({
      title: `${ICONS.sparkle} XP`,
      message: voice(lang, turnOn ? 'xpOn' : 'xpOff', turnOn ? 'XP enabled for this server.' : 'XP disabled for this server.'),
      color: turnOn ? COLORS.success : COLORS.warning,
    }));
  },
};
