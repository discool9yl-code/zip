'use strict';

const { resolveLang } = require('../utils/lang');
const { buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'outsider',

  async execute(interaction) {
    const [, action, id] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';
    let cmd;
    try { cmd = require('../commands/games/outsider'); } catch { return; }
    const session = cmd.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '🎭', message: voice(lang, 'expired', 'This game ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    const deny = (m) => interaction.reply(buildNotice({ title: '🎭', message: m, color: COLORS.warning, ephemeral: true })).catch(() => {});
    const refresh = () => interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});

    if (action === 'join' && session.phase === 'lobby') {
      if (session.players.has(interaction.user.id)) session.players.delete(interaction.user.id);
      else session.players.add(interaction.user.id);
      await refresh();
      return;
    }

    if ((action === 'start' || action === 'again') && (session.phase === 'lobby' || session.phase === 'over')) {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host starts.'));
      if (session.players.size < cmd.MIN_PLAYERS) return deny(ar ? `تحتاج ${cmd.MIN_PLAYERS} لاعبين على الأقل` : `Need ${cmd.MIN_PLAYERS}+ players.`);
      const players = [...session.players];
      session.pair = cmd.WORD_PAIRS[Math.floor(Math.random() * cmd.WORD_PAIRS.length)];
      session.outsiderId = players[Math.floor(Math.random() * players.length)];
      session.votes.clear();
      session.phase = 'discuss';
      await refresh();
      return;
    }

    if (action === 'word' && (session.phase === 'discuss' || session.phase === 'vote')) {
      if (!session.players.has(interaction.user.id)) return deny(voice(lang, 'notAllowed', 'You are not in this game.'));
      const word = interaction.user.id === session.outsiderId ? session.pair[1] : session.pair[0];
      await interaction.reply(buildNotice({
        title: '🎭',
        message: `${ar ? 'كلمتك' : 'Your word'}: **${word}**\n-# ${ar ? 'لا توريها أحد 🤫' : 'Tell nobody 🤫'}`,
        color: COLORS.neon,
        ephemeral: true,
      })).catch(() => {});
      return;
    }

    if (action === 'tovote' && session.phase === 'discuss') {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host starts voting.'));
      session.phase = 'vote';
      await refresh();
      return;
    }

    if (action === 'vote' && session.phase === 'vote' && interaction.isStringSelectMenu()) {
      if (!session.players.has(interaction.user.id)) return deny(voice(lang, 'notAllowed', 'You are not in this game.'));
      session.votes.set(interaction.user.id, interaction.values[0]);
      await interaction.deferUpdate().catch(() => {});
      return;
    }

    if (action === 'close' && session.phase === 'vote') {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host closes the vote.'));
      await interaction.deferUpdate().catch(() => {});
      cmd.finish(session, lang);
    }
  },
};
