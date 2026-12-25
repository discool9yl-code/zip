'use strict';

const { resolveLang } = require('../utils/lang');
const { buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'chairs',

  async execute(interaction) {
    const [, action, id, seatRaw] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';
    let cmd;
    try { cmd = require('../commands/games/chairs'); } catch { return; }
    const session = cmd.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '🪑', message: voice(lang, 'expired', 'This chairs game ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    const deny = (m) => interaction.reply(buildNotice({ title: '🪑', message: m, color: COLORS.warning, ephemeral: true })).catch(() => {});

    if (action === 'join' && session.phase === 'lobby') {
      if (session.players.has(interaction.user.id)) session.players.delete(interaction.user.id);
      else session.players.add(interaction.user.id);
      session.aliveCount = session.players.size;
      await interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
      return;
    }

    if ((action === 'start' || action === 'again') && (session.phase === 'lobby' || session.phase === 'over')) {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host starts.'));
      if (action === 'again') {
        session.eliminated.clear();
        session.winnerId = null;
      }
      if (session.players.size < cmd.MIN_PLAYERS) return deny(ar ? `تحتاج ${cmd.MIN_PLAYERS} لاعبين على الأقل` : `You need at least ${cmd.MIN_PLAYERS} players.`);
      session.aliveCount = session.players.size;
      await interaction.deferUpdate().catch(() => {});
      cmd.startMusic(session);
      return;
    }

    if (action === 'seat' && session.phase === 'seats') {
      const seat = Number(seatRaw);
      if (!session.players.has(interaction.user.id) || session.eliminated.has(interaction.user.id)) {
        return deny(ar ? 'أنت برا اللعبة 💀' : 'You are out 💀');
      }
      if ([...session.seatedBy.values()].includes(interaction.user.id)) {
        return deny(ar ? 'أنت جالس أصلاً 😂' : 'You already sat 😂');
      }
      if (session.seated.has(seat)) return deny(ar ? 'الكرسي هذا مأخوذ!' : 'Seat taken!');
      session.seated.add(seat);
      session.seatedBy.set(seat, interaction.user.id);
      const seatsTotal = session.aliveCount - 1;
      if (session.seated.size >= seatsTotal) {
        clearTimeout(session.timer);
        cmd.settleRound(session);
        await interaction.deferUpdate().catch(() => {});
        return;
      }
      await interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
    }
  },
};
