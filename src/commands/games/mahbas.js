'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const mahbas = require('../../systems/mahbas');
const { addGameResult } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { buildNotice } = require('../../ui/notice');

const sessions = new Map();
const TOTAL_ROUNDS = 5;
const GUESS_TIME = 30_000;

function teamList(ids) {
  return [...ids].map((id) => `<@${id}>`).join(' ') || '—';
}

function buildCard(session, lang) {
  const ar = lang === 'ar';
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## 🔴🔵 ${ar ? 'لعبة محبس' : 'Mahbas'}`))
    .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay([
      `🔴 **${ar ? 'الفريق الأحمر' : 'Red team'}** · ${teamList(session.state.teams.a)}`,
      `🔵 **${ar ? 'الفريق الأزرق' : 'Blue team'}** · ${teamList(session.state.teams.b)}`,
      `🏆 ${ar ? 'النتيجة' : 'Score'} · 🔴 **${session.state.scores.a}** — 🔵 **${session.state.scores.b}** · ${ar ? 'الجولة' : 'Round'} **${session.state.round}/${TOTAL_ROUNDS}**`,
      session.phase === 'lobby' && (ar ? 'انضم لفريق، وصاحب الروم يبدأ.' : 'Join a team, the host starts.'),
      session.phase === 'guess' && (ar ? 'اكتبوا الكلمة المخفية بالجملة! الفريق الثاني يخمن من الرسائل.' : 'Type the hidden word from the sentence! The other team guesses.'),
      session.phase === 'over' && session.resultText,
    ].filter(Boolean).join('\n')));

  if (session.phase === 'lobby') {
    container.addActionRowComponents(buttonRow([
      button({ id: `mahbas:join:${session.id}:a`, label: ar ? '🔴 أحمر' : '🔴 Red', style: ButtonStyle.Danger }),
      button({ id: `mahbas:join:${session.id}:b`, label: ar ? '🔵 أزرق' : '🔵 Blue', style: ButtonStyle.Primary }),
      button({ id: `mahbas:start:${session.id}`, label: ar ? 'بدء اللعبة' : 'Start', style: ButtonStyle.Success }),
    ]));
  }
  return container;
}

function refresh(session) {
  session.message?.edit(v2Payload(buildCard(session, session.lang))).catch(() => {});
}

function finish(session) {
  session.phase = 'over';
  const { a, b } = session.state.scores;
  const winner = a === b ? null : a > b ? 'a' : 'b';
  const ar = session.lang === 'ar';
  session.resultText = winner === null
    ? (ar ? '🤝 تعادل!' : '🤝 Draw!')
    : winner === 'a'
      ? (ar ? '🏆 فاز الفريق الأحمر 🔴' : '🏆 Red team wins 🔴')
      : (ar ? '🏆 فاز الفريق الأزرق 🔵' : '🏆 Blue team wins 🔵');
  for (const team of ['a', 'b']) {
    for (const id of session.state.teams[team]) {
      try { addGameResult(id, 'mahbas', winner === team ? 15 : winner === null ? 5 : 0, winner === team ? 1 : 0); } catch {}
    }
  }
  refresh(session);
}

function startRound(session) {
  session.state.round += 1;
  session.state.hidingTeam = session.state.round % 2 === 1 ? 'a' : 'b';
  const picked = mahbas.pickSentence();
  session.state.currentWord = picked.word;
  session.phase = 'guess';
  refresh(session);

  const ar = session.lang === 'ar';
  session.message.channel.send(buildNotice({
    title: `🔴🔵 ${ar ? 'محبس' : 'Mahbas'} · ${ar ? 'الجولة' : 'Round'} ${session.state.round}`,
    message: `${ar ? 'الجملة' : 'Sentence'}:\n> ${picked.sentence}\n-# ${ar ? 'الفريق المخفي' : 'Hiding team'}: ${session.state.hidingTeam === 'a' ? '🔴' : '🔵'} · ${ar ? 'اكتبوا الكلمة!' : 'Type the word!'}`,
    color: COLORS.neon,
  })).catch(() => {});

  const collector = session.message.channel.createMessageCollector({
    filter: (m) => !m.author.bot && mahbas.isGuessCorrect(session.state, m.author.id, m.content),
    time: GUESS_TIME,
    max: 1,
  });

  collector.on('collect', (entry) => {
    const team = mahbas.teamOf(session.state, entry.author.id);
    session.state.scores[team] += 1;
    collector.stop();
    session.message.channel.send(buildNotice({
      title: '🏆',
      message: `<@${entry.author.id}> ${ar ? 'جبتها! الكلمة' : 'got it! The word was'}: **${picked.word}**`,
      color: COLORS.success,
    })).catch(() => {});
    advance(session);
  });

  collector.on('end', (collected) => {
    if (collected.size > 0) return;
    session.state.scores[session.state.hidingTeam] += 1;
    session.message.channel.send(buildNotice({
      title: '🔴🔵',
      message: `${ar ? 'انتهى الوقت! الكلمة كانت' : 'Time up! The word was'}: **${picked.word}**`,
      color: COLORS.warning,
    })).catch(() => {});
    advance(session);
  });
}

function advance(session) {
  refresh(session);
  if (session.state.round >= TOTAL_ROUNDS) {
    finish(session);
    return;
  }
  clearTimeout(session.timer);
  session.timer = setTimeout(() => startRound(session), 4000);
  session.timer.unref?.();
}

module.exports = {
  name: 'mahbas',
  aliases: ['محبس'],
  category: 'games',
  description: 'Team word-hide game: find the hidden word in the sentence (5 rounds)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = Math.random().toString(36).slice(2, 9);
    const session = {
      id, starterId: message.author.id, phase: 'lobby', lang,
      state: mahbas.createMahbasState(), message: null, timer: null, resultText: '',
    };
    sessions.set(id, session);
    session.message = await message.reply(v2Payload(buildCard(session, lang)));
    const cleanup = setTimeout(() => sessions.delete(id), 20 * 60_000);
    cleanup.unref?.();
  },

  sessions, buildCard, startRound, TOTAL_ROUNDS,
};
