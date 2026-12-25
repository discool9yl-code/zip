'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const staffDb = require('../database/staff');
const { buildNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'staff',

  async execute(interaction) {
    const [, , appIdRaw, decision] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const appId = Number(appIdRaw);
    const app = staffDb.getApplication(appId);

    if (!app || app.guild_id !== interaction.guildId) {
      await interaction.reply(buildNotice({ title: '🛡', message: voice(lang, 'expired', 'This application no longer exists.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    if (!interaction.member?.permissions?.has(PermissionsBitField.Flags.ManageGuild)) {
      await interaction.reply(buildNotice({ title: '🛡', message: voice(lang, 'notAllowed', 'Only admins review applications.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    if (app.status !== 'pending') {
      await interaction.reply(buildNotice({ title: '🛡', message: voice(lang, 'expired', 'Already reviewed.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }

    const accepted = decision === 'accept';
    staffDb.setApplicationStatus(appId, accepted ? 'accepted' : 'declined');
    if (accepted) {
      staffDb.addStaffMember(app.guild_id, app.user_id);
      const config = staffDb.getStaffConfig(app.guild_id);
      if (config.staff_role_id) {
        const member = await interaction.guild.members.fetch(app.user_id).catch(() => null);
        await member?.roles.add(config.staff_role_id).catch(() => {});
      }
    }

    await interaction.update(buildNotice({
      title: '🛡',
      message: `<@${app.user_id}> · ${accepted ? (lang === 'ar' ? 'انقبل بالطاقم 🎉' : 'accepted 🎉') : (lang === 'ar' ? 'انرفض طلبه' : 'declined')}\n-# #${appId}`,
      color: accepted ? COLORS.success : COLORS.danger,
    })).catch(() => {});

    const applicant = await interaction.client.users.fetch(app.user_id).catch(() => null);
    await applicant?.send(buildNotice({
      title: '🛡',
      message: accepted
        ? (lang === 'ar' ? 'مبروك! انقبلت بالطاقم 🎉' : 'You were accepted into the staff team 🎉')
        : (lang === 'ar' ? 'للأسف انرفض تقديمك هالمرة، حاول بعدين 🙏' : 'Your application was declined this time.'),
      color: accepted ? COLORS.success : COLORS.warning,
    })).catch(() => {});
  },
};
