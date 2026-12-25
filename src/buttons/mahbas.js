'use strict';

const { resolveLang } = require('../utils/lang');
const mahbas = require('../systems/mahbas');
const { buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'mahbas',

  async execute(interaction) {
    const [, action, id, team] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';
    let cmd;
    try { cmd = require('../commands/games/mahbas'); } catch { return; }
    const session = cmd.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '🔴🔵', message: voice(lang, 'expired', 'This mahbas game ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }

    if (action === 'join' && session.phase === 'lobby') {
      mahbas.joinTeam(session.state, interaction.user.id, team);
      await interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
      return;
    }

    if (action === 'start' && session.phase === 'lobby') {
      if (interaction.user.id !== session.starterId) {
        await interaction.reply(buildNotice({ title: '🔴🔵', message: voice(lang, 'notAllowed', 'Only the host starts.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      if (session.state.teams.a.size < 1 || session.state.teams.b.size < 1) {
        await interaction.reply(buildNotice({ title: '🔴🔵', message: ar ? 'تحتاج لاعباً على الأقل بكل فريق' : 'Each team needs at least one player.', color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      await interaction.deferUpdate().catch(() => {});
      cmd.startRound(session);
    }
  },
};
