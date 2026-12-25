'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'dashboard',
  aliases: ['لوحة', 'داشبورد'],
  category: 'utility',
  description: 'Get the link to the LOAYX stats dashboard (admin)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const url = process.env.DASHBOARD_URL || `http://localhost:${process.env.DASHBOARD_PORT || 8090}`;
    return message.reply(buildNotice({
      title: `${ICONS.sparkle} ${ar('لوحة المعلومات', 'Dashboard')}`,
      message: [
        ar('رابط اللوحة:', 'Dashboard link:'),
        url,
        '',
        ar('تشغيلها على الجهاز: `node scripts/dashboard.js` (قراءة فقط، ما تغيّر شيء بالقاعدة)', 'Run it on the host: `node scripts/dashboard.js` (read-only)'),
      ].join('\n'),
      color: COLORS.neon,
    }));
  },
};
