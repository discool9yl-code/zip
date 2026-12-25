'use strict';

const { resolveLang } = require('../utils/lang');
const { buildNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'hide',

  async execute(interaction) {
    const [, action, id, doorRaw] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';
    let cmd;
    try { cmd = require('../commands/games/hide'); } catch { return; }
    const session = cmd.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '🚪', message: voice(lang, 'expired', 'This round ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }

    if (action === 'again' && session.phase === 'over') {
      if (interaction.user.id !== session.starterId) {
        await interaction.reply(buildNotice({ title: '🚪', message: voice(lang, 'notAllowed', 'Only the host starts a new round.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      cmd.newRound(session);
      await interaction.update({ components: [cmd.buildCard(session, lang)] }).catch(() => {});
      return;
    }

    if (action !== 'door' || session.phase !== 'playing') return;
    if (session.guessed.has(interaction.user.id)) {
      await interaction.reply(buildNotice({ title: '🚪', message: ar ? 'خمّنت أصلاً 😂' : 'You already guessed 😂', color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    session.guessed.add(interaction.user.id);
    const door = Number(doorRaw);

    if (door === session.secret) {
      await interaction.deferUpdate().catch(() => {});
      cmd.finishRound(session, interaction.user.id);
      return;
    }

    await interaction.reply(buildNotice({
      title: '🚪',
      message: ar ? `مو الباب ${door} 💨 جرّب غيره (دور واحد لكل لاعب)` : `Not door ${door} 💨 (one guess per player)`,
      color: COLORS.warning,
      ephemeral: true,
    })).catch(() => {});
  },
};
