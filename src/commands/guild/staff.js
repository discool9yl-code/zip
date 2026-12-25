'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const staffDb = require('../../database/staff');
const { buildNotice } = require('../../ui/notice');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'staff',
  aliases: ['طاقم'],
  category: 'guild',
  description: 'Staff team: applications, points, promotions and leave',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    if (!message.guild) return;
    const action = (args[0] || '').toLowerCase();
    const title = `${ICONS.shield} ${ar('الطاقم', 'Staff')}`;
    const config = staffDb.getStaffConfig(message.guild.id);
    const logAction = async (userId, act, details = '') => {
      try { staffDb.logStaffAction(message.guild.id, userId, act, details); } catch {}
      if (config.review_channel_id) {
        const ch = message.guild.channels.cache.get(config.review_channel_id);
        await ch?.send(buildNotice({ title: `${ICONS.shield} ${ar('سجل الطاقم', 'Staff log')}`, message: `<@${userId}> · ${act}${details ? `\n${details}` : ''}`, color: COLORS.neon })).catch(() => {});
      }
    };

    if (action === 'apply' || action === 'تقديم' || action === 'قدم') {
      if (!config.review_channel_id) {
        return message.reply(buildNotice({ title, message: ar('التقديمات مو مفعلة بعد — الإدارة تسوي `!staff setup #روم-المراجعة` أول', 'Applications are not enabled yet — an admin runs `!staff setup #review` first'), color: COLORS.warning }));
      }
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## 🛡 ${ar('التقديم على الطاقم', 'Staff application')}`))
        .addTextDisplayComponents(textDisplay(ar('جاهز تقدم؟ عبّ النموذج وبيوصل للإدارة مباشرة.', 'Ready to apply? Fill the short form and it goes straight to the team.')))
        .addActionRowComponents(buttonRow([button({ id: 'form:open:staff-apply', label: ar('فتح نموذج التقديم', 'Open application'), style: 1 })]));
      return message.reply(v2Payload(container));
    }

    if (!action || action === 'list' || action === 'قائمة') {
      const members = staffDb.listStaff(message.guild.id);
      const lines = members.length
        ? members.map((m, i) => `${i + 1}. <@${m.user_id}> · **${m.role_name}** · ⭐ ${m.points}${m.status === 'leave' ? ` · 🌙 ${ar('إجازة', 'On leave')}` : ''}`).join('\n')
        : ar('ما فيه طاقم مسجل بعد. الإدارة تقدر تضيف بـ `!staff add @عضو`', 'No staff yet. Admins can add with `!staff add @member`');
      return message.reply(buildNotice({
        title,
        message: `${lines}\n\n-# ${ar('التقديم', 'Apply')}: \`!staff apply\``,
        color: COLORS.neon,
      }));
    }

    if (action === 'top' || action === 'نقاط') {
      const members = staffDb.listStaff(message.guild.id).slice(0, 10);
      const lines = members.length
        ? members.map((m, i) => `${i + 1}. <@${m.user_id}> · ⭐ **${m.points}**`).join('\n')
        : voice(lang, 'missing', 'No staff points yet.');
      return message.reply(buildNotice({ title: `${ICONS.crown} ${ar('أفضل الطاقم', 'Top staff')}`, message: lines, color: COLORS.neon }));
    }

    if (action === 'log' || action === 'سجل') {
      const rows = staffDb.listStaffLog(message.guild.id, 10);
      const lines = rows.length
        ? rows.map((r) => `-# ${r.created_at} · ${r.user_id ? `<@${r.user_id}>` : '-'} · **${r.action}**${r.details ? ` · ${r.details}` : ''}`).join('\n')
        : voice(lang, 'missing', 'No staff activity logged yet.');
      return message.reply(buildNotice({ title, message: lines, color: COLORS.neon }));
    }

    if (action === 'leave' || action === 'إجازة' || action === 'اجازة') {
      const member = staffDb.getStaffMember(message.guild.id, message.author.id);
      if (!member) return message.reply(buildNotice({ title, message: voice(lang, 'notAllowed', 'You are not on the staff list.'), color: COLORS.warning }));
      const reason = args.slice(1).join(' ').trim();
      staffDb.setStaffStatus(message.guild.id, message.author.id, 'leave');
      await logAction(message.author.id, lang === 'ar' ? 'إجازة' : 'leave', reason);
      if (config.review_channel_id) {
        const ch = message.guild.channels.cache.get(config.review_channel_id);
        await ch?.send(buildNotice({ title: `${ICONS.shield} ${ar('إجازة', 'Leave')}`, message: `<@${message.author.id}>${reason ? `\n${reason}` : ''}`, color: COLORS.warning })).catch(() => {});
      }
      return message.reply(buildNotice({ title, message: voice(lang, 'success', 'Leave noted. Rest well!'), color: COLORS.success }));
    }

    if (action === 'back' || action === 'رجوع' || action === 'عودة') {
      const member = staffDb.getStaffMember(message.guild.id, message.author.id);
      if (!member) return message.reply(buildNotice({ title, message: voice(lang, 'notAllowed', 'You are not on the staff list.'), color: COLORS.warning }));
      staffDb.setStaffStatus(message.guild.id, message.author.id, 'active');
      await logAction(message.author.id, lang === 'ar' ? 'عودة من إجازة' : 'back from leave');
      return message.reply(buildNotice({ title, message: voice(lang, 'success', 'Welcome back!'), color: COLORS.success }));
    }

    // Everything below is admin work.
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
    const target = message.mentions.users.first();

    if (action === 'setup' || action === 'ضبط') {
      const channel = message.mentions.channels.first();
      const role = message.mentions.roles.first();
      if (!channel && !role) {
        return message.reply(buildNotice({ title, message: ar('الاستخدام: `!staff setup #روم-المراجعة @رتبة-الطاقم`', 'Usage: `!staff setup #review @staff-role`'), color: COLORS.warning }));
      }
      const fields = {};
      if (channel) fields.review_channel_id = channel.id;
      if (role) fields.staff_role_id = role.id;
      staffDb.updateStaffConfig(message.guild.id, fields);
      return message.reply(buildNotice({
        title,
        message: `${voice(lang, 'success', 'Staff system saved.')}\n${channel ? `${ar('المراجعة', 'Review')}: <#${channel.id}>` : ''}${role ? `\n${ar('رتبة الطاقم', 'Staff role')}: <@&${role.id}>` : ''}`,
        color: COLORS.success,
      }));
    }

    if (!target) {
      return message.reply(buildNotice({ title, message: voice(lang, 'targetMissing', 'Mention a member.'), color: COLORS.warning }));
    }

    if (action === 'add' || action === 'اضافة' || action === 'إضافة') {
      const roleName = args.slice(2).join(' ').trim().slice(0, 40) || ar('عضو طاقم', 'Staff');
      staffDb.addStaffMember(message.guild.id, target.id, roleName.replace(/<@[^>]+>/g, '').trim() || roleName);
      await logAction(target.id, lang === 'ar' ? 'إضافة للطاقم' : 'added to staff', roleName);
      return message.reply(buildNotice({ title, message: `${voice(lang, 'success', 'Added.')}\n<@${target.id}> · **${roleName}**`, color: COLORS.success }));
    }

    if (action === 'remove' || action === 'حذف' || action === 'ازالة' || action === 'إزالة') {
      const removed = staffDb.removeStaffMember(message.guild.id, target.id);
      if (removed) await logAction(target.id, lang === 'ar' ? 'إزالة من الطاقم' : 'removed from staff');
      return message.reply(buildNotice({ title, message: removed ? `<@${target.id}> ${ar('انحذف من قائمة الطاقم', 'removed from the staff list')}` : voice(lang, 'missing', 'Not on the staff list.'), color: removed ? COLORS.success : COLORS.warning }));
    }

    if (action === 'promote' || action === 'ترقية') {
      const roleName = args.slice(2).join(' ').trim().slice(0, 40);
      if (!roleName) return message.reply(buildNotice({ title, message: ar('اكتب الرتبة الجديدة: `!staff promote @عضو مشرف`', 'Give the new rank: `!staff promote @member moderator`'), color: COLORS.warning }));
      const done = staffDb.setStaffRoleName(message.guild.id, target.id, roleName.replace(/<@[^>]+>/g, '').trim() || roleName);
      if (done) await logAction(target.id, lang === 'ar' ? 'ترقية' : 'promotion', roleName);
      return message.reply(buildNotice({ title, message: done ? `<@${target.id}> · **${roleName}** 🎉` : voice(lang, 'missing', 'Not on the staff list.'), color: done ? COLORS.success : COLORS.warning }));
    }

    if (action === 'points' || action === 'نقاط-اضافة') {
      const value = Math.trunc(Number(args[2]));
      if (!Number.isInteger(value) || value === 0) {
        return message.reply(buildNotice({ title, message: ar('اكتب عدد النقاط: `!staff points @عضو 10`', 'Give points: `!staff points @member 10`'), color: COLORS.warning }));
      }
      const member = staffDb.addStaffPoints(message.guild.id, target.id, value);
      await logAction(target.id, lang === 'ar' ? 'نقاط' : 'points', `${value > 0 ? '+' : ''}${value}`);
      return message.reply(buildNotice({ title, message: `<@${target.id}> · ⭐ **${member.points}**`, color: COLORS.success }));
    }

    return message.reply(buildNotice({
      title,
      message: ar('`!staff setup #روم @رتبة` · `!staff apply` · `!staff list` · `!staff add @عضو` · `!staff promote @عضو رتبة` · `!staff points @عضو 10` · `!staff leave` · `!staff back`', '`!staff setup #chan @role` · `!staff apply` · `!staff list` · `!staff add @member` · `!staff promote @member rank` · `!staff points @member 10` · `!staff leave` · `!staff back`'),
      color: COLORS.neon,
    }));
  },
};
