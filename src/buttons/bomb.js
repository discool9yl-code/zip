'use strict';

const { resolveLang } = require('../utils/lang');
const { buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'bomb',

  async execute(interaction) {
    const [, action, id] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    let bomb;
    try {
      bomb = require('../commands/games/bomb');
    } catch {
      return;
    }
    const session = bomb.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '💣', message: voice(lang, 'expired', 'This bomb game ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }

    if (action === 'join' && session.phase === 'lobby') {
      if (session.players.has(interaction.user.id)) session.players.delete(interaction.user.id);
      else session.players.add(interaction.user.id);
      await interaction.update(v2Payload(bomb.buildCard(session, lang))).catch(() => {});
      return;
    }

    if ((action === 'start' || action === 'again') && (session.phase === 'lobby' || session.phase === 'over')) {
      if (interaction.user.id !== session.starterId) {
        await interaction.reply(buildNotice({ title: '💣', message: voice(lang, 'notAllowed', 'Only the host can light it.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      if (session.players.size < 2) {
        await interaction.reply(buildNotice({ title: '💣', message: voice(lang, 'error', 'You need at least 2 players.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      const players = [...session.players];
      session.holderId = players[Math.floor(Math.random() * players.length)];
      session.phase = 'running';
      session.loserId = null;
      clearTimeout(session.timer);
      session.timer = setTimeout(() => bomb.explode(session, session.lang), bomb.fuseMs());
      session.timer.unref?.();
      await interaction.update(v2Payload(bomb.buildCard(session, lang))).catch(() => {});
      return;
    }

    if (action === 'pass' && session.phase === 'running') {
      if (interaction.user.id !== session.holderId) {
        await interaction.reply(buildNotice({ title: '💣', message: voice(lang, 'notAllowed', 'The bomb is not with you 😂'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      const others = [...session.players].filter((p) => p !== session.holderId);
      session.holderId = others[Math.floor(Math.random() * others.length)];
      await interaction.update(v2Payload(bomb.buildCard(session, lang))).catch(() => {});
    }
  },
};
