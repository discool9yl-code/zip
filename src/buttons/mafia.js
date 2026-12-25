'use strict';

const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const mafia = require('../systems/mafia');
const { buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

const ROLE_TEXT = {
  mafia: { ar: 'أنت **مافيا** 🌙 اقتلهم كلهم بالليل!', en: 'You are **Mafia** 🌙 Eliminate them at night!' },
  doctor: { ar: 'أنت **طبيب** 🩺 أنقذ لاعب كل ليلة (نفسك مسموح).', en: 'You are **Doctor** 🩺 Save someone each night (including yourself).' },
  sheriff: { ar: 'أنت **محقق** 🔍 اكشف لاعب كل ليلة.', en: 'You are **Sheriff** 🔍 Investigate someone each night.' },
  citizen: { ar: 'أنت **مواطن** ☀️ ما عندك قدرة خاصة — صوّت صح وخلّصينا.', en: 'You are a **Citizen** ☀️ No special power — vote smart.' },
};

module.exports = {
  id: 'mafia',

  async execute(interaction) {
    const [, action, id] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';
    let cmd;
    try { cmd = require('../commands/games/mafia'); } catch { return; }
    const session = cmd.sessions.get(id);
    if (!session) {
      await interaction.reply(buildNotice({ title: '🌙', message: voice(lang, 'expired', 'This mafia game ended.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
      return;
    }
    const deny = (msg) => interaction.reply(buildNotice({ title: '🌙', message: msg, color: COLORS.warning, ephemeral: true })).catch(() => {});
    const refresh = () => interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
    const players = [...session.players];

    if (action === 'join' && session.phase === 'lobby') {
      if (session.players.has(interaction.user.id)) session.players.delete(interaction.user.id);
      else session.players.add(interaction.user.id);
      await refresh();
      return;
    }

    if (action === 'start' && session.phase === 'lobby') {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host starts.'));
      if (session.players.size < cmd.MIN_PLAYERS) return deny(ar ? `تحتاج ${cmd.MIN_PLAYERS} لاعبين على الأقل` : `You need at least ${cmd.MIN_PLAYERS} players.`);
      session.state = { roles: mafia.assignRoles(players), dead: new Set() };
      session.phase = 'night';
      await refresh();
      return;
    }

    if (!session.state) return;

    if (action === 'role') {
      if (!session.players.has(interaction.user.id)) return deny(voice(lang, 'notAllowed', 'You are not in this game.'));
      const role = session.state.roles.get(interaction.user.id);
      await interaction.reply(buildNotice({
        title: '🌙',
        message: `${ROLE_TEXT[role][ar ? 'ar' : 'en']}${session.state.dead.has(interaction.user.id) ? `\n${ar ? '💀 أنت ميت، بس تقدر تتفرج' : '💀 You are dead, you can watch'}` : ''}`,
        color: COLORS.neon,
        ephemeral: true,
      })).catch(() => {});
      return;
    }

    const alive = mafia.alivePlayers(session.state, players);
    const myRole = session.state.roles.get(interaction.user.id);
    const iAmAlive = session.players.has(interaction.user.id) && !session.state.dead.has(interaction.user.id);

    if (action === 'action' && session.phase === 'night') {
      if (!iAmAlive) return deny(ar ? 'الميت ما يسوي شيء 💀' : 'Dead players do nothing 💀');
      if (myRole === 'citizen') return deny(ar ? 'المواطن ما عنده إجراء ليلي 😴' : 'Citizens have no night action 😴');
      const targets = myRole === 'mafia'
        ? alive.filter((p) => session.state.roles.get(p) !== 'mafia')
        : alive;
      if (!targets.length) return deny(ar ? 'ما فيه هدف' : 'No targets.');
      const select = new StringSelectMenuBuilder()
        .setCustomId(`mafia:${myRole === 'mafia' ? 'kill' : myRole === 'doctor' ? 'save' : 'check'}:${id}`)
        .setPlaceholder(ar ? 'اختر الهدف…' : 'Pick a target…');
      for (const t of targets.slice(0, 25)) select.addOptions({ label: t, value: t });
      const { baseContainer, textDisplay } = require('../ui/components');
      await interaction.reply({
        ...v2Payload(baseContainer(COLORS.neon).addTextDisplayComponents(textDisplay(ar ? 'اختر بسرية 🤫' : 'Pick secretly 🤫')).addActionRowComponents(new ActionRowBuilder().addComponents(select)), { ephemeral: true }),
      }).catch(() => {});
      return;
    }

    if ((action === 'kill' || action === 'save' || action === 'check') && interaction.isStringSelectMenu()) {
      const target = interaction.values[0];
      if (action === 'kill') session.night.killTarget = target;
      if (action === 'save') session.night.saveTarget = target;
      if (action === 'check') {
        session.night.checked.set(interaction.user.id, target);
        const isMafia = session.state.roles.get(target) === 'mafia';
        await interaction.reply(buildNotice({
          title: '🔍',
          message: `<@${target}> · ${isMafia ? (ar ? '🌙 **مافيا**!' : '🌙 **Mafia**!') : (ar ? '☀️ مو مافيا' : '☀️ Not mafia')}`,
          color: COLORS.neon,
          ephemeral: true,
        })).catch(() => {});
        return;
      }
      await interaction.reply(buildNotice({ title: '🌙', message: ar ? 'تم تسجيل إجراءك الليلي 🤫' : 'Your night action was recorded 🤫', color: COLORS.success, ephemeral: true })).catch(() => {});
      return;
    }

    if (action === 'today' && session.phase === 'night') {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host starts the day.'));
      const died = mafia.resolveNight(session.state, session.night);
      session.night = { killTarget: null, saveTarget: null, checked: new Map() };
      session.lastDeath = died;
      const winner = mafia.checkWin(session.state, players);
      if (winner) { cmd.finish(session, winner, lang); return; }
      session.phase = 'day';
      session.votes.clear();
      if (died) {
        await interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
        await interaction.followUp(buildNotice({
          title: '☀️',
          message: ar ? `مات الليلة <@${died}> 💀` : `<@${died}> died last night 💀`,
          color: COLORS.danger,
        })).catch(() => {});
        return;
      }
      await refresh();
      return;
    }

    if (action === 'vote' && session.phase === 'day' && interaction.isStringSelectMenu()) {
      if (!iAmAlive) return deny(ar ? 'الميت ما يصوّت 💀' : 'Dead players cannot vote 💀');
      session.votes.set(interaction.user.id, interaction.values[0]);
      await interaction.deferUpdate().catch(() => {});
      return;
    }

    if (action === 'closevote' && session.phase === 'day') {
      if (interaction.user.id !== session.starterId) return deny(voice(lang, 'notAllowed', 'Only the host closes the vote.'));
      const lynched = mafia.tallyVotes(session.votes, alive);
      session.votes.clear();
      if (lynched) session.state.dead.add(lynched);
      const winner = mafia.checkWin(session.state, players);
      if (winner) { cmd.finish(session, winner, lang); return; }
      session.phase = 'night';
      session.lastLynch = lynched;
      await interaction.update(v2Payload(cmd.buildCard(session, lang))).catch(() => {});
      if (lynched) {
        await interaction.followUp(buildNotice({
          title: '☀️',
          message: ar ? `أُعدم <@${lynched}> اليوم بالتصويت ⚖️` : `<@${lynched}> was voted out ⚖️`,
          color: COLORS.danger,
        })).catch(() => {});
      }
    }
  },
};
